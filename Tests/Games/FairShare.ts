// Fair Share, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import FairShare, { type Cake, type FairShareGame, aimLeast, cutFor, firstAfter, grace, halvingOf, lead, middle, missOf, outlineOf, pinOf, reach, revealFor, rounds, shareOf, slip, slipCosts, swingLeast, swingOf, treats } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/FairShare.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed: number): FairShareGame => FairShare.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const everyTreat = treats.flatMap((pair, index) => pair.map((treat, place) => ({ round: index + 1, treat: place, turn: 0, mirrored: false })));

const clickAt = (game: FairShareGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    FairShare.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects.length > 0;
};

// Ticks Until The Next Treat Is Announced
const toRound = (game: FairShareGame, from: number): Cake => {
    const round = game.round;
    for (let now = from; now < from + 30000; now += frame) {
        FairShare.tick(game, now, {}, {}, []);
        if (game.round > round && game.cake) return game.cake;
    }
    throw new Error("No Round Started");
};

// A Spot Some Way Off The Cut That Halves It
const spotAt = (cake: Cake, off: number): Point => {
    const angle = halvingOf(outlineOf(cake), cake.pin) + off;
    return { x: cake.pin.x + Math.cos(angle) * 300, y: cake.pin.y + Math.sin(angle) * 300 };
};

const holds = (outline: readonly Point[], x: number, y: number) =>
    outline.filter((corner, index) => {
        const next = outline[(index + 1) % outline.length];
        return corner.y > y !== next.y > y && x < corner.x + ((next.x - corner.x) * (y - corner.y)) / (next.y - corner.y);
    }).length % 2 === 1;

const treatChecks = (check: Check) => {
    const faults: string[] = [];
    let furthest = 0;
    for (const lies of everyTreat) {
        for (const mirrored of [false, true])
            for (let turn = 0; turn < 360; turn += 15) {
                const far = Math.max(...outlineOf({ ...lies, turn, mirrored }).map((spot) => Math.hypot(spot.x - middle.x, spot.y - middle.y)));
                if (Math.abs(far - reach) > 0.5) faults.push(`${lies.round} ${lies.treat} reaches ${far}`);
            }
        // Every Share Counted Again, Dot By Dot
        const outline = outlineOf({ ...lies, turn: 70 });
        const pin = pinOf(seeded(lies.round * 10 + lies.treat), outline);
        for (const angle of [0.3, 1.4, 2.5]) {
            let [side, all] = [0, 0];
            for (let x = middle.x - reach; x < middle.x + reach; x += 7)
                for (let y = middle.y - reach; y < middle.y + reach; y += 7) {
                    if (!holds(outline, x, y)) continue;
                    all++;
                    if ((y - pin.y) * Math.cos(angle) > (x - pin.x) * Math.sin(angle)) side++;
                }
            furthest = Math.max(furthest, Math.abs(side / all - shareOf(outline, pin, angle)));
        }
    }
    check("eight rounds of two treats, each fitting the paper however it lies", rounds === 8 && treats.every((pair) => pair.length === 2) && !faults.length && middle.y - reach > 170 && middle.y + reach < 800, faults.slice(0, 3).join("; "));
    check("a share is the treat's area on one side of the cut", furthest < 0.012, `${(furthest * 100).toFixed(2)}% from a count at most`);
};

const pinChecks = (check: Check) => {
    const swings: number[] = [];
    const faults: string[] = [];
    for (const lies of everyTreat)
        for (let seed = 1; seed <= 12; seed++) {
            const random = seeded(seed * 100 + lies.round * 10 + lies.treat);
            const outline = outlineOf({ ...lies, turn: Math.floor(random() * 360), mirrored: random() < 0.5 });
            const pin = pinOf(random, outline);
            const half = halvingOf(outline, pin);
            swings.push(swingOf(outline, pin));
            if (!holds(outline, pin.x, pin.y) || outline.some((corner) => Math.hypot(corner.x - pin.x, corner.y - pin.y) < 40)) faults.push("pin near the edge");
            if (Math.abs(shareOf(outline, pin, half) - 0.5) > 0.0005) faults.push("no exact half");
            if (Math.abs(shareOf(outline, pin, half + slip) - 0.5) < slipCosts) faults.push("a slip costs nothing");
        }
    check("the pin stands well inside where the share swings by 35 points or more", !faults.includes("pin near the edge") && Math.min(...swings) >= swingLeast, `${(Math.min(...swings) * 100).toFixed(0)} to ${(Math.max(...swings) * 100).toFixed(0)} points`);
    check("a cut that halves it exactly always exists, and five degrees off it costs a percent or more", !faults.includes("no exact half") && !faults.includes("a slip costs nothing"), [...new Set(faults)].join("; "));

    const lies = new Set(slotsOf(40).map((seed) => JSON.stringify(toRound(gameOf(2, seed + 1), goAt))));
    check("every game picks, turns and pins afresh, the same for everyone with one seed", lies.size === 40 && isDeepStrictEqual(toRound(gameOf(2, 8), goAt), toRound(gameOf(5, 8), goAt)));
};

const clickChecks = (check: Check) => {
    const game = gameOf(4, 3);
    const cake = toRound(game, goAt);
    const near = { x: cake.pin.x + aimLeast - 2, y: cake.pin.y };
    const refused = [clickAt(game, 0, spotAt(cake, 0), cake.at - 10), clickAt(game, 0, near, cake.at + 500), clickAt(game, 7, spotAt(cake, 0), cake.at + 500)];
    const first = clickAt(game, 0, spotAt(cake, 0.2), cake.at + 600);
    const kept = { ...game.cuts[0] };
    const again = clickAt(game, 0, spotAt(cake, 0), cake.at + 900);
    check("one click cuts for good, never before the treat shows nor on the pin itself", !refused.some(Boolean) && first && !again && isDeepStrictEqual(game.cuts[0], kept));
    const opposite = { x: cake.pin.x * 2 - spotAt(cake, 0.2).x, y: cake.pin.y * 2 - spotAt(cake, 0.2).y };
    clickAt(game, 1, opposite, cake.at + 700);
    check("a cut runs straight through the pin, so either end makes the same halves", Math.abs(game.cuts[1].share + game.cuts[0].share - 1000) <= 1 && Math.abs(missOf(game.cuts[0]) - missOf(game.cuts[1])) <= 1, `${game.cuts[0].share} and ${game.cuts[1].share}`);
    const late = clickAt(game, 2, spotAt(cake, 0), cake.until + 100, 60);
    const caught = clickAt(game, 2, spotAt(cake, 0), cake.until + 100, 120);
    check("a click counts until that player saw the 7 s out", !late && caught && cake.until - cake.at === cutFor);
};

const roundChecks = (check: Check) => {
    const game = gameOf(5, 12);
    const effects: Effect[] = [];
    let now = goAt;
    for (; !game.cake; now += frame) FairShare.tick(game, now, {}, {}, effects);
    const cake = game.cake;
    const shown = effects.find((effect) => effect.kind === "sound");
    check("a treat is announced 150 ms ahead, the first 0.6 s after Go", cake.at === goAt + firstAfter && now - frame < cake.at && now - frame >= cake.at - lead && shown?.kind === "sound" && shown.at === cake.at);

    // Slot 2 And 3 Equally Far Off, 4 Never Cuts
    for (const [slot, off] of [[0, 0.5], [1, 0.02], [2, 0.2], [3, 0.2]]) clickAt(game, slot, spotAt(cake, off), cake.at + 2000);
    const view = FairShare.view(game);
    const told = JSON.stringify(view);
    check("before the reveal the view says only who has cut, your secret your own cut", view.done.join() === "0,1,2,3" && view.cuts === null && !told.includes("share") && !told.includes("angle") && FairShare.secret(game, 0) === game.cuts[0].angle && FairShare.secret(game, 4) === null && game.slots.every((slot) => FairShare.marks(game)[slot]?.hidden === true));
    for (now = cake.at + 2100; game.endedAt === null; now += frame) FairShare.tick(game, now, {}, {}, effects);
    const ended = game.endedAt;
    check("a round waits 7 s for whoever has not cut, and 150 ms for their click", ended >= cake.until + grace && ended < cake.until + grace + frame * 2);
    check("the three closest get 3, 2 and 1, an equal miss sharing, no cut nothing", slotsOf(5).map((slot) => game.points[slot]).join() === "0,3,2,2,0" && game.best[1] === missOf(game.cuts[1]) && game.best[4] === undefined, JSON.stringify(game.points));
    const next = toRound(game, ended + frame);
    check("the next treat shows as the reveal ends, with nobody's cut", next.round === 2 && next.at === ended + revealFor && !Object.keys(game.cuts).length && FairShare.view(game).cuts === null);

    // Away Nobody Waits, Whoever Left Takes Their Cut Along
    const quick = gameOf(4, 13);
    const second = toRound(quick, goAt);
    quick.away = new Set([3]);
    for (const [slot, off] of [[0, 0.3], [1, 0.1], [2, 0]]) clickAt(quick, slot, spotAt(second, off), second.at + 1000);
    quick.slots = [0, 1, 3];
    FairShare.tick(quick, second.at + 1010, {}, {}, []);
    check("it closes once everyone present has cut, away players never waited for, one who left out of it", quick.endedAt === second.at + 1010 && quick.points[1] === 3 && quick.points[0] === 2 && Object.keys(FairShare.view(quick).cuts ?? {}).join() === "0,1");

    const idle = gameOf(2, 14);
    for (now = goAt; !FairShare.done(idle, now); now += frame) FairShare.tick(idle, now, {}, {}, []);
    check("a game nobody plays still ends after eight rounds, within 90 s", idle.round === rounds && now - goAt < 90000 && idle.points[0] === 0 && !FairShare.award(idle).entries.length, `${((now - goAt) / 1000).toFixed(1)} s`);
};

// Texts And Dashes One Page Draws
const drawnBy = (context: FakeContext, draw: (context: FakeContext) => void) => {
    const texts: string[] = [];
    let dashed = false;
    Object.assign(context, { fillText: (text: string) => texts.push(text), setLineDash: (dashes: number[]) => (dashed ||= dashes.length > 0) });
    draw(context);
    return { texts, dashed };
};

const pageChecks = (check: Check, fakeContext: () => FakeContext) => {
    const game = gameOf(3, 21);
    const cake = toRound(game, goAt);
    const pageAt = (now: number, you: number, spot?: Point, clickedAt?: number, secret: unknown = null) => drawnBy(fakeContext(), (context) => FairShare.draw(context, FairShare.view(game), { now, you, secret, clickedAt, positions: { [you]: spot } }));
    const spot = spotAt(cake, 0.1);
    const early = pageAt(cake.at - 50, 1, spot);
    const aiming = pageAt(cake.at + 1000, 1, spot, cake.at - 400);
    const onPin = pageAt(cake.at + 1100, 1, cake.pin, cake.at + 1080);
    const after = pageAt(cake.at + 1200, 1, spot, cake.at + 1080);
    const cut = pageAt(cake.at + 1300, 1, spot, cake.at + 1290);
    const moved = pageAt(cake.at + 1400, 1, spotAt(cake, 1), cake.at + 1290);
    check("nothing shows before its moment, then a dashed line runs through the pin and your pointer", !early.dashed && !early.texts.includes("Click to Cut") && aiming.dashed && aiming.texts.includes("Click to Cut"));
    check("your own cut shows at once, before the host answers, and a click on the pin cuts nothing", !onPin.dashed && after.dashed && !cut.dashed && cut.texts.includes("Done") && !moved.dashed);
    const refused = pageAt(cake.at + 1290 + 650, 1, spot, cake.at + 1290);
    const tried = pageAt(cake.at + 2000, 1, spot, cake.at + 1990);
    check("a click the host never took lets you cut again", refused.dashed && refused.texts.includes("Click to Cut") && !tried.dashed && tried.texts.includes("Done"));
    const other = pageAt(cake.at + 1500, 2, spot);
    const watching = pageAt(cake.at + 1500, 9);
    check("another page still aims, a watcher sees no line", other.dashed && !watching.dashed && !watching.texts.includes("Click to Cut"));

    for (const [slot, off] of [[0, 0.02], [1, 0.3]]) clickAt(game, slot, spotAt(cake, off), cake.at + 2000);
    for (let now = cake.at + 2000; game.endedAt === null; now += frame) FairShare.tick(game, now, {}, {}, []);
    const reveal = pageAt(game.endedAt! + 2000, 9).texts;
    const { share } = game.cuts[0];
    const wanted = [share, 1000 - share].map((half) => `${(half / 10).toFixed(1)}%`);
    const cards = [missOf(game.cuts[0]), missOf(game.cuts[1])].map((miss) => `${(miss / 10).toFixed(1)}% Off`);
    check("the reveal writes both shares on the best halves and how far off everyone was, best first", wanted.every((text) => reveal.includes(text)) && reveal.indexOf(cards[0]) >= 0 && reveal.indexOf(cards[0]) < reveal.indexOf(cards[1]) && reveal.includes("No Cut"), [...wanted, ...cards].join(", "));
};

const rankChecks = (check: Check) => {
    const game = Object.assign(gameOf(3, 15), { points: { 0: 6, 1: 11, 2: 6 }, best: { 0: 2, 1: 14 } });
    const award = FairShare.award(game);
    const entries = [
        { slot: 0, value: 2, text: "0.2% Off" },
        { slot: 1, value: 14, text: "1.4% Off" },
    ];
    check("ranked by points, Even Steven to the smallest miss", FairShare.standings(game).map((standing) => standing.score).join() === "6,11,6" && award.title === "Even Steven" && award.lowest && isDeepStrictEqual(award.entries, entries) && FairShare.resultOf(game, 1) === "11 Points" && FairShare.scoreOf(FairShare.view(game), 0) === "6");
    check("the rule and the blurb fit", FairShare.rule.length <= 70 && FairShare.blurb.length <= 34);
};

// A Whole Bot Game, Everyone's Misses And Thinking Times
const playGame = (count: number, seed: number, each?: (game: FairShareGame, now: number, positions: Positions) => void) => {
    const game = gameOf(count, seed);
    const positions: Positions = {};
    const misses: number[] = [];
    const thought: number[] = [];
    let now = goAt - 1000;
    const bots = slotsOf(count).map((slot) =>
        botOf(slot, seed, (message) => {
            if (message.kind === "point") positions[slot] = { x: Number(message.x), y: Number(message.y) };
            else if (message.kind === "click" && clickAt(game, slot, { x: Number(message.x), y: Number(message.y) }, now, slot * 15)) {
                misses.push(missOf(game.cuts[slot]) / 10);
                thought.push(now - (game.cake?.at ?? 0));
            }
        }),
    );
    for (; now < goAt + 120000 && !FairShare.done(game, now); now += frame) {
        FairShare.tick(game, now, positions, {}, []);
        const view = FairShare.view(game);
        for (const slot of game.slots) if (!game.away?.has(slot)) bots[slot].step((page) => FairShare.bot(view, page), FairShare.control(), positions, now);
        each?.(game, now, positions);
    }
    return { game, misses, thought, seconds: (now - goAt) / 1000 };
};

const botChecks = (check: Check) => {
    const games = slotsOf(20).map((seed) => playGame(2, seed + 1));
    const misses = games.flatMap((each) => each.misses).sort((first, second) => first - second);
    const thought = games.flatMap((each) => each.thought);
    const average = misses.reduce((sum, miss) => sum + miss, 0) / misses.length;
    check("a bot thinks 1.5 to 5 s and cuts a few percent off, now and then far off, seldom dead on", misses.length === 320 && average > 2 && average < 6 && misses[266] < 9 && misses[319] > 10 && misses.filter((miss) => miss < 0.5).length < 64 && Math.min(...thought) >= 1500 && Math.max(...thought) < 6500, `${average.toFixed(1)}% off on average, ${misses[160]}% in the middle, ${misses[319]}% at most, ${(Math.max(...thought) / 1000).toFixed(1)} s at most`);
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const faults: string[] = [];
    let [largest, calls] = [0, 0];
    const { game, seconds } = playGame(count, 40 + count, (running, now, positions) => {
        if (count > 2) running.away = new Set(now > goAt + 10000 && now < goAt + 25000 ? [1] : []);
        if (count > 2 && now > goAt + 30000) running.slots = running.slots.filter((slot) => slot !== 2);
        if (Math.round(now / frame) % 6) return;
        const view = FairShare.view(running);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, 11]) {
            const context = fakeContext();
            FairShare.draw(context, JSON.parse(JSON.stringify(view)), { now, positions, you, secret: FairShare.secret(running, you), players: slotsOf(count).map((slot) => ({ slot, name: `Bot ${slot}` })) });
            calls += context.calls.count;
        }
    });
    const points = game.slots.map((slot) => game.points[slot]);
    check(`a whole game of ${count} bots runs and draws on every page`, !faults.length && calls > 1000 && largest < 1500 && game.round === rounds && seconds < 90 && Math.max(...points) > 3 && game.slots.length === (count > 2 ? count - 1 : 2), `${points.join(", ")} points, ${seconds.toFixed(0)} s, ${largest} bytes${faults.length ? `, ${faults[0]}` : ""}`);
};

export async function run({ check, fakeContext }: Harness) {
    treatChecks(check);
    pinChecks(check);
    clickChecks(check);
    roundChecks(check);
    pageChecks(check, fakeContext);
    rankChecks(check);
    botChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

// Sketch It, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import SketchIt, { type Sketch, type SketchItGame, drawFor, drawings, extend, firstAfter, grace, holdLeast, lead, lineOf, mostInk, mostShown, paper, penOf, percentOf, revealFor, rounds, showFor, spacing, thinned, vanishFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/SketchIt.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed: number): SketchItGame => SketchIt.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));

const clickAt = (game: SketchItGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    SketchIt.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects.length > 0;
};

// Ticks Until The Next Drawing Is Announced
const toRound = (game: SketchItGame, from: number): Sketch => {
    const round = game.round;
    for (let now = from; now < from + 30000; now += frame) {
        SketchIt.tick(game, now, {}, {}, []);
        if (game.round > round && game.sketch) return game.sketch;
    }
    throw new Error("No Round Started");
};

// One Pointer Along A Line, A Click Each End
const trace = (game: SketchItGame, slot: number, line: readonly Point[], from: number, milliseconds: number, lags: Lags = {}) => {
    clickAt(game, slot, line[0], from, lags[slot] ?? 0);
    for (let now = from + frame; now < from + milliseconds; now += frame) SketchIt.tick(game, now, { [slot]: line[Math.floor((line.length * (now - from)) / milliseconds)] }, lags, []);
    clickAt(game, slot, line[line.length - 1], from + milliseconds, lags[slot] ?? 0);
};

const moved = (line: readonly Point[], across: number, down = 0) => line.map((spot) => ({ x: spot.x + across, y: spot.y + down }));
const evenly = (line: readonly Point[]) => line.slice(1).reduce(extend, [line[0]]);
const still = { mirrored: false, turn: 0 };

const drawingChecks = (check: Check) => {
    const faults: string[] = [];
    const lengths = drawings.map((list, index) =>
        list.map((knots, drawing) => {
            for (const mirrored of [false, true])
                for (const turn of [-15, 0, 15]) {
                    const line = lineOf({ round: index + 1, drawing, mirrored, turn });
                    const inside = line.every((spot) => spot.x > paper.x + spacing && spot.x < paper.x + paper.width - spacing && spot.y > paper.y + spacing && spot.y < paper.y + paper.height - spacing);
                    if (!inside) faults.push(`${index + 1} ${drawing} turned ${turn}`);
                }
            return evenly(lineOf({ round: index + 1, drawing, ...still })).length * spacing;
        }),
    );
    check("nine rounds of four drawings or more, each on the paper however it is turned or mirrored", drawings.length === 9 && drawings.every((list) => list.length >= 4) && !faults.length, faults.slice(0, 3).join("; "));
    const knotsOf = drawings.map((list) => list.reduce((sum, knots) => sum + knots.length, 0) / list.length);
    check("drawings get harder, never easier, round by round and fit the ink and the time", knotsOf.every((count, index) => !index || count >= knotsOf[index - 1]) && lengths.flat().every((length) => length > 1000 && length < (mostInk * spacing) / 1.5), `${knotsOf.map((count) => count.toFixed(0)).join(", ")} knots, ${Math.min(...lengths.flat())} to ${Math.max(...lengths.flat())} px`);

    const orders = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
        const { drawing, mirrored, turn } = toRound(gameOf(2, seed), goAt);
        orders.add(`${drawing} ${mirrored} ${turn}`);
    }
    check("every game picks, turns and mirrors afresh", orders.size > 20, `${orders.size} of 30`);
};

const percentChecks = (check: Check) => {
    const all = drawings.flatMap((list, index) => list.map((knots, drawing) => lineOf({ round: index + 1, drawing, ...still })));
    const perfect = all.map((line) => percentOf(line, evenly(line)));
    const backwards = all.map((line) => percentOf(line, evenly([...line].reverse())));
    const near = all.map((line) => percentOf(line, evenly(moved(line, 14, 14))));
    const off = all.map((line) => percentOf(line, evenly(moved(line, 40, 40))));
    check("a perfect line is 100%, either way round, and less the further off it lies", perfect.every((percent) => percent >= 99) && backwards.every((percent) => percent >= 99) && near.every((percent, index) => percent < 97 && percent > off[index] + 10), `20 px off ${Math.min(...near)} to ${Math.max(...near)}%, 57 px off ${Math.min(...off)} to ${Math.max(...off)}%`);

    // Half A Drawing Misses Cover, A Scribble Misses Aim
    const half = all.map((line) => percentOf(line, evenly(line.slice(0, line.length / 2))));
    const random = seeded(5);
    const scribbles = all.map((line) => percentOf(line, evenly(Array.from({ length: 60 }, () => ({ x: between(random, 660, 1260), y: between(random, 283, 883) })))));
    check("half a drawing and a scribble over the whole paper both lose to a fair try", Math.max(...half) < 72 && scribbles.every((percent, index) => percent < near[index]) && scribbles.reduce((sum, percent) => sum + percent, 0) / scribbles.length < 52, `half ${Math.max(...half)}% at most, scribbles ${Math.min(...scribbles)} to ${Math.max(...scribbles)}%`);
    check("no ink or a dot is 0%", percentOf(all[0], []) === 0 && percentOf(all[0], [all[0][0]]) === 0);

    const shown = all.map((line) => thinned(evenly(line)));
    const square = thinned(evenly([{ x: 700, y: 400 }, { x: 1100, y: 400 }, { x: 1100, y: 800 }, { x: 700, y: 800 }]));
    const corner = square.some((value, index) => index % 2 === 0 && Math.abs(value - (1100 - paper.x)) <= spacing && Math.abs(square[index + 1] - (400 - paper.y)) <= spacing);
    check("the reveal sends 50 spots at most and keeps the corners", shown.every((ink) => ink.length <= mostShown * 2 && ink.every(Number.isInteger)) && corner);
};

const penChecks = (check: Check) => {
    const game = gameOf(3, 7);
    const sketch = toRound(game, goAt);
    const spot = { x: 900, y: 500 };
    const early = clickAt(game, 0, spot, sketch.drawAt - 10);
    const down = clickAt(game, 0, { x: 5, y: 5 }, sketch.drawAt + 100, 60);
    const double = clickAt(game, 0, spot, sketch.drawAt + 100 + holdLeast - 20, 60);
    const clamped = isDeepStrictEqual(game.inks[0][0], { x: paper.x, y: Math.round(paper.y) });
    const up = clickAt(game, 0, spot, sketch.drawAt + 1000, 60);
    const again = clickAt(game, 0, spot, sketch.drawAt + 2000, 60);
    const pen = SketchIt.secret(game, 0);
    check("a click puts the pen down by seen time on the paper, one 400 ms or more later lifts it for good", !early && down && clamped && !double && up && !again && isDeepStrictEqual(pen, { from: sketch.drawAt + 40, to: sketch.drawAt + 940 }));
    const late = clickAt(game, 1, spot, sketch.until + 100, 50);
    const caught = clickAt(game, 1, spot, sketch.until + 100, 120);
    check("a click counts until that player saw the time out", !late && caught);

    // The Page Shows Its Own Click Before The Host Answers
    const none = { from: null, to: null };
    const mine = { from: sketch.drawAt + 50, to: null };
    const answers = [penOf(sketch, { secret: none }), penOf(sketch, { secret: none, clickedAt: sketch.drawAt - 5 }), penOf(sketch, { secret: none, clickedAt: sketch.drawAt + 33 }), penOf(sketch, { secret: mine, clickedAt: sketch.drawAt + 33 }), penOf(sketch, { secret: mine, clickedAt: sketch.drawAt + 900 })];
    check("your own page starts and ends your line at your click, before the host answers", isDeepStrictEqual(answers, [none, none, { from: sketch.drawAt + 33, to: null }, mine, { ...mine, to: sketch.drawAt + 900 }]));
};

const inkChecks = (check: Check) => {
    // The Same Line Fast And Slow, And With Lag
    const percents = [2500, 7000].map((milliseconds) => {
        const game = gameOf(1, 9);
        const sketch = toRound(game, goAt);
        trace(game, 0, lineOf(sketch), sketch.drawAt + 200, milliseconds);
        SketchIt.tick(game, sketch.drawAt + 200 + milliseconds, {}, {}, []);
        return game.sheets?.[0].percent ?? 0;
    });
    check("a traced line scores the same fast or slow, the round ending as everyone is done", percents.every((percent) => percent >= 90) && Math.abs(percents[0] - percents[1]) <= 5, percents.join(" and "));

    // A Friend's Last Moves Arrive After The End
    const lagged = gameOf(2, 9);
    const sketch = toRound(lagged, goAt);
    for (const slot of [0, 1]) clickAt(lagged, slot, { x: 700, y: 500 }, sketch.drawAt + 100, slot * 100);
    for (let now = sketch.until - 500; now < sketch.until + grace - 1; now += frame) {
        const at = { x: 700 + (now - sketch.until + 500), y: 500 };
        SketchIt.tick(lagged, now, { 0: at, 1: at }, { 0: 16, 1: 116 }, []);
    }
    const reached = [0, 1].map((slot) => lagged.inks[slot][lagged.inks[slot].length - 1].x - 1200);
    SketchIt.tick(lagged, sketch.until + grace, {}, {}, []);
    check("ink stops when each player saw the time out, their lag past the host's later", Math.abs(reached[0]) <= spacing * 2 && Math.abs(reached[1] - 100) <= spacing * 2 && lagged.endedAt !== null, reached.join(", "));

    // Endless Ink Runs Out
    const spender = gameOf(2, 9);
    const other = toRound(spender, goAt);
    clickAt(spender, 0, { x: 700, y: 500 }, other.drawAt);
    for (let index = 1; index < 120; index++) SketchIt.tick(spender, other.drawAt + index * frame, { 0: { x: index % 2 ? 1300 : 700, y: 500 } }, {}, []);
    check("a line ends when its ink runs out", spender.inks[0].length === mostInk && SketchIt.secret(spender, 0).to !== null);
};

const secretChecks = (check: Check) => {
    const game = gameOf(3, 12);
    const sketch = toRound(game, goAt);
    const early = sketch.at - lead >= goAt + firstAfter - lead - frame && sketch.at === goAt + firstAfter && sketch.drawAt === sketch.at + showFor + vanishFor && sketch.until === sketch.drawAt + drawFor;
    trace(game, 1, moved(lineOf(sketch), 20), sketch.drawAt + 100, 3000);
    const view = SketchIt.view(game, sketch.drawAt + 3200);
    const hidden = view.sheets === null && !JSON.stringify(view).includes("ink") && view.finished.join() === "1" && isDeepStrictEqual(SketchIt.secret(game, 0), { from: null, to: null });
    check("a drawing shows 150 ms ahead for 2.4 s, then 8 s to draw", early);
    check("before the reveal the view says only who is done, and the secret holds your own pen alone", hidden && game.slots.every((slot) => SketchIt.marks(game)[slot]?.hidden === true));

    // Away Players Are Left Out, No Ink Is 0%
    game.away = new Set([2]);
    for (let now = sketch.drawAt + 3200; now < sketch.until + grace + frame * 2; now += frame) SketchIt.tick(game, now, {}, {}, []);
    const sheets = SketchIt.view(game, sketch.until + 300).sheets ?? {};
    const scored = Object.keys(sheets).join() === "0,1" && sheets[0].percent === 0 && !sheets[0].ink.length && sheets[1].percent > 60 && game.points[1] === sheets[1].percent && game.points[2] === 0;
    check("the time ends the round, everyone present judged, a percent a point, an away player never", scored && game.endedAt !== null && game.endedAt >= sketch.until + grace, JSON.stringify(game.points));
    const ended = game.endedAt ?? 0;
    const next = toRound(game, ended + frame);
    check("the next drawing shows when the reveal ends, with no ink", next.round === 2 && next.at === ended + revealFor && !Object.keys(game.inks).length && game.sheets === null);

    // Nobody Waits For Away Or Gone Players
    const quick = gameOf(3, 13);
    const second = toRound(quick, goAt);
    quick.away = new Set([2]);
    trace(quick, 0, lineOf(second), second.drawAt + 100, 2000);
    quick.slots = [0, 2];
    SketchIt.tick(quick, second.drawAt + 2200, {}, {}, []);
    check("the round ends once everyone present is done", quick.endedAt !== null && quick.endedAt <= second.drawAt + 2200);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 210, 1: 355, 2: 210 }, best: { 0: 88, 1: 81 } });
    const award = SketchIt.award(game);
    const entries = [
        { slot: 0, value: 88, text: "88% Alike" },
        { slot: 1, value: 81, text: "81% Alike" },
    ];
    check("ranked by points, Old Master to the best single drawing", SketchIt.standings(game).map((standing) => standing.score).join() === "210,355,210" && award.title === "Old Master" && !award.lowest && isDeepStrictEqual(award.entries, entries) && SketchIt.resultOf(game, 1) === "355 Points" && SketchIt.scoreOf(SketchIt.view(game, 0), 0) === "210");
    check("the rule and the blurb fit", SketchIt.rule.length <= 70 && SketchIt.blurb.length <= 34);
};

// A Whole Bot Game, Someone Away, Someone Gone
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const positions: Positions = {};
    const faults: string[] = [];
    const percents: number[] = [];
    let largest = 0;
    let calls = 0;
    let now = goAt - 1000;
    const bots = slotsOf(count).map((slot) =>
        botOf(slot, count, (message) => {
            if (message.kind === "point") positions[slot] = { x: Number(message.x), y: Number(message.y) };
            else if (message.kind === "click") clickAt(game, slot, { x: Number(message.x), y: Number(message.y) }, now, slot * 15);
        }),
    );
    let counted = 0;
    for (; now < goAt + 150000 && !SketchIt.done(game, now); now += frame) {
        if (count > 2) game.away = new Set(now > goAt + 8000 && now < goAt + 20000 ? [1] : []);
        if (count > 2 && now > goAt + 30000) game.slots = game.slots.filter((slot) => slot !== 2);
        const pushed: Effect[] = [];
        SketchIt.tick(game, now, Object.fromEntries(Object.entries(positions).filter(([slot]) => !game.away?.has(Number(slot)))), {}, pushed);
        if (!pushed.every(survivesJson)) faults.push("effect");
        const view = SketchIt.view(game, now);
        if (game.sheets && counted !== game.round) {
            counted = game.round;
            percents.push(...Object.values(game.sheets).map((sheet) => sheet.percent));
        }
        for (const slot of game.slots) bots[slot].step((page) => SketchIt.bot(view, { ...page, secret: SketchIt.secret(game, slot) }), SketchIt.control(), positions, now);
        if (Math.round(now / frame) % 6) continue;
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, 11]) {
            const context = fakeContext();
            SketchIt.draw(context, view, { now, positions, you, secret: JSON.parse(JSON.stringify(SketchIt.secret(game, you))), players: slotsOf(count).map((slot) => ({ slot, name: `Bot ${slot}` })) });
            calls += context.calls.count;
        }
    }
    const average = percents.reduce((sum, percent) => sum + percent, 0) / percents.length;
    const length = (now - goAt) / 1000;
    const longest = (firstAfter + rounds * (showFor + vanishFor + drawFor + grace + revealFor)) / 1000 + 1;
    check(`a whole game of ${count} bots runs, draws on every page and lands fair drawings`, !faults.length && SketchIt.done(game, now) && game.round === rounds && largest < 5700 && calls > 1000 && average > 50 && average < 78 && length < longest, faults.length ? [...new Set(faults)].join("; ") : `${average.toFixed(0)}% on average, ${Math.min(...percents)} to ${Math.max(...percents)}, view ${largest} bytes, ${length.toFixed(1)} s`);
};

export async function run({ check, fakeContext }: Harness) {
    drawingChecks(check);
    percentChecks(check);
    penChecks(check);
    inkChecks(check);
    secretChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

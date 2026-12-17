import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import MiniGolf, { type Ball, type Hole, type MiniGolfGame, aimLeast, armsAt, awayFrom, ballRadius, barAt, bestPay, clearTo, courseOf, cupRadius, dropSpeed, gainsOf, holeFor, holes, layouts, pageAhead, payFor, planOf, pull, puttOf, quickest, resultFor, rollOf, slowdown, wayLeft, wetFor, yourBall } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/MiniGolf.ts";
import { apart, nearestOn } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { boardHeight, boardWidth, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, goAt, names, slotsOf, sounds, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed = count): MiniGolfGame => MiniGolf.start(slotsOf(count), seeded(seed), goAt);
const every: Hole[] = layouts.flatMap((list, index) => list.flatMap((_, layout) => [false, true].flatMap((across) => [false, true].map((down) => ({ round: index + 1, layout, place: (index + layout) % holes, across, down, at: goAt, until: goAt + holeFor })))));
const still = (spot: Point, at = goAt, putts = 0): Ball => ({ x: spot.x, y: spot.y, speedX: 0, speedY: 0, at, putts });
const toward = (from: Point, angle: number, speed: number): Point => ({ x: from.x + (Math.cos(angle) * speed) / pull, y: from.y + (Math.sin(angle) * speed) / pull });

const clickAt = (game: MiniGolfGame, slot: number, aim: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    MiniGolf.click(game, slot, { kind: "click", x: aim.x, y: aim.y, lag }, now, effects);
    return effects;
};
const runs = (game: MiniGolfGame, from: number, to: number) => {
    const effects: Effect[] = [];
    for (let now = from; now < to; now += frame) MiniGolf.tick(game, now, {}, {}, effects);
    return effects;
};
const nearCup = (game: MiniGolfGame, slot: number, putts: number) => {
    const { cup, way } = courseOf(game.hole);
    const before = way[way.length - 2];
    const far = apart(cup, before);
    game.balls[slot] = still({ x: cup.x + ((before.x - cup.x) * 120) / far, y: cup.y + ((before.y - cup.y) * 120) / far }, goAt, putts - 1);
    return cup;
};

const courseChecks = (check: Check) => {
    const faults: string[] = [];
    for (const hole of every) {
        const course = courseOf(hole);
        const name = `${hole.round} ${hole.layout}`;
        const legs = [course.tee, ...course.way].map((spot) => {
            const pipe = course.pipes.find(({ from }) => apart(from, spot) < 1);
            return pipe ? { x: pipe.to.x + pipe.way.x * 34, y: pipe.to.y + pipe.way.y * 34 } : spot;
        });
        if (!course.way.every((spot, index) => clearTo(course, legs[index], spot))) faults.push(`${name} has no clear way`);
        if (course.walls.some(({ from }) => from.x < 40 || from.x > boardWidth - 40 || from.y < hudHeight + 90 || from.y > boardHeight - hudHeight - 60)) faults.push(`${name} reaches the bars`);
        if (course.cup.y < hudHeight + 170) faults.push(`${name} hides its flag`);
        for (const bar of course.bars) for (let since = 0; since < 4000; since += 50) if (Math.abs(bar.upright ? barAt(bar, since).to.y - bar.y : barAt(bar, since).to.x - bar.x) > bar.rail) faults.push(`${name} bar leaves its rail`);
        for (const { x, y, reach } of course.rotors) if (course.walls.some((wall) => apart(wall.from, { x, y }) > 1 && apart(nearestOn(wall.from, wall.to, { x, y }), { x, y }) - wall.radius < reach + ballRadius * 2)) faults.push(`${name} rotor pins a ball`);
        for (const { x, y, wide, high } of course.ponds) if ([course.tee, course.cup].some((spot) => Math.abs(spot.x - x) < wide + 40 && Math.abs(spot.y - y) < high + 40)) faults.push(`${name} pond too near`);
        const { mark } = course;
        for (const across of [-168, -80, 0, 80, 168]) for (const down of [-242, -100, 40, 142]) if (!awayFrom(course, { x: mark.x + across * mark.size, y: mark.y + down * mark.size }, 14)) faults.push(`${name} landmark on the green`);
    }
    check("24 holes either way round lie clear of the bars, each with an open way, nothing pinned and its landmark beside it", !faults.length && layouts.length === holes && layouts.every((list) => list.length === 4) && every.length === 96, faults.slice(0, 3).join("; "));

    const kinds = ["bars", "sands", "bumpers", "ponds", "rotors", "pipes", "ices", "slopes"] as const;
    const spread = kinds.map((kind) => layouts.flat().filter((layout) => layout[kind]?.length).length);
    check("eight kinds of thing lie spread over the holes, each on three at least, and no two holes look alike", spread.every((count) => count >= 3) && new Set(layouts.flat().map((layout) => JSON.stringify({ ...layout, mark: null }))).size === 24, kinds.map((kind, index) => `${kind} ${spread[index]}`).join(", "));

    const putts = layouts.flatMap((list, index) =>
        list.map((_, layout) => {
            const hole = every.find((other) => other.round === index + 1 && other.layout === layout && other.across === Boolean(layout % 2) && other.down === layout > 1)!;
            let [roll, count] = [rollOf(hole, still(courseOf(hole).tee)), 0];
            while (roll.in === null && count < 9) {
                const { angle, held } = planOf(hole, roll);
                roll = rollOf(hole, puttOf(roll.rest, { x: roll.rest.x + Math.cos(angle) * held, y: roll.rest.y + Math.sin(angle) * held }, roll.restAt + 1000, ++count));
            }
            return roll.in === null ? 99 : count;
        }),
    );
    check("every hole can be played in within 5 putts", Math.max(...putts) <= 5, putts.join(" "));

    const faultsOfGames: string[] = [];
    const seen = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
        const game = gameOf(2, seed);
        if (new Set(game.places).size !== holes) faultsOfGames.push("a place twice");
        seen.add(`${game.hole.layout} ${game.hole.place} ${game.hole.across} ${game.hole.down}`);
    }
    check("a game goes through six places, in another order each time", !faultsOfGames.length && seen.size > 25, `${seen.size} first holes from 40 seeds`);
};

const featureChecks = (check: Check) => {
    const at = (round: number, layout: number) => every.find((hole) => hole.round === round && hole.layout === layout)!;
    const canal = at(3, 2);
    const [pond] = courseOf(canal).ponds;
    const before = { x: pond.x - 220, y: pond.y };
    const wet = rollOf(canal, puttOf(before, toward(before, 0, 700), goAt, 1));
    check("a ball in the water comes back to where it was putted", wet.wet !== null && wet.in === null && isDeepStrictEqual(wet.rest, before) && wet.restAt === wet.wet + wetFor);

    const islands = at(3, 0);
    const [pipe] = courseOf(islands).pipes;
    const tubed = rollOf(islands, puttOf({ x: pipe.from.x - 200, y: pipe.from.y }, toward({ x: pipe.from.x - 200, y: pipe.from.y }, 0, 620), goAt, 1));
    check("a pipe carries the ball to the other green, where it rolls on", tubed.under.length === 1 && tubed.rest.x > pipe.to.x + 100 && wayLeft(courseOf(islands), tubed.rest) < 700, `${tubed.rest.x.toFixed(0)}, ${tubed.rest.y.toFixed(0)}`);

    const rink = at(4, 1);
    const [ice] = courseOf(rink).ices;
    const far = (hole: Hole, from: Point) => apart(from, rollOf(hole, puttOf(from, toward(from, 0, 400), goAt, 1)).rest);
    const onIce = far(rink, { x: ice.x - 260, y: ice.y - 130 });
    const slope = at(1, 3);
    const [fall] = courseOf(slope).slopes;
    const from = { x: fall.x - 40, y: fall.y - 100 };
    const down = rollOf(slope, puttOf(from, toward(from, 0, 300), goAt, 1)).rest;
    check("ice carries a ball further, and a slope pulls it down", onIce > (400 * 400) / (2 * slowdown) + 90 && Math.abs(down.y - from.y) > 30 && Math.sign(down.y - from.y) === fall.push.y, `${onIce.toFixed(0)} px, ${down.y - from.y}`);

    const cross = at(3, 1);
    const [rotor] = courseOf(cross).rotors;
    const arms = armsAt(rotor, 300);
    const square = arms.every(({ from: start, to }) => Math.abs(apart(start, to) / 2 - (rotor.reach - 11)) < 0.01);
    const turned = [0, 1100].map((since) => armsAt(rotor, since)[0].to);
    const through = rollOf(cross, puttOf({ x: rotor.x - 300, y: rotor.y + 60 }, toward({ x: rotor.x - 300, y: rotor.y + 60 }, 0, 900), goAt, 1));
    check("the windmill turns by the clock and knocks the ball about", square && Math.abs(turned[0].x - turned[1].x) < 0.01 && through.hits.length > 0);
};

const rollChecks = (check: Check) => {
    const plain = puttOf({ x: 500, y: 500 }, { x: 600, y: 500 }, 0, 1);
    const most = puttOf({ x: 500, y: 500 }, { x: 1900, y: 900 }, 0, 1);
    check("a putt goes toward the pointer, harder the farther it is, up to the most", plain.speedX === 100 * pull && plain.speedY === 0 && Math.abs(Math.hypot(most.speedX, most.speedY) - quickest) < 1);

    const random = seeded(4);
    const faults: string[] = [];
    let [deepest, longest, sunk] = [0, 0, 0];
    for (let count = 0; count < 576; count++) {
        const hole = every[count % every.length];
        const course = courseOf(hole);
        const from = course.way[count % course.way.length] === course.cup ? course.tee : course.way[count % course.way.length];
        const at = Math.round(between(random, goAt, goAt + holeFor));
        const ball = puttOf(from, toward(from, between(random, 0, Math.PI * 2), between(random, 200, quickest)), at, 1);
        const roll = rollOf(hole, ball);
        const rest = roll.path[roll.path.length - 1];
        for (const [step, spot] of roll.path.entries()) if (step % 3 === 0 && !roll.under.some(([start, end]) => at + step * 8.34 > start - 20 && at + step * 8.33 < end + 20)) for (const wall of course.walls) deepest = Math.max(deepest, wall.radius + ballRadius - apart(nearestOn(wall.from, wall.to, spot), spot));
        if (rest.x < 100 || rest.x > 1820 || rest.y < 160 || rest.y > 940) faults.push(`left the green to ${rest.x}, ${rest.y}`);
        longest = Math.max(longest, roll.restAt - at);
        if (roll.in !== null) sunk++;
        if (roll.in !== null && apart(rest, course.cup) > cupRadius) faults.push("in beside the cup");
        if (course.rotors.some((rotor) => apart(rotor, roll.rest) < rotor.reach + ballRadius - 1)) faults.push(`rests under the windmill of ${hole.round} ${hole.layout}`);
        if (course.ponds.some(({ x, y, wide, high }) => ((roll.rest.x - x) / wide) ** 2 + ((roll.rest.y - y) / high) ** 2 < 1)) faults.push("rests in the water");
if (roll.in === null && roll.wet === null && course.bars.some((bar) => Math.abs(bar.upright ? rest.x - bar.x : rest.y - bar.y) < 29 && Math.abs(bar.upright ? rest.y - bar.y : rest.x - bar.x) < bar.rail)) faults.push(`rests under the bar of ${hole.round} ${hole.layout}`);
        if (count < 60 && !isDeepStrictEqual(roll, rollOf(hole, JSON.parse(JSON.stringify(ball))))) faults.push("not twice the same");
    }
    check("576 putts stay on the greens, come to rest clear of bars, windmills and water and roll twice the same", !faults.length && deepest < 8 && longest < 7900, faults.slice(0, 3).join("; ") || `${sunk} in, ${deepest.toFixed(1)} px deep, ${(longest / 1000).toFixed(1)}s at most`);

    const hole = every[0];
    const { cup } = courseOf(hole);
    const over = (speed: number) => rollOf(hole, puttOf({ x: cup.x, y: cup.y + 120 }, toward({ x: cup.x, y: cup.y + 120 }, -Math.PI / 2, speed), goAt, 1)).in !== null;
    check("a ball drops in when it is slow enough over the cup", over(400) && over(dropSpeed + 30) && !over(1300) && !over(Math.sqrt(2 * slowdown * 60)));
};

const puttChecks = (check: Check) => {
    const game = gameOf(3, 5);
    const { tee, way } = courseOf(game.hole);
    const near = { x: tee.x + (way[0].x - tee.x) / 3, y: tee.y + (way[0].y - tee.y) / 3 };
    const early = clickAt(game, 0, way[0], goAt - 10);
    const beside = clickAt(game, 0, { x: tee.x + aimLeast - 2, y: tee.y }, goAt + 100);
    const putt = clickAt(game, 0, near, goAt + 200, 80);
    check("no putt before go or right on the ball, and one counts when its player saw it", !early.length && !beside.length && sounds(putt).startsWith("stack 0") && game.balls[0].at === goAt + 120 && game.balls[0].putts === 1);

    const rest = rollOf(game.hole, game.balls[0]).restAt;
    const during = clickAt(game, 0, tee, rest - pageAhead - 5);
    const after = clickAt(game, 0, tee, rest - pageAhead + 5);
    check("the next putt waits until the ball lies still", !during.length && after.length > 0 && game.balls[0].at === rest && game.balls[0].putts === 2);

    const view = { hole: game.hole, balls: { 1: still(tee) } };
    const page = { you: 1, clickedAt: goAt + 1000, pointer: way[0] };
    const shown = yourBall(view, { ...page, now: goAt + 1010 });
    clickAt(game, 1, way[0], goAt + 1090, 90);
    const same = isDeepStrictEqual(shown?.ball, game.balls[1]);
    const lost = yourBall(view, { ...page, now: goAt + 1700 })?.ball.putts;
    const said = yourBall({ hole: game.hole, balls: { 1: game.balls[1] } }, { ...page, now: goAt + 1120 });
    check("your own ball leaves at your click, as the host will say, and comes back when it never does", same && lost === 0 && said?.early === 0 && said.ball.putts === 1);
};

const payChecks = (check: Check) => {
    check("one putt pays 6, then 5, 4, 3, 2 and 1 at least", [1, 2, 3, 4, 5, 6, 9].map(payFor).join() === "6,5,4,3,2,1,1" && bestPay === 6);

    const game = gameOf(4, 9);
    for (const [slot, putts] of [[0, 1], [1, 3], [2, 1]]) clickAt(game, slot, nearCup(game, slot, putts), goAt + 1000 + slot * 300);
    const gains = gainsOf(game.hole, game.balls);
    runs(game, goAt, goAt + 6000);
    const waits = game.endedAt === null;
    runs(game, goAt + 6000, goAt + holeFor + grace + frame * 2);
    check("the first in gets 1 more, whoever is not in gets nothing, and the hole waits its 18s for them", waits && isDeepStrictEqual(gains, { 0: 7, 1: 4, 2: 6, 3: 0 }) && isDeepStrictEqual(game.points, { 0: 7, 1: 4, 2: 6, 3: 0 }) && isDeepStrictEqual(game.aces, { 0: 1, 1: 0, 2: 1, 3: 0 }) && game.endedAt! - goAt - holeFor - grace < frame * 2, JSON.stringify(gains));

    const award = MiniGolf.award(game);
    check("ranked by points, Hole in One to the most holes in one", award.title === "Hole in One" && isDeepStrictEqual(award.entries, [{ slot: 0, value: 1, text: "1 Hole" }, { slot: 2, value: 1, text: "1 Hole" }]) && MiniGolf.standings(game).map(({ score }) => score).join() === "7,4,6,0" && MiniGolf.resultOf(game, 1) === "4 Points");

    const late = gameOf(2, 9);
    const cup = nearCup(late, 0, 2);
    const missed = clickAt(late, 0, cup, goAt + holeFor + 60, 40);
    const made = clickAt(late, 0, cup, goAt + holeFor + 60, 90);
    runs(late, goAt + holeFor + 60, goAt + holeFor + 3000);
    check("a putt seen before the time is up still rolls out and counts, one after does not", !missed.length && made.length > 0 && late.points[0] === 6);

    const quick = gameOf(3, 12);
    quick.away = new Set([2]);
    for (const slot of [0, 1]) clickAt(quick, slot, nearCup(quick, slot, 1), goAt + 100);
    const inAt = rollOf(quick.hole, quick.balls[0]).in!;
    runs(quick, goAt, inAt + grace + frame * 2);
    const closed = quick.endedAt! - inAt - grace < frame * 2;
    const ended = quick.endedAt!;
    runs(quick, ended, ended + resultFor - lead - frame);
    const before = quick.hole.round;
    runs(quick, ended + resultFor - lead - frame, ended + resultFor + frame);
    check("a hole closes once everyone present is in, never waiting for an away player, and the next tees up 2.5s later", closed && before === 1 && quick.hole.round === 2 && quick.hole.at === ended + resultFor && quick.balls[0].putts === 0 && quick.gains === null);
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 20 + count);
    const faults: string[] = [];
    const [shown, seen] = [new Set<string>(), new Set<string>()];
    let [largest, now] = [0, goAt - 1000];
    const at: { [slot: number]: Point } = {};
    const bots = slotsOf(count).map((slot) => botOf(slot, count, (message) => {
        if (message.kind === "point") at[slot] = { x: Number(message.x), y: Number(message.y) };
        else if (message.kind === "click") MiniGolf.click(game, slot, { ...message, lag: 0 }, now, []);
    }));
    for (let tick = 0; now < goAt + 140000 && !MiniGolf.done(game, now); tick++, now += frame) {
        if (count > 2 && now > goAt + 9000 && game.slots.length === count) game.slots = game.slots.slice(0, -1);
        game.away = new Set(count > 2 && now > goAt + 4000 && now < goAt + 14000 ? [1] : []);
        const view = MiniGolf.view(game);
        for (const bot of bots) bot.step((page) => MiniGolf.bot(view, page), MiniGolf.control(), at, now);
        MiniGolf.tick(game, now, at, {}, []);
        if (tick % 40) continue;
        largest = Math.max(largest, JSON.stringify(view).length);
        shown.add(`${view.hole.round} ${view.endedAt === null ? "play" : "cards"}`);
        seen.add(`${view.hole.place}`);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, undefined]) MiniGolf.draw(fakeContext(), view, { now, you, positions: at, pointer: at[you ?? -1], players: game.slots.map((slot) => ({ slot, name: names[slot] })) });
    }
    const points = game.slots.map((slot) => game.points[slot]);
    const seconds = (now - goAt) / 1000;
    check(`a whole game with ${count} bots runs, views and draws in every phase, someone leaving and away`, !faults.length && MiniGolf.done(game, now) && shown.size === holes * 2 && seen.size === holes && largest < 3000 && new Set(points).size > 1 && Math.max(...points) >= 14 && seconds > 70 && seconds < 130, faults[0] ?? `${points.join(", ")} points, view ${largest} bytes, ${seconds.toFixed(1)} s`);
};

export async function run({ check, fakeContext }: Harness) {
    courseChecks(check);
    featureChecks(check);
    rollChecks(check);
    puttChecks(check);
    payChecks(check);
    const [one, other] = [gameOf(6, 77), gameOf(6, 77)];
    check("the same seed lays out the same holes, every pointer hidden", isDeepStrictEqual(MiniGolf.view(one), MiniGolf.view(other)) && Object.values(MiniGolf.marks(one)).every((mark) => mark?.hidden));
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

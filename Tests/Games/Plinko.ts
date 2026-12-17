import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import Plinko, { type PlinkoGame, ballRadius, boardOf, calm, dropAfter, dropY, fallMost, fallOf, field, hopEvery, jackpot, lively, pickFor, roomFor, rounds, showFor, slidersAt, slotCount, slotX, startsOf, values, worthAt, yourSpot } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Plinko.ts";
import { nearestOn } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { frame, goAt, names, slotsOf, sounds, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed = count): PlinkoGame => Plinko.start(slotsOf(count), seeded(seed), goAt);
const every = [...calm, ...lively];
const dropOf = (seed: number, round: number, kind = every[seed % every.length]) => ({ seed, kind, round, at: goAt, until: goAt + pickFor });

const clickAt = (game: PlinkoGame, slot: number, x: number, now: number, lag = 0, y = 500) => {
    const effects: Effect[] = [];
    Plinko.click(game, slot, { kind: "click", x, y, lag }, now, effects);
    return effects;
};
const runs = (game: PlinkoGame, from: number, to: number) => {
    const effects: Effect[] = [];
    for (let now = from; now < to; now += frame) Plinko.tick(game, now, {}, {}, effects);
    return effects;
};

interface Solid {
    from: Point;
    to: Point;
    radius: number;
}
const gapOf = (one: Solid, other: Solid): number => {
    const far = (line: Solid, spot: Point) => { const { x, y } = nearestOn(line.from, line.to, spot); return Math.hypot(x - spot.x, y - spot.y); };
    return Math.min(far(one, other.from), far(one, other.to), far(other, one.from), far(other, one.to)) - one.radius - other.radius;
};

const boardChecks = (check: Check) => {
    const faults: string[] = [];
    const orders = new Set<string>();
    for (let seed = 0; seed < every.length * 6; seed++) {
        const round = 1 + (seed % rounds);
        const drop = dropOf(seed, round, every[seed % every.length]);
        const { pegs, rails, wheels, sliders, values: worth } = boardOf(drop);
        orders.add(worth.join());
        if ([...worth].sort((one, other) => one - other).join() !== values.map((value) => (round === rounds ? value * 2 : value)).join()) faults.push(`worth ${worth.join()}`);
        const solids: Solid[] = [...pegs.map((peg) => ({ from: peg, to: peg, radius: peg.radius })), ...wheels.map((wheel) => ({ from: wheel, to: wheel, radius: wheel.reach })), ...rails.map(({ from, to }) => ({ from, to, radius: 7 }))];
        const chain = solids.map((_, index) => index);
        for (const [index, one] of solids.entries()) for (let next = index + 1; next < solids.length; next++) if (gapOf(one, solids[next]) < 1) chain.fill(chain[index], next, next + 1);
        for (const [index, one] of solids.entries()) for (let next = index + 1; next < solids.length; next++) { const gap = gapOf(one, solids[next]); if (gap > 1 && gap < roomFor && chain[index] !== chain[next]) faults.push(`a gap of ${gap.toFixed(0)} on ${drop.kind} ${seed}`); }
        for (const peg of pegs) for (const y of sliders) if (Math.abs(peg.y - y) - peg.radius - 12 < roomFor) faults.push(`a peg in a slider's way on ${seed}`);
    }
    check("16 kinds of board filled by the seed, worth 0 to 10 in 9 slots and double in the last round, every gap wider than a ball", !faults.length && every.length === 16 && orders.size > 80 && values.length === slotCount && Math.max(...values) === jackpot, faults.slice(0, 3).join("; ") || `${orders.size} orders`);

    const games = Array.from({ length: 60 }, (_, seed) => gameOf(2, seed + 1).order);
    check("no kind comes twice in a game, the first two stand still, and games differ", games.every((order) => order.length === rounds && new Set(order).size === rounds && calm.includes(order[0]) && calm.includes(order[1]) && order.filter((kind) => lively.includes(kind)).length === 4) && new Set(games.map((order) => order.join())).size === 60);

    const board = boardOf(dropOf(3, 3, "sliders"));
    const spots = Array.from({ length: 1500 }, (_, step) => slidersAt(board, step * frame));
    const fastest = Math.max(...spots.slice(1).flatMap((row, step) => row.map(({ x }, index) => Math.abs(x - spots[step][index].x))));
    const reach = [Math.min(...spots.flat().map(({ x }) => x)), Math.max(...spots.flat().map(({ x }) => x))];
    check("the sliding bumpers go to and fro without a jump and leave room for a ball at the wall", board.sliders.length === 3 && reach[0] - 58 - field.left > ballRadius * 2 && field.right - reach[1] - 58 > ballRadius * 2 && fastest < 9, `${reach.map(Math.round).join(" to ")}, ${fastest.toFixed(1)} px a frame`);

    const hopping = dropOf(4, 3, "hops");
    const row = (at: number) => Array.from({ length: slotCount }, (_, slot) => worthAt(hopping, slot, at));
    const [first, second] = [row(goAt + 10), row(goAt + hopEvery + 10)];
    check("where the prizes move, each goes one slot on every second", isDeepStrictEqual(second, [first.at(-1), ...first.slice(0, -1)]) && isDeepStrictEqual(row(goAt + hopEvery * slotCount + 10), first) && worthAt(dropOf(4, 3, "rows"), 2, goAt) === worthAt(dropOf(4, 3, "rows"), 2, goAt + 5000));
};

const fallChecks = (check: Check) => {
    const random = seeded(6);
    const faults: string[] = [];
    const slots = new Set<number>();
    let [longest, total, balls] = [0, 0, 0];
    for (let count = 0; count < every.length * 4; count++) {
        const drop = dropOf(count * 31 + 5, 1 + (count % rounds), every[count % every.length]);
        const same = count % 5 === 0;
        const picks = new Map(slotsOf(count % 3 ? 10 : 2).map((slot) => [slot, same ? 900 : Math.round(between(random, field.left + ballRadius, field.right - ballRadius))]));
        const fall = { starts: startsOf(picks), at: drop.until + dropAfter };
        const fallen = fallOf(drop, fall);
        if (count < 12 && !isDeepStrictEqual(fallen, fallOf(drop, JSON.parse(JSON.stringify(fall))))) faults.push("not twice the same");
        for (const slot of picks.keys()) {
            const landing = fallen.landings[slot];
            if (!landing) {
                faults.push(`seat ${slot} never landed on ${drop.seed}`);
                continue;
            }
            balls++;
            slots.add(landing.slot);
            total += landing.at - fall.at;
            longest = Math.max(longest, landing.at - fall.at);
            const end = fallen.paths[slot].at(-1)!;
            if (Math.abs(end.x - slotX(landing.slot)) > 58) faults.push("landed between two slots");
            if (fallen.paths[slot].some(({ x }) => x < field.left + ballRadius - 0.01 || x > field.right - ballRadius + 0.01)) faults.push("left the board");
        }
    }
    check("on every kind of board each ball lands in a slot in about 3.5s, twice the same from the same drop", !faults.length && slots.size === slotCount && longest < fallMost && total / balls > 2500 && total / balls < 4500, faults.slice(0, 3).join("; ") || `${balls} balls, ${(total / balls / 1000).toFixed(1)}s on average, ${(longest / 1000).toFixed(1)}s at most`);

    const starts = startsOf(new Map([[4, 900], [1, 910], [2, 1200]]));
    const { paths } = fallOf(dropOf(9, 1, "rows"), { starts, at: goAt });
    const closest = Math.min(...paths[4].slice(0, paths[1].length).map((spot, step) => (paths[1][step] ? Math.hypot(spot.x - paths[1][step].x, spot.y - paths[1][step].y) : Infinity)));
    check("two balls on one spot drop one above the other, the first click first, and bump instead of passing through", starts[4].y === dropY && starts[1].y < dropY - ballRadius && starts[2].y === dropY && closest > ballRadius, `${closest.toFixed(0)} px apart at least`);
};

const pickChecks = (check: Check) => {
    const game = gameOf(3, 5);
    const early = clickAt(game, 0, 700, goAt - 5);
    const beside = clickAt(game, 0, 200, goAt + 100);
    const first = clickAt(game, 0, 700, goAt + 200);
    const again = clickAt(game, 0, 800.4, goAt + pickFor + 60, 90);
    const late = clickAt(game, 0, 900, goAt + pickFor + 60, 40);
    check("a click on the board picks a spot by seen time and can be changed until the lock", !early.length && !beside.length && sounds(first) === "tick 0" && sounds(again) === "tick 0" && !late.length && Plinko.secret(game, 0) === 800);
    const view = Plinko.view(game);
    check("before the lock the view says who picked and never where", view.picked.join() === "0" && view.fall === null && !JSON.stringify(view).includes("800") && Plinko.secret(game, 1) === null);

    const page = { now: goAt + 1010, secret: null, clickedAt: goAt + 1000, pointer: { x: 640, y: 300 } };
    const fresh = { drop: dropOf(3, 1) };
    check("your own pick shows at your click, and goes again when the host never heard it", yourSpot(fresh, page) === 640 && yourSpot(fresh, { ...page, now: goAt + 1700 }) === null && yourSpot(fresh, { ...page, now: goAt + 1700, secret: 640 }) === 640);
};

const payChecks = (check: Check) => {
    const game = gameOf(4, 8);
    game.away = new Set([3]);
    clickAt(game, 0, 700, goAt + 200);
    clickAt(game, 1, 1100, goAt + 300);
    const locked = runs(game, goAt, goAt + pickFor + grace + frame);
    const { landings, endsAt } = fallOf(game.drop, game.fall!);
    const worth = [0, 1].map((slot) => worthAt(game.drop, landings[slot].slot, landings[slot].at));
    runs(game, goAt + pickFor + grace + frame, landings[0].at - frame);
    const before = game.points[0];
    runs(game, landings[0].at, endsAt + frame);
    check("after the 5s all balls drop together, and each is paid its slot as it lands", locked.some((effect) => effect.kind === "sound" && effect.name === "glide" && effect.at === game.drop.until + dropAfter) && before === 0 && isDeepStrictEqual(game.points, { 0: worth[0], 1: worth[1], 2: 0, 3: 0 }), `${worth.join(" and ")} points`);
    const next = endsAt + showFor;
    runs(game, endsAt + frame, next - lead - frame);
    const round = game.drop.round;
    runs(game, next - lead - frame, next);
    check("the next board comes 2s after the last ball landed, announced, with no picks", round === 1 && game.drop.round === 2 && game.drop.at === next && Plinko.view(game).picked.length === 0 && game.fall === null);

    const left = gameOf(3, 4);
    for (const slot of left.slots) clickAt(left, slot, 600 + slot * 200, goAt + 100);
    runs(left, goAt, goAt + pickFor + grace + frame);
    left.slots = [0, 2];
    runs(left, goAt + pickFor + grace + frame, goAt + pickFor + 9000);
    check("someone leaving while their ball falls is paid nothing and stops nothing", left.points[1] === 0 && left.drop.round === 2);

    const ranked = gameOf(3, 3);
    Object.assign(ranked, { points: { 0: 12, 1: 30, 2: 5 }, jackpots: { 0: 1, 1: 2, 2: 0 } });
    const award = Plinko.award(ranked);
    check("ranked by points, High Roller to the most jackpots, 1 at least", award.title === "High Roller" && isDeepStrictEqual(award.entries, [{ slot: 0, value: 1, text: "1 Jackpot" }, { slot: 1, value: 2, text: "2 Jackpots" }]) && Plinko.standings(ranked).map(({ score }) => score).join() === "12,30,5" && Plinko.resultOf(ranked, 1) === "30 Points");
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 40 + count);
    const faults: string[] = [];
    const shown = new Set<string>();
    let [largest, now] = [0, goAt - 1000];
    const at: { [slot: number]: Point } = {};
    const bots = slotsOf(count).map((slot) => botOf(slot, count, (message) => {
        if (message.kind === "point") at[slot] = { x: Number(message.x), y: Number(message.y) };
        else if (message.kind === "click") Plinko.click(game, slot, { ...message, lag: 0 }, now, []);
    }));
    for (let tick = 0; now < goAt + 140000 && !Plinko.done(game, now); tick++, now += frame) {
        if (count > 2 && now > goAt + 20000 && game.slots.length === count) game.slots = game.slots.slice(0, -1);
        const view = Plinko.view(game);
        for (const bot of bots) bot.step((page) => Plinko.bot(view, page), Plinko.control(), at, now);
        Plinko.tick(game, now, at, {}, []);
        if (tick % 30) continue;
        largest = Math.max(largest, JSON.stringify(view).length);
        shown.add(`${view.drop.round} ${view.fall ? "fall" : "pick"}`);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, undefined]) Plinko.draw(fakeContext(), view, { now, you, positions: at, pointer: at[you ?? -1], secret: Plinko.secret(game, you ?? -1), players: game.slots.map((slot) => ({ slot, name: names[slot] })) });
    }
    const points = game.slots.map((slot) => game.points[slot]);
    const seconds = (now - goAt) / 1000;
    check(`a whole game with ${count} bots runs, views and draws in every phase`, !faults.length && Plinko.done(game, now) && shown.size === rounds * 2 && largest < 2000 && new Set(points).size > 1 && Math.min(...points) > 0 && seconds > 75 && seconds < 115, faults[0] ?? `${points.join(", ")} points, view ${largest} bytes, ${seconds.toFixed(1)} s`);
};

export async function run({ check, fakeContext }: Harness) {
    boardChecks(check);
    fallChecks(check);
    pickChecks(check);
    payChecks(check);
    const [one, other] = [gameOf(6, 77), gameOf(6, 77)];
    check("the same seed builds the same board, every pointer hidden", isDeepStrictEqual(boardOf(one.drop), boardOf(other.drop)) && Object.values(Plinko.marks(one)).every((mark) => mark?.hidden));
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

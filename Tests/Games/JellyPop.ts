import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { luckyFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/Lucky.ts";
import JellyPop, { type Bench, type JellyPopGame, type Turn, beatFor, boxFor, boxesIn, cellSize, centreOf, columns, jellyAt, kinds, layoutOf, left, length, looksEach, movesIn, payOf, placeAt, posesOf, pressed, rainbow, rows, rowsIn, runOn, shapes, stuckFor, swapFor, swapped, top, turnsOf, ways } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/JellyPop.ts";
import { between, pick, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, boardWidth } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { average, frame, goAt, playBots, slotsOf, sounds } from "../Shared.ts";

const codes = [...Array(shapes.length * ways.length * 2).keys()];
const startOf = (count: number, seed: number): JellyPopGame => JellyPop.start(slotsOf(count), seeded(seed), goAt);
const gameOf = (count: number, seed: number, code = 0): JellyPopGame => Object.assign(startOf(count, seed), { layouts: [code, code, code] });
const turnsIn = (game: JellyPopGame, slot: number, place = 0) => turnsOf(game, place, game.benches[slot].swaps);
const benchOf = (game: JellyPopGame, slot: number) => JellyPop.secret(game, slot) as Bench;
const wrongIn = (box: number[]) => {
    const right = new Set(movesIn(box).map(({ cell, to }) => `${cell} ${to}`));
    const cell = box.findIndex((jelly, at) => jelly >= 0 && at % columns < columns - 1 && box[at + 1] >= 0 && !right.has(`${at} ${at + 1}`));
    return { cell, to: cell + 1 };
};

const tickAt = (game: JellyPopGame, now: number) => {
    const effects: Effect[] = [];
    JellyPop.tick(game, now, {}, {}, effects);
    return effects;
};

const clickAt = (game: JellyPopGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    JellyPop.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

const swapAt = (game: JellyPopGame, slot: number, { cell, to }: { cell: number; to: number }, now: number, lag = 0) => {
    clickAt(game, slot, centreOf(cell), now - 1, lag);
    return clickAt(game, slot, centreOf(to), now, lag);
};

const boxChecks = (check: Check) => {
    const inside = left >= 160 && top >= 110 && left + columns * cellSize <= boardWidth - 160 && top + rows * cellSize <= boardHeight - 110;
    const sizes = codes.map((code) => layoutOf(code).cells.length);
    const moves = codes.map((code) => movesIn(turnsIn(gameOf(2, code + 1, code), 0)[0].box).length);
    const faults = codes.filter((code) => {
        const { cells, lanes, way } = layoutOf(code);
        const [{ box }] = turnsIn(gameOf(2, code + 1, code), 0);
        const straight = lanes.every((lane) => lane.every((cell, place) => !place || (Math.sign(centreOf(cell).x - centreOf(lane[place - 1]).x) === way[0] && Math.sign(centreOf(cell).y - centreOf(lane[place - 1]).y) === way[1])));
        return lanes.flat().length !== cells.length || !straight || cells.some((cell) => box[cell] < 0 || box[cell] >= kinds) || box.filter((jelly) => jelly >= 0).length !== cells.length || rowsIn(box, 1).length;
    });
    check("twelve shapes of box, each sliding four ways, hold 90 to 130 jellies clear of both bars and start without a row", inside && shapes.length === 12 && Math.min(...sizes) >= 90 && Math.max(...sizes) <= 130 && !faults.length, faults.join() || `${Math.min(...sizes)} to ${Math.max(...sizes)} jellies`);
    check("every box starts with 5 to 15 moves", Math.min(...moves) >= 5 && Math.max(...moves) <= 15, `${Math.min(...moves)} to ${Math.max(...moves)}`);
    const plays = Array.from({ length: 60 }, (_, seed) => startOf(4, seed + 1));
    const apart = plays.every(({ layouts }) => layouts.length === boxesIn && new Set(layouts.map((code) => Math.floor(code / 8))).size === boxesIn && new Set(layouts.map((code) => (code % 8) >> 1)).size === boxesIn);
    check("three boxes a game of other shapes that slide other ways, six of eighteen jellies, hardly two plays alike", apart && kinds * looksEach === 18 && new Set(plays.map(({ layouts, looks }) => `${layouts} ${looks}`)).size === plays.length && new Set(plays.map(({ looks }) => looks)).size > 50);
    const game = startOf(3, 9);
    const move = movesIn(turnsIn(game, 0)[0].box)[0];
    for (const slot of [0, 2]) swapAt(game, slot, move, goAt + 500 + slot * 700);
    check("everybody starts with the same box and gets the same jellies after the same swap", isDeepStrictEqual(turnsIn(game, 0).at(-1)!.box, turnsIn(game, 2).at(-1)!.box) && !isDeepStrictEqual(turnsIn(game, 0).at(-1)!.box, turnsIn(game, 1).at(-1)!.box));
};

const swapChecks = (check: Check) => {
    const faults = [0, 2, 4, 6, 21, 43, 76, 87].filter((code) => {
        const game = gameOf(2, 5, code);
        const layout = layoutOf(code);
        swapAt(game, 0, movesIn(turnsIn(game, 0)[0].box).find(({ long }) => long === 3)!, goAt + 500, 40);
        const [, swap, pop] = turnsIn(game, 0);
        const slides = layout.lanes.every((lane) => {
            const kept = lane.filter((cell) => !pop.gone.includes(cell));
            const come = lane.length - kept.length;
            return lane.every((cell, place) => (place < come ? pop.behind[cell] === come && pop.box[cell] >= 0 : lane[place - pop.behind[cell]] === kept[place - come] && pop.box[cell] === swap.box[kept[place - come]]));
        });
        const at = (age: number) => posesOf(layout, turnsIn(game, 0).slice(0, 3), pop.at + age);
        const overlaps = [0, 60, 140, 240, 360].some((age) => layout.lanes.some((lane) => lane.some((cell, place) => place > 0 && at(age)[lane[place - 1]].behind < at(age)[cell].behind - 1e-9)));
        const landed = layout.cells.every((cell) => !at(pop.free - pop.at + 1)[cell].behind);
        const seen = layout.cells.filter((cell) => at(60)[cell].behind <= layout.placeOf[cell]).every((cell) => jellyAt(layout, turnsIn(game, 0).slice(0, 3), pop.at + 60, at(60)[cell]) === cell);
        return swap.at !== goAt + 460 || pop.at !== swap.at + swapFor || !slides || overlaps || !landed || !seen;
    });
    check("two clicks swap two neighbours when they were seen, the row pops, those behind slide up whichever way and new ones come in", !faults.length, faults.join());

    const game = gameOf(2, 11);
    const [{ box }] = turnsIn(game, 0);
    const heard = swapAt(game, 0, wrongIn(box), goAt + 500);
    const back = turnsIn(game, 0).at(-1)!;
    const move = movesIn(box)[0];
    const stopped = [clickAt(game, 0, centreOf(move.cell), goAt + 500 + swapFor), clickAt(game, 0, centreOf(move.cell), goAt + 499 + stuckFor)];
    const free = swapAt(game, 0, move, goAt + 501 + stuckFor);
    check("a swap that makes no row goes back and stops your clicks for a second", sounds(heard) === "flip 0,miss 0" && back.missed && back.at === goAt + 500 + swapFor && isDeepStrictEqual(back.box, box) && stopped.every((effects) => !effects.length) && /^flip 0,pad/.test(sounds(free)), `${sounds(heard)}; ${sounds(free)}`);

    const other = gameOf(3, 12);
    const first = movesIn(turnsIn(other, 0)[0].box)[0];
    clickAt(other, 0, centreOf(first.cell), goAt + 300);
    const held = benchOf(other, 0).picked?.[0] === first.cell;
    clickAt(other, 0, centreOf(first.cell), goAt + 400);
    const kept = benchOf(other, 0).picked?.[0] === first.cell;
    clickAt(other, 0, centreOf(first.cell), goAt + 500);
    clickAt(other, 0, centreOf(first.cell > 90 ? first.cell - 40 : first.cell + 40), goAt + 600);
    const moved = benchOf(other, 0).picked?.[0] === (first.cell > 90 ? first.cell - 40 : first.cell + 40);
    clickAt(other, 0, { x: left - 10, y: top + 50 }, goAt + 700);
    check("a second click on the same jelly keeps it, one further away picks that one, one outside lets go", held && kept && moved && benchOf(other, 0).picked === null && !benchOf(other, 0).swaps.length);
    other.away = new Set([1]);
    check("before the start, after the end or while away a click is nothing", !clickAt(other, 0, centreOf(first.cell), goAt + 20, 30).length && !clickAt(other, 0, centreOf(first.cell), goAt + length).length && !clickAt(other, 1, centreOf(first.cell), goAt + 900).length);
};

const plain = (cell: number) => [0, 2, 3, 4][((cell % columns) + Math.floor(cell / columns) * 2) % 4];
const boxOf = (cells: readonly number[], jellies: { [cell: number]: number }): Turn => ({ ...turnsIn(gameOf(2, 1), 0)[0], box: Array.from({ length: columns * rows }, (_, cell) => (cells.includes(cell) ? (jellies[cell] ?? plain(cell)) : -1)) });
const after = (jellies: { [cell: number]: number }, cell: number, to: number) => swapped(layoutOf(0), 1, [boxOf(layoutOf(0).cells, jellies)], [cell, to, goAt]).slice(2);

const payChecks = (check: Check) => {
    const paid = [3, 4, 5, 6].map((long) => {
        const row = Array.from({ length: long }, (_, place) => 58 + place);
        const gap = row[long >> 1];
        const [pop] = after({ ...Object.fromEntries(row.map((cell) => [cell, 1])), [gap]: 5, [gap + columns]: 1 }, gap + columns, gap);
        return `${pop.rows.map(({ cells, pays }) => `${cells.length} pays ${pays}`).join("+")} leaves ${pop.fresh.map((cell) => pop.box[cell])} at ${pop.fresh.map((cell) => cell - gap)}`;
    });
    check("three pay 1, four pay 3 and leave a bomb of their kind, five or more pay 6 and leave the rainbow, each where the swap ended", [3, 4, 5, 6].map(payOf).join() === "1,3,6,6" && paid.join("; ") === `3 pays 1 leaves  at ; 4 pays 3 leaves ${1 + kinds} at 0; 5 pays 6 leaves ${rainbow} at 0; 6 pays 6 leaves ${rainbow} at 0`, paid.join("; "));

    const [boom] = after({ 58: 1, 59: 5, 60: 1 + kinds, 77: 1 }, 77, 59);
    check("a bomb takes the eight around it and pays nothing more", boom.gone.toSorted((one, two) => one - two).join() === "41,42,43,58,59,60,61,77,78,79" && boom.rows.length === 1 && boom.rows[0].pays === 1, `${boom.gone.length} gone`);
    const [both] = after({ 57: 2, 58: 2, 59: 5, 60: 1, 61: 1, 77: rainbow }, 77, 59);
    check("a rainbow stands for any kind, for one on either side at once", both.rows.length === 2 && both.gone.length === 5 && both.rows.every(({ pays }) => pays === 1), `${both.rows.length} rows`);

    const chains = Array.from({ length: 40 }, (_, seed) => gameOf(1, seed + 1)).flatMap((game) => movesIn(turnsIn(game, 0)[0].box).map(({ cell, to }) => swapped(layoutOf(0), game.seed, turnsIn(game, 0), [cell, to, goAt]).filter(({ step }) => step)));
    const later = chains.filter((steps) => steps.length > 1);
    check("what then stands in a row pops as the next step and pays one more for each row", later.length > 5 && later.every((steps) => steps.every(({ step, rows: found, at }, place) => step === place + 1 && found.every(({ cells, pays }) => pays === payOf(cells.length) + place) && (!place || at === steps[place - 1].free + beatFor))), `${later.length} chains of ${chains.length} swaps`);

    const lane = { ...layoutOf(4), cells: [0, 1, 2, 20], lanes: [[0, 1, 2], [20]], laneOf: Object.assign([], { 0: 0, 1: 0, 2: 0, 20: 1 }), placeOf: Object.assign([], { 0: 0, 1: 1, 2: 2, 20: 0 }) };
    const start = boxOf(lane.cells, { 0: 0, 1: 0, 2: 1, 20: 0 });
    const dead = Array.from({ length: 300 }, (_, seed) => swapped(lane, seed, [start], [2, 20, goAt])).find((turns) => !turns.at(-1)!.step);
    check("a box without a move left falls out and a fresh one comes in, worth nothing", dead !== undefined && !movesIn(dead.at(-2)!.box).length && dead.at(-1)!.gone.length === lane.cells.length && !dead.at(-1)!.rows.length && dead.at(-1)!.at > dead.at(-2)!.free);
};

const turnChecks = (check: Check) => {
    const game = startOf(3, 4);
    let heard = "";
    let last = 0;
    for (let now = goAt; now < goAt + length; now += frame) {
        const place = placeAt(game, now);
        const { box, free } = turnsIn(game, 0, place).at(-1)!;
        if (now > free + 400 && now < goAt + (place + 1) * boxFor - 100) {
            const move = movesIn(box)[0];
            swapAt(game, 0, move, now);
            last = Math.max(last, turnsIn(game, 0, place).filter(({ at, step }) => step && at >= goAt + (place + 1) * boxFor).length);
        }
        const said = sounds(tickAt(game, now));
        if (said) heard += `${said} ${((now - goAt) / boxFor).toFixed(1)},`;
    }
    const paid = [0, 1, 2].flatMap((place) => turnsIn(game, 0, place).filter(({ at }) => at < goAt + (place + 1) * boxFor && at < goAt + length).flatMap(({ rows: found }) => found.map(({ pays }) => pays))).reduce((sum, pays) => sum + pays, 0);
    check("every 22 s the next box comes in, told by a whistle first, and every row that popped in time was paid once", heard === "whistle 1.0,spawn 1.0,whistle 2.0,spawn 2.0," && game.points[0] === paid && paid > 30 && game.points[1] === 0, `${heard} ${game.points[0]} of ${paid} points`);
    const view = JellyPop.view(game);
    check("the view is small and holds what came last, the box itself only goes to whoever plays it", JSON.stringify(view).length < 500 && view.hits[0][1] > 0 && !("benches" in view) && benchOf(game, 0).swaps === game.benches[0].swaps && isDeepStrictEqual(benchOf(game, 9), benchOf(game, game.leader)));
    const covered = [3000, boxFor - 3000, length - 3000].flatMap((at) => JellyPop.luckySpots(game, goAt + at).filter((spot) => [at, at + luckyFor].some((then) => layoutOf(game.layouts[placeAt(game, goAt + then)]).cells.some((cell) => isDeepStrictEqual(centreOf(cell), spot)))));
    check("a lucky star lands on the chocolate and covers no jelly while it lies there", !covered.length && JellyPop.luckySpots(game, goAt + 3000).length > 20, `${covered.length} covered`);
    check("the longest chain is kept", game.longest[0] === Math.max(...[0, 1, 2].flatMap((place) => turnsIn(game, 0, place).map(({ step }) => step))) && game.longest[1] === 0, `${game.longest[0]} steps`);
};

const watchChecks = (check: Check) => {
    const game = startOf(4, 6);
    Object.assign(game.points, { 2: 9, 3: 5 });
    const before = benchOf(game, 7).slot;
    tickAt(game, goAt + boxFor - 10);
    const still = benchOf(game, 7).slot;
    tickAt(game, goAt + boxFor + 10);
    const leads = benchOf(game, undefined as unknown as number).slot;
    game.away = new Set([2]);
    tickAt(game, goAt + boxFor + 30);
    const away = benchOf(game, 7).slot;
    game.slots = [0, 1];
    tickAt(game, goAt + boxFor + 50);
    check("whoever watches sees the leader's box, another one only with the next box or once the leader is gone", [before, still, leads, away, benchOf(game, 7).slot].join() === "0,0,2,3,0", [before, still, leads, away, benchOf(game, 7).slot].join());
};

const pageChecks = (check: Check) => {
    const game = gameOf(2, 8);
    const view = JellyPop.view(game);
    const { cell, to } = movesIn(turnsIn(game, 0)[0].box)[0];
    const at = goAt + 500;
    const said = benchOf(game, 0);
    const page = { now: at + 33, you: 0, clickedAt: at, clickedOn: centreOf(cell) };
    const picked = runOn(view, said, page);
    const own = runOn(view, said, { ...page, now: at + 230, clickedAt: at + 200, clickedOn: centreOf(to) });
    clickAt(game, 0, centreOf(cell), at + 90, 90);
    clickAt(game, 0, centreOf(to), at + 290, 90);
    const answered = runOn(view, benchOf(game, 0), { ...page, now: at + 300, clickedAt: at + 200, clickedOn: centreOf(to) });
    const lost = runOn(view, said, { ...page, now: at + 1400, clickedAt: at + 200, clickedOn: centreOf(to) });
    check("your own swap shows at once and is the one the host counts, a click it never heard is taken back", picked.picked?.[0] === cell && own.swaps.join() === `${cell},${to},${at + 200}` && isDeepStrictEqual(own, benchOf(game, 0)) && isDeepStrictEqual(answered, own) && !lost.swaps.length && isDeepStrictEqual(pressed(view, said, centreOf(cell), at), picked));
    const wide = { ...view, layouts: view.layouts.map(() => [...shapes.keys()].map((shape) => shape * 8).find((code) => layoutOf(code).cells.some((each) => each % columns === 0))!) };
    const border = layoutOf(wide.layouts[0]).cells.find((each) => each % columns === 0)!;
    const edge = pressed(wide, said, centreOf(border), at);
    const missed = pressed(wide, edge, { x: 5, y: 5 }, at + 100);
    check("a click beside the field after a jelly at its edge lets go of it and swaps nothing", border >= 0 && edge.picked?.[0] === border && missed.picked === null && !missed.swaps.length);
};

const peopleChecks = (check: Check) => {
    const games = Array.from({ length: 8 }, (_, seed) => startOf(1, seed + 100));
    const moves: number[] = [];
    const playedBy = (kind: "best" | "first" | "wild") => {
        const played = games.map((game, seed) => {
            const random = seeded(seed + 1);
            let swaps: Bench["swaps"] = [];
            let points = 0;
            for (let place = 0; place < boxesIn; place++) {
                const end = goAt + (place + 1) * boxFor;
                for (let now = end - boxFor; ; ) {
                    const turns = turnsOf(game, place, swaps);
                    const { box, free } = turns.at(-1)!;
                    const open = movesIn(box).sort((one, two) => two.long - one.long);
                    moves.push(open.length);
                    now = Math.round(Math.max(now, free) + (kind === "wild" ? between(random, 150, 350) : between(random, 1600, 3000)));
                    if (now >= end) break;
                    const cell = pick(random, layoutOf(game.layouts[place]).cells.filter((each) => box[each + 1] >= 0 && each % columns < columns - 1));
                    const move = kind === "wild" ? { cell, to: cell + 1 } : kind === "first" ? pick(random, open) : open[0];
                    swaps = [...swaps, [move.cell, move.to, now]];
                    points += turnsOf(game, place, swaps).slice(turns.length).filter(({ at }) => at < end).flatMap(({ rows: found }) => found.map(({ pays }) => pays)).reduce((sum, pays) => sum + pays, 0);
                }
            }
            return points;
        });
        return average(played);
    };
    const [best, first, wild] = (["best", "first", "wild"] as const).map(playedBy);
    const [few, many] = [moves.filter((count) => count < 5).length / moves.length, moves.filter((count) => count > 15).length / moves.length];
    check("swapping wildly brings less than a quarter of looking for the longest row, the first move seen about half", wild < best * 0.25 && first > best * 0.35 && first < best * 0.7, `${best.toFixed(1)}, ${first.toFixed(1)} and ${wild.toFixed(1)} points`);
    check("a box has 5 to 15 moves nearly all the time and always one", Math.min(...moves) > 0 && few < 0.05 && many < 0.08, `${Math.min(...moves)} to ${Math.max(...moves)}, ${(few * 100).toFixed(1)}% under 5, ${(many * 100).toFixed(1)}% over 15`);
};

const rankChecks = (check: Check) => {
    const game = startOf(3, 15);
    Object.assign(game, { points: { 0: 7, 1: 112, 2: 1 }, longest: { 0: 2, 1: 4, 2: 1 } });
    const award = JellyPop.award(game);
    check("ranked by points, Sweet Tooth to the longest chain, two steps at least", award.title === "Sweet Tooth" && isDeepStrictEqual(award.entries, [{ slot: 0, value: 2, text: "Chain of 2" }, { slot: 1, value: 4, text: "Chain of 4" }]) && JellyPop.standings(game).map((standing) => standing.score).join() === "7,112,1" && JellyPop.resultOf(game, 2) === "1 Point");
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = startOf(count, 30 + count);
    let fell = 0;
    let before = { ...game.points };
    const { effects, ended, largest, calls, faults } = playBots(JellyPop, game, count, {
        fakeContext,
        act: (now) => {
            game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 14000 ? [count - 1] : []);
            if (count > 2 && now > goAt + 20000) game.slots = game.slots.filter((slot) => slot !== 0);
            if (Object.keys(before).some((slot) => game.points[Number(slot)] < before[Number(slot)])) fell++;
            before = { ...game.points };
        },
    });
    const scores = JellyPop.standings(game).map((standing) => standing.score);
    const missed = effects.filter((effect) => effect.kind === "sound" && effect.name === "miss").length;
    check(
        `a whole game with ${count} players runs, views and draws on every page, watchers too`,
        !faults.length && !fell && largest < 1000 && calls > 1000 && scores.length === (count > 2 ? count - 1 : count) && Math.min(...scores) > 15 && ended <= goAt + length + frame * 2 && Object.values(JellyPop.marks(game)).every((mark) => mark.hidden) && missed > 0 && (count === 2 || game.leader !== 0),
        faults.length ? faults.join("; ") : `${scores.join()} points, ${missed} wrong swaps, view ${largest} bytes`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    boxChecks(check);
    swapChecks(check);
    payChecks(check);
    turnChecks(check);
    watchChecks(check);
    pageChecks(check);
    peopleChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 6);
    wholeGame(check, fakeContext, 10);
}

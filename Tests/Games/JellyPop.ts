import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import JellyPop, { type JellyPopGame, bomb, boxFor, boxesIn, cellSize, centreOf, columns, groupOf, jellyAt, kinds, layoutOf, left, length, looksEach, nobody, payOf, posesOf, rainbow, rows, shapes, showFor, spotOf, stuckFor, top, ways } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/JellyPop.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { grace } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { boardHeight, boardWidth } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, goAt, playBots, slotsOf, sounds } from "../Shared.ts";

const cells = [...Array(columns * rows).keys()];
const startOf = (count: number, seed: number): JellyPopGame => JellyPop.start(slotsOf(count), seeded(seed), goAt);
const gameOf = (count: number, seed: number, code = 0): JellyPopGame => {
    const game = startOf(count, seed);
    Object.assign(game, { layouts: [code, code, code], turnAt: goAt - 2000 });
    tickAt(game, goAt - 2000);
    Object.assign(game, { pops: {}, popped: 0, boxes: [{ ...boxOf(game), at: 0 }], turnAt: Infinity, specialAt: Infinity });
    return game;
};
const boxOf = (game: JellyPopGame) => game.boxes.at(-1)!;
const groupsIn = (game: JellyPopGame) => layoutOf(boxOf(game).layout).cells.map((cell) => groupOf(boxOf(game).jellies, cell)).sort((first, second) => second.length - first.length);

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

const boxChecks = (check: Check) => {
    const inside = left >= 160 && top >= 110 && left + columns * cellSize <= boardWidth - 160 && top + rows * cellSize <= boardHeight - 110;
    const starts = Array.from({ length: 40 }, (_, seed) => gameOf(4, seed + 1));
    const largest = starts.map((game) => groupsIn(game)[0].length);
    const told = starts.every((game) => boxOf(game).jellies.length === cells.length && new Set(boxOf(game).jellies).size === kinds);
    const codes = [...Array(shapes.length * ways.length * 2).keys()];
    const faults = codes.filter((code) => {
        const { cells: inside, lanes, way } = layoutOf(code);
        const game = gameOf(2, code + 1, code);
        const straight = lanes.every((lane) => lane.every((cell, place) => !place || Math.sign(centreOf(cell).x - centreOf(lane[place - 1]).x) === way[0] && Math.sign(centreOf(cell).y - centreOf(lane[place - 1]).y) === way[1]));
        return inside.length < 80 || lanes.flat().length !== inside.length || !straight || boxOf(game).jellies.replaceAll(".", "").length !== inside.length || groupsIn(game)[0].length < 2 || groupsIn(game)[0].length > 6;
    });
    check("twelve shapes of box, each sliding four ways, hold 80 jellies or more in straight lanes and start with a group", shapes.length === 12 && new Set(codes.map((code) => [...layoutOf(code).cells].sort((first, second) => first - second).join())).size >= 12 && !faults.length, faults.join() || `${Math.min(...codes.map((code) => layoutOf(code).cells.length))} to ${cells.length} jellies`);
    const plays = Array.from({ length: 60 }, (_, seed) => startOf(4, seed + 1));
    const apartIn = plays.every(({ layouts }) => layouts.length === boxesIn && new Set(layouts.map((code) => Math.floor(code / 8))).size === boxesIn && new Set(layouts.map((code) => (code % 8) >> 1)).size === boxesIn);
    check("three boxes a game of other shapes that slide other ways, five of fifteen jellies, hardly two plays alike", apartIn && kinds * looksEach === 15 && new Set(plays.map(({ layouts, looks }) => `${layouts} ${looks}`)).size === plays.length && new Set(plays.map(({ looks }) => looks)).size > 40);
    check("18 by 9 jellies of 84 px in five kinds clear of both bars, no group over 6 at the start", inside && told && Math.max(...largest) <= 6 && Math.min(...largest) >= 3, `biggest ${Math.min(...largest)} to ${Math.max(...largest)}`);
    check("the same seed fills the same box", boxOf(gameOf(3, 9)).jellies === boxOf(gameOf(3, 9)).jellies && boxOf(gameOf(3, 9)).jellies !== boxOf(gameOf(3, 10)).jellies);
    const pays = [2, 3, 4, 5, 8, 12].map(payOf);
    check("a group pays its size squared over 4", pays.join() === "1,2,4,6,16,36", pays.join());
};

const popChecks = (check: Check) => {
    const codes = [0, 2, 4, 6, 21, 43, 76, 87];
    const faults = codes.filter((code) => {
        const each = gameOf(3, 5, code);
        const { jellies, ids } = boxOf(each);
        const group = groupsIn(each)[0];
        clickAt(each, 0, centreOf(group[0]), goAt + 500, 16);
        const after = boxOf(each);
        return new Set(after.ids.filter((id) => id !== undefined)).size !== layoutOf(code).cells.length || layoutOf(code).lanes.some((lane) => {
            const kept = lane.filter((cell) => !group.includes(cell));
            const fresh = lane.length - kept.length;
            return lane.some((cell, place) => (place < fresh ? ids.includes(after.ids[cell]) : after.ids[cell] !== ids[kept[place - fresh]] || after.jellies[cell] !== jellies[kept[place - fresh]]));
        });
    });
    const game = gameOf(3, 5);
    const group = groupsIn(game)[0];
    const early = clickAt(game, 0, centreOf(group[0]), goAt + 20, 30);
    const heard = clickAt(game, 0, centreOf(group[0]), goAt + 500, 16);
    check("a click pops its whole group, those behind slide up whichever way the box slides and new ones come in", !early.length && !faults.length && sounds(heard) === `pad${group.length - 2} 0`, `${faults.length} of ${codes.length} boxes wrong`);
    const held = game.points[0];
    tickAt(game, goAt + 484 + grace - 2);
    const waiting = game.points[0];
    tickAt(game, goAt + 484 + grace + 2);
    check("it pays 150 ms after it was seen", held === 0 && waiting === 0 && game.points[0] === payOf(group.length) && game.biggest[0] === group.length, `${game.points[0]} points`);
    const pops = Object.values(JellyPop.view(game, goAt + 600).pops);
    check("the view holds the box and who popped what for 0.9 s", pops.length === 1 && isDeepStrictEqual(pops[0].cells, group) && pops[0].slot === 0 && !Object.keys(JellyPop.view(game, goAt + 500 + showFor + 1).pops).length && !/ids|seen/.test(JSON.stringify(JellyPop.view(game, goAt + 600))));

    const wrong = codes.filter((code) => {
        const each = gameOf(3, 5, code);
        const layout = layoutOf(code);
        clickAt(each, 0, centreOf(groupsIn(each)[0][0]), goAt + 500, 16);
        const gone = Object.values(each.pops);
        const poses = posesOf(layout, gone, goAt + 500);
        const sliding = layout.cells.filter((cell) => poses[cell].behind > 0);
        const landed = layout.cells.every((cell) => !posesOf(layout, gone, goAt + 500 + showFor - 1)[cell].behind);
        const overlaps = [0, 40, 90, 160, 240, 330].some((age) => layout.lanes.some((lane) => lane.some((cell, place) => place > 0 && posesOf(layout, gone, goAt + 500 + age)[lane[place - 1]].behind < posesOf(layout, gone, goAt + 500 + age)[cell].behind - 1e-9)));
        const found = sliding.filter((cell) => poses[cell].behind <= layout.placeOf[cell]).every((cell) => jellyAt(layout, gone, goAt + 500, spotOf(layout, cell, poses[cell].behind)) === cell);
        return !sliding.length || !landed || overlaps || !found;
    });
    check("sliding jellies never overlap, land in time and are clicked where they are drawn", !wrong.length, wrong.join());
};

const specialChecks = (check: Check) => {
    const put = (game: JellyPopGame, jellies: { [cell: number]: string }) => {
        boxOf(game).jellies = cells.map((cell) => jellies[cell] ?? String(((cell % columns) + Math.floor(cell / columns) * 2) % kinds)).join("");
    };
    const game = gameOf(2, 3);
    put(game, { 60: bomb });
    const boom = clickAt(game, 0, centreOf(60), goAt + 500);
    tickAt(game, goAt + 500 + grace);
    check("a bomb takes the eight around it and pays for all nine", sounds(boom) === "boom 0" && Object.values(game.pops)[0].cells.length === 9 && game.points[0] === payOf(9), `${game.points[0]} points`);
    const bow = gameOf(2, 3);
    put(bow, { 60: "0", 61: rainbow, 62: "0", 63: "0", 79: "1", 97: "1" });
    const both = [60, 61, 79].map((cell) => groupOf(boxOf(bow).jellies, cell).length);
    check("a rainbow joins jellies of any kind and goes with its biggest group", both[0] >= 4 && both[2] >= 3 && both[1] === Math.max(...both), both.join());
    const long = gameOf(2, 8);
    long.specialAt = goAt + 5000;
    let most = 0;
    for (let now = goAt + 500; now < goAt + 30000; now += 500) {
        tickAt(long, now);
        const plain = groupsIn(long).find((group) => group.length > 1 && group.length < 5 && group.every((cell) => boxOf(long).jellies[cell] < rainbow));
        if (plain) clickAt(long, 0, centreOf(plain[0]), now);
        most = Math.max(most, [...boxOf(long).jellies].filter((jelly) => jelly === bomb || jelly === rainbow).length);
    }
    check("a bomb or rainbow comes in every 5 s at most", most > 2 && most <= 5, `${most} in 30 s`);
};

const turnChecks = (check: Check) => {
    const game = startOf(3, 4);
    const seen = [boxOf(game).layout];
    let heard = "";
    for (let now = goAt; now < goAt + length + 400; now += 100) {
        const effects = tickAt(game, now);
        if (boxOf(game).layout === seen.at(-1)) continue;
        seen.push(boxOf(game).layout);
        heard += `${sounds(effects)} ${(now - goAt) / boxFor},`;
    }
    const view = JellyPop.view(startOf(3, 4), goAt);
    check("every 22 s the box falls out and the next shape comes in, worth nothing", seen.join() === game.layouts.join() && heard === "spawn 1,spawn 2," && !Object.keys(game.claims).length && view.layout === seen[0], heard);
};

const missChecks = (check: Check) => {
    const game = gameOf(2, 11);
    const single = cells.find((cell) => groupOf(boxOf(game).jellies, cell).length === 1)!;
    const group = groupsIn(game)[0];
    const missed = clickAt(game, 0, centreOf(single), goAt + 500, 40);
    const stopped = clickAt(game, 0, centreOf(group[0]), goAt + 460 + stuckFor - 1);
    const free = clickAt(game, 0, centreOf(group[0]), goAt + 460 + stuckFor + 1);
    check("a lone jelly stops your clicks 0.4 s", sounds(missed) === "miss 0" && !stopped.length && free.length === 1 && Object.keys(game.pops).length === 1);
    const outside = [clickAt(game, 1, { x: left - 10, y: top + 50 }, goAt + 900), clickAt(game, 1, { x: left + 50, y: top - 10 }, goAt + 900)];
    game.away = new Set([1]);
    check("outside the box, on chocolate or while away a click is nothing", !clickAt(gameOf(2, 11, 16), 1, centreOf(80), goAt + 900).length && outside.every((effects) => !effects.length) && !clickAt(game, 1, centreOf(groupsIn(game)[0][0]), goAt + 1500).length);
};

const lagChecks = (check: Check) => {
    const race = gameOf(3, 5);
    const group = groupsIn(race)[0];
    clickAt(race, 0, centreOf(group[0]), goAt + 1000, 16);
    const late = clickAt(race, 1, centreOf(group[1]), goAt + 1040, 40);
    const sooner = clickAt(race, 2, centreOf(group[1]), goAt + 1080, 120);
    tickAt(race, goAt + 1300);
    check("a group goes to the first by seen time, whoever's click lands first", !late.length && sounds(sooner) === "match 2" && race.points[0] === 0 && race.points[1] === 0 && race.points[2] === payOf(group.length), JSON.stringify(race.points));

    const game = gameOf(2, 7);
    const [big] = groupsIn(game);
    const above = groupsIn(game).find((each) => each.length > 1 && !each.includes(big[0]) && each.some((cell) => big.some((other) => other % columns === cell % columns && other > cell)))!;
    const target = above.find((cell) => big.some((other) => other % columns === cell % columns && other > cell))!;
    const ids = above.map((cell) => boxOf(game).ids[cell]);
    clickAt(game, 0, centreOf(big[0]), goAt + 2000, 16);
    clickAt(game, 1, centreOf(target), goAt + 2060, 100);
    const gone = ids.every((id) => !boxOf(game).ids.includes(id));
    check("a click is judged on the box that player still saw", gone && Object.values(game.pops).length === 2 && Object.values(game.pops)[1].slot === 1, `${above.length} popped where they stood`);

    const last = gameOf(2, 3);
    const spot = centreOf(groupsIn(last)[0][0]);
    const closing = [clickAt(last, 0, spot, goAt + length + 60, 50).length, JellyPop.done(last, goAt + length + grace - 1), clickAt(last, 0, spot, goAt + length + 60, 70).length];
    tickAt(last, goAt + length + grace);
    check("a click seen before the end still pays when it lands 150 ms later", closing.join() === "0,false,1" && last.points[0] > 0 && JellyPop.done(last, goAt + length + grace), closing.join());
};

const deadChecks = (check: Check) => {
    const game = gameOf(2, 13);
    const row = (from: number) => Array.from({ length: columns }, (_, column) => (column + from * 2) % kinds).join("");
    boxOf(game).jellies = [...Array(rows).keys()].map(row).join("");
    const dead = groupsIn(game)[0].length === 1;
    const heard = tickAt(game, goAt + 1000);
    const [pop] = Object.values(game.pops);
    check("a box without a group falls out and a fresh one drops in, worth nothing", dead && pop.slot === nobody && pop.cells.length === cells.length && groupsIn(game)[0].length > 1 && sounds(heard) === "spawn" && !Object.keys(game.claims).length);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 7, 1: 112, 2: 1 }, biggest: { 0: 5, 1: 11, 2: 4 } });
    const award = JellyPop.award(game);
    const told = award.title === "Sweet Tooth" && isDeepStrictEqual(award.entries, [{ slot: 0, value: 5, text: "5 Jellies" }, { slot: 1, value: 11, text: "11 Jellies" }]);
    check("ranked by points, Sweet Tooth to the biggest group popped, 5 at least", told && JellyPop.standings(game).map((standing) => standing.score).join() === "7,112,1" && JellyPop.resultOf(game, 2) === "1 Point");
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = startOf(count, 30 + count);
    let fell = 0;
    let before = { ...game.points };
    const { effects, ended, largest, calls, faults } = playBots(JellyPop, game, count, {
        fakeContext,
        act: (now) => {
            game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 14000 ? [count - 1] : []);
            if (count > 2 && now > goAt + 20000) game.slots = game.slots.filter((slot) => slot !== 1);
            if (Object.keys(before).some((slot) => game.points[Number(slot)] < before[Number(slot)])) fell++;
            before = { ...game.points };
        },
    });
    const scores = JellyPop.standings(game).map((standing) => standing.score);
    check(
        `a whole game with ${count} players runs, views and draws on every page`,
        !faults.length && !fell && largest < 8000 && calls > 1000 && scores.length === (count > 2 ? count - 1 : count) && Math.min(...scores) > 0 && ended <= goAt + length + grace + frame * 2 && Object.values(JellyPop.marks(game)).every((mark) => mark.hidden) && effects.some((effect) => effect.kind === "sound" && effect.name === "miss"),
        faults.length ? faults.join("; ") : `${scores.join()} points, ${game.popped} pops, view ${largest} bytes`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    boxChecks(check);
    popChecks(check);
    missChecks(check);
    lagChecks(check);
    deadChecks(check);
    specialChecks(check);
    turnChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

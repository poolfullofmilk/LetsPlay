import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import MineSweep, { type MineSweepGame, centreOf, columns, freshAfter, freshLeft, layoutOf, left, length, mine, mineCost, mineShare, readField, rows, shapeOf, shapes, stuckFor, tileAt, tileSize, top } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/MineSweep.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { boardHeight, boardWidth } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { average, frame, goAt, playBots, slotsOf, sounds } from "../Shared.ts";

const gameOf = (count: number, seed: number): MineSweepGame => MineSweep.start(slotsOf(count), seeded(seed), goAt);

const tickAt = (game: MineSweepGame, now: number) => {
    const effects: Effect[] = [];
    MineSweep.tick(game, now, {}, {}, effects);
    return effects;
};

const opened = (count: number, seed: number) => {
    const game = gameOf(count, seed);
    tickAt(game, goAt - lead);
    return game;
};

const clickAt = (game: MineSweepGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    MineSweep.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

const grid = [...Array(columns * rows).keys()];
const layoutIn = (game: MineSweepGame) => layoutOf(shapeOf(game));
const coveredIn = (game: MineSweepGame, mined: boolean) => layoutIn(game).tiles.filter((tile) => !game.open[tile] && game.mines.has(tile) === mined);
const edgeIn = (game: MineSweepGame) => coveredIn(game, false).filter((tile) => layoutIn(game).near[tile].some((other) => game.mines.has(other)));

const fieldChecks = (check: Check) => {
    const inside = left >= 160 && top >= 110 && left + columns * tileSize <= boardWidth - 160 && top + rows * tileSize <= boardHeight - 110;
    check("22 by 11 tiles of 68 px sit clear of both bars, a click anywhere on one is its own", inside && grid.every((tile) => tileAt(centreOf(tile)) === tile) && tileAt({ x: left - 1, y: top + 5 }) === -1);

    const faults: string[] = [];
    const safes: number[] = [];
    const sizes: number[] = [];
    for (const shape of shapes.keys())
        for (let flip = 0; flip < 4; flip++) {
            const game = gameOf(4, shape * 4 + flip);
            Object.assign(game, { shapes: [shape * 4 + flip], field: 0, nextAt: goAt });
            tickAt(game, goAt);
            const { tiles, near, parts } = layoutIn(game);
            sizes.push(tiles.length);
            if (game.mines.size !== Math.round(tiles.length * mineShare) || [...game.mines].some((tile) => !tiles.includes(tile))) faults.push(`shape ${shape}, ${game.mines.size} mines`);
            for (const [tile, [count, by]] of Object.entries(game.open)) if (by !== -1 || count !== near[Number(tile)].filter((other) => game.mines.has(other)).length || game.mines.has(Number(tile))) faults.push(`shape ${shape} tile ${tile} says ${count}`);
            const { safe } = readField(game.open, near);
            if (safe.some((tile) => game.mines.has(tile) || !tiles.includes(tile))) faults.push(`shape ${shape} read wrong`);
            safes.push(safe.length);
            if (parts.some((part) => !part.some((tile) => game.open[tile]?.[0] === 0))) faults.push(`shape ${shape} has a part without a pocket`);
        }
    check("all fourteen shapes, turned four ways, have 18% mines, right numbers, a free pocket in each part and 8 tiles or more to work out at once", !faults.length && shapes.length === 14 && Math.min(...safes) >= 8, faults.slice(0, 2).join("; ") || `${Math.min(...sizes)} to ${Math.max(...sizes)} tiles, ${Math.min(...safes)} to ${Math.max(...safes)} safe at go`);
    const orders = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => gameOf(3, seed).shapes);
    check("no shape comes back within a game and games start with another", orders.every((order) => new Set(order.map((each) => Math.floor(each / 4))).size === shapes.length) && new Set(orders.map(([first]) => first)).size > 4);

    const game = gameOf(3, 4);
    const before = structuredClone(MineSweep.view(game));
    const early = tickAt(game, goAt - lead - 1).length || Object.keys(game.open).length;
    const heard = tickAt(game, goAt - lead + 1);
    check("the pockets reach the view 150 ms before go, opened at go with their sound", !Object.keys(before.open).length && !early && Object.values(game.open).every((tile) => tile[2] >= goAt) && heard.every((effect) => effect.kind === "sound" && effect.at === goAt), `${Object.keys(game.open).length} tiles`);
    check("the view never holds a mine before it goes off", !/mines|pockets|seen|shapes/.test(JSON.stringify(MineSweep.view(game))) && !Object.values(MineSweep.view(game).open).some(([count]) => count === mine));
    check("the same seed lays the same field", isDeepStrictEqual(MineSweep.view(opened(3, 9)), MineSweep.view(opened(3, 9))) && !isDeepStrictEqual(opened(3, 9).mines, opened(3, 10).mines));
};

const clickChecks = (check: Check) => {
    const game = opened(3, 21);
    const [first, second] = edgeIn(game).map(centreOf);
    const tile = tileAt(first);
    const nothing = [clickAt(game, 0, first, goAt + 50, 60), clickAt(game, 0, { x: left - 20, y: top }, goAt + 100), clickAt(game, 0, centreOf(Number(Object.keys(game.open)[0])), goAt + 100)];
    check("a click before go, off the field or on an open tile is nothing", nothing.every((effects) => !effects.length) && game.points[0] === 0);
    const took = clickAt(game, 0, first, goAt + 500, 16);
    check("a tile pays 1 and keeps who opened it", game.points[0] === 1 && game.open[tile][1] === 0 && sounds(took) === "dig 0" && !clickAt(game, 0, first, goAt + 520).length, sounds(took));
    const late = clickAt(game, 1, first, goAt + 600, 90);
    const sooner = clickAt(game, 2, first, goAt + 610, 140);
    check("the first by seen time gets a tile, whoever's click lands first", !late.length && sooner.length === 1 && isDeepStrictEqual(game.points, { 0: 0, 1: 0, 2: 1 }) && game.open[tile][1] === 2, JSON.stringify(game.points));
    game.away = new Set([1]);
    check("an away player opens nothing", !clickAt(game, 1, second, goAt + 700).length && !game.open[tileAt(second)]);

    const wide = opened(2, 3);
    const empty = coveredIn(wide, false).find((each) => !layoutIn(wide).near[each].some((other) => wide.mines.has(other)))!;
    const known = Object.keys(wide.open).length;
    const rang = clickAt(wide, 0, centreOf(empty), goAt + 400);
    const fresh = Object.keys(wide.open).length - known;
    check("a tile without mines round it opens its neighbours for free", fresh >= 4 && wide.points[0] === 1 && sounds(rang) === "ding 0" && Object.values(wide.open).filter(([, by]) => by === 0).length === 1, `${fresh} tiles for 1 point`);
};

const mineChecks = (check: Check) => {
    const game = opened(2, 8);
    const safe = edgeIn(game);
    for (let each = 0; each < 5; each++) clickAt(game, 0, centreOf(safe[each]), goAt + 200 + each * 200);
    const [bomb, other] = coveredIn(game, true);
    const boom = clickAt(game, 0, centreOf(bomb), goAt + 2000, 40);
    const shown = game.open[bomb][0] === mine && game.points[0] === 5 - mineCost && sounds(boom) === "boom 0";
    const held = clickAt(game, 0, centreOf(safe[6]), goAt + 1960 + stuckFor - 1);
    const free = clickAt(game, 0, centreOf(safe[6]), goAt + 1960 + stuckFor + 1);
    check("a mine costs 3, shows itself and stops your clicks 2.5 s from when you saw it", shown && !held.length && free.length > 0 && game.points[0] === 3, `${game.points[0]} points`);
    const again = clickAt(game, 1, centreOf(bomb), goAt + 3000);
    clickAt(game, 1, centreOf(other), goAt + 3100);
    check("a mine that went off is nothing, and points never fall below 0", !again.length && game.points[1] === 0 && game.stepped[1] === 1);
};

const clearChecks = (check: Check) => {
    const clear = (at: number) => {
        const game = opened(2, 12);
        const before = shapeOf(game);
        let now = at;
        while (coveredIn(game, false).length) clickAt(game, 0, centreOf(coveredIn(game, false)[0]), (now += 10));
        return { game, now, before };
    };
    const { game, now, before } = clear(goAt + 20000);
    const next = game.nextAt;
    const old = JSON.stringify([...game.mines]);
    tickAt(game, now + 100);
    const still = game.field === 1;
    tickAt(game, now + freshAfter - 300);
    const bare = game.field === 2 && !Object.keys(game.open).length && JSON.stringify([...game.mines]) !== old;
    const early = clickAt(game, 1, centreOf(coveredIn(game, false)[0]), now + freshAfter - 50);
    tickAt(game, now + freshAfter - lead + 1);
    check("a cleared field makes way for one of another shape after 1.5 s", next === now + freshAfter && still && bare && !early.length && Object.keys(game.open).length > 20 && game.at === next && MineSweep.view(game).field === 2 && MineSweep.view(game).shape !== before);
    const late = clear(goAt + length - freshLeft);
    check("with under 6 s left the game ends there", late.game.nextAt === null && late.game.endsAt === Math.round(late.now) && MineSweep.done(late.game, late.now + grace));
    const last = opened(2, 2);
    const spot = centreOf(coveredIn(last, false)[0]);
    const closing = [clickAt(last, 0, spot, goAt + length + 60, 50).length, MineSweep.done(last, goAt + length + grace - 1), clickAt(last, 0, spot, goAt + length + 60, 70).length];
    check("a click seen before the end still counts when it lands 150 ms later", closing.join() === "0,false,1", closing.join());
};

const worth = (pace: number, choose: (game: MineSweepGame, random: () => number) => number | undefined) => {
    const totals = [1, 2, 3, 4, 5, 6].map((seed) => {
        const game = opened(2, seed);
        const random = seeded(seed + 50);
        for (let now = goAt + 300; now < game.endsAt; now += pace) {
            tickAt(game, now);
            const tile = choose(game, random);
            if (tile !== undefined && now >= (game.stuck[0] ?? 0)) clickAt(game, 0, centreOf(tile), now);
        }
        return game.points[0];
    });
    return average(totals);
};

const skillChecks = (check: Check) => {
    const reading = worth(1000, (game) => readField(game.open, layoutIn(game).near).safe[0] ?? coveredIn(game, false)[0]);
    const blind = worth(200, (game, random) => {
        const covered = layoutIn(game).tiles.filter((tile) => !game.open[tile]);
        return covered[Math.floor(random() * covered.length)];
    });
    check("reading one tile a second beats clicking blindly five times a second", reading > blind * 1.6, `${reading.toFixed(0)} points against ${blind.toFixed(0)}`);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 7, 1: 12, 2: 1 }, stepped: { 0: 1, 1: 3, 2: 2 } });
    const award = MineSweep.award(game);
    const told = award.title === "Big Boots" && isDeepStrictEqual(award.entries, [{ slot: 1, value: 3, text: "3 Mines" }, { slot: 2, value: 2, text: "2 Mines" }]);
    check("ranked by points, Big Boots to the most mines stepped on, 2 at least", told && MineSweep.standings(game).map((standing) => standing.score).join() === "7,12,1" && MineSweep.resultOf(game, 2) === "1 Point");
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const { effects, ended, largest, calls, faults } = playBots(MineSweep, game, count, {
        fakeContext,
        act: (now) => {
            game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 14000 ? [count - 1] : []);
            if (count > 2 && now > goAt + 20000) game.slots = game.slots.filter((slot) => slot !== 1);
        },
    });
    const booms = effects.filter((effect) => effect.kind === "sound" && effect.name === "boom").length;
    const scores = MineSweep.standings(game).map((standing) => standing.score);
    check(
        `a whole game with ${count} players runs, views and draws on every page`,
        !faults.length && largest < 8000 && calls > 1000 && scores.length === (count > 2 ? count - 1 : count) && Math.max(...scores) > 8 && ended <= goAt + length + grace + frame * 2 && Object.values(MineSweep.marks(game)).every((mark) => mark.hidden),
        faults.length ? faults.join("; ") : `${scores.join()} points, ${booms} mines, ${game.field} fields, view ${largest} bytes, ${((ended - goAt) / 1000).toFixed(1)} s`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    fieldChecks(check);
    clickChecks(check);
    mineChecks(check);
    clearChecks(check);
    skillChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

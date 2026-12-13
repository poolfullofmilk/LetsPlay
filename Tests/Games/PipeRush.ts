// Pipe Rush, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import PipeRush, { type Field, type PipeRushGame, centreOf, fieldOf, firstAfter, flowOf, grace, layoutOf, lead, plan, revealFor, rounds, tileAt, tilesOn, turned, wayThrough } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/PipeRush.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { belowRound, boardHeight, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed: number): PipeRushGame => PipeRush.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot ?? ""}`.trim()] : [])).join();

const clickAt = (game: PipeRushGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    PipeRush.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

// Ticks Until The Next Board Is Announced
const toRound = (game: PipeRushGame, from: number): Field => {
    const round = game.round;
    for (let now = from; now < from + 60000; now += frame) {
        PipeRush.tick(game, now, {}, {}, []);
        if (game.round > round && game.field) return game.field;
    }
    throw new Error("No Round Started");
};

// Every Turn It Takes, The Last At A Moment
const solve = (game: PipeRushGame, slot: number, field: Field, at: number, lag = 0) => {
    const clicks = wayThrough(field, field.tiles).flatMap(({ tile, turns }) => Array<number>(turns).fill(tile));
    return clicks.map((tile, index) => sounds(clickAt(game, slot, centreOf(field, tile), at - (clicks.length - 1 - index), lag)));
};

const boardChecks = (check: Check) => {
    const faults: string[] = [];
    const sizes: number[][] = [];
    for (let round = 1; round <= rounds; round++) {
        const most: number[] = [];
        for (let seed = 1; seed <= 150; seed++) {
            const field = fieldOf(seeded(seed), round, 0);
            const way = wayThrough(field, field.tiles);
            const needed = way.reduce((sum, step) => sum + step.turns, 0);
            most.push(needed);
            if (needed < plan[round - 1].turns || needed > plan[round - 1].turns + 8) faults.push(`${needed} turns`);
            if (flowOf(field, field.tiles).through) faults.push("already through");
            const solved = way.reduce((tiles, step) => Array.from({ length: step.turns }).reduce<string>((sum) => turned(sum, step.tile), tiles), field.tiles);
            if (!flowOf(field, solved).through) faults.push(`round ${round} seed ${seed} never through`);
            if (field.tiles.length !== field.columns * field.rows) faults.push("tiles");
        }
        sizes.push([Math.min(...most), Math.max(...most)]);
    }
    check("every board of 600 can be solved, none is already, each taking a fair number of turns", !faults.length, faults.slice(0, 3).join("; ") || sizes.map(([least, most]) => `${least} to ${most}`).join(", "));
    check("boards grow every round, from 5 by 4 to 8 by 5", plan.map(({ columns, rows }) => `${columns}x${rows}`).join() === "5x4,6x4,7x5,8x5" && plan.every((each, index) => !index || (each.turns > plan[index - 1].turns && each.time >= plan[index - 1].time)));
    const fits = plan.every((each) => {
        const grid = { ...each, source: 0, drain: 0 };
        const { size, left, top } = layoutOf(grid);
        const tiles = [...Array(each.columns * each.rows).keys()].every((tile) => tileAt(grid, centreOf(grid, tile)) === tile);
        return tiles && left > 400 && top > belowRound && top + size * each.rows < boardHeight - hudHeight && tileAt(grid, { x: left - 1, y: top + 5 }) === -1 && tileAt(grid, { x: left + 5, y: top + size * each.rows }) === -1;
    });
    check("every board fits between the round and the pills, clear of the tanks, a click off it on no tile", fits);
};

const waterChecks = (check: Check) => {
    // Source Straight, Bend Down, Bend Right, Out
    const grid = { columns: 3, rows: 2, source: 0, drain: 1 };
    const flow = flowOf(grid, "ac53aa");
    const through = flowOf(grid, "ac533a");
    const wrong = flowOf(grid, "5c533a");
    check("water runs only where two open ends meet", !flow.through && [...flow.cameFrom.keys()].join() === "0,1" && through.through && [...through.cameFrom].join(" ") === "0,-1 1,0 4,1 5,4" && !wrong.cameFrom.size);
    const turns = [turned("3", 0), turned("6", 0), turned("c", 0), turned("9", 0), turned("7", 0)];
    check("a click turns a tile a quarter clockwise, four make it whole", turns.join("") === "6c93e" && turned("a53", 1) === "aa3");
};

const clickChecks = (check: Check) => {
    const game = gameOf(3, 21);
    const field = toRound(game, goAt);
    const tile = wayThrough(field, field.tiles)[0].tile;
    const spot = centreOf(field, tile);
    const early = clickAt(game, 0, spot, field.at - 10);
    const off = clickAt(game, 0, { x: 60, y: 60 }, field.at + 100);
    const late = clickAt(game, 0, spot, field.until + 100, 50);
    const lagged = clickAt(game, 0, spot, field.at + 100, 60);
    const nothing = [early, off, late].every((effects) => !effects.length);
    check("a click off the board, before it shows or after the time is nothing, lag comes off", nothing && sounds(lagged) === "tick 0");
    const mine = PipeRush.secret(game, 0);
    const view = PipeRush.view(game);
    const kept = isDeepStrictEqual(mine, { tiles: turned(field.tiles, tile), heard: Math.round(field.at + 40) }) && isDeepStrictEqual(PipeRush.secret(game, 1), { tiles: field.tiles, heard: null });
    check("everyone turns their own board, the view holding the start board and who got how far", kept && view.field?.tiles === field.tiles && !JSON.stringify(view).includes(mine.tiles) && Object.keys(view.reach).join() === "0,1,2");
    check("every pointer is hidden all game", game.slots.every((slot) => PipeRush.marks(game)[slot]?.hidden === true));

    // Your Page Turns At The Click, And Only Once
    const before = { tiles: field.tiles, heard: null };
    const page = { now: field.at + 133, you: 5, clickedAt: field.at + 100, secret: before };
    const at = (now: number, secret: unknown, where = spot, clickedAt = page.clickedAt) => tilesOn(view, field, { ...page, now, secret, clickedAt }, where);
    const elsewhere = centreOf(field, (tile + 1) % field.tiles.length);
    const after = turned(field.tiles, tile);
    const answer = { tiles: after, heard: Math.round(page.clickedAt) };
    const seen = [at(page.now, before), at(page.now + 50, before, elsewhere), at(page.now + 100, answer, elsewhere), at(page.now + 600, before, elsewhere)];
    check("your own click shows at once on the tile it hit, once the host answers too, and a lost one turns back", isDeepStrictEqual(seen, [after, after, after, field.tiles]));
    const twice = at(page.now + 700, answer, spot, page.clickedAt + 700);
    const both = at(page.now + 730, answer, spot, page.clickedAt + 700);
    check("a second click stacks on the first", twice === turned(after, tile) && both === twice);
};

const placeChecks = (check: Check) => {
    const game = gameOf(5, 8);
    const field = toRound(game, goAt);
    const last = solve(game, 0, field, field.at + 5000, 0);
    solve(game, 1, field, field.at + 5100, 150);
    solve(game, 2, field, field.at + 5200, 50);
    PipeRush.tick(game, field.at + 5200, {}, {}, []);
    const waits = game.endedAt === null;
    const locked = clickAt(game, 0, centreOf(field, 0), field.at + 5250);
    solve(game, 3, field, field.at + 5260, 150);
    PipeRush.tick(game, field.at + 5280, {}, {}, []);
    const times = isDeepStrictEqual(game.times, { 0: 5000, 1: 4950, 2: 5150, 3: 5110 });
    check("places go by seen time, a later arrival seen earlier still placed, the round ending 150 ms past the third", last.at(-1) === "finish 0" && waits && times && game.endedAt !== null && isDeepStrictEqual(game.points, { 0: 2, 1: 3, 2: 0, 3: 1, 4: 0 }), JSON.stringify([game.times, game.points]));
    check("a board that runs takes no more clicks", !locked.length);
    const ended = game.endedAt ?? 0;
    const next = toRound(game, ended + frame);
    check("the next board shows when the reveal ends, untouched", next.round === 2 && next.at === ended + revealFor && !Object.keys(game.benches).length && !Object.keys(game.times).length);

    // Everyone Present Through, Or The Time
    const quick = gameOf(4, 13);
    const board = toRound(quick, goAt);
    const lone = board.at === goAt + firstAfter;
    quick.away = new Set([2]);
    solve(quick, 0, board, board.at + 3000);
    solve(quick, 1, board, board.at + 4000);
    quick.slots = [0, 1, 2];
    PipeRush.tick(quick, board.at + 4010, {}, {}, []);
    check("a round ends once everyone present is through, never waiting for away or gone players", lone && quick.endedAt !== null && quick.points[0] === 3 && quick.points[1] === 2);
    const slow = gameOf(2, 14);
    const other = toRound(slow, goAt);
    for (let now = other.at; now < other.until + grace + frame; now += frame) PipeRush.tick(slow, now, {}, {}, []);
    check("the time ends a round nobody finished", slow.endedAt !== null && slow.endedAt >= other.until + grace && slow.points[0] === 0);

    // Announced 150 Ms Ahead, Never Sooner
    const timed = gameOf(2, 15);
    PipeRush.tick(timed, goAt + firstAfter - lead - 1, {}, {}, []);
    const hidden = PipeRush.view(timed).field === null;
    PipeRush.tick(timed, goAt + firstAfter - lead, {}, {}, []);
    check("a board reaches the view 150 ms before it shows", hidden && PipeRush.view(timed).field?.at === goAt + firstAfter);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 7, 1: 12, 2: 7 }, fastest: { 1: 7340, 2: 9000 } });
    const award = PipeRush.award(game);
    const entries = [
        { slot: 1, value: 7340, text: "7.3s" },
        { slot: 2, value: 9000, text: "9s" },
    ];
    check("ranked by points, Master Plumber to the fastest finish", PipeRush.standings(game).map((standing) => standing.score).join() === "7,12,7" && award.title === "Master Plumber" && award.lowest && isDeepStrictEqual(award.entries, entries) && PipeRush.resultOf(game, 1) === "12 Points");
    check("the rule and the blurb fit", PipeRush.rule.length <= 70 && PipeRush.blurb.length <= 34);
};

// A Whole Bot Game, Someone Away, Someone Gone
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const positions: Positions = {};
    const faults: string[] = [];
    const times: number[] = [];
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
    for (; now < goAt + 150000 && !PipeRush.done(game, now); now += frame) {
        if (count > 2) game.away = new Set(now > goAt + 8000 && now < goAt + 20000 ? [1] : []);
        if (count > 2 && now > goAt + 30000) game.slots = game.slots.filter((slot) => slot !== 2);
        const pushed: Effect[] = [];
        PipeRush.tick(game, now, {}, {}, pushed);
        if (!pushed.every(survivesJson)) faults.push("effect");
        const view = PipeRush.view(game);
        if (game.endedAt !== null && counted !== game.round) {
            counted = game.round;
            times.push(...Object.values(game.times));
        }
        for (const slot of game.slots) bots[slot].step((page) => PipeRush.bot(view, { ...page, secret: PipeRush.secret(game, slot) }), PipeRush.control(), positions, now);
        if (Math.round(now / frame) % 6) continue;
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, 11]) {
            const context = fakeContext();
            PipeRush.draw(context, view, { now, positions, you, secret: JSON.parse(JSON.stringify(PipeRush.secret(game, you))), players: slotsOf(count).map((slot) => ({ slot, name: `Bot ${slot}` })) });
            calls += context.calls.count;
        }
    }
    const length = (now - goAt) / 1000;
    const quickest = Math.min(...times);
    check(`a whole game of ${count} bots runs, draws on every page and gets the water across`, !faults.length && PipeRush.done(game, now) && game.round === rounds && times.length >= rounds * 2 && largest < 3000 && calls > 1000 && quickest > 4000 && length < 90, faults.length ? [...new Set(faults)].join("; ") : `${(quickest / 1000).toFixed(1)} to ${(Math.max(...times) / 1000).toFixed(1)} s, view ${largest} bytes, ${length.toFixed(1)} s`);
};

export async function run({ check, fakeContext }: Harness) {
    boardChecks(check);
    waterChecks(check);
    clickChecks(check);
    placeChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

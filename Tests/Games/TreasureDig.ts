// Treasure Dig, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Harness, Check, FakeContext } from "../games.ts";
import type { Effect, Point, Position, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import TreasureDig, { type TreasureDigGame, type TreasureDigView, cellSize, centreOf, columns, digFor, gapOf, gridLeft, gridTop, length, nearOf, refillAfter, rows, tileAt, treasureCount } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureDig.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { newRunner, shove, shoveStun, startDash, step } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardHeight, boardWidth, hudHeight, pillHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 4000;
const tiles = [...Array(columns * rows).keys()];
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

// Start Spots On A Ring, As Cursor Party Gives Them
const spotsOf = (slots: number[]) =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(960 + Math.cos(angle) * 760), y: Math.round(576 + Math.sin(angle) * 400) }];
        }),
    );

const gameOf = (count: number, seed = 1): TreasureDigGame => {
    const slots = [...Array(count).keys()];
    return TreasureDig.start(slots, seeded(seed), goAt, spotsOf(slots));
};

// Treasures Where A Check Puts Them: 17 Is Column 1 Row 1, 60 Column 12 Row 3, 110 Column 14 Row 6
const placedGame = (count: number) => {
    const game = gameOf(count);
    game.treasures = [17, 60, 110];
    return game;
};

const tickAt = (game: TreasureDigGame, now: number, positions: Positions) => {
    const effects: Effect[] = [];
    TreasureDig.tick(game, now, positions, {}, effects);
    return effects;
};

const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot ?? "all"}`] : [])).join();

// Apart, Under Sand, Three Of Them
const placementFaults = (game: TreasureDigGame) => {
    const { treasures } = game;
    const faults: string[] = [];
    if (treasures.length !== treasureCount || new Set(treasures).size !== treasureCount) faults.push(`treasures ${treasures.join(" ")}`);
    if (treasures.some((tile) => game.dug[tile] || tile < 0 || tile >= columns * rows)) faults.push(`a treasure under a hole ${treasures.join(" ")}`);
    if (treasures.some((tile, index) => treasures.slice(index + 1).some((other) => gapOf(tile, other) <= 1))) faults.push(`treasures touching ${treasures.join(" ")}`);
    return faults;
};

// Counted Afresh From Pixels, Not From The Module's Own Sums
const chebyshev = (first: number, second: number) => {
    const from = centreOf(first);
    const to = centreOf(second);
    return Math.round(Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y)) / cellSize);
};

const numberFaults = (game: TreasureDigGame, view: TreasureDigView) =>
    Object.entries(view.dug).flatMap(([tile, hole]) => (hole.finder === undefined && hole.near !== Math.min(...game.treasures.map((treasure) => chebyshev(Number(tile), treasure))) ? [`tile ${tile} shows ${hole.near}`] : []));

// Warmer And Colder, As A Player Plays It: Dig Next To The Lowest Number, Or Close By With None Yet
const plan = (view: TreasureDigView, runner: Point, taken: Set<number>) => {
    const lowest = Object.entries(view.dug).reduce<{ tile: number; near: number } | undefined>((best, [tile, hole]) => (hole.near !== undefined && (!best || hole.near < best.near) ? { tile: Number(tile), near: hole.near } : best), undefined);
    const from = lowest ? centreOf(lowest.tile) : runner;
    const distance = (tile: number) => Math.hypot(centreOf(tile).x - from.x, centreOf(tile).y - from.y);
    return tiles.filter((tile) => !view.dug[tile] && !taken.has(tile)).reduce<number | undefined>((best, tile) => (best === undefined || distance(tile) < distance(best) ? tile : best), undefined);
};

// Runners Head For The Lowest Numbers, Dig, And Sometimes Dash A Rival Close By
const diggers = (game: TreasureDigGame, seed: number) => {
    const random = seeded(seed);
    const runners = game.slots.map((slot) => newRunner(game.starts[slot]));
    const goals: (number | undefined)[] = [];
    let plannedAt = -Infinity;
    return (now: number, effects: Effect[]): Positions => {
        // Last Tick's Shoves And Stuns, As The Board Applies Them
        for (const effect of effects) {
            if (effect.kind === "push") shove(runners[effect.slot], effect.x, effect.y, now);
            if (effect.kind === "stun") runners[effect.slot].stunUntil = effect.until;
        }
        const view = TreasureDig.view(game);
        const walls = TreasureDig.control(view, 0).walls;
        const fresh = now - plannedAt >= 250;
        if (fresh) plannedAt = now;
        for (const [slot, runner] of runners.entries()) {
            const goal = goals[slot];
            if (fresh || goal === undefined || view.dug[goal]) goals[slot] = plan(view, runner, new Set(goals.filter((other, index): other is number => index !== slot && other !== undefined)));
            const rival = runners.find((other) => other !== runner && Math.hypot(other.x - runner.x, other.y - runner.y) < 120);
            if (rival && random() < 0.02) startDash(runner, now);
            const target = goals[slot];
            step(runner, rival && now < runner.dashUntil ? rival : target === undefined ? runner : centreOf(target), frame, now, { walls });
        }
        return Object.fromEntries(runners.map((runner, slot): [number, Position] => [slot, { x: runner.x, y: runner.y, dashing: now < runner.dashUntil }]));
    };
};

// A Whole Game Of Bots, Each Tick Watched
const botGame = (count: number, seed: number, watch?: (game: TreasureDigGame, now: number, positions: Positions, before: number[]) => void) => {
    const game = gameOf(count, seed);
    const positionsAt = diggers(game, seed + 100);
    let effects: Effect[] = [];
    for (let now = goAt; now < game.endsAt; now += frame) {
        const positions = positionsAt(now, effects);
        const before = [...game.treasures];
        effects = tickAt(game, now, positions);
        watch?.(game, now, positions, before);
    }
    const sum = (counts: { [slot: number]: number }) => game.slots.reduce((total, slot) => total + counts[slot], 0);
    return { game, treasures: sum(game.found), digs: sum(game.tilesDug) };
};

const gridChecks = (check: Check) => {
    // 16 By 8 Tiles Of 114 Px, 48 Px In From The Sides, Between The Top Bar And The Score Pills
    const right = gridLeft + columns * cellSize;
    const bottom = gridTop + rows * cellSize;
    const known = gapOf(0, 17) === 1 && gapOf(0, 15) === 15 && gapOf(0, 127) === 15 && gapOf(20, 60) === 8 && tileAt({ x: 47, y: 500 }) === -1 && tileAt(centreOf(77)) === 77;
    const starts = [2, 5, 8].every((count) => Object.values(gameOf(count).starts).every((spot) => tileAt(spot) >= 0));
    check("a 16 by 8 grid of 114 px tiles fills the play area, 48 px in, every start on the sand", cellSize === 114 && gridLeft === 48 && right === boardWidth - 48 && gridTop >= hudHeight && bottom <= boardHeight - hudHeight && known && starts, `top ${gridTop}, bottom ${bottom}`);

    // Three Hidden At Start, Apart, Never Under A Runner
    const faults: string[] = [];
    for (let seed = 1; seed <= 300; seed++) {
        const game = gameOf(2 + (seed % 7), seed);
        faults.push(...placementFaults(game));
        const under = Object.values(game.starts).map(tileAt);
        if (game.treasures.some((tile) => under.includes(tile))) faults.push(`seed ${seed}: under a runner`);
    }
    check("over 300 seeds, 3 treasures hide apart from each other and never under a runner", !faults.length, faults.slice(0, 3).join("; "));
};

const digChecks = (check: Check) => {
    // 700 Ms On One Tile Digs It, A Tick For The Digger Only
    const timed = placedGame(1);
    const spot = { 0: centreOf(20) };
    tickAt(timed, 5000, spot);
    const ring = isDeepStrictEqual(TreasureDig.view(timed).digs, { 0: { tile: 20, since: 5000 } });
    const early = tickAt(timed, 5000 + digFor - 1, spot);
    const notYet = !timed.dug[20];
    const done = tickAt(timed, 5000 + digFor, spot);
    const view = TreasureDig.view(timed);
    check("700 ms on one tile digs it, every page seeing who digs which tile since when, a tick for the digger", ring && notYet && !early.length && sounds(done) === "tick 0" && isDeepStrictEqual(view.dug, { 20: { at: 5700, near: 3 } }) && !Object.keys(view.digs).length && timed.tilesDug[0] === 1 && timed.found[0] === 0, JSON.stringify(view.dug));

    // Leaving The Tile Starts Over
    const moved = placedGame(1);
    tickAt(moved, 5000, { 0: centreOf(20) });
    tickAt(moved, 5600, { 0: centreOf(21) });
    tickAt(moved, 5650, { 0: centreOf(20) });
    tickAt(moved, 5700, { 0: centreOf(20) });
    const reset = !moved.dug[20] && moved.digs[0]?.since === 5650;
    tickAt(moved, 5650 + digFor, { 0: centreOf(20) });
    check("leaving the tile resets the dig, coming back starts it over", reset && moved.dug[20]?.at === 5650 + digFor && !moved.dug[21]);

    // On A Tile Seam Something Always Digs, Wobble Keeps It
    const lined = placedGame(1);
    const border = centreOf(20).x + cellSize / 2;
    for (let tick = 0; tick <= digFor / frame + 1; tick++) tickAt(lined, 5000 + tick * frame, { 0: { x: border + (tick % 2 ? 4 : -4), y: centreOf(20).y } });
    const wobbled = Boolean(lined.dug[20]) !== Boolean(lined.dug[21]);
    const other = lined.dug[20] ? 21 : 20;
    const overHole = { x: border + (other === 21 ? -6 : 6), y: centreOf(20).y };
    for (let tick = 0; tick <= digFor / frame + 1; tick++) tickAt(lined, 6000 + tick * frame, { 0: overHole });
    check("standing on a line digs all the same, and over a hole's edge the sand beside it", wobbled && Boolean(lined.dug[other]));

    // A Dash Shoves, Stuns Under Stars, And Spoils The Dig
    const shoved = placedGame(2);
    const tile = centreOf(20);
    const far = { x: 1700, y: 900 };
    tickAt(shoved, 5000, { 0: far, 1: tile });
    const hit = tickAt(shoved, 5500, { 0: { x: tile.x - 20, y: tile.y, dashing: true }, 1: tile });
    const spoiled = shoved.digs[1] === undefined && TreasureDig.marks(shoved, 5600)[1]?.knocked === true && hit.some((effect) => effect.kind === "stun" && effect.slot === 1);
    tickAt(shoved, 5800, { 0: far, 1: tile });
    const stunned = !shoved.dug[20] && shoved.digs[1] === undefined;
    tickAt(shoved, 5500 + shoveStun, { 0: far, 1: tile });
    tickAt(shoved, 5500 + shoveStun + digFor - 1, { 0: far, 1: tile });
    const again = !shoved.dug[20] && shoved.digs[1]?.since === 5500 + shoveStun;
    tickAt(shoved, 5500 + shoveStun + digFor, { 0: far, 1: tile });
    check("a dash shoves and stuns the victim under stars, resetting their dig until the stun ends", spoiled && stunned && again && shoved.dug[20]?.at === 5500 + shoveStun + digFor && TreasureDig.marks(shoved, 5500 + shoveStun)[1] === undefined);

    // Away Or Gone Digs Nothing
    const away = placedGame(3);
    away.away = new Set([1]);
    for (let now = 5000; now <= 6000; now += frame) tickAt(away, now, { 0: centreOf(20), 1: centreOf(40) });
    check("away players dig nothing", Boolean(away.dug[20]) && !away.dug[40] && away.digs[1] === undefined && away.tilesDug[1] === 0 && away.tilesDug[2] === 0);
};

const treasureChecks = (check: Check) => {
    // Found: +1, A Coin For The Finder, The Bank For Everyone, Another Hidden At Once By The Rules
    const game = placedGame(2);
    const elsewhere = { x: 1700, y: 900 };
    tickAt(game, 5000, { 0: centreOf(20), 1: elsewhere });
    tickAt(game, 5700, { 0: centreOf(20), 1: elsewhere });
    const before = TreasureDig.view(game).dug[20]?.near;
    tickAt(game, 6000, { 0: centreOf(17), 1: elsewhere });
    const found = tickAt(game, 6700, { 0: centreOf(17), 1: elsewhere });
    const view = TreasureDig.view(game);
    const added = game.treasures.filter((tile) => tile !== 60 && tile !== 110);
    const ruled = !placementFaults(game).length && added.length === 1 && added[0] !== tileAt(elsewhere) && added[0] !== 17;
    const after = view.dug[20]?.near;
    check(
        "a found treasure scores 1, a coin for the finder and the bank on every page, a gem where it was, another hidden at once by the rules",
        game.found[0] === 1 && game.tilesDug[0] === 2 && sounds(found) === "coin 0,bank all" && isDeepStrictEqual(view.dug[17], { at: 6700, finder: 0 }) && ruled,
        `new treasure at ${added.join()}`,
    );
    check("numbers update when a treasure moves", before === 3 && after === nearOf(game.treasures, 20) && after !== before && !numberFaults(game, view).length, `${before} then ${after}`);

    // The View Holds Holes And Numbers, Never The Treasures
    check("the view never holds where treasures hide", isDeepStrictEqual(Object.keys(view).sort(), ["digs", "dug", "endsAt", "found", "starts"]) && !Object.values(view.dug).some((hole) => hole.finder === undefined && hole.near === 0));

    // Sand Blows Back In After 12 S, And The Tile Digs Again
    const refilled = placedGame(1);
    tickAt(refilled, 5000, { 0: centreOf(20) });
    tickAt(refilled, 5700, { 0: centreOf(20) });
    tickAt(refilled, 5700 + refillAfter - 1, { 0: centreOf(40) });
    const kept = Boolean(refilled.dug[20]);
    tickAt(refilled, 5700 + refillAfter, { 0: centreOf(20) });
    check("a hole fills back in after 12 s, and the tile digs again", kept && !refilled.dug[20] && refilled.digs[0]?.since === 5700 + refillAfter);
};

const roundChecks = (check: Check) => {
    // Ranked By Treasures, Prospector To The Most Tiles Dug
    const ranked = gameOf(4, 5);
    Object.assign(ranked.found, { 0: 3, 1: 7, 2: 3, 3: 0 });
    Object.assign(ranked.tilesDug, { 0: 14, 1: 1, 2: 0, 3: 9 });
    const award = TreasureDig.award(ranked);
    check(
        "ranked by treasures, Prospector to the most tiles dug",
        TreasureDig.standings(ranked).map((standing) => standing.score).join() === "3,7,3,0" &&
            award.title === "Prospector" &&
            !award.lowest &&
            award.entries.map((entry) => `${entry.slot} ${entry.value} ${entry.text}`).join() === "0 14 14 Tiles,1 1 1 Tile,3 9 9 Tiles" &&
            TreasureDig.scoreOf(TreasureDig.view(ranked), 1) === "7",
    );
    check("done at 45 s", length === 45000 && !TreasureDig.done(ranked, ranked.endsAt - 1) && TreasureDig.done(ranked, ranked.endsAt));
};

const botChecks = (check: Check) => {
    // The Rules Hold Every Tick: Apart, Under Sand, Never Under A Runner, Numbers True
    const faults: string[] = [];
    for (const count of [2, 4, 10]) {
        for (let seed = 1; seed <= 3; seed++) {
            botGame(count, seed, (game, now, positions, before) => {
                const under = game.slots.flatMap((slot) => (positions[slot] ? [tileAt(positions[slot])] : []));
                const hidden = game.treasures.filter((tile) => !before.includes(tile));
                faults.push(...placementFaults(game).map((fault) => `${count}/${seed} at ${now.toFixed(0)}: ${fault}`));
                if (hidden.some((tile) => under.includes(tile))) faults.push(`${count}/${seed} at ${now.toFixed(0)}: hidden under a runner`);
                if (Math.round(now - goAt) % 500 < frame) faults.push(...numberFaults(game, TreasureDig.view(game)));
            });
        }
    }
    check("through whole bot games every treasure hides by the rules and every number is the true distance", !faults.length, faults.slice(0, 3).join("; "));

    // Bots Reading The Numbers: Treasures And Digs A Game
    const rounds = [2, 4, 10].map((count) => {
        const games = [1, 2, 3, 4].map((seed) => botGame(count, seed));
        return { count, treasures: average(games.map((game) => game.treasures)), digs: average(games.map((game) => game.digs)) };
    });
    const summary = rounds.map((round) => `${round.count} players: ${round.treasures.toFixed(1)} treasures from ${round.digs.toFixed(0)} digs`).join(", ");
    check("bots following the numbers find treasure steadily with 2, 4 and 10 players", rounds.every((round) => round.treasures >= 4 && round.treasures <= round.count * 10 && round.digs > round.treasures * 3), summary);

    // Same Seed, Same Moves, Same Game
    const first = botGame(4, 9).game;
    const second = botGame(4, 9).game;
    const other = botGame(4, 10).game;
    const state = (game: TreasureDigGame) => JSON.stringify({ view: TreasureDig.view(game), treasures: game.treasures, dug: game.tilesDug });
    check("the same seed plays the same game", state(first) === state(second) && state(first) !== state(other));
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    // 8 Bots, A Full Game Drawn Every 20 Ticks
    const game = gameOf(8, 12);
    const positionsAt = diggers(game, 13);
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    const drawAt = (now: number, positions: Positions) => {
        const view = TreasureDig.view(game);
        const marks = TreasureDig.marks(game, now);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!isDeepStrictEqual(view, JSON.parse(JSON.stringify(view))) || !isDeepStrictEqual(marks, JSON.parse(JSON.stringify(marks)))) faults.push(`view at ${now.toFixed(0)}`);
        for (const you of [0, 3, 7]) {
            const context = fakeContext();
            TreasureDig.draw(context, view, { now, positions, you });
            calls += context.calls.count;
            const control = TreasureDig.control(view, you);
            if (control.mode !== "run" || !control.walls?.length || TreasureDig.scoreOf(view, you) !== String(game.found[you])) faults.push(`control or score at ${now.toFixed(0)}`);
        }
    };
    try {
        drawAt(goAt - 2000, {});
        let index = 0;
        let effects: Effect[] = [];
        for (let now = goAt; now < game.endsAt; now += frame, index++) {
            const positions = positionsAt(now, effects);
            effects = tickAt(game, now, positions);
            if (index % 20 === 0) drawAt(now, positions);
        }
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    const onSand = gridTop + rows * cellSize <= boardHeight - hudHeight + (hudHeight - pillHeight) / 2;
    check("treasure dig views survive JSON and stay small, and every phase draws", !faults.length && largest < 5000 && calls > 0 && onSand, faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, found ${game.slots.map((slot) => game.found[slot]).join(" ")}`);
};

export async function run({ check, fakeContext }: Harness) {
    gridChecks(check);
    digChecks(check);
    treasureChecks(check);
    roundChecks(check);
    botChecks(check);
    drawChecks(check, fakeContext);
}

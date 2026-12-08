// Light Trails, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Point, Positions, SoundEffect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import LightTrails, { type LightTrailsGame, breakFor, forgiveFor, gridTop, lastBonus, ownFor, roundFor, rounds, rows, showFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/LightTrails.ts";
import { cellSize, columns } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/PaintGrab.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, boardWidth, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

type Timed = Effect & { now: number };
type Spots = { [slot: number]: Point };

const frame = 1000 / 60;
const goAt = 4000;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];

// Spots On A Wide Ring, Like Cursor Party's
const spotsOf = (count: number): Spots =>
    Object.fromEntries(
        [...Array(count).keys()].map((slot) => {
            const angle = Math.PI + (slot * Math.PI * 2) / count;
            return [slot, { x: Math.round(960 + Math.cos(angle) * 760), y: Math.round(576 + Math.sin(angle) * 400) }];
        }),
    );

const gameOf = (spots: Spots): LightTrailsGame => LightTrails.start(Object.keys(spots).map(Number), seeded(1), goAt, spots);

// Steps The Host At 60 Ticks A Second
const play = (game: LightTrailsGame, from: number, to: number, positionsAt: (now: number) => Positions) => {
    const effects: Timed[] = [];
    for (let tick = 0; from + tick * frame < to; tick++) {
        const now = from + tick * frame;
        const ticked: Effect[] = [];
        LightTrails.tick(game, now, positionsAt(now), {}, ticked);
        effects.push(...ticked.map((effect) => ({ ...effect, now })));
    }
    return effects;
};

// Straight From One Spot To Another, Then Holding There
const line =
    (from: Point, to: Point, start: number, speed = 900) =>
    (now: number): Point => {
        const share = Math.min(1, Math.max(0, ((now - start) * speed) / 1000 / Math.hypot(to.x - from.x, to.y - from.y)));
        return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
    };

const cellAt = (point: Point) => Math.floor((point.y - gridTop) / cellSize) * columns + Math.floor(point.x / cellSize);
const sounds = (effects: readonly Timed[], name: string) => effects.filter((effect): effect is SoundEffect & { now: number } => effect.kind === "sound" && effect.name === name);

const sweepChecks = (check: Check) => {
    check("light trails uses paint grab's cells between the hud and the score pills", columns * cellSize === boardWidth && gridTop >= hudHeight && gridTop + rows * cellSize <= boardHeight - hudHeight && rows >= 22, `${columns} x ${rows} from y ${gridTop}`);

    // A Dash Covers 30 Px A Tick
    const dashing = gameOf({ 0: { x: 100, y: 300 }, 1: { x: 1800, y: 900 } });
    const right = line({ x: 100, y: 300 }, { x: 1800, y: 300 }, goAt, 1800);
    play(dashing, goAt, goAt + 1200, (now) => ({ 0: right(now), 1: { x: 1800, y: 900 } }));
    const wanted = [...Array(columns).keys()].filter((column) => column >= Math.floor(100 / cellSize) && column <= Math.floor(1800 / cellSize));
    const marked = wanted.filter((column) => dashing.owners[cellAt({ x: column * cellSize + 1, y: 300 })] === 0);
    check("a dashing runner marks every cell its centre crosses", marked.length === wanted.length && dashing.cells[0] === wanted.length && dashing.out[0] === undefined, `${marked.length} of ${wanted.length} cells`);

    // A Late Report Jumping 250 Px Still Leaves No Gap
    const jumping = gameOf({ 0: { x: 100, y: 120 }, 1: { x: 1800, y: 900 } });
    play(jumping, goAt, goAt + 600, (now) => {
        const step = Math.min(4, Math.floor((now - goAt) / 100));
        return { 0: { x: 100 + step * 250, y: 120 + step * 210 }, 1: { x: 1800, y: 900 } };
    });
    const owned = new Set(jumping.owners.flatMap((owner, cell) => (owner === 0 ? [cell] : [])));
    const reached = new Set([cellAt({ x: 100, y: 120 })]);
    for (const cell of reached) {
        const neighbours = [cell % columns ? cell - 1 : -1, (cell + 1) % columns ? cell + 1 : -1, cell - columns, cell + columns];
        for (const next of neighbours) if (owned.has(next)) reached.add(next);
    }
    const expected = Math.abs(Math.floor(1100 / cellSize) - Math.floor(100 / cellSize)) + Math.abs(Math.floor((960 - gridTop) / cellSize) - Math.floor((120 - gridTop) / cellSize)) + 1;
    check("a late report that jumps far still leaves a gapless trail", owned.size === expected && reached.size === owned.size && owned.has(cellAt({ x: 1100, y: 960 })), `${owned.size} cells of ${expected}, ${reached.size} joined`);
};

const crossChecks = (check: Check) => {
    // Down Column 24, Then Across Row 10 A Second Later
    const far = { x: 1800, y: 950 };
    const crossing = gameOf({ 0: { x: 980, y: 200 }, 1: { x: 600, y: 500 }, 2: far });
    const down = line({ x: 980, y: 200 }, { x: 980, y: 900 }, goAt);
    const across = line({ x: 600, y: 500 }, { x: 1400, y: 500 }, goAt + 1000);
    const effects = play(crossing, goAt, goAt + 2000, (now) => ({ 0: down(now), 1: across(now), 2: far }));
    const hit = cellAt({ x: 980, y: 500 });
    const marks = LightTrails.marks(crossing);
    const outs = sounds(effects, "out");
    check("crossing another's trail puts you out, a ghost, with the out sound for all", crossing.out[1] !== undefined && crossing.owners[hit] === 0 && crossing.owners[hit + 1] === -1 && outs.length === 1 && outs[0].slot === undefined && marks[1]?.ghost === true && marks[0] === undefined && crossing.endedAt === null);
    const ghost = crossing.cells[1];
    const up = line({ x: 1400, y: 500 }, { x: 1400, y: 300 }, goAt + 2000);
    play(crossing, goAt + 2000, goAt + 2300, (now) => ({ 0: down(now), 1: up(now), 2: far }));
    check("a ghost marks nothing while the round goes on", crossing.cells[1] === ghost && crossing.owners[cellAt({ x: 1400, y: 300 })] === -1 && crossing.endedAt === null);
    crossing.away = new Set([2]);
    play(crossing, goAt + 2300, goAt + 2300 + frame, (now) => ({ 0: down(now), 1: up(now) }));
    check("the last one standing ends the round and gets +20 on top of its cells", crossing.endedAt !== null && crossing.winner === 0 && crossing.points[0] === crossing.cells[0] + lastBonus && crossing.points[1] === ghost && ghost > 5, JSON.stringify(crossing.points));

    // Crossed 60 Ms After The Mark, Then 260 Ms
    const crossedAfter = (late: number) => {
        const startX = 960 - 0.9 * ((480 - 200) / 0.9 + late);
        const game = gameOf({ 0: { x: 980, y: 200 }, 1: { x: startX, y: 500 } });
        const fall = line({ x: 980, y: 200 }, { x: 980, y: 900 }, goAt);
        const run = line({ x: startX, y: 500 }, { x: 1400, y: 500 }, goAt);
        play(game, goAt, goAt + 1500, (now) => ({ 0: fall(now), 1: run(now) }));
        return game;
    };
    const together = crossedAfter(60);
    const apart = crossedAfter(260);
    const age = (apart.out[1] ?? 0) - goAt - apart.trails[0][hit];
    check("a trail crossed within 150 ms of its mark is forgiven, later is out", together.out[0] === undefined && together.out[1] === undefined && together.owners[hit] === 0 && together.owners[hit + 1] === 1 && apart.out[1] !== undefined && age >= forgiveFor, `out ${age.toFixed(0)} ms after the mark`);

    // Right, Straight Back, A Second Still, Then Right Again
    const own = gameOf({ 0: { x: 500, y: 500 }, 1: { x: 1700, y: 900 } });
    const turn = 2000 / 9;
    const back = 5000 / 9;
    const route = (now: number): Point => {
        const time = now - goAt;
        if (time < turn) return { x: 500 + 0.9 * time, y: 500 };
        if (time < back) return { x: 700 - 0.9 * (time - turn), y: 500 };
        if (time < back + 1000) return { x: 400, y: 500 };
        return { x: 400 + 0.9 * (time - back - 1000), y: 500 };
    };
    play(own, goAt, goAt + 1500, (now) => ({ 0: route(now), 1: { x: 1700, y: 900 } }));
    const safe = own.out[0] === undefined && own.cells[0] === 8;
    play(own, goAt + 1500, goAt + 1800, (now) => ({ 0: route(now), 1: { x: 1700, y: 900 } }));
    const reentered = goAt + back + 1000 + 40 / 0.9;
    check("your own trail is safe for 600 ms, standing still too, older is out", safe && ownFor === 600 && own.out[0] !== undefined && Math.abs(own.out[0] - reentered) <= frame + 1, `${own.cells[0]} cells, out at ${((own.out[0] ?? 0) - goAt).toFixed(0)} ms`);
};

const roundChecks = (check: Check) => {
    // Three Standing Still, So The Round Runs Out
    const spots = spotsOf(3);
    const still = gameOf(spots);
    const first = play(still, goAt, goAt + roundFor + frame * 2, () => spots);
    const endedAt = still.endedAt ?? 0;
    const next = endedAt + breakFor;
    check("a round runs out after 20 s, no bonus with several left", Math.abs(endedAt - goAt - roundFor) <= frame && still.winner === null && [0, 1, 2].every((slot) => still.points[slot] === 1), JSON.stringify(still.points));
    const counts = sounds(first, "count").map((effect) => effect.at);
    check("the next count plays together on every page", counts.join() === [next - 3000, next - 2000, next - 1000].join() && sounds(first, "go")[0]?.at === next && sounds(first, "finish").length === 1, counts.join());
    const ended = LightTrails.view(still, endedAt + 10);
    check("runners hold still once a round ends, the timer counts to the next go", LightTrails.control(ended, 0, endedAt + 10).frozen === true && ended.endsAt === next);
    const between = play(still, endedAt + frame, endedAt + showFor + frame * 3, () => spots);
    const snaps = between.filter((effect) => effect.kind === "snap");
    check(
        "the next round clears the grid and snaps runners home",
        still.round === 2 && still.goAt === next && still.endedAt === null && snaps.length === 3 && snaps.every((effect) => effect.kind === "snap" && effect.x === spots[effect.slot].x && effect.y === spots[effect.slot].y) && still.owners.every((owner) => owner === -1) && between.some((effect) => effect.kind === "note" && effect.text === "Started Round 2"),
    );
    const counting = LightTrails.view(still, next - 1);
    const going = LightTrails.view(still, next);
    check("runners stay frozen until the round's own go", LightTrails.control(counting, 0, next - 1).frozen === true && LightTrails.control(going, 0, next).frozen === false && counting.endsAt === next && going.endsAt === next + roundFor);

    // One Left Ends Round 2, Round 3 Ends The Game
    const eastward = line(spots[2], { x: 1700, y: spots[2].y }, next);
    play(still, next, next + 3000, (now) => ({ 0: spots[0], 1: spots[1], 2: eastward(now) }));
    check("a round with nobody out keeps going", still.endedAt === null && still.out[2] === undefined && still.cells[2] > 5);
    still.away = new Set([0, 1]);
    play(still, next + 3000, next + 3100, () => ({ 2: eastward(next + 3000) }));
    check("away players are out, leaving one standing with the bonus", still.endedAt !== null && still.winner === 2 && still.points[2] === 1 + still.cells[2] + lastBonus && still.points[0] === 2);
    still.away = new Set();
    const lastGo = (still.endedAt ?? 0) + breakFor;
    play(still, still.endedAt ?? 0, lastGo + roundFor + frame * 2, () => spots);
    check("three rounds, then the game is done after the last result", still.round === rounds && still.endedAt !== null && !LightTrails.done(still, still.endedAt + showFor - 1) && LightTrails.done(still, still.endedAt + showFor));

    // An Away Player Is Out At Once And Adds Nothing
    const awaySpots = spotsOf(3);
    const away = gameOf(awaySpots);
    away.away = new Set([2]);
    const awayEffects = play(away, goAt, goAt + 200, () => ({ 0: awaySpots[0], 1: awaySpots[1] }));
    check("an away player is out at once, silently, and adds nothing", away.out[2] !== undefined && away.cells[2] === 0 && away.owners[cellAt(awaySpots[2])] === -1 && !sounds(awayEffects, "out").length && away.endedAt === null);
    const pair = gameOf(spotsOf(2));
    pair.away = new Set([1]);
    play(pair, goAt, goAt + frame, () => ({ 0: pair.starts[0] }));
    check("with one player here the round ends at once", pair.endedAt !== null && pair.winner === 0);
};

// Slot 0 Holds, The Rest Run In And Back
const botAt = (spot: Point, slot: number, roundGo: number, now: number): Point => {
    if (!slot) return spot;
    const distance = Math.hypot(960 - spot.x, 540 - spot.y);
    const travelled = Math.max(0, (now - roundGo) * (0.6 + slot * 0.04));
    const along = Math.min(travelled, 800 - travelled);
    return { x: spot.x + ((960 - spot.x) / distance) * along, y: spot.y + ((540 - spot.y) / distance) * along };
};

const wholeGame = (count: number, check: Check, fakeContext: () => FakeContext) => {
    const spots = spotsOf(count);
    const game = gameOf(spots);
    const players = [...Array(count).keys()].map((slot) => ({ slot, name: names[slot] }));
    const best: { [slot: number]: number } = {};
    const faults: string[] = [];
    let largestView = 0;
    const winners: (number | null)[] = [];
    for (let tick = 0; tick < 12000 && !LightTrails.done(game, goAt + tick * frame); tick++) {
        const now = goAt + tick * frame;
        const positions: Positions = Object.fromEntries(Object.entries(spots).map(([slot, spot]) => [slot, { ...botAt(spot, Number(slot), game.goAt, now), dashing: false }]));
        const running = game.endedAt === null;
        LightTrails.tick(game, now, positions, {}, []);
        if (running && game.endedAt !== null) {
            winners.push(game.winner);
            for (const slot of game.slots) best[slot] = Math.max(best[slot] ?? 0, game.cells[slot]);
        }
        if (tick % 6) continue;
        try {
            const view = LightTrails.view(game, now);
            largestView = Math.max(largestView, JSON.stringify(view).length);
            if (!isDeepStrictEqual(view, JSON.parse(JSON.stringify(view)))) faults.push(`view at ${now.toFixed(0)}`);
            for (const you of [0, count - 1]) {
                LightTrails.draw(fakeContext(), view, { now, positions, you, players });
                const control = LightTrails.control(view, you, now);
                if (control.mode !== "run" || !control.at) faults.push("control");
            }
            LightTrails.marks(game);
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
            break;
        }
    }
    const award = LightTrails.award(game);
    const places = LightTrails.standings(game).sort((first, second) => second.score - first.score);
    const awardRight = award.title === "Trailblazer" && award.entries.length === Object.values(best).filter((cells) => cells > 0).length && award.entries.every((entry) => entry.value === best[entry.slot] && entry.text === `${entry.value} ${entry.value === 1 ? "Cell" : "Cells"}`);
    check(`a whole game with ${count} players draws in every phase and ends`, !faults.length && LightTrails.done(game, goAt + 200000) && game.round === rounds && winners.join() === "0,0,0", faults.length ? faults.slice(0, 2).join("; ") : `largest view ${largestView} bytes, winners ${winners.join()}`);
    check(`${count} players: ranked by points, trailblazer is the longest single round`, places[0].slot === 0 && game.points[0] === rounds * (1 + lastBonus) && places.every((standing) => standing.score === game.points[standing.slot]) && awardRight, JSON.stringify(award.entries));
};

export async function run({ check, fakeContext }: Harness) {
    sweepChecks(check);
    crossChecks(check);
    roundChecks(check);
    wholeGame(2, check, fakeContext);
    wholeGame(10, check, fakeContext);
}

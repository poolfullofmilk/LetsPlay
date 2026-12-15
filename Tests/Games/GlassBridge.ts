// Glass Bridge, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { BotPage, Effect, GameMessage, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import GlassBridge, { type GlassBridgeGame, type GlassBridgeView, boxOf, breakBetween, bridgeShove, closeFor, deck, fallFor, landings, nudge, paneAt, rails, roundFor, rounds, rowsFor, showFor, speed, steps, weighFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/GlassBridge.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { accept, bumpSpeed, newRunner, pushMilliseconds, runnerRadius, shove, startDash, sweep } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 4000;
const cliff: Point = { x: 100, y: 550 };
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];
const gameOf = (count: number, seed = count): GlassBridgeGame => GlassBridge.start([...Array(count).keys()], seeded(seed), goAt);

// Steps The Host At 60 Ticks A Second
const play = (game: GlassBridgeGame, from: number, to: number, positionsAt: (now: number) => Positions) => {
    const effects: Effect[] = [];
    for (let now = from; now < to - 0.001; now += frame) GlassBridge.tick(game, now, positionsAt(now), {}, effects);
    return effects;
};
const sounds = (effects: readonly Effect[], name: string) => effects.filter((effect) => effect.kind === "sound" && effect.name === name).length;
const snapsOf = (effects: readonly Effect[], slot: number) => effects.filter((effect) => effect.kind === "snap" && effect.slot === slot).length;

// The Pane That Holds, And One That Breaks
const goodOf = (game: GlassBridgeGame, step: number) => step * game.rows + game.ways[game.round - 1][step];
const badOf = (game: GlassBridgeGame, step: number) => step * game.rows + ((game.ways[game.round - 1][step] + 1) % game.rows);
const onPane = (game: GlassBridgeGame, pane: number): Point => {
    const box = boxOf(pane, game.rows);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
const settled = weighFor + frame * 3;

const deckChecks = (check: Check) => {
    const faults: string[] = [];
    for (const rows of [2, 3, 4]) {
        for (let pane = 0; pane < steps * rows; pane++) {
            const { x, y, width, height } = boxOf(pane, rows);
            if ([[1, 1], [width - 1, height - 1], [width / 2, height / 2]].some(([along, down]) => paneAt({ x: x + along, y: y + down }, rows) !== pane)) faults.push(`pane ${pane} of ${rows} rows`);
            // Steel Or Rock On Both Sides Of Every Pane
            if (paneAt({ x: x - 1, y: y + 5 }, rows) !== -1 || paneAt({ x: x + width + 1, y: y + 5 }, rows) !== -1) faults.push(`beside pane ${pane} of ${rows} rows`);
        }
    }
    check("eight steps of panes between steel and rock, each found from any point on it", !faults.length, faults.slice(0, 3).join("; "));
    check("two players get 2 panes a step, up to four 3, more 4", [2, 3, 4, 5, 10].map(rowsFor).join() === "2,3,3,4,4");
    const escaped = [...Array(360).keys()].filter((way) => {
        const end = sweep({ x: 960, y: 550 }, { x: 960 + Math.cos((way * Math.PI) / 180) * 2000, y: 550 + Math.sin((way * Math.PI) / 180) * 2000 }, runnerRadius, rails);
        return end.y < deck.top + runnerRadius - 1 || end.y > deck.bottom - runnerRadius + 1;
    });
    check("rails keep every runner on the deck, clear of both bars", !escaped.length && deck.top > hudHeight && deck.bottom < 1000, `${escaped.length} ways out`);
    const crowded: string[] = [];
    for (let count = 2; count <= 10; count++) {
        const spots = Object.values(gameOf(count).starts);
        if (spots.some((spot, place) => spot.x + runnerRadius > deck.left || spot.y < deck.top + runnerRadius || spot.y > deck.bottom - runnerRadius || spots.slice(place + 1).some((other) => Math.hypot(spot.x - other.x, spot.y - other.y) < 100))) crowded.push(`${count} players`);
    }
    const apart = landings.every((spot, place) => spot.x - runnerRadius > deck.right && landings.slice(place + 1).every((other) => Math.hypot(spot.x - other.x, spot.y - other.y) > 90));
    check("everyone starts on the left cliff and has a spot on the right one, apart", !crowded.length && apart, crowded.join());
};

const wayChecks = (check: Check) => {
    const game = gameOf(6);
    const held = new Set([...Array(20).keys()].flatMap((seed) => gameOf(6, seed + 1).ways.flat()));
    check("one pane a step holds, from the seed, each row as likely", game.ways.length === rounds && game.ways.every((way) => way.length === steps) && isDeepStrictEqual(game.ways, gameOf(6).ways) && held.size === 4);
    // The Same View Whatever The Way, Until Someone Finds It
    const other = { ...gameOf(6), ways: game.ways.map((way) => way.map((row) => (row + 1) % game.rows)) };
    check("no view tells the way before it is found", JSON.stringify(GlassBridge.view(game, goAt)) === JSON.stringify(GlassBridge.view(other, goAt)) && !("secret" in GlassBridge));
};

const weighChecks = (check: Check) => {
    const game = gameOf(3);
    const good = goodOf(game, 0);
    const spot = onPane(game, good);
    play(game, goAt, goAt + weighFor - frame, () => ({ 0: spot, 1: cliff, 2: cliff }));
    const early = game.tried[good];
    const found = play(game, goAt + weighFor - frame, goAt + settled, () => ({ 0: spot, 1: cliff, 2: cliff }));
    play(game, goAt + settled, goAt + 600, () => ({ 0: spot, 1: spot, 2: cliff }));
    check("the first weight lights the good pane for a point to its finder alone", !early && game.tried[good]?.holds === true && game.tried[good].slot === 0 && sounds(found, "coin") === 1 && game.points[0] === 1 && game.points[1] === 0 && !game.falls[0] && !game.falls[1], JSON.stringify(game.points));

    const breaking = gameOf(3);
    const bad = badOf(breaking, 2);
    const hole = onPane(breaking, bad);
    const broke = play(breaking, goAt, goAt + settled, () => ({ 0: hole, 1: { x: hole.x + 40, y: hole.y }, 2: cliff }));
    check("a bad one shatters and takes everyone standing on it, for nothing", breaking.tried[bad]?.holds === false && sounds(broke, "crash") === 1 && Boolean(breaking.falls[0] && breaking.falls[1]) && breaking.points[0] === 0 && breaking.points[1] === 0);
    const late = play(breaking, goAt + 500, goAt + 500 + settled, () => ({ 0: cliff, 1: cliff, 2: hole }));
    check("the hole stays open for whoever comes after", breaking.falls[2] !== undefined && breaking.fallen[2] === 1 && sounds(late, "crash") === 0 && sounds(late, "drop") === 1);

    const clipping = gameOf(2);
    play(clipping, goAt, goAt + weighFor - 2 * frame, () => ({ 0: onPane(clipping, badOf(clipping, 1)), 1: cliff }));
    play(clipping, goAt + weighFor - 2 * frame, goAt + 400, () => ({ 0: { x: boxOf(badOf(clipping, 1), clipping.rows).x - 8, y: 550 }, 1: cliff }));
    check("a clipped corner is forgiven, steel always holds", !Object.keys(clipping.tried).length && !clipping.falls[0]);
};

const fallChecks = (check: Check) => {
    const game = gameOf(2);
    const hole = onPane(game, badOf(game, 3));
    // Its Old Spot Still Arrives For A While
    const effects = play(game, goAt, goAt + fallFor, (now) => ({ 0: now < goAt + settled + 120 ? hole : game.starts[0], 1: cliff }));
    const fellAt = game.falls[0]!.at;
    const view = GlassBridge.view(game, fellAt + 10);
    const frozenAt = (now: number) => GlassBridge.control(view, 0, now).frozen;
    check("a fall is one snap home at once, hidden and frozen for 1 s", snapsOf(effects, 0) === 1 && game.fallen[0] === 1 && GlassBridge.marks(game, fellAt + 10)[0]?.hidden === true && frozenAt(fellAt + fallFor - 1) === true && frozenAt(fellAt + fallFor) === false && view.falls[0]?.x === Math.round(hole.x), `${snapsOf(effects, 0)} snaps, ${game.fallen[0]} falls`);
    play(game, goAt + fallFor, fellAt + fallFor + 2 * frame, () => ({ 0: game.starts[0], 1: cliff }));
    check("then they are back on the cliff and shown again", !game.falls[0] && !GlassBridge.marks(game, fellAt + fallFor + 40)[0]);
};

const bumpChecks = (check: Check) => {
    const game = gameOf(3);
    const beam = { x: boxOf(0, game.rows).x + boxOf(0, game.rows).width + 23, y: 500 };
    const pair = { 1: { x: beam.x + 18, y: beam.y }, 2: cliff };
    const touched = play(game, goAt, goAt + frame, () => ({ 0: beam, ...pair })).filter((effect) => effect.kind === "push");
    check("a plain touch only nudges both apart", touched.length === 2 && touched.every((effect) => Math.abs(Math.hypot(effect.x, effect.y) - bumpSpeed * nudge) < 1e-6));
    const shoved = play(game, goAt + 400, goAt + 400 + frame, () => ({ 0: { ...beam, dashing: true }, ...pair }));
    check("a dash shoves a rival 250 px toward the glass ahead and stuns them under stars", (bridgeShove * pushMilliseconds) / 2000 === 250 && shoved.some((effect) => effect.kind === "push" && effect.slot === 1 && Math.abs(effect.x - bridgeShove) < 1e-6) && shoved.some((effect) => effect.kind === "stun" && effect.slot === 1) && GlassBridge.marks(game, goAt + 500)[1]?.knocked === true);
    // Carried Over Untried Glass, The Victim Weighs On It
    const pane = badOf(game, 1);
    play(game, goAt + 450, goAt + 450 + settled, () => ({ 0: beam, 1: onPane(game, pane), 2: cliff }));
    check("whoever is shoved onto untried glass settles it", game.tried[pane]?.slot === 1 && game.falls[1] !== undefined && !game.falls[0]);
};

const acrossChecks = (check: Check) => {
    const game = gameOf(5);
    const there = (past: number): Point => ({ x: deck.right + past, y: 550 });
    // Two In One Tick, The Further Along First
    play(game, goAt, goAt + frame, () => ({ 0: there(2), 1: there(6), 2: cliff, 3: cliff, 4: cliff }));
    play(game, goAt + 500, goAt + 500 + frame, () => ({ 0: landings[1], 1: landings[0], 2: there(1), 3: cliff, 4: cliff }));
    const closes = game.closesAt;
    play(game, goAt + 900, goAt + 900 + frame, () => ({ 2: landings[2], 3: there(1), 4: cliff }));
    check("the first three across score 3, 2 and 1, the further along winning a tie", game.across.map((runner) => runner.slot).join() === "1,0,2,3" && [1, 0, 2, 3, 4].map((slot) => game.points[slot]).join() === "3,2,1,0,0", JSON.stringify(game.points));
    const control = GlassBridge.control(GlassBridge.view(game, goAt + 950), 1, goAt + 950);
    check("whoever is across walks to their own stone and stays", control.holds[0]?.x === landings[0].x && control.holds[0].radius > 400 && !control.frozen && !GlassBridge.control(GlassBridge.view(game, goAt + 950), 4, goAt + 950).holds.length);
    play(game, goAt + 950, closes - frame, () => ({ 4: cliff }));
    const open = game.endedAt === null;
    play(game, closes - frame, closes + frame, () => ({ 4: cliff }));
    check("the bridge closes 1 s after the third", open && game.endedAt !== null && Math.abs(closes - (goAt + 500) - closeFor) < frame, `${(closes - goAt).toFixed(0)} ms after Go`);

    const pair = gameOf(3);
    pair.away = new Set([2]);
    play(pair, goAt, goAt + 100, () => ({ 0: there(1), 1: there(1) }));
    check("it closes too once everyone present is across, nobody Away waited for", pair.closesAt < goAt + closeFor + frame * 2);
    const nobody = gameOf(2);
    play(nobody, goAt, goAt + roundFor + frame * 2, () => ({ 0: cliff, 1: cliff }));
    check("with nobody across it closes at 25 s", Math.abs((nobody.endedAt ?? 0) - goAt - roundFor) <= frame && !nobody.across.length);

    // The Last Bridge Is Gone, Everyone Back On The Cliff
    const ended = nobody.endedAt!;
    nobody.tried[0] = { at: ended, slot: 0, holds: true };
    const effects = play(nobody, ended + frame, ended + showFor + frame * 2, () => ({}));
    const next = ended + breakBetween;
    const view = GlassBridge.view(nobody, next - 1000);
    check("the next bridge is whole again, everyone snapped home and frozen until Go", nobody.round === 2 && nobody.goAt === next && !Object.keys(view.tried).length && snapsOf(effects, 0) === 1 && snapsOf(effects, 1) === 1 && GlassBridge.control(view, 0, next - 1).frozen === true && GlassBridge.control(view, 0, next).frozen === false && view.endsAt === next);
    check("it is over after the third result", !GlassBridge.done(game, closes + 9000) && !GlassBridge.done({ ...game, round: rounds, endedAt: goAt }, goAt + showFor - 1) && GlassBridge.done({ ...game, round: rounds, endedAt: goAt }, goAt + showFor));
};

const presenceChecks = (check: Check) => {
    const game = gameOf(3);
    const bad = onPane(game, badOf(game, 0));
    game.away = new Set([1]);
    play(game, goAt, goAt + 300, () => ({ 0: cliff, 1: bad }));
    const spared = !game.falls[1] && !Object.keys(game.tried).length;
    play(game, goAt + 300, goAt + 300 + settled, () => ({ 0: cliff, 2: bad }));
    // Gone While Falling
    game.slots = [0, 1];
    const effects = play(game, goAt + 500, goAt + 500 + fallFor, () => ({ 0: cliff }));
    check("an Away player is never judged, and one who left falls out of the game", spared && game.fallen[2] === 1 && !snapsOf(effects, 2) && GlassBridge.standings(game).length === 2 && !game.falls[2]);
};

const rankChecks = (check: Check) => {
    const game = gameOf(4);
    Object.assign(game, { points: { 0: 7, 1: 1, 2: 7, 3: 0 }, fallen: { 0: 1, 1: 7, 2: 3, 3: 0 } });
    const award = GlassBridge.award(game);
    check("ranked by points, level points sharing a place", GlassBridge.standings(game).map((standing) => standing.score).join() === "7,1,7,0" && GlassBridge.resultOf(game, 0) === "7 Points" && GlassBridge.resultOf(game, 1) === "1 Point" && GlassBridge.scoreOf(GlassBridge.view(game, goAt), 0) === "7");
    check("the most falls make the Guinea Pig, 2 at least", award.title === "Guinea Pig" && !award.lowest && award.entries.map((entry) => `${entry.slot} ${entry.text}`).join() === "1 7 Falls,2 3 Falls");
};

// Every Seat Played By The Game's Bot Through Host Checks
const simulate = (count: number, seed: number, seen?: (game: GlassBridgeGame, view: GlassBridgeView, positions: Positions, now: number) => void) => {
    const game = gameOf(count, seed);
    const sent: { [slot: number]: GameMessage | undefined } = {};
    const bots = game.slots.map((slot) => botOf(slot, seed, (message) => (sent[slot] = message)));
    const runners = game.slots.map((slot) => ({ ...newRunner(game.starts[slot]), snap: 0 }));
    const crossed: number[] = [];
    let positions: Positions = {};
    let now = goAt;
    for (; now < goAt + 200000 && !GlassBridge.done(game, now); now += frame) {
        const view = GlassBridge.view(game, now);
        const before = positions;
        positions = {};
        for (const slot of game.slots) {
            const control = GlassBridge.control(view, slot, now);
            const runner = runners[slot];
            bots[slot].step((page) => GlassBridge.bot(view, page), control, before, now);
            const { x, y, dash, snap } = sent[slot] as unknown as Point & { dash: boolean; snap: number };
            if (dash) startDash(runner, now);
            const pushing = now - runner.pushAt < pushMilliseconds ? (Math.hypot(runner.pushX, runner.pushY) * pushMilliseconds) / 1000 : 0;
            if (snap === runner.snap) Object.assign(runner, accept(runner, { x, y }, frame, { ...control, dashing: now < runner.dashUntil, slack: pushing }));
            positions[slot] = { x: runner.x, y: runner.y, dashing: now < runner.dashUntil, from: before[slot] && { x: before[slot].x, y: before[slot].y } };
        }
        seen?.(game, view, positions, now);
        const effects: Effect[] = [];
        const running = game.endedAt === null;
        GlassBridge.tick(game, now, positions, {}, effects);
        if (running && game.endedAt !== null) crossed.push(game.across.length ? (game.across[0].at - game.goAt) / 1000 : Infinity);
        for (const effect of effects) {
            if (effect.slot === undefined || effect.kind === "sound") continue;
            const runner = runners[effect.slot];
            if (effect.kind === "snap") Object.assign(runner, { x: effect.x, y: effect.y, snap: runner.snap + 1 });
            else if (effect.kind === "push") shove(runner, effect.x, effect.y, now);
            bots[effect.slot].effect(effect.kind === "snap" ? { ...effect, number: runner.snap } : effect, now);
        }
    }
    return { game, crossed, now };
};

const botChecks = (check: Check) => {
    for (const count of [2, 6, 10]) {
        const games = [...Array(20).keys()].map((seed) => simulate(count, seed + 1));
        const firsts = games.flatMap(({ crossed }) => crossed);
        const average = firsts.reduce((sum, seconds) => sum + seconds, 0) / firsts.length;
        const winners = new Set(games.map(({ game }) => game.slots.reduce((best, slot) => (game.points[slot] > game.points[best] ? slot : best))));
        const idle = games.filter(({ game }) => game.slots.filter((slot) => game.points[slot] === 0).length > 2).length;
        check(`${count} bots cross every bridge in 20 seeds, nobody winning them all`, firsts.length === 60 && Math.max(...firsts) < roundFor / 1000 && average > 9 && average < 20 && winners.size > 1 && !idle, `first across after ${Math.min(...firsts).toFixed(1)} to ${Math.max(...firsts).toFixed(1)} s, ${average.toFixed(1)} on average, ${winners.size} winners`);
    }
    const game = gameOf(4);
    const pageAt = (at: Point): BotPage => ({ slot: 1, now: goAt + 1000, at, positions: { 1: at }, luck: () => 0.9 });
    const good = goodOf(game, 0);
    for (const pane of [0, 1, 2]) if (pane !== good) game.tried[pane] = { at: goAt, slot: 0, holds: false };
    const ready = { x: deck.left - 23, y: onPane(game, good).y };
    const last = GlassBridge.bot(GlassBridge.view(game, goAt + 1000), pageAt(ready));
    game.tried[good] = { at: goAt, slot: 0, holds: true };
    const lit = GlassBridge.bot(GlassBridge.view(game, goAt + 1000), pageAt({ x: ready.x, y: onPane(game, (good + 1) % 3).y }));
    check("a bot takes the last pane left and lines up with a lit one before it steps out", last !== null && last.x > deck.left + 134 && lit !== null && lit.x < deck.left && Math.abs(lit.y! - ready.y) < 60);
};

const drawnGame = (count: number, check: Check, fakeContext: () => FakeContext) => {
    const players = names.slice(0, count).map((name, slot) => ({ slot, name }));
    const faults: string[] = [];
    let largest = 0;
    let frames = 0;
    const { game, crossed, now } = simulate(count, 3, (_, view, positions, at) => {
        if (frames++ % 10 || faults.length) return;
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!isDeepStrictEqual(view, JSON.parse(JSON.stringify(view)))) faults.push(`view at ${at.toFixed(0)}`);
        try {
            // Two Players And A Watcher
            for (const you of [0, count - 1, undefined]) GlassBridge.draw(fakeContext(), view, { now: at, positions, you, players });
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
        }
    });
    check(`bots play a whole game with ${count} players, drawn in every phase`, !faults.length && GlassBridge.done(game, now) && crossed.length === rounds && largest < 8000, faults.length ? faults.slice(0, 2).join("; ") : `${((now - goAt) / 1000).toFixed(0)} s, largest view ${largest} bytes`);
};

const viewChecks = (check: Check) => {
    const game = gameOf(10);
    for (let pane = 0; pane < steps * game.rows; pane++) game.tried[pane] = { at: goAt + 1000000, slot: 9, holds: false };
    for (const slot of game.slots) {
        game.falls[slot] = { x: 1234, y: 567, at: goAt + 1000000 };
        game.across.push({ slot, at: goAt + 1000000 });
    }
    const bytes = JSON.stringify(GlassBridge.view(game, goAt)).length;
    check("the view stays small with every pane broken, and the glass is judged on level ground", bytes < 4000 && GlassBridge.level && speed === 430, `${bytes} bytes`);
};

export async function run({ check, fakeContext }: Harness) {
    deckChecks(check);
    wayChecks(check);
    weighChecks(check);
    fallChecks(check);
    bumpChecks(check);
    acrossChecks(check);
    presenceChecks(check);
    rankChecks(check);
    viewChecks(check);
    botChecks(check);
    drawnGame(2, check, fakeContext);
    drawnGame(10, check, fakeContext);
}

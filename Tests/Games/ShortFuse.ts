import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { BotMove, Effect, GameMessage, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import ShortFuse, { type ShortFuseGame, type ShortFuseView, beside, bombRadius, planOf, blastOf, cellAt, cellSize, cellsOf, chainFor, columnsFor, droppingFor, fieldAt, flameFor, fuseFor, isPillar, judgeMost, length, middleOf, pillarRadius, reachAt, rows, safeFor, speed, startLives, stunFor, boostMost, speedStep } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/ShortFuse.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { accept, dashMilliseconds, newRunner, runnerRadius, startDash, sweep, touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, goAt, names } from "../Shared.ts";

const gameOf = (count: number, seed = count): ShortFuseGame => ShortFuse.start([...Array(count).keys()], seeded(seed), goAt);

const openGame = (count: number): ShortFuseGame => {
    const game = gameOf(count);
    return { ...game, crates: ".".repeat(game.crates.length) };
};
const at = (game: ShortFuseGame, column: number, row: number): Point => middleOf(row * (game.crates.length / rows) + column, game.crates.length / rows);

const play = (game: ShortFuseGame, from: number, to: number, positionsAt: (now: number) => Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    for (let now = from; now < to - 0.001; now += frame) ShortFuse.tick(game, now, positionsAt(now), lags, effects);
    return effects;
};
const sounds = (effects: readonly Effect[], name: string) => effects.filter((effect) => effect.kind === "sound" && effect.name === name).length;

const viewOf = (game: ShortFuseGame): ShortFuseView => JSON.parse(JSON.stringify(ShortFuse.view(game)));

const lay = (game: ShortFuseGame, slot: number, column: number, row: number, boomAt: number) => {
    const id = game.nextId++;
    game.bombs[id] = { id, slot, cell: row * (game.crates.length / rows) + column, at: boomAt, on: [], longer: 0 };
    return id;
};

const gridChecks = (check: Check) => {
    const faults: string[] = [];
    const shares: number[] = [];
    for (let count = 2; count <= 10; count++) {
        const columns = columnsFor(count);
        for (let seed = 1; seed <= 20; seed++) {
            const { crates, starts } = gameOf(count, seed);
            const homes = Object.values(starts).map((start) => cellAt(start, columns));
            if ([...crates].some((kind, cell) => kind === "#" && isPillar(cell, columns))) faults.push(`crate on a pillar, ${count} players, seed ${seed}`);
            shares.push([...crates].filter((kind) => kind === "#").length / (crates.length - Math.floor(columns / 2) * Math.floor(rows / 2)));
            for (const home of homes) {
                const burnt = new Set(cellsOf(blastOf(crates, { id: 0, slot: 0, cell: home, at: 0, on: [], longer: 0 }, 2), columns));
                const seen = new Set([home]);
                let edge = [home];
                let steps = 0;
                for (; edge.length && edge.every((cell) => burnt.has(cell)); steps++) {
                    edge = edge.flatMap((cell) => [0, 1, 2, 3].map((way) => beside(cell, way, columns)).filter((next) => next >= 0 && crates[next] !== "#" && !seen.has(next) && seen.add(next)));
                }
                if (!edge.length || steps > 3) faults.push(`no way out, ${count} players, seed ${seed}`);
                if (homes.some((other) => other !== home && Math.hypot((other % columns) - (home % columns), Math.floor(other / columns) - Math.floor(home / columns)) < 5.6)) faults.push(`starts too close, ${count} players`);
            }
        }
    }
    check("every start is clear and a first bomb can be escaped within 3 cells, starts far apart", !faults.length, faults.slice(0, 3).join("; "));
    const average = shares.reduce((sum, share) => sum + share, 0) / shares.length;
    check("crates from the seed fill what the starts leave", average > 0.3 && average < 0.6 && gameOf(6, 3).crates === gameOf(6, 3).crates && gameOf(6, 3).crates !== gameOf(6, 4).crates, `${(average * 100).toFixed(0)}% of the open cells`);

    const outside = [2, 6, 10].filter((count) => {
        const columns = columnsFor(count);
        const [first, last] = [middleOf(0, columns), middleOf(rows * columns - 1, columns)];
        return first.y - cellSize / 2 < hudHeight || last.y + cellSize / 2 > 1000 || first.x - cellSize / 2 < 48;
    });
    check("13, 17 or 21 columns by the count, clear of both bars and the sides", [2, 3, 4, 6, 7, 10].map(columnsFor).join() === "13,13,17,17,21,21" && !outside.length);

    const pillar = [...planOf(13).pillars][0];
    const middle = middleOf(pillar, 13);
    const nooks = [...Array(720).keys()].filter((step) => {
        const angle = (step * Math.PI) / 360;
        const spot = { x: middle.x + Math.cos(angle) * (pillarRadius + runnerRadius), y: middle.y + Math.sin(angle) * (pillarRadius + runnerRadius) };
        return cellAt(spot, 13) === pillar || cellAt({ x: Math.round(spot.x), y: Math.round(spot.y) }, 13) === pillar;
    });
    check("no nook at a pillar is safe from every blast", isPillar(pillar, 13) && !nooks.length, `${nooks.length} nooks`);
};

const blastChecks = (check: Check) => {
    const open = ".".repeat(rows * 13);
    const armsAt = (crates: string, column: number, row: number, reach: number) => blastOf(crates, { id: 0, slot: 0, cell: row * 13 + column, at: 0, on: [], longer: 0 }, reach).arms.join();
    check("a blast runs to its reach, the edge or a pillar", armsAt(open, 0, 0, 2) === "0,2,2,0" && armsAt(open, 3, 0, 2) === "0,2,0,2" && armsAt(open, 4, 4, 3) === "3,3,3,3");
    const crates = `${open.slice(0, 2)}##${open.slice(4)}`;
    const blast = blastOf(crates, { id: 0, slot: 0, cell: 0, at: 0, on: [], longer: 0 }, 5);
    check("it takes the first crate it meets and stops there", blast.broken.join() === "2" && blast.arms.join() === "0,2,5,0");
    check("it reaches 2 cells, one more every 10 s", [0, 9999, 10000, 35000, 59999].map((age) => reachAt(goAt, goAt + age)).join() === "2,2,3,5,7");
};

const dropChecks = (check: Check) => {
    const game = openGame(6);
    const spot = { x: at(game, 4, 2).x + 30, y: at(game, 4, 2).y - 25 };
    play(game, goAt, goAt + dashMilliseconds, () => ({ 0: { ...spot, dashing: true }, 1: at(game, 8, 8) }));
    const [bomb, ...more] = Object.values(game.bombs);
    check("a right click lays one bomb on the cell's middle, off 2 s later", !more.length && bomb.slot === 0 && isDeepStrictEqual(middleOf(bomb.cell, 17), at(game, 4, 2)) && bomb.at === goAt + fuseFor);
    play(game, goAt + 400, goAt + 500, () => ({ 0: spot, 1: { ...at(game, 4, 2), dashing: true } }));
    const taken = Object.keys(game.bombs).length;
    play(game, goAt + 500, goAt + 600, () => ({ 0: spot, 1: at(game, 4, 2) }));
    play(game, goAt + 600, goAt + 700, () => ({ 0: spot, 1: { ...at(game, 5, 2), dashing: true } }));
    check("none where one lies, the next click lays one beside it", taken === 1 && Object.keys(game.bombs).length === 2);

    const late = openGame(6);
    play(late, goAt, goAt + frame, () => ({ 0: { ...at(late, 0, 0), dashing: true }, 1: { ...at(late, 4, 4), dashing: true }, 2: { ...at(late, 8, 8), dashing: true } }), { 0: 50, 1: 110, 2: 400 });
    check("its fuse burns from when they dropped it, 100 ms at most", Object.values(late.bombs).map((each) => each.at - goAt - fuseFor).join() === "0,-60,-100", JSON.stringify(late.bombs));
    const controls = [2, 5, 9].map((count) => ShortFuse.control(viewOf(gameOf(count)), 0, goAt));
    check("a right click only signals, sooner again the fewer play", controls.every((control) => control.dash.factor === 1 && control.speed === speed && control.dash.cooldown > dashMilliseconds) && controls.map((control) => control.dash.cooldown).join() === "700,1300,1800" && droppingFor(13).cooldown === 700);
};

const solidChecks = (check: Check) => {
    const game = openGame(2);
    const spot = at(game, 0, 0);
    const beyond = at(game, 1, 0);
    play(game, goAt, goAt + 100, () => ({ 0: { ...spot, dashing: true }, 1: at(game, 12, 10) }));
    const blocked = (slot: number) => {
        const walls = ShortFuse.control(viewOf(game), slot, goAt + 200).walls;
        return touchesAny(spot, runnerRadius, walls);
    };
    const [onIt, rival] = [blocked(0), blocked(1)];
    play(game, goAt + 100, goAt + 200, () => ({ 0: beyond, 1: at(game, 12, 10) }));
    const soon = blocked(0);
    play(game, goAt + 200, goAt + 600, () => ({ 0: beyond, 1: at(game, 12, 10) }));
    check("a bomb lets its dropper off, then blocks everyone, 300 ms for the lag", !onIt && rival && !soon && blocked(0), [onIt, rival, soon, blocked(0)].join());
    const passing = sweep(beyond, { x: spot.x - 10, y: spot.y }, runnerRadius, ShortFuse.control(viewOf(game), 0, goAt + 600).walls);
    check("nobody squeezes past a bomb in a lane", passing.x > spot.x + bombRadius, passing.x.toFixed(0));

    const cut = [13, 17, 21].filter((columns) => {
        const seen = new Set([0]);
        for (let edge = [0]; edge.length; ) edge = edge.flatMap((cell) => [0, 1, 2, 3].map((way) => beside(cell, way, columns)).filter((next) => next >= 0 && !seen.has(next) && seen.add(next)));
        const { pillars, racks, opened } = planOf(columns);
        return seen.size !== columns * rows - pillars.size - racks.size || !opened.length;
    });
    check("each hall is uneven and no corner of it is cut off", !cut.length, cut.join());
};

const chainChecks = (check: Check) => {
    const game = openGame(6);
    const boomAt = goAt + 1000;
    const [first, second, third] = [lay(game, 0, 0, 0, boomAt), lay(game, 1, 2, 0, boomAt + 900), lay(game, 2, 2, 4, boomAt + 900)];
    const corner = { 0: at(game, 10, 10), 1: at(game, 12, 10) };
    const early = viewOf(game);
    const effects = play(game, boomAt - 150, boomAt + frame, () => corner);
    const caught = game.bombs[second]?.at === boomAt + chainFor && game.bombs[third]?.at === boomAt + 900 && first in game.blasts;
    effects.push(...play(game, boomAt + frame, boomAt + 400, () => corner));
    check("a bomb a blast reaches goes off 150 ms later, one out of reach waits", caught && game.blasts[second]?.at === boomAt + chainFor && third in game.bombs);
    const booms = effects.flatMap((effect) => (effect.kind === "sound" && effect.name === "boom" ? [effect.at] : []));
    check("every blast is heard once, told ahead", booms.join() === `${boomAt},${boomAt + chainFor}`, booms.join());
    const told = fieldAt(early, boomAt + 390);
    check("a page works the whole chain out from the view before it", isDeepStrictEqual(told.blasts, game.blasts) && isDeepStrictEqual(told.bombs, game.bombs));

    const walled = openGame(6);
    walled.crates = `...#${".".repeat(walled.crates.length - 4)}`;
    lay(walled, 0, 1, 0, boomAt);
    const wallsAt = (now: number) => ShortFuse.control(viewOf(walled), 1, now).walls.length;
    check("a broken crate and its bomb clear the way on every page at the blast itself", wallsAt(boomAt) === wallsAt(boomAt - 1) - 2);
    lay(walled, 0, 16, 10, walled.endsAt);
    const ended = play(walled, walled.endsAt - 400, walled.endsAt + frame, () => corner);
    check("a fuse still burning at the end goes cold, unheard", Object.keys(fieldAt(walled, Infinity).bombs).length === 1 && !sounds(ended, "boom"));
};

const burnChecks = (check: Check) => {
    const game = openGame(6);
    const boomAt = goAt + 1000;
    lay(game, 0, 4, 2, boomAt);
    const edge = at(game, 6, 2).x + cellSize / 2;
    const others = { 0: at(game, 12, 10), 1: { x: edge - 1, y: at(game, 6, 2).y }, 2: { x: edge + 1, y: at(game, 6, 2).y }, 3: at(game, 5, 3) };
    const effects = play(game, boomAt - 100, boomAt + 100, () => others);
    const stunned = effects.filter((effect) => effect.kind === "stun");
    check("whoever's middle is in a burning cell loses a life and is stunned 0.4 s", [0, 1, 2].map((slot) => game.lives[slot]).join() === "3,2,3" && stunned.length === 1 && stunned[0].slot === 1 && Math.abs(stunned[0].until - boomAt - stunFor) < frame * 2 && ShortFuse.marks(game, boomAt + 200)[1]?.stunned === true && game.hits[1]?.by === 0 && game.blasted[0] === 1, JSON.stringify(game.lives));
    const hitAt = game.hits[1]!.at;
    lay(game, 0, 4, 2, hitAt + safeFor - 500);
    play(game, boomAt + 100, hitAt + safeFor - 100, () => others);
    const safe = game.lives[1];
    lay(game, 0, 4, 2, hitAt + safeFor + 300);
    play(game, hitAt + safeFor - 100, hitAt + safeFor + 400, () => others);
    check("then safe for 2 s, not a moment longer", safe === startLives - 1 && game.lives[1] === startLives - 2);

    const walking = openGame(4);
    lay(walking, 0, 4, 2, boomAt);
    const away = at(walking, 12, 10);
    play(walking, boomAt - 100, boomAt + 600, (now) => ({ 0: now >= boomAt + flameFor - 20 ? at(walking, 5, 2) : away, 1: now >= boomAt + flameFor + 2 ? at(walking, 3, 2) : away }));
    check("flames burn 0.35 s, and your own burn you too", walking.lives[0] === 2 && walking.backfires[0] === 1 && !walking.blasted[0] && walking.lives[1] === 3);

    const lagging = openGame(4);
    lay(lagging, 0, 4, 2, boomAt);
    play(lagging, boomAt - 200, boomAt + 600, (now) => ({ 0: away, 1: now < boomAt + 60 ? at(lagging, 4, 2) : away, 2: now < boomAt + 60 ? at(lagging, 4, 2) : away, 3: now < boomAt + judgeMost + 60 ? at(lagging, 4, 2) : away }), { 0: 50, 1: 130, 2: 50, 3: 900 });
    check("everyone is judged where they saw it, 100 ms at most", [1, 2, 3].map((slot) => lagging.lives[slot]).join() === "3,2,2", JSON.stringify(lagging.lives));
};

const outChecks = (check: Check) => {
    const game = openGame(4);
    const boomAt = goAt + 1000;
    Object.assign(game.lives, { 1: 1, 2: 1 });
    lay(game, 0, 4, 2, boomAt);
    const spots = { 0: at(game, 12, 10), 1: at(game, 4, 2), 2: at(game, 5, 2), 3: at(game, 10, 10) };
    const effects = play(game, boomAt - 100, boomAt + 300, () => spots, { 1: 80 });
    const view = viewOf(game);
    check("the last life lost puts a runner out, one blast giving one place", game.out[1] === boomAt && game.out[2] === boomAt && sounds(effects, "out") === 2 && ShortFuse.outs(view).join() === "1,2" && ShortFuse.scoreOf(view, 1) === "Out" && ShortFuse.scoreOf(view, 0) === "3 Lives");
    play(game, boomAt + 3000, boomAt + 3100, () => ({ ...spots, 1: { ...spots[1], dashing: true } }));
    check("a ghost drops nothing, and two left play on to 60 s", !Object.keys(game.bombs).length && game.endsAt === goAt + length);
    lay(game, 0, 10, 10, boomAt + 3200);
    game.lives[3] = 1;
    play(game, boomAt + 3100, boomAt + 3400, () => spots);
    check("it ends 1 s after one is left", Math.abs(game.endsAt - boomAt - 4200) < frame * 2 && !ShortFuse.done(game, game.endsAt + judgeMost - 1) && ShortFuse.done(game, game.endsAt + judgeMost), `${game.endsAt - boomAt}`);

    const leaving = openGame(3);
    lay(leaving, 2, 4, 2, boomAt);
    leaving.away = new Set([1]);
    leaving.slots = [0, 1];
    play(leaving, boomAt - 100, boomAt + 300, () => ({ 0: at(leaving, 4, 3), 1: at(leaving, 4, 2) }));
    check("an Away runner is never judged nor waited for, and a leaver's bomb still goes off", leaving.lives[1] === 3 && leaving.lives[0] === 2 && leaving.endsAt < boomAt + 1000 && ShortFuse.standings(leaving).length === 2);
};

const boostChecks = (check: Check) => {
    const shares: number[] = [];
    for (let seed = 1; seed <= 20; seed++) {
        const game = gameOf(6, seed);
        for (let column = 0; column < 17; column += 2) lay(game, 0, column, 4, goAt + 100);
        play(game, goAt + 90, goAt + 120, () => ({}));
        shares.push(Object.keys(game.finds).length);
    }
    check("broken crates hide power-ups, not all of them", shares.every((share) => share > 0) && new Set(shares).size > 3, shares.join());

    const game = openGame(4);
    const cell = cellAt(at(game, 4, 2), 17);
    const here = () => ({ 0: at(game, 4, 2), 1: at(game, 12, 10) });
    game.finds[cell] = { kind: "speed", at: goAt + 100 };
    play(game, goAt, goAt + 90, here);
    const early = game.held[0].speed;
    const effects = play(game, goAt + 90, goAt + 200, here);
    const view = viewOf(game);
    check("walking over one takes it, once its flames are out", !early && game.held[0].speed === 1 && !game.held[1].speed && !(cell in game.finds) && sounds(effects, "lucky") === 1 && ShortFuse.control(view, 0, goAt + 200).speed === speed + speedStep && ShortFuse.control(view, 1, goAt + 200).speed === speed);
    game.held[0].reach = boostMost.reach;
    game.finds[cell] = { kind: "reach", at: goAt };
    play(game, goAt + 200, goAt + 300, () => ({ 0: { ...at(game, 4, 2), dashing: true }, 1: at(game, 12, 10) }));
    const [bomb] = Object.values(game.bombs);
    const blast = fieldAt(game, bomb.at).blasts[bomb.id];
    check("a longer blast goes with the bomb, 3 cells more at most", game.held[0].reach === boostMost.reach && bomb.longer === boostMost.reach && Math.max(...blast.arms) === Math.min(12, reachAt(goAt, bomb.at) + boostMost.reach), blast.arms.join());

    const guarded = openGame(4);
    const boomAt = goAt + 1000;
    guarded.held[1].shield = 1;
    lay(guarded, 0, 4, 2, boomAt);
    const stood = () => ({ 0: at(guarded, 12, 10), 1: at(guarded, 4, 2) });
    const hit = play(guarded, boomAt - 50, boomAt + 500, stood);
    const spared = guarded.lives[1] === startLives && guarded.held[1].shield === 0 && !hit.some((effect) => effect.kind === "stun") && guarded.hits[1]?.blocked === true && !guarded.blasted[0];
    lay(guarded, 0, 4, 2, guarded.hits[1]!.at + safeFor + 200);
    play(guarded, boomAt + 500, guarded.hits[1]!.at + safeFor + 300, stood);
    check("a shield takes one blast, then is gone", spared && guarded.lives[1] === startLives - 1);
};

const rankChecks = (check: Check) => {
    const game = gameOf(5);
    Object.assign(game, { lives: { 0: 2, 1: 0, 2: 2, 3: 0, 4: 1 }, blasted: { 0: 1, 1: 9, 2: 3, 3: 0, 4: 8 }, out: { 1: goAt + 45200, 3: goAt + 12000 }, backfires: { 0: 0, 1: 2, 2: 1, 3: 0, 4: 0 } });
    const order = ShortFuse.standings(game).toSorted((one, other) => other.score - one.score).map((standing) => standing.slot);
    check("ranked by lives, then rivals blasted, then who lasted longest", order.join() === "2,0,4,1,3", order.join());
    check("each result reads on its own", [0, 4, 1].map((slot) => ShortFuse.resultOf(game, slot)).join() === "2 Lives Left,1 Life Left,Out After 45.2s");
    const award = ShortFuse.award(game);
    check("the most times caught by your own bomb make Backfire", award.title === "Backfire" && !award.lowest && award.entries.map((entry) => `${entry.slot} ${entry.text}`).join() === "1 2 Own Blasts,2 1 Own Blast");
};

const simulate = (count: number, seed: number, seen?: (game: ShortFuseGame, view: ShortFuseView, positions: Positions, now: number) => void) => {
    const game = gameOf(count, seed);
    const sent: { [slot: number]: GameMessage | undefined } = {};
    const bots = game.slots.map((slot) => botOf(slot, seed, (message) => (sent[slot] = message)));
    const runners = game.slots.map((slot) => newRunner(game.starts[slot]));
    let positions: Positions = {};
    let now = goAt;
    for (; !ShortFuse.done(game, now); now += frame) {
        const view = ShortFuse.view(game);
        const before = positions;
        positions = {};
        for (const slot of game.slots) {
            const control = ShortFuse.control(view, slot, now);
            const runner = runners[slot];
            bots[slot].step((page) => ShortFuse.bot(view, page), control, before, now);
            const { x, y, dash } = sent[slot] as unknown as Point & { dash: boolean };
            if (dash) startDash(runner, now, control.dash.cooldown);
            Object.assign(runner, accept(runner, { x, y }, frame, { ...control, dashing: now < runner.dashUntil, slack: 0 }));
            positions[slot] = { x: runner.x, y: runner.y, dashing: now < runner.dashUntil };
        }
        seen?.(game, view, positions, now);
        const effects: Effect[] = [];
        ShortFuse.tick(game, now, positions, {}, effects);
        for (const effect of effects) if (effect.kind === "stun") bots[effect.slot].effect(effect, now);
    }
    return { game, seconds: (now - goAt) / 1000 };
};

const botChecks = (check: Check) => {
    for (const [count, seeds, least] of [[2, 12, 0.1], [6, 5, 2], [10, 3, 5]]) {
        const games = [...Array(seeds).keys()].map((seed) => simulate(count, seed + 1));
        const each = (of: (game: ShortFuseGame) => number) => games.reduce((sum, { game }) => sum + of(game), 0) / seeds;
        const outs = each((game) => Object.keys(game.out).length);
        const own = each((game) => game.slots.reduce((sum, slot) => sum + game.backfires[slot], 0));
        const lost = each((game) => game.slots.reduce((sum, slot) => sum + startLives - game.lives[slot], 0));
        const winners = new Set(games.map(({ game }) => ShortFuse.standings(game).reduce((best, standing) => (standing.score > best.score ? standing : best)).slot));
        const times = games.map(({ seconds }) => seconds);
        check(`${count} bots blast each other and at times themselves, beatable`, outs >= least && outs < count - 1 && own > 0.1 && own < lost / 2 && winners.size > 1 && Math.max(...times) < 61 && Math.min(...times) > 8, `${outs.toFixed(1)} out, ${lost.toFixed(1)} lives lost, ${own.toFixed(1)} to their own bomb, ${Math.min(...times).toFixed(0)} to ${Math.max(...times).toFixed(0)} s, ${winners.size} winners`);
    }
    const game = openGame(4);
    const id = lay(game, 0, 4, 2, goAt + 2500);
    const page = (column: number, row: number) => ({ slot: 1, now: goAt + 1000, at: at(game, column, row), positions: {}, luck: () => 0.3 });
    const fleeing: BotMove | null = ShortFuse.bot(viewOf(game), page(6, 2));
    const burnt = cellsOf(fieldAt(game, goAt + 2500).blasts[id], 17);
    game.crates = `...#${".".repeat(game.crates.length - 4)}`;
    const laying: BotMove | null = ShortFuse.bot(viewOf(game), page(2, 0));
    check("a bot leaves a cell about to burn and bombs a crate beside it", burnt.includes(cellAt(at(game, 6, 2), 17)) && fleeing !== null && !fleeing.dash && !burnt.includes(cellAt(fleeing as Point, 17)) && laying?.dash === true);
};

const drawnGame = (count: number, check: Check, fakeContext: () => FakeContext) => {
    const players = names.slice(0, count).map((name, slot) => ({ slot, name }));
    const faults: string[] = [];
    let [largest, frames] = [0, 0];
    const told: ShortFuseView[] = [];
    const { game } = simulate(count, 3, (_, view, positions, now) => {
        told.push(JSON.parse(JSON.stringify(view)));
        const past = told[told.length - 10];
        if (past && now < view.endsAt && fieldAt(past, now).crates !== fieldAt(view, now).crates) faults.push(`crates at ${now.toFixed(0)}`);
        if (frames++ % 10 || faults.length) return;
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!isDeepStrictEqual(view, told.at(-1))) faults.push(`view at ${now.toFixed(0)}`);
        try {
            for (const you of [0, count - 1, undefined]) ShortFuse.draw(fakeContext(), view, { now, positions, you, players });
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
        }
    });
    check(`bots play a whole game with ${count} players, drawn on every page, no page ahead or behind`, !faults.length && game.nextId > 40 && largest < 6000, faults.length ? faults.slice(0, 2).join("; ") : `${game.nextId} bombs, largest view ${largest} bytes`);
};

const pageChecks = (check: Check, fakeContext: () => FakeContext) => {
    const game = openGame(2);
    const view = viewOf(game);
    const callsWith = (shown: ShortFuseView, dashing: boolean, now: number) => {
        const context = fakeContext();
        ShortFuse.draw(context, shown, { now, positions: { 0: { ...at(game, 6, 5), dashing } }, you: 0, players: [{ slot: 0, name: "Sam" }] });
        return context.calls.count;
    };
    const none = callsWith(view, false, goAt + 500) + 20;
    const own = [callsWith(view, true, goAt + 500), callsWith(view, false, goAt + 700)];
    lay(game, 0, 7, 5, goAt + 500 + fuseFor);
    const told = viewOf(game);
    const extra = callsWith(told, false, goAt + 800) - callsWith(told, false, goAt + 1000);
    check("your own bomb lies there at once, until the host's word and never twice", own.every((calls) => calls > none) && Math.abs(extra) < 20 && callsWith(view, false, goAt + 1000) < none);
};

export async function run({ check, fakeContext }: Harness) {
    gridChecks(check);
    blastChecks(check);
    dropChecks(check);
    solidChecks(check);
    chainChecks(check);
    burnChecks(check);
    outChecks(check);
    boostChecks(check);
    rankChecks(check);
    pageChecks(check, fakeContext);
    botChecks(check);
    drawnGame(2, check, fakeContext);
    drawnGame(10, check, fakeContext);
}

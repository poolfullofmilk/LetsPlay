// Food Fight, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Harness, Check, FakeContext } from "../games.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { BotMove, BotPage, Effect, GameMessage, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import FoodFight, { burstReach, cakeEvery, cakeFirst, cakeLead, cakeReach, farThrow, flight, type FoodFightGame, type FoodFightView, gapBetween, hitReach, judgeWindow, kitchen, length, pieAt, pieRadius, room, runSpeed, safeFor, splatsKept, stunFor, throwEvery, throwFrom, walls } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/FoodFight.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { runnerRadius, touches, touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardHeight, boardWidth, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 4000;
const far = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.y - other.y);
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const twenty = [...Array(20).keys()];

// Start Spots On A Ring, As Cursor Party Gives Them
const spotsOf = (slots: number[]) =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(960 + Math.cos(angle) * 760), y: Math.round(576 + Math.sin(angle) * 400) }];
        }),
    );

const gameOf = (count: number, seed = 1): FoodFightGame => {
    const slots = [...Array(count).keys()];
    return FoodFight.start(slots, seeded(seed), goAt, spotsOf(slots));
};

// Bare Floor, No Cake
const quietGame = (count = 3): FoodFightGame => Object.assign(gameOf(count), { tables: [], cakeAt: Infinity });

// Steps The Module 60 Times A Second, Keeping Effects
const simulate = (game: FoodFightGame, from: number, to: number, positionsAt: (now: number) => Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    for (let now = from; now < to - 1; now += frame) FoodFight.tick(game, now, positionsAt(now), lags, effects);
    return effects;
};

const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot ?? "all"}`] : [])).join();

// Seat 0 Runs East And Throws At 5000
const thrower = { x: 400, y: 600 };
const throwing = (now: number, spot = thrower) => ({ x: spot.x - Math.max(0, 5000 - now) * 0.56, y: spot.y, dashing: (now >= 5000 && now < 5300) || undefined });
const passes = (distance: number) => 5000 + ((distance - runnerRadius) / flight.speed) * 1000;

const roomChecks = (check: Check) => {
    const games = [2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((count) => twenty.map((seed) => gameOf(count, seed)));
    const spaced = games.every(({ tables }) => tables.every((table, index) => tables.every((other, place) => place <= index || gapBetween(table, other) >= room.tables)));
    const clear = games.every(({ tables, starts }) => tables.every((table) => walls.every((wall) => gapBetween(table, wall) >= room.edges) && Object.values(starts).every((start) => !touches(start, room.edges, table))));
    const twins = games.every(({ tables }) => tables.every((table) => tables.some((other) => other !== table && other.x === boardWidth - table.x - table.width && other.y === kitchen.height + boardHeight - hudHeight - table.y - table.height)));
    const sizes = new Set(games.map(({ tables }) => tables.length));
    check("6 or 8 tables 120 px apart, 90 from walls and start spots, each with its twin across the middle", spaced && clear && twins && [...sizes].sort().join() === "6,8", `${[...sizes].join(" and ")} tables`);
    const starts = games.every((game) => Object.values(game.starts).every((start) => !touchesAny(start, runnerRadius, walls)));
    const view = FoodFight.view(games[0]);
    const control = FoodFight.control(view, 0);
    check("runners go 560 px/s round solid tables, right click every 0.9 s is only a signal", starts && control.mode === "run" && control.speed === runSpeed && runSpeed === 560 && control.dash?.factor === 1 && control.dash.cooldown === 900 && view.tables.every((table) => control.walls?.includes(table)) && isDeepStrictEqual(control.at, view.starts[0]));
};

const throwChecks = (check: Check) => {
    // Held For 300 Ms, One Click Is One Pie
    const game = quietGame();
    simulate(game, 4500, 5000, (now) => ({ 0: throwing(now) }));
    const before = game.pies.length;
    simulate(game, 5000, 5300, (now) => ({ 0: throwing(now) }));
    const [pie] = Object.values(FoodFight.view(game).pies);
    const flown = far(pie, { x: pie.toX, y: pie.toY });
    check("one right click throws one pie the way its runner runs, 680 px at 1050 px/s from their edge", !before && game.pies.length === 1 && pie.slot === 0 && pie.x === thrower.x + runnerRadius && pie.y === pie.toY && flown === flight.most && Math.abs(pie.until - pie.at - (flown / flight.speed) * 1000) <= 1 && pie.at === 5000, JSON.stringify(pie));

    const first = quietGame();
    FoodFight.tick(first, 5000, { 0: { ...first.starts[0], dashing: true } }, {}, []);
    const [start] = first.pies;
    const aside = Math.abs((start.toX - start.x) * (540 - start.y) - (start.toY - start.y) * (960 - start.x)) / flight.most;
    check("before the first step it flies toward the middle", start.toX > start.x && aside < 20, `${aside.toFixed(0)} px aside`);

    // A Table In The Way
    const table = { x: 700, y: 520, width: 80, height: 250 };
    const blocked = throwFrom(0, thrower, { wayX: 1, wayY: 0 }, [table], 5000);
    const skimmed = throwFrom(0, { x: 400, y: table.y - runnerRadius - 1 }, { wayX: 1, wayY: 0 }, [table], 5000);
    const hidden = quietGame();
    hidden.tables = [table];
    const effects = simulate(hidden, 4500, 6000, (now) => ({ 0: throwing(now), 1: { x: 830, y: 600 } }));
    check("a table stops a pie and hides whoever stands behind it, one thrown along its side skims past", blocked.toX < table.x && blocked.toX > table.x - 20 && skimmed.toX - skimmed.x === flight.most && !hidden.points[0] && sounds(effects) === "" && Object.values(hidden.splats).length === 1);
};

const hitChecks = (check: Check) => {
    // A Rival Standing This Far Along And Aside
    const thrown = (distance: number, aside: number, lags: Lags = {}) => {
        const game = quietGame();
        const effects = simulate(game, 4500, 6200, (now) => ({ 0: throwing(now), 1: { x: thrower.x + distance, y: thrower.y + aside } }), lags);
        return { points: game.points[0], taken: game.taken[1], effects, game };
    };
    const [inside, outside] = [thrown(300, hitReach - 1), thrown(300, hitReach + 1)];
    const stunned = inside.effects.some((effect) => effect.kind === "stun" && effect.slot === 1 && Math.abs(effect.until - inside.game.struck[1]! - stunFor) < 1);
    check("a pie hits a rival whose middle comes within 34 px, for 1 point and a stun of 0.7 s", inside.points === 1 && inside.taken === 1 && stunned && sounds(inside.effects) === "splash 1,hit 0" && !outside.points && !outside.effects.length && hitReach === 34 && stunFor === 700, sounds(inside.effects));
    const [near, long] = [thrown(farThrow + runnerRadius + hitReach - 20, 0), thrown(farThrow + runnerRadius + hitReach + 2, 0)];
    check("2 points once the pie flew 450 px", near.points === 1 && long.points === 2 && farThrow === 450, `${near.points} and ${long.points}`);

    // Two In Line, The First Shields The Second
    const line = quietGame();
    simulate(line, 4500, 6200, (now) => ({ 0: throwing(now), 1: { x: 700, y: 600 }, 2: { x: 800, y: 600 } }));
    check("only the first rival in line is hit, never the thrower", line.taken[0] === 0 && line.taken[1] === 1 && line.taken[2] === 0 && !line.pies.length);

    // Pie After Pie At One Who Never Moves
    const game = quietGame();
    const hits: number[] = [];
    simulate(game, 4500, 12000, (now) => {
        if (game.taken[1] > hits.length) hits.push(now);
        return { 0: { x: 500 + (Math.floor(now / frame) % 2) * 10, y: 600, dashing: (now % throwEvery < 300 && Math.floor(now / frame) % 2 === 1) || undefined }, 1: { x: 700, y: 600 } };
    });
    const gaps = hits.slice(1).map((time, index) => time - hits[index]);
    check("a victim is safe until 2 s after the hit, pies in between splat for nothing", hits.length > 2 && gaps.every((gap) => gap >= safeFor && gap < safeFor + throwEvery) && Object.keys(game.splats).length > hits.length && game.points[0] === hits.length, gaps.map((gap) => gap.toFixed(0)).join(", "));
};

const lagChecks = (check: Check) => {
    const when = (lag: number) => {
        const game = quietGame();
        FoodFight.tick(game, 5000, { 0: thrower, 1: { x: 1300, y: 600, dashing: true } }, { 0: 66, 1: lag }, []);
        return 5000 - game.pies[0].at;
    };
    check("a throw counts from when its thrower clicked, 100 ms earlier at most", when(66) === 0 && when(126) === 60 && when(200) === judgeWindow && when(20) === 0);

    // Steps Aside Just Before The Pie Comes On Their Screen
    const dodge = (lag: number, spare: number) => {
        const game = quietGame();
        const steps = passes(400) - hitReach - spare + lag;
        simulate(game, 4500, 6200, (now) => ({ 0: throwing(now), 1: { x: 800, y: now < steps ? 600 : 660 } }), { 0: 66, 1: 66 + lag });
        return game.taken[1];
    };
    // The Same Steps Seen By The Host, Without Any Lag
    const late = quietGame();
    simulate(late, 4500, 6200, (now) => ({ 0: throwing(now), 1: { x: 800, y: now < passes(400) - hitReach - 20 + 80 ? 600 : 660 } }));
    check("a rival is judged where they saw the pie: who dodged on their screen is safe, whatever their lag", !dodge(0, 20) && !dodge(80, 20) && !dodge(100, 20) && late.taken[1] === 1 && dodge(0, -40) === 1 && dodge(80, -40) === 1);
};

const cakeChecks = (check: Check) => {
    // Taken Away Half A Second After It Shows
    const game = gameOf(4, 5);
    Object.assign(game.points, { 2: 5 });
    const served: { at: number; born: number; ahead: number; room: number; free: boolean }[] = [];
    const effects = simulate(game, goAt, game.endsAt, (now) => {
        if (game.cake) {
            const spot = game.cake;
            if (served.at(-1)?.born !== spot.born) served.push({ at: now - goAt, born: spot.born, ahead: spot.born - now, room: far(spot, game.starts[2]), free: !touchesAny(spot, cakeReach, [...game.tables, ...walls]) });
            if (now > spot.born + 500) game.cake = null;
        }
        return game.starts;
    });
    const rings = effects.flatMap((effect) => (effect.kind === "sound" && effect.name === "signal" ? [effect.at] : []));
    check("a cake is served after 6 s and every 9 s, on free floor far from the leader, 150 ms ahead with its sound", served.map(({ at }) => Math.round(at / 1000)).join() === "6,15,24,33,42" && served.every(({ ahead, room: space, free }) => ahead > cakeLead - frame * 2 && space > 600 && free) && isDeepStrictEqual(rings, served.map(({ born }) => born)) && cakeFirst === 6000 && cakeEvery === 9000, served.map(({ at, room: space }) => `${(at / 1000).toFixed(1)}s ${space.toFixed(0)} px`).join(", "));

    // Both Touch It, The Friend Earlier By Their Own Clock
    const race = (touchedAt: [number, number]) => {
        const raced = quietGame();
        raced.cake = { x: 900, y: 600, born: 4000 };
        simulate(raced, 5000, 5400, (now) => ({ 0: { x: now < touchedAt[0] ? 800 : 870, y: 600 }, 1: { x: now < touchedAt[1] ? 1000 : 930, y: 600 } }), { 0: 66, 1: 146 });
        return raced.holding;
    };
    check("whoever touched the cake first on their own screen carries it", isDeepStrictEqual(race([5100, 5150]), { 1: true }) && isDeepStrictEqual(race([5100, 5250]), { 0: true }));

    // The Next Throw Is The Cake, It Ends At 1096
    const burst = (offsets: { [slot: number]: Point }, change: Partial<FoodFightGame> = {}) => {
        const thrown = Object.assign(quietGame(4), { holding: { 0: true as const } }, change);
        const heard = simulate(thrown, 4500, 6200, (now) => ({ 0: throwing(now), ...Object.fromEntries(Object.entries(offsets).map(([slot, { x, y }]) => [slot, { x: thrower.x + runnerRadius + flight.most + x, y: thrower.y + y }])) }));
        return { points: thrown.points[0], taken: thrown.slots.map((slot) => thrown.taken[slot]).join(), heard: sounds(heard), holding: Object.keys(thrown.holding).length };
    };
    const table = { x: 1000, y: 630, width: 250, height: 40 };
    const [edges, covered] = [burst({ 1: { x: 0, y: burstReach - 1 }, 2: { x: burstReach - 1, y: 0 }, 3: { x: 0, y: -burstReach - 1 } }), burst({ 1: { x: 0, y: 100 } }, { tables: [table] })];
    check("their next throw is the cake: everyone within 130 px of where it lands takes a pie, tables or not", edges.points === 2 && edges.taken === "0,1,1,0" && edges.heard.startsWith("boom all") && !edges.holding && covered.points === 1);
    const direct = quietGame(4);
    direct.holding = { 0: true };
    simulate(direct, 4500, 6200, (now) => ({ 0: throwing(now), 1: { x: 700, y: 600 }, 2: { x: 740, y: 680 }, 3: { x: 1096, y: 600 } }));
    check("it goes off on the first rival it meets, 1 point each, never on its thrower", direct.points[0] === 2 && direct.slots.map((slot) => direct.taken[slot]).join() === "0,1,1,0");
};

const roundChecks = (check: Check) => {
    const away = quietGame();
    away.away = new Set([1]);
    simulate(away, 4500, 6200, (now) => ({ 0: throwing(now), 1: { x: 700, y: 600, dashing: true }, 2: { x: 900, y: 600 } }));
    const left = quietGame();
    simulate(left, 4500, 5100, (now) => ({ 0: throwing(now), 1: { x: 900, y: 600 }, 2: { x: 900, y: 900 } }));
    left.slots = [1, 2];
    simulate(left, 5100, 6200, () => ({ 1: { x: 900, y: 600 }, 2: { x: 900, y: 900 } }));
    const back = quietGame();
    simulate(back, 4500, 6200, (now) => ({ 0: throwing(now), ...(now > passes(300) + 120 && { 1: { x: thrower.x + 300, y: thrower.y } }) }));
    check("a pie already past someone back from a dropped link never hits them", back.taken[1] === 0, `${back.taken[1]} taken`);
    check("away players neither hit nor get hit, and a leaver's last pie still flies", !away.taken[1] && away.taken[2] === 1 && !away.points[1] && left.taken[1] === 1 && FoodFight.standings(left).map(({ slot, score }) => `${slot} ${score}`).join() === "1 0,2 0");

    const game = quietGame(4);
    Object.assign(game.points, { 0: 4, 1: 9, 2: 4, 3: 1 });
    Object.assign(game.taken, { 0: 2, 1: 3, 2: 9, 3: 0 });
    const award = FoodFight.award(game);
    check("ranked by points, ties shared, Pie Magnet to the most pies taken, 3 at least", FoodFight.standings(game).map(({ score }) => score).join() === "4,9,4,1" && FoodFight.resultOf(game, 3) === "1 Point" && FoodFight.scoreOf(FoodFight.view(game), 1) === "9" && award.title === "Pie Magnet" && !award.lowest && award.entries.map(({ slot, value, text }) => `${slot} ${value} ${text}`).join() === "1 3 3 Pies Taken,2 9 9 Pies Taken");
    check("the game lasts 45 s", length === 45000 && !FoodFight.done(game, game.endsAt - 1) && FoodFight.done(game, game.endsAt));
};

// A Whole Game Of Bots, Seat 0 By Another Hand
const playOut = (count: number, seed: number, each?: (game: FoodFightGame, now: number, positions: Positions) => void, hand?: (view: FoodFightView, page: BotPage) => BotMove) => {
    const game = gameOf(count, seed);
    const sent: { [slot: number]: GameMessage } = {};
    const throwUntil: { [slot: number]: number } = {};
    const bots = game.slots.map((slot) => botOf(slot, seed, (message) => (sent[slot] = message)));
    let positions: Positions = {};
    for (let now = goAt; !FoodFight.done(game, now); now += frame) {
        const view = FoodFight.view(game);
        for (const slot of game.slots) bots[slot].step((page) => (hand && !slot ? hand(view, page) : FoodFight.bot(view, page)), FoodFight.control(view, slot), positions, now);
        const before = positions;
        positions = Object.fromEntries(
            game.slots.map((slot) => {
                if (sent[slot].dash) throwUntil[slot] = now + 300;
                return [slot, { x: Number(sent[slot].x), y: Number(sent[slot].y), dashing: now < (throwUntil[slot] ?? 0) || undefined, from: before[slot] && { x: before[slot].x, y: before[slot].y } }];
            }),
        );
        const effects: Effect[] = [];
        FoodFight.tick(game, now, positions, {}, effects);
        for (const effect of effects) if (effect.kind === "stun") bots[effect.slot].effect(effect, now);
        each?.(game, now, positions);
    }
    return game;
};

const botChecks = (check: Check) => {
    const points = twenty.flatMap((seed) => FoodFight.standings(playOut(2, seed)).map(({ score }) => score));
    check("bots land 1 to 12 points over 20 games of two, hardly ever none", Math.max(...points) <= 14 && average(points) > 3 && average(points) < 8 && points.filter((score) => !score).length <= 4, `${Math.min(...points)} to ${Math.max(...points)}, ${average(points).toFixed(1)} on average`);

    // Never Waits, Aims Dead Straight And Sidesteps Most Pies
    const steady = (view: FoodFightView, page: BotPage) => FoodFight.bot(view, { ...page, luck: (key) => (String(key).startsWith("aim") ? 0.5 : String(key).startsWith("corner") ? page.luck(key) : 0.1) });
    const wins = twenty.filter((seed) => {
        const { points: score } = playOut(2, seed, undefined, steady);
        return score[0] > score[1];
    }).length;
    check("somebody quick with a steady hand beats the bot", wins >= 14, `${wins} of 20`);
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    // Thrown Again While The Last One's Splat Is Still Fresh
    const quick = quietGame();
    const pages = [5000, 5900].map((at) => {
        const shows = { hand: false };
        for (let now = at - 100; now < at + 60; now += frame) {
            const context = fakeContext();
            // A Flying Pie Is Wider Than Its Aim Dots
            const ellipse = (x: number, y: number, reach: number) => (shows.hand ||= now > at + 30 && reach === pieRadius && Math.abs(y - thrower.y) < 10 && x > thrower.x + runnerRadius + 25 && x < thrower.x + runnerRadius + 90);
            Object.assign(context, { ellipse });
            FoodFight.draw(context, FoodFight.view(quick), { now, you: 0, positions: { 0: { ...thrower, x: thrower.x + now / 1e4, dashing: now >= at || undefined } } });
        }
        simulate(quick, at, at + 850, (now) => ({ 0: { ...thrower, dashing: now < at + 300 || undefined } }));
        return shows.hand;
    });
    check("your own pie leaves your hand before the host's word, the next one too", pages.join() === "true,true", pages.join());
    for (const count of [2, 10]) {
        const faults: string[] = [];
        let [largest, calls, index, most] = [0, 0, 0, 0];
        const thrown = new Map<string, string>();
        const drawAt = (game: FoodFightGame, now: number, positions: Positions) => {
            const [view, marks] = [FoodFight.view(game), FoodFight.marks(game, now)];
            largest = Math.max(largest, JSON.stringify(view).length);
            if (![view, marks].every((shown) => isDeepStrictEqual(shown, JSON.parse(JSON.stringify(shown))))) faults.push(`view at ${now.toFixed(0)}`);
            for (const you of [0, count - 1, undefined]) {
                const context = fakeContext();
                FoodFight.draw(context, view, { now, positions, you });
                calls += context.calls.count;
            }
        };
        try {
            drawAt(gameOf(count, 12), goAt - 2000, {});
            playOut(count, 12, (game, now, positions) => {
                // A Pie Never Changes While It Flies
                for (const [id, pie] of Object.entries(FoodFight.view(game).pies)) {
                    const said = JSON.stringify(pie);
                    if ((thrown.get(id) ?? said) !== said) faults.push(`pie ${id} changed`);
                    if (pie.until > pie.at && touchesAny(pieAt(pie, pie.until), runnerRadius - 5, game.tables)) faults.push(`pie ${id} in a table`);
                    thrown.set(id, said);
                }
                most = Math.max(most, Object.keys(game.splats).length);
                if (index++ % 25 === 0 || now + frame >= game.endsAt) drawAt(game, now, positions);
            });
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
        }
        check(`a whole game with ${count} players survives JSON, stays small and draws on every page`, !faults.length && largest < 4000 && calls > 0 && most <= splatsKept, faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, ${thrown.size} pies`);
    }
};

export async function run({ check, fakeContext }: Harness) {
    roomChecks(check);
    throwChecks(check);
    hitChecks(check);
    lagChecks(check);
    cakeChecks(check);
    roundChecks(check);
    botChecks(check);
    drawChecks(check, fakeContext);
}

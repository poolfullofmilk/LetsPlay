import { isDeepStrictEqual } from "node:util";
import type { Effect, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import DontSpill, { type DontSpillGame, barReach, carrySpeed, centres, glassesMost, gustFactor, happenings, length, litFor, relitAfter, room, serveReach, sloshLimit, sloshOn, stillAt, strollOf, tableRadius, tiltOf, tipEvery, walkerAt, walkerPush, walkerReach } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/DontSpill.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { runnerRadius, touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { frame, goAt, runBots, slotsOf, sounds, survivesJson, toward } from "../Shared.ts";

const start = (count: number, seed = 1): DontSpillGame => DontSpill.start(slotsOf(count), seeded(seed), goAt);
const gameOf = (count: number, seed = 1): DontSpillGame => Object.assign(start(count, seed), { happens: [], walkers: [] });

const tickAt = (game: DontSpillGame, now: number, positions: Positions) => {
    const effects: Effect[] = [];
    DontSpill.tick(game, now, positions, {}, effects);
    return effects;
};

const bar = (y = 500): Point => ({ x: room.left + barReach - 1, y });
const litTables = (game: DontSpillGame) => Object.keys(game.lit).map(Number);
const beside = ({ x, y }: Point, reach: number): Point => ({ x: x - reach, y });

const layoutChecks = (check: Check) => {
    const faults: string[] = [];
    let largest = 0;
    const kinds = { centres: new Set<string>(), looks: new Set<number>(), happens: new Set<string>(), orders: new Set<string>() };
    for (let count = 2; count <= 10; count++) {
        for (let seed = 1; seed <= 7; seed++) {
            const game = start(count, seed * 17 + count);
            const { wall } = game.centre;
            kinds.centres.add(game.centre.kind);
            kinds.looks.add(game.look);
            kinds.orders.add(`${game.centre.kind} ${game.look} ${game.happens.map(({ kind }) => kind).join()}`);
            for (const { kind } of game.happens) kinds.happens.add(kind);
            if (wall && game.tables.some((table) => touchesAny(table, tableRadius + runnerRadius * 3, [wall]))) faults.push(`a table against the ${game.centre.kind} with ${count} on seed ${seed}`);
            if (game.happens.length !== 3 || new Set(game.happens.map(({ kind }) => kind)).size !== 3 || game.happens.some((each, place) => place && each.at < game.happens[place - 1].at + happenings[game.happens[place - 1].kind] + 2000) || game.happens[2].at + happenings[game.happens[2].kind] > goAt + length) faults.push(`happenings with ${count} on seed ${seed}`);
            const solid = [...game.tables.map((table) => ({ ...table, radius: tableRadius })), ...(wall ? [wall] : [])];
            for (const walker of game.walkers) {
                const reach = walker.dog ? walkerReach.dog : walkerReach.couple;
                for (let time = walker.path[0][2]; time < walker.path[0][2] + happenings[walker.dog ? "dog" : "dancers"]; time += 200) {
                    const at = walkerAt(walker, time);
                    if (!at || touchesAny(at, reach, solid)) {
                        faults.push(`a ${walker.dog ? "dog" : "couple"} ${at ? "in a table" : "gone"} with ${count} on seed ${seed}`);
                        break;
                    }
                }
            }
            const homes = Object.values(game.starts);
            if (game.tables.length !== 9 || litTables(game).length !== litFor(count)) faults.push(`tables with ${count} on seed ${seed}`);
            if (game.tables.some((table, place) => game.tables.some((other, at) => at > place && apart(table, other) < tableRadius * 2 + runnerRadius * 4))) faults.push(`a narrow way with ${count} on seed ${seed}`);
            if (homes.some((home, place) => home.x < room.left + barReach + runnerRadius || game.tables.some((table) => apart(table, home) < serveReach) || homes.some((other, at) => at > place && apart(home, other) < runnerRadius * 2))) faults.push(`a poor start with ${count} on seed ${seed}`);
            largest = Math.max(largest, JSON.stringify(DontSpill.view(game)).length);
        }
    }
    check("9 tables with room between them and round the middle, clear starts, three happenings and walkers who walk clear", !faults.length, faults.slice(0, 3).join("; ") || `view ${largest} bytes`);
    check("all 5 middles, 4 terraces and 6 happenings turn up, hardly ever the same game twice", kinds.centres.size === Object.keys(centres).length && kinds.looks.size === 4 && kinds.happens.size === 6 && kinds.orders.size > 55, `${kinds.orders.size} of 63 differ`);
    check("2 to 5 tables are lit by player count", [2, 3, 4, 5, 6, 7, 8, 10].map(litFor).join() === "2,3,3,4,4,5,5,5", [2, 3, 4, 5, 6, 7, 8, 10].map(litFor).join());
};

const tipsOf = (velocityAt: (seconds: number) => Point, seconds: number, jitter = 0, random = seeded(4), happens: DontSpillGame["happens"] = []) => {
    const game = Object.assign(gameOf(2), { happens });
    let spot = bar();
    let shown = spot;
    let newest = 0;
    let sent: { at: Point; made: number; due: number }[] = [];
    tickAt(game, goAt, { 0: spot });
    const tips: number[] = [];
    let steepest = 0;
    for (let now = goAt + frame; now < goAt + seconds * 1000; now += frame) {
        const velocity = velocityAt((now - goAt) / 1000);
        spot = { x: spot.x + (velocity.x * frame) / 1000, y: spot.y + (velocity.y * frame) / 1000 };
        sent.push({ at: spot, made: now, due: now + between(random, 0, jitter) });
        for (const report of sent.filter(({ due }) => due <= now)) if (report.made > newest) [shown, newest] = [report.at, report.made];
        sent = sent.filter(({ due }) => due > now);
        game.lit = {};
        if (tickAt(game, now, { 0: shown }).some((effect) => effect.kind === "sound" && effect.name === "splash")) tips.push(now - goAt);
        const { x, y } = tiltOf(game.sloshes[0], happens.length > 0);
        steepest = Math.max(steepest, Math.hypot(x, y));
    }
    return { tips, steepest, glasses: game.trays[0].glasses };
};

const sloshChecks = (check: Check) => {
    const steady = (seconds: number): Point => ({ x: carrySpeed * Math.min(1, seconds / 0.6), y: 0 });
    const run = tipsOf(steady, 12);
    const jerk = tipsOf(() => ({ x: carrySpeed, y: 0 }), 2);
    const turn = tipsOf((seconds) => (seconds < 1.5 ? steady(seconds) : { x: -carrySpeed, y: 0 }), 3);
    check("a steady fast run spills nothing, a jerk tips 1 glass and a sharp turn back 1 or 2", !run.tips.length && run.glasses === glassesMost && jerk.tips.length === 1 && (turn.tips.length === 1 || turn.tips.length === 2), `steady ${run.steepest.toFixed(2)} of the limit, jerk ${jerk.steepest.toFixed(2)}, turn ${turn.steepest.toFixed(2)} and ${turn.tips.length} glasses`);

    const bend = tipsOf((seconds) => {
        const pace = carrySpeed * Math.min(1, seconds / 0.6);
        const way = Math.max(0, seconds - 1) * 1.8;
        return { x: pace * Math.cos(way), y: pace * Math.sin(way) };
    }, 6);
    check("a wide bend at full speed spills nothing", !bend.tips.length, `${bend.steepest.toFixed(2)} of the limit`);

    const shaken = tipsOf((seconds) => ({ x: 100, y: Math.floor(seconds * 3) % 2 ? carrySpeed : -carrySpeed }), 4);
    const gaps = shaken.tips.slice(1).map((at, place) => at - shaken.tips[place]);
    check("while it sloshes a glass tips every 350 ms at most, until the tray is empty", shaken.glasses === 0 && shaken.tips.length === glassesMost && Math.min(...gaps) >= tipEvery - 1, `${shaken.glasses} left, ${gaps.map((each) => each.toFixed(0)).join()} ms apart`);

    const rough = Array.from({ length: 12 }, (_, seed) => tipsOf(steady, 12, 30, seeded(seed + 1)));
    check("reports arriving up to 30 ms late spill nothing on a steady run", rough.every(({ tips }) => !tips.length), `${Math.max(...rough.map(({ steepest }) => steepest)).toFixed(2)} of the limit at worst`);

    let [host, page] = [stillAt(bar(), 0), stillAt(bar(), 0)];
    for (let at = 10; at <= 1200; at += 10) {
        const spot = { x: at * 0.6 + 60 * Math.sin(at / 90), y: 500 };
        host = sloshOn(host, spot, at);
        if (at % 20 === 0) page = sloshOn(page, spot, at);
    }
    const off = Math.abs(tiltOf(host).x - tiltOf(page).x);
    check("your own page works out the same tilt as the host at another frame rate", off < 0.12 && isDeepStrictEqual(sloshOn(host, bar(), 1200), host), `${off.toFixed(3)} apart, limit ${sloshLimit} px/s`);
};

const serveChecks = (check: Check) => {
    const game = gameOf(3);
    const [first] = litTables(game);
    const spot = game.tables[first];
    const atTable = { 0: beside(spot, serveReach - 1) };
    check("without a tray a lit table gives nothing", !tickAt(game, goAt, atTable).length && game.points[0] === 0);
    const taken = sounds(tickAt(game, goAt + 20, { 0: bar(), 1: { x: bar().x + 2, y: 800 } }));
    check("touching the bar gives a tray with 5 full glasses", taken === "ding 0" && game.trays[0].glasses === glassesMost && game.trays[1] === undefined, taken);

    game.sloshes[0] = stillAt(atTable[0], goAt + 30);
    tickAt(game, goAt + 40, { 0: beside(spot, serveReach + 1) });
    const early = game.points[0];
    const served = tickAt(game, goAt + 60, atTable);
    const next = litTables(game).find((table) => game.lit[table] > goAt)!;
    check("a lit table pays 1 point a glass, goes dark and another lights 400 ms later", early === 0 && game.points[0] === glassesMost && game.fullTrays[0] === 1 && game.trays[0] === undefined && sounds(served) === "perfect 0" && litTables(game).length === litFor(3) && !(first in game.lit) && game.lit[next] === goAt + 60 + relitAfter, sounds(served));

    const tray = () => ({ at: goAt, glasses: 2, tippedAt: null });
    const there = beside(game.tables[next], 70);
    const close = beside(game.tables[next], 60);
    Object.assign(game, { trays: { 1: tray(), 2: tray() }, sloshes: { 1: stillAt(there, goAt + 440), 2: stillAt(close, goAt + 440) }, pauses: { "1 2": goAt + 9000 } });
    const dark = tickAt(game, game.lit[next] - 1, { 1: there });
    game.sloshes[2] = stillAt(close, game.lit[next] - 1);
    tickAt(game, game.lit[next], { 1: there, 2: close });
    check("a table waiting for its lamp pays nothing yet, then the nearer tray is served", !dark.length && game.points[1] === 0 && game.points[2] === 2 && game.fullTrays[2] === 0 && game.trays[1]?.glasses === 2, JSON.stringify(game.points));

    const empty = gameOf(2);
    const [lit] = litTables(empty);
    const at = beside(empty.tables[lit], 60);
    Object.assign(empty, { trays: { 0: { at: goAt, glasses: 0, tippedAt: goAt } }, sloshes: { 0: stillAt(at, goAt) } });
    tickAt(empty, goAt + 500, { 0: at });
    const kept = lit in empty.lit && empty.points[0] === 0;
    tickAt(empty, goAt + 520, { 0: bar() });
    check("an empty tray serves nobody, and the bar fills it again", kept && empty.trays[0].glasses === glassesMost);
};

const happenChecks = (check: Check) => {
    const during = (kind: keyof typeof happenings, count = 4) => Object.assign(gameOf(count), { happens: [{ kind, at: goAt + 1000 }] });
    const toast = during("toast");
    const told = sounds(tickAt(toast, goAt + 1000 - 100, {}));
    const all = litTables(toast).length;
    const [served] = litTables(toast).filter((table) => toast.lit[table] === goAt + 1000);
    toast.trays[0] = { at: goAt, glasses: 3, tippedAt: null };
    const early = tickAt(toast, goAt + 990, { 0: beside(toast.tables[served], 60) }).length;
    toast.sloshes[0] = stillAt(beside(toast.tables[served], 60), goAt + 1000);
    tickAt(toast, goAt + 1000, { 0: beside(toast.tables[served], 60) });
    check("a toast lights all 9 tables, and no other lights until they are down to the usual number", told === "cheer" && all === 9 && !early && toast.points[0] === 3 && litTables(toast).length === 8, `${told}, ${all} lit`);

    const double = during("double");
    tickAt(double, goAt + 1000, {});
    const table = double.double!;
    const spot = beside(double.tables[table], 60);
    Object.assign(double, { trays: { 1: { at: goAt, glasses: 4, tippedAt: null } }, sloshes: { 1: stillAt(spot, goAt + 1010) } });
    tickAt(double, goAt + 1020, { 1: spot });
    const { glasses } = double.servings[0];
    tickAt(double, goAt + 1040, {});
    const next = double.double;
    tickAt(double, goAt + 1000 + happenings.double, {});
    check("the double table pays 2 points a glass, then another one does, for 12 s", double.points[1] === 8 && glasses === 4 && next !== null && next !== table && double.double === null, `${double.points[1]} points`);

    const slosh = { ...stillAt({ x: 0, y: 0 }, 0), fast: { x: sloshLimit, y: 0 } };
    const rain = DontSpill.view(during("rain"));
    check("a gust makes trays 1.8 times as touchy, and rain makes the floor slippery for 9 s", tiltOf(slosh).x === 1 && Math.abs(tiltOf(slosh, true).x - gustFactor) < 0.001 && !DontSpill.control(rain, 0, goAt + 999).slippery && DontSpill.control(rain, 0, goAt + 1000).slippery === true && !DontSpill.control(rain, 0, goAt + 1000 + happenings.rain).slippery);

    const steadyInGust = tipsOf((seconds) => ({ x: carrySpeed * Math.min(1, seconds / 1.6), y: 0 }), 5, 0, seeded(4), [{ kind: "gust", at: goAt }]);
    const hastyInGust = tipsOf((seconds) => ({ x: carrySpeed * Math.min(1, seconds / 0.5), y: 0 }), 3, 0, seeded(4), [{ kind: "gust", at: goAt }]);
    check("a gentle start still spills nothing in a gust, the usual one does", !steadyInGust.tips.length && hastyInGust.tips.length > 0, `${steadyInGust.steepest.toFixed(2)} and ${hastyInGust.steepest.toFixed(2)} of the limit`);

    const dogged = gameOf(3);
    dogged.walkers = [strollOf(seeded(5), [], goAt, true)];
    const at = walkerAt(dogged.walkers[0], goAt + 1000)!;
    const touched = { 0: { x: at.x + walkerReach.dog + runnerRadius - 1, y: at.y }, 1: { x: at.x - walkerReach.dog - runnerRadius - 8, y: at.y } };
    const hits = tickAt(dogged, goAt + 1000, touched);
    const push = hits.find((effect) => effect.kind === "push");
    const again = tickAt(dogged, goAt + 1010, touched).length;
    check("a dog or a couple shoves whoever it touches, once in 0.9 s", hits.filter((effect) => effect.kind === "push").length === 1 && push?.kind === "push" && push.slot === 0 && Math.abs(push.x - walkerPush) < 0.01 && sounds(hits) === "bump 0" && !again && DontSpill.marks(dogged, goAt + 1100)[0]?.knocked === true, sounds(hits));

    const lagged = (lags: { [slot: number]: number }) => {
        for (let now = goAt; now < goAt + 3000; now += 1) {
            const game = gameOf(2);
            game.walkers = [{ path: [[600, 500, goAt], [1400, 500, goAt + 8000]] }];
            const effects: Effect[] = [];
            DontSpill.tick(game, now, { 0: { x: 760, y: 500 }, 1: { x: 1200, y: 900 } }, lags, effects);
            if (effects.some((effect) => effect.kind === "push")) return now - goAt;
        }
        return -1;
    };
    const [plain, slow, most] = [lagged({}), lagged({ 0: 66, 1: 116 }), lagged({ 0: 66, 1: 900 })];
    check("walkers are judged where the slowest page showed them, 100 ms back at most", plain > 500 && slow === plain + 50 && most === plain + 100, `${plain}, ${slow}, ${most} ms`);
};

const peopleChecks = (check: Check) => {
    const game = gameOf(3);
    const [one, two] = [{ x: 700, y: 500 }, { x: 700 + runnerRadius * 2 - 4, y: 500 }];
    Object.assign(game, { tables: game.tables.map(() => ({ x: 1500, y: 300 })), trays: { 1: { at: goAt, glasses: 5, tippedAt: null } }, sloshes: { 1: stillAt(two, goAt) } });
    const effects = tickAt(game, goAt + frame, { 0: { ...one, from: { x: one.x - 30, y: one.y }, dashing: true }, 1: two });
    const shove = effects.find((effect) => effect.kind === "push" && effect.slot === 1);
    let spot = two;
    for (let now = goAt + frame * 2; now < goAt + 900; now += frame) {
        spot = { x: spot.x + Math.max(0, 1 - (now - goAt) / 260) * 40, y: spot.y };
        tickAt(game, now, { 0: one, 1: spot });
    }
    check("a rival's dash shoves whoever it hits and spills their tray", shove !== undefined && DontSpill.marks(game, goAt + 100)[1]?.knocked === true && game.trays[1].glasses < glassesMost, `${game.trays[1].glasses} glasses left`);

    const away = gameOf(4);
    const [lit] = litTables(away);
    Object.assign(away, { slots: [0, 1, 2], away: new Set([0]), trays: Object.fromEntries([0, 2, 3].map((slot) => [slot, { at: goAt, glasses: 5, tippedAt: null }])) });
    const at = beside(away.tables[lit], 60);
    tickAt(away, goAt + 20, { 0: at, 1: bar(), 3: at });
    check("Away players and those who left lose their tray, score nothing and hold up nobody", lit in away.lit && away.trays[0] === undefined && away.trays[3] === undefined && away.trays[2] !== undefined && away.trays[1].glasses === glassesMost && away.points[0] === 0 && DontSpill.standings(away).length === 3);
};

const play = (count: number, seed: number, watch?: (game: DontSpillGame, now: number, positions: Positions) => void) => {
    const game = start(count, seed);
    const random = seeded(seed + 70);
    const paces = game.slots.map(() => between(random, 7, 10));
    const runners: { [slot: number]: Point } = Object.fromEntries(game.slots.map((slot) => [slot, { ...game.starts[slot] }]));
    for (let now = goAt; now < game.endsAt; now += frame) {
        for (const slot of game.slots) {
            const goals = litTables(game);
            runners[slot] = toward(runners[slot], game.trays[slot]?.glasses ? game.tables[goals[slot % goals.length]] : bar(runners[slot].y), paces[slot]);
        }
        tickAt(game, now, runners);
        watch?.(game, now, runners);
    }
    return game;
};

const roundChecks = (check: Check, fakeContext: () => FakeContext) => {
    const [first, again] = [play(3, 7), play(3, 7)];
    check("the same seed plays the same game", isDeepStrictEqual(DontSpill.view(first), DontSpill.view(again)) && Object.values(first.points).every((points) => points > 5), JSON.stringify(first.points));

    const ranked = gameOf(4);
    Object.assign(ranked.points, { 0: 5, 1: 12, 2: 1, 3: 0 });
    Object.assign(ranked.fullTrays, { 0: 1, 1: 0, 2: 3, 3: 0 });
    const award = DontSpill.award(ranked);
    check("ranked by points, Steady Hands to the most full trays", DontSpill.standings(ranked).map(({ score }) => score).join() === "5,12,1,0" && award.title === "Steady Hands" && award.entries.map(({ slot, text }) => `${slot} ${text}`).join() === "0 1 Full Tray,2 3 Full Trays" && DontSpill.resultOf(ranked, 1) === "12 Points" && DontSpill.resultOf(ranked, 2) === "1 Point" && !DontSpill.done(ranked, ranked.endsAt - 1) && DontSpill.done(ranked, goAt + length));

    check("with bots a game takes 70 s", Math.abs(runBots(DontSpill, start(2, 3), 3) - length) < frame * 2);

    const faults: string[] = [];
    const seen = { tray: 0, tipping: 0, puddle: 0, serving: 0, waiting: 0 };
    let [largest, index] = [0, 0];
    const drawAt = (game: DontSpillGame, now: number, positions: Positions) => {
        const view = DontSpill.view(game);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(DontSpill.marks(game, now))) faults.push(`view at ${now.toFixed(0)}`);
        const trays = Object.values(view.trays);
        if (trays.length) seen.tray++;
        if (trays.some(({ tippedAt }) => tippedAt !== null && now < tippedAt + 400)) seen.tipping++;
        if (view.puddles.length) seen.puddle++;
        if (view.servings.length) seen.serving++;
        if (Object.values(view.lit).some((litAt) => litAt > now)) seen.waiting++;
        for (const you of [0, undefined]) DontSpill.draw(fakeContext(), view, { now, positions, you });
    };
    try {
        drawAt(gameOf(10, 3), goAt - 2000, {});
        play(10, 12, (game, now, positions) => index++ % 40 === 0 && drawAt(game, now, positions));
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    check("ten players' views survive JSON under 8000 bytes, and every moment draws", !faults.length && largest < 8000 && Object.values(seen).every((count) => count > 0), faults.slice(0, 3).join("; ") || `view ${largest} bytes, ${JSON.stringify(seen)}`);
};

export async function run({ check, fakeContext }: Harness) {
    layoutChecks(check);
    sloshChecks(check);
    serveChecks(check);
    happenChecks(check);
    peopleChecks(check);
    roundChecks(check, fakeContext);
}

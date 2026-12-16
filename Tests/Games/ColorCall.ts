// Color Call, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import ColorCall, { type ColorCallGame, type Task, callFor, notFrom, shownOf, stays, trickyFrom, trickyShare, callLead, centreOf, columns, downFor, firstCallFor, gridLeft, gridTop, kinds, layoutOf, length, restFor, rewindCap, rows, shortestCall, tileAt, tileSize } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/ColorCall.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { runnerSpeed } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardHeight, boardWidth, fadeFor, hudHeight, pillHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

type Stamped = Effect & { now: number };

const frame = 1000 / 60;
const goAt = 5000;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];
const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);
const near = (value: number | undefined, target: number) => value !== undefined && Math.abs(value - target) < 1;

// A Quick Player's Reaction To A Call, In Ms
const quick = 450;

// Made On The First Tick At Or After A Time
const onTick = (now: number, at: number) => now >= at && now - at < frame + 0.001;

// Left Of The Grid, Over The Void
const offGrid: Point = { x: gridLeft - 100, y: gridTop + 300 };

// Start Spots On The Party's Wide Ring
const spotsOf = (slots: number[]) =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(960 + Math.cos(angle) * 760), y: Math.round(576 + Math.sin(angle) * 400) }];
        }),
    );

const fresh = (count: number, seed: number): ColorCallGame => {
    const slots = [...Array(count).keys()];
    return ColorCall.start(slots, seeded(seed), goAt, spotsOf(slots));
};

// Steps The Host At 60 Ticks A Second
const simulate = (game: ColorCallGame, from: number, to: number, positionsAt: (now: number) => Positions, lags: Lags = {}) => {
    const effects: Stamped[] = [];
    for (let index = 0; from + index * frame < to; index++) {
        const now = from + index * frame;
        const made: Effect[] = [];
        ColorCall.tick(game, now, positionsAt(now), lags, made);
        effects.push(...made.map((effect) => ({ ...effect, now })));
    }
    return effects;
};

const soundsOf = (effects: Stamped[], name: string) => effects.flatMap((effect) => (effect.kind === "sound" && effect.name === name ? [effect] : []));

// The Middle Of The Nearest Called Tile, Or Nearest Other
const nearest = (game: ColorCallGame, from: Point, called: boolean) =>
    [...game.layout]
        .map((kind, tile) => ({ kind: Number(kind), centre: centreOf(tile) }))
        .filter((tile) => stays(game, tile.kind) === called)
        .sort((first, second) => apart(first.centre, from) - apart(second.centre, from))[0]?.centre ?? from;

// How Far A Point Is From Standing On A Tile
const toTile = (point: Point, tile: number) => {
    const left = gridLeft + (tile % columns) * tileSize;
    const top = gridTop + Math.floor(tile / columns) * tileSize;
    return Math.hypot(Math.max(left - point.x, 0, point.x - left - tileSize), Math.max(top - point.y, 0, point.y - top - tileSize));
};

const toward = (from: Point, to: Point, distance: number): Point => {
    const left = apart(from, to);
    return left <= distance ? { x: to.x, y: to.y } : { x: from.x + ((to.x - from.x) / left) * distance, y: from.y + ((to.y - from.y) / left) * distance };
};

// Plays Until The First Call, Its Kind Known
const called = (count: number, seed: number) => {
    const game = fresh(count, seed);
    simulate(game, goAt, game.callAt, () => ({}));
    return { game, safe: nearest(game, centreOf(0), true), wrong: nearest(game, centreOf(0), false), dropAt: game.dropAt };
};

// Bots Chase The Called Kind At Runner Speed After Their Reaction, Null Never Moves
const play = (reactions: (number | null)[], seed: number, watch: (game: ColorCallGame, now: number, positions: { [slot: number]: Point }) => void = () => {}) => {
    const game = fresh(reactions.length, seed);
    const positions: { [slot: number]: Point } = { ...game.starts };
    for (let now = goAt; !ColorCall.done(game, now); now += frame) {
        ColorCall.tick(game, now, positions, {}, []);
        watch(game, now, positions);
        for (const slot of game.slots) {
            const reaction = reactions[slot];
            if (reaction !== null && game.kind !== null && now >= game.callAt + reaction) positions[slot] = toward(positions[slot], nearest(game, positions[slot], true), (runnerSpeed * frame) / 1000);
        }
    }
    return game;
};

const layoutChecks = (check: Check) => {
    const layouts = [...Array(200).keys()].map((seed) => layoutOf(seeded(seed + 1)));
    const blocksOf = (layout: string) => [0, 2].flatMap((top) => [0, 2, 4, 6].map((left) => [0, 1, columns, columns + 1].map((place) => layout[top * columns + left + place]).sort().join("")));
    const even = layouts.every((layout) => [...layout].sort().join("") === "00000000111111112222222233333333" && blocksOf(layout).every((block) => block === "0123"));
    check("color call lays 8 tiles of each of the 4 kinds, all four in every 2 by 2 block", even);
    check("every layout is fresh", new Set(layouts).size === layouts.length, `${new Set(layouts).size} of ${layouts.length} different`);

    // Every Kind Within One Diagonal Of Anywhere On The Grid
    let farthest = 0;
    for (const layout of layouts.slice(0, 10)) {
        for (let x = gridLeft; x < gridLeft + columns * tileSize; x += 40) {
            for (let y = gridTop; y < gridTop + rows * tileSize; y += 40) {
                for (let kind = 0; kind < kinds.length; kind++) farthest = Math.max(farthest, Math.min(...[...layout].flatMap((tile, index) => (Number(tile) === kind ? [toTile({ x, y }, index)] : []))));
            }
        }
    }
    check("every kind is at most one tile's diagonal away, so a quick player makes even the shortest call", farthest <= Math.hypot(tileSize, tileSize) + 0.01 && quick + (farthest / runnerSpeed) * 1000 <= shortestCall, `${farthest.toFixed(0)} px, ${quick} ms to react and ${((farthest / runnerSpeed) * 1000).toFixed(0)} ms to run of ${shortestCall}`);

    const tiles = [...Array(columns * rows).keys()];
    check(
        "the grid sits under the call pill and over the bottom hud, a tile under every centre",
        gridTop >= hudHeight + pillHeight && gridTop + rows * tileSize <= boardHeight - hudHeight && gridLeft >= 0 && gridLeft + columns * tileSize <= boardWidth && tiles.every((tile) => tileAt(centreOf(tile)) === tile) && tileAt(offGrid) === -1,
    );

    // Runners Start On The Grid For Every Party Size
    const grounded = [2, 3, 4, 5, 6, 7, 8].every((count) => {
        const game = fresh(count, count);
        const view = ColorCall.view(game);
        return game.slots.every((slot) => tileAt(game.starts[slot]) >= 0 && ColorCall.control(view, slot).at === game.starts[slot]);
    });
    check("runners start on the grid, never over the void", grounded);
};

const callChecks = (check: Check) => {
    check("each call is 0.25 s shorter than the last, 0.8 s at least", [...Array(12).keys()].map((index) => callFor(index + 1)).join() === "3000,2750,2500,2250,2000,1750,1500,1250,1000,800,800,800");

    // The Kind Stays Hidden Until 150 Ms Before The Call
    const game = fresh(2, 3);
    const callAt = game.callAt;
    const dropAt = game.dropAt;
    let early = false;
    const effects = simulate(game, goAt, dropAt + 200, (now) => {
        if (now <= callAt - callLead && ColorCall.view(game).kind !== null) early = true;
        return { 0: nearest(game, centreOf(0), true), 1: nearest(game, centreOf(31), true) };
    });
    const [signal, ...moreSignals] = soundsOf(effects, "signal");
    const [drop, ...moreDrops] = soundsOf(effects, "drop");
    const ahead = (sound: Stamped | undefined, at: number) => sound?.kind === "sound" && sound.at === at && sound.slot === undefined && onTick(sound.now, at - callLead);
    check("the first call comes 1 s after go and lasts 3 s", callAt === goAt + restFor && dropAt - callAt === firstCallFor);
    check("the call is picked 150 ms ahead and heard on every page together", !early && ahead(signal, callAt) && !moreSignals.length, JSON.stringify(signal));
    check("so is the drop", ahead(drop, dropAt) && !moreDrops.length, JSON.stringify(drop));
    check("standing on the called kind keeps everyone in", !Object.keys(game.out).length && !soundsOf(effects, "out").length);

    // Bots Always On The Called Kind Last 45 S
    const calls: { number: number; callAt: number; dropAt: number; layout: string; last: string | undefined }[] = [];
    const lasting = fresh(3, 9);
    simulate(lasting, goAt, goAt + length + frame, () => {
        if (calls.at(-1)?.number !== lasting.number) calls.push({ number: lasting.number, callAt: lasting.callAt, dropAt: lasting.dropAt, layout: lasting.layout, last: lasting.last?.layout });
        return Object.fromEntries(lasting.slots.map((slot) => [slot, nearest(lasting, centreOf(slot * 9), true)]));
    });
    const paced = calls.every((call, index) => call.dropAt - call.callAt === callFor(call.number) && (index === 0 || (call.callAt - calls[index - 1].dropAt === downFor + restFor && call.last === calls[index - 1].layout)));
    check("12 calls fit in 45 s, the tiles back 1 s after each drop and the next call 1 s later", calls.length === 12 && paced && calls[11].dropAt + rewindCap <= goAt + length, calls.map((call) => call.dropAt - goAt).join(", "));
    check("each call lays fresh tiles while the last safe ones fade", new Set(calls.map((call) => call.layout)).size === calls.length);
    check(
        "nobody out by 45 s means everyone shares first",
        ColorCall.done(lasting, goAt + length) && !ColorCall.done(lasting, goAt + length - 1) && new Set(ColorCall.standings(lasting).map((standing) => standing.score)).size === 1 && !Object.keys(lasting.out).length,
    );
    check("standing safe from the call on is never a closest call", ColorCall.award(lasting).entries.length === 0);
};

const judgeChecks = (check: Check) => {
    // One Safe, One On Another Kind, One Over The Void
    const { game, safe, wrong, dropAt } = called(4, 5);
    const first = soundsOf(
        simulate(game, game.callAt, dropAt + 200, () => ({ 0: safe, 1: wrong, 2: offGrid, 3: safe })),
        "out",
    );
    check(
        "at the drop anyone off the called kind is out, over the void too, each hearing their own out",
        JSON.stringify(game.out) === '{"1":1,"2":1}' && first.map((sound) => sound.slot).join() === "1,2" && first.every((sound) => sound.at === undefined && onTick(sound.now, dropAt)),
        JSON.stringify(game.out),
    );
    const marks = ColorCall.marks(game);
    const view = ColorCall.view(game);
    check("the out are ghosts showing Out, the rest show In", marks[1]?.ghost === true && marks[2]?.ghost === true && !marks[0] && ColorCall.scoreOf(view, 1) === "Out" && ColorCall.scoreOf(view, 0) === "In");

    // Next Call Slot 3 Misses, Leaving Slot 0 Alone
    const nextCall = dropAt + downFor + restFor;
    simulate(game, dropAt + 200, nextCall, () => ({ 0: safe, 3: safe }));
    const nextDrop = game.dropAt;
    const keep = nearest(game, centreOf(0), true);
    const miss = nearest(game, centreOf(0), false);
    const second = soundsOf(
        simulate(game, nextCall, nextDrop + 2500, () => ({ 0: keep, 1: keep, 2: keep, 3: miss })),
        "out",
    );
    check(
        "the out stay out, and one left ends it 1 s after the drop with no fresh tiles",
        game.number === 2 && second.map((sound) => sound.slot).join() === "3" && onTick(game.endsAt, nextDrop + downFor) && ColorCall.done(game, game.endsAt),
        `call ${game.number}, ends ${game.endsAt - nextDrop} ms after the drop`,
    );
    check(
        "ranked by the call each went out at, the last one in first",
        ColorCall.standings(game)
            .map((standing) => standing.score)
            .join() === "3,1,1,2",
    );

    // Arrives After The Drop, Seen Through Its Lag
    const lagged = (lag: number, arriveAfter: number) => {
        const late = called(3, 6);
        simulate(late.game, late.game.callAt, late.dropAt + 300, (now) => ({ 0: now < late.dropAt + arriveAfter ? late.wrong : late.safe, 1: late.safe, 2: late.safe }), { 0: lag, 1: 40 });
        return late.game.out[0] === undefined;
    };
    check("each runner is judged at the drop plus their own lag", lagged(100, 50) && !lagged(0, 50) && lagged(60, 40) && !lagged(60, 80));
    check("lag counts 150 ms at most", lagged(300, 140) && !lagged(300, 200));

    // Away Players Out At The Drop, Never Waiting On Lag
    const sitting = called(3, 7);
    sitting.game.away = new Set([2]);
    const away = soundsOf(
        simulate(sitting.game, sitting.game.callAt, sitting.dropAt + 200, () => ({ 0: sitting.safe, 1: sitting.safe, 2: sitting.safe }), { 2: 100 }),
        "out",
    );
    check("an away player is out at the next drop, even on the called kind", JSON.stringify(sitting.game.out) === '{"2":1}' && away.length === 1 && away[0].slot === 2 && onTick(away[0].now, sitting.dropAt));
};

const awardChecks = (check: Check) => {
    // Slot 0 Safe 300 Ms Ahead, Slot 1 450 Lagging
    const { game, safe, wrong, dropAt } = called(3, 8);
    simulate(game, game.callAt, dropAt + 200, (now) => ({ 0: now < dropAt - 308 ? wrong : safe, 1: now < dropAt - 408 ? wrong : safe, 2: safe }), { 1: 50 });
    const award = ColorCall.award(game);
    const entry = (slot: number) => award.entries.find((candidate) => candidate.slot === slot);
    check(
        "closest call is the time from reaching the called kind to the drop, lag counted, lowest wins",
        award.title === "Closest Call" && award.lowest && near(entry(0)?.value, 300) && entry(0)?.text === "0.3s" && near(entry(1)?.value, 450) && !entry(2),
        JSON.stringify(award),
    );

    // A Safer Later Call Keeps The Closest One
    const nextCall = dropAt + downFor + restFor;
    simulate(game, dropAt + 200, nextCall, () => ({ 0: safe, 1: safe, 2: safe }));
    const nextDrop = game.dropAt;
    const keep = nearest(game, centreOf(0), true);
    const miss = nearest(game, centreOf(0), false);
    simulate(game, nextCall, nextDrop + 200, (now) => ({ 0: now < nextDrop - 500 ? miss : keep, 1: miss, 2: keep }));
    check("each player keeps their closest call, the out keep theirs", near(entry(0)?.value, 300) && near(ColorCall.award(game).entries.find((candidate) => candidate.slot === 0)?.value, 300) && game.out[1] === 2 && ColorCall.award(game).entries.length === 2);
};

// Bots Of Every Speed Over 40 Seeds, One Never Moving
const rankChecks = (check: Check) => {
    const reactions = [quick, 600, 750, 900, null];
    const seeds = 40;
    const outs: number[][] = reactions.map(() => []);
    let ranked = 0;
    for (let seed = 1; seed <= seeds; seed++) {
        const game = play(reactions, 100 + seed);
        for (const slot of game.slots) {
            const out = game.out[slot];
            if (out !== undefined) outs[slot].push(out);
        }
        if (game.slots.some((slot) => reactions[slot] !== null && game.out[slot] !== undefined)) ranked++;
    }
    const summary = reactions.map((reaction, slot) => `${reaction ?? "never"} out ${outs[slot].length}${outs[slot].length ? ` at call ${(outs[slot].reduce((sum, call) => sum + call, 0) / outs[slot].length).toFixed(1)}` : ""}`).join(", ");
    check("bots: the quick one never goes out, a moving one does in most games", !outs[0].length && ranked > seeds / 2, `${summary}, a moving bot out in ${ranked} of ${seeds}`);
};

const gameChecks = (check: Check, fakeContext: () => FakeContext) => {
    // Views Survive JSON, Every Phase Draws, 2 And 10 Players
    for (const count of [2, 10]) {
        const faults: string[] = [];
        const phases = new Set<string>();
        let drawn = 0;
        let largest = 0;
        const players = names.slice(0, count).map((name, slot) => ({ slot, name }));
        const crowd = play([...Array(count).keys()].map((slot) => 600 + slot * 350), 30 + count, (game, now, positions) => {
            if (Math.round((now - goAt) / frame) % 6) return;
            const view = ColorCall.view(game);
            const text = JSON.stringify(view);
            largest = Math.max(largest, text.length);
            if (!isDeepStrictEqual(view, JSON.parse(text))) faults.push(`view at ${Math.round(now)}`);
            phases.add(view.kind === null ? "tiles" : now < view.dropAt ? "call" : "drop");
            if (Object.keys(view.out).length) phases.add("out");
            try {
                // Now, A Lagging Page, The Countdown, Both Fades
                for (const at of [now, now - 60, goAt - 2000, view.backAt + fadeFor / 2, view.dropAt + fadeFor / 2]) {
                    const context = fakeContext();
                    ColorCall.draw(context, view, { now: at, positions, you: 0, players });
                    drawn += context.calls.count;
                }
                for (const slot of game.slots) {
                    const control = ColorCall.control(view, slot);
                    if (control.mode !== "run" || !control.at) faults.push("control");
                    if (ColorCall.scoreOf(view, slot) !== (view.out[slot] === undefined ? "In" : "Out")) faults.push("score");
                }
                ColorCall.marks(game);
            } catch (error) {
                faults.push(error instanceof Error ? error.message : String(error));
            }
        });
        const places = new Set(ColorCall.standings(crowd).map((standing) => standing.score));
        const needed = count === 2 ? ["tiles", "call", "drop"] : ["tiles", "call", "drop", "out"];
        check(
            `color call views survive JSON and every phase draws for ${count} players`,
            !faults.length && drawn > 0 && needed.every((phase) => phases.has(phase)) && largest < 2000 && (count === 2 || places.size > 2),
            faults.length ? [...new Set(faults)].slice(0, 3).join("; ") : `${[...phases].join(", ")}, ${places.size} places, view ${largest} bytes, ends ${Math.round(crowd.endsAt - goAt)} ms after go`,
        );
    }
};

// Tricky Calls: What Counts, Shows And Stays Up
const trickyChecks = (check: Check) => {
    const calls: { number: number; task: Task | null; decoy: number | null; kind: number }[] = [];
    for (let seed = 1; calls.filter((call) => call.number >= trickyFrom).length < 400 && seed < 200; seed++) {
        const game = fresh(4, 500 + seed);
        let seen = -1;
        // Everyone Stands Safe, So Every Call Comes
        for (let now = goAt; now < goAt + length; now += frame) {
            const spot = centreOf(Math.max(0, game.kind === null ? 0 : [...game.layout].findIndex((kind) => stays(game, Number(kind)))));
            ColorCall.tick(game, now, Object.fromEntries(game.slots.map((slot) => [slot, spot])), {}, []);
            if (game.kind === null || game.number === seen) continue;
            seen = game.number;
            calls.push({ number: game.number, task: game.task, decoy: game.decoy, kind: game.kind });
        }
    }
    const later = calls.filter((call) => call.number >= trickyFrom);
    const tricky = later.filter((call) => call.task !== null);
    const tasksFrom = (number: number, until: number) => [...new Set(tricky.filter((call) => call.number >= number && call.number < until).map((call) => call.task))].sort().join();
    const decoyed = tricky.every((call) => (call.task === "not" ? call.decoy === null : call.decoy !== null && call.decoy !== call.kind && call.decoy >= 0 && call.decoy < kinds.length));
    check("the first two calls are plain, from the third about two in three are tricky, Anything But from the fifth, the decoy never the answer", calls.filter((call) => call.number < trickyFrom).every((call) => call.task === null && call.decoy === null) && later.length >= 400 && Math.abs(tricky.length / later.length - trickyShare) < 0.08 && tasksFrom(trickyFrom, notFrom) === "name,picture" && tasksFrom(notFrom, 99) === "name,not,picture" && decoyed, `${tricky.length} tricky of ${later.length}`);

    // What Each Page Draws: The Task Word, Then The Picture And The Name The Table Says
    const texts: string[] = [];
    const recorder = new Proxy({ measureText: (text: unknown) => ({ width: String(text).length * 12 }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), createLinearGradient: () => ({ addColorStop: () => {} }), createRadialGradient: () => ({ addColorStop: () => {} }) } as { [name: string | symbol]: unknown }, { get: (object, name) => (name in object ? object[name] : name === "fillText" ? (text: string) => texts.push(text) : () => {}), set: () => true }) as unknown as CanvasRenderingContext2D;
    const game = fresh(2, 9);
    const shownFor = (task: Task, decoy: number | null) => {
        Object.assign(game, { kind: 1, task, decoy });
        ColorCall.draw(recorder, ColorCall.view(game), { now: game.callAt + 200, you: 0 });
        return { ...shownOf({ kind: 1, task, decoy }), texts: texts.splice(0).filter((text) => text.length > 1).join(" | ") };
    };
    const [picture, name, not] = [shownFor("picture", 3), shownFor("name", 3), shownFor("not", null)];
    check("a tricky call says which counts: the picture, the name, or anything but what it shows", picture.picture === 1 && picture.name === 3 && name.picture === 3 && name.name === 1 && not.picture === 1 && not.name === 1 && picture.texts === `${kinds[3].name} | Follow the Picture` && name.texts === `${kinds[1].name} | Follow the Name` && not.texts === `${kinds[1].name} | Anything But`, [picture, name, not].map((shown) => shown.texts).join("; "));
    const safe = (task: Task | null) => [0, 1, 2, 3].filter((kind) => stays({ kind: 1, task }, kind)).join();
    check("only the called tiles stay up, and every other one after Anything But", safe(null) === "1" && safe("picture") === "1" && safe("not") === "0,2,3");
};

export async function run({ check, fakeContext }: Harness) {
    layoutChecks(check);
    trickyChecks(check);
    callChecks(check);
    judgeChecks(check);
    awardChecks(check);
    rankChecks(check);
    gameChecks(check, fakeContext);
}

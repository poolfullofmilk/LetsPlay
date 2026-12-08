// Statues, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import Statues, { type StatuesGame, caughtFor, finishX, lead, length, playFor, reaction, rewindCap, speed, startX, still, stopFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/Statues.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { type Runner, newRunner, runnerRadius, step } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardHeight, boardWidth, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

type Stamped = Effect & { name?: string; x?: number; y?: number; at?: number; now: number };
type Mover = (slot: number, now: number, at: Point) => Point;

const frame = 1000 / 60;
const goAt = 5000;
const stride = (speed * frame) / 1000;
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];

const fresh = (count: number, seed: number): StatuesGame => Statues.start([...Array(count).keys()], seeded(seed), goAt);

// A Known Stop: Music To 2 S After Go, Still Until 4.5 S
const stopAt = goAt + 2000;
const restartAt = goAt + 4500;
const scripted = (count: number) => Object.assign(fresh(count, 1), { stopAt, restartAt });

const right: Mover = (_slot, _now, at) => ({ x: at.x + stride, y: at.y });
const idle: Mover = (_slot, _now, at) => at;

// Steps The Host At 60 Ticks A Second, Snaps Move The Runner, Frozen Runners Stay
const drive = (game: StatuesGame, from: number, to: number, move: Mover, lags: Lags = {}, positions: { [slot: number]: Point } = { ...game.starts }) => {
    const effects: Stamped[] = [];
    for (let index = 0; from + index * frame < to; index++) {
        const now = from + index * frame;
        const made: Effect[] = [];
        const present = Object.fromEntries(Object.entries(positions).filter(([slot]) => !game.away?.has(Number(slot)))) as Positions;
        Statues.tick(game, now, present, lags, made);
        for (const effect of made) if (effect.kind === "snap") positions[effect.slot] = { x: effect.x, y: effect.y };
        effects.push(...made.map((effect) => ({ ...effect, now })));
        const view = Statues.view(game, now);
        for (const slot of game.slots) if (!Statues.control(view, slot).frozen) positions[slot] = move(slot, now, positions[slot]);
    }
    return { effects, positions };
};

// Bots Run Right, Stop 200 To 300 Ms After Each Stop, Odd Slots Sloppy Up To 450 Ms
const play = (count: number, seed: number, watch: (game: StatuesGame, now: number, positions: Positions) => void = () => {}) => {
    const game = fresh(count, seed);
    const random = seeded(seed + 1000);
    const runners: { [slot: number]: Runner } = Object.fromEntries(game.slots.map((slot) => [slot, newRunner(game.starts[slot])]));
    const stopsAfter: { [slot: number]: number } = {};
    const resumeAt: { [slot: number]: number } = {};
    let seen = -1;
    let previous = goAt;
    let endedAt = goAt + length;
    for (let index = 0; index <= length / frame + 1; index++) {
        const now = goAt + index * frame;
        const positions: Positions = Object.fromEntries(game.slots.map((slot) => [slot, { x: runners[slot].x, y: runners[slot].y }]));
        const effects: Effect[] = [];
        Statues.tick(game, now, positions, {}, effects);
        for (const effect of effects) if (effect.kind === "snap") Object.assign(runners[effect.slot], { x: effect.x, y: effect.y });
        watch(game, now, positions);
        if (Statues.done(game, now)) {
            endedAt = now;
            break;
        }
        if (game.stopAt !== seen) {
            for (const slot of game.slots) {
                stopsAfter[slot] = between(random, 200, slot % 2 ? 450 : 300);
                resumeAt[slot] = previous + between(random, 100, 250);
            }
            seen = game.stopAt;
            previous = game.restartAt;
        }
        const view = Statues.view(game, now);
        for (const slot of game.slots) {
            const runner = runners[slot];
            const control = Statues.control(view, slot);
            const moving = now < game.stopAt + stopsAfter[slot] && now >= resumeAt[slot];
            step(runner, moving ? { x: boardWidth, y: runner.y } : { x: runner.x, y: runner.y }, frame, now, { speed: control.speed, frozen: control.frozen });
        }
    }
    return { game, length: endedAt - goAt };
};

const musicChecks = (check: Check) => {
    const plays: number[] = [];
    const stops: number[] = [];
    let hidden = true;
    let heard = true;
    for (let seed = 1; seed <= 100; seed++) {
        const game = fresh(2, seed);
        let from = goAt;
        let current = { stopAt: game.stopAt, restartAt: game.restartAt };
        const cycles = [current];
        const sounds: Stamped[] = [];
        let last = goAt;
        for (let index = 0; goAt + index * frame < goAt + length; index++) {
            const now = goAt + index * frame;
            last = now;
            const made: Effect[] = [];
            Statues.tick(game, now, game.starts, {}, made);
            sounds.push(...made.flatMap((effect) => (effect.kind === "sound" ? [{ ...effect, now }] : [])));
            if (game.stopAt !== current.stopAt) {
                plays.push(current.stopAt - from);
                stops.push(current.restartAt - current.stopAt);
                from = current.restartAt;
                current = { stopAt: game.stopAt, restartAt: game.restartAt };
                cycles.push(current);
            }
            // The Stop And Restart Stay Hidden Until 150 Ms Before, Music Off Between
            const view = Statues.view(game, now);
            const cycle = cycles.find((entry) => now < entry.restartAt) ?? current;
            if (view.stopAt !== (now >= cycle.stopAt - lead ? cycle.stopAt : null)) hidden = false;
            if (view.restartAt !== (now >= cycle.restartAt - lead ? cycle.restartAt : null)) hidden = false;
            if (view.music !== !(now >= cycle.stopAt && now < cycle.restartAt)) hidden = false;
        }
        // One Signal Per Stop And One Go Per Restart, For Everyone, Sent 150 Ms Ahead
        const due = (at: number) => at - lead <= last;
        const signals = sounds.filter((sound) => sound.name === "signal");
        const goes = sounds.filter((sound) => sound.name === "go");
        const ahead = (sound: Stamped) => sound.slot === undefined && sound.at !== undefined && sound.now >= sound.at - lead && sound.now < sound.at - lead + frame;
        if (signals.map((sound) => sound.at).join() !== cycles.filter((cycle) => due(cycle.stopAt)).map((cycle) => cycle.stopAt).join() || !signals.every(ahead)) heard = false;
        if (goes.map((sound) => sound.at).join() !== cycles.filter((cycle) => due(cycle.restartAt)).map((cycle) => cycle.restartAt).join() || !goes.every(ahead)) heard = false;
    }
    check(
        "statues plays music for a random 1.5 to 4 s, then stops for 1.5 to 3 s, over and over",
        plays.every((span) => span >= playFor[0] && span <= playFor[1]) && stops.every((span) => span >= stopFor[0] && span <= stopFor[1]) && Math.max(...plays) - Math.min(...plays) > 2000 && Math.max(...stops) - Math.min(...stops) > 1200,
        `music ${Math.min(...plays)} to ${Math.max(...plays)} ms, still ${Math.min(...stops)} to ${Math.max(...stops)} ms, ${plays.length} stops`,
    );
    check("each stop and restart reaches the view 150 ms ahead, never sooner, music off only between", hidden);
    check("every page hears signal at the stop and go at the restart, sent 150 ms ahead with at", heard);
};

const startChecks = (check: Check) => {
    // Same Seed, Same Game; Another Seed, Another
    const record = (seed: number) => {
        const effects: Effect[] = [];
        const { game } = play(4, seed, (game) => effects.push({ kind: "note", text: `${game.stopAt} ${game.restartAt} ${JSON.stringify(game.caught)} ${JSON.stringify(game.finished)}` }));
        return JSON.stringify({ effects, standings: Statues.standings(game) });
    };
    check("same seed, same stops, catches and finish; another seed differs", record(7) === record(7) && record(7) !== record(8));

    const game = fresh(10, 3);
    const ys = game.slots.map((slot) => game.starts[slot].y);
    const spaced = ys.slice(1).every((y, index) => Math.abs(y - ys[index] - (boardHeight - hudHeight * 2) / 10) <= 1);
    const view = Statues.view(game, goAt);
    const controls = game.slots.map((slot) => Statues.control(view, slot));
    check(
        "runners start on the left line, spread evenly between the top bar and the score pills",
        game.slots.every((slot) => game.starts[slot].x === startX) && spaced && ys[0] - runnerRadius > hudHeight && ys[9] + runnerRadius < boardHeight - hudHeight && controls.every((control, slot) => control.mode === "run" && control.at === game.starts[slot] && control.speed === speed && !control.frozen),
        ys.join(", "),
    );
};

const judgeChecks = (check: Check) => {
    // Still Inside The Reaction, And Wobbles Under 12 Px, Are Fine
    const calm = scripted(3);
    const calmRun = drive(calm, goAt, restartAt + 500, (slot, now, at) => {
        const resting = now >= stopAt + reaction - 50 && now < restartAt;
        if (slot === 2) return at;
        if (!resting) return right(slot, now, at);
        return slot === 1 && now >= stopAt + reaction ? { x: at.x, y: calm.starts[1].y + (Math.floor(now / 100) % 2 ? 5 : -5) } : at;
    });
    check(
        "a runner who stops within 300 ms, wobbles under 12 px or never moves is never caught",
        Object.values(calm.caught).every((count) => count === 0) && !calmRun.effects.some((effect) => effect.kind === "snap" || effect.name === "out") && calmRun.positions[0].x > startX + 500,
        JSON.stringify(calm.caught),
    );

    // Moving Through A Stop Is Caught Once, Sent Home, Held Until The Music
    const mover = scripted(2);
    const moved = drive(mover, goAt, stopAt + 1000, (slot, now, at) => (slot === 0 ? right(slot, now, at) : at));
    const snaps = moved.effects.filter((effect) => effect.kind === "snap");
    const outs = moved.effects.filter((effect) => effect.name === "out");
    const caughtAt = snaps[0]?.now ?? 0;
    const heldView = Statues.view(mover, stopAt + 1000);
    const held = Statues.scoreOf(heldView, 0) === "0%" && Statues.control(heldView, 0).frozen === true;
    const later = drive(mover, stopAt + 1000, restartAt + 300, (slot, now, at) => (slot === 0 ? right(slot, now, at) : at), {}, moved.positions);
    check(
        "moving after the grace is caught once: snapped to the start, out to them alone",
        mover.caught[0] === 1 && mover.caught[1] === 0 && snaps.length === 1 && snaps[0].slot === 0 && snaps[0].x === mover.starts[0].x && snaps[0].y === mover.starts[0].y && outs.length === 1 && outs[0].slot === 0 && caughtAt >= stopAt + reaction && caughtAt < stopAt + reaction + (still / speed) * 1000 + frame * 3 && !later.effects.some((effect) => effect.kind === "snap"),
        `caught ${Math.round(caughtAt - stopAt)} ms after the stop`,
    );
    check(
        "the caught are stunned 600 ms and held home until the music, at 0%",
        Statues.marks(mover, caughtAt + caughtFor - frame)[0]?.stunned === true &&
            !Statues.marks(mover, caughtAt + caughtFor)[0] &&
            later.positions[0].x > mover.starts[0].x &&
            later.positions[0].x - mover.starts[0].x <= ((300 + frame) * speed) / 1000 + 1 &&
            held &&
            !Statues.control(Statues.view(mover, restartAt + 300), 0).frozen,
        `${Math.round(later.positions[0].x - mover.starts[0].x)} px run after the restart`,
    );

    // Lag Beyond The Host's Widens The Grace, 150 Ms At Most
    const lagged = scripted(4);
    const stopsAfter = [reaction + 80, reaction + 80, reaction + rewindCap - 10, reaction + rewindCap + 70];
    drive(lagged, goAt, restartAt, (slot, now, at) => (now < stopAt + stopsAfter[slot] ? right(slot, now, at) : at), { 0: 20, 1: 120, 2: 400, 3: 400 });
    check("lag beyond the host's widens the grace, 150 ms at most", JSON.stringify(lagged.caught) === '{"0":1,"1":0,"2":0,"3":1}', JSON.stringify(lagged.caught));
};

const finishChecks = (check: Check) => {
    // Near The Line, Two Cross In Order, Two Fall Short
    const race = scripted(4);
    const near = { 0: { x: finishX - 40, y: race.starts[0].y }, 1: { x: finishX - 100, y: race.starts[1].y }, 2: { x: 600, y: race.starts[2].y }, 3: { x: 300, y: race.starts[3].y } };
    const run = drive(race, goAt, restartAt + 300, (slot, now, at) => (now < stopAt ? right(slot, now, at) : at), {}, near);
    const view = Statues.view(race, restartAt);
    const finishes = run.effects.filter((effect) => effect.name === "finish");
    const order = Statues.standings(race)
        .sort((first, second) => second.score - first.score)
        .map((standing) => standing.slot)
        .join();
    check(
        "crossing the line keeps the time, plays finish for everyone and freezes the runner",
        finishes.length === 2 &&
            finishes.every((effect) => effect.slot === undefined) &&
            (race.finished[0] ?? 0) > 0 &&
            (race.finished[0] ?? 0) < (race.finished[1] ?? 0) &&
            Statues.control(view, 0).frozen === true &&
            Statues.scoreOf(view, 0) === "Done" &&
            race.caught[0] === 0,
        JSON.stringify(race.finished),
    );
    check(
        "finishers rank by time, the rest by how far they got, shown as a share of the course",
        order === "0,1,2,3" && Statues.scoreOf(view, 2) === `${Math.floor(((run.positions[2].x - startX) / (finishX - startX)) * 100)}%` && Statues.scoreOf(view, 2) !== Statues.scoreOf(view, 3),
        `${order}, ${Statues.scoreOf(view, 2)} and ${Statues.scoreOf(view, 3)}`,
    );

    // Done Once Everyone Present Finished, Or At 60 S
    const notYet = Statues.done(race, restartAt);
    race.away = new Set([2, 3]);
    const idleGame = fresh(2, 5);
    drive(idleGame, goAt, goAt + length - frame, idle);
    check("the game ends once everyone present finished, or at 60 s", !notYet && Statues.done(race, restartAt) && !Statues.done(idleGame, goAt + length - frame) && Statues.done(idleGame, goAt + length) && Object.keys(idleGame.finished).length === 0);

    // Away Runners Are Never Judged And Never Finish, Back They Count Again
    const gone = scripted(2);
    gone.away = new Set([1]);
    const start = { 0: gone.starts[0], 1: { x: finishX - 60, y: gone.starts[1].y } };
    const awayRun = drive(gone, goAt, restartAt, (slot, now, at) => (slot === 1 ? right(slot, now, at) : at), {}, start);
    const stillAway = gone.finished[1] === undefined && gone.caught[1] === 0 && !awayRun.effects.some((effect) => effect.kind === "snap" || effect.name === "out" || effect.name === "finish");
    gone.away = new Set();
    drive(gone, restartAt, restartAt + 500, (slot, now, at) => (slot === 1 ? right(slot, now, at) : at), {}, awayRun.positions);
    const award = Statues.award(gone);
    check("away runners are never judged and never finish, back they finish but win no award", stillAway && gone.finished[1] !== undefined && award.entries.map((entry) => entry.slot).join() === "0", JSON.stringify(gone.finished));

    // Stone Cold: Fewest Catches, Lowest Wins, Furthest Run Breaks Ties
    const cold = fresh(4, 9);
    Object.assign(cold, { caught: { 0: 0, 1: 1, 2: 2, 3: 0 }, progress: { 0: 0.5, 1: 1, 2: 0.2, 3: 0 }, wasAway: { 3: true } });
    const entries = Statues.award(cold).entries;
    check(
        "stone cold goes to the fewest catches among players never away",
        Statues.award(cold).title === "Stone Cold" && Statues.award(cold).lowest && entries.map((entry) => `${entry.slot} ${entry.value} ${entry.text} ${entry.weight}`).join(", ") === "0 0 0 Catches 0.5, 1 1 1 Catch 1, 2 2 2 Catches 0.2",
        entries.map((entry) => entry.text).join(", "),
    );
};

const botChecks = (check: Check) => {
    for (const count of [2, 10]) {
        const lengths: number[] = [];
        const careful: number[] = [];
        const sloppy: number[] = [];
        let finishedOne = 0;
        let early = 0;
        for (let seed = 1; seed <= 60; seed++) {
            const result = play(count, seed * 31 + count);
            lengths.push(result.length);
            if (Object.keys(result.game.finished).length) finishedOne++;
            if (result.length < length) early++;
            careful.push(average(result.game.slots.filter((slot) => slot % 2 === 0).map((slot) => result.game.caught[slot])));
            sloppy.push(average(result.game.slots.filter((slot) => slot % 2 === 1).map((slot) => result.game.caught[slot])));
        }
        const sorted = [...lengths].sort((first, second) => first - second);
        check(
            `bots with ${count} players: someone finishes, most games end before 60 s, only the sloppy get caught`,
            finishedOne === 60 && early >= 40 && average(careful) === 0 && average(sloppy) > 0.3,
            `median ${(sorted[30] / 1000).toFixed(1)} s, ${(sorted[0] / 1000).toFixed(1)} to ${(sorted[59] / 1000).toFixed(1)} s, ${early} of 60 before 60 s, catches per player ${average(careful).toFixed(2)} careful and ${average(sloppy).toFixed(2)} sloppy`,
        );
    }
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    // Views Survive JSON, Every Phase Draws
    const faults: string[] = [];
    const phases = new Set<string>();
    let drawn = 0;
    let largest = 0;
    const players = names.slice(0, 4).map((name, slot) => ({ slot, name }));
    play(4, 11, (game, now, positions) => {
        if (Math.round((now - goAt) / frame) % 5) return;
        const view = Statues.view(game, now);
        const text = JSON.stringify(view);
        largest = Math.max(largest, text.length);
        if (!isDeepStrictEqual(view, JSON.parse(text))) faults.push(`view at ${Math.round(now)}`);
        phases.add(view.music ? "green" : "stop");
        if (Object.keys(view.finished).length) phases.add("finished");
        try {
            for (const lag of [0, 60]) {
                const context = fakeContext();
                Statues.draw(context, view, { now: now - lag, positions, you: 0, players });
                drawn += context.calls.count;
            }
            for (const slot of game.slots) Statues.scoreOf(view, slot);
            Statues.marks(game, now);
        } catch (error) {
            faults.push(error instanceof Error ? error.message : String(error));
        }
    });
    check("statues views survive JSON and draw while green, stopped and finished", !faults.length && drawn > 0 && ["green", "stop", "finished"].every((phase) => phases.has(phase)) && largest < 2000, faults.length ? [...new Set(faults)].slice(0, 3).join("; ") : `${[...phases].join(", ")}, view ${largest} bytes`);
};

export async function run({ check, fakeContext }: Harness) {
    musicChecks(check);
    startChecks(check);
    judgeChecks(check);
    finishChecks(check);
    botChecks(check);
    drawChecks(check, fakeContext);
}

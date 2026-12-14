// Musical Chairs, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import MusicalChairs, { type MusicalChairsGame, chairClear, chairGap, chairRadius, chairsFor, claimFor, lastStopRoom, length, musicFor, outFor, outOf, stopLead } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/MusicalChairs.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { runnerSpeed } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardHeight, boardWidth, edge, gap, hudHeight, pillHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

type Stamped = Effect & { name?: string; x?: number; y?: number; at?: number; now: number };

const frame = 1000 / 60;
const goAt = 5000;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);

// Spots On The Board's Rim, Out Of Every Chair's Reach
const rim: Point[] = [
    { x: 20, y: 90 },
    { x: 1900, y: 90 },
    { x: 20, y: 1060 },
    { x: 1900, y: 1060 },
    { x: 960, y: 1060 },
    { x: 960, y: 90 },
    { x: 20, y: 576 },
    { x: 1900, y: 576 },
];

const idle = (count: number, moved: Positions = {}): Positions => ({ ...Object.fromEntries([...Array(count).keys()].map((slot) => [slot, rim[slot]])), ...moved });

// Start Spots On The Party's Wide Ring
const spotsOf = (slots: number[]) =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(960 + Math.cos(angle) * 760), y: Math.round(576 + Math.sin(angle) * 400) }];
        }),
    );

const fresh = (count: number, seed: number): MusicalChairsGame => {
    const slots = [...Array(count).keys()];
    return MusicalChairs.start(slots, seeded(seed), goAt, spotsOf(slots));
};

// Steps The Host At 60 Ticks A Second
const simulate = (game: MusicalChairsGame, from: number, to: number, positionsAt: (now: number) => Positions, lags: Lags = {}) => {
    const effects: Stamped[] = [];
    for (let index = 0; from + index * frame < to; index++) {
        const now = from + index * frame;
        const made: Effect[] = [];
        MusicalChairs.tick(game, now, positionsAt(now), lags, made);
        effects.push(...made.map((effect) => ({ ...effect, now })));
    }
    return effects;
};

const toward = (from: Point, to: Point, distance: number): Point => {
    const left = apart(from, to);
    return left <= distance ? { x: to.x, y: to.y } : { x: from.x + ((to.x - from.x) / left) * distance, y: from.y + ((to.y - from.y) / left) * distance };
};

// Bots Run For The Nearest Free Chair, Higher Slots Slower
const play = (count: number, seed: number, watch: (game: MusicalChairsGame, now: number, positions: { [slot: number]: Point }) => void = () => {}) => {
    const game = fresh(count, seed);
    const positions: { [slot: number]: Point } = { ...game.starts };
    for (let index = 0; index < 60 * 120; index++) {
        const now = goAt + index * frame;
        const effects: Effect[] = [];
        MusicalChairs.tick(game, now, positions, {}, effects);
        for (const effect of effects) if (effect.kind === "snap") positions[effect.slot] = { x: effect.x, y: effect.y };
        watch(game, now, positions);
        if (MusicalChairs.done(game, now)) break;
        const view = MusicalChairs.view(game, now);
        const free = view.stopAt !== null && now >= view.stopAt ? view.chairs.filter((chair) => chair.slot === null) : [];
        for (const slot of game.slots) {
            const target = [...free].sort((first, second) => apart(first, positions[slot]) - apart(second, positions[slot]))[0];
            if (target && !MusicalChairs.control(view, slot, now).frozen) positions[slot] = toward(positions[slot], target, (runnerSpeed * (1 - slot * 0.04) * frame) / 1000);
        }
    }
    return game;
};

const musicChecks = (check: Check) => {
    // Music Stops After A Hidden 3 To 6 S
    const spans: number[] = [];
    let musicRight = true;
    let hidden = true;
    let heard = true;
    for (let seed = 1; seed <= 100; seed++) {
        const game = fresh(3, seed);
        const stopAt = game.stopAt;
        spans.push(stopAt - game.musicAt);
        musicRight &&= !MusicalChairs.view(game, goAt - 100).music && MusicalChairs.view(game, goAt).music;
        for (let index = 0; goAt + index * frame < stopAt + 200; index++) {
            const now = goAt + index * frame;
            const effects: Effect[] = [];
            MusicalChairs.tick(game, now, idle(3), {}, effects);
            const signals = effects.filter((effect) => effect.kind === "sound" && effect.name === "signal" && effect.at === stopAt && effect.slot === undefined);
            if (signals.length !== (now >= stopAt - stopLead && now - frame < stopAt - stopLead ? 1 : 0)) heard = false;
            const view = MusicalChairs.view(game, now);
            const announced = now >= stopAt - stopLead;
            if (announced !== (view.stopAt === stopAt) || announced !== view.chairs.length > 0) hidden = false;
            if (view.music !== now < stopAt) musicRight = false;
        }
    }
    check("musical chairs plays music from go and stops after a hidden 3 to 6 s", musicRight && spans.every((span) => span >= musicFor[0] && span <= musicFor[1]) && Math.max(...spans) - Math.min(...spans) > 2000, `${Math.min(...spans)} to ${Math.max(...spans)} ms`);
    check("the stop and its chairs reach the view 150 ms ahead, never sooner", hidden);
    check("every page hears the stop together, music volume or not", heard);

    // One Chair Fewer Than Players, Two Fewer From 6, Apart And Clear Of Pills
    let wrong = 0;
    const near: number[] = [];
    const baseline: number[] = [];
    const random = seeded(77);
    const top = hudHeight + gap + pillHeight + gap;
    for (let count = 2; count <= 10; count++) {
        for (let seed = 1; seed <= 23; seed++) {
            const game = fresh(count, seed * 10 + count);
            // Everyone Huddled On The Left, So A Chair Can Land Near Them Or Far Across The Board
            const runners = Object.fromEntries(game.slots.map((slot) => [slot, { x: 300 + (slot % 4) * 60, y: 420 + Math.floor(slot / 4) * 80 }]));
            simulate(game, goAt, game.stopAt - stopLead + frame, () => runners);
            const chairs = game.chairs;
            if (chairs.length !== Math.max(1, count - Math.ceil(count / 4))) wrong++;
            if (chairs.some((chair, index) => chairs.slice(index + 1).some((other) => apart(chair, other) < chairGap))) wrong++;
            if (chairs.some((chair) => chair.x - chairRadius < edge || chair.x + chairRadius > boardWidth - edge || chair.y - chairRadius < top || chair.y + chairRadius > boardHeight - hudHeight)) wrong++;
            const nearest = (spot: Point) => Math.min(...Object.values(runners).map((runner) => apart(runner, spot)));
            near.push(...chairs.map(nearest));
            baseline.push(...chairs.map(() => nearest({ x: between(random, edge + chairRadius, boardWidth - edge - chairRadius), y: between(random, top + chairRadius, boardHeight - hudHeight - chairRadius) })));
        }
    }
    check("a chair for all but a quarter of the players still in, two fewer from 5, three from 9, 200 px apart, clear of the pills", wrong === 0 && [4, 5, 8, 9, 10].map(outOf).join() === "1,2,2,3,3", `${wrong} wrong`);
    check("chairs land near and far, never under a runner", near.length >= 200 && near.some((distance) => distance < 400) && near.some((distance) => distance > 800) && Math.min(...near) >= chairClear, `${near.length} chairs, nearest runner ${Math.min(...near).toFixed(0)} to ${Math.max(...near).toFixed(0)} px, mean ${average(near).toFixed(0)} against ${average(baseline).toFixed(0)} at random`);
};

const seatChecks = (check: Check) => {
    // The First Touch Sits, Snapped On And Frozen There
    const seating = fresh(3, 3);
    simulate(seating, goAt, seating.stopAt, () => idle(3));
    const [chair] = seating.chairs;
    const seated = simulate(seating, seating.stopAt, seating.stopAt + claimFor + frame * 2, () => idle(3, { 0: { x: chair.x + 50, y: chair.y } }));
    const snap = seated.find((effect) => effect.kind === "snap");
    const seatView = MusicalChairs.view(seating, seating.stopAt + 200);
    check(
        "the first runner to touch a free chair takes it, snapped on and frozen there",
        chair.slot === 0 && snap?.slot === 0 && snap.x === chair.x && snap.y === chair.y && seated.some((effect) => effect.name === "seat" && effect.slot === 0) && MusicalChairs.control(seatView, 0, 0).frozen === true && !MusicalChairs.control(seatView, 1, 0).frozen,
    );

    // Earliest By What Each Saw, Lag 100 Ms At Most
    const raced = (lags: Lags, firstAt: number, secondAt: number) => {
        const race = fresh(3, 4);
        simulate(race, goAt, race.stopAt, () => idle(3));
        const [target] = race.chairs;
        const stopAt = race.stopAt;
        simulate(race, stopAt, stopAt + 1000, (now) => idle(3, { ...(now >= stopAt + firstAt ? { 0: target } : {}), ...(now >= stopAt + secondAt ? { 1: target } : {}) }), lags);
        return target.slot;
    };
    const farFirst = raced({ 0: 0, 1: 100 }, 500, 550);
    const farLate = raced({ 0: 0, 1: 100 }, 500, 650);
    const capped = raced({ 0: 100, 1: 300 }, 500, 560);
    check("a touch counts when that player saw it: the far friend who got there first sits", farFirst === 1 && farLate === 0, `${farFirst} then ${farLate}`);
    check("lag counts 150 ms at most", capped === 0);

    // Every Chair Taken: Those Without One Are Out
    const full = fresh(3, 5);
    simulate(full, goAt, full.stopAt, () => idle(3));
    const [first, second] = full.chairs;
    const sat = { 0: first, 1: second };
    const judged = simulate(full, full.stopAt, full.stopAt + 400, () => idle(3, sat));
    const marks = MusicalChairs.marks(full);
    check(
        "once every chair is taken, those without one are out, ghosts with an out sound",
        full.out.join() === "2" && full.judgedAt !== null && full.judgedAt < full.stopAt + 400 && judged.filter((effect) => effect.name === "out").map((effect) => effect.slot).join() === "2" && marks[2]?.ghost === true && !marks[0] && !marks[1],
    );
    check(
        "going out scores the rivals already out, those still in count them live",
        MusicalChairs.standings(full)
            .map((standing) => standing.score)
            .join() === "1,1,0" && MusicalChairs.scoreOf(MusicalChairs.view(full, full.stopAt + 400), 0) === "1",
    );

    // Chairs Go, The Music Starts Again, Outs Stay Ghosts
    const judgedAt = full.judgedAt ?? 0;
    simulate(full, full.stopAt + 400, judgedAt + outFor + frame, () => idle(3, sat));
    const again = MusicalChairs.view(full, judgedAt + outFor + frame);
    check("then the chairs go and the music starts again, the out stay ghosts", full.chairs.length === 0 && again.music && full.out.join() === "2" && full.round === 1 && !MusicalChairs.control(again, 0, 0).frozen);

    // One Left Wins The Round, Then Everyone Is Back
    simulate(full, judgedAt + outFor + frame, full.stopAt, () => idle(3, sat));
    simulate(full, full.stopAt, full.stopAt + frame, () => idle(3));
    const [only] = full.chairs;
    const won = simulate(full, full.stopAt + frame, full.stopAt + 400, () => idle(3, { 0: only }));
    const scores = MusicalChairs.standings(full)
        .map((standing) => standing.score)
        .join();
    check("the set has one chair for the two still in, the last one left wins the round", full.chairs.length === 1 && full.roundOver && full.winner === 0 && full.out.join() === "2,1" && scores === "2,1,0" && won.some((effect) => effect.name === "out" && effect.slot === 1), scores);
    simulate(full, full.stopAt + 400, (full.nextAt ?? 0) + frame, () => idle(3));
    check("then everyone is back for another round, the points kept", full.round === 2 && full.out.length === 0 && JSON.stringify(full.points) === '{"0":2,"1":1,"2":0}' && MusicalChairs.view(full, (full.nextAt ?? full.musicAt) + frame).music, JSON.stringify(full.points));

    // Seats Close 5 S After The Stop, Lag Counted
    const deadline = (lag: number, arrive: number) => {
        const late = fresh(3, 6);
        simulate(late, goAt, late.stopAt, () => idle(3));
        const [early, last] = late.chairs;
        simulate(late, late.stopAt, late.stopAt + chairsFor + 600, (now) => idle(3, { 0: early, ...(now >= late.stopAt + arrive ? { 1: last } : {}) }), { 1: lag });
        return late.out.join();
    };
    check("5 s after the chairs appeared nobody else sits, a far touch at the deadline still counts", deadline(100, chairsFor + 80) === "2" && deadline(0, chairsFor + 20) === "1,2", `${deadline(100, chairsFor + 80)} then ${deadline(0, chairsFor + 20)}`);

    // Away Players Get No Chair, Out At The Next Stop
    const sitting = fresh(4, 8);
    sitting.away = new Set([3]);
    simulate(sitting, goAt, sitting.stopAt, () => idle(3));
    const [left, right] = sitting.chairs;
    simulate(sitting, sitting.stopAt, sitting.stopAt + 400, () => idle(3, { 0: left, 1: right }));
    check("away players get no chair and are out at the next stop", sitting.chairs.length === 2 && [...sitting.out].sort().join() === "2,3");

    // Quick Sit: The Fastest Seat After The Chairs Appeared
    const quick = fresh(3, 9);
    simulate(quick, goAt, quick.stopAt, () => idle(3));
    const [seatA, seatB] = quick.chairs;
    simulate(quick, quick.stopAt, quick.stopAt + 1200, (now) => idle(3, { ...(now >= quick.stopAt + 300 ? { 0: seatA } : {}), ...(now >= quick.stopAt + 700 ? { 1: seatB } : {}) }), { 0: 60 });
    const award = MusicalChairs.award(quick);
    const entry = (slot: number) => award?.entries.find((candidate) => candidate.slot === slot);
    check("quick sit goes to the fastest seat after the chairs appeared, lowest wins", award?.title === "Quick Sit" && award.lowest && award.entries.length === 2 && Math.abs((entry(0)?.value ?? 0) - 240) < 1 && entry(0)?.text === "0.2s" && Math.abs((entry(1)?.value ?? 0) - 700) < 1 && !entry(2), JSON.stringify(award));
};

const gameChecks = (check: Check, fakeContext: () => FakeContext) => {
    // Two Players Get Several Rounds, It Ends Near 45 S
    const spans = new Map<number, number>();
    const pair = play(2, 11, (game) => spans.set(game.stopAt, game.stopAt - game.musicAt));
    const total = MusicalChairs.standings(pair).reduce((sum, standing) => sum + standing.score, 0);
    check("two players get several rounds, scored one point each", pair.round >= 4 && total === pair.round - 1 + (pair.out.length ? 1 : 0), `${pair.round} rounds, ${total} points`);
    const ends = [pair, ...[...Array(10).keys()].map((seed) => play(2, 12 + seed, (game) => spans.set(game.stopAt, game.stopAt - game.musicAt)))].map((game) => Math.round(game.endsAt - goAt));
    const hidden = [...spans].every(([stopAt, span]) => stopAt <= goAt + length - lastStopRoom && span >= musicFor[0] && span <= musicFor[1]);
    const ending = ends.every((end) => end <= length && end > length - lastStopRoom - musicFor[0] - frame) && ends.some((end) => end < length);
    check("every stop comes after 3 s of music and 2 s before the end, which comes once no set fits", hidden && ending, `ends ${ends.join(", ")} ms after go`);

    // A Quarter Still In Go Out A Set, Fewer Sit As Before
    let unfit = 0;
    const wins: number[] = [];
    for (let count = 2; count <= 10; count++) {
        for (let seed = 1; seed <= 5; seed++) {
            let placed: number | null = null;
            let won = Infinity;
            play(count, 50 + seed * 10 + count, (game, now) => {
                const left = game.slots.length - game.out.length;
                if (game.chairs.length && placed !== game.stopAt) {
                    placed = game.stopAt;
                    if (game.chairs.length !== Math.max(1, left - outOf(left))) unfit++;
                }
                if (game.winner !== null) won = Math.min(won, now - goAt);
            });
            if (count >= 8) wins.push(won);
        }
    }
    check("a quarter of those still in go out a set, so 8 to 10 bots win a round inside the 45 s, and fewer sit as before", unfit === 0 && wins.every((win) => win <= length), `${unfit} sets wrong, 8 to 10 bots won at ${wins.map((win) => (win / 1000).toFixed(1)).join(", ")} s`);

    // A Set Still Open At The End Is Judged Then
    const late = fresh(3, 31);
    late.stopAt = late.endsAt - lastStopRoom;
    late.musicAt = late.stopAt - musicFor[0];
    simulate(late, goAt, late.endsAt + frame, () => idle(3));
    check("a set still open at the end is judged then, no chair is out", late.judgedAt === late.endsAt && late.out.length === 3, `${late.judgedAt} ${JSON.stringify(late.out)}`);

    // Views Survive JSON, Every Phase Draws, 2 And 10 Players
    for (const count of [2, 10]) {
        const faults: string[] = [];
        const phases = new Set<string>();
        let drawn = 0;
        let largest = 0;
        const players = names.slice(0, count).map((name, slot) => ({ slot, name }));
        const crowd = play(count, 20 + count, (game, now, positions) => {
            if (Math.round((now - goAt) / frame) % 6) return;
            const view = MusicalChairs.view(game, now);
            const text = JSON.stringify(view);
            largest = Math.max(largest, text.length);
            if (!isDeepStrictEqual(view, JSON.parse(text))) faults.push(`view at ${Math.round(now)}`);
            phases.add(view.music ? "music" : view.judgedAt === null ? "chairs" : view.roundOver ? "round over" : "out");
            try {
                for (const lag of [0, 60]) {
                    const context = fakeContext();
                    MusicalChairs.draw(context, view, { now: now - lag, positions, you: 0, players });
                    drawn += context.calls.count;
                }
                for (const slot of game.slots) {
                    const control = MusicalChairs.control(view, slot, now);
                    if (control.mode !== "run" || !control.at) faults.push("control");
                    MusicalChairs.scoreOf(view, slot);
                }
                MusicalChairs.marks(game);
            } catch (error) {
                faults.push(error instanceof Error ? error.message : String(error));
            }
        });
        const places = new Set(MusicalChairs.standings(crowd).map((standing) => standing.score));
        check(`musical chairs views survive JSON and every phase draws for ${count} players`, !faults.length && drawn > 0 && (count === 2 ? ["music", "chairs", "round over"] : ["music", "chairs", "out"]).every((phase) => phases.has(phase)) && largest < 2000 && places.size > 1, faults.length ? [...new Set(faults)].slice(0, 3).join("; ") : `${[...phases].join(", ")}, view ${largest} bytes`);
    }
};

export async function run({ check, fakeContext }: Harness) {
    musicChecks(check);
    seatChecks(check);
    gameChecks(check, fakeContext);
}

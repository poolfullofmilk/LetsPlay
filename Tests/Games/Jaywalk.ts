// Jaywalk, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Lags, Point, Positions, Wall } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import Jaywalk, { type CarBody, type JaywalkGame, type JaywalkView, type Kerb, carHeight, carLengths, carsAt, gaps, kerbY, kerbs, laneCount, laneHeight, lanesOf, length, loop, pacedAt, quicken, reached, rewindMost, road, safeFor, speedGap, speeds, startSpan, stunFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/Jaywalk.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { type Runner, newRunner, runnerRadius, step, sweep, touches } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardWidth, popFor } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 4000;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const gameOf = (count: number, seed = 1): JaywalkGame => Jaywalk.start([...Array(count).keys()], seeded(seed), goAt);

const tickAt = (game: JaywalkGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    Jaywalk.tick(game, now, positions, lags, effects);
    return effects;
};

const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot}`] : [])).join();

// A Car Whole On Board In A Lane, And Middle
const carIn = (game: JaywalkGame, lane: number, now: number) => carsAt(game.lanes, goAt, now).find((car) => car.lane === lane && car.x > 100 && car.x + car.width < boardWidth - 100)!;
const middleOf = (car: CarBody): Point => ({ x: car.x + car.width / 2, y: car.y + car.height / 2 });

// Two Places On The Loop, However They Wrapped
const sameAlong = (first: number, second: number) => Math.min(Math.abs(first - second), loop - Math.abs(first - second)) < 1e-6;

const delayOf = (lags: Lags, slot: number) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), rewindMost);

// A Straight Run From Here, Stepped Ahead Like The Board
const clearRun = (game: JaywalkGame, runner: Runner, aim: Point, goal: Kerb, now: number, delay: number, walls?: Wall[]) => {
    const ghost = { ...runner };
    for (let time = now; time < now + 2000; time += frame) {
        step(ghost, aim, frame, time, { walls });
        if (carsAt(game.lanes, goAt, time - delay).some((car) => touches(ghost, runnerRadius + 2, car))) return false;
        if (goal === "top" ? ghost.y <= reached.top : ghost.y >= reached.bottom) return true;
    }
    return false;
};

// Even Slots Wait For A Clear Run, Odd Just Go
const play = (count: number, seed: number, lags: Lags = {}, watch?: (game: JaywalkGame, now: number, positions: Positions, effects: Effect[]) => void) => {
    const game = gameOf(count, seed);
    const random = seeded(seed + 500);
    const walls = Jaywalk.control(Jaywalk.view(game), 0).walls;
    const runners = game.slots.map((slot) => newRunner(game.starts[slot]));
    const aims = game.slots.map((slot): Point => ({ ...game.starts[slot] }));
    const running = game.slots.map(() => false);
    const waits = game.slots.map(() => goAt + between(random, 0, 600));
    let effects: Effect[] = [];
    for (let now = goAt; now < game.endsAt; now += frame) {
        // Last Tick's Knocks And Crossings, As The Board Applies Them
        for (const effect of effects) {
            if (effect.kind === "stun") runners[effect.slot].stunUntil = effect.until;
            if (effect.kind === "snap") Object.assign(runners[effect.slot], { x: effect.x, y: effect.y });
            if (effect.kind !== "snap" && !(effect.kind === "sound" && effect.name === "coin" && effect.slot !== undefined)) continue;
            const slot = effect.slot!;
            running[slot] = false;
            aims[slot] = { x: runners[slot].x, y: runners[slot].y };
            waits[slot] = now + between(random, 200, 800);
        }
        for (const [slot, runner] of runners.entries()) {
            const goal = game.goal[slot];
            const straight = { x: runner.x, y: kerbY[goal] };
            if (!running[slot] && now >= runner.stunUntil && (slot % 2 ? now >= waits[slot] : clearRun(game, runner, straight, goal, now, delayOf(lags, slot), walls))) {
                running[slot] = true;
                aims[slot] = straight;
            }
            // Waiting, They Walk Their Kerb For Another Look
            if (!running[slot] && Math.hypot(aims[slot].x - runner.x, aims[slot].y - runner.y) < 1) aims[slot] = { x: between(random, 200, boardWidth - 200), y: kerbY[goal === "top" ? "bottom" : "top"] };
            step(runner, aims[slot], frame, now, { walls });
        }
        const positions: Positions = Object.fromEntries(runners.map((runner, slot) => [slot, { x: runner.x, y: runner.y }]));
        effects = [];
        Jaywalk.tick(game, now, positions, lags, effects);
        watch?.(game, now, positions, effects);
    }
    return game;
};

const laneChecks = (check: Check) => {
    const laneFaults: string[] = [];
    const carFaults: string[] = [];
    const firsts = new Set<number>();
    for (let seed = 1; seed <= 200; seed++) {
        const lanes = lanesOf(seeded(seed));
        firsts.add(lanes[0].direction);
        if (lanes.length !== laneCount) laneFaults.push(`seed ${seed} has ${lanes.length} lanes`);
        for (const [index, lane] of lanes.entries()) {
            const before = lanes[index - 1];
            if (!Number.isInteger(lane.speed) || lane.speed < speeds[0] || lane.speed > speeds[1]) laneFaults.push(`seed ${seed} lane ${index} drives ${lane.speed}`);
            if (before && (Math.abs(lane.speed - before.speed) < speedGap || lane.direction !== -before.direction)) laneFaults.push(`seed ${seed} lane ${index} against its neighbour`);
            // Gaps Read Off The Loop, Each Nose To Next Tail
            const cars = [...lane.cars].sort((first, second) => first.offset - second.offset);
            const spaces = cars.map((car, place) => (cars[(place + 1) % cars.length].offset - car.offset - car.length + loop) % loop);
            if (cars.some((car) => !Number.isInteger(car.offset) || car.offset < 0 || car.offset >= loop || car.length < carLengths[0] || car.length > carLengths[1])) carFaults.push(`seed ${seed} lane ${index} cars ${JSON.stringify(cars)}`);
            if (spaces.some((space) => space < gaps[0] || space > gaps[1])) carFaults.push(`seed ${seed} lane ${index} gaps ${spaces.join()}`);
            if (sum(cars.map((car) => car.length)) + sum(spaces) !== loop) carFaults.push(`seed ${seed} lane ${index} does not close`);
        }
    }
    check("over 200 seeds six lanes drive 260 to 520 px/s, each 60 px/s from its neighbour and the other way, the first way from the seed", !laneFaults.length && firsts.size === 2 && speeds.join() === "260,520" && speedGap === 60 && laneCount === 6, laneFaults.slice(0, 3).join("; "));
    check("over 200 seeds every car is 130 to 280 px long, every gap 260 to 520 px, and the loop closes at 2880 px", !carFaults.length && carLengths.join() === "130,280" && gaps.join() === "260,520" && loop === 2880, carFaults.slice(0, 3).join("; "));
    check("the same seed draws the same road, another seed another", isDeepStrictEqual(lanesOf(seeded(7)), lanesOf(seeded(7))) && !isDeepStrictEqual(lanesOf(seeded(7)), lanesOf(seeded(8))) && isDeepStrictEqual(gameOf(4, 7).lanes, gameOf(4, 7).lanes));
};

const carChecks = (check: Check) => {
    const game = gameOf(4, 3);
    const lanes = game.lanes;
    const laneAt = (index: number, time: number) => carsAt(lanes, goAt, time).filter((car) => car.lane === index);

    // A Lane Is Back Where It Was After Its Loop
    let periodic = true;
    for (const [index, lane] of lanes.entries()) {
        const lap = loop / lane.speed;
        for (const time of [goAt - 3000, goAt - 1234.5]) if (!laneAt(index, time).every((car, place) => sameAlong(car.x, laneAt(index, time - lap * 1000)[place].x))) periodic = false;
        for (const played of [1000, 20000]) {
            const paced = pacedAt(goAt, goAt + played) + lap;
            const later = goAt + ((-1 + Math.sqrt(1 + 4 * quicken * paced)) / (2 * quicken)) * 1000;
            if (!laneAt(index, goAt + played).every((car, place) => sameAlong(car.x, laneAt(index, later)[place].x))) periodic = false;
        }
    }
    check("carsAt is periodic: a lane is back where it was once it has driven its 2880 px, before Go and after", periodic);

    // Each Frame A Car Moves Its Speed, Wrapping Off Board
    const jumps: string[] = [];
    let wraps = 0;
    let fastest = 0;
    for (let time = goAt - 4000; time < goAt + length; time += frame) {
        const here = carsAt(lanes, goAt, time);
        const next = carsAt(lanes, goAt, time + frame);
        for (const [place, car] of here.entries()) {
            const lane = lanes[car.lane];
            const moved = next[place].x - car.x;
            const due = lane.direction * lane.speed * (pacedAt(goAt, time + frame) - pacedAt(goAt, time));
            fastest = Math.max(fastest, (Math.abs(due) / lane.speed) * (1000 / frame));
            if (Math.abs(moved - due) < 1e-6) continue;
            const off = (body: CarBody) => body.x >= boardWidth || body.x + body.width <= 0;
            if (Math.abs(Math.abs(moved - due) - loop) < 1e-6 && off(car) && off(next[place])) wraps++;
            else jumps.push(`lane ${car.lane} car ${car.car} at ${Math.round(time)} moved ${moved.toFixed(1)}`);
        }
    }
    check("carsAt is continuous: frame to frame a car moves what its speed says, wrapping only off the board", !jumps.length && wraps > 20, jumps.length ? jumps.slice(0, 3).join("; ") : `${wraps} wraps`);

    const view = Jaywalk.view(game);
    const copy: JaywalkView = JSON.parse(JSON.stringify(view));
    const times = [goAt - 2500, goAt, goAt + 777.7, goAt + 30000, goAt + length];
    check("the cars are the same from a view that went through JSON", isDeepStrictEqual(copy, view) && times.every((time) => isDeepStrictEqual(carsAt(copy.lanes, copy.goAt, time), carsAt(lanes, goAt, time))));

    // Plain Before Go, A Third Faster By The End
    const paceAt = (time: number) => (pacedAt(goAt, time + 1) - pacedAt(goAt, time)) * 1000;
    const bodies = [goAt - 1000, goAt + 9000, goAt + 40000].flatMap((time) => carsAt(lanes, goAt, time));
    const ways = lanes.every((lane, index) => Math.sign(laneAt(index, goAt + 5001)[0].x - laneAt(index, goAt + 5000)[0].x) === lane.direction);
    check(
        "cars drive plain before Go and a third faster by the end, each body 72 px high in the middle of its lane",
        Math.abs(paceAt(goAt - 2000) - 1) < 1e-9 && Math.abs(paceAt(goAt + length) - 1.36) < 0.001 && Math.abs(fastest - 1.36) < 0.001 && ways && bodies.every((car) => car.height === carHeight && car.y === road.top + car.lane * laneHeight + (laneHeight - carHeight) / 2) && carHeight === 72 && laneHeight === 100,
        `${paceAt(goAt - 2000).toFixed(3)} then ${paceAt(goAt + length).toFixed(3)} times the lane's speed`,
    );
};

const startChecks = (check: Check) => {
    const pair = gameOf(2);
    const crowd = gameOf(10);
    const xs = crowd.slots.map((slot) => crowd.starts[slot].x);
    const even = xs.slice(1).every((x, index) => x - xs[index] === (startSpan[1] - startSpan[0]) / 10) && xs[0] - startSpan[0] === startSpan[1] - xs[9];
    const view = Jaywalk.view(crowd);
    const control = Jaywalk.control(view, 4);
    const floored = sweep({ x: 960, y: kerbY.bottom }, { x: 960, y: 1070 }, runnerRadius, control.walls);
    check(
        "runners start on the bottom kerb at y 930, spread evenly from x 360 to 1560, heading for the top, a wall under the kerb",
        pair.starts[0].x === 660 && pair.starts[1].x === 1260 && even && crowd.slots.every((slot) => crowd.starts[slot].y === 930 && view.goal[slot] === "top" && view.crossings[slot] === 0) && control.mode === "run" && control.at === crowd.starts[4] && control.walls === view.walls && Math.abs(floored.y - (kerbs.bottom - runnerRadius)) < 0.01 && kerbs.bottom === 1000,
        `${xs.join(", ")}, floor at ${floored.y.toFixed(0)}`,
    );
};

const hitChecks = (check: Check) => {
    // On A Car Going Up: Knocked Back To Bottom Kerb
    const now = goAt + 5000;
    const up = gameOf(2);
    const spot = middleOf(carIn(up, 5, now));
    const effects = tickAt(up, now, { 0: spot, 1: up.starts[1] });
    const stunned = effects.some((effect) => effect.kind === "stun" && effect.slot === 0 && effect.until === now + stunFor);
    const snapped = effects.some((effect) => effect.kind === "snap" && effect.slot === 0 && effect.x === Math.round(spot.x) && effect.y === kerbY.bottom);
    const starred = Jaywalk.marks(up, now + stunFor - 1)[0]?.stunned === true && Jaywalk.marks(up, now + stunFor)[0] === undefined && Jaywalk.marks(up, now)[1] === undefined;
    check("a runner on a car is knocked: one hit, stunned 600 ms under stars, snapped to the kerb they left at the same x, a boom on their page alone", up.hits[0] === 1 && up.hits[1] === 0 && effects.length === 3 && stunned && snapped && sounds(effects) === "boom 0" && starred && up.crossings[0] === 0 && up.goal[0] === "top" && stunFor === 600, JSON.stringify(effects));

    // Way Back: Kerb Left Is The Top One, Circle Counts
    const down = gameOf(1);
    down.goal[0] = "bottom";
    const back = tickAt(down, now, { 0: middleOf(carIn(down, 0, now)) });
    const edge = (clear: number) => {
        const side = gameOf(1);
        const beside = carIn(side, 2, now);
        tickAt(side, now, { 0: { x: beside.x - clear, y: beside.y + beside.height / 2 } });
        const kerb = gameOf(1);
        const under = carIn(kerb, 0, now);
        tickAt(kerb, now, { 0: { x: under.x + under.width / 2, y: under.y - clear } });
        return side.hits[0] + kerb.hits[0];
    };
    check("on the way back a knock snaps to the top kerb, and a runner's circle clear of a car by a pixel is not hit, beside it or on the kerb", back.some((effect) => effect.kind === "snap" && effect.y === kerbY.top) && kerbY.top === 170 && kerbY.bottom === 930 && edge(runnerRadius + 1) === 0 && edge(runnerRadius - 1) === 2, `${edge(runnerRadius + 1)} and ${edge(runnerRadius - 1)} hits`);

    // Safe For A Second From The Knock, Wherever They Stand
    const safe = gameOf(1);
    tickAt(safe, now, { 0: middleOf(carIn(safe, 3, now)) });
    const during = tickAt(safe, now + safeFor - 1, { 0: middleOf(carIn(safe, 3, now + safeFor - 1)) });
    const first = Jaywalk.view(safe).knocked[0];
    const after = tickAt(safe, now + safeFor, { 0: middleOf(carIn(safe, 3, now + safeFor)) });
    check("a knocked runner cannot be hit again for 1 s, then can", !during.length && first === now && safe.knocked[0] === now + safeFor && safe.hits[0] === 2 && sounds(after) === "boom 0" && safeFor === 1000, `knocked at ${first} and ${safe.knocked[0]}, ${safe.hits[0]} hits`);

    // Tail Was There 100 Ms Ago, Nose Only Now
    const lagged = (lags: Lags, side: "tail" | "nose" | "deep") => {
        const game = gameOf(2);
        const car = carIn(game, 4, now);
        const earlier = carsAt(game.lanes, goAt, now - rewindMost).find((body) => body.lane === car.lane && body.car === car.car)!;
        const way = game.lanes[4].direction;
        const moved = Math.abs(car.x - earlier.x);
        const tail = way === 1 ? car.x : car.x + car.width;
        const nose = way === 1 ? car.x + car.width : car.x;
        const x = side === "tail" ? tail - way * (runnerRadius + moved / 2) : side === "nose" ? nose + way * (runnerRadius - moved / 2) : nose + way * (runnerRadius - moved * 1.25);
        tickAt(game, now, { 0: game.starts[0], 1: { x, y: car.y + car.height / 2 } }, lags);
        tickAt(game, now, { 0: { x, y: car.y + car.height / 2 }, 1: game.starts[1] }, lags);
        return `${game.hits[0]}${game.hits[1]}`;
    };
    const far = { 0: 66, 1: 166 };
    check("a far friend is judged where the cars were 100 ms ago, the host where they are now", lagged(far, "tail") === "01" && lagged(far, "nose") === "10" && lagged({}, "tail") === "00" && lagged({}, "nose") === "11", `${lagged(far, "tail")} ${lagged(far, "nose")} ${lagged({}, "tail")} ${lagged({}, "nose")}`);
    check("the rewind stops at 100 ms, however far the friend", lagged(far, "deep") === "11" && lagged({ 0: 66, 1: 466 }, "deep") === "11" && lagged({ 0: 66, 1: 466 }, "tail") === "01" && rewindMost === 100, `${lagged({ 0: 66, 1: 466 }, "deep")} ${lagged({ 0: 66, 1: 466 }, "tail")}`);
};

const crossChecks = (check: Check) => {
    // Up To Top Kerb, Back To Bottom, Standing In Between
    const game = gameOf(2);
    const from = goAt + 1000;
    const at = (y: number, tick: number) => tickAt(game, from + tick * frame, { 0: { x: 700, y }, 1: game.starts[1] });
    const short = at(reached.top + 1, 0);
    const scored = at(reached.top, 1);
    const view = Jaywalk.view(game);
    const first = !short.length && sounds(scored) === "coin 0" && scored.length === 1 && game.crossings[0] === 1 && view.goal[0] === "bottom" && view.goal[1] === "top" && isDeepStrictEqual(view.scored, [{ slot: 0, x: 700, y: reached.top, at: Math.round(from + frame) }]) && Jaywalk.scoreOf(view, 0) === "1";
    let standing = 0;
    for (let tick = 2; tick < 62; tick++) standing += at(kerbY.top, tick).length;
    const popped = !Jaywalk.view(game).scored.length && popFor < 60 * frame;
    const almost = at(reached.bottom - 1, 62);
    const home = at(reached.bottom, 63);
    for (let tick = 64; tick < 124; tick++) standing += at(kerbY.bottom, tick).length;
    check("reaching the top kerb at y 234 scores 1 with a coin to them alone and turns them round, y 866 on the way back scores again, standing on a kerb scores nothing more", first && !standing && popped && !almost.length && sounds(home) === "coin 0" && game.crossings[0] === 2 && game.goal[0] === "top" && game.crossings[1] === 0 && reached.top === 234 && reached.bottom === 866, `${game.crossings[0]} crossings, ${standing} effects while standing`);

    // Away: Not Hit By A Car, Not Scored
    const now = goAt + 5000;
    const away = gameOf(2);
    away.away = new Set([1]);
    const onCar = tickAt(away, now, { 0: away.starts[0], 1: middleOf(carIn(away, 2, now)) });
    const onKerb = tickAt(away, now + frame, { 0: away.starts[0], 1: { x: 900, y: kerbY.top } });
    const ignored = !onCar.length && !onKerb.length && away.hits[1] === 0 && away.crossings[1] === 0 && away.goal[1] === "top";
    away.away = new Set();
    const back = tickAt(away, now + frame * 2, { 0: away.starts[0], 1: { x: 900, y: kerbY.top } });
    check("an Away runner is neither hit nor scored, back they count again", ignored && sounds(back) === "coin 1" && away.crossings[1] === 1);
};

const roundChecks = (check: Check) => {
    // Ranked By Crossings, Speed Bump To Most Hits, Leaver Dropped
    const ranked = gameOf(4, 5);
    Object.assign(ranked.crossings, { 0: 3, 1: 5, 2: 3, 3: 1 });
    Object.assign(ranked.hits, { 0: 2, 1: 0, 2: 1, 3: 0 });
    const award = Jaywalk.award(ranked);
    const view = Jaywalk.view(ranked);
    const texts = ranked.slots.map((slot) => Jaywalk.resultOf(ranked, slot)).join();
    const scores = Jaywalk.standings(ranked).map((standing) => standing.score).join();
    ranked.slots = [0, 2, 3];
    const left = tickAt(ranked, goAt + 5000, { 1: middleOf(carIn(ranked, 2, goAt + 5000)) });
    check(
        "ranked by crossings, ties sharing, Speed Bump to the most hits, a leaver out of both",
        scores === "3,5,3,1" && texts === "3 Crossings,5 Crossings,3 Crossings,1 Crossing" && Jaywalk.scoreOf(view, 1) === "5" && award.title === "Speed Bump" && !award.lowest && award.lines.join("|") === "The traffic barely noticed|Looked the wrong way, every time" && award.entries.map((entry) => `${entry.slot} ${entry.value} ${entry.text}`).join() === "0 2 2 Hits,2 1 1 Hit" && !left.length && Jaywalk.standings(ranked).map((standing) => standing.slot).join() === "0,2,3",
        `${scores}; ${texts}`,
    );

    const timed = gameOf(2);
    check(
        "jaywalk runs 45 s from Go on the arcade loop, a runner game with its rule in 70 letters",
        timed.endsAt === goAt + length && length === 45000 && !Jaywalk.done(timed, timed.endsAt - 1) && Jaywalk.done(timed, timed.endsAt) && Jaywalk.id === "jaywalk" && Jaywalk.title === "Jaywalk" && Jaywalk.rule === "Cross the road and back, a car knocks you back to the kerb" && Jaywalk.rule.length <= 70 && Jaywalk.blurb === "Dash across the traffic" && Jaywalk.track === "arcade" && Jaywalk.mouse === "run" && !("level" in Jaywalk),
    );
};

const wholeChecks = (check: Check, fakeContext: () => FakeContext) => {
    for (const count of [2, 10]) {
        const faults: string[] = [];
        const seen = { warm: 0, pops: 0, shields: 0, stunned: 0, down: 0 };
        const players = names.slice(0, count).map((name, slot) => ({ slot, name }));
        const lags = { 0: 66, 1: 90, 2: 150, 3: 400 };
        let largest = 0;
        let calls = 0;
        let changes = 0;
        let last = "";
        let index = 0;
        const drawAt = (game: JaywalkGame, now: number, positions: Positions) => {
            const view = Jaywalk.view(game);
            const marks = Jaywalk.marks(game, now);
            const text = JSON.stringify(view);
            largest = Math.max(largest, text.length);
            if (!isDeepStrictEqual(view, JSON.parse(text)) || !isDeepStrictEqual(marks, JSON.parse(JSON.stringify(marks)))) faults.push(`view at ${now.toFixed(0)}`);
            if (now < goAt) seen.warm++;
            if (view.scored.length) seen.pops++;
            if (Object.values(view.knocked).some((knocked) => knocked !== undefined && now < knocked + safeFor)) seen.shields++;
            if (Object.keys(marks).length) seen.stunned++;
            if (Object.values(view.goal).includes("bottom")) seen.down++;
            // The Host, A Friend, The Last Seat And Someone Watching
            for (const you of [0, 1, count - 1, 11]) {
                const context = fakeContext();
                Jaywalk.draw(context, view, { now: now - (you ? 40 : 0), positions, you, players });
                calls += context.calls.count;
                if (Jaywalk.control(view, you).mode !== "run" || Jaywalk.scoreOf(view, you) !== String(game.crossings[you] ?? 0)) faults.push(`control or score at ${now.toFixed(0)}`);
            }
        };
        let game = gameOf(count, 12);
        try {
            drawAt(game, goAt - 2000, game.starts);
            game = play(count, 12, lags, (running, now, positions, effects) => {
                const text = JSON.stringify(Jaywalk.view(running));
                if (text !== last) changes++;
                last = text;
                if (index++ % 20 === 0 || effects.length) drawAt(running, now, positions);
            });
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
        }
        const total = (bySlot: { [slot: number]: number }) => sum(game.slots.map((slot) => bySlot[slot]));
        const again = play(count, 12, lags);
        const careful = game.slots.filter((slot) => slot % 2 === 0);
        const reckless = game.slots.filter((slot) => slot % 2 === 1);
        check(
            `a whole game with ${count} bots ticks, views and draws on four pages in every phase, the view surviving JSON under 8,000 bytes, ending at 45 s`,
            !faults.length && largest < 8000 && calls > 0 && Object.values(seen).every((times) => times > 0) && Jaywalk.done(game, goAt + length) && isDeepStrictEqual(Jaywalk.view(again), Jaywalk.view(game)) && isDeepStrictEqual(again.hits, game.hits),
            faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, ${JSON.stringify(seen)}`,
        );
        check(
            `with ${count} bots those who wait for a clear run cross and are never knocked, those who just go are, and the view only changes on a crossing or a knock`,
            careful.every((slot) => game.hits[slot] === 0 && game.crossings[slot] >= 3) && reckless.every((slot) => game.hits[slot] > 0) && changes <= total(game.crossings) * 2 + total(game.hits) + 1,
            `careful ${careful.map((slot) => game.crossings[slot]).join(", ")} crossings; reckless ${reckless.map((slot) => `${game.crossings[slot]} with ${game.hits[slot]} hits`).join(", ")}; ${changes} view changes`,
        );
    }
};

export async function run({ check, fakeContext }: Harness) {
    laneChecks(check);
    carChecks(check);
    startChecks(check);
    hitChecks(check);
    crossChecks(check);
    roundChecks(check);
    wholeChecks(check, fakeContext);
}

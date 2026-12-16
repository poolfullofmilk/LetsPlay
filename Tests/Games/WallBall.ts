// Wall Ball, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import WallBall, {
    type Ball,
    type Leg,
    type Side,
    type WallBallGame,
    arenaOf,
    ballAt,
    ballRadius,
    cornerClear,
    endRest,
    judgeMost,
    launchAfter,
    launchNeeds,
    launchSpeed,
    lead,
    leastPaddle,
    leastRise,
    length,
    mostLegs,
    mostSpeed,
    mostTurn,
    paddleOf,
    paddleShare,
    quicken,
    relaunchAfter,
    seeBall,
    serve,
    sinkFor,
    shareAt,
    sidesOf,
    startLives,
} from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/WallBall.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardWidth } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

type Timed = Effect & { now: number };

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed = 1): WallBallGame => WallBall.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const speedOf = (leg: Leg) => Math.hypot(leg.speedX, leg.speedY);

// Each Sound As Its Name, Whose Page And When
const soundsOf = (effects: readonly Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [[effect.name, effect.slot, effect.at]] : []));

// Only Balls A Check Serves Fly, And After A Goal
const quietGame = (count: number, seed = 1) => {
    const game = gameOf(count, seed);
    game.launched = launchAfter.length;
    return game;
};

// A Spot Along A Side From Its First Corner, Inward
const spotBy = (side: Side, along: number, inward = 0): Point => ({ x: side.x + side.alongX * along + side.inX * inward, y: side.y + side.alongY * along + side.inY * inward });
const alongOf = (side: Side, spot: Point) => (spot.x - side.x) * side.alongX + (spot.y - side.y) * side.alongY;
const depthOf = (side: Side, spot: Point) => (spot.x - side.x) * side.inX + (spot.y - side.y) * side.inY;

// A Leg's Way As An Angle, Positive Clockwise
const wayOf = (side: Side, leg: Leg, sign: 1 | -1) => Math.atan2(leg.speedX * side.alongX + leg.speedY * side.alongY, sign * (leg.speedX * side.inX + leg.speedY * side.inY));

// A Ball From The Middle To A Side Spot
const serveAt = (game: WallBallGame, side: number, along: number, at: number): Ball => {
    const aim = spotBy(game.sides[side], along);
    return serve(game, game.centre, Math.atan2(aim.y - game.centre.y, aim.x - game.centre.x), at);
};

// Ticks The Host At 60 Hz, Keeping Every Effect
const simulate = (game: WallBallGame, from: number, to: number, positionsAt: (now: number) => Positions = () => ({}), lags: Lags = {}) => {
    const effects: Timed[] = [];
    let now = from;
    for (; now < to; now += frame) {
        const pushed: Effect[] = [];
        WallBall.tick(game, now, positionsAt(now), lags, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
    }
    return { effects, now };
};

// Each Defender's Pointer Goes Under The Next Ball, Or Clear
const botsOf = (game: WallBallGame, seed: number, missShare: number) => {
    const random = seeded(seed);
    const plans = new Map<string, number>();
    return (): Positions =>
        Object.fromEntries(
            game.slots.map((slot) => {
                const index = game.owners.indexOf(slot);
                const side = game.sides[index];
                if (!side) return [slot, game.centre];
                const ball = game.balls.filter((each) => each.goneAt === null && each.holdAt !== null && each.side === index).sort((first, second) => first.until - second.until)[0];
                if (!ball) return [slot, spotBy(side, side.length / 2)];
                const hit = alongOf(side, ballAt(ball, ball.until));
                const key = `${slot} ${ball.id} ${ball.until}`;
                const { half } = paddleOf(side, undefined);
                const small = paddleOf(side, undefined, shareAt(game.goAt, ball.until)).half;
                // A Miss Stands Clear, A Save Within The Paddle
                if (!plans.has(key)) plans.set(key, random() < missShare ? (hit < side.length / 2 ? 1 : -1) * (half + ballRadius + 30) : between(random, -0.7, 0.7) * small);
                return [slot, spotBy(side, hit + plans.get(key)!)];
            }),
        );
};

const arenaChecks = (check: Check) => {
    const faults: string[] = [];
    for (let players = 2; players <= 10; players++) {
        const arena = arenaOf(players);
        const sides = sidesOf(arena);
        const count = players === 2 ? 4 : players;
        const middle = { x: arena.reduce((sum, corner) => sum + corner.x, 0) / arena.length, y: arena.reduce((sum, corner) => sum + corner.y, 0) / arena.length };
        const lengths = sides.map((side) => side.length);
        const depths = sides.map((side) => depthOf(side, middle));
        const flatTop = arena[0].y === 105 && arena[1].y === 105 && arena[0].x < arena[1].x && Math.abs(arena[0].x + arena[1].x - boardWidth) < 0.02;
        const lowest = arena.filter((corner) => corner.y === 985).length;
        const inside = arena.every((corner) => corner.y >= 105 && corner.y <= 985 && corner.x >= 0 && corner.x <= boardWidth);
        // Clockwise And Regular: Every Side Alike, Way In Toward Middle
        const regular = Math.max(...lengths) - Math.min(...lengths) < 0.05 && Math.max(...depths) - Math.min(...depths) < 0.05 && Math.min(...depths) > 0;
        const sized = count % 2 ? Math.abs(depths[0] - 880 / (1 + 1 / Math.cos(Math.PI / count))) < 0.02 : Math.abs(depths[0] - 440) < 0.02 && Math.abs(middle.y - 545) < 0.02;
        if (arena.length !== count || !flatTop || lowest !== (count % 2 ? 1 : 2) || !inside || !regular || !sized) faults.push(`${players} players: ${JSON.stringify(arena)}`);
    }
    check("the arena has a side a player and a square for two, flat on top, every corner between y 105 and 985", !faults.length, faults.slice(0, 1).join("; "));

    const pair = gameOf(2);
    const [, right, , left] = pair.sides;
    const sided = isDeepStrictEqual(pair.owners, [null, 1, null, 0]) && left.x === 520 && left.alongX === 0 && right.x === 1400 && right.alongX === 0;
    const crowd = gameOf(7);
    const ten = WallBall.start([3, 5, 6, 8, 9, 10, 11, 12, 13, 14], seeded(1), goAt);
    check("players take the sides in slot order, left and right for two with plain walls above and below", sided && isDeepStrictEqual(crowd.owners, slotsOf(7)) && isDeepStrictEqual(ten.owners, ten.slots) && isDeepStrictEqual(WallBall.view(crowd).arena, arenaOf(7)));
};

const paddleChecks = (check: Check) => {
    const [, side] = sidesOf(arenaOf(6));
    const half = side.length * paddleShare;
    const under = paddleOf(side, spotBy(side, 200, 310));
    const ends = [paddleOf(side, spotBy(side, -80, 40)), paddleOf(side, spotBy(side, side.length + 300, 40)), paddleOf(side, undefined)];
    const held = ends[0].middle === half && Math.abs(ends[1].middle - (side.length - half)) < 1e-9 && ends[2].middle === side.length / 2;
    const short = paddleOf({ ...side, length: 120 }, undefined);
    check("a paddle is 17% of its side each way, 44 px at least, under the pointer and whole on the side", paddleShare === 0.17 && Math.abs(under.half - half) < 1e-9 && Math.abs(under.middle - 200) < 1e-9 && held && short.half === leastPaddle && leastPaddle === 44, `half ${under.half.toFixed(1)} of ${side.length.toFixed(1)}`);
};

const launchChecks = (check: Check) => {
    const faults: string[] = [];
    let narrowest = Infinity;
    const aimed = new Set<number>();
    for (const players of [2, 5, 10]) {
        for (let seed = 1; seed <= 40; seed++) {
            const game = gameOf(players, seed);
            let seenAt = null;
            for (let now = goAt; now < goAt + 1100 && seenAt === null; now += frame) {
                WallBall.tick(game, now, {}, {}, []);
                if (Object.keys(WallBall.view(game).balls).length) seenAt = now;
            }
            const ball = WallBall.view(game).balls[0];
            const [leg] = ball?.legs ?? [];
            if (seenAt === null || !leg) {
                faults.push(`no ball, ${players} players seed ${seed}`);
                continue;
            }
            const ahead = leg.at - seenAt;
            const way = Math.atan2(leg.speedY, leg.speedX);
            // The Narrowest Angle Between The Launch And Any Corner
            const clear = Math.min(...game.arena.map((corner) => Math.abs(Math.atan2(Math.sin(way - Math.atan2(corner.y - game.centre.y, corner.x - game.centre.x)), Math.cos(way - Math.atan2(corner.y - game.centre.y, corner.x - game.centre.x))))));
            narrowest = Math.min(narrowest, clear);
            const side = game.balls[0].side;
            aimed.add(players * 100 + side);
            const fromMiddle = Math.hypot(leg.x - game.centre.x, leg.y - game.centre.y) < 0.02;
            if (leg.at !== goAt + launchAfter[0] || ahead > lead || ahead <= lead - frame * 2 || !fromMiddle || Math.abs(speedOf(leg) - launchSpeed) > 0.02 || game.owners[side] === null || ball.holdAt === null) faults.push(`${players} players seed ${seed}: ${JSON.stringify(ball)}`);
        }
    }
    const clear = narrowest >= cornerClear - 1e-3 && cornerClear === 0.3;
    check("the first ball reaches the view 150 ms before it leaves the middle 1 s after go, at 430 px/s toward a guarded side, 0.3 rad clear of every corner", !faults.length && clear && launchSpeed === 430 && lead === 150 && aimed.size > 12, faults.length ? faults[0] : `${narrowest.toFixed(4)} rad clear at least`);

    // The Scheduled Launches Made In Time, Goal Ball Left Out
    const launchedBy = (players: number, change: (game: WallBallGame, now: number) => void = () => {}) => {
        const game = gameOf(players, players + 3);
        const bots = botsOf(game, 1, 0);
        const times = new Map<string, number>();
        for (let now = goAt; now < goAt + 31000; now += frame) {
            change(game, now);
            WallBall.tick(game, now, bots(), {}, []);
            for (const [id, ball] of Object.entries(WallBall.view(game).balls)) if (!times.has(id)) times.set(id, ball.legs[0].at - goAt);
        }
        return [...times.values()].filter((time) => launchAfter.includes(time)).join();
    };
    const whole = [2, 3, 4, 6, 7, 10].map((players) => launchedBy(players));
    const scheduled = isDeepStrictEqual(whole, ["1000,10000", "1000,10000", "1000,10000,20000", "1000,10000,20000", "1000,10000,20000,30000", "1000,10000,20000,30000"]);
    // One Of Four Out Early, One Of Seven Away Later
    const fewer = launchedBy(4, (game) => Object.assign(game.out, { 3: goAt + 5000 }));
    const absent = launchedBy(7, (game, now) => (game.away = new Set(now > goAt + 25000 ? [6] : [])));
    check("a second ball comes at 10 s, a third at 20 s with 4 still in, a fourth at 30 s with 7", scheduled && fewer === "1000,10000" && absent === "1000,10000,20000" && isDeepStrictEqual(launchNeeds, [0, 0, 4, 7]), `${whole.join(" | ")} | ${fewer} | ${absent}`);
};

// Everyone Away Makes Every Side A Plain Wall
const plainChecks = (check: Check) => {
    const faults: string[] = [];
    let bounces = 0;
    let longest = 0;
    for (const players of [2, 3, 5, 6, 10]) {
        for (let seed = 1; seed <= 3; seed++) {
            const game = gameOf(players, seed);
            game.away = new Set(game.slots);
            const last = new Map<string, Point>();
            const known = new Set<string>();
            for (let now = goAt; now < goAt + length; now += frame) {
                WallBall.tick(game, now, {}, {}, []);
                for (const [id, ball] of Object.entries(WallBall.view(game).balls)) {
                    const spot = ballAt(ball, now);
                    const depth = Math.min(...game.sides.map((side) => depthOf(side, spot)));
                    const before = last.get(id);
                    longest = Math.max(longest, ball.legs.length);
                    if (depth < ballRadius - 0.05) faults.push(`${players} players seed ${seed}: ${(ballRadius - depth).toFixed(2)} px out at ${now.toFixed(0)}`);
                    if (before && Math.hypot(spot.x - before.x, spot.y - before.y) > (launchSpeed * frame) / 1000 + 0.5) faults.push(`a jump at ${now.toFixed(0)}`);
                    if (ball.holdAt !== null || ball.goneAt !== null || ball.legs.length > mostLegs) faults.push(`held or too long at ${now.toFixed(0)}`);
                    last.set(id, spot);
                    ball.legs.forEach((leg, index) => {
                        const key = `${id} ${leg.at} ${leg.speedX} ${leg.speedY}`;
                        if (known.has(key)) return;
                        known.add(key);
                        if (Math.abs(speedOf(leg) - launchSpeed) > 0.02 || (index > 0 && leg.at < ball.legs[index - 1].at)) faults.push(`speed or order at ${now.toFixed(0)}`);
                        // A Mirror Off A Wall: Way Along Kept, In Turned
                        const walls = game.sides.filter((side) => Math.abs(depthOf(side, leg) - ballRadius) < 1);
                        const from = ball.legs[index - 1];
                        if (!from || !walls.length) return;
                        bounces++;
                        if (!walls.some((wall) => Math.abs(wayOf(wall, from, -1) - wayOf(wall, leg, 1)) < 0.001)) faults.push(`no mirror at ${now.toFixed(0)}`);
                    });
                }
            }
            if (game.balls.length !== 2) faults.push(`${game.balls.length} balls`);
        }
    }
    check("a ball chained off plain walls for 60 s mirrors at each, keeps its speed and never leaves the arena, 8 legs ahead at most", !faults.length && bounces > 400 && longest === mostLegs && mostLegs === 8, faults.length ? [...new Set(faults)].slice(0, 2).join("; ") : `${bounces} bounces`);
};

// How Far From A Paddle's Middle A Ball Is Saved
const reach = paddleOf(sidesOf(arenaOf(4))[2], undefined).half + ballRadius;

// A Ball Served At A Side's Middle, Hit Along It
const served = (off: number | null, lags: Lags = {}, pointerAt: ((now: number, under: Point, clear: Point) => Point) | null = null, slot = 2) => {
    const game = quietGame(4, 3);
    const side = game.sides[slot];
    const ball = serveAt(game, slot, side.length / 2, goAt + 100);
    WallBall.tick(game, goAt, {}, lags, []);
    const hitAt = ball.until;
    const hit = ballAt(ball, hitAt);
    const before = WallBall.view(game).balls[ball.id];
    const incoming = ball.legs[0];
    const under = spotBy(side, alongOf(side, hit));
    const clear = spotBy(side, alongOf(side, hit) + reach + 40);
    const positionsAt = (now: number): Positions => ({ [slot]: pointerAt ? pointerAt(now, under, clear) : off === null ? undefined : spotBy(side, alongOf(side, hit) - off) });
    const { effects } = simulate(game, goAt + frame, hitAt + 400, positionsAt, lags);
    return { game, side, ball, hitAt, hit, before, incoming, effects, after: WallBall.view(game).balls[ball.id] };
};

const holdChecks = (check: Check) => {
    const { game, side, ball, hitAt, hit, before, incoming, after } = served(0);
    // Straight In From Middle: The Way To The Wall
    const expected = goAt + 100 + ((depthOf(side, game.centre) - ballRadius) / launchSpeed) * 1000;
    const onSide = depthOf(side, hit) - ballRadius;
    const waits = [hitAt, hitAt + 60, hitAt + 5000].every((time) => isDeepStrictEqual(ballAt(before, time), hit));
    check("a ball meets a guarded side at the moment its leg says and the host has it wait there to be judged", before.holdAt === hitAt && before.legs.length === 1 && Math.abs(hitAt - expected) < 1.5 && onSide > -0.02 && onSide < 0.9 && waits && speedOf(incoming) > 0, `${(hitAt - expected).toFixed(2)} ms off, ${onSide.toFixed(2)} px short`);

    const next = after.legs[1];
    const leaves = Math.hypot(ballAt(after, hitAt + 100).x - hit.x, ballAt(after, hitAt + 100).y - hit.y);
    check("a saved ball leaves the moment it touched, from where it hit, its way in kept", after.legs.length >= 2 && isDeepStrictEqual(after.legs[0], incoming) && next.at === hitAt && Math.abs(leaves - (speedOf(next) * 100) / 1000) < 0.05 && ball.goneAt === null, `${leaves.toFixed(2)} px after 100 ms`);
};

// What A Page Draws Before And After The Host's Word
const sightChecks = (check: Check) => {
    const seenWith = (off: number) => {
        const { game, side, hitAt, before, after } = served(off);
        const view = WallBall.view(game);
        const positions = { 2: spotBy(side, alongOf(side, ballAt(before, hitAt)) - off) };
        const at = (ball: typeof before, now: number) => seeBall(view, `sight ${off}`, ball, game.sides, { now, positions, you: 2 });
        at(before, hitAt - 5);
        return { guess: at(before, hitAt + 60), truth: at(after, hitAt + 61), after, hitAt };
    };
    const saved = seenWith(reach / 2);
    const guessed = ballAt(saved.guess, saved.hitAt + 60);
    const real = ballAt(saved.after, saved.hitAt + 60);
    const missed = seenWith(reach + 30);
    const alike = Math.hypot(guessed.x - real.x, guessed.y - real.y) < 0.1 && Math.hypot(saved.truth.off.x, saved.truth.off.y) < 0.1;
    check("a page bounces a ball or lets it in at once by the paddle it sees, and the host's word changes nothing it had right", alike && saved.guess.legs.length === 2 && missed.guess.goneAt === missed.hitAt && missed.truth.goneAt === missed.hitAt, JSON.stringify([guessed, real, saved.truth.off]));
};

const saveChecks = (check: Check) => {
    const { game, side, hitAt, incoming, after, effects } = served(0);
    const next = after.legs[1];
    const rise = Math.asin((next.speedX * side.inX + next.speedY * side.inY) / speedOf(next));
    const heard = isDeepStrictEqual(soundsOf(effects), [["hit", 2, hitAt]]);
    check("a paddle under the hit saves: the ball leaves inward 5% faster, its defender hears it and the save counts", game.saves[2] === 1 && game.lives[2] === startLives && Math.abs(speedOf(next) - launchSpeed * quicken) < 0.02 && quicken === 1.05 && rise > leastRise && Math.abs(wayOf(side, next, 1) - wayOf(side, incoming, -1)) < 0.001 && heard, `${speedOf(next).toFixed(2)} px/s, ${rise.toFixed(2)} rad off the side`);

    // The Hit Half Way And All The Way Along
    const shares = [0.5, -0.5, 0.99, -0.99];
    const turns = shares.map((share) => {
        const turned = served(share * reach);
        return wayOf(turned.side, turned.after.legs[1], 1) - wayOf(turned.side, turned.incoming, -1);
    });
    const turned = turns.every((turn, index) => Math.abs(turn - mostTurn * shares[index]) < 0.002);
    check("a save turns the ball up to 0.6 rad toward the end of the paddle it hit, in proportion", turned && mostTurn === 0.6, turns.map((turn) => turn.toFixed(3)).join(", "));

    // A Shallow Ball Along Side 2, Its Defender Under It
    const shallow = quietGame(4, 3);
    const wall = shallow.sides[2];
    const from = spotBy(wall, 80, 60);
    const toward = spotBy(wall, wall.length - 200, ballRadius);
    const skim = serve(shallow, from, Math.atan2(toward.y - from.y, toward.x - from.x), goAt + 100);
    skim.speed = 800;
    simulate(shallow, goAt, skim.until + 300, () => ({ 2: toward }));
    const left = skim.legs[1];
    const least = Math.asin((left.speedX * wall.inX + left.speedY * wall.inY) / speedOf(left));
    check("a saved ball never leaves flatter than 0.26 rad to the side, nor faster than 820 px/s", shallow.saves[2] === 1 && Math.abs(least - leastRise) < 0.001 && leastRise === 0.26 && Math.abs(speedOf(left) - mostSpeed) < 0.02 && mostSpeed === 820, `${least.toFixed(3)} rad at ${speedOf(left).toFixed(1)} px/s`);
};

const goalChecks = (check: Check) => {
    // The Paddle's End A Pixel Short Of The Ball
    const missed = served(reach + 1);
    const edged = served(reach - 1);
    const { game, ball, hitAt, hit, effects } = missed;
    const sounds = soundsOf(effects);
    const heard = isDeepStrictEqual(sounds, [["boom", 2, hitAt]]);
    const view = WallBall.view(game);
    const shown = WallBall.scoreOf(view, 2, hitAt - 1) === "3 Lives" && WallBall.scoreOf(view, 2, hitAt) === "2 Lives" && WallBall.scoreOf(view, 1, hitAt) === "3 Lives";
    const sinks = ball.goneAt === hitAt && ball.holdAt === hitAt && isDeepStrictEqual(ballAt(ball, hitAt + 150), hit) && view.goals[2] === hitAt;
    check("a paddle away from the hit concedes: a life gone as the ball crosses the line, a boom to its defender", game.lives[2] === startLives - 1 && game.saves[2] === 0 && edged.game.saves[2] === 1 && edged.game.lives[2] === startLives && heard && sinks && shown && Math.abs(reach - 163.6) < 0.01, JSON.stringify(sounds));

    // A New Ball After The Old One Sank
    const sides = new Set<number>();
    const faults: string[] = [];
    for (let seed = 1; seed <= 30; seed++) {
        const again = quietGame(4, seed);
        const first = serveAt(again, 2, 40, goAt + 100);
        let seenAt = null;
        let goneBy = null;
        for (let now = goAt; now < goAt + 3000; now += frame) {
            WallBall.tick(again, now, {}, {}, []);
            const balls = WallBall.view(again).balls;
            if (seenAt === null && balls[1]) seenAt = now;
            if (goneBy === null && first.goneAt !== null && !balls[0]) goneBy = now;
        }
        const [second] = again.balls.filter((each) => each.id === 1);
        const due = (first.goneAt ?? 0) + relaunchAfter;
        if (!second || seenAt === null || goneBy === null) {
            faults.push(`seed ${seed}: no second ball`);
            continue;
        }
        sides.add(second.side);
        const [leg] = second.legs;
        const fresh = leg.at === due && Math.abs(speedOf(leg) - launchSpeed) < 0.02 && Math.hypot(leg.x - again.centre.x, leg.y - again.centre.y) < 0.02;
        if (!fresh || due - seenAt > lead || due - seenAt <= lead - frame * 2 || goneBy < first.goneAt! + sinkFor || goneBy > first.goneAt! + sinkFor + frame * 2) faults.push(`seed ${seed}: ${JSON.stringify(leg)} seen ${seenAt}`);
    }
    check("a new ball launches from the middle 1 s after a goal, announced 150 ms ahead, away from that side", !faults.length && relaunchAfter === 1000 && isDeepStrictEqual([...sides].sort(), [0, 1, 3]), faults.slice(0, 1).join("; "));
};

const lagChecks = (check: Check) => {
    // Every Pointer Clear Of The Ball Until The Hit
    const late = (now: number, under: Point, clear: Point, hitAt: number) => (now < hitAt + 100 ? clear : under);
    const judged = (lags: Lags, slot: number) => {
        let hitAt = Infinity;
        const run = served(null, lags, (now, under, clear) => late(now, under, clear, hitAt), slot);
        // The Hit Moment Is Only Known Once Served
        hitAt = run.hitAt;
        const again = served(null, lags, (now, under, clear) => late(now, under, clear, hitAt), slot);
        return { saves: again.game.saves[slot], lives: again.game.lives[slot] };
    };
    const lags = { 0: 66, 1: 186, 2: 66, 3: 400 };
    const host = judged(lags, 0);
    const friend = judged(lags, 1);
    const near = judged(lags, 2);
    const far = judged(lags, 3);
    // A Pointer Gone 100 Ms Before Is Late
    const flungAt = served(0).hitAt - 10;
    let leftAt = Infinity;
    const leaving = (now: number, under: Point, clear: Point) => (now < leftAt ? under : clear);
    leftAt = served(null, lags, leaving, 1).hitAt;
    const stayed = served(null, lags, leaving, 1).game;
    const waited = isDeepStrictEqual([host, near], [{ saves: 0, lives: 2 }, { saves: 0, lives: 2 }]) && isDeepStrictEqual([friend, far], [{ saves: 1, lives: 3 }, { saves: 1, lives: 3 }]);
    // Flung Past The Ball, Never On It
    const flung = served(null, {}, (now, under, clear) => (now < flungAt ? { x: under.x * 2 - clear.x, y: under.y * 2 - clear.y } : clear), 2);
    check("a paddle flung past the ball in between two frames saves it", flung.game.saves[2] === 1, JSON.stringify(flung.game.saves));
    check("the host is judged at once, a far friend when their own moment arrives, 150 ms at most", waited && stayed.lives[1] === 2 && judgeMost === 150, JSON.stringify({ host, friend, near, far, stayed: stayed.lives[1] }));
};

const outChecks = (check: Check) => {
    // Slot 2 Never Guards: Three Balls At Its Side
    const game = quietGame(3, 5);
    const side = game.sides[2];
    const bots = botsOf(game, 2, 0);
    const lazy = (): Positions => ({ ...bots(), 2: spotBy(side, side.length - 1) });
    const balls = [100, 500, 900].map((after) => serveAt(game, 2, side.length / 2 - 60, goAt + after));
    const { effects } = simulate(game, goAt, goAt + 2600, lazy);
    const outAt = balls[2].goneAt ?? 0;
    const sounds = soundsOf(effects).filter(([name]) => name !== "hit");
    const view = WallBall.view(game);
    const told = isDeepStrictEqual(sounds, [...balls.map((ball) => ["boom", 2, ball.goneAt]), ["out", undefined, outAt]]);
    const shown = WallBall.scoreOf(view, 2, outAt - 1) === "1 Life" && WallBall.scoreOf(view, 2, outAt) === "Out" && view.out[2] === outAt;
    check("three goals put a player out, heard on every page as the third ball sinks", game.lives[2] === 0 && game.out[2] === outAt && outAt > 0 && told && shown && startLives === 3, JSON.stringify(sounds));

    // Their Side Is A Plain Wall From Then On
    const lives = { ...game.lives };
    const through = serveAt(game, 2, side.length / 2, goAt + 2700);
    simulate(game, goAt + 2600, goAt + 2600 + frame, lazy);
    const mirrored = through.legs.length >= 2 && through.side !== 2 && Math.abs(depthOf(side, through.legs[1]) - ballRadius) < 0.9 && Math.abs(speedOf(through.legs[1]) - launchSpeed) < 0.02;
    const { effects: later } = simulate(game, goAt + 2600 + frame, goAt + 6000, lazy);
    const untouched = isDeepStrictEqual(game.lives, lives) && soundsOf(later).every(([name]) => name === "hit") && game.endsAt === goAt + length;
    check("a side whose player is out mirrors balls, and launches aim elsewhere", mirrored && untouched && game.balls.every((ball) => ball.goneAt === null), `${through.legs.length} legs, lives ${JSON.stringify(game.lives)}`);
};

const awayChecks = (check: Check) => {
    const game = quietGame(3, 7);
    const side = game.sides[2];
    game.away = new Set([2]);
    const through = serveAt(game, 2, 120, goAt + 100);
    simulate(game, goAt, goAt + frame);
    const passed = through.legs.length >= 2 && through.side !== 2 && isDeepStrictEqual(WallBall.view(game).away, [2]);
    // A Ball Already Coming When They Go Away Passes Too
    const coming = quietGame(3, 7);
    const caught = serveAt(coming, 2, 120, goAt + 100);
    simulate(coming, goAt, goAt + 300);
    const held = caught.holdAt === caught.until && caught.legs.length === 1;
    coming.away = new Set([2]);
    simulate(coming, goAt + 300, goAt + 3000, botsOf(coming, 1, 0));
    const freed = caught.goneAt === null && coming.lives[2] === startLives && coming.saves[2] === 0;
    simulate(game, goAt + frame, goAt + 3000, botsOf(game, 1, 0));
    const wall = game.lives[2] === startLives && game.saves[2] === 0 && through.goneAt === null;
    // Back Again They Guard It Again, No Pointer Leaves
    game.away = new Set();
    const back = serveAt(game, 2, 120, goAt + 3100);
    const others = botsOf(game, 1, 0);
    simulate(game, goAt + 3000, back.until + 300, () => ({ ...others(), 2: undefined }));
    const guarded = back.goneAt !== null && game.goals[2] === back.goneAt && game.lives[2] === startLives - 1 && isDeepStrictEqual(WallBall.view(game).away, []) && paddleOf(side, undefined).middle === side.length / 2;
    check("an Away player's side is a plain wall: no goals, no saves, and guarded again once they are back", passed && held && freed && wall && guarded, `${through.legs.length} legs, lives ${JSON.stringify(game.lives)}`);
};

// Paddles Hold Their Size, Then Shrink Evenly To A Minimum
const shrinkChecks = (check: Check) => {
    const shares = [0, 15000, 32500, 50000, 60000].map((after) => shareAt(goAt, goAt + after));
    const game = gameOf(2, 6);
    const side = game.sides[game.owners.indexOf(0)];
    const spot = spotBy(side, side.length / 2);
    const early = paddleOf(side, spot, shareAt(goAt, goAt + 1000)).half;
    const late = paddleOf(side, spot, shareAt(goAt, goAt + 55000)).half;
    // A Ball A Late Paddle Misses Is A Goal
    const judged = (at: number) => {
        const each = gameOf(2, 6);
        const ownSide = each.owners.indexOf(0);
        // Only This Ball Flies, At The Middle Of Their Side
        each.launched = launchAfter.length;
        const ball = serveAt(each, ownSide, each.sides[ownSide].length / 2, at);
        const hit = alongOf(each.sides[ownSide], ballAt(ball, ball.until));
        simulate(each, at, ball.until + 400, () => ({ 0: spotBy(each.sides[ownSide], hit + late + ballRadius + 20), 1: each.centre }));
        return each.lives[0];
    };
    check("paddles keep 17% of their side each way for 15 s, then shrink evenly to 9% by 50 s, and a ball just past the smaller paddle gets through", shares.map((share) => share.toFixed(3)).join() === "0.170,0.170,0.130,0.090,0.090" && late < early && judged(goAt + 2000) === startLives && judged(goAt + 52000) === startLives - 1, `${shares.map((share) => share.toFixed(3)).join()}, half ${early.toFixed(0)} then ${late.toFixed(0)} px`);
};

const endChecks = (check: Check) => {
    // Nobody Misses, So The Clock Ends It
    const whole = gameOf(3, 2);
    const bots = botsOf(whole, 1, 0);
    let ended = null;
    for (let now = goAt; ended === null && now < goAt + length + 2000; now += frame) {
        WallBall.tick(whole, now, bots(), {}, []);
        if (WallBall.done(whole, now)) ended = now;
    }
    const full = ended !== null && ended >= goAt + length + judgeMost && ended < goAt + length + judgeMost + frame && whole.endsAt === goAt + length && WallBall.view(whole).endsAt === goAt + length && Object.keys(whole.out).length === 0;
    check("it ends 60 s after go, and 150 ms on for the last moments still on their way", full && length === 60000 && Object.values(whole.saves).every((saves) => saves > 20), `ended ${ended === null ? "never" : ((ended - goAt) / 1000).toFixed(2)} s, saves ${JSON.stringify(whole.saves)}`);

    // Slots 1 And 2 Never Guard, Slot 0 Last In
    const last = quietGame(3, 4);
    const keeper = botsOf(last, 1, 0);
    const lazy = (): Positions => ({ 0: keeper()[0], 1: spotBy(last.sides[1], 1), 2: spotBy(last.sides[2], 1) });
    for (const side of [1, 2]) for (const after of [100, 500, 900]) serveAt(last, side, last.sides[side].length / 2 + 60, goAt + after + side * 100);
    let leftAt = null;
    let over = null;
    for (let now = goAt; over === null && now < goAt + 20000; now += frame) {
        WallBall.tick(last, now, lazy(), {}, []);
        if (leftAt === null && Object.keys(last.out).length === 2) leftAt = now;
        if (WallBall.done(last, now)) over = now;
    }
    const early = leftAt !== null && over !== null && last.endsAt === Math.round(leftAt) + endRest && over >= last.endsAt + judgeMost && over < last.endsAt + judgeMost + frame && last.endsAt < goAt + 5000;
    // Away Players Hold Nothing Up
    const alone = gameOf(2, 6);
    alone.away = new Set([1]);
    simulate(alone, goAt, goAt + frame);
    check("it ends 1 s after one player or nobody is left in, Away players never keeping it going", early && endRest === 1000 && alone.endsAt === goAt + endRest && last.out[0] === undefined, `left ${leftAt}, ends ${last.endsAt}, over ${over}`);
};

const rankChecks = (check: Check) => {
    const game = gameOf(5, 9);
    Object.assign(game, { lives: { 0: 2, 1: 3, 2: 0, 3: 0, 4: 1 }, out: { 2: goAt + 34200, 3: goAt + 12000 }, saves: { 0: 5, 1: 0, 2: 2, 3: 1, 4: 0 } });
    const standings = WallBall.standings(game);
    const order = [...standings].sort((first, second) => second.score - first.score).map((standing) => standing.slot);
    const scores = isDeepStrictEqual(standings.map((standing) => standing.score), [1000002, 1000003, 34200, 12000, 1000001]);
    check("ranked by lives while in, then by how long those out lasted", scores && isDeepStrictEqual(order, [1, 0, 4, 2, 3]));
    const view = WallBall.view(game);
    const pills = [0, 1, 2, 4].map((slot) => WallBall.scoreOf(view, slot, goAt + 40000)).join();
    const results = [0, 1, 2, 3, 4].map((slot) => WallBall.resultOf(game, slot)).join();
    const award = WallBall.award(game);
    const brick = award.title === "Brick Wall" && !award.lowest && isDeepStrictEqual(award.lines, ["Nothing got past", "The ball gave up"]) && isDeepStrictEqual(award.entries, [{ slot: 0, value: 5, text: "5 Saves" }, { slot: 2, value: 2, text: "2 Saves" }, { slot: 3, value: 1, text: "1 Save" }]);
    check("the pill shows lives or Out, the result lives left or how long they lasted, and brick wall goes to the most saves", pills === "2 Lives,3 Lives,Out,1 Life" && results === "2 Lives Left,3 Lives Left,Out After 34s,Out After 12s,1 Life Left" && brick, `${pills} | ${results} | ${JSON.stringify(award.entries)}`);
};

// One Game Through To Its End, Every View Kept
const record = (count: number, seed: number) => {
    const game = gameOf(count, seed);
    const bots = botsOf(game, seed + 1, 0.3);
    const views: string[] = [];
    const effects: Effect[] = [];
    for (let now = goAt - 500; !WallBall.done(game, now); now += frame) {
        if (now >= goAt) WallBall.tick(game, now, bots(), { 1: 120, 2: 400 }, effects);
        views.push(JSON.stringify(WallBall.view(game)));
    }
    return { game, views, effects };
};

const replayChecks = (check: Check) => {
    const first = record(5, 11);
    const again = record(5, 11);
    const other = record(5, 12);
    const changes = first.views.filter((view, index) => index > 0 && view !== first.views[index - 1]).length;
    const marks = WallBall.marks(first.game);
    const hidden = first.game.slots.every((slot) => marks[slot]?.hidden === true) && WallBall.control().mode === "point" && WallBall.control() === WallBall.control();
    check("one seed replays the same game, the view only changes when a ball does, and every pointer stays hidden", isDeepStrictEqual(first.views, again.views) && isDeepStrictEqual(first.effects, again.effects) && !isDeepStrictEqual(first.views, other.views) && changes < first.views.length / 15 && hidden, `${changes} changes in ${first.views.length} ticks`);
};

// A Whole Bot Game: Away, Gone, Every Phase Drawn
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number, missShare: number) => {
    const game = gameOf(count, 20 + count);
    const bots = botsOf(game, count, missShare);
    const players = slotsOf(count).map((slot) => ({ slot, name: `Player ${slot}` }));
    const phases = new Set<string>();
    const faults: string[] = [];
    const effects: Timed[] = [];
    const announced = new Map<string, number>();
    let largest = 0;
    let calls = 0;
    let ended = goAt - 1000;
    for (let index = 0; !WallBall.done(game, ended) && ended < goAt + length + 2000; index++, ended += frame) {
        const now = ended;
        const positions = bots();
        if (now >= goAt) {
            game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 14000 ? [count - 1] : []);
            // A Player Leaves For Good, As Cursor Party Takes Them
            if (count > 2 && now > goAt + 20000) game.slots = game.slots.filter((slot) => slot !== count - 2);
            const pushed: Effect[] = [];
            WallBall.tick(game, now, positions, { 0: 66, 1: 110, 2: 216 }, pushed);
            effects.push(...pushed.map((effect) => ({ ...effect, now })));
        }
        const view = WallBall.view(game);
        for (const [id, ball] of Object.entries(view.balls)) if (!announced.has(id)) announced.set(id, ball.legs[0].at - now);
        if (index % 3) continue;
        const balls = Object.values(view.balls);
        if (now < goAt) phases.add("before");
        if (balls.some((ball) => now < ball.legs[0].at)) phases.add("announced");
        if (balls.some((ball) => ball.goneAt === null && now >= ball.legs[0].at && (ball.holdAt === null || now < ball.holdAt))) phases.add("flying");
        if (balls.some((ball) => ball.goneAt === null && ball.legs.length > 1)) phases.add("bounced");
        if (balls.some((ball) => ball.goneAt !== null)) phases.add("sinking");
        if (Object.values(view.goals).some((at) => at !== undefined && now >= at && now < at + 600)) phases.add("flash");
        if (Object.values(view.out).some((at) => at !== undefined && now >= at)) phases.add("out");
        if (view.away.length) phases.add("away");
        if (view.owners.filter((owner) => owner !== null).length < Math.min(count, game.arena.length)) phases.add("gone");
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(WallBall.marks(game))) faults.push("view");
        for (const you of [0, count - 1, 11, undefined]) {
            try {
                const context = fakeContext();
                WallBall.draw(context, view, { now, positions, you, players });
                WallBall.draw(context, view, { now, you });
                calls += context.calls.count;
                for (const slot of slotsOf(count)) if (!/^(Out|[0-3] Li(fe|ves))$/.test(WallBall.scoreOf(view, slot, now))) faults.push(`pill ${WallBall.scoreOf(view, slot, now)}`);
            } catch (error) {
                faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
            }
        }
    }
    const sounds = new Set(effects.map((effect) => (effect.kind === "sound" ? effect.name : effect.kind)));
    if (!effects.every(survivesJson) || ![...sounds].every((name) => ["hit", "boom", "out"].includes(name))) faults.push(`effects ${[...sounds].join()}`);
    if (![...announced.values()].every((ahead) => ahead <= lead && ahead > lead - frame * 2)) faults.push(`announced ${[...announced.values()].map((ahead) => ahead.toFixed(0)).join()}`);
    const seconds = (ended - goAt) / 1000;
    const left = game.slots.filter((slot) => game.out[slot] === undefined);
    const standings = WallBall.standings(game);
    const finished = WallBall.done(game, ended) && ended >= game.endsAt + judgeMost && ended < game.endsAt + judgeMost + frame && standings.length === game.slots.length && WallBall.award(game).entries.length > 0;
    // Two Play Until One Is Out, Ten Play A Minute
    const timed = count === 2 ? left.length === 1 && seconds > 3 && seconds < 59 : left.length > 1 && game.endsAt === goAt + length;
    const wanted = ["before", "announced", "flying", "bounced", "sinking", "flash", ...(count > 2 ? ["out", "away", "gone"] : ["out"])];
    check(
        `a whole game with ${count} players runs, views and draws on every page in every phase`,
        !faults.length && finished && timed && wanted.every((phase) => phases.has(phase)) && largest < 8000 && calls > 1000,
        faults.length ? [...new Set(faults)].slice(0, 3).join("; ") : `${seconds.toFixed(1)} s, ${left.length} left in, ${announced.size} balls, view ${largest} bytes, phases ${[...phases].join(" ")}`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    arenaChecks(check);
    paddleChecks(check);
    launchChecks(check);
    plainChecks(check);
    holdChecks(check);
    sightChecks(check);
    saveChecks(check);
    goalChecks(check);
    lagChecks(check);
    outChecks(check);
    awayChecks(check);
    shrinkChecks(check);
    endChecks(check);
    rankChecks(check);
    replayChecks(check);
    wholeGame(check, fakeContext, 2, 0.4);
    wholeGame(check, fakeContext, 10, 0.12);
}

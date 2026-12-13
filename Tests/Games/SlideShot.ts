// Slide Shot, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import SlideShot, {
    type End,
    type Places,
    type Shots,
    type SlideShotGame,
    aimFor,
    slowdown,
    ends,
    farFrom,
    firstAfter,
    gainsOf,
    lead,
    leastAim,
    lockFor,
    lockMost,
    mostAim,
    puckKept,
    puckRadius,
    restOf,
    resultFor,
    rings,
    rink,
    shotOf,
    slide,
    slideMost,
    startRadius,
    stepsPerSecond,
    stopOf,
    targetReach,
    wallKept,
} from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/SlideShot.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { belowRound } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

type Timed = Effect & { now: number };

const frame = 1000 / 60;
const goAt = 4000;
const room = rink.radius - puckRadius;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed = 1): SlideShotGame => SlideShot.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);
const beside = (spot: Point, x: number, y = 0): Point => ({ x: spot.x + x, y: spot.y + y });

// Ticks Until The Next End Is Announced
const toEnd = (game: SlideShotGame, from: number): { end: End; now: number } => {
    const round = game.round;
    for (let now = from; now < from + 30000; now += frame) {
        SlideShot.tick(game, now, {}, {}, []);
        if (game.round > round && game.end) return { end: game.end, now };
    }
    throw new Error("No End Started");
};

// Plays The Next End Out To The Result
const playEnd = (game: SlideShotGame, from: number, aimsOf: (end: End) => Positions, lags: Lags = {}) => {
    const { end, now: announced } = toEnd(game, from);
    const positions = aimsOf(end);
    const effects: Timed[] = [];
    let now = announced + frame;
    for (; game.restAt === null && now < announced + 20000; now += frame) {
        const pushed: Effect[] = [];
        SlideShot.tick(game, now, positions, lags, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
    }
    return { end, effects, now };
};

// Every Bot Aims Near The Target, Sometimes Hard Through It
const botAims = (seed: number) => {
    const random = seeded(seed);
    return (end: End): Positions =>
        Object.fromEntries(
            Object.keys(end.starts).map((slot) => {
                const near = beside(end.target, between(random, -80, 80), between(random, -80, 80));
                const start = end.starts[Number(slot)];
                return [slot, random() < 0.2 ? beside(start, (near.x - start.x) * 2.5, (near.y - start.y) * 2.5) : near];
            }),
        );
};

// A Real End Starts With Random Shots, Some Wild
const randomSlide = (seed: number) => {
    const random = seeded(seed);
    const game = gameOf(2 + Math.floor(random() * 9), seed);
    const { end } = toEnd(game, goAt);
    const shots: Shots = {};
    for (const slot of game.slots) {
        const aim = random() < 0.3 ? { x: between(random, 100, 1820), y: between(random, 100, 980) } : beside(end.target, between(random, -60, 60), between(random, -60, 60));
        const shot = shotOf(end.starts[slot], aim);
        if (shot && random() < 0.9) shots[slot] = shot;
    }
    return { end, shots, slots: game.slots };
};

const aimChecks = (check: Check) => {
    const random = seeded(3);
    const inside = (): Point => {
        const angle = between(random, 0, Math.PI * 2);
        const reach = between(random, 0, room - 10);
        return { x: rink.x + Math.cos(angle) * reach, y: rink.y + Math.sin(angle) * reach };
    };
    const pairs: [Point, Point][] = [[{ x: 600, y: 545 }, { x: 640, y: 545 }], [{ x: 600, y: 545 }, { x: 1330, y: 545 }], [{ x: 700, y: 300 }, { x: 1100, y: 800 }], ...[...Array(60)].map((): [Point, Point] => [inside(), inside()])];
    let worst = 0;
    let shot = 0;
    for (const [from, aim] of pairs) {
        const launch = shotOf(from, aim);
        if (!launch) continue;
        shot++;
        const { rest, after } = restOf({ 0: from }, { 0: launch });
        worst = Math.max(worst, apart(rest[0], aim), apart(stopOf(from, launch), aim), apart(slide({ 0: from }, { 0: launch }, after)[0], aim));
    }
    check("alone on the rink a puck stops on its aim, near or far", worst < 2 && shot > 55, `${worst.toFixed(4)} px off at most over ${shot} shots`);

    // The Launch Is The Speed That Slows To A Stop
    const from = { x: 600, y: 545 };
    const speeds = [100, 400, 900, 1300, 4000].map((distance) => Math.hypot(shotOf(from, beside(from, distance * 0.6, distance * 0.8))!.speedX, shotOf(from, beside(from, distance * 0.6, distance * 0.8))!.speedY));
    const expected = [100, 400, 900, 900, 900].map((distance) => Math.sqrt(2 * slowdown * distance));
    const capped = speeds.every((speed, index) => Math.abs(speed - expected[index]) < 0.02);
    const aimed = Math.abs(shotOf(from, beside(from, 300, 400))!.speedY / shotOf(from, beside(from, 300, 400))!.speedX - 4 / 3) < 0.001;
    const tooClose = shotOf(from, beside(from, 6, 7.9)) === null && shotOf(from, from) === null && shotOf(from, beside(from, 6, 8.1)) !== null;
    check("a launch is the speed that stops on the aim, the way held to 900 px, and an aim under 10 px is no shot", capped && aimed && tooClose && slowdown === 520 && mostAim === 900 && leastAim === 10, speeds.map((speed) => speed.toFixed(1)).join(", "));
};

const slideChecks = (check: Check) => {
    const faults: string[] = [];
    let steepest = 0;
    let latest = 0;
    for (let seed = 1; seed <= 12; seed++) {
        const { end, shots, slots } = randomSlide(seed);
        const { rest, after } = restOf(end.starts, shots);
        const wire: { starts: Places; shots: Shots } = JSON.parse(JSON.stringify({ starts: end.starts, shots }));
        latest = Math.max(latest, after);
        for (const time of [-50, 0, 8, 137.5, 500, 1234.567, after, slideMost, 9999]) {
            const places = slide(end.starts, shots, time);
            if (!isDeepStrictEqual(places, slide(end.starts, shots, time)) || !isDeepStrictEqual(places, slide(wire.starts, wire.shots, time))) faults.push(`seed ${seed} differs at ${time}`);
            if (time <= 0 && !isDeepStrictEqual(places, end.starts)) faults.push(`seed ${seed} moved before the launch`);
            if (time >= after && !isDeepStrictEqual(places, rest)) faults.push(`seed ${seed} moved after standing`);
        }
        // A Millisecond On, No Puck Is Far From Before
        let last = slide(end.starts, shots, 0);
        for (let time = 1; time <= after + 20; time++) {
            const next = slide(end.starts, shots, time);
            for (const slot of slots) steepest = Math.max(steepest, apart(next[slot], last[slot]));
            last = next;
        }
    }
    check("the slide gives every page the same places, twice over and from a view sent over the wire", !faults.length && stepsPerSecond === 120, faults.slice(0, 2).join("; "));
    check("the slide's places glide from one moment to the next, and stand still once every puck stands", steepest < 3 && latest > 1200 && latest < 2500, `${steepest.toFixed(2)} px a millisecond at most, standing after ${latest} ms at most`);
};

const restChecks = (check: Check) => {
    let closest = Infinity;
    let furthest = 0;
    let longest = 0;
    let pucks = 0;
    let moved = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const { end, shots, slots } = randomSlide(seed);
        const { rest, after } = restOf(end.starts, shots);
        longest = Math.max(longest, after);
        for (const slot of slots) {
            pucks++;
            if (apart(rest[slot], end.starts[slot]) > 1) moved++;
            furthest = Math.max(furthest, apart(rest[slot], rink));
            for (const other of slots) if (other > slot) closest = Math.min(closest, apart(rest[slot], rest[other]));
        }
    }
    check("over 200 seeds of random shots no two pucks overlap at rest, none rests outside the rink, all stand within 4 s", closest >= puckRadius * 2 - 0.01 && furthest <= room + 0.01 && longest < slideMost && moved > pucks / 2, `${pucks} pucks, closest ${closest.toFixed(3)} px, furthest ${furthest.toFixed(3)} px of ${room}, standing after ${longest} ms at most`);
};

const bumpChecks = (check: Check) => {
    // Straight At A Standing Puck: Shooter Stops, Other Runs On
    const starts = { 0: { x: 700, y: 545 }, 1: { x: 960, y: 545 } };
    const { rest } = restOf(starts, { 0: shotOf(starts[0], { x: 1100, y: 545 })! });
    const hitAt = starts[1].x - puckRadius * 2;
    const onward = puckKept ** 2 * (400 - (hitAt - starts[0].x));
    check("a head on shot at a standing puck stops where it hit and sends the other on with 92% of its speed", Math.abs(rest[0].x - hitAt) < 1.5 && Math.abs(rest[1].x - (starts[1].x + onward)) < 1.5 && rest[0].y === 545 && rest[1].y === 545 && puckKept === 0.92, `${rest[0].x.toFixed(1)} and ${rest[1].x.toFixed(1)}, wanted ${hitAt} and ${(starts[1].x + onward).toFixed(1)}`);

    // A Glancing Hit Trades Only The Speed Along Their Line
    const glance = restOf({ 0: { x: 700, y: 545 }, 1: { x: 960, y: 580 } }, { 0: shotOf({ x: 700, y: 545 }, { x: 1100, y: 545 })! }).rest;
    const glanced = glance[0].x > hitAt + 5 && glance[0].y < 545 - 5 && glance[1].x > 965 && glance[1].y > 585;

    // Into The Wall: Back Inside, The Way Out Turned Round
    const middle = { x: rink.x, y: rink.y };
    const wall = restOf({ 0: middle }, { 0: shotOf(middle, beside(middle, 540))! }).rest[0];
    const back = wallKept ** 2 * (540 - room);
    check("a puck bounces off the wall with 60% of its speed, and a glancing hit sends both pucks apart", Math.abs(wall.x - (rink.x + room - back)) < 1.5 && wall.y === rink.y && glanced && wallKept === 0.6, `rests at ${wall.x.toFixed(1)}, wanted ${(rink.x + room - back).toFixed(1)}`);
};

const endChecks = (check: Check) => {
    const faults: string[] = [];
    const turns = new Set<number>();
    let widest = 0;
    let rounds = 0;
    for (let seed = 1; seed <= 25; seed++) {
        const count = 2 + (seed % 9);
        const game = gameOf(count, seed);
        const aims = botAims(seed);
        let from = goAt;
        let nextAt = goAt + firstAfter;
        for (let round = 1; round <= ends; round++) {
            const { end, now } = playEnd(game, from, aims);
            const slots = Object.keys(end.starts).map(Number);
            const angles = slots.map((slot) => Math.atan2(end.starts[slot].y - rink.y, end.starts[slot].x - rink.x));
            const even = angles.every((angle, place) => Math.abs(Math.sin(angle - angles[0] - (place * Math.PI * 2) / count)) < 1e-4 && Math.cos(angle - angles[0] - (place * Math.PI * 2) / count) > 0);
            const ringed = slots.every((slot) => Math.abs(apart(end.starts[slot], rink) - startRadius) < 0.02 && apart(end.starts[slot], end.target) > rings[2]);
            const timed = end.at === nextAt && end.lockAt === end.at + aimFor && end.launchAt === end.lockAt + lockFor && game.round === round;
            widest = Math.max(widest, apart(end.target, rink));
            turns.add(Math.round(angles[0] * 1000));
            rounds++;
            if (!isDeepStrictEqual(slots, game.slots) || !even || !ringed || !timed || apart(end.target, rink) > targetReach) faults.push(`seed ${seed} round ${round}: ${JSON.stringify(end)}`);
            from = now;
            nextAt = (game.restAt ?? 0) + resultFor;
        }
    }
    check("each end's target lies within 170 px of the middle, the pucks start evenly on a ring of 380 px, turned afresh", !faults.length && widest > 140 && turns.size > rounds * 0.95 && targetReach === 170 && startRadius === 380, faults.length ? faults[0] : `${rounds} ends, the furthest target ${widest.toFixed(0)} px out`);
    check("an end gives 4 s to aim, locks, launches 300 ms on, and the next shows 1.8 s after every puck stands", !faults.length && aimFor === 4000 && lockFor === 300 && resultFor === 1800 && firstAfter === 600 && isDeepStrictEqual(rings, [50, 120, 200]));
};

const leadChecks = (check: Check) => {
    const game = gameOf(4, 5);
    const aims = botAims(6);
    const faults: string[] = [];
    const seen: number[] = [];
    let positions: Positions = {};
    let shown: End | null = null;
    for (let now = goAt; !SlideShot.done(game, now) && now < goAt + 80000; now += frame) {
        SlideShot.tick(game, now, positions, { 1: 186 }, []);
        const view = SlideShot.view(game);
        const end = view.end;
        if (!end) continue;
        if (end !== shown) {
            shown = end;
            positions = aims(end);
            seen.push(end.at - now);
        }
        // Nothing Of An End Before Its Moment
        if (view.shots && now < end.lockAt) faults.push(`shots at ${now.toFixed(0)}`);
        if (!view.shots && now >= end.lockAt + lockMost + frame) faults.push(`no shots at ${now.toFixed(0)}`);
        if ((view.rest || view.gains || view.restAt !== null) && (view.restAt === null || now < view.restAt)) faults.push(`rest at ${now.toFixed(0)}`);
        if ("aims" in view || "settled" in view) faults.push("aims in the view");
    }
    check("an end reaches the view 150 ms before it shows, its shots at the lock, its rest once every puck stands", !faults.length && seen.length === ends && seen.every((ahead) => ahead <= lead && ahead > lead - frame * 2) && lead === 150, faults.length ? faults.slice(0, 2).join("; ") : seen.map((ahead) => ahead.toFixed(0)).join());
    const marks = SlideShot.marks(game);
    check("every pointer is hidden all game and counts as a pointer", game.slots.every((slot) => marks[slot]?.hidden === true) && SlideShot.control().mode === "point" && SlideShot.control() === SlideShot.control() && SlideShot.noticeTop === belowRound);
};

const lockChecks = (check: Check) => {
    // Every Pointer On One Aim Until The Lock, Then Another
    const game = gameOf(3, 4);
    const { end, now: announced } = toEnd(game, goAt);
    const early = beside(end.target, -30);
    const late = beside(end.target, 40, 25);
    const lags = { 0: 66, 1: 186, 2: 400 };
    let shotsAt = null;
    for (let now = announced + frame; shotsAt === null && now < end.launchAt; now += frame) {
        const aim = now < end.lockAt + 60 ? early : late;
        SlideShot.tick(game, now, { 0: aim, 1: aim, 2: aim }, lags, []);
        if (SlideShot.view(game).shots) shotsAt = now;
    }
    const wanted = { 0: shotOf(end.starts[0], early), 1: shotOf(end.starts[1], late), 2: shotOf(end.starts[2], late) };
    const read = shotsAt !== null && shotsAt >= end.lockAt + lockMost && shotsAt < end.lockAt + lockMost + frame;
    check("the lock reads the host's pointer at once, a far friend's when their own moment arrives, 150 ms at most", isDeepStrictEqual(game.shots, wanted) && read && lockMost === 150, `${JSON.stringify(game.aims)} at ${shotsAt === null ? "never" : (shotsAt - end.lockAt).toFixed(0)} ms`);

    // No Pointer, An Aim On The Puck, An Away Player
    const idle = gameOf(4, 8);
    idle.away = new Set([3]);
    const started = toEnd(idle, goAt);
    const starts = started.end.starts;
    let idleAt = null;
    for (let now = started.now + frame; idle.restAt === null && now < started.now + 20000; now += frame) {
        SlideShot.tick(idle, now, { 1: beside(starts[1], 6, 7), 2: started.end.target, 3: started.end.target }, { 3: 400 }, []);
        if (idleAt === null && idle.shots) idleAt = now;
    }
    const onlyOne = isDeepStrictEqual(Object.keys(idle.shots ?? {}), ["2"]) && idleAt !== null && idleAt < started.end.lockAt + frame;
    const stayed = [0, 1, 3].every((slot) => isDeepStrictEqual(idle.rest?.[slot], starts[slot])) && apart(idle.rest![2], started.end.target) < 1;
    check("no pointer, an aim on the puck or being Away shoots nothing: the puck stays put and nobody waits", onlyOne && stayed && isDeepStrictEqual(idle.gains, { 0: 0, 1: 0, 2: 3, 3: 0 }), `${JSON.stringify(idle.shots)} read ${idleAt === null ? "never" : (idleAt - started.end.lockAt).toFixed(0)} ms after the lock`);
};

const scoreChecks = (check: Check) => {
    const target = { x: 900, y: 500 };
    const gains = (distances: number[]) => Object.values(gainsOf(target, Object.fromEntries(distances.map((distance, slot) => [slot, beside(target, distance * (slot % 2 ? -1 : 1))])))).join();
    const placed = gains([30, 10, 40, 20, 60]) === "1,3,0,2,0";
    // Whole Pixels: 19.8 And 20.3 Are As Close
    const tied = gains([10, 20.3, 19.8, 30]) === "3,2,2,0" && gains([12, 12, 12, 50]) === "3,3,3,0";
    const housed = gains([200, 201, 400]) === "3,0,0" && gains([200.6, 300]) === "0,0" && gains([]) === "";
    check("the three closest in the house score 3, 2 and 1, an equal distance shares a place, outside the house scores nothing", placed && tied && housed, `${gains([30, 10, 40, 20, 60])} | ${gains([10, 20.3, 19.8, 30])} | ${gains([200, 201, 400])}`);

    // Slot 0 On Target, 1 In House, 2 Never Shoots
    const game = gameOf(3, 2);
    const { end, effects } = playEnd(game, goAt, (shown) => ({ 0: shown.target, 1: beside(shown.target, 0, rings[2] - 20) }));
    const sounds = effects.flatMap((effect) => (effect.kind === "sound" && effect.slot !== undefined ? [{ name: effect.name, slot: effect.slot, now: effect.now }] : []));
    const view = SlideShot.view(game);
    const scored = isDeepStrictEqual(view.gains, { 0: 3, 1: 2, 2: 0 }) && isDeepStrictEqual(game.points, { 0: 3, 1: 2, 2: 0 }) && isDeepStrictEqual(game.bullseyes, { 0: 1, 1: 0, 2: 0 });
    const stood = view.restAt !== null && view.restAt > end.launchAt && apart(view.rest![0], end.target) < 1 && farFrom(end.target, view.rest![1]) === rings[2] - 20 && isDeepStrictEqual(view.rest![2], end.starts[2]);
    const heard = isDeepStrictEqual(sounds.map((sound) => [sound.name, sound.slot]), [["coin", 0], ["coin", 1]]) && sounds.every((sound) => sound.now >= view.restAt! && sound.now < view.restAt! + frame);
    check("points go on as every puck stands, a puck within 50 px is a bullseye, a coin to each scorer", scored && stood && heard && [0, 1, 2].map((slot) => SlideShot.scoreOf(view, slot)).join() === "3,2,0", `${JSON.stringify(view.gains)} ${JSON.stringify(sounds)}`);
    // Everyone Hears The Lock And Launch Together
    const fresh = gameOf(2, 3);
    const timed: Effect[] = [];
    for (let now = goAt; !fresh.end; now += frame) SlideShot.tick(fresh, now, {}, {}, timed);
    const told = isDeepStrictEqual(timed.filter((effect) => effect.kind === "sound"), [{ kind: "sound", name: "tick", at: fresh.end!.lockAt }, { kind: "sound", name: "dash", at: fresh.end!.launchAt }]);
    check("every page hears the lock and the launch at the same moment", told);
};

const rankChecks = (check: Check) => {
    const game = gameOf(4, 15);
    Object.assign(game, { points: { 0: 4, 1: 7, 2: 4, 3: 1 }, bullseyes: { 0: 2, 1: 0, 2: 1, 3: 0 } });
    const standings = SlideShot.standings(game);
    const order = [...standings].sort((first, second) => second.score - first.score).map((standing) => standing.slot);
    const results = [0, 1, 3].map((slot) => SlideShot.resultOf(game, slot)).join();
    const award = SlideShot.award(game);
    const bullseye = award.title === "Bullseye" && !award.lowest && isDeepStrictEqual(award.lines, ["Stopped it on a coin", "Ice in their veins"]) && isDeepStrictEqual(award.entries, [{ slot: 0, value: 2, text: "2 Bullseyes" }, { slot: 2, value: 1, text: "1 Bullseye" }]);
    check("ranked by points, said as points, and bullseye goes to the most pucks stopped within 50 px", order[0] === 1 && order[3] === 3 && standings[0].score === standings[2].score && results === "4 Points,7 Points,1 Point" && bullseye && SlideShot.scoreOf(SlideShot.view(game), 1) === "7", `${results} ${JSON.stringify(award.entries)}`);
};

// One Game Through To Its End, Every Tick's View Kept
const record = (count: number, seed: number) => {
    const game = gameOf(count, seed);
    const aims = botAims(seed + 1);
    const views: string[] = [];
    let positions: Positions = {};
    let shown: End | null = null;
    let now = goAt - 500;
    for (; !SlideShot.done(game, now) && now < goAt + 80000; now += frame) {
        if (now >= goAt) SlideShot.tick(game, now, positions, { 1: 120, 2: 400 }, []);
        if (game.end && game.end !== shown) positions = aims((shown = game.end));
        views.push(JSON.stringify(SlideShot.view(game)));
    }
    return { game, views, seconds: (now - goAt) / 1000 };
};

const replayChecks = (check: Check) => {
    const first = record(5, 11);
    const again = record(5, 11);
    const other = record(5, 12);
    const changes = first.views.filter((view, index) => index > 0 && view !== first.views[index - 1]).length;
    check("one seed replays the same game, another plays differently, and the view changes a few times an end", isDeepStrictEqual(first.views, again.views) && !isDeepStrictEqual(first.views, other.views) && changes === ends * 3, `${changes} changes in ${first.views.length} ticks`);
    check("eight ends, then done once the last result has shown", first.game.round === ends && ends === 8 && first.game.restAt !== null && first.seconds >= 50 && first.seconds <= 70 && !SlideShot.done(first.game, first.game.nextAt - 1) && SlideShot.done(first.game, first.game.nextAt), `${first.seconds.toFixed(1)} s`);
};

// A Whole Bot Game: Away, Gone, Every Phase Drawn
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 40 + count);
    const aims = botAims(count);
    const players = slotsOf(count).map((slot) => ({ slot, name: `Player ${slot}` }));
    const phases = new Set<string>();
    const faults: string[] = [];
    const effects: Effect[] = [];
    let positions: Positions = {};
    let shown: End | null = null;
    let largest = 0;
    let calls = 0;
    let ended = goAt - 1000;
    for (let index = 0; !SlideShot.done(game, ended) && ended < goAt + 80000; index++, ended += frame) {
        const now = ended;
        if (now >= goAt) {
            game.away = new Set(count > 2 && now > goAt + 8000 && now < goAt + 20000 ? [count - 1] : []);
            // A Player Leaves For Good, As Cursor Party Takes Them
            if (count > 2 && now > goAt + 15000) game.slots = game.slots.filter((slot) => slot !== count - 2);
            SlideShot.tick(game, now, positions, { 0: 66, 1: 110, 2: 216 }, effects);
        }
        if (game.end && game.end !== shown) positions = aims((shown = game.end));
        if (index % 4) continue;
        const view = SlideShot.view(game);
        const end = view.end;
        phases.add(!end ? "before" : now < end.at ? "lead" : now < end.lockAt ? "aim" : now < end.launchAt ? "lock" : view.restAt === null ? "slide" : "result");
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(SlideShot.marks(game))) faults.push("view");
        for (const you of [0, count - 1, 11, undefined]) {
            try {
                const context = fakeContext();
                SlideShot.draw(context, view, { now, positions, you, players });
                SlideShot.draw(context, view, { now, you });
                calls += context.calls.count;
                for (const slot of slotsOf(count)) if (!/^\d+$/.test(SlideShot.scoreOf(view, slot))) faults.push(`pill ${SlideShot.scoreOf(view, slot)}`);
            } catch (error) {
                faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
            }
        }
    }
    const kinds = new Set(effects.map((effect) => (effect.kind === "sound" ? effect.name : effect.kind)));
    if (!effects.every(survivesJson) || ![...kinds].every((name) => ["note", "tick", "dash", "coin", "miss"].includes(name))) faults.push(`effects ${[...kinds].join()}`);
    const seconds = (ended - goAt) / 1000;
    const standings = SlideShot.standings(game);
    const total = standings.reduce((sum, standing) => sum + standing.score, 0);
    const finished = SlideShot.done(game, ended) && game.round === ends && standings.length === game.slots.length && total > 0 && total <= ends * 6;
    check(
        `a whole game with ${count} players runs, views and draws on every page in every phase`,
        !faults.length && finished && ["before", "lead", "aim", "lock", "slide", "result"].every((phase) => phases.has(phase)) && largest < 8000 && calls > 1000 && seconds >= 50 && seconds <= 70,
        faults.length ? [...new Set(faults)].slice(0, 3).join("; ") : `${seconds.toFixed(1)} s, ${total} points, ${SlideShot.award(game).entries.length} with a bullseye, view ${largest} bytes`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    aimChecks(check);
    slideChecks(check);
    restChecks(check);
    bumpChecks(check);
    endChecks(check);
    leadChecks(check);
    lockChecks(check);
    scoreChecks(check);
    rankChecks(check);
    replayChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

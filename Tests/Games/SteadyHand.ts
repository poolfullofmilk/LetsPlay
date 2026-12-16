// Steady Hand, Every Rule On The Module Itself
import { isDeepStrictEqual } from "node:util";
import type { Harness } from "../games.ts";
import type { Effect, Lags, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import SteadyHand, { type SteadyHandGame, bounds, fastest, largest, length, mostRewind, ringAt, slowest, smallest, surgeonFrom, tightest } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/SteadyHand.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, boardWidth, edge, gap, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 5000;
const corner = { x: 20, y: 1060 };

const fresh = (count = 2, seed = 1): SteadyHandGame => SteadyHand.start([...Array(count).keys()], seeded(seed), goAt);

// Steps The Module 60 Times A Second, Keeping Effects
const simulate = (game: SteadyHandGame, from: number, to: number, positionsAt: (now: number) => Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    for (let index = 0; from + index * frame < to; index++) SteadyHand.tick(game, from + index * frame, positionsAt(from + index * frame), lags, effects);
    return effects;
};

// A Canvas Keeping Every Text Drawn And Where
const recorder = () => {
    const texts: { text: string; x: number; y: number }[] = [];
    const target: { [name: string | symbol]: unknown } = { measureText: (text: unknown) => ({ width: String(text).length * 12 }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), createLinearGradient: () => ({ addColorStop: () => {} }), createRadialGradient: () => ({ addColorStop: () => {} }) };
    const context = new Proxy(target, { get: (object, name) => (name in object ? object[name] : name === "fillText" ? (text: string, x: number, y: number) => texts.push({ text, x, y }) : () => {}), set: () => true }) as unknown as CanvasRenderingContext2D;
    return { context, texts };
};

export async function run({ check, fakeContext }: Harness) {
    // Fresh Paths Stay Clear Of The Hud And Pills
    let outside = 0;
    let sharpest = 0;
    const places = new Set<string>();
    const reached = { left: boardWidth, right: 0, top: boardHeight, bottom: 0 };
    for (let seed = 1; seed <= 60; seed++) {
        const game = fresh(2, seed);
        let last = null;
        let lastAngle = null;
        for (let time = goAt - 1000; time <= goAt + length + 1000; time += 20) {
            const ring = ringAt(game, time);
            if (ring.x - ring.radius < edge - 0.01 || ring.x + ring.radius > boardWidth - edge + 0.01 || ring.y - ring.radius < hudHeight + gap - 0.01 || ring.y + ring.radius > boardHeight - hudHeight - gap + 0.01) outside += 1;
            reached.left = Math.min(reached.left, ring.x);
            reached.right = Math.max(reached.right, ring.x);
            reached.top = Math.min(reached.top, ring.y);
            reached.bottom = Math.max(reached.bottom, ring.y);
            // How Sharply It Turns, In Radians A Pixel
            if (last && Math.hypot(ring.x - last.x, ring.y - last.y) > 1) {
                const angle = Math.atan2(ring.y - last.y, ring.x - last.x);
                const turned = lastAngle === null ? 0 : Math.abs(((angle - lastAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
                sharpest = Math.max(sharpest, turned / Math.hypot(ring.x - last.x, ring.y - last.y));
                lastAngle = angle;
            }
            last = ring;
        }
        const later = ringAt(game, goAt + 10000);
        places.add(`${Math.round(later.x)},${Math.round(later.y)}`);
    }
    check("the ring glides a fresh path every game, clear of the hud and the score pills", outside === 0 && places.size === 60 && reached.left < bounds.left + 10 && reached.right > bounds.right - 10 && reached.top < bounds.top + 10 && reached.bottom > bounds.bottom - 10, `${outside} outside, ${places.size} paths, x ${reached.left.toFixed(0)} to ${reached.right.toFixed(0)}, y ${reached.top.toFixed(0)} to ${reached.bottom.toFixed(0)}`);

    // Speed Climbs Evenly, Turns Stay Wide Enough To Follow
    const timed = fresh(2, 3);
    const speedAt = (time: number) => Math.hypot(ringAt(timed, time + 20).x - ringAt(timed, time).x, ringAt(timed, time + 20).y - ringAt(timed, time).y) / 0.02;
    const speeds = [speedAt(goAt), speedAt(goAt + length / 2 - 10), speedAt(goAt + length - 20)];
    check("the ring speeds up from 260 to 500 px/s and never turns tighter than 150 px", slowest === 260 && fastest === 500 && Math.abs(speeds[0] - slowest) < 2 && Math.abs(speeds[1] - (slowest + fastest) / 2) < 3 && Math.abs(speeds[2] - fastest) < 3 && 1 / sharpest > tightest * 0.98 && speedAt(goAt - 500) === 0 && speedAt(goAt + length + 100) === 0, `${speeds.map((speed) => speed.toFixed(0)).join(", ")} px/s, tightest ${(1 / sharpest).toFixed(0)} px`);
    const radii = [goAt - 1000, goAt, goAt + length / 2, goAt + length, goAt + length + 1000].map((time) => ringAt(timed, time).radius);
    check("the ring shrinks from 62 to 38", largest === 62 && smallest === 38 && radii.join() === `${largest},${largest},${(largest + smallest) / 2},${smallest},${smallest}`, radii.join());

    // 10 Points A Second, Then Doubled, Then Tripled
    const scoring = fresh();
    const coins = simulate(scoring, goAt, goAt + 10000 + 1, (now) => ({ 0: ringAt(scoring, now), 1: corner })).filter((effect) => effect.kind === "sound");
    check("10 points a second inside, doubled after 2 s, tripled after 5 s", Math.abs(scoring.points[0] - 230) < 0.5 && scoring.points[1] === 0, `${scoring.points[0].toFixed(2)} and ${scoring.points[1]}`);
    check("each step up rings a coin on that player's page alone", coins.length === 2 && coins.every((effect) => effect.kind === "sound" && effect.name === "coin" && effect.slot === 0));

    // Leaving Breaks The Streak, Coming Back Starts Over
    const breaking = fresh();
    simulate(breaking, goAt, goAt + 6200 + 1, (now) => ({ 0: now >= goAt + 3000 && now < goAt + 3200 ? corner : ringAt(breaking, now) }));
    check("leaving the ring breaks the streak", Math.abs(breaking.points[0] - 80) < 1, breaking.points[0].toFixed(2));

    // Judged Where Each Player Saw It, Trip Past The Host's
    const lagging = fresh(4, 5);
    const lags = { 0: 66, 1: 216, 2: 66, 3: 466 };
    simulate(lagging, goAt, goAt + length + mostRewind + frame, (now) => (now < goAt + length - 10000 ? {} : { 0: ringAt(lagging, now), 1: ringAt(lagging, now - 150), 2: ringAt(lagging, now - 150), 3: ringAt(lagging, now - 400) }), lags);
    check("the ring is judged where each player saw it, 150 ms back at most", lagging.points[0] > 225 && lagging.points[1] > 225 && lagging.points[2] < 5 && lagging.points[3] < 5, [0, 1, 2, 3].map((slot) => lagging.points[slot].toFixed(1)).join(", "));

    // Every Player's Own Clock Runs The Whole 28 S
    const whole = fresh(2, 6);
    simulate(whole, goAt, whole.endsAt + mostRewind, (now) => ({ 0: ringAt(whole, now), 1: ringAt(whole, now - 120) }), { 0: 0, 1: 120 });
    const unfinished = SteadyHand.done(whole, whole.endsAt + mostRewind - 1);
    simulate(whole, whole.endsAt + mostRewind, whole.endsAt + mostRewind + 1, (now) => ({ 0: ringAt(whole, now), 1: ringAt(whole, now - 120) }), { 0: 0, 1: 120 });
    check("a whole game inside scores 770 whatever the lag, done 150 ms after the end", !unfinished && SteadyHand.done(whole, whole.endsAt + mostRewind) && [0, 1].every((slot) => Math.abs(whole.points[slot] - 770) < 1 && whole.judgedAt[slot] === whole.endsAt), `${whole.points[0].toFixed(1)} and ${whole.points[1].toFixed(1)}`);

    // Away Players Take No Part, The Time Away Never Counts
    const resting = fresh();
    simulate(resting, goAt, goAt + 2000 + 1, (now) => ({ 0: corner, 1: ringAt(resting, now) }));
    resting.away = new Set([1]);
    simulate(resting, goAt + 2000 + frame, goAt + 7000, () => ({ 0: corner }));
    const whileAway = resting.points[1];
    resting.away = new Set();
    simulate(resting, goAt + 7000, goAt + 8000 + 1, (now) => ({ 0: corner, 1: ringAt(resting, now) }));
    check("an away player scores nothing, and the time away never counts", Math.abs(whileAway - 20) < 0.5 && Math.abs(resting.points[1] - 30) < 0.5 && resting.points[0] === 0, `${whileAway.toFixed(1)} then ${resting.points[1].toFixed(1)}`);

    // Nothing Counts Before Go
    const early = fresh();
    simulate(early, goAt - 2000, goAt + 1000 + 1, (now) => ({ 0: ringAt(early, now) }));
    check("nothing counts before go", Math.abs(early.points[0] - 10) < 0.5, early.points[0].toFixed(2));

    // The View Survives JSON And Stays Small
    const views = [goAt - 1000, goAt + 3000, goAt + 9000, goAt + length].map((time) => SteadyHand.view(time < goAt + 9000 ? scoring : whole));
    const largestView = Math.max(...views.map((view) => JSON.stringify(view).length));
    check("the view survives JSON and stays small", views.every((view) => isDeepStrictEqual(view, JSON.parse(JSON.stringify(view)))) && largestView < 1500 && views[1].insideSince[0] !== undefined, `${largestView} bytes`);

    // Ranked By The Points Shown, Surgeon For The Longest Streak
    const ranked = fresh(3, 7);
    Object.assign(ranked.points, { 0: 20.2, 1: 20.9, 2: 31 });
    const standings = SteadyHand.standings(ranked);
    check("ranked by the points shown, so an equal number ties", standings[0].score === standings[1].score && standings[2].score === 31);
    const steady = fresh(3, 8);
    simulate(steady, goAt, goAt + 6000, (now) => ({ 0: now < goAt + 4500 ? ringAt(steady, now) : corner, 1: now < goAt + 800 ? ringAt(steady, now) : corner, 2: corner }));
    const surgeon = SteadyHand.award(steady);
    check("surgeon goes to the longest unbroken streak, 1 s at least, in seconds", surgeon.title === "Surgeon" && !surgeon.lowest && surgeon.entries.length === 1 && surgeon.entries[0].slot === 0 && surgeon.entries[0].text === "4.5s" && surgeonFrom === 1000, JSON.stringify(surgeon.entries));

    // Your Multiplier Shows By Your Pointer, Fading In
    const shown = fresh();
    simulate(shown, goAt, goAt + 6000 + 1, (now) => ({ 0: ringAt(shown, now) }));
    const since = SteadyHand.view(shown).insideSince[0]!;
    const textsAt = (held: number) => {
        const { context, texts } = recorder();
        const pointer = ringAt(shown, since + held);
        SteadyHand.draw(context, SteadyHand.view(shown), { now: since + held, positions: { 0: pointer }, you: 0 });
        return texts.filter((entry) => entry.text.startsWith("×") && Math.hypot(entry.x - pointer.x, entry.y - pointer.y) < 60).map((entry) => entry.text);
    };
    check("your multiplier shows by your pointer from 2 s and 5 s inside", textsAt(1000).length === 0 && textsAt(2500).join() === "×2" && textsAt(6000).join() === "×3");

    // Drawn Before, During And After Play Without A Fault
    const faults: string[] = [];
    const context = fakeContext();
    for (const time of [goAt - 3000, goAt, goAt + 2500, goAt + 20000, goAt + length, goAt + length + 2000]) {
        for (const you of [0, 1, undefined]) {
            try {
                SteadyHand.draw(context, SteadyHand.view(shown), { now: time, positions: { 0: ringAt(shown, time), 1: corner }, you });
                SteadyHand.draw(context, SteadyHand.view(shown), { now: time, you });
            } catch (error) {
                faults.push(error instanceof Error ? error.message : String(error));
            }
        }
    }
    check("steady hand draws before, during and after play", !faults.length && context.calls.count > 0 && SteadyHand.control().mode === "point" && SteadyHand.scoreOf(SteadyHand.view(scoring), 0) === "230", faults.join("; "));
}

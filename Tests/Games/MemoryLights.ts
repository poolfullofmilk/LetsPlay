// Memory Lights, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import MemoryLights, { type Light, type MemoryLightsGame, briskFor, grace, lead, length, middle, padRadius, padSpots, restFor, showFor, spareFor, stepFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/MemoryLights.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, boardWidth, hudHeight, pillHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

type Timed = Effect & { now: number };

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed: number): MemoryLightsGame => MemoryLights.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const soundsOf = (effects: Timed[]) => effects.filter((effect): effect is Extract<Timed, { kind: "sound" }> => effect.kind === "sound");

const clickAt = (game: MemoryLightsGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    MemoryLights.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

const press = (game: MemoryLightsGame, slot: number, pad: number, now: number, lag = 0) => clickAt(game, slot, padSpots[pad], now, lag);

// Ticks The Host At 60 Hz, Players Acting First
const simulate = (game: MemoryLightsGame, from: number, to: number, act: (now: number) => void = () => {}, after: (now: number) => void = () => {}) => {
    const effects: Timed[] = [];
    let now = from;
    for (; now < to; now += frame) {
        act(now);
        const pushed: Effect[] = [];
        MemoryLights.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        after(now);
        if (MemoryLights.done(game, now)) break;
    }
    return { effects, now };
};

// Ticks Until The First Round's Playback Opens
const openOf = (game: MemoryLightsGame) => {
    for (let now = goAt; now < goAt + 20000; now += frame) {
        MemoryLights.tick(game, now, {}, {}, []);
        if (game.round && now >= game.playFrom) return now;
    }
    return Infinity;
};

// Bots Play Back At Their Pace, Failing In One Round
const botsOf = (game: MemoryLightsGame, slots: number[], pace: number, failIn: { [slot: number]: number } = {}) => (now: number) => {
    if (!game.round || game.endedAt !== null || now < game.playFrom) return;
    for (const slot of slots) {
        const step = game.steps[slot] ?? 0;
        if (game.away?.has(slot) || game.out[slot] !== undefined || step >= game.lights.length || now < game.playFrom + (step + 1) * pace) continue;
        const pad = game.lights[step].pad;
        press(game, slot, game.round === failIn[slot] && step === game.lights.length - 1 ? (pad + 1) % padSpots.length : pad, now);
    }
};

const layoutChecks = (check: Check) => {
    const apart = padSpots.every((spot, index) => padSpots.slice(index + 1).every((other) => Math.hypot(other.x - spot.x, other.y - spot.y) > padRadius * 2 + 50));
    const ring = padSpots.every((spot) => Math.abs(Math.hypot(spot.x - middle.x, spot.y - middle.y) - 300) < 1);
    const between = middle.x === boardWidth / 2 && Math.abs(middle.y - (MemoryLights.noticeTop + pillHeight + boardHeight - hudHeight) / 2) <= 5;
    const clear = padSpots.every((spot) => spot.y - padRadius > MemoryLights.noticeTop + pillHeight && spot.y + padRadius < boardHeight - hudHeight);
    check("six pads on a ring of 300 midway between the notice and the pills, apart and clear of hud, notice and pills", padSpots.length === 6 && apart && ring && between && clear);
};

const sequenceChecks = (check: Check) => {
    // Quick Bots That Never Fail Play Every Round There Is
    const game = gameOf(2, 3);
    const rounds: { pads: number[]; litFor: number; playFrom: number }[] = [];
    const { now: ended } = simulate(game, goAt, goAt + length + 2000, botsOf(game, [0, 1], 350), () => {
        if (game.round > rounds.length) rounds.push({ pads: game.lights.map((light) => light.pad), litFor: game.litFor, playFrom: game.playFrom });
    });
    const grows = rounds.every((round, index) => round.pads.length === 3 + index && (!index || isDeepStrictEqual(round.pads.slice(0, -1), rounds[index - 1].pads)));
    const repeats = rounds.at(-1)!.pads.filter((pad, index, pads) => index && pad === pads[index - 1]).length;
    check("3 lights first, then the same lights plus one each round, never a pad twice running", rounds.length >= 5 && grows && repeats === 0, rounds.at(-1)!.pads.join(""));
    check("each light shows 600 ms, 25 ms less a round down to 450", rounds.every((round, index) => round.litFor === Math.max(450, 600 - 25 * index)) && rounds.at(-1)!.litFor === 450, rounds.map((round) => round.litFor).join(", "));
    const fits = rounds.every((round) => round.playFrom + round.pads.length * briskFor <= goAt + length) && ended + showFor(rounds.length + 1) + (rounds.length + 3) * briskFor > goAt + length;
    check("quick players reach 9 lights, a round starts only with 0.5 s a light left to play", rounds.length === 7 && fits && ended < goAt + length && game.longest[0] === 9, `${rounds.length} rounds, ended ${((ended - goAt) / 1000).toFixed(1)} s in`);
    // A Slow Table Gets No Round It Cannot Play Back
    const slow = gameOf(2, 3);
    const { now: slowEnd } = simulate(slow, goAt, goAt + length + 2000, botsOf(slow, [0, 1], 600));
    check("a slow table ends early rather than start a round it cannot play", slow.round === 6 && slow.endedAt !== null && slowEnd < goAt + length - 5000, `${slow.round} rounds, ended ${((slowEnd - goAt) / 1000).toFixed(1)} s in`);
    check("playback lasts 1.5 s a light plus 2 s", game.playUntil - game.playFrom === game.lights.length * stepFor + spareFor);
};

const leadChecks = (check: Check) => {
    const game = gameOf(3, 5);
    const lights: Light[] = [];
    let early = 0;
    let missing = 0;
    let before = 0;
    const { effects, now: ended } = simulate(game, goAt - 1000, goAt + 30000, botsOf(game, [0, 1, 2], 400), (now) => {
        if (game.round && !lights.includes(game.lights[0])) lights.push(...game.lights);
        const view = MemoryLights.view(game, now);
        if (now < goAt && (view.round || view.lights.length)) before++;
        if (view.lights.some((light) => light.at - lead > now)) early++;
        if (game.lights.some((light) => light.at - lead <= now && !view.lights.includes(light))) missing++;
    });
    check("nothing happens before go, no light reaches the view before 150 ms ahead", before === 0 && early === 0 && missing === 0 && effects.every((effect) => effect.now >= goAt) && lights.length > 20, `${early} early, ${missing} missing`);
    const tones = soundsOf(effects).filter((sound) => sound.slot === undefined);
    const due = lights.filter((light) => light.at - lead < ended);
    const matched = tones.length === due.length && tones.every((tone, index) => tone.name === `pad${due[index].pad}` && tone.at === due[index].at);
    check("every tone goes out 150 ms ahead with its light's moment, for every page", matched && tones.every((tone) => tone.at! - tone.now <= lead && tone.at! - tone.now > lead - frame), `${tones.length} tones for ${due.length} lights`);
};

const playbackChecks = (check: Check) => {
    const game = gameOf(3, 7);
    const open = openOf(game);
    const pads = game.lights.map((light) => light.pad);
    const early = press(game, 0, pads[0], game.playFrom - 20);
    const empty = clickAt(game, 2, middle, game.playFrom + 100);
    const right = press(game, 0, pads[0], game.playFrom + 100);
    const wrong = press(game, 1, (pads[0] + 1) % padSpots.length, game.playFrom + 100);
    const after = press(game, 1, pads[0], game.playFrom + 200);
    const double = press(game, 0, pads[0], game.playFrom + 250);
    check("a click before playback or off the pads counts for nothing", early.length === 0 && empty.length === 0 && game.steps[2] === 0 && game.out[2] === undefined);
    check("a right pad plays its tone to you alone and moves you on", game.steps[0] === 1 && isDeepStrictEqual(right, [{ kind: "sound", name: `pad${pads[0]}`, slot: 0 }]));
    check("a double click on the pad just pressed counts as one press", double.length === 0 && game.out[0] === undefined && game.steps[0] === 1);
    check("a wrong pad puts you out with the out sound to you alone", game.out[1] === 1 && isDeepStrictEqual(wrong, [{ kind: "sound", name: "out", slot: 1 }]) && after.length === 0 && game.steps[1] === 0);
    pads.slice(1).forEach((pad, index) => press(game, 0, pad, game.playFrom + 300 + index * 200));
    const finished = game.rounds[0] === 1 && game.longest[0] === 3 && game.taken[0] === 300 + (pads.length - 2) * 200;
    // Slot 2 Never Plays, The Round Waits For The Deadline
    const { effects } = simulate(game, open, game.playUntil + grace + frame * 2);
    const outs = soundsOf(effects).filter((sound) => sound.name === "out");
    const waited = game.endedAt !== null && game.endedAt >= game.playUntil + grace && game.endedAt <= game.playUntil + grace + frame + 1;
    check("finishing early waits for the others, too slow is out after the deadline", finished && waited && game.out[2] === 1 && game.out[0] === undefined && outs.length === 1 && outs[0].slot === 2, `taken ${game.taken[0]} ms, ended ${game.endedAt! - game.playUntil} ms after the deadline`);
};

const lagChecks = (check: Check) => {
    const game = gameOf(2, 9);
    openOf(game);
    const pads = game.lights.map((light) => light.pad);
    pads.slice(0, -1).forEach((pad, index) => press(game, 0, pad, game.playFrom + 300 * (index + 1)));
    // The Board Holds Lag To 150 Ms, However Far The Friend
    const gun = press(game, 1, pads[0], game.playFrom + 100, 150);
    const late = press(game, 0, pads.at(-1)!, game.playUntil + 100, 120);
    const tooLate = press(game, 1, pads[0], game.playUntil + 200, 150);
    const counted = late.length === 1 && game.rounds[0] === 1 && game.taken[0] === game.playUntil - 20 - game.playFrom;
    check("a click counts at its arrival minus its lag, 150 ms at most", counted && gun.length === 0 && tooLate.length === 0 && game.steps[1] === 0, `taken ${game.taken[0]} ms`);
};

const awayChecks = (check: Check) => {
    const game = gameOf(3, 11);
    game.away = new Set([2]);
    openOf(game);
    for (const slot of [0, 1]) game.lights.forEach((light, index) => press(game, slot, light.pad, game.playFrom + 200 * (index + 1)));
    simulate(game, game.playFrom, game.playFrom + 1000);
    check("an away player never holds a round up and is not put out", game.endedAt !== null && game.endedAt < game.playFrom + frame && game.out[2] === undefined && game.rounds[2] === 0);

    // Everyone Present Out Ends It After The Rest
    const ending = gameOf(3, 13);
    ending.away = new Set([2]);
    openOf(ending);
    for (const slot of [0, 1]) press(ending, slot, (ending.lights[0].pad + 1) % padSpots.length, ending.playFrom + 100);
    const { now: over } = simulate(ending, ending.playFrom, ending.playFrom + 5000);
    const rested = ending.endedAt !== null && over >= ending.endedAt + restFor && over < ending.endedAt + restFor + frame;
    check("the game ends once everyone present is out, after a short rest", ending.out[0] === 1 && ending.out[1] === 1 && rested && MemoryLights.done(ending, over));
};

const hiddenChecks = (check: Check) => {
    const game = gameOf(4, 15);
    let wrong = 0;
    let shown = 0;
    let hidden = 0;
    simulate(game, goAt, goAt + 25000, botsOf(game, [0, 1, 2, 3], 400), (now) => {
        const marks = MemoryLights.marks(game, now);
        const view = MemoryLights.view(game, now);
        const all = game.slots.every((slot) => marks[slot]?.hidden === true) && view.hidden;
        const none = !Object.keys(marks).length && !view.hidden;
        if (game.round && game.endedAt === null && now >= game.playFrom) {
            hidden++;
            if (!all) wrong++;
        } else if (!game.round || game.endedAt !== null || now < game.playFrom - lead) {
            shown++;
            if (!none) wrong++;
        }
    });
    check("every pointer hides just before playback, until the round settles", wrong === 0 && hidden > 100 && shown > 100, `${wrong} wrong of ${hidden + shown}`);
};

const rankChecks = (check: Check) => {
    const game = gameOf(5, 17);
    Object.assign(game, { rounds: { 0: 3, 1: 3, 2: 2, 3: 0, 4: 0 }, taken: { 0: 9000, 1: 8000, 2: 3000, 3: 0, 4: 0 }, longest: { 0: 5, 1: 5, 2: 4, 3: 0, 4: 0 }, out: { 2: 3 } });
    const standings = MemoryLights.standings(game);
    const order = [...standings].sort((first, second) => second.score - first.score).map((standing) => standing.slot);
    const tied = standings[3].score === standings[4].score;
    check("ranked by rounds completed, then by less time, equal is a tie", order.slice(0, 3).join() === "1,0,2" && tied, order.join());
    const award = MemoryLights.award(game);
    check("elephant goes to the longest sequence played back", award.title === "Elephant" && !award.lowest && isDeepStrictEqual(award.entries.map((entry) => entry.text), ["5 Lights", "5 Lights", "4 Lights"]) && award.entries[0].value === 5);
    const view = MemoryLights.view(game, goAt);
    check("score pills show rounds completed, or Out", MemoryLights.scoreOf(view, 0) === "3" && MemoryLights.scoreOf(view, 2) === "Out" && MemoryLights.scoreOf(view, 3) === "0");
};

// A Whole Bot Game: Outs, Someone Away, Every Page Drawn
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 20 + count);
    const slots = slotsOf(count);
    const bots = botsOf(game, slots, 420, Object.fromEntries(slots.map((slot) => [slot, 2 + slot])));
    const positions = Object.fromEntries(slots.map((slot) => [slot, { x: 300 + slot * 180, y: 520 }]));
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    const { effects, now: ended } = simulate(
        game,
        goAt - 1000,
        goAt + length + 1000,
        (now) => {
            game.away = new Set(count > 2 && now > goAt + 8000 && now < goAt + 16000 ? [count - 1] : []);
            bots(now);
        },
        (now) => {
            if (Math.round(now / frame) % 6) return;
            const view = MemoryLights.view(game, now);
            largest = Math.max(largest, JSON.stringify(view).length);
            if (!survivesJson(view)) faults.push("view");
            for (const you of [0, count - 1, 9]) {
                try {
                    const context = fakeContext();
                    MemoryLights.draw(context, view, { now, positions, you });
                    calls += context.calls.count;
                    if (MemoryLights.control().mode !== "point") faults.push("control");
                    MemoryLights.scoreOf(view, you);
                } catch (error) {
                    faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
                }
            }
        },
    );
    if (!effects.every(survivesJson)) faults.push("effect");
    const award = MemoryLights.award(game);
    const ranked = MemoryLights.standings(game).length === count && award.entries.every((entry) => entry.text === `${entry.value} Lights`);
    check(`a whole game with ${count} players runs, views and draws on every page`, !faults.length && ranked && MemoryLights.done(game, ended) && largest < 2000 && calls > 1000, faults.length ? [...new Set(faults)].join("; ") : `${game.round} rounds, view ${largest} bytes, ${((ended - goAt) / 1000).toFixed(1)} s`);
};

export async function run({ check, fakeContext }: Harness) {
    layoutChecks(check);
    sequenceChecks(check);
    leadChecks(check);
    playbackChecks(check);
    lagChecks(check);
    awayChecks(check);
    hiddenChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 8);
}

import { isDeepStrictEqual } from "node:util";
import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import SafeCracker, { type Kind, type Safe, type SafeCrackerGame, crackOn, dial, doors, fresh, gapOf, jamFor, marks, nearness, numberAt, numbersApart, numbersOf, ringReach, rounds, safes, showFor, spotOf, targetOf, trembleFrom, tried, within } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/SafeCracker.ts";
import { pictureWords } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Pictures.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { answerFor, firstAfter, grace, lead, placePoints } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { type Check, type FakeContext, type Harness, type Timed, frame, goAt, playersOf, slotsOf, sounds, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed: number): SafeCrackerGame => SafeCracker.start(slotsOf(count), seeded(seed), goAt);

const turnTo = (game: SafeCrackerGame, slot: number, number: number, now: number, lag = 0) => {
    const effects: Effect[] = [];
    SafeCracker.click(game, slot, { kind: "click", ...spotOf(number), lag }, now, effects);
    return effects;
};

const simulate = (game: SafeCrackerGame, from: number, to: number, act: (now: number) => void = () => {}, positions: Parameters<typeof SafeCracker.tick>[2] = {}) => {
    const effects: Timed[] = [];
    let now = from;
    for (; now < to; now += frame) {
        const pushed: Effect[] = [];
        SafeCracker.tick(game, now, positions, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        act(now);
        if (SafeCracker.done(game, now)) break;
    }
    return { effects, now };
};

const toSafe = (game: SafeCrackerGame, round = 1, from = goAt): Safe => {
    for (let now = from; now < from + 120000; now += frame) {
        SafeCracker.tick(game, now, {}, {}, []);
        if (game.round === round && game.safe && game.endedAt === null) return game.safe;
    }
    throw new Error(`No Safe ${round}`);
};

const openAll = (game: SafeCrackerGame, slot: number, safe: Safe, after: number, lag = 0) => safe.numbers.flatMap((number, bolt) => turnTo(game, slot, number, safe.at + after + bolt * 100 + lag, lag));

const kinds = Object.keys(doors) as Kind[];
const safeOf = (kind: Kind, numbers: number[]): Safe => ({ round: 1, kind, numbers, lies: kind === "lying" ? [10] : [], rings: kind === "rings" ? numbers.map((_, bolt) => bolt % 3) : [], loot: "Duck", at: 0, until: 15000 });
const placeOf = (safe: Safe, bolt: number, at: number) => spotOf(targetOf(safe, bolt, at), safe.kind === "rings" ? ringReach[safe.rings[bolt]] : 250);

const dialChecks = (check: Check) => {
    const turned = [0, 25, 50, 75, 99].every((number) => gapOf(numberAt(spotOf(number)), number) < 0.001 && gapOf(numberAt(spotOf(number, 90)), number) < 0.001);
    check("the pointer's angle turns the dial from 0 to 99, at any distance", turned && numberAt({ x: dial.x, y: dial.y - 100 }) === 0 && gapOf(98, 3) === 5);
    const random = seeded(3);
    const sets = Array.from({ length: 300 }, (_, index) => numbersOf(random, 2 + (index % 5)));
    const close = sets.filter((set) => set.some((one, index) => one < 0 || one >= marks || set.some((other, place) => place !== index && gapOf(one, other) < numbersApart)));
    check("the numbers of a safe never lie within 15 of each other", !close.length && new Set(sets.flat()).size === marks);
    const safe = safeOf("plain", [97, 40]);
    const near = [97, 88, 79, 6, 15, 40].map((number) => Number(nearness(safe, fresh(0), spotOf(number), 0).toFixed(2)));
    check("the needle swings within 18, more the nearer, the same on both sides", isDeepStrictEqual(near, [1, 0.5, 0, 0.5, 0, 0]) && trembleFrom === 18 && nearness(safe, { ...fresh(0), found: [0, 1] }, spotOf(97), 0) === 0, near.join());
};

const kindChecks = (check: Check) => {
    const faults: string[] = [];
    const plans = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
        const game = gameOf(4, seed);
        plans.add(game.kinds.join());
        if (game.kinds[0] !== "plain" || new Set(game.kinds).size !== rounds || new Set(game.loot).size !== rounds || !game.loot.every((word) => pictureWords.includes(word))) faults.push(`seed ${seed}`);
    }
    check("11 kinds of safe, six other ones in every game with six other things inside", !faults.length && kinds.length === 11 && plans.size > 55 && new Set(kinds.map((kind) => doors[kind].frame)).size === kinds.length, `${plans.size} plans`);

    const stuck = kinds.filter((kind) => {
        const safe = safeOf(kind, [30, 60, 90]);
        let crack = fresh(0);
        for (const [turn, at] of [2000, 5000, 9000].entries()) {
            const near = nearness(safe, crack, placeOf(safe, turn, at), at);
            crack = tried(crack, safe, placeOf(safe, turn, at), at);
            if (near < 0.99 || crack.found.length !== turn + 1) return true;
        }
        return false;
    });
    check("every kind of safe swings fully on its number and opens there", !stuck.length, stuck.join());
    const [turning, creeping, lying, rings, anyOrder] = (["turning", "creeping", "lying", "rings", "any"] as const).map((kind) => safeOf(kind, [30, 60]));
    check("a turning dial carries its number along, a creeping one walks each way", Math.round(targetOf(turning, 0, 10000)) === 60 && Math.round(targetOf(creeping, 0, 10000)) === 12 && Math.round(targetOf(creeping, 1, 10000)) === 78);
    const lie = nearness(lying, fresh(0), spotOf(10), 500);
    check("a lie swings half as far and never opens", lie === 0.5 && tried(fresh(0), lying, spotOf(10), 500).jammed === 10);
    check("three rings want the right one, and in any order the second may go first", nearness(rings, fresh(0), spotOf(30, ringReach[1]), 500) === 0 && tried(fresh(0), rings, spotOf(30, ringReach[1]), 500).jammed === 30 && isDeepStrictEqual(tried(fresh(0), anyOrder, spotOf(60), 500).found, [1]));
};

const crackChecks = (check: Check) => {
    const safe = safeOf("plain", [30, 60]);
    const start = fresh(0);
    const opens = [28, 30, 32].every((number) => tried(start, safe, spotOf(number), 500).found.length === 1);
    const missed = [27, 33, 60].every((number) => tried(start, safe, spotOf(number), 500).found.length === 0);
    check("a click within 2 slides the bolt back, in order", opens && missed && within === 2);
    const jammed = tried(start, safe, spotOf(80), 500);
    const during = tried(jammed, safe, spotOf(30), 500 + jamFor - 1);
    const after = tried(jammed, safe, spotOf(30), 500 + jamFor);
    check("a click too far off jams the dial 0.8 s", jammed.jammed === 80 && !during.found.length && during.since === 500 && after.found.length === 1 && after.jammed === null && jamFor === 800);

    const page = { you: 0, now: 1020, clickedAt: 1000, pointer: spotOf(30), secret: null };
    const shown = crackOn(safe, page).found.length;
    const answered = crackOn(safe, { ...page, now: 1200, secret: { ...fresh(1004), found: [0] } }).found.length;
    const unheard = crackOn({ ...safe, at: 1 }, { ...page, now: 1000 + answerFor - 1 }).found.length;
    const gone = crackOn({ ...safe, at: 1 }, { ...page, now: 1000 + answerFor }).found.length;
    check("your own bolt slides at the click, counts once and goes back when the host never took it", [shown, answered, unheard, gone].join() === "1,1,1,0", [shown, answered, unheard, gone].join());
};

const clickChecks = (check: Check) => {
    const game = gameOf(3, 5);
    const safe = toSafe(game);
    const early = turnTo(game, 0, safe.numbers[0], safe.at - 5);
    const centre: Effect[] = [];
    SafeCracker.click(game, 0, { kind: "click", ...dial, lag: 0 }, safe.at + 100, centre);
    check("nothing counts before the safe is there or on the hub of the dial", !early.length && !centre.length && safe.at === goAt + firstAfter && !game.cracks[0]);
    const first = sounds(turnTo(game, 0, safe.numbers[0], safe.at + 900));
    const wrong = sounds(turnTo(game, 0, safe.numbers[1] + 30, safe.at + 1000));
    const stuck = turnTo(game, 0, safe.numbers[1], safe.at + 1500);
    const last = sounds(turnTo(game, 0, safe.numbers[1], safe.at + 1900 + 120, 120));
    check("each bolt found pays 1 at once, a jam takes no click, the time is the seen one", first === "ding 0" && wrong === "bump 0" && !stuck.length && last === "perfect 0" && game.points[0] === 2 && game.times[0] === 1900, `${first}, ${wrong}, ${last}, ${game.times[0]}`);
    const view = SafeCracker.view(game);
    check("the view says how many bolts each has, the secret only your own", isDeepStrictEqual(view.open, { 0: 2 }) && isDeepStrictEqual(SafeCracker.secret(game, 0), game.cracks[0]) && SafeCracker.secret(game, 1) === null);
    const late = gameOf(2, 6);
    const other = toSafe(late);
    check("the last click counts by seen time", !turnTo(late, 0, other.numbers[0], other.until).length && sounds(turnTo(late, 0, other.numbers[0], other.until + 100, 120)) === "ding 0");
};

const prizeChecks = (check: Check) => {
    const game = gameOf(6, 8);
    const safe = toSafe(game);
    openAll(game, 1, safe, 2000);
    openAll(game, 2, safe, 3000);
    openAll(game, 3, safe, 4000);
    openAll(game, 4, safe, 3950, grace - 10);
    const thirdAt = safe.at + game.times[4];
    simulate(game, thirdAt, thirdAt + grace + frame * 2);
    const closed = game.endedAt !== null && game.endedAt >= thirdAt + grace && game.endedAt < thirdAt + grace + frame * 2;
    check("the first three by seen time get 3, 2 and 1, and the safe closes 150 ms after the third", closed && placePoints.join() === "3,2,1" && [0, 1, 2, 3, 4].map((slot) => game.points[slot]).join() === "0,5,4,2,3", JSON.stringify(game.points));

    const timed = gameOf(3, 9);
    const slow = toSafe(timed);
    openAll(timed, 0, slow, 2000);
    const before = simulate(timed, slow.at + 2000, slow.until + grace - frame);
    const open = timed.endedAt === null;
    simulate(timed, before.now, slow.until + grace + frame);
    check("otherwise it closes when time is up", open && timed.endedAt !== null && slow.until - slow.at === safes[0].time && timed.nextAt === timed.endedAt + showFor);

    const away = gameOf(3, 10);
    const there = toSafe(away);
    away.away = new Set([2]);
    away.slots = [0, 2];
    openAll(away, 0, there, 2000);
    simulate(away, there.at + 2200, there.at + 2200 + frame * 2);
    check("it never waits for whoever is away or gone", away.endedAt !== null && SafeCracker.standings(away).map((standing) => standing.slot).join() === "0,2" && away.points[2] === 0);
};

const soundChecks = (check: Check) => {
    const game = gameOf(2, 12);
    const safe = toSafe(game);
    const positions = { 0: spotOf(0), 1: spotOf(50) };
    const heard: Timed[] = [];
    for (let turn = 0; turn < 100; turn++) {
        positions[0] = spotOf(turn);
        heard.push(...simulate(game, safe.at + turn * 40, safe.at + turn * 40 + frame, () => {}, positions).effects);
    }
    const own = heard.flatMap((effect) => (effect.kind === "sound" ? [effect] : []));
    const full = own.filter((effect) => effect.name === "tick").length;
    check("the dial ticks while it turns, fuller near the number, and is silent when still", own.every((effect) => effect.slot === 0) && own.length > 12 && own.length <= 20 && full >= 5 && full <= 9, `${own.length} ticks, ${full} full`);
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 20 + count);
    const again = gameOf(count, 20 + count);
    const random = seeded(count);
    const faults: string[] = [];
    const phases = new Set<string>();
    const bolts: number[] = [];
    const next: Record<string, number> = {};
    let [largest, calls, seen, early] = [0, 0, 0, 0];
    const { effects, now: ended } = simulate(game, goAt - 1000, goAt + 160000, (now) => {
        const safe = game.safe;
        if (count > 2) game.away = new Set(now > goAt + 6000 && now < goAt + 14000 ? [count - 1] : []);
        if (safe) bolts[safe.round - 1] = safe.numbers.length;
        for (const slot of game.slots) {
            if (!safe || game.away?.has(slot) || slot in game.times || now < safe.at) continue;
            const crack = game.cracks[slot] ?? fresh(safe.at);
            const open = safe.numbers.findIndex((_, bolt) => !crack.found.includes(bolt));
            const key = `${safe.round} ${slot} ${open} ${crack.tries}`;
            next[key] ??= now + 1200 + random() * 5000;
            if (now >= next[key]) SafeCracker.click(game, slot, { kind: "click", ...placeOf(safe, open, now - slot * 10), lag: slot * 10 }, now, []);
            else if (random() < 0.002) turnTo(game, slot, Math.floor(random() * marks), now, slot * 10);
        }
        if (seen++ % 18) return;
        const view = SafeCracker.view(game);
        if (safe && safe.at - now > lead) early++;
        if (safe) phases.add(view.endedAt !== null ? "end" : now >= safe.at ? "crack" : "lead");
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, 9]) {
            try {
                const context = fakeContext();
                const spot = spotOf((now / 60) % marks);
                SafeCracker.draw(context, view, { now, you, positions: { [you]: spot }, pointer: spot, clickedAt: now - 40, secret: JSON.parse(JSON.stringify(SafeCracker.secret(game, you))), players: playersOf(count) });
                calls += context.calls.count;
            } catch (error) {
                faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
            }
        }
    });
    if (!effects.every(survivesJson)) faults.push("effect");
    const award = SafeCracker.award(game);
    const seconds = (ended - goAt) / 1000;
    const longest = safes.reduce((sum, safe) => sum + safe.time + grace + showFor, firstAfter) / 1000 + 1;
    check(
        `a whole game with ${count} players runs, views and draws in every phase`,
        !faults.length && early === 0 && phases.has("crack") && phases.has("end") && game.round === rounds && bolts.join() === "2,2,3,3,3,4" && largest < 1200 && calls > 1000 && seconds < longest && isDeepStrictEqual(toSafe(again).numbers, toSafe(gameOf(count, 20 + count)).numbers),
        faults.length ? [...new Set(faults)].join("; ") : `view ${largest} bytes, ${seconds.toFixed(1)} s, ${JSON.stringify(game.points)}`,
    );
    check(`Light Fingers with ${count} players is the fastest safe`, award.title === "Light Fingers" && award.lowest && award.entries.length > 0 && award.entries.every((entry) => /^\d+\.\ds$/.test(entry.text) && entry.value === game.fastest[entry.slot]), award.entries.map((entry) => entry.text).join());
};

export async function run({ check, fakeContext }: Harness) {
    dialChecks(check);
    kindChecks(check);
    crackChecks(check);
    clickChecks(check);
    prizeChecks(check);
    soundChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

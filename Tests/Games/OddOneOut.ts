// Odd One Out, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import OddOneOut, { type Field, type OddOneOutGame, claimWindow, fieldOf, firstAfter, lead, lockFor, reach, revealFor, roundFor, rounds } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/OddOneOut.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, boardWidth, edge, hudHeight, pillHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

type Timed = Effect & { now: number };

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed: number): OddOneOutGame => OddOneOut.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const oddOf = (field: Field) => field.spots[field.odd];
const wrongOf = (field: Field) => field.spots[(field.odd + 1) % field.spots.length];

const clickAt = (game: OddOneOutGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    OddOneOut.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

// Ticks The Host At 60 Hz, Players Acting First
const simulate = (game: OddOneOutGame, from: number, to: number, act: (now: number) => void = () => {}, after: (now: number) => void = () => {}) => {
    const effects: Timed[] = [];
    let now = from;
    for (; now < to; now += frame) {
        act(now);
        const pushed: Effect[] = [];
        OddOneOut.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        after(now);
        if (OddOneOut.done(game, now)) break;
    }
    return { effects, now };
};

// Ticks Until The Next Field Shows
const toField = (game: OddOneOutGame, from: number) => {
    const round = game.round;
    for (let now = from; now < from + 30000; now += frame) {
        OddOneOut.tick(game, now, {}, {}, []);
        if (game.round > round && game.field && now >= game.field.at) return game.field;
    }
    throw new Error("No Field Showed");
};

// Bots Click The Odd One After Reacting, Some Miss First
const botsOf = (game: OddOneOutGame, slots: number[], missEvery = 0) => (now: number) => {
    const field = game.field;
    if (!field || game.endedAt !== null) return;
    for (const slot of slots) {
        if (game.away?.has(slot) || game.found.includes(slot)) continue;
        const reaction = 500 + slot * 140 + field.spots.length * 12;
        const missing = missEvery > 0 && (field.round + slot) % missEvery === 0;
        if (missing && now >= field.at + reaction - 400 && now < field.at + reaction - 400 + frame) clickAt(game, slot, wrongOf(field), now, slot * 20);
        if (now >= field.at + reaction && now < field.at + reaction + frame) clickAt(game, slot, oddOf(field), now, slot * 20);
    }
};

const fieldChecks = (check: Check) => {
    // Every Round Of 40 Seeds: Count, Kind, Room, Plain Difference
    const counts = [16, 19, 22, 25, 27, 30, 33, 36];
    const kinds = ["shape", "shape", "shape", "shade", "shade", "shade", "turn", "turn"];
    const symmetry: { [shape: string]: number } = { square: 90, diamond: 90, plus: 90, hexagon: 60, star: 72, triangle: 120 };
    const extent = 60;
    const noticeBottom = OddOneOut.noticeTop + pillHeight;
    const layouts = new Set<string>();
    const faults: string[] = [];
    let narrowest = Infinity;
    for (let seed = 1; seed <= 40; seed++) {
        const random = seeded(seed);
        for (let round = 1; round <= rounds; round++) {
            const field = fieldOf(random, round, 1000);
            const { look, oddLook } = field;
            layouts.add(JSON.stringify(field.spots));
            if (field.spots.length !== counts[round - 1] || field.kind !== kinds[round - 1] || field.odd < 0 || field.odd >= field.spots.length) faults.push(`round ${round} shape`);
            const inside = field.spots.every((spot) => spot.x - extent >= edge && spot.x + extent <= boardWidth - edge && spot.y - extent >= noticeBottom && spot.y + extent <= boardHeight - hudHeight);
            const apart = field.spots.every((spot, index) => field.spots.slice(index + 1).every((other) => Math.hypot(other.x - spot.x, other.y - spot.y) > reach * 2));
            if (!inside || !apart) faults.push(`round ${round} room`);
            const turned = Math.abs(oddLook.turn - look.turn) % (symmetry[look.shape] ?? 360);
            const differs =
                field.kind === "shape"
                    ? oddLook.shape !== look.shape && oddLook.alpha === look.alpha && oddLook.turn === look.turn
                    : field.kind === "shade"
                      ? oddLook.shape === look.shape && Math.abs(oddLook.alpha - look.alpha) >= 0.15 - 1e-9 && oddLook.alpha <= 1 && oddLook.alpha >= 0.3
                      : oddLook.shape === look.shape && Math.min(turned, (symmetry[look.shape] ?? 360) - turned) >= 20 && look.shape in symmetry;
            if (!differs) faults.push(`round ${round} odd ${JSON.stringify([look, oddLook])}`);
            if (field.kind === "turn") narrowest = Math.min(narrowest, Math.min(turned, symmetry[look.shape] - turned));
        }
    }
    check("fields grow from 16 to 36 shapes, odd by shape, then shade, then turn", !faults.some((fault) => fault.endsWith("shape")), faults.slice(0, 2).join("; "));
    check("every field is fresh, one shape a cell, clear of label, notice, sides and pills", layouts.size === 40 * rounds && !faults.some((fault) => fault.endsWith("room")), faults.slice(0, 2).join("; "));
    check("the odd one always differs plainly: another shape, 15% shade, 20 degrees", !faults.some((fault) => fault.includes(" odd ")), faults.length ? faults.slice(0, 2).join("; ") : `narrowest turn ${narrowest} degrees`);
};

const leadChecks = (check: Check) => {
    const game = gameOf(3, 5);
    const shows: number[] = [];
    let early = 0;
    let before = 0;
    simulate(game, goAt - 1000, goAt + 60000, botsOf(game, [0, 1, 2]), (now) => {
        const view = OddOneOut.view(game);
        if (now < goAt + firstAfter - lead && view.field) before++;
        if (view.field && view.field.at - now > lead) early++;
        if (view.field && !shows.includes(view.field.at)) shows.push(view.field.at);
    });
    check("a field reaches the view only 150 ms before it shows, the first after go", early === 0 && before === 0 && shows.length === rounds && shows[0] === goAt + firstAfter, `${early} early, ${shows.length} fields`);
    check("every pointer is hidden all game", game.slots.every((slot) => OddOneOut.marks(game)[slot]?.hidden === true));
};

const raceChecks = (check: Check) => {
    const race = gameOf(4, 3);
    const field = toField(race, goAt);
    const odd = oddOf(field);
    const sounds = [clickAt(race, 0, odd, field.at + 300), clickAt(race, 1, odd, field.at + 320, 140), clickAt(race, 2, odd, field.at + 330), clickAt(race, 3, odd, field.at + 335)];
    simulate(race, field.at + 336, field.at + 400);
    const firstOnly = race.finds.length === 1 && race.finds[0].slot === 1 && race.endedAt === null;
    simulate(race, field.at + 400, field.at + 700);
    const placed = isDeepStrictEqual(race.finds, [
        { slot: 1, points: 3 },
        { slot: 0, points: 2 },
        { slot: 2, points: 1 },
    ]);
    const hits = sounds.every((effects, slot) => isDeepStrictEqual(effects, [{ kind: "sound", name: "hit", slot }]));
    check("the first three by seen time get 3, 2 and 1, each place sure after 150 ms", firstOnly && placed && hits && race.points[3] === 0 && race.fastest[1] === 180, JSON.stringify(race.points));
    const ended = race.endedAt !== null && race.endedAt >= field.at + 330 + claimWindow && race.endedAt <= field.at + 330 + claimWindow + frame + 1;
    check("three finds end the round, the reveal shows 1.5 s", ended && race.nextAt === race.endedAt! + revealFor && race.found.includes(3), `ended ${race.endedAt! - field.at} ms in`);
};

const lockChecks = (check: Check) => {
    const game = gameOf(2, 5);
    const field = toField(game, goAt);
    const before = clickAt(game, 1, oddOf(field), field.at - 10);
    const lagged = clickAt(game, 1, oddOf(field), field.at + 100, 400);
    const empty = clickAt(game, 1, { x: 20, y: 600 }, field.at + 200);
    const miss = clickAt(game, 0, wrongOf(field), field.at + 200);
    const locked = clickAt(game, 0, oddOf(field), field.at + 900);
    const free = clickAt(game, 0, oddOf(field), field.at + 250 + lockFor);
    const missed = isDeepStrictEqual(miss, [{ kind: "sound", name: "miss", slot: 0 }]) && game.lockedUntil[0] === field.at + 200 + lockFor;
    check("a wrong shape locks your clicks for 1 s, the miss sound to you alone", missed && locked.length === 0 && free.length === 1 && game.found.includes(0));
    check("a click before the field shows, lag capped at 150 ms, or on empty space is nothing", before.length === 0 && lagged.length === 0 && empty.length === 0 && game.lockedUntil[1] === undefined && !game.found.includes(1));
};

const endChecks = (check: Check) => {
    // Nobody Finds It, Then A Click In Flight Arrives Late
    const quiet = gameOf(3, 9);
    const field = toField(quiet, goAt);
    simulate(quiet, field.at, field.until + 100);
    const inFlight = clickAt(quiet, 0, oddOf(field), field.until + 100, 120);
    const tooLate = clickAt(quiet, 1, oddOf(field), field.until + 120);
    simulate(quiet, field.until + 100, field.until + claimWindow + frame * 2);
    const ended = quiet.endedAt !== null && quiet.endedAt >= field.until + claimWindow && quiet.endedAt <= field.until + claimWindow + frame + 1;
    check("a round ends after 8 s and the 150 ms wait, a click seen in time still counts", ended && inFlight.length === 1 && tooLate.length === 0 && quiet.points[0] === 3 && field.until - field.at === roundFor);
    const revealed = quiet.endedAt!;
    const next = toField(quiet, revealed + frame);
    check("the next field shows when the 1.5 s reveal ends, fresh", next.round === 2 && next.at === revealed + revealFor && !isDeepStrictEqual(next.spots, field.spots));

    // Two Players Both Found It, Or Everyone Present Did
    const pair = gameOf(2, 11);
    const paired = toField(pair, goAt);
    clickAt(pair, 0, oddOf(paired), paired.at + 300);
    clickAt(pair, 1, oddOf(paired), paired.at + 400);
    simulate(pair, paired.at + 400, paired.at + 1000);
    const away = gameOf(3, 13);
    away.away = new Set([2]);
    const awayField = toField(away, goAt);
    clickAt(away, 0, oddOf(awayField), awayField.at + 300);
    clickAt(away, 1, oddOf(awayField), awayField.at + 400);
    simulate(away, awayField.at + 400, awayField.at + 1000);
    const early = (game: OddOneOutGame, shown: Field) => game.endedAt !== null && game.endedAt <= shown.at + 400 + claimWindow + frame + 1;
    check("a round ends once everyone present found it, away players never hold it up", early(pair, paired) && early(away, awayField) && pair.points[1] === 2 && away.points[2] === 0);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 7, 1: 9, 2: 7 }, fastest: { 0: 412, 1: 655 } });
    const standings = OddOneOut.standings(game);
    const order = [...standings].sort((first, second) => second.score - first.score).map((standing) => standing.slot);
    check("ranked by points, equal is a tie", order[0] === 1 && standings[0].score === standings[2].score);
    const award = OddOneOut.award(game);
    check("eagle eye goes to the fastest find, in ms", award.title === "Eagle Eye" && award.lowest && isDeepStrictEqual(award.entries, [
        { slot: 0, value: 412, text: "412 ms" },
        { slot: 1, value: 655, text: "655 ms" },
    ]));
};

// A Whole Bot Game: Misses, Someone Away, Every Page Drawn
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const slots = slotsOf(count);
    const bots = botsOf(game, slots, 3);
    const positions = Object.fromEntries(slots.map((slot) => [slot, { x: 300 + slot * 180, y: 520 }]));
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    const { effects, now: ended } = simulate(
        game,
        goAt - 1000,
        goAt + 120000,
        (now) => {
            game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 12000 ? [count - 1] : []);
            bots(now);
        },
        (now) => {
            if (Math.round(now / frame) % 6) return;
            const view = OddOneOut.view(game);
            largest = Math.max(largest, JSON.stringify(view).length);
            if (!survivesJson(view)) faults.push("view");
            for (const you of [0, count - 1, 9]) {
                try {
                    const context = fakeContext();
                    OddOneOut.draw(context, view, { now, positions, you });
                    calls += context.calls.count;
                    if (OddOneOut.control().mode !== "point") faults.push("control");
                    OddOneOut.scoreOf(view, you);
                } catch (error) {
                    faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
                }
            }
        },
    );
    if (!effects.every(survivesJson)) faults.push("effect");
    const scored = Object.values(game.points).reduce((sum, points) => sum + points, 0);
    const finished = OddOneOut.done(game, ended) && game.round === rounds && OddOneOut.standings(game).length === count && OddOneOut.award(game).entries.length > 0;
    check(`a whole game with ${count} players runs, views and draws on every page`, !faults.length && finished && largest < 2000 && calls > 1000, faults.length ? [...new Set(faults)].join("; ") : `${scored} points, view ${largest} bytes, ${((ended - goAt) / 1000).toFixed(1)} s`);
};

export async function run({ check, fakeContext }: Harness) {
    fieldChecks(check);
    leadChecks(check);
    raceChecks(check);
    lockChecks(check);
    endChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 8);
}

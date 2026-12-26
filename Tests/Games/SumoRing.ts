import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { BotMove, Effect, Point, Positions, PushEffect, SnapEffect, SoundEffect, StunEffect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import SumoRing, { type SumoRingGame, creditFor, largest, rimAt, roundFor, roundsFor, smallest, sumoShove } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/SumoRing.ts";
import { bumpSpeed, pushMilliseconds, runnerRadius, shoveStun } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { fadeFor, middle, revealFor } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { type Timed, frame, goAt, names, slotsOf, survivesJson } from "../Shared.ts";
import { roundBreak } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

const shrinkRate = (largest - smallest) / roundFor;

const still = { x: 0, y: 0 };
const gameOf = (count: number): SumoRingGame => Object.assign(SumoRing.start(slotsOf(count), () => 0.999, goAt), { pull: still });

const play = (game: SumoRingGame, from: number, to: number, positionsAt: (now: number) => Positions) => {
    const effects: Timed[] = [];
    for (let tick = 0; from + tick * frame < to; tick++) {
        const now = from + tick * frame;
        const ticked: Effect[] = [];
        SumoRing.tick(game, now, positionsAt(now), {}, ticked);
        effects.push(...ticked.map((effect) => ({ ...effect, now })));
    }
    return effects;
};

const distanceOf = (point: Point) => Math.hypot(point.x - middle.x, point.y - middle.y);

const outward =
    (spot: Point, start: number, speed: number) =>
    (now: number): Point => {
        const travelled = (Math.max(0, now - start) * speed) / 1000;
        return { x: spot.x + ((spot.x - middle.x) / distanceOf(spot)) * travelled, y: spot.y + ((spot.y - middle.y) / distanceOf(spot)) * travelled };
    };

const sounds = (effects: readonly Timed[], name: string) => effects.filter((effect): effect is SoundEffect & { now: number } => effect.kind === "sound" && effect.name === name);
const pushes = (effects: readonly Timed[]) => effects.filter((effect): effect is PushEffect & { now: number } => effect.kind === "push");
const stuns = (effects: readonly Timed[]) => effects.filter((effect): effect is StunEffect & { now: number } => effect.kind === "stun");
const snaps = (effects: readonly Timed[]) => effects.filter((effect): effect is SnapEffect & { now: number } => effect.kind === "snap");

const ringChecks = (check: Check) => {
    const faults: string[] = [];
    for (let count = 2; count <= 10; count++) {
        const game = gameOf(count);
        const angles = game.slots.map((slot) => Math.atan2(game.starts[slot].y - middle.y, game.starts[slot].x - middle.x));
        for (const [place, slot] of game.slots.entries()) {
            const gap = (angles[(place + 1) % count] - angles[place] + Math.PI * 4) % (Math.PI * 2);
            if (Math.abs(distanceOf(game.starts[slot]) - 294) > 1 || Math.abs(gap - (Math.PI * 2) / count) > 0.01) faults.push(`${count} players, slot ${slot}`);
        }
    }
    check("starts sit evenly round a circle at 70% of the ring", !faults.length, faults.join(", "));
    const ring = { goAt, endedAt: null, shrunk: { ...middle, radius: largest }, pull: still };
    const held = { ...ring, endedAt: goAt + 5000 };
    const radiusAt = (from: typeof ring | typeof held, time: number) => rimAt(from, time).radius;
    check(
        "the ring shrinks from 420 to 180 over the round, then holds",
        radiusAt(ring, goAt) === 420 && Math.abs(radiusAt(ring, goAt + roundFor / 2) - 300) < 1e-9 && radiusAt(ring, goAt + roundFor) === 180 && radiusAt(ring, goAt + roundFor * 2) === 180 && radiusAt(held, goAt + 9000) === radiusAt(ring, goAt + 5000),
    );
    const pulls = Array.from({ length: 60 }, (_, seed) => SumoRing.start(slotsOf(3), seeded(seed), goAt).pull);
    const strays = pulls.flatMap((pull) => [0, 5000, 12000, roundFor].map((time) => { const rim = rimAt({ ...ring, pull }, goAt + time); return distanceOf(rim) + rim.radius - largest; }));
    const [far, last] = [Math.min(...pulls.map((pull) => distanceOf(rimAt({ ...ring, pull }, goAt + roundFor)))), pulls[0]];
    const [game, end] = [Object.assign(gameOf(3), { pull: last }), rimAt({ ...ring, pull: last }, goAt + 20000)];
    const [inside, outside] = [end.radius - 4, end.radius + 4].map((reach) => ({ x: end.x - (last.x / Math.hypot(last.x, last.y)) * reach, y: end.y - (last.y / Math.hypot(last.x, last.y)) * reach }));
    play(game, goAt + 20000, goAt + 20000 + frame, () => ({ 0: inside, 1: outside, 2: { x: end.x, y: end.y } }));
    check("the ring closes in on another spot each round, 96 to 192 px off the middle, never past where it began, and that ring is the one that counts", Math.max(...strays) < 0.01 && far >= 96 && Math.max(...pulls.map((pull) => distanceOf(rimAt({ ...ring, pull }, goAt + roundFor)))) <= 192.01 && game.out[0] === undefined && game.out[1] !== undefined && game.out[2] === undefined, `${far.toFixed(0)} px at least`);
};

const outChecks = (check: Check) => {
    const game = gameOf(3);
    const starts = game.starts;
    const leaving = outward(starts[0], goAt, 900);
    const first = play(game, goAt, goAt + 400, (now) => ({ 0: leaving(now), 1: starts[1], 2: starts[2] }));
    const edgeAt = (largest - distanceOf(starts[0])) / (0.9 + shrinkRate);
    const outAt = (game.out[0] ?? 0) - goAt;
    const outs = sounds(first, "out");
    const marks = SumoRing.marks(game, goAt + 400);
    check(
        "a centre past the edge is out, a ghost, with the out sound for all",
        outAt >= edgeAt && outAt < edgeAt + frame + 1 && outs.length === 1 && outs[0].slot === undefined && marks[0]?.ghost === true && marks[1] === undefined && game.endedAt === null,
        `out ${outAt} ms after go`,
    );
    check("everyone still in scores a point for each rival out", game.points[0] === 0 && game.points[1] === 1 && game.points[2] === 1, JSON.stringify(game.points));
    const ghostly = play(game, goAt + 400, goAt + 400 + frame, () => ({ 0: starts[2], 1: starts[1], 2: starts[2] }));
    check("a ghost touches nothing", !pushes(ghostly).length && game.touched[2] === undefined && game.out[2] === undefined);
    const second = outward(starts[1], goAt + 500, 900);
    play(game, goAt + 500, goAt + 1000, (now) => ({ 0: leaving(now), 1: second(now), 2: starts[2] }));
    check("the last one in ends the round, points are rivals outlasted", game.endedAt !== null && game.winner === 2 && game.points[0] === 0 && game.points[1] === 1 && game.points[2] === 2 && !SumoRing.award(game).entries.length, JSON.stringify(game.points));
};

const bumpChecks = (check: Check) => {
    const game = gameOf(3);
    const far = game.starts[2];
    const bumped = play(game, goAt, goAt + frame, () => ({ 0: { x: 900, y: 540 }, 1: { x: 920, y: 540 }, 2: far }));
    const apart = pushes(bumped);
    check(
        "touching runners bump apart at 700",
        apart.length === 2 && apart.some((effect) => effect.slot === 1 && effect.x === bumpSpeed) && apart.some((effect) => effect.slot === 0 && effect.x === -bumpSpeed) && !stuns(bumped).length && SumoRing.marks(game, goAt)[1] === undefined,
    );
    const shoveAt = goAt + 400;
    const shoved = play(game, shoveAt, shoveAt + frame, () => ({ 0: { x: 900, y: 540, dashing: true }, 1: { x: 920, y: 540 }, 2: far }));
    const hits = sounds(shoved, "hit");
    check(
        "a dash shoves 255 px, less than the ring, and stuns under stars, the shover hears a hit",
        (sumoShove * pushMilliseconds) / 2000 === 255 &&
            pushes(shoved).some((effect) => effect.slot === 1 && effect.x === sumoShove) &&
            stuns(shoved).some((effect) => effect.slot === 1 && effect.until === shoveAt + shoveStun) &&
            hits.length === 1 &&
            hits[0].slot === 0 &&
            SumoRing.marks(game, shoveAt)[1]?.knocked === true &&
            SumoRing.marks(game, shoveAt + shoveStun)[1] === undefined,
    );

    const creditAfter = (late: number) => {
        const game = gameOf(2);
        play(game, goAt, goAt + late + 200, (now) => ({ 0: now < goAt + late ? { x: 700, y: 540 } : { x: 100, y: 540 }, 1: now < goAt + 50 ? { x: 720, y: 540 } : { x: 1000, y: 540 } }));
        return game;
    };
    const soon = creditAfter(700);
    const slow = creditAfter(1300);
    const award = SumoRing.award(soon);
    check(
        "a knockout goes to the last to touch within 1 s",
        creditFor === 1000 && soon.out[0] !== undefined && soon.knockouts[1] === 1 && slow.out[0] !== undefined && slow.knockouts[1] === 0 && award.title === "Heavyweight" && award.entries.map((entry) => `${entry.slot} ${entry.text}`).join() === "1 1 Knockout" && !SumoRing.award(slow).entries.length,
    );
};

const awayChecks = (check: Check) => {
    const away = gameOf(3);
    away.away = new Set([2]);
    const effects = play(away, goAt, goAt + 200, () => ({ 0: away.starts[0], 1: away.starts[1] }));
    check("an away player is out at once, silently, and outlasting them earns nothing", away.out[2] !== undefined && away.endedAt === null && away.slots.every((slot) => away.points[slot] === 0) && !sounds(effects, "out").length);
    const pair = gameOf(2);
    pair.away = new Set([1]);
    play(pair, goAt, goAt + frame, () => ({ 0: pair.starts[0] }));
    check("with one player here the round ends at once", pair.endedAt !== null && pair.winner === 0 && pair.points[0] === 0);
};

const roundChecks = (check: Check) => {
    const game = gameOf(2);
    const holding: Positions = { 0: { x: 900, y: 540 }, 1: { x: 1020, y: 540 } };
    const first = play(game, goAt, goAt + roundFor + frame * 2, () => holding);
    const endedAt = game.endedAt ?? 0;
    const next = endedAt + roundBreak;
    check("a round runs out after 25 s, nobody scores with nobody out", Math.abs(endedAt - goAt - roundFor) <= frame && game.winner === null && game.points[0] === 0 && game.points[1] === 0);
    const counts = sounds(first, "count").map((effect) => effect.at);
    check("the next count plays together on every page", counts.join() === [next - 3000, next - 2000, next - 1000].join() && sounds(first, "go")[0]?.at === next && sounds(first, "finish").length === 1, counts.join());
    const ended = SumoRing.view(game, endedAt + 1000);
    check("runners hold still once a round ends, the ring holds its size", SumoRing.control(ended, 0, endedAt + 1000).frozen === true && ended.endsAt === next && rimAt(ended, endedAt + 1000).radius === smallest);
    const between = play(game, endedAt + frame, endedAt + revealFor + frame * 3, () => holding);
    const homes = snaps(between);
    check(
        "the next round snaps runners home",
        game.round === 2 && game.goAt === next && game.endedAt === null && homes.length === 2 && homes.every((effect) => effect.x === game.starts[effect.slot].x && effect.y === game.starts[effect.slot].y) && between.some((effect) => effect.kind === "note" && effect.text === "Started Round 2"),
    );
    const growing = SumoRing.view(game, next - 3000);
    const sizes = [0, fadeFor / 2, fadeFor].map((time) => rimAt(growing, next - 3000 + time).radius);
    check("the ring grows back over 150 ms as the count starts", Math.abs(sizes[0] - smallest) < 0.01 && sizes[1] > smallest + 1 && sizes[1] < largest - 1 && Math.abs(sizes[2] - largest) < 0.01 && rimAt(growing, next).radius === largest, sizes.map((size) => size.toFixed(1)).join());
    const counting = SumoRing.view(game, next - 1);
    const going = SumoRing.view(game, next);
    check("runners stay frozen until the round's own go", SumoRing.control(counting, 0, next - 1).frozen === true && SumoRing.control(going, 0, next).frozen === false && counting.endsAt === next && going.endsAt === next + roundFor);
    for (let now = next; game.round < game.rounds || game.endedAt === null; now += 1000) play(game, now, now + 1000, () => holding);
    check("five rounds with two or three players and three with more, then the game is done after the last result", [2, 3, 4, 10].map(roundsFor).join() === "5,5,3,3" && game.round === 5 && game.endedAt !== null && !SumoRing.done(game, game.endedAt + revealFor - 1) && SumoRing.done(game, game.endedAt + revealFor));
};

const botChecks = (check: Check) => {
    const [at, rival] = [{ x: middle.x - 5, y: middle.y }, { x: middle.x + 5, y: middle.y }];
    const view = SumoRing.view(gameOf(2), goAt + 1000);
    const moves: (BotMove | null)[] = Array.from({ length: 40 }, (_, step) => SumoRing.bot(view, { slot: 0, now: goAt + 1000 + step * 100, at, positions: { 0: at, 1: rival }, luck: (key) => seeded(Number(`${key}`.replace(/\D/g, "")))() }));
    const dashes = moves.filter((move) => move?.dash).length;
    const nearest = Math.min(...moves.flatMap((move) => (move && !move.dash ? [Math.hypot(move.x! - rival.x, move.y! - rival.y)] : [])));
    check("a bot dashes a rival who holds the middle and goes round him until then, it never stands on him", dashes > 5 && nearest > runnerRadius * 2, `${dashes} dashes, ${nearest.toFixed(0)} px off`);
};

const botAt = (spot: Point, slot: number, roundGo: number, now: number) => outward(spot, roundGo, 20 + (7 - slot) * 15)(now);

const wholeGame = (count: number, check: Check, fakeContext: () => FakeContext) => {
    const game = gameOf(count);
    const players = game.slots.map((slot) => ({ slot, name: names[slot] }));
    const faults: string[] = [];
    const winners: (number | null)[] = [];
    let largestView = 0;
    for (let tick = 0; tick < 12000 && !SumoRing.done(game, goAt + tick * frame); tick++) {
        const now = goAt + tick * frame;
        const positions: Positions = Object.fromEntries(game.slots.map((slot) => [slot, botAt(game.starts[slot], slot, game.goAt, now)]));
        const running = game.endedAt === null;
        SumoRing.tick(game, now, positions, {}, []);
        if (running && game.endedAt !== null) winners.push(game.winner);
        if (tick % 6) continue;
        try {
            const view = SumoRing.view(game, now);
            largestView = Math.max(largestView, JSON.stringify(view).length);
            if (!survivesJson(view)) faults.push(`view at ${now.toFixed(0)}`);
            for (const you of [0, count - 1]) {
                SumoRing.draw(fakeContext(), view, { now, positions, you, players });
                const control = SumoRing.control(view, you, now);
                if (control.mode !== "run" || !control.at) faults.push("control");
            }
            SumoRing.marks(game, now);
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
            break;
        }
    }
    const last = count - 1;
    const places = SumoRing.standings(game).sort((first, second) => second.score - first.score);
    check(`a whole game with ${count} players draws in every phase and ends`, !faults.length && SumoRing.done(game, goAt + 200000) && game.round === roundsFor(count) && winners.length === game.round && winners.every((winner) => winner === last), faults.length ? faults.slice(0, 2).join("; ") : `largest view ${largestView} bytes, winners ${winners.join()}`);
    check(`${count} players: ranked by rivals outlasted, no knockouts without a touch`, places[0].slot === last && game.slots.every((slot) => game.points[slot] === roundsFor(count) * slot) && !SumoRing.award(game).entries.length, JSON.stringify(game.points));
};

export async function run({ check, fakeContext }: Harness) {
    ringChecks(check);
    outChecks(check);
    bumpChecks(check);
    awayChecks(check);
    roundChecks(check);
    botChecks(check);
    wholeGame(2, check, fakeContext);
    wholeGame(8, check, fakeContext);
}

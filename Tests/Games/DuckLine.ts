import { isDeepStrictEqual } from "node:util";
import type { Effect, Lags, MiniGame, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import DuckLine, { behind, doubleFrom, type DuckLineGame, type DuckLineView, length, looseAtLeast, most, nestRadius, nestsOf, paddledAt, ponds, shyFor, solidsOf, spacing } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/DuckLine.ts";
import { follow, headingAt, spotBack, type Wakes } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Wake.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { average, type Check, type FakeContext, frame, goAt, type Harness, runBots, slotsOf, sounds, spotsOf, survivesJson } from "../Shared.ts";
import { walkFrom } from "./BalloonBash.ts";

const module: MiniGame<DuckLineGame, DuckLineView> = DuckLine;

const gameOf = (count: number, seed = 1): DuckLineGame => DuckLine.start(slotsOf(count), seeded(seed), goAt);

const bare = (count: number): DuckLineGame => ({ ...gameOf(count), pond: 1, turn: 0, ducklings: {}, nextAt: Infinity });

const tickAt = (game: DuckLineGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    DuckLine.tick(game, now, positions, lags, effects);
    return effects;
};

const swim = (game: DuckLineGame, slot: number, from: Point, to: Point) => {
    const [start, steps] = [goAt + 1000, Math.ceil(apart(from, to) / 15)];
    for (let step = 0; step <= steps; step++) tickAt(game, start + step * frame, { [slot]: { x: from.x + ((to.x - from.x) * step) / steps, y: from.y + ((to.y - from.y) * step) / steps } });
    return start + (steps + 1) * frame;
};

const wakeChecks = (check: Check) => {
    const wakes: Wakes = new Map();
    for (let x = 100; x <= 500; x += 10) follow(wakes, { 0: { x, y: 300 } }, 300);
    for (let y = 310; y <= 400; y += 10) follow(wakes, { 0: { x: 500, y } }, 300);
    const [round, along] = [spotBack(wakes, 0, 150)!, spotBack(wakes, 0, 40)!];
    check("a spot behind a runner lies on the very way they came, corners too", Math.abs(round.x - 450) < 0.01 && Math.abs(round.y - 300) < 0.01 && Math.abs(along.y - 360) < 0.01 && along.x === 500, JSON.stringify([round, along]));
    check("it looks the way they went, and nothing older than asked is kept", Math.abs(headingAt(wakes, 0, 40) - Math.PI / 2) < 0.01 && Math.abs(headingAt(wakes, 0, 200)) < 0.01 && wakes.get(0)!.length < 34, `${wakes.get(0)!.length} steps`);
    follow(wakes, { 0: { x: 1500, y: 900 } }, 300);
    const jumped = spotBack(wakes, 0, 100)!;
    check("a snap starts a new way, which runs on sideways until they moved, and one not known gives nothing", Math.abs(apart(jumped, { x: 1500, y: 900 }) - 100) < 0.01 && apart(jumped, { x: 960, y: 540 }) > 640 && spotBack(wakes, 3, 50) === null);
};

const pondChecks = (check: Check) => {
    const [one, other] = [gameOf(2, 9), gameOf(2, 9)];
    for (const game of [one, other]) runBots(module, game, 3);
    check("the same seed plays the same game", isDeepStrictEqual(DuckLine.view(one), DuckLine.view(other)) && Object.values(one.points).some((points) => points > 0), JSON.stringify(one.points));

    const first = gameOf(6);
    check("a pond opens with 6 ducklings and one more a player, shown from go", Object.keys(first.ducklings).length === looseAtLeast + 6 && Object.values(first.ducklings).every((duckling) => duckling.born === goAt));
    const places = [1, 2, 3, 4, 5, 6].map((seed) => gameOf(6, seed).starts[0]);
    check("the nests are dealt by the seed, so no seat always has the same one", new Set(places.map(({ x, y }) => `${x} ${y}`)).size > 2);

    let fullest = 0;
    const leads: number[] = [];
    const near: { [slot: number]: number } = {};
    for (const seed of [1, 2]) {
        const game = gameOf(6, seed);
        let known = new Set(Object.keys(game.ducklings));
        for (let now = goAt; now < game.endsAt; now += frame) {
            if (now > goAt + 2000) for (const id of Object.keys(game.ducklings).slice(0, 1)) delete game.ducklings[Number(id)];
            tickAt(game, now, Object.fromEntries(slotsOf(6).map((slot) => [slot, { x: 960 + slot * 50, y: 560 }])));
            for (const [id, duckling] of Object.entries(game.ducklings).filter(([id]) => !known.has(id))) {
                leads.push(duckling.born - now);
                known = known.add(id);
                const nest = slotsOf(6).sort((one, other) => apart(game.starts[one], duckling) - apart(game.starts[other], duckling))[0];
                near[nest] = (near[nest] ?? 0) + 1;
            }
            fullest = Math.max(fullest, Object.keys(game.ducklings).length);
        }
    }
    const shares = Object.values(near);
    check("every new duckling is announced 150 ms ahead", leads.length > 100 && leads.every((ahead) => Math.abs(ahead - lead) < 2) && fullest <= most, `${leads.length} ducklings, ${fullest} at most`);
    check("as many come up near every nest", shares.length === 6 && Math.max(...shares) < Math.min(...shares) * 1.25, shares.join(" "));
};

const placeChecks = (check: Check) => {
    const dealt = new Set(Array.from({ length: 400 }, (_, seed) => gameOf(2, seed)).map(({ pond, turn, tone }) => `${pond} ${turn} ${tone}`));
    check("12 ponds with other things to swim round, each mirrored four ways in four waters, and the seed deals them all", ponds.length === 12 && new Set(ponds.map((solids) => JSON.stringify(solids))).size === 12 && new Set(ponds.flat().map(({ kind }) => kind)).size === 7 && dealt.size > 145, `${dealt.size} of 192`);
    const faults = [...ponds.keys()].flatMap((pond) => {
        const game = { ...gameOf(10, pond + 1), pond, turn: 0 };
        const nests = nestsOf(slotsOf(10), game);
        const { pockets, reaches } = walkFrom(nests[0], DuckLine.control(DuckLine.view(game), 0).walls ?? []);
        const crowded = [0, 1, 2, 3].flatMap((turn) => [2, 3, 4, 5, 6, 7, 8, 9, 10].filter((count) => {
            const spots = Object.values(nestsOf(slotsOf(count), { pond, turn }));
            return spots.some((spot, place) => touchesAny(spot, nestRadius + 20, solidsOf({ pond, turn })) || spots.slice(place + 1).some((other) => apart(other, spot) < nestRadius * 2 + 40));
        }));
        Object.assign(game, { starts: nests, ducklings: {}, nextAt: 0 });
        for (let now = goAt; now < goAt + 8000; now += 100) tickAt(game, now, { 0: { x: 130, y: 130 } });
        const hidden = Object.values(game.ducklings).filter((duckling) => [1400, 4200].some((later) => !reaches(duckling) || touchesAny(paddledAt(duckling, duckling.born + later), 14, solidsOf(game)))).length;
        return pockets || crowded.length || hidden || !Object.values(nests).every(reaches) ? [`${pond}: ${pockets} shut off, ${crowded.join(" ")} crowded, ${hidden} ducklings hidden`] : [];
    });
    check("in every pond all water is joined, 2 to 10 nests have room and ducklings paddle clear of everything", !faults.length, faults.join("; "));
};

const lineChecks = (check: Check) => {
    const game = bare(2);
    game.ducklings = { 0: { x: 900, y: 500, born: goAt }, 1: { x: 700, y: 800, born: goAt + 5000 } };
    const spot = paddledAt(game.ducklings[0], goAt + 1000);
    const effects = tickAt(game, goAt + 1000, { 0: { x: spot.x + 20, y: spot.y }, 1: { x: 700, y: 800 } });
    check("touching a duckling puts it in your line, one not shown yet stays", game.lines[0] === 1 && game.lines[1] === 0 && game.ducklings[1] !== undefined && game.ducklings[0] === undefined && sounds(effects) === "coin 0", sounds(effects));

    const led = bare(2);
    led.lines[0] = 6;
    const now = swim(led, 0, { x: 400, y: 300 }, { x: 1000, y: 300 });
    const cutting = tickAt(led, now, { 0: { x: 1000, y: 300 }, 1: { x: 1000 - behind(2), y: 320 } });
    const loose = Object.values(led.ducklings);
    check("swimming through a line frees everything behind the cut where it was", led.lines[0] === 2 && loose.length === 4 && loose.every((duckling, place) => duckling.cut === 0 && Math.abs(duckling.x - (1000 - behind(2 + place))) <= 1 && duckling.y === 300) && sounds(cutting) === "cut 1,drop 0", `${led.lines[0]} left, ${loose.map(({ x }) => x).join(" ")}`);
    const tail = loose[3];
    const late = now + lead + 100;
    tickAt(led, late, { 0: paddledAt(tail, late) });
    const refused = led.lines[0] === 2;
    tickAt(led, late + 20, { 0: { x: 300, y: 900 }, 1: paddledAt(tail, late + 20) });
    const taken = led.lines[1] === 1;
    tickAt(led, now + lead + shyFor + 20, { 0: paddledAt(loose[2], now + lead + shyFor + 20) });
    check("the cut off ones mind their old mother for 1 s, anyone else may lead them", refused && taken && led.lines[0] === 3 && shyFor === 1000 && spacing === 34);

    const dash = bare(2);
    dash.lines[0] = 3;
    const then = swim(dash, 0, { x: 400, y: 300 }, { x: 1000, y: 300 });
    tickAt(dash, then, { 0: { x: 1000, y: 300 }, 1: { x: 1000 - behind(1), y: 345, dashing: true, from: { x: 1000 - behind(1), y: 255 } } });
    check("a dash cuts along its whole way", dash.lines[0] < 3, `${dash.lines[0]} left`);

    const home = bare(2);
    home.lines = { 0: 4, 1: doubleFrom };
    const nests = { 0: home.starts[0], 1: { x: home.starts[1].x + nestRadius - 1, y: home.starts[1].y } };
    const banked = tickAt(home, goAt + 1000, nests);
    check("each duckling brought home pays 1, a line of 5 or more pays double", home.points[0] === 4 && home.points[1] === 10 && !home.lines[0] && !home.lines[1] && sounds(banked) === "bank,bank,perfect 1" && DuckLine.view(home).homes.length === 2, sounds(banked));
    home.lines[0] = 3;
    tickAt(home, goAt + 1100, { 0: home.starts[1] });
    check("a rival's nest pays nothing", home.points[0] === 4 && home.lines[0] === 3);
};

const roundChecks = (check: Check) => {
    const game = bare(3);
    game.lines[1] = 3;
    const now = swim(game, 1, { x: 400, y: 300 }, { x: 900, y: 300 });
    game.away = new Set([1]);
    tickAt(game, now, { 0: { x: 300, y: 900 } });
    const freed = game.lines[1] === 0 && Object.keys(game.ducklings).length === 3;
    game.lines[2] = 2;
    game.slots = [0, 1];
    tickAt(game, now + 20, { 0: { x: 300, y: 900 } });
    check("the line of someone Away or gone comes loose for the rest", freed && game.lines[2] === 0 && Object.keys(game.ducklings).length === 5 && DuckLine.standings(game).length === 2);

    const slow = bare(3);
    slow.ducklings = { 0: { x: 900, y: 500, born: goAt + 1000 } };
    const spot = { x: 900, y: 500 };
    tickAt(slow, goAt + 1080, { 0: spot }, { 0: 66, 1: 166 });
    const waited = slow.lines[0] === 0;
    tickAt(slow, goAt + 1101, { 0: spot }, { 0: 66, 1: 166 });
    check("a duckling can be led once the slowest page shows it", waited && slow.lines[0] === 1);

    const ranked = bare(3);
    Object.assign(ranked.points, { 0: 4, 1: 12, 2: 1 });
    Object.assign(ranked.longest, { 0: 2, 1: 7, 2: 3 });
    const award = DuckLine.award(ranked);
    check("ranked by points, Mother Goose for the longest line home from 3 on", DuckLine.standings(ranked).map(({ score }) => score).join() === "4,12,1" && DuckLine.resultOf(ranked, 2) === "1 Point" && award.title === "Mother Goose" && award.entries.map(({ slot, text }) => `${slot} ${text}`).join() === "1 7 Ducklings,2 3 Ducklings" && !DuckLine.done(ranked, goAt + length - 1) && DuckLine.done(ranked, goAt + length) && length === 70000);

    const rows = [2, 6, 10].map((count) => {
        const played = { ...gameOf(count, 2), endsAt: goAt + 20000 };
        runBots(module, played, 2);
        return { count, points: Object.values(played.points) };
    });
    check("bots bring them home with 2, 6 and 10 players", rows.every(({ points }) => average(points) > 3 && Math.min(...points) > 0), rows.map(({ count, points }) => `${count}: ${points.join(" ")}`).join("; "));
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    const faults: string[] = [];
    const seen = { lines: 0, doubled: 0, homes: 0, cut: 0 };
    let largest = 0;
    let index = 0;
    const game = { ...gameOf(10, 4), endsAt: goAt + 16000 };
    const drawAt = (now: number, positions: Positions) => {
        const view = DuckLine.view(game);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(DuckLine.marks(game, now))) faults.push(`view at ${now.toFixed(0)}`);
        if (Object.values(view.lines).some((count) => count > 0)) seen.lines++;
        if (Object.values(view.lines).some((count) => count >= doubleFrom)) seen.doubled++;
        if (view.homes.length) seen.homes++;
        if (Object.values(view.ducklings).some((duckling) => duckling.cut !== undefined)) seen.cut++;
        DuckLine.draw(fakeContext(), view, { now, positions, you: index % 2 ? 0 : undefined });
    };
    try {
        drawAt(goAt - 2000, {});
        for (const pond of ponds.keys()) DuckLine.draw(fakeContext(), { ...DuckLine.view(game), pond, tone: pond % 4 }, { now: goAt, positions: spotsOf(slotsOf(10)), you: 0 });
        runBots(module, game, 8, (now, positions) => {
            if (index++ % 17 === 0) drawAt(now, positions);
        });
        game.lines[3] = 8;
        drawAt(game.endsAt, spotsOf(slotsOf(10)));
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    check("views survive JSON and stay small, and every pond and moment draws", !faults.length && largest < 2600 && Object.values(seen).every((count) => count > 0), faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, ${JSON.stringify(seen)}`);
};

export async function run({ check, fakeContext }: Harness) {
    wakeChecks(check);
    pondChecks(check);
    placeChecks(check);
    lineChecks(check);
    roundChecks(check);
    drawChecks(check, fakeContext);
}

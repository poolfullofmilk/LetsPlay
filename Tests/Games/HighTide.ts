import { isDeepStrictEqual } from "node:util";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import HighTide, { type HighTideGame, type Wave, beaches, catches, dry, ebbsAt, everyWave, firstWave, length, pace, paceOf, pearl, rest, seaAt, shellRadius, shellsFor, sideAt, standsAt, stunFor, trickleEvery, trickleFrom, waves, worthAt } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/HighTide.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { runnerRadius, shoveStun, touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardWidth } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { average, frame, goAt, numbersIn, runBots, slotsOf, sounds, spotsOf, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed = 1): HighTideGame => HighTide.start(slotsOf(count), seeded(seed), goAt);

const quiet = (count: number) => Object.assign(gameOf(count), { beach: "flats", mirrored: false, walls: [], shells: {}, shellAt: Infinity, waveAt: Infinity });

const tickAt = (game: HighTideGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    HighTide.tick(game, now, positions, lags, effects);
    return effects;
};

const stand = (game: HighTideGame, from: number, to: number, positions: Positions, lags: Lags = {}) => {
    const effects: (Effect & { now: number })[] = [];
    for (let now = from; now < to; now += frame) effects.push(...tickAt(game, now, positions, lags).map((effect) => ({ ...effect, now })));
    return effects;
};

const waveOf = (kind: Wave["kind"], reach: number, spot = 540): Wave => ({ kind, at: 6000, reach, spot });

const beachChecks = (check: Check) => {
    const faults: string[] = [];
    const seen = new Set<string>();
    const games = Array.from({ length: 160 }, (_, seed) => gameOf(seed % 2 ? 10 : 2, seed + 1));
    for (const game of games) {
        const name = `${game.beach}${game.mirrored ? " mirrored" : ""}`;
        seen.add(name);
        const { walls = [], at } = HighTide.control(HighTide.view(game), 0);
        const free = (spot: Point) => !touchesAny(spot, runnerRadius + 8, walls);
        const key = ({ x, y }: Point) => `${x} ${y}`;
        const open = HighTide.luckySpots(game).filter(free);
        const first = { x: game.mirrored ? boardWidth - 360 : 360, y: 540 };
        const reached = new Set([key(first)]);
        for (const spots = [first]; spots.length; ) {
            const { x, y } = spots.pop()!;
            for (const [right, down] of [[20, 0], [-20, 0], [0, 20], [0, -20]]) {
                const next = { x: x + right, y: y + down };
                if (!reached.has(key(next)) && next.x > 200 && next.x < boardWidth - 200 && free(next)) spots.push((reached.add(key(next)), next));
            }
        }
        const lost = open.filter(({ x, y }) => ![0, 20].some((right) => [0, 20].some((down) => reached.has(`${Math.floor(x / 20) * 20 + right} ${Math.floor(y / 20) * 20 + down}`))));
        if (lost.length) faults.push(`${name} shuts off ${lost.length} spots`);
        if (open.length < 450) faults.push(`${name} leaves ${open.length} spots`);
        if (!at || touchesAny(at, 60, game.walls.length ? walls.slice(-game.walls.length) : [])) faults.push(`${name} starts in something`);
        if (Object.values(game.shells).some((shell) => touchesAny(shell, shellRadius, game.walls))) faults.push(`${name} has a shell in a rock`);
    }
    check("9 beaches both ways round, every spot of each within reach and no shell in a rock", Object.keys(beaches).length === 9 && seen.size === 18 && !faults.length, faults.length ? faults.slice(0, 3).join("; ") : `${seen.size} beaches seen, ${new Set(games.map((game) => JSON.stringify(game.walls))).size} layouts in ${games.length} games`);

    const mirrored = Object.assign(quiet(2), { mirrored: true });
    mirrored.shells = { 1: { x: 1000, y: 500, worth: 2, born: goAt } };
    tickAt(mirrored, goAt + 100, { 0: { x: 920, y: 500 }, 1: { x: 1000, y: 700 } });
    const held = mirrored.carried[0];
    tickAt(mirrored, goAt + 200, { 0: { x: boardWidth - dry, y: 500 } });
    mirrored.wave = waveOf("plain", 900);
    const push = stand(mirrored, 6000, 7300, { 1: { x: boardWidth - 1300, y: 500 } }).find((effect) => effect.kind === "push");
    check("a mirrored beach keeps its dry sand on the right, and its wave washes that way", held === 2 && mirrored.points[0] === 2 && push?.kind === "push" && push.x > 1000 && HighTide.control(HighTide.view(mirrored), 0).at!.x === boardWidth - 316);
};

const shellChecks = (check: Check) => {
    const games = [2, 10].flatMap((count) => Array.from({ length: 12 }, (_, seed) => gameOf(count, seed + 1)));
    const shells = games.flatMap((game) => Object.values(game.shells));
    const worths = [1, 2, 3, pearl].map((worth) => shells.filter((shell) => shell.worth === worth));
    const means = worths.map((list) => average(list.map((shell) => shell.x)));
    check("shells lie on the wet sand, worth more the nearer the sea, a rare pearl at its edge", games.every((game) => Object.keys(game.shells).length === shellsFor(game.slots.length)) && shells.every(({ x, y, worth }) => x > dry + shellRadius && x < rest && y > 120 && y < 1000 && (worth === pearl ? x >= rest - 100 : worth === worthAt(x))) && means.every((mean, index) => !index || mean > means[index - 1]) && worths[3].length > 5 && worths[3].length < shells.length * 0.15, `${worths.map((list) => list.length).join(", ")} worth 1, 2, 3 and 5`);

    const game = quiet(3);
    game.shells = { 1: { x: 900, y: 500, worth: 2, born: goAt }, 2: { x: 1500, y: 500, worth: 3, born: goAt + 5000 } };
    const effects = tickAt(game, goAt + 100, { 0: { x: 930, y: 500 }, 1: { x: 880, y: 500 }, 2: { x: 1500, y: 500 } });
    const carried = [0, 1, 2].map((slot) => game.carried[slot]).join();
    check("touching a shell picks it up, the nearer of two, and only once it shows", carried === "0,2,0" && Boolean(game.shells[2]) && !game.shells[1] && game.points[1] === 0 && sounds(effects) === "coin 1", carried);

    tickAt(game, goAt + 200, { 1: { x: dry + 2, y: 500 } });
    const held = game.points[1] === 0 && game.carried[1] === 2;
    const home = tickAt(game, goAt + 300, { 1: { x: dry, y: 500 } });
    check("a load counts once its runner stands on the dry sand", held && game.points[1] === 2 && game.carried[1] === 0 && game.best[1] === 2 && sounds(home) === "cash 1");
    check("a load slows you, 14 px/s a point, from 560 down to 360", pace.empty === 560 && paceOf(0) === 560 && paceOf(5) === 490 && paceOf(40) === 360 && HighTide.control(HighTide.view(Object.assign(quiet(1), { carried: { 0: 5 } })), 0).speed === 490);

    const bared = Object.assign(quiet(2), { shellAt: 6000 });
    stand(bared, 6000, 6000 + trickleEvery(2) * 10, { 0: { x: 300, y: 500 }, 1: { x: 300, y: 700 } });
    const fresh = Object.values(bared.shells);
    check("between waves the far sand bares one shell more every 1.6 s a player", fresh.length === 10 && fresh.every(({ x, born }) => x >= trickleFrom && born >= 6000 + lead) && trickleEvery(4) === 400, `${fresh.length} shells`);
};

const waveChecks = (check: Check) => {
    const told: { name: string; at?: number; now: number }[] = [];
    const counts: number[] = [];
    const births: number[] = [];
    const rests: number[][] = [];
    const repeated: string[] = [];
    let early = 0;
    for (const seed of [3, 4, 5, 6, 7, 8]) {
        const game = Object.assign(gameOf(2, seed), { shellAt: Infinity });
        const rolled: Wave[] = [];
        for (let now = goAt; now < goAt + length; now += frame) {
            const before = new Set(Object.keys(game.shells));
            for (const effect of tickAt(game, now, {})) if (effect.kind === "sound") told.push({ name: effect.name, at: effect.at, now });
            if (game.wave && rolled.at(-1) !== game.wave) rolled.push(game.wave);
            for (const [id, shell] of Object.entries(game.shells)) if (!before.has(id)) births.push(shell.born - now);
            if (Object.keys(game.shells).length > 12) game.shells = Object.fromEntries(Object.entries(game.shells).slice(8));
        }
        const kinds = rolled.map(({ kind, spot }) => (kind === "slanted" || kind === "side" ? `${kind} ${spot}` : kind));
        if (new Set(kinds).size !== kinds.length) repeated.push(kinds.join(" "));
        if (Math.abs(rolled[0].at - waves.plain.warn - lead - goAt - firstWave) > frame || rolled[0].kind !== "plain") early++;
        counts.push(rolled.length);
        rests.push(rolled.slice(1).map((wave, index) => wave.at - waves[wave.kind].warn - ebbsAt(rolled[index])));
    }
    check("11 waves, none twice in a game, the first a plain one after 4.5 s, each heard 150 ms ahead", everyWave.length === 11 && !repeated.length && !early && counts.every((count) => count >= 9 && count <= everyWave.length) && told.filter(({ name }) => name === "ghost").every(({ at, now }) => at! - now > lead - 1), repeated[0] ?? `${counts.join(", ")} waves`);
    check("waves follow each other faster toward the end", average(rests.map((gaps) => average(gaps.slice(0, 3)))) > average(rests.map((gaps) => average(gaps.slice(-3)))) + 300, rests[0].map((gap) => gap.toFixed(0)).join(", "));
    check("the sea leaves fresh shells, each showing as the water runs off it", births.length > 60 && births.every((ahead) => ahead > waves.quick.stand - frame), `${births.length} shells, ${Math.min(...births).toFixed(0)} ms ahead at least`);

    const profile = (wave: Wave) => [200, 540, 880].map((y) => Math.round(seaAt(wave, y, standsAt(wave) + 20)));
    const near = (value: number, wanted: number) => Math.abs(value - wanted) < 45;
    const shapes = { plain: profile(waveOf("plain", 800)), slanted: profile(waveOf("slanted", 440, 0)), other: profile(waveOf("slanted", 440, 1080)), gap: profile(waveOf("gap", 440)), tongue: profile(waveOf("tongue", 440)), double: profile(waveOf("double", 500)), big: profile(waveOf("big", 400)), quick: profile(waveOf("quick", 700)) };
    check(
        "each wave has its own shape: even, slanted either way, with a gap, one tongue",
        shapes.plain.every((x) => near(x, 800)) && shapes.slanted[2] - shapes.slanted[0] > 400 && shapes.other[0] - shapes.other[2] > 400 && near(shapes.gap[1], 1420) && near(shapes.gap[0], 440) && near(shapes.gap[2], 440) && near(shapes.tongue[1], 440) && shapes.tongue[0] > 1000 && near(shapes.double[1], 500) && near(shapes.big[1], 400) && near(shapes.quick[1], 700),
        Object.entries(shapes).map(([kind, at]) => `${kind} ${at.join("/")}`).join(", "),
    );
    const fingers = Array.from({ length: 87 }, (_, step) => seaAt(waveOf("fingers", 440, 400), 100 + step * 10, standsAt(waveOf("fingers", 440, 400)) + 20));
    const tips = fingers.filter((x, index) => x < 600 && (fingers[index - 1] ?? Infinity) >= 600).length;
    const double = waveOf("double", 500);
    const lows = Array.from({ length: 400 }, (_, step) => seaAt(double, 540, double.at + step * 8));
    const back = lows.findIndex((x, index) => index > 2 && x > lows[index - 1] + 2);
    check("three tongues come in as three, a double wave runs back once before its second half", tips === 3 && back > 0 && Math.min(...lows.slice(back)) < lows[back] - 250, `${tips} tongues, back at ${lows[back]?.toFixed(0)}, then ${Math.min(...lows).toFixed(0)}`);

    const side = waveOf("side", 600, 0);
    const during = standsAt(side) + 20;
    const spots = [{ x: 1200, y: 400 }, { x: 1200, y: 800 }, { x: dry - 10, y: 200 }];
    check("a wave from the side floods from the top or the bottom, never the dry sand", spots.map((spot) => catches(side, spot, during)).join() === "true,false,false" && spots.map(({ x, y }) => catches(waveOf("side", 600, 1080), { x, y: 1080 - y }, during)).join() === "true,false,false" && sideAt(side, 1200, 5000) === 0, `${sideAt(side, 1200, during).toFixed(0)} px deep`);

    const rock = [{ x: 1200, y: 500, radius: 60 }];
    const flood = waveOf("plain", 600);
    const stands = standsAt(flood) + 20;
    check("a rock breaks the wave: dry right behind it, wet beside it and before it", !catches(flood, { x: 1100, y: 500 }, stands, rock) && !catches(flood, { x: 700, y: 500 }, stands, rock) && catches(flood, { x: 1100, y: 620 }, stands, rock) && catches(flood, { x: 1300, y: 500 }, stands, rock) && !catches(waveOf("side", 700, 0), { x: 1200, y: 640 }, standsAt(waveOf("side", 700, 0)) + 20, rock) && catches(waveOf("side", 700, 0), { x: 1320, y: 640 }, standsAt(waveOf("side", 700, 0)) + 20, rock));
};

const caughtChecks = (check: Check) => {
    const game = quiet(3);
    game.wave = waveOf("plain", 900);
    Object.assign(game.carried, { 0: 9, 1: 4 });
    const effects = stand(game, 6000, 7300, { 0: { x: 1300, y: 500 }, 1: { x: 780, y: 500 }, 2: { x: 500, y: 800 } });
    const push = effects.find((effect) => effect.kind === "push");
    const stun = effects.find((effect) => effect.kind === "stun");
    const due = standsAt(waveOf("plain", 900)) - 400;
    check("whoever the wave catches loses the load once, is stunned 0.7 s and washed up the beach", game.carried[0] === 0 && game.carried[1] === 4 && game.points[0] === 0 && effects.filter((effect) => effect.kind === "push").length === 1 && push?.kind === "push" && push.slot === 0 && push.x < -1000 && stun?.kind === "stun" && Math.abs(stun.until - stun.now - stunFor) < 1 && Math.abs(push.now - due) < 60 && Boolean(HighTide.marks(game, push.now + 100)[0]?.knocked) && sounds(effects) === "crash 0", `caught at ${push?.now.toFixed(0)}, due about ${due.toFixed(0)}`);

    const wave = waveOf("plain", 900);
    const ebb = ebbsAt(wave);
    check("the water running out again catches nobody", !catches(wave, { x: 1500, y: 500 }, ebb + 10) && catches(wave, { x: 1500, y: 500 }, ebb - 10) && !catches(wave, { x: 1500, y: 500 }, 5900) && !catches(null, { x: 1500, y: 500 }, 6500));

    const times = [0, 60, 100, 300].map((late) => {
        const lagged = quiet(2);
        lagged.wave = { ...wave };
        return stand(lagged, 6000, 7500, { 0: { x: 1300, y: 500 }, 1: { x: 500, y: 500 } }, { host: 66, 0: 66, 1: 66 + late }).find((effect) => effect.kind === "push")!.now;
    });
    check("the wave is judged where the slowest page shows it, 100 ms at most", Math.abs(times[1] - times[0] - 60) < frame * 1.2 && Math.abs(times[2] - times[0] - 100) < frame * 1.2 && times[3] === times[2], times.map((time) => time.toFixed(0)).join(", "));

    const shoved = quiet(2);
    const bumped = tickAt(shoved, 6000, { 0: { x: 900, y: 500, dashing: true }, 1: { x: 920, y: 500 } });
    check("runners bump, and a dash shoves and stuns", bumped.some((effect) => effect.kind === "stun" && effect.slot === 1 && effect.until === 6000 + shoveStun) && Boolean(HighTide.marks(shoved, 6100)[1]?.knocked));
};

const roundChecks = (check: Check) => {
    const starts = slotsOf(10).map((slot) => gameOf(10).starts[slot]);
    check("everyone starts on the dry sand with room between them", starts.every((spot) => spot.x < dry - 40 && spot.y > 130 && spot.y < 980) && starts.every((one, index) => starts.slice(index + 1).every((other) => apart(one, other) > runnerRadius * 3)));

    const ranked = quiet(3);
    Object.assign(ranked.points, { 0: 31, 1: 44, 2: 2 });
    Object.assign(ranked.best, { 0: 14, 1: 9, 2: 2 });
    const award = HighTide.award(ranked);
    check("70 s, ranked by points, Beachcomber to the biggest load brought in at once, 3 at least", length === 70000 && HighTide.standings(ranked).map((standing) => standing.score).join() === "31,44,2" && HighTide.scoreOf(HighTide.view(ranked), 1) === "44" && award.title === "Beachcomber" && award.entries.map(({ slot, text }) => `${slot} ${text}`).join() === "0 14 in One Go,1 9 in One Go" && !HighTide.done(ranked, goAt + length - 1) && HighTide.done(ranked, goAt + length));

    const away = quiet(3);
    away.wave = waveOf("plain", 900);
    Object.assign(away.carried, { 1: 5 });
    away.away = new Set([1]);
    stand(away, 6000, 7000, { 0: { x: 500, y: 500 }, 1: { x: 1300, y: 500 } });
    away.slots = [1, 2];
    stand(away, 7000, 9000, {});
    check("an away runner is never caught, and a leaver crashes nothing", away.carried[1] === 5 && HighTide.standings(away).length === 2);
};

const playChecks = (check: Check, fakeContext: () => FakeContext) => {
    const short = (count: number, seed: number, lasts: number, watch?: (game: HighTideGame, now: number, positions: Positions) => void) => {
        const game = Object.assign(gameOf(count, seed), { endsAt: goAt + lasts });
        runBots(HighTide, game, seed, (now, positions) => watch?.(game, now, positions));
        return game;
    };
    const [first, second] = [short(3, 9, 9000), short(3, 9, 9000)];
    check("the same seed plays the same game", isDeepStrictEqual(HighTide.view(first), HighTide.view(second)) && !isDeepStrictEqual(first.shells, short(3, 10, 3000).shells));

    const faults: string[] = [];
    let [largest, calls, caught] = [0, 0, 0];
    const drawAt = (game: HighTideGame, now: number, positions: Positions) => {
        const view = HighTide.view(game);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(HighTide.marks(game, now)) || !numbersIn(view).every(Number.isInteger)) faults.push(`view at ${now.toFixed(0)}`);
        for (const you of [0, undefined]) {
            const context = fakeContext();
            HighTide.draw(context, JSON.parse(JSON.stringify(view)), { now, positions, you });
            calls += context.calls.count;
        }
    };
    let ended = gameOf(10);
    try {
        for (const beach of Object.keys(beaches)) {
            const game = Object.assign(gameOf(10), { beach, walls: beaches[beach](seeded(5)) });
            drawAt(game, goAt - 2000, spotsOf(slotsOf(10)));
            for (const [index, [kind, side]] of everyWave.entries()) {
                const wave = waveOf(kind, waves[kind].reach[0], side < 0 ? 0 : kind === "slanted" || kind === "side" ? 1080 : 500);
                const moments = [5700, 6150, standsAt(wave) + 20, ebbsAt(wave) + 300];
                drawAt(Object.assign(game, { wave }), moments[index % moments.length], spotsOf(slotsOf(10)));
            }
        }
        let index = 0;
        ended = short(10, 12, 24000, (game, now, positions) => {
            caught += game.pops.filter((pop) => pop.worth < 0 && pop.at === Math.round(now)).length;
            if (index++ % 60 === 0) drawAt(game, now, positions);
        });
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    const points = Object.values(ended.points);
    check("every wave on every beach draws, views survive JSON, hold whole numbers and stay small, bots bring shells in and get caught", !faults.length && largest < 5200 && calls > 0 && caught > 0 && Math.min(...points) > 0 && new Set(points).size > 4, faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, ${caught} caught with a load, points ${points.join(" ")}`);
};

export async function run({ check, fakeContext }: Harness) {
    beachChecks(check);
    shellChecks(check);
    waveChecks(check);
    caughtChecks(check);
    roundChecks(check);
    playChecks(check, fakeContext);
}

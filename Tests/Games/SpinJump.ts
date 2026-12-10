// Spin Jump, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import SpinJump, {
    type Bar,
    type SpinJumpGame,
    angleOf,
    barAngle,
    barTimes,
    clearFor,
    endAfter,
    fadeInFor,
    grace,
    jumpFor,
    length,
    nearest,
    nextPass,
    restFor,
    safeFor,
    showLead,
    turned,
} from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/SpinJump.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

const frame = 1000 / 60;
const goAt = 4000;
const lap = Math.PI * 2;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed = 1): SpinJumpGame => SpinJump.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));

// One Bar Of Our Own, Everyone But Slot 0 Away
const soloOf = (low: boolean, count = 2) => {
    const game = gameOf(count);
    game.bars = [{ low, offset: 0, showAt: goAt - 2000 }];
    game.away = new Set(slotsOf(count).slice(1));
    return game;
};

const passOf = (game: SpinJumpGame, slot: number, after: number, bar = 0) => nextPass(game.bars[bar], angleOf(game.order.length, game.order.indexOf(slot)), game.goAt, after);

const clickAt = (game: SpinJumpGame, slot: number, now: number, lag = 0) => SpinJump.click(game, slot, { kind: "click", x: 960, y: 540, lag }, now);

// Ticks The Host At 60 Hz, Players Acting First
const simulate = (game: SpinJumpGame, from: number, to: number, act: (now: number) => void = () => {}) => {
    const effects: (Effect & { now: number })[] = [];
    let now = from;
    for (; now < to; now += frame) {
        act(now);
        const pushed: Effect[] = [];
        SpinJump.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        if (SpinJump.done(game, now)) break;
    }
    return { effects, now };
};

const turnChecks = (check: Check) => {
    // A Lap At The Pace Of That Moment
    const lapAt = (seconds: number) => lap / ((turned(seconds + 0.0005) - turned(seconds - 0.0005)) / 0.001);
    const first = lapAt(0);
    const last = lapAt(length / 1000);
    check("the bars turn 1.6 rad/s plus 0.035 s², a lap 3.9 s at first and about 1.3 s by the end", Math.abs(first - 3.9) < 0.05 && last > 1.2 && last < 1.35, `${first.toFixed(2)} s then ${last.toFixed(2)} s`);
};

const barChecks = (check: Check) => {
    const faults: string[] = [];
    for (let seed = 1; seed <= 100; seed++) {
        const count = 2 + (seed % 9);
        const game = gameOf(count, seed);
        const [first, second, third] = game.bars;
        const shown = game.bars.map((bar) => bar.showAt - goAt).join();
        if (shown !== barTimes.join() || shown !== "1000,12000,26000" || !first.low || second.low || third.low) faults.push(`times ${shown}`);
        if (Math.abs(second.offset - first.offset - Math.PI) > 1e-9 || Math.abs(third.offset - first.offset - Math.PI / 2) > 1e-9) faults.push("offsets");
        // Once Shown, 0.6 Rad At Least Before The Next Player
        const angle = barAngle(first, goAt, first.showAt + fadeInFor);
        const gaps = slotsOf(count).map((place) => (((angleOf(count, place) - angle) % lap) + lap) % lap);
        if (Math.min(...gaps) < nearest - 1e-9) faults.push(`seed ${seed} gap ${Math.min(...gaps).toFixed(2)}`);
        const ahead = [first.showAt - showLead - 1, first.showAt - showLead, second.showAt - showLead - 1, second.showAt - showLead].map((now) => SpinJump.view(game, now).bars.length);
        if (ahead.join() !== "0,1,1,2") faults.push(`view ${ahead.join()}`);
    }
    check("bars show 1, 12 and 26 s after go, low, high opposite, high a quarter ahead, each in the view 150 ms ahead, bar 1 0.6 rad before its next player", !faults.length, faults.slice(0, 3).join("; "));

    // A Pass While Fading In Hits Nobody
    const fading = gameOf(2);
    fading.away = new Set([1]);
    fading.bars = [{ low: true, offset: angleOf(2, 0) - turned(1.3), showAt: goAt + 1000 }];
    const pass = passOf(fading, 0, goAt + 1000);
    simulate(fading, goAt, pass + clearFor + grace + frame);
    const later = soloOf(true);
    later.bars = [{ ...fading.bars[0], showAt: pass - fadeInFor - 1 }];
    simulate(later, goAt, pass + clearFor + grace + frame);
    // A Low Bar In The Last 0.2 S Still Counts
    const last = soloOf(true);
    last.bars = [{ low: true, offset: angleOf(2, 0) - turned(length / 1000 - 0.1), showAt: goAt + length - 100 - fadeInFor - 1 }];
    const finalPass = passOf(last, 0, last.bars[0].showAt);
    simulate(last, goAt + length - 1000, goAt + length + 1000);
    check("a bar crossing in the last 0.2 s is still judged", Math.abs(goAt + length - 100 - finalPass) < 2 && last.lives[0] === 2, `crossing ${Math.round(goAt + length - finalPass)} ms before the end, ${last.lives[0]} lives`);
    check("a bar fading in can hit nobody, once shown it does", pass < goAt + 1000 + fadeInFor && fading.lives[0] === 3 && later.lives[0] === 2, `pass ${pass - goAt - 1000} ms after it showed`);
};

const passChecks = (check: Check) => {
    // The Tick Each Crossing Shows, Against The Pass Found
    const game = gameOf(5, 3);
    const faults: string[] = [];
    let passes = 0;
    for (const [index, bar] of game.bars.entries()) {
        for (const place of slotsOf(5)) {
            const angle = angleOf(5, place);
            let pass = nextPass(bar, angle, goAt, bar.showAt);
            let laps = Math.floor((barAngle(bar, goAt, bar.showAt) - angle) / lap);
            for (let now = bar.showAt; now < goAt + length; now += frame) {
                const crossed = Math.floor((barAngle(bar, goAt, now) - angle) / lap);
                if (crossed === laps) continue;
                laps = crossed;
                passes++;
                if (now - pass < 0 || now - pass > frame) faults.push(`bar ${index} place ${place} found ${pass.toFixed(1)}, crossed by ${now.toFixed(1)}`);
                pass = nextPass(bar, angle, goAt, pass + 1);
            }
        }
    }
    check("the pass moment the host finds is within a tick of the true crossing", !faults.length && passes > 200, faults.slice(0, 2).join("; ") || `${passes} passes`);
};

const jumpChecks = (check: Check) => {
    // A Low Bar: In The Air 60 Ms Each Side
    const lowWith = (before: number) => {
        const game = soloOf(true);
        const pass = passOf(game, 0, goAt + 2000);
        clickAt(game, 0, pass - before);
        simulate(game, goAt, pass + clearFor + grace + frame);
        return game;
    };
    const clean = [clearFor + 1, 300, jumpFor - clearFor - 1].map((before) => lowWith(before));
    const hit = [clearFor - 1, jumpFor - clearFor + 1, 0].map((before) => lowWith(before));
    check(
        "a low bar jumped inside the window passes clean and counts, one jumped too early or too late hits",
        clean.every((game) => game.lives[0] === 3 && game.clean[0] === 1) && hit.every((game) => game.lives[0] === 2 && game.clean[0] === 0),
        `${clean.map((game) => game.lives[0]).join()} then ${hit.map((game) => game.lives[0]).join()}`,
    );

    // A High Bar: Airborne Within 60 Ms Hits
    const highWith = (before: number | null) => {
        const game = soloOf(false);
        const pass = passOf(game, 0, goAt + 2000);
        if (before !== null) clickAt(game, 0, pass - before);
        simulate(game, goAt, pass + clearFor + grace + frame);
        return game.lives[0];
    };
    const highs = [null, jumpFor + clearFor + 1, -clearFor - 1, jumpFor + clearFor - 1, -clearFor + 1, 200].map(highWith);
    check("a high bar spares a player on the floor and hits anyone in the air near it", highs.join() === "3,3,3,2,2,2", highs.join());

    // A Far Friend's Jump Arrives Late, Seen 70 Ms Early
    const farWith = (lag: number) => {
        const game = soloOf(true);
        const pass = passOf(game, 0, goAt + 2000);
        simulate(game, goAt, pass + 80);
        const waiting = game.lives[0] === 3 && game.clean[0] === 0;
        clickAt(game, 0, pass + 80, lag);
        simulate(game, pass + 80, pass + clearFor + grace + frame);
        return { waiting, lives: game.lives[0], seen: game.jumps[0][0] - pass };
    };
    const far = farWith(150);
    const near = farWith(0);
    check("a click's lag comes off, so a far friend's jump seen in time clears the bar, judged only after 150 ms", far.waiting && far.lives === 3 && Math.round(far.seen) === -70 && near.lives === 2, JSON.stringify([far, near]));

    const rest = gameOf(2);
    clickAt(rest, 0, goAt + 1000);
    clickAt(rest, 0, goAt + 1000 + jumpFor + restFor - 1);
    clickAt(rest, 0, goAt + 1000 + jumpFor + restFor);
    clickAt(rest, 0, goAt + 3000);
    clickAt(rest, 0, goAt - 10);
    check("no jump within 120 ms of landing, the last two kept", isDeepStrictEqual(rest.jumps[0], [goAt + 1000 + jumpFor + restFor, goAt + 3000]), JSON.stringify(rest.jumps[0]));
};

const hitChecks = (check: Check) => {
    // Three Low Bars Close Together, Nobody Jumping
    const game = soloOf(true);
    const pass = passOf(game, 0, goAt + 2000);
    game.bars = [0, 0.3, 1.2, 2.4, 3.4].map((ahead): Bar => ({ low: true, offset: ahead, showAt: goAt - 2000 }));
    const passes = game.bars.map((bar, index) => passOf(game, 0, goAt + 2000, index));
    const { effects } = simulate(game, goAt, Math.max(...passes) + 1000);
    const struck = passes.filter((each) => each < pass + 4000).sort((first, second) => first - second);
    const booms = effects.filter((effect) => effect.kind === "sound" && effect.name === "boom");
    const outs = effects.filter((effect) => effect.kind === "sound" && effect.name === "out");
    check(
        "a hit costs a life with a boom to them alone, 700 ms safe after it, three put them out with out on every page",
        game.lives[0] === 0 && booms.length === 3 && booms.every((effect) => effect.slot === 0) && outs.length === 1 && outs[0].slot === undefined && game.hitAt[0] !== undefined && game.outAt[0] !== undefined && safeFor === 700,
        `passes ${struck.map((each) => Math.round(each - pass)).join(", ")}, ${booms.length} booms`,
    );
    const safe = soloOf(true);
    safe.bars = [0, 0.5].map((ahead): Bar => ({ low: true, offset: ahead, showAt: goAt - 2000 }));
    const [late, early] = [0, 1].map((index) => passOf(safe, 0, goAt + 2000, index));
    simulate(safe, goAt, Math.max(late, early) + 500);
    check("no bar hits again within 700 ms of a hit", late - early < safeFor && safe.lives[0] === 2 && SpinJump.marks(safe)[0]?.hidden === true, `${(late - early).toFixed(0)} ms apart`);

    // Out: Bars Ignore Them After, Standing Still Changes Nothing
    const beforeOut = { ...game.clean };
    simulate(game, Math.max(...passes) + 1000, Math.max(...passes) + 6000);
    check("bars ignore a player who is out", game.lives[0] === 0 && isDeepStrictEqual(game.clean, beforeOut) && SpinJump.scoreOf(SpinJump.view(game, goAt + 9000), 0) === "Out");

    const away = gameOf(2);
    away.away = new Set([0, 1]);
    simulate(away, goAt, goAt + 30000);
    check("an Away player is never judged", away.lives[0] === 3 && away.lives[1] === 3 && away.clean[0] === 0);
};

const endChecks = (check: Check) => {
    // Slot 1 Never Jumps, Slot 0 Is Away And Left
    const game = gameOf(3, 5);
    game.away = new Set([0, 2]);
    game.lives[2] = 0;
    game.outAt[2] = goAt + 100;
    const { now } = simulate(game, goAt, goAt + length + 1000);
    // Done Once The Last Passes' Clicks Are In
    const waited = clearFor + grace;
    const ended = game.settledAt !== null && Math.abs(now - (game.settledAt + endAfter + waited)) <= frame && game.outAt[1] !== undefined && game.settledAt >= game.outAt[1];
    const quiet = gameOf(2, 6);
    quiet.away = new Set([0, 1]);
    const timeout = simulate(quiet, goAt, goAt + length + 1000).now;
    check("the game ends 1 s after one player or nobody is left, else 50 s after go, done once the last passes are judged", ended && Math.abs(timeout - (goAt + length + waited)) <= frame, `${((now - goAt) / 1000).toFixed(1)} s, ${((timeout - goAt) / 1000).toFixed(1)} s`);

    const ranked = gameOf(4);
    Object.assign(ranked.lives, { 0: 2, 1: 0, 2: 0, 3: 1 });
    Object.assign(ranked.outAt, { 1: goAt + 23400, 2: goAt + 9000 });
    Object.assign(ranked.clean, { 0: 12, 1: 0, 2: 1, 3: 4 });
    const scores = SpinJump.standings(ranked).map((standing) => standing.score).join();
    const view = SpinJump.view(ranked, goAt + 30000);
    const texts = [0, 1, 3].map((slot) => SpinJump.resultOf(ranked, slot)).join();
    const pills = [0, 1, 3].map((slot) => SpinJump.scoreOf(view, slot)).join();
    const award = SpinJump.award(ranked);
    const heels = award.title === "Spring Heels" && !award.lowest && award.entries.map((entry) => `${entry.slot} ${entry.value} ${entry.text}`).join() === "0 12 12 Jumps,2 1 1 Jump,3 4 4 Jumps";
    check("ranked by lives in, then by when out, later better, with texts and Spring Heels", scores === "1000002,23400,9000,1000001" && texts === "2 Lives Left,Out After 23.4s,1 Life Left" && pills === "2 Lives,Out,1 Life" && heels, `${texts} ${pills}`);
};

// Bots Jump Before Low Bars, Sometimes Under A High One
const botsOf = (game: SpinJumpGame, seed: number) => {
    const random = seeded(seed);
    const plans = new Map<string, number>();
    return (now: number) => {
        for (const [place, slot] of game.order.entries()) {
            if (!game.slots.includes(slot) || game.lives[slot] <= 0 || game.away?.has(slot)) continue;
            const lag = slot * 12;
            const angle = angleOf(game.order.length, place);
            for (const [index, bar] of game.bars.entries()) {
                if (now < bar.showAt) continue;
                const pass = nextPass(bar, angle, goAt, now + 50);
                const key = `${index} ${slot} ${Math.round(pass)}`;
                if (!plans.has(key)) plans.set(key, bar.low ? pass - 90 - random() * 380 : random() < 0.05 ? pass - 200 : -Infinity);
            }
            const due = [...plans.entries()].find(([key, start]) => key.split(" ")[1] === String(slot) && start <= now - lag && start > now - lag - frame);
            if (due) clickAt(game, slot, now, lag);
        }
    };
};

// A Whole Bot Game, Every Page Drawn In Every Phase
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 40 + count);
    const bots = botsOf(game, count);
    const phases = new Set<string>();
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    const { now } = simulate(game, goAt - 1500, goAt + length + 2000, (now) => {
        game.away = new Set(count > 2 && now > goAt + 5000 && now < goAt + 9000 ? [count - 1] : []);
        if (now >= goAt) bots(now);
        if (Math.round(now / frame) % 6) return;
        const view = SpinJump.view(game, now);
        const shown = view.bars.filter((bar) => now >= bar.showAt);
        phases.add(shown.length === 0 ? "waiting" : shown.some((bar) => now < bar.showAt + fadeInFor) ? "fading" : `${shown.length} bars`);
        if (Object.values(view.hitAt).some((at) => at !== undefined && now - at < 300)) phases.add("hit");
        if (Object.keys(view.outAt).length) phases.add("out");
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, 9]) {
            try {
                const context = fakeContext();
                SpinJump.draw(context, view, { now, you, clickedAt: now - 100 });
                calls += context.calls.count;
                if (SpinJump.control().mode !== "point") faults.push("control");
                SpinJump.scoreOf(view, you);
            } catch (error) {
                faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
            }
        }
    });
    const left = game.slots.filter((slot) => game.lives[slot] > 0).length;
    const ended = SpinJump.done(game, now) && Math.abs(now - game.endsAt - clearFor - grace) <= frame && (game.settledAt === null ? game.endsAt === goAt + length : game.endsAt === game.settledAt + endAfter);
    const everyPhase = ["waiting", "fading", "1 bars", "2 bars", "3 bars", "hit", "out"].every((phase) => phases.has(phase));
    check(
        `a whole game with ${count} players runs, views and draws on every page in every phase`,
        !faults.length && ended && everyPhase && largest < 8000 && calls > 1000 && SpinJump.standings(game).length === count && SpinJump.award(game).entries.length > 0,
        faults.length ? [...new Set(faults)].join("; ") : `${left} left at ${((now - goAt) / 1000).toFixed(1)} s, view ${largest} bytes, ${[...phases].join(", ")}`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    turnChecks(check);
    barChecks(check);
    passChecks(check);
    jumpChecks(check);
    hitChecks(check);
    endChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

// Spin Jump, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { BotPage, Effect, Lags } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import SpinJump, {
    type Pass,
    type SpinJumpGame,
    angleOf,
    barTimes,
    courseOf,
    crossings,
    endAfter,
    fadeInFor,
    firstPace,
    firstTurn,
    grace,
    heartFor,
    heartFrom,
    highFrom,
    jumpFor,
    leeway,
    length,
    lowFrom,
    motionOf,
    nearest,
    paceGain,
    passesOf,
    restFor,
    restSlack,
    safeFor,
    showLead,
    slowFor,
    speedAt,
    startLives,
    stopClear,
    strikes,
    struckOf,
    turnEvery,
    turnedAt,
    warnFor,
} from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/SpinJump.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

const frame = 1000 / 60;
const goAt = 4000;
const lap = Math.PI * 2;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed = 1): SpinJumpGame => SpinJump.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));

// Passes Of Our Own For Slot 0, Everyone Else Away
const passAt = goAt + 2000;
const soloOf = (passes: Pass[], count = 2) => {
    const game = gameOf(count);
    game.passes = Object.fromEntries(slotsOf(count).map((slot) => [slot, slot === 0 ? passes : []]));
    game.heartTimes = [];
    game.away = new Set(slotsOf(count).slice(1));
    return game;
};
const red = (at = passAt, overlap = 10): Pass => ({ low: true, at, overlap });
const blue = (at = passAt, overlap = 10): Pass => ({ low: false, at, overlap });

const clickAt = (game: SpinJumpGame, slot: number, now: number, lag = 0) => SpinJump.click(game, slot, { kind: "click", x: 960, y: 540, lag }, now);

// Ticks The Host At 60 Hz, Players Acting First
const simulate = (game: SpinJumpGame, from: number, to: number, act: (now: number) => void = () => {}, lags: Lags = {}) => {
    const effects: (Effect & { now: number })[] = [];
    let now = from;
    for (; now < to; now += frame) {
        act(now);
        const pushed: Effect[] = [];
        SpinJump.tick(game, now, {}, lags, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        if (SpinJump.done(game, now)) break;
    }
    return { effects, now };
};
const heard = (effects: Effect[], name: string) => effects.filter((effect) => effect.kind === "sound" && effect.name === name);

const turnChecks = (check: Check) => {
    const faults: string[] = [];
    for (let seed = 1; seed <= 200; seed++) {
        const count = 2 + (seed % 9);
        const { bars, turns } = courseOf(seeded(seed), count, goAt);
        const motion = motionOf(turns);
        if (turns.length < 3 || turns[0] < firstTurn - 700 || turns[0] > firstTurn + 700 || turns.at(-1)! > length - 4000) faults.push(`turns ${turns}`);
        for (const [index, turn] of turns.entries()) {
            const apart = turn - (turns[index - 1] ?? turn - turnEvery[0]);
            const [before, after] = [speedAt(motion, (turn - slowFor - 1) / 1000), speedAt(motion, (turn + slowFor + 1) / 1000)];
            if (apart < turnEvery[0] - 1 || apart > turnEvery[1] + 1) faults.push(`apart ${apart}`);
            if (Math.sign(before) === Math.sign(after) || Math.abs(speedAt(motion, turn / 1000)) > 1e-9) faults.push(`turn ${before} ${after}`);
            for (const bar of bars.filter((bar) => bar.showAt < goAt + turn)) {
                for (const place of slotsOf(count)) if (Math.cos(bar.offset + turnedAt(motion, turn / 1000) - angleOf(count, place)) > Math.cos(stopClear) + 1e-9) faults.push(`seed ${seed} stops on a player`);
            }
        }
        // No Jump In Angle Or Speed Anywhere
        for (let seconds = 0.01; seconds < length / 1000; seconds += 0.01) {
            if (Math.abs(turnedAt(motion, seconds) - turnedAt(motion, seconds - 0.01)) > 0.05 || Math.abs(speedAt(motion, seconds) - speedAt(motion, seconds - 0.01)) > 0.07) faults.push(`seed ${seed} jumps at ${seconds.toFixed(2)}`);
        }
    }
    const plain = motionOf([]);
    check("the bars turn 2.2 rad/s plus 0.05 a second, and turn back smoothly near 6 s and then every 4.5 to 9.5 s, never stopping on a player", !faults.length && speedAt(plain, 0) === firstPace && Math.abs(speedAt(plain, 50) - firstPace - 50 * paceGain) < 1e-9, faults.slice(0, 3).join("; "));

    // Each Turn In The View 150 Ms Before Its Warning
    const game = gameOf(4, 2);
    const warned = game.goAt + game.turns[0] - slowFor - warnFor;
    const seen = [warned - showLead - 1, warned - showLead].map((now) => SpinJump.view(game, now).turns.length);
    const { effects } = simulate(gameOf(4, 2), goAt, goAt + game.turns[0] + 100);
    const [signal] = heard(effects, "signal");
    check("a turn reaches the view 150 ms before its warning, which sounds on every page 1.2 s before the bars slow", seen.join() === "0,1" && warnFor >= 1000 && signal?.kind === "sound" && signal.at === warned && signal.slot === undefined && heard(effects, "roll").length === 1, `${seen}`);
};

const barChecks = (check: Check) => {
    const blues = new Set<number>();
    const faults: string[] = [];
    for (let seed = 1; seed <= 100; seed++) {
        const count = 2 + (seed % 9);
        const game = gameOf(count, seed);
        blues.add(game.bars.findIndex((bar) => !bar.low));
        if (!game.bars[0].low || game.bars.filter((bar) => !bar.low).length !== 1 || game.bars.map((bar) => bar.showAt - goAt).join() !== "1000,5000,10000,15000" || barTimes.length !== 4) faults.push("bars");
        // Once Shown, 0.6 Rad At Least Before The Next Player
        const first = game.bars[0];
        const angle = first.offset + turnedAt(motionOf([]), (first.showAt + fadeInFor - goAt) / 1000);
        const gaps = slotsOf(count).map((place) => (((angleOf(count, place) - angle) % lap) + lap) % lap);
        if (Math.min(...gaps) < nearest - 1e-9) faults.push(`seed ${seed} gap ${Math.min(...gaps).toFixed(2)}`);
        const ahead = game.bars.flatMap((bar) => [bar.showAt - showLead - 1, bar.showAt - showLead]).map((now) => SpinJump.view(game, now).bars.length);
        if (ahead.join() !== "0,1,1,2,2,3,3,4") faults.push(`view ${ahead.join()}`);
        if (slotsOf(count).some((slot) => game.passes[slot].some((pass) => pass.at < goAt + barTimes[0] + fadeInFor))) faults.push("hits while fading in");
    }
    check("a red bar at 1 s, then two red and one blue in any order at 5, 10 and 15 s, each in the view 150 ms ahead and hitting nobody while it fades in", blues.size === 3 && !faults.length, faults.slice(0, 3).join("; "));
};

const passChecks = (check: Check) => {
    // Each Crossing Seen Against The Pass Found, Both Ways Round
    const faults: string[] = [];
    let passes = 0;
    let back = 0;
    for (let seed = 1; seed <= 10; seed++) {
        const { bars, turns } = courseOf(seeded(seed), 5, goAt);
        const motion = motionOf(turns);
        for (const bar of bars) {
            for (const place of slotsOf(5)) {
                const angle = angleOf(5, place);
                const found = crossings(motion, bar.offset, angle, 0, length / 1000);
                let laps = Math.floor((bar.offset - angle) / lap);
                for (let seconds = 0; seconds < length / 1000; seconds += 0.004) {
                    const crossed = Math.floor((bar.offset + turnedAt(motion, seconds) - angle) / lap);
                    if (crossed === laps) continue;
                    if (crossed < laps) back++;
                    laps = crossed;
                    passes++;
                    const next = found.shift() ?? -1;
                    if (seconds - next < -1e-6 || seconds - next > 0.005) faults.push(`found ${next.toFixed(3)}, crossed by ${seconds.toFixed(3)}`);
                }
            }
        }
    }
    check("the passes the host finds are the true crossings, whichever way the bars turn", !faults.length && passes > 3500 && back > 1000, faults.slice(0, 2).join("; ") || `${passes} passes, ${back} of them turning back`);

    // A Page Finds The Same Moments As The Host
    const game = gameOf(6, 9);
    const at = goAt + 21000;
    const view = SpinJump.view(game, at);
    const own = passesOf(view.bars, motionOf(view.turns), angleOf(6, 2), goAt, at - 3000, at);
    const hosts = game.passes[2].filter((pass) => pass.at >= at - 3000 && pass.at <= at);
    check("a page finds the same passes from its view", own.length > 1 && isDeepStrictEqual(own, hosts), `${own.length} in 3 s`);
};

const jumpChecks = (check: Check) => {
    const livesWith = (pass: Pass, before: number | null) => {
        const game = soloOf([pass]);
        if (before !== null) clickAt(game, 0, passAt - before);
        simulate(game, goAt, passAt + 200);
        return `${game.lives[0]}${game.clean[0]}`;
    };
    // In The Air At Any Moment Of The Touch Clears
    const lows = [lowFrom - 9, lowFrom + 1, 250, jumpFor - lowFrom + 9].map((before) => livesWith(red(), Math.round(before)));
    const lowHits = [null, lowFrom - 12, jumpFor - lowFrom + 12, -20].map((before) => livesWith(red(), before === null ? null : Math.round(before)));
    check("a red bar spares whoever is drawn over it at any moment of its touch, counts the jump clean, and hits anyone it meets low all along", lows.join() === "31,31,31,31" && lowHits.join() === "20,20,20,20" && lowFrom > 15 && lowFrom < 30, `${lows} then ${lowHits}, clear from ${lowFrom.toFixed(0)} ms`);
    const highs = [null, highFrom - 1, jumpFor - highFrom + 1, highFrom + 9].map((before) => livesWith(blue(), before === null ? null : Math.round(before)));
    const highHits = [highFrom + 12, 250, jumpFor - highFrom - 12].map((before) => livesWith(blue(), Math.round(before)));
    check("a blue bar spares a player on the floor or barely off it, and hits one high enough to touch it", highs.join() === "30,30,30,30" && highHits.join() === "20,20,20", `${highs} then ${highHits}, touched from ${highFrom.toFixed(0)} ms`);

    // Host Hit Is Instant, Friend's Comes After Lag
    const judgedAfter = (lag: number) => {
        const game = soloOf([red()]);
        const { effects } = simulate(game, goAt, passAt + 400, () => {}, { 0: lag });
        const only = soloOf([]);
        only.passes = { 0: [], 1: [red()] };
        only.away = new Set([0]);
        const friend = simulate(only, goAt, passAt + 400, () => {}, { 0: 66, 1: 66 + lag });
        return [effects, friend.effects].map((each) => Math.round((each.find((effect) => effect.kind === "sound" && effect.name === "boom")?.now ?? Infinity) - passAt));
    };
    const [host, friend] = judgedAfter(100);
    check("the host's own hit comes within 45 ms of the pass, a friend's only their lag and 50 ms later", host >= 10 && host <= 45 && friend >= 160 && friend <= 195, `${host} ms, ${friend} ms`);

    // A Far Friend's Click Arrives After The Pass, Still Counting
    const far = soloOf([]);
    far.passes = { 0: [], 1: [red()] };
    far.away = new Set([0]);
    const lags = { 0: 66, 1: 200 };
    const late = passAt - 40 + 150;
    simulate(far, goAt, late, () => {}, lags);
    const waiting = far.lives[1] === 3 && far.clean[1] === 0;
    clickAt(far, 1, late, 150);
    simulate(far, late, passAt + 400, () => {}, lags);
    check("a click's lag comes off, and the judge waits for it, so a jump in time on a friend's screen clears the bar", waiting && far.lives[1] === 3 && far.clean[1] === 1 && far.jumps[1]?.[0] === passAt - 40, JSON.stringify(far.jumps[1]));

    const rest = gameOf(2);
    clickAt(rest, 0, goAt + 1000);
    clickAt(rest, 0, goAt + 1000 + jumpFor + restFor - restSlack - 1);
    clickAt(rest, 0, goAt + 1000 + jumpFor + restFor - restSlack);
    clickAt(rest, 0, goAt + 3000);
    clickAt(rest, 0, goAt - 10);
    check("no jump before landing and resting, the last two kept", isDeepStrictEqual(rest.jumps[0], [goAt + 1600, goAt + 3000]), JSON.stringify(rest.jumps[0]));
};

// Someone Who Sees The Whole Course, In 10 Ms Steps
const perfectRun = (passes: readonly Pass[]): number[] | null => {
    const step = 10;
    const steps = length / step;
    const from: (number | null | undefined)[] = Array(steps + 80).fill(undefined);
    from[0] = null;
    for (let index = 0; index < steps; index++) {
        if (from[index] === undefined) continue;
        const now = goAt + index * step;
        // Standing Still, Unless A Red Bar Comes
        if (!passes.some((pass) => pass.at > now - step && pass.at <= now + step && pass.low)) from[index + 1] ??= null;
        // Every Pass Met Must Miss, 30 Ms Off Either Way
        const free = jumpFor + restFor + 30;
        const met = passes.filter((pass) => pass.at > now - step && pass.at <= now + free + step);
        const after = index + free / step;
        if (from[after] === undefined && met.some((pass) => pass.low) && [-30, 0, 30].every((off) => met.every((pass) => !strikes(pass, [now + off])))) from[after] = index;
    }
    // Back From The End, Jump By Jump
    const starts: number[] = [];
    let at = from.findLastIndex((jumped) => jumped !== undefined);
    if (at < steps) return null;
    while (at > 0) {
        const jumped = from[at];
        if (typeof jumped === "number") starts.unshift(goAt + jumped * step);
        at = typeof jumped === "number" ? jumped : at - 1;
    }
    return starts;
};

const perfectChecks = (check: Check) => {
    const faults: string[] = [];
    const wobble = seeded(5);
    let jumps = 0;
    let players = 0;
    for (let count = 2; count <= 10; count++) {
        for (let seed = 1; seed <= 12; seed++) {
            const game = gameOf(count, seed * 31 + count);
            const plans = game.order.map((slot) => perfectRun(game.passes[slot])?.map((start) => start + (wobble() - 0.5) * 50));
            if (plans.some((plan) => !plan)) {
                faults.push(`seed ${seed * 31 + count} with ${count} has no way through`);
                continue;
            }
            players += count;
            jumps += plans.reduce((sum, plan) => sum + plan!.length, 0);
            const { effects } = simulate(game, goAt, goAt + length + 500, (now) => {
                for (const [slot, plan] of plans.entries()) if (plan!.length && plan![0] <= now) clickAt(game, slot, now, now - plan!.shift()!);
            });
            if (game.slots.some((slot) => game.lives[slot] !== startLives) || heard(effects, "boom").length) faults.push(`seed ${seed * 31 + count} with ${count} hit ${JSON.stringify(game.lives)}`);
        }
    }
    check("a perfect player, 25 ms off either way, lives through the whole game unhurt with 2 to 10 players over 108 seeds", !faults.length && leeway >= 50, faults.slice(0, 3).join("; ") || `${(jumps / players).toFixed(0)} jumps a player`);
};

const hitChecks = (check: Check) => {
    // Five Passes, The Second Too Soon To Hit
    const game = soloOf([red(), red(passAt + 300), red(passAt + 800), red(passAt + 1600), red(passAt + 2400)]);
    const { effects } = simulate(game, goAt, passAt + 4000);
    const booms = heard(effects, "boom");
    const outs = heard(effects, "out");
    check(
        "a hit costs a life with a boom to them alone, 700 ms safe after it, three put them out with out on every page",
        game.lives[0] === 0 && booms.length === 3 && booms.every((effect) => effect.slot === 0) && outs.length === 1 && outs[0].slot === undefined && game.outAt[0] === passAt + 1600 && game.struckAt[0] === passAt + 1600 && safeFor === 700,
        `${booms.length} booms, out at ${game.outAt[0]}`,
    );
    check("bars ignore a player who is out", SpinJump.scoreOf(SpinJump.view(game, goAt + 9000), 0) === "Out" && SpinJump.marks(game)[0]?.hidden === true && !game.passes[0].length);

    const away = gameOf(2);
    away.away = new Set([0, 1]);
    simulate(away, goAt, goAt + 30000);
    const gone = gameOf(3, 8);
    gone.slots = [0, 2];
    simulate(gone, goAt, goAt + 12000);
    const view = SpinJump.view(gone, goAt + 12000);
    check("an Away player is never judged and gets no heart, and a leaver's spot stays empty", away.lives[0] === 3 && away.lives[1] === 3 && away.clean[0] === 0 && away.heart === null && view.lives[1] === undefined && view.order.length === 3 && gone.struckAt[1] === undefined);
};

const heartChecks = (check: Check) => {
    const heartOf = (lives: number, before: number, passes: Pass[] = []) => {
        const game = soloOf(passes);
        game.lives[0] = lives;
        game.heart = { slot: 0, showAt: passAt };
        clickAt(game, 0, passAt + before);
        const { effects } = simulate(game, passAt, passAt + heartFor + 800);
        return { lives: game.lives[0], clean: game.clean[0], takenAt: game.heart.takenAt, gems: heard(effects, "gem") };
    };
    const back = heartOf(1, 500);
    const full = heartOf(3, 500);
    const early = heartOf(1, -400);
    const late = heartOf(1, heartFor - 100);
    check(
        "the top of a jump takes the heart: a life back up to 3, a clean jump with 3 left, a gem to them alone",
        back.lives === 2 && back.takenAt === Math.round(passAt + 500 + heartFrom) && heartFrom > 150 && back.gems.length === 1 && back.gems[0].slot === 0 && full.lives === 3 && full.clean === 1 && early.lives === 1 && late.lives === 1 && late.takenAt === undefined,
        JSON.stringify([back, full, early, late].map(({ lives, takenAt }) => [lives, takenAt && takenAt - passAt])),
    );
    // The Last Life Lost On The Way Up Comes First
    const struck = heartOf(1, 500, [blue(passAt + 500 + 120)]);
    check("a bar met on the way up is judged before the heart", struck.lives === 0 && struck.takenAt === undefined);

    // Over Many Games: Fewest Lives First, Never Twice Running
    const faults: string[] = [];
    let hearts = 0;
    for (let seed = 1; seed <= 60; seed++) {
        const game = gameOf(2 + (seed % 9), seed);
        const chance = seeded(seed + 500);
        let last = game.heart;
        simulate(game, goAt, goAt + length + 500, (now) => {
            if (chance() < 0.01) game.away = new Set(game.slots.filter(() => chance() < 0.3));
            for (const slot of game.slots) if (chance() < 0.02) clickAt(game, slot, now);
            const heart = game.heart;
            if (heart === last || !heart) return;
            hearts++;
            if (heart.slot === last?.slot) faults.push(`seed ${seed} twice running`);
            const least = Math.min(...game.slots.filter((slot) => game.lives[slot] > 0 && !game.away?.has(slot) && slot !== last?.slot).map((slot) => game.lives[slot]));
            if (heart.showAt - now < showLead - 2 * frame - 1 || heart.showAt - now > showLead + frame) faults.push(`lead ${heart.showAt - now}`);
            if (game.lives[heart.slot] > least + 1) faults.push(`seed ${seed} to ${game.lives[heart.slot]} lives, least ${least}`);
            last = heart;
        });
    }
    const quiet = gameOf(5, 3);
    const given: number[] = [];
    for (const slot of quiet.slots) quiet.passes[slot] = [];
    simulate(quiet, goAt, goAt + length, () => {
        if (quiet.heart && quiet.heart.slot !== given.at(-1)) given.push(quiet.heart.slot);
    });
    check("a heart comes about every 8 s, 150 ms ahead, to whoever has the fewest lives, level players in turn and nobody twice running", !faults.length && hearts > 75 && given.length >= 5 && new Set(given.slice(0, 5)).size === 5, faults.slice(0, 3).join("; ") || `${hearts} hearts, ${given}`);
};

// A Friend 60 Ms Away, Views Late, Clicks Unsteady
const ownHitChecks = (check: Check) => {
    const faults: string[] = [];
    let shown = 0;
    let sooner = 0;
    for (let seed = 1; seed <= 60; seed++) {
        const game = gameOf(2, seed);
        for (const slot of game.slots) game.lives[slot] = 60;
        const random = seeded(seed + 900);
        const views: { at: number; view: ReturnType<typeof SpinJump.view> }[] = [];
        const clicks: { at: number; lag: number }[] = [];
        const told = new Set<number>();
        const flashed = new Map<number, number>();
        const answered = new Map<number, number>();
        let clickedAt: number | undefined;
        let viewAt = -Infinity;
        simulate(
            game,
            goAt,
            goAt + length + 400,
            (now) => {
                if (random() < 0.03) {
                    clickedAt = now;
                    clicks.push({ at: now + 60 + random() * 50, lag: 76 });
                }
                while (clicks.length && clicks[0].at <= now) clickAt(game, 1, now, clicks.shift()!.lag);
                if (game.struckAt[1] !== undefined) told.add(game.struckAt[1]);
                if (now - viewAt >= 50) {
                    viewAt = now;
                    views.push({ at: now + 60, view: structuredClone(SpinJump.view(game, now)) });
                }
                while (views.length > 1 && views[1].at <= now) views.shift();
                if (!views[0] || views[0].at > now) return;
                const view = views[0].view;
                if (view.struckAt[1] !== undefined && !answered.has(view.struckAt[1])) answered.set(view.struckAt[1], now);
                const passes = passesOf(view.bars, motionOf(view.turns), angleOf(2, 1), goAt, now - 300, now);
                const struck = struckOf(view, 1, { now, you: 1, clickedAt }, passes);
                if (struck !== undefined && !flashed.has(struck)) flashed.set(struck, now);
            },
            { 0: 66, 1: 126 },
        );
        shown += flashed.size;
        for (const [struck, at] of flashed) {
            if (!told.has(struck)) faults.push(`seed ${seed} flashed ${struck - goAt}, never given`);
            if (at < (answered.get(struck) ?? Infinity)) sooner++;
        }
    }
    check("your own page shows your hit at once, and never one the host does not give", !faults.length && shown > 500 && sooner > shown * 0.5, faults.slice(0, 3).join("; ") || `${sooner} of ${shown} before the host said so`);
};

const endChecks = (check: Check) => {
    // Slot 1 Never Jumps, Slot 0 Is Away And Left
    const game = gameOf(3, 5);
    game.away = new Set([0, 2]);
    game.lives[2] = 0;
    game.outAt[2] = goAt + 100;
    const { now } = simulate(game, goAt, goAt + length + 1000);
    const ended = game.settledAt !== null && Math.abs(now - (game.settledAt + endAfter + grace)) <= frame && game.outAt[1] !== undefined && game.settledAt >= game.outAt[1];
    const quiet = gameOf(2, 6);
    quiet.away = new Set([0, 1]);
    const timeout = simulate(quiet, goAt, goAt + length + 1000).now;
    check("the game ends 1 s after one player or nobody is left, else 50 s after go, done once the last passes are judged", ended && Math.abs(timeout - (goAt + length + grace)) <= frame, `${((now - goAt) / 1000).toFixed(1)} s, ${((timeout - goAt) / 1000).toFixed(1)} s`);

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

// The Same Luck For The Same Key, Like Bot.ts
const luckOf = (seed: number) => (key: string | number) => seeded([...`${seed} ${key}`].reduce((hash, letter) => Math.imul(hash ^ letter.codePointAt(0)!, 16777619) >>> 0, 2166136261))();
const botsOf = (game: SpinJumpGame, seed: number) => {
    const lucks = game.slots.map((slot) => luckOf(seed * 100 + slot));
    return (now: number) => {
        const view = SpinJump.view(game, now);
        for (const slot of game.slots) {
            const page: BotPage = { slot, now, at: { x: 960, y: 540 }, positions: {}, luck: lucks[slot] };
            if (!game.away?.has(slot) && SpinJump.bot(view, page)?.click) clickAt(game, slot, now);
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
        phases.add(shown.length === 0 ? "waiting" : shown.some((bar) => now < bar.showAt + fadeInFor) ? "fading" : "playing");
        if (Object.values(view.struckAt).some((at) => at !== undefined && now - at < 300)) phases.add("hit");
        if (view.turns.some((turn) => Math.abs(goAt + turn - now) < slowFor)) phases.add("turning");
        if (view.heart && now >= view.heart.showAt) phases.add(view.heart.takenAt === undefined ? "heart" : "caught");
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
    const ended = SpinJump.done(game, now) && Math.abs(now - game.endsAt - grace) <= frame && game.endsAt === Math.min(goAt + length, (game.settledAt ?? Infinity) + endAfter);
    const everyPhase = ["waiting", "fading", "playing", "hit", "turning", "heart", "caught"].every((phase) => phases.has(phase));
    check(
        `a whole game with ${count} bots runs, views and draws on every page in every phase`,
        !faults.length && ended && everyPhase && largest < 8000 && calls > 1000 && SpinJump.standings(game).length === count && SpinJump.award(game).entries.length > 0,
        faults.length ? [...new Set(faults)].join("; ") : `${left} left at ${((now - goAt) / 1000).toFixed(1)} s, view ${largest} bytes, ${[...phases].join(", ")}`,
    );
};

// Bots Last A Good While, But Not For Ever
const botChecks = (check: Check) => {
    const lasted: number[] = [];
    for (let seed = 1; seed <= 20; seed++) {
        const game = gameOf(6, seed);
        simulate(game, goAt, goAt + length + 500, botsOf(game, seed));
        lasted.push(...game.slots.map((slot) => ((game.outAt[slot] ?? goAt + length) - goAt) / 1000));
    }
    const middle = lasted.sort((first, second) => first - second)[lasted.length / 2];
    const whole = lasted.filter((seconds) => seconds >= length / 1000).length / lasted.length;
    check("bots jump well but not for ever", middle > 20 && whole > 0.1 && whole < 0.7, `half out by ${middle.toFixed(0)} s, ${Math.round(whole * 100)}% live to the end`);
};

export async function run({ check, fakeContext }: Harness) {
    turnChecks(check);
    barChecks(check);
    passChecks(check);
    jumpChecks(check);
    perfectChecks(check);
    hitChecks(check);
    heartChecks(check);
    ownHitChecks(check);
    endChecks(check);
    botChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

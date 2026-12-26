import { isDeepStrictEqual } from "node:util";
import type { Harness, Check, FakeContext } from "../Shared.ts";
import type { Effect, Point, Position, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import CoinRush, { type Coin, type CoinKind, type CoinRushGame, coinAt, dropMost, flyFor, goldShare, kinds, length, magnet, most, rateOf, scatter } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/CoinRush.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { bumpSpeed, newRunner, shove, shoveSpeed, shoveStun, startDash, step } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardHeight, boardWidth, fadeFor, fadeOutFor, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { average, frame, goAt, near, slotsOf, sounds, spotsOf, survivesJson } from "../Shared.ts";
import { lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";

const inBand = (coin: Coin) => coin.x - kinds[coin.kind].radius >= 0 && coin.x + kinds[coin.kind].radius <= boardWidth && coin.y - kinds[coin.kind].radius >= hudHeight && coin.y + kinds[coin.kind].radius <= boardHeight - hudHeight;

const gameOf = (count: number, seed = 1): CoinRushGame => {
    const slots = slotsOf(count);
    return CoinRush.start(slots, seeded(seed), goAt, spotsOf(slots));
};

const quietGame = (count: number) => {
    const game = gameOf(count);
    game.nextAt = Infinity;
    return game;
};

const place = (game: CoinRushGame, kind: CoinKind, x: number, y: number, born: number) => {
    const coin: Coin = { id: game.nextId++, kind, x, y, born, ends: born + kinds[kind].life };
    game.coins.push(coin);
    return coin;
};

const simulate = (game: CoinRushGame, from: number, to: number, positionsAt: (now: number) => Positions) => {
    const effects: Effect[] = [];
    for (let now = from; now < to; now += frame) CoinRush.tick(game, now, positionsAt(now), {}, effects);
    return effects;
};

const nearest = (runner: Point, points: Point[]) => points.reduce<Point | undefined>((best, point) => (!best || Math.hypot(point.x - runner.x, point.y - runner.y) < Math.hypot(best.x - runner.x, best.y - runner.y) ? point : best), undefined);

const greedy = (game: CoinRushGame, seed: number) => {
    const random = seeded(seed);
    const runners = game.slots.map((slot) => newRunner(game.starts[slot]));
    return (now: number, effects: Effect[]): Positions => {
        for (const effect of effects) {
            if (effect.kind === "push") shove(runners[effect.slot], effect.x, effect.y, now);
            if (effect.kind === "stun") runners[effect.slot].stunUntil = effect.until;
        }
        for (const runner of runners) {
            const goal = nearest(runner, game.coins.filter((coin) => coin.takenAt === undefined && now >= coin.born)) ?? runner;
            const rival = nearest(runner, runners.filter((other) => other !== runner));
            const close = rival && Math.hypot(rival.x - runner.x, rival.y - runner.y) < 120 ? rival : undefined;
            if (close && random() < 0.05) startDash(runner, now);
            step(runner, close && now < runner.dashUntil ? close : goal, frame, now);
        }
        return Object.fromEntries(runners.map((runner, slot): [number, Position] => [slot, { x: runner.x, y: runner.y, dashing: now < runner.dashUntil }]));
    };
};

const takeChecks = (check: Check) => {
    const taking = quietGame(3);
    const silver = place(taking, "silver", 600, 500, 5000);
    const gold = place(taking, "gold", 1200, 500, 5000);
    const effects = simulate(taking, 5100, 5100 + frame, () => ({ 0: { x: 620, y: 500 }, 1: { x: 570, y: 500 }, 2: { x: 1200, y: 530 } }));
    const popping = Object.keys(CoinRush.view(taking).coins).length === 2;
    simulate(taking, 5800, 5800 + frame, () => ({}));
    check("a runner touching a coin takes it, the nearer of two, silver 1 and gold 3, a coin sound on their page", taking.held[0] === 1 && taking.held[1] === 0 && taking.held[2] === 3 && silver.takenBy === 0 && gold.takenBy === 2 && sounds(effects) === "coin 0,coin 2" && popping && !taking.coins.length, sounds(effects));

    const timing = quietGame(1);
    const later = place(timing, "silver", 600, 500, 6000);
    const brief = place(timing, "gold", 1200, 500, 5000);
    simulate(timing, 5900, 5900 + frame, () => ({ 0: { x: 600, y: 500 } }));
    const notYet = later.takenAt === undefined;
    simulate(timing, 6000, 6000 + frame, () => ({ 0: { x: 600, y: 500 } }));
    simulate(timing, brief.ends, brief.ends + frame, () => ({ 0: { x: 1200, y: 500 } }));
    check("a coin is taken only while it shows, gold for 4 s and silver for 12 s", notYet && later.takenBy === 0 && brief.takenAt === undefined && kinds.gold.life === 4000 && kinds.silver.life === 12000 && timing.held[0] === 1);

    const shown = (time: number) => coinAt(later, time).alpha;
    check("coins fade in as they show and fade out over their last second", shown(later.born) === 0 && shown(later.born + fadeFor) === 1 && shown(later.ends - fadeOutFor - 1) === 1 && near(shown(later.ends - fadeOutFor / 2), 0.5, 1e-9) && shown(later.ends) === 0 && fadeOutFor === 1000);
};

const magnetChecks = (check: Check) => {
    const game = quietGame(3);
    game.held[2] = 5;
    const spots = { 0: { x: 600, y: 540 }, 1: { x: 1500, y: 900 }, 2: { x: 300, y: 200 } };
    simulate(game, goAt, goAt + magnet.first, () => spots);
    const lying = game.magnet!;
    const isFar = lying.born === goAt + magnet.first && Math.hypot(lying.x - 300, lying.y - 200) > 700;
    Object.assign(lying, { x: 600, y: 540 });
    const heard = sounds(simulate(game, lying.born, lying.born + frame, () => spots));
    place(game, "gold", 600 + magnet.reach - 5, 540, lying.born);
    place(game, "silver", 600, 540 + magnet.reach + 5, lying.born);
    simulate(game, lying.born + frame, lying.born + frame * 3, () => spots);
    const pulled = game.held[0] === 3 && game.magnet === null;
    place(game, "silver", 700, 540, lying.born + magnet.lasts + frame);
    simulate(game, lying.born + magnet.lasts + frame, lying.born + magnet.lasts + frame * 3, () => spots);
    check("a magnet drops at 7 s far from who leads, and brings every coin within 130 px for 3 s", isFar && heard === "magnet 0" && pulled && game.held[0] === 3 && magnet.lasts === 3000 && magnet.reach === 130, JSON.stringify({ lying, heard, held: game.held }));
};

const spawnChecks = (check: Check) => {
    const watched = gameOf(4, 21);
    const announced = new Map<string, number>();
    for (let now = goAt; now < watched.endsAt; now += frame) {
        CoinRush.tick(watched, now, {}, {}, []);
        for (const [id, coin] of Object.entries(CoinRush.view(watched).coins)) if (!announced.has(id)) announced.set(id, coin.born - now);
    }
    check("every coin reaches the view 150 ms before it shows", announced.size > 60 && [...announced.values()].every((ahead) => ahead > lead - frame * 2), `${announced.size} coins, least ${Math.min(...announced.values()).toFixed(0)} ms ahead`);

    const rateFor = (count: number, away: number[] = []) => {
        let spawned = 0;
        for (let seed = 1; seed <= 6; seed++) {
            const game = gameOf(count, seed);
            game.away = new Set(away);
            simulate(game, goAt, game.endsAt, () => {
                game.coins = [];
                return {};
            });
            spawned += game.nextId;
        }
        return spawned / 6 / (length / 1000);
    };
    const rates = [rateFor(2), rateFor(6), rateFor(8)];
    const sitting = rateFor(8, [2, 3, 4, 5, 6, 7]);
    check("about 2 coins a second plus 0.5 for each player over 2, away players adding none", rates.every((rate, index) => near(rate, rateOf([2, 6, 8][index]), 0.08)) && near(sitting, rateOf(2), 0.08) && rateOf(8) === 5, `${rates.map((rate) => rate.toFixed(2)).join(", ")} a second, ${sitting.toFixed(2)} with 6 of 8 away`);

    const crowded = gameOf(8, 3);
    let fullest = 0;
    const seen: Coin[] = [];
    simulate(crowded, goAt, crowded.endsAt, (now) => {
        fullest = Math.max(fullest, crowded.coins.filter((coin) => now < coin.ends).length);
        seen.push(...crowded.coins.filter((coin) => !seen.includes(coin)));
        return {};
    });
    check("at most 30 coins on the board", fullest === most, `${fullest} at most`);

    const kindsSeen: CoinKind[] = [];
    for (let seed = 1; seed <= 6; seed++) {
        const game = gameOf(8, seed);
        simulate(game, goAt, game.endsAt, () => {
            kindsSeen.push(...game.coins.map((coin) => coin.kind));
            game.coins = [];
            return {};
        });
    }
    const goldSeen = kindsSeen.filter((kind) => kind === "gold").length / kindsSeen.length;
    check("about 10% of coins are gold, every coin between the top bar and the score pills", near(goldSeen, goldShare, 0.3) && seen.every(inBand), `${(goldSeen * 100).toFixed(1)}% gold of ${kindsSeen.length}`);

    const standing = { 0: { x: 480, y: 400 }, 1: { x: 1440, y: 400 }, 2: { x: 480, y: 800 }, 3: { x: 1440, y: 800 } };
    const random = seeded(99);
    const spread: number[] = [];
    const plain: number[] = [];
    for (let seed = 1; seed <= 4; seed++) {
        const game = gameOf(4, seed);
        for (let now = goAt; now < game.endsAt; now += frame) {
            const others = [...Object.values(standing), ...game.coins.filter((coin) => coin.takenAt === undefined && now < coin.ends)];
            const room = (spot: Point) => Math.min(...others.map((other) => Math.hypot(other.x - spot.x, other.y - spot.y)));
            const known = game.nextId;
            CoinRush.tick(game, now, standing, {}, []);
            for (const coin of game.coins.filter((entry) => entry.id >= known)) {
                spread.push(room(coin));
                plain.push(room({ x: between(random, 18, boardWidth - 18), y: between(random, hudHeight + 18, boardHeight - hudHeight - 18) }));
            }
        }
    }
    check("coins spawn away from runners and other coins", average(spread) > average(plain) * 1.3, `mean ${average(spread).toFixed(0)} px against ${average(plain).toFixed(0)} px at random`);
};

const shoveChecks = (check: Check) => {
    const shove = (held: number) => {
        const game = quietGame(2);
        game.held[1] = held;
        const effects = simulate(game, 5000, 5000 + frame, () => ({ 0: { x: 940, y: 540, dashing: true }, 1: { x: 960, y: 540 } }));
        const pushed = effects.some((effect) => effect.kind === "push" && effect.slot === 1 && effect.x === shoveSpeed) && effects.some((effect) => effect.kind === "stun" && effect.slot === 1 && effect.until === 5000 + shoveStun);
        return { lost: held - game.held[1], loosened: game.loosened[0], dropped: game.coins.length, sounds: sounds(effects), pushed, knocked: CoinRush.marks(game, 5100)[1]?.knocked === true && CoinRush.marks(game, 5000 + shoveStun)[1] === undefined };
    };
    const shoves = [12, 3, 1, 40, 0].map(shove);
    const fair = shoves.map((result) => result.lost).join() === "2,1,1,5,0" && shoves.every((result) => result.loosened === result.lost && result.dropped === result.lost && result.pushed && result.knocked);
    const heard = shoves.every((result) => result.sounds === (result.lost ? "hit 0,bump 1,drop 1" : "hit 0,bump 1"));
    check("a dash shoves and stuns, knocking a fifth of the victim's coins loose, 1 to 5", fair && heard && dropMost === 5, JSON.stringify(shoves));

    const scattered = quietGame(2);
    scattered.held[1] = 40;
    simulate(scattered, 5000, 5000 + frame, () => ({ 0: { x: 940, y: 540, dashing: true }, 1: { x: 960, y: 540 } }));
    const loose = [...scattered.coins];
    const spread = loose.map((coin) => Math.hypot(coin.x - 960, coin.y - 540));
    const flying = loose.every((coin) => coin.from?.x === 960 && coin.from.y === 540 && coin.born === 5000 + lead && isDeepStrictEqual(coinAt(coin, coin.born), { kind: "silver", x: 960, y: 540, radius: kinds.silver.radius, alpha: 1 }));
    const [first] = loose;
    simulate(scattered, 5100, first.born + flyFor - 5, () => ({ 1: { x: first.x, y: first.y } }));
    const early = first.takenAt === undefined;
    simulate(scattered, first.born + flyFor, first.born + flyFor + frame, () => ({ 1: { x: first.x, y: first.y } }));
    check("loose coins scatter 80 to 140 px, fly out for 0.4 s, then anyone takes them, the victim too", spread.every((distance) => distance >= scatter[0] - 1 && distance <= scatter[1] + 1) && flying && early && first.takenBy === 1 && scattered.held[1] === 36, spread.map((distance) => distance.toFixed(0)).join(", "));

    const bumped = quietGame(2);
    bumped.held[1] = 10;
    const effects = simulate(bumped, 5000, 5000 + frame, () => ({ 0: { x: 940, y: 540 }, 1: { x: 960, y: 540 } }));
    check("a plain bump pushes runners apart and knocks nothing loose", bumped.held[1] === 10 && !bumped.coins.length && effects.filter((effect) => effect.kind === "push" && Math.abs(effect.x) === bumpSpeed).length === 2 && !effects.some((effect) => effect.kind === "stun" || effect.kind === "sound"));
};

const roundChecks = (check: Check) => {
    const ranked = gameOf(4, 5);
    Object.assign(ranked.held, { 0: 12, 1: 30, 2: 12, 3: 0 });
    Object.assign(ranked.loosened, { 0: 5, 1: 1, 2: 0, 3: 0 });
    const award = CoinRush.award(ranked);
    const view = CoinRush.view(ranked);
    check("ranked by coins, Pickpocket to the most coins knocked loose", CoinRush.standings(ranked).map((standing) => standing.score).join() === "12,30,12,0" && award.title === "Pickpocket" && !award.lowest && award.entries.map((entry) => `${entry.slot} ${entry.value} ${entry.text}`).join() === "0 5 5 Coins,1 1 1 Coin" && CoinRush.scoreOf(view, 1) === "30");

    const timed = gameOf(2, 6);
    let first = Infinity;
    let last = -Infinity;
    simulate(timed, goAt - 500, timed.endsAt + 1000, () => {
        for (const coin of timed.coins) {
            first = Math.min(first, coin.born);
            last = Math.max(last, coin.born);
        }
        return {};
    });
    check("nothing shows before go or after the end, done at 45 s", first >= goAt + lead && last < timed.endsAt && !CoinRush.done(timed, timed.endsAt - 1) && CoinRush.done(timed, timed.endsAt), `first at ${first}, last at ${last}, ends ${timed.endsAt}`);
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    const game = gameOf(8, 12);
    const positionsAt = greedy(game, 13);
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    const drawAt = (now: number, positions: Positions) => {
        const view = CoinRush.view(game);
        const marks = CoinRush.marks(game, now);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(marks)) faults.push(`view at ${now.toFixed(0)}`);
        if (!game.coins.every(inBand)) faults.push(`a coin off the band at ${now.toFixed(0)}`);
        for (const you of [0, 3, 7]) {
            const context = fakeContext();
            CoinRush.draw(context, view, { now, positions, you });
            calls += context.calls.count;
            if (CoinRush.control(view, you).mode !== "run" || CoinRush.scoreOf(view, you) !== String(game.held[you])) faults.push(`control or score at ${now.toFixed(0)}`);
        }
    };
    try {
        drawAt(goAt - 2000, {});
        let index = 0;
        let effects: Effect[] = [];
        for (let now = goAt; now < game.endsAt; now += frame, index++) {
            const positions = positionsAt(now, effects);
            effects = [];
            CoinRush.tick(game, now, positions, {}, effects);
            if (index % 20 === 0) drawAt(now, positions);
        }
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    const knocked = game.slots.reduce((sum, slot) => sum + game.loosened[slot], 0);
    check("coin rush views survive JSON and stay small, and every phase draws", !faults.length && largest < 6000 && calls > 0 && knocked > 0, faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, ${knocked} coins knocked loose, held ${game.slots.map((slot) => game.held[slot]).join(" ")}`);
};

export async function run({ check, fakeContext }: Harness) {
    takeChecks(check);
    magnetChecks(check);
    spawnChecks(check);
    shoveChecks(check);
    roundChecks(check);
    drawChecks(check, fakeContext);
}

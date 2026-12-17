import { isDeepStrictEqual } from "node:util";
import type { Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import BigFish, { type BigFishGame, type Happening, type Shoal, biteFrom, biteShare, bites, bodyOf, bream, breamAt, chewFor, eats, feast, flakeAt, fry, fryAt, fullAt, happenings, happensFrom, jelly, jellyAt, length, passage, puffer, safeWith, shark, sharkTouches, shoalsMost, slim, slowest, solidsFor, speedOf, startWeight, stunFor, whale } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/BigFish.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { runnerRadius, runnerSpeed, touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardWidth } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { average, frame, goAt, numbersIn, runBots, slotsOf, sounds, spotsOf, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed = 1): BigFishGame => BigFish.start(slotsOf(count), seeded(seed), goAt);

const quiet = (count: number, weights: number[] = []) => {
    const game = Object.assign(gameOf(count), { nextId: 1, solids: [], den: { x: -900, y: -900, width: 10, height: 10 }, safeFor: 3000, shoalAt: Infinity, breamAt: Infinity, sharkAt: Infinity, happensAt: Infinity });
    for (const [slot, weight] of weights.entries()) game.weights[slot] = weight;
    return game;
};

const tickAt = (game: BigFishGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    BigFish.tick(game, now, positions, lags, effects);
    return effects;
};

const far = (slot: number): Point => ({ x: 200 + slot * 180, y: 900 });

const play = (count: number, seed: number, lasts = length, watch?: (game: BigFishGame, now: number, positions: Positions) => void) => {
    const game = Object.assign(gameOf(count, seed), { endsAt: goAt + lasts });
    runBots(BigFish, game, seed, (now, positions) => watch?.(game, now, positions));
    return game;
};

const starting = (kind: Happening, weights: number[], positions: Positions) => {
    const game = Object.assign(quiet(weights.length, weights), { deck: [kind], happensAt: 8000 });
    return { game, told: tickAt(game, 8000, positions) };
};

const waterChecks = (check: Check) => {
    const games = Array.from({ length: 210 }, (_, seed) => gameOf([2, 6, 10][seed % 3], seed + 1));
    const layouts = new Set(games.map((game) => JSON.stringify([game.water, game.solids])));
    check("7 waters, each mirrored or not, with rocks that lie fresh from the seed", new Set(games.map((game) => `${game.water} ${game.mirrored}`)).size === 14 && layouts.size === games.length, `${layouts.size} layouts`);
    const tight = games.filter(({ solids, den, starts }) => {
        const rocks = solids.filter((_, index) => index !== 1);
        const gapOf = (one: (typeof rocks)[number], other: (typeof rocks)[number]) => Math.hypot(Math.max(one.x - other.x - other.width, other.x - one.x - one.width, 0), Math.max(one.y - other.y - other.height, other.y - one.y - one.height, 0));
        return rocks.some((one, index) => rocks.slice(index + 1).some((other) => gapOf(one, other) < passage)) || Object.values(starts).some((start) => touchesAny(start, 50, [...solids, den]));
    });
    check("the heaviest fish fits between the rocks, and all fish start in open water", !tight.length && passage > (bodyOf(120) * 0.72 - runnerRadius) * 2 + runnerRadius * 2, `${tight.length} of ${games.length} too tight`);
    const reaches = (game: BigFishGame, weight: number) => {
        const view = { ...BigFish.view(game), weights: { 0: weight } };
        const solids = solidsFor(view, 0);
        const spots = [];
        for (let x = 60; x < boardWidth; x += 40) for (let y = 100; y < 1040; y += 23) if (!touchesAny({ x, y }, runnerRadius, solids)) spots.push({ x, y });
        const open = new Map(spots.map((spot) => [`${spot.x} ${spot.y}`, spot]));
        const first = open.get("60 284") ?? spots[0];
        const seen = new Set([first]);
        for (const { x, y } of seen) for (const key of [`${x - 40} ${y}`, `${x + 40} ${y}`, `${x} ${y - 23}`, `${x} ${y + 23}`]) if (open.has(key)) seen.add(open.get(key)!);
        const { den } = game;
        return { all: seen.size === spots.length, hidden: [...seen].some((spot) => spot.x > den.x + 60 && spot.x < den.x + den.width - 60 && spot.y > den.y && spot.y < den.y + den.height) };
    };
    const ways = games.slice(0, 42).map((game) => [reaches(game, startWeight), reaches(game, 110)]);
    check("every fish can swim to all open water, and only fish up to 20 kg into the hiding place", slim === 20 && ways.every(([small, big]) => small.all && small.hidden && big.all && !big.hidden), `${ways.filter(([small, big]) => !small.all || !big.all).length} shut, ${ways.filter(([small]) => !small.hidden).length} without a way in`);
    const stray = games.slice(0, 60).flatMap((game) => {
        tickAt(game, goAt, spotsOf(game.slots));
        return Object.values(game.shoals).filter((shoal) => [0, 0.25, 0.5, 0.75, 1].some((share) => touchesAny({ x: shoal.x + (shoal.toX - shoal.x) * share, y: shoal.y + (shoal.toY - shoal.y) * share }, 40, game.solids)));
    });
    check("fry swim round the rocks, and lucky stars land in open water", !stray.length && games.every((game) => BigFish.luckySpots(game).length > 40 && BigFish.luckySpots(game).every((spot) => !touchesAny(spot, 79, [...game.solids, game.den]))), `${stray.length} shoals through rock`);

    const game = Object.assign(quiet(3, [60, 18, 40]), { den: { x: 900, y: 800, width: 340, height: 92 } });
    const inside = { 0: { x: 1000, y: 846 }, 1: { x: 1010, y: 846 }, 2: far(2) };
    tickAt(game, 6000, { 0: { x: 1000, y: 740 }, 1: inside[1], 2: far(2) });
    const doors = [0, 1].map((slot) => solidsFor(BigFish.view(game), slot).some((wall) => touchesAny({ x: 1070, y: 846 }, 1, [wall])));
    game.sharks = { 8: { x: 400, y: 846, toX: 1600, toY: 846, at: 6000, until: 7600 } };
    for (let now = 6100; now < 7500; now += frame) tickAt(game, now, { 0: { x: 1000, y: 740 }, 1: inside[1], 2: far(2) });
    const sheltered = game.weights[1] === 18;
    game.weights[1] = 24;
    tickAt(game, 7520, { 0: far(0), 1: inside[1], 2: far(2) });
    const stays = game.denned.join() === "1";
    tickAt(game, 7540, { 0: far(0), 1: { x: 600, y: 500 }, 2: far(2) });
    tickAt(game, 7560, { 0: far(0), 1: inside[1], 2: far(2) });
    check("whoever hides is safe from bigger fish and the shark, and may grow in there without getting stuck", doors.join() === "true,false" && sheltered && stays && !game.denned.length, doors.join());
};

const happeningChecks = (check: Check) => {
    const games = Array.from({ length: 120 }, (_, seed) => gameOf(6, seed + 1));
    check("each game has 3 of 6 happenings, at 11, 30 and 49 s, none twice", Object.keys(happenings).length === 6 && games.every(({ deck }) => deck.length === 3 && new Set(deck).size === 3) && new Set(games.map(({ deck }) => [...deck].sort().join())).size === 20 && happensFrom.join() === "11000,30000,49000");

    const spots = { 0: { x: 500, y: 300 }, 1: { x: 1300, y: 420 }, 2: { x: 900, y: 800 } };
    const { game: hunted } = starting("pack", [20, 50, 30], spots);
    check("a pack sends three sharks one after the other, at the three heaviest", Object.values(hunted.sharks).length === 3 && new Set(Object.values(hunted.sharks).map(({ at }) => at)).size === 3 && hunted.happening?.at === 8000 + lead);

    const { game: calm } = starting("whale", [20, 20], { 0: far(0), 1: far(1) });
    const { x, y, toX, toY, at, until } = calm.whale!;
    const middle = { x: (x + toX) / 2, y: (y + toY) / 2 };
    const dragged: Effect[] = [];
    for (let now = (at + until) / 2 - 500; now < (at + until) / 2 + 500; now += frame) dragged.push(...tickAt(calm, now, { 0: middle, 1: { x: middle.x, y: middle.y + whale.half + 90 } }));
    const pulls = dragged.flatMap((effect) => (effect.kind === "push" ? [effect] : []));
    check("the whale drags along whoever swims beside it, and nobody else", pulls.length >= 9 && pulls.every((pull) => pull.slot === 0 && Math.sign(pull.x) === Math.sign(toX - x) && Math.abs(pull.x) > 500) && calm.weights[0] === 20, `${pulls.length} pulls in a second`);

    const { game: stung } = starting("jellies", [40, startWeight], { 0: far(0), 1: far(1) });
    const [each] = stung.jellies;
    const now = each.at + 3000;
    const effects = tickAt(stung, now, { 0: jellyAt(each, now), 1: jellyAt(stung.jellies[1], now) });
    check("a jellyfish stings a tenth off and stuns, a fish of 10 kg has nothing to lose", stung.jellies.length === jelly.count && stung.weights[0] === 36 && stung.weights[1] === startWeight && sounds(effects) === "crash 0", `${stung.weights[0]} kg`);

    const { game: rich } = starting("gold", [startWeight, startWeight], { 0: far(0), 1: far(1) });
    const [id, gold] = Object.entries(rich.shoals)[0];
    rich.shoals = { [id]: { ...gold, left: 1 } };
    const paid = tickAt(rich, gold.at + 900, { 0: fryAt(gold, 0, gold.at + 900), 1: far(1) });
    check("a golden fry is worth 3 kg and swims twice as fast", gold.gold === true && rich.weights[0] === startWeight + fry.gold && fry.gold === 3 && fry.goldSpeed === fry.speed * 2 && sounds(paid) === "gem 0");

    const { game: fed } = starting("feast", [startWeight, startWeight], { 0: far(0), 1: far(1) });
    const flake = flakeAt(fed.feast!, 0, 11000);
    tickAt(fed, 11000, { 0: flake, 1: far(1) });
    const eaten = feast.count - [...fed.feast!.left.toString(2)].filter((digit) => digit === "1").length;
    check("30 crumbs sink from above, worth 1 kg each", eaten >= 1 && fed.weights[0] === startWeight + eaten && flakeAt(fed.feast!, 0, 12000).y > flake.y + 90, `${eaten} eaten`);

    const { game: swollen } = starting("puffer", [40, 40], { 0: { x: 960, y: 540 }, 1: { x: 960, y: 540 } });
    const burst = swollen.puffer!;
    for (let time = burst.at - 200; time < burst.at + 300; time += frame) tickAt(swollen, time, { 0: { x: burst.x + puffer.reach - 20, y: burst.y }, 1: { x: burst.x - puffer.reach - 20, y: burst.y } });
    check("the puffer fish bursts 2.6 s after it shows and takes a fifth from who is in its ring", burst.at === 8000 + lead + puffer.swells && swollen.weights[0] === 32 && swollen.weights[1] === 40, `${swollen.weights[0]} and ${swollen.weights[1]} kg`);
};

const foodChecks = (check: Check) => {
    const shoal: Shoal = { x: 600, y: 500, toX: 1200, toY: 500, at: goAt, until: goAt + 5000, left: 255 };
    const eating = quiet(2);
    eating.shoals = { 1: shoal };
    const early = goAt + fry.rise - 20;
    tickAt(eating, early, { 0: fryAt(shoal, 0, early), 1: far(1) });
    const before = eating.weights[0];
    const now = goAt + 1000;
    const effects = tickAt(eating, now, { 0: fryAt(shoal, 0, now), 1: far(1) });
    const gone = [...Array(fry.count).keys()].filter((index) => !((eating.shoals[1].left >> index) & 1));
    const reached = [...Array(fry.count).keys()].filter((index) => Math.hypot(fryAt(shoal, index, now).x - fryAt(shoal, 0, now).x, fryAt(shoal, index, now).y - fryAt(shoal, 0, now).y) < bodyOf(startWeight) + fry.radius);
    check("a fish eats every fry its body touches for 1 kg each, only once the shoal has risen", before === startWeight && gone.join() === reached.join() && eating.weights[0] === startWeight + gone.length && sounds(effects) === gone.map(() => "coin 0").join(), `${gone.length} of ${fry.count} eaten at once, ${eating.weights[0]} kg`);

    const shared = quiet(2);
    shared.shoals = { 1: { ...shoal, left: 1 } };
    const spot = fryAt(shoal, 0, now);
    tickAt(shared, now, { 0: { x: spot.x + 30, y: spot.y }, 1: { x: spot.x - 12, y: spot.y } });
    check("the nearer of two fish gets the fry", shared.weights[0] === startWeight && shared.weights[1] === startWeight + 1 && !shared.shoals[1]);

    const heavy = quiet(1, [fullAt * 3]);
    heavy.shoals = { 1: { ...shoal } };
    let eaten = 0;
    for (let meal = 0; meal < 10; meal++) {
        heavy.shoals = { 1: { ...shoal, left: 1 } };
        tickAt(heavy, now, { 0: spot });
        eaten++;
    }
    check("the heavier a fish the less a fry adds, a fifth of a kilo at three times 15 kg", heavy.weights[0] === fullAt * 3 + 2, `${eaten} fry, ${heavy.weights[0]} kg`);

    const fish = { x: -100, y: 500, toX: 2020, toY: 500, at: goAt, until: goAt + 9636, weight: 20 };
    const small = quiet(2, [20, 21]);
    small.breams = { 5: fish };
    tickAt(small, goAt + 4000, { 0: breamAt(fish, goAt + 4000), 1: far(1) });
    const refused = small.weights[0] === 20 && Boolean(small.breams[5]);
    tickAt(small, goAt + 4100, { 0: far(0), 1: breamAt(fish, goAt + 4100) });
    check("a bream is eaten only by a fish heavier than it, for up to 3 kg", refused && !small.breams[5] && small.weights[1] === 21 + Math.floor(bream.worth * (fullAt / 21) ** 1.4) && small.bites[0].by === 1 && small.bites[0].victim === null, `${small.weights[1]} kg`);
};

const biteChecks = (check: Check) => {
    const touching = { 0: { x: 900, y: 500 }, 1: { x: 940, y: 500 } };
    const outcomes = [[26, 20], [25, 20], [40, startWeight], [60, 40]].map(([one, other]) => {
        const game = quiet(2, [one, other]);
        const effects = tickAt(game, 6000, touching);
        return { weights: [game.weights[0], game.weights[1]].join(), bitten: game.bitten[0], sounds: sounds(effects), effects };
    });
    check("a fish 1.3 times as heavy bites a fifth off a rival it touches, one at 10 kg is too small to bite", biteFrom === 1.3 && biteShare === 0.2 && outcomes.map((outcome) => outcome.bitten).join() === "1,0,0,1" && outcomes[0].weights === "27,16" && outcomes[3].weights === "61,32" && outcomes[1].weights === "25,20", outcomes.map((outcome) => outcome.weights).join(" | "));
    const push = outcomes[0].effects.find((effect) => effect.kind === "push");
    const stun = outcomes[0].effects.find((effect) => effect.kind === "stun");
    check("the bitten fish is thrown off, stunned 0.6 s, and heard by both", push?.kind === "push" && push.slot === 1 && push.x > 1000 && stun?.kind === "stun" && stun.slot === 1 && stun.until === 6000 + stunFor && outcomes[0].sounds === "bump 1,hit 0", outcomes[0].sounds);

    const twice = quiet(3, [90, 40, 40]);
    tickAt(twice, 6000, { ...touching, 2: far(2) });
    const [safe, chewing] = [!bites(twice, 0, 1, 6000 + twice.safeFor - 1), !bites(twice, 0, 2, 6000 + chewFor - 1)];
    tickAt(twice, 6100, { 0: touching[0], 1: far(1), 2: touching[1] });
    const held = twice.weights[2] === 40;
    tickAt(twice, 6000 + chewFor, { 0: touching[0], 1: far(1), 2: touching[1] });
    check("a bitten fish is safe 3 s, 4 with 4 players and 6 with 2, and whoever bit chews 2.5 s before it bites anyone again", safe && chewing && held && twice.bitten[0] === 2 && bites(twice, 0, 1, 6000 + twice.safeFor + chewFor) && [2, 3, 4, 5, 10].map(safeWith).join() === "6000,4000,4000,3000,3000", `${twice.bitten[0]} bites`);

    const least = quiet(2, [30, 11]);
    tickAt(least, 6000, touching);
    check("no fish falls below 10 kg", least.weights[1] === startWeight && !eats(30, startWeight) && eats(30, 11));
    check("the heavier the slower, 900 px/s at 10 kg down to 500 from 70 kg, so small fish get away", speedOf(startWeight) === runnerSpeed && speedOf(slowest.weight) === slowest.speed && speedOf(200) === slowest.speed && speedOf(40) === 700 && slowest.speed === 500 && BigFish.control(BigFish.view(least), 0).speed === speedOf(least.weights[0]));
};

const sharkChecks = (check: Check) => {
    const game = quiet(3, [12, 50, 30]);
    game.sharkAt = 8000;
    const spots = { 0: { x: 400, y: 300 }, 1: { x: 700, y: 620 }, 2: { x: 1500, y: 800 } };
    const told = tickAt(game, 8000, spots);
    const [hunter] = Object.values(game.sharks);
    const share = (700 - hunter.x) / (hunter.toX - hunter.x);
    const aimed = Math.abs(hunter.y + (hunter.toY - hunter.y) * share - 620) < 3;
    const warned = told.some((effect) => effect.kind === "sound" && effect.name === "signal" && effect.at === 8000 + lead);
    check("the shark shows its shadow 1.2 s ahead and swims straight for where the heaviest fish was", hunter.at === 8000 + lead + shark.warn && hunter.x > boardWidth && aimed && warned, `from ${hunter.x}, ${hunter.y}`);
    let hit = 0;
    const effects: Effect[] = [];
    for (let now = 8017; now < hunter.until + 200; now += frame) {
        const before = game.weights[1];
        effects.push(...tickAt(game, now, spots));
        if (game.weights[1] < before) hit = now;
    }
    const reach = hunter.at + ((Math.hypot(hunter.x - 700, hunter.y - 620) - shark.reach - shark.half - bodyOf(50) * 0.8) / shark.speed) * 1000;
    check("the shark takes a third once and throws the fish off its way, and then leaves", game.weights[1] === 34 && game.weights[0] === 12 && !Object.keys(game.sharks).length && Math.abs(hit - reach) < 120 && sounds(effects) === "crash 1" && effects.filter((effect) => effect.kind === "push").length === 1, `hit at ${hit.toFixed(0)}, expected about ${reach.toFixed(0)}`);

    const lane = { x: -260, y: 500, toX: 2180, toY: 500, at: goAt, until: goAt + 3210 };
    const spotAt = (now: number) => ({ x: -260 + ((now - goAt) / 1000) * 760, y: 500 });
    const [seen, host] = [spotAt(goAt + 1400), spotAt(goAt + 1500)];
    const judged = (x: number, late: number) => {
        const lagged = quiet(2, [40, 10]);
        lagged.sharks = { 1: { ...lane } };
        tickAt(lagged, goAt + 1500, { 0: { x, y: 500 }, 1: far(1) }, { 0: 66, 1: 66 + late });
        return lagged.weights[0] < 40;
    };
    const edge = host.x + shark.reach + shark.half + bodyOf(40) * 0.8 - 20;
    check("shark, bream and fry are judged where the slowest page shows them, 100 ms at most", judged(edge, 0) && !judged(edge, 100) && judged(seen.x - shark.reach, 100) && !judged(seen.x - shark.reach - 120, 300) && sharkTouches(lane, host, 40, goAt + 1500), `${(host.x - seen.x).toFixed(0)} px between the two`);
};

const roundChecks = (check: Check) => {
    const ranked = quiet(3, [31, 64, 12]);
    Object.assign(ranked.bitten, { 0: 4, 1: 1 });
    const award = BigFish.award(ranked);
    const view = BigFish.view(ranked);
    check("70 s, ranked by weight, Food Chain to the most rivals bitten", BigFish.standings(ranked).map((standing) => standing.score).join() === "31,64,12" && BigFish.scoreOf(view, 1) === "64 kg" && BigFish.resultOf(ranked, 2) === "12 kg" && length === 70000 && award.title === "Food Chain" && award.entries.map(({ slot, text }) => `${slot} ${text}`).join() === "0 4 Bites,1 1 Bite" && !BigFish.done(ranked, goAt + length - 1) && BigFish.done(ranked, goAt + length));

    const away = quiet(3, [60, 20, 20]);
    away.away = new Set([1]);
    away.sharkAt = 6000;
    tickAt(away, 6000, { 0: { x: 900, y: 500 } });
    tickAt(away, 6017, { 0: { x: 900, y: 500 }, 1: { x: 910, y: 500 } });
    away.slots = [0, 2];
    tickAt(away, 6034, { 0: { x: 900, y: 500 } });
    const nobody = gameOf(2);
    nobody.away = new Set([0, 1]);
    for (let now = goAt; now < nobody.endsAt; now += frame) tickAt(nobody, now, {});
    check("an away fish is never bitten, a leaver or an empty sea crashes nothing", away.weights[1] === 20 && BigFish.standings(away).length === 2 && nobody.weights[0] === startWeight);

    const [first, second] = [play(2, 9, 9000), play(2, 9, 9000)];
    check("the same seed plays the same game", isDeepStrictEqual(BigFish.view(first), BigFish.view(second)) && !isDeepStrictEqual(BigFish.view(first), BigFish.view(gameOf(2, 10))));
    const games = [2, 6].map((count) => [play(count, 1)]);
    const tops = games.map((each) => average(each.map((game) => Math.max(...Object.values(game.weights)))));
    check("bots grow to between 35 and 110 kg and bite each other", tops.every((top) => top > 35 && top < 110) && games.flat().every((game) => Object.values(game.weights).every(Number.isInteger)) && games[1].every((game) => Object.values(game.bitten).some((count) => count > 0)), tops.map((top) => top.toFixed(0)).join(" and "));
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    const faults: string[] = [];
    const ahead: number[] = [];
    const known = new Set<string>();
    let [largest, calls, index, crowded, least] = [0, 0, 0, 0, Infinity];
    const drawAt = (game: BigFishGame, now: number, positions: Positions) => {
        const view = BigFish.view(game);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(BigFish.marks(game, now)) || !numbersIn(view).every(Number.isInteger)) faults.push(`view at ${now.toFixed(0)}`);
        for (const you of [0, 7, undefined]) {
            const context = fakeContext();
            BigFish.draw(context, JSON.parse(JSON.stringify(view)), { now, positions, you });
            calls += context.calls.count;
        }
    };
    try {
        drawAt(gameOf(10), goAt - 2000, spotsOf(slotsOf(10)));
        const waters = new Map(Array.from({ length: 60 }, (_, seed) => gameOf(3, seed + 1)).map((game) => [game.water, game]));
        for (const [index, game] of [...waters.values()].entries()) {
            const kinds = Object.keys(happenings) as Happening[];
            for (const kind of [kinds[index % kinds.length], kinds[(index + 3) % kinds.length]]) {
                Object.assign(game, { deck: [kind], happensAt: goAt, happening: null });
                for (const now of [0, 300, 1500, 2700, 3000, 5000]) tickAt(game, goAt + now, spotsOf(game.slots)), drawAt(game, goAt + now, spotsOf(game.slots));
            }
        }
        play(10, 12, 24000, (game, now, positions) => {
            for (const [id, { at }] of Object.entries(game.shoals)) if (!known.has(id) && !game.shoals[id].gold) ahead.push((known.add(id), at - now));
            crowded = Math.max(crowded, Object.keys(game.shoals).length);
            least = Math.min(least, ...Object.values(game.weights));
            if (index++ % 20 === 0) drawAt(game, now, positions);
        });
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    check("every shoal is announced 150 ms ahead, at most 9 at a time", Math.min(...ahead) > lead - 1 && Math.max(...ahead) < lead + 1 && crowded <= shoalsMost && least >= startWeight, `${ahead.length} shoals, ${crowded} at once`);
    check("big fish views survive JSON, hold whole numbers and stay small, and every moment draws", !faults.length && largest < 3500 && calls > 0, faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes`);
};

export async function run({ check, fakeContext }: Harness) {
    foodChecks(check);
    biteChecks(check);
    sharkChecks(check);
    waterChecks(check);
    happeningChecks(check);
    roundChecks(check);
    drawChecks(check, fakeContext);
}

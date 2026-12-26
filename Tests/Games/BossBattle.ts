import type { Harness, Check, FakeContext } from "../Shared.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { BotPage, Effect, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import BossBattle, { armsOf, type Attack, bossRadius, type BossBattleGame, catches, crystalAt, crystalRadius, crystalsFor, fallFor, firstAfter, floorOf, gapHalf, gapsOf, healthFor, hopAfter, hunterAt, lastWorth, length, middle, moves, paces, rockRadius, safeFor, slamReach, sliceEvery, slices, smashWorth, stageFor, stages, stormReach, strikeFor, stunFor, waveAt, waveHalf } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/BossBattle.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { runnerRadius, runnerSpeed } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { frame, goAt, slotsOf, survivesJson } from "../Shared.ts";

const corner = { x: 200, y: 900 };
const around = (turn: number, reach: number): Point => ({ x: middle.x + Math.cos(turn) * reach, y: middle.y + Math.sin(turn) * reach });

const gameOf = (count: number, seed = 1, away = new Set<number>()): BossBattleGame => {
    const slots = slotsOf(count);
    const spots = Object.fromEntries(slots.map((slot) => [slot, { x: Math.round(960 + Math.cos((slot * Math.PI * 2) / count) * 760), y: Math.round(576 + Math.sin((slot * Math.PI * 2) / count) * 400) }]));
    return Object.assign(BossBattle.start(slots, seeded(seed), goAt, spots, away), { away });
};

const calmGame = (count: number, seed = 1) => Object.assign(gameOf(count, seed), { nextAt: Infinity });

const simulate = (game: BossBattleGame, from: number, to: number, positionsAt: (now: number) => Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    for (let now = from; now < to; now += frame) BossBattle.tick(game, now, positionsAt(now), lags, effects);
    return effects;
};

const attackOf = (kind: Attack["kind"], strikes: number, turn = 0, power = 1): Attack => {
    const { warning, speed } = moves[kind];
    return { id: 1, kind, from: strikes - warning, strikes, until: strikes + 6000, turn, speed, power };
};

const hitChecks = (check: Check) => {
    const hitOnce = (dashing: boolean, health?: number) => {
        const game = calmGame(2);
        if (health) Object.assign(game, { health, stage: stages - 1 });
        const spot = crystalAt(game.crystals[0], goAt, 5000);
        const effects: Effect[] = [];
        BossBattle.tick(game, 5000, { 0: { ...spot, dashing }, 1: corner }, {}, effects);
        return { game, spot, effects };
    };
    const [touch, smash, last] = [hitOnce(false), hitOnce(true), hitOnce(true, 2)];
    const push = touch.effects.find((effect) => effect.kind === "push");
    const outward = push?.kind === "push" && push.slot === 0 && push.x * (touch.spot.x - middle.x) + push.y * (touch.spot.y - middle.y) > 0;
    check("touching a crystal is 1 hit, a dash into it 3, and throws the runner back", touch.game.points[0] === 1 && touch.game.health === touch.game.most - 1 && smash.game.points[0] === smashWorth && smash.game.health === smash.game.most - smashWorth && outward && touch.game.points[1] === 0);
    check("the last hit pays 3 more, fells the golem and earns everyone the bonus", last.game.points[0] === smashWorth + lastWorth && last.game.health === 0 && last.game.fell?.slot === 0 && BossBattle.bonus(last.game) === 1 && BossBattle.bonus(touch.game) === 0 && last.game.endsAt === 5000 + fallFor && !BossBattle.done(last.game, last.game.endsAt - 1) && BossBattle.done(last.game, last.game.endsAt));

    const hopped = touch.game.crystals.at(-1)!;
    const at = crystalAt(hopped, goAt, hopped.born);
    const early = simulate(touch.game, 5050, hopped.born - frame, (now) => ({ 0: crystalAt(hopped, goAt, now), 1: corner })).length;
    simulate(touch.game, hopped.born + 1, hopped.born + frame, (now) => ({ 0: crystalAt(hopped, goAt, now), 1: corner }));
    check("a hit crystal grows back elsewhere 0.65 s later, and no sooner counts", touch.game.points[0] === 2 && early === 0 && hopped.born === 5000 + hopAfter && Math.hypot(at.x - touch.spot.x, at.y - touch.spot.y) > crystalRadius * 2, `${Math.hypot(at.x - touch.spot.x, at.y - touch.spot.y).toFixed(0)} px on`);

    const camper = calmGame(2, 3);
    const spot = crystalAt(camper.crystals[0], goAt, 5000);
    simulate(camper, 5000, 15000, () => ({ 0: { ...spot } }));
    check("standing still at the golem is worth little", camper.points[0] <= 3, `${camper.points[0]} points in 10 s`);

    const late = calmGame(2, 5);
    const seen = crystalAt(late.crystals[0], goAt, 7900);
    const edge = { x: seen.x + (crystalRadius + runnerRadius - 1) * Math.sign(seen.x - middle.x), y: seen.y };
    BossBattle.tick(late, 8000, { 1: edge }, { 0: 60, 1: 160 }, []);
    check("a crystal is judged where the slowest page saw it", late.points[1] === 1);
};

const attackChecks = (check: Check) => {
    const stomp = attackOf("stomp", 6000, 0.4);
    const lanes = gapsOf(stomp);
    const reach = waveAt(stomp, 6500);
    const between = lanes[0] + Math.PI / 3;
    const off = waveHalf + runnerRadius;
    const caught = catches(stomp, around(between, reach), 6500) && catches(stomp, around(between, reach + off - 1), 6500) && catches(stomp, around(lanes[0] + gapHalf + 0.05, reach), 6500);
    const spared = !catches(stomp, around(between, reach + off + 1), 6500) && !catches(stomp, around(between, reach), 5990) && lanes.every((lane) => !catches(stomp, around(lane, reach), 6500)) && !catches(stomp, around(lanes[0] + gapHalf - 0.1, reach), 6500);
    check("the shockwave catches whoever its ring touches, and nobody in a green lane", caught && spared && lanes.length === 3);

    const beam = attackOf("beam", 6000, 0.4);
    const [arm, other] = armsOf(beam, 7000);
    const swept = catches(beam, around(arm, 600), 7000) && catches(beam, around(other, 300), 7000) && !catches(beam, around(arm + Math.PI / 2, 300), 7000) && !catches(beam, around(arm + 0.2, 400), 7000);
    const fastest = paces.at(-1)!;
    check("the beam only burns once it turns, gains arms with the stages, and a runner keeps ahead of it", swept && !catches(beam, around(armsOf(beam, 5900)[0], 400), 5900) && armsOf({ ...beam, power: 2 }, 7000).length === 3 && moves.beam.speed * fastest.speeds * 400 < runnerSpeed && armsOf(beam, 5900)[0] === armsOf(beam, 6000)[0]);

    const twice = attackOf("stomp", 6000, 0.4, 2);
    const second = waveAt(twice, 7300, 1);
    const ring = gapsOf(twice, 1)[0] + Math.PI / 3;
    check("a later stomp sends a second ring with lanes of its own", catches(twice, around(ring, second), 7300) && !catches(twice, around(gapsOf(twice, 1)[0], second), 7300) && !catches(stomp, around(ring, second), 7300) && gapsOf(twice, 1)[0] !== gapsOf(twice)[0]);

    const cut = attackOf("slices", 6000);
    const [odd, even] = [around(Math.PI / slices, 500), around((Math.PI * 3) / slices, 500)];
    const struck = [6050, 6000 + sliceEvery + 50].map((now) => [catches(cut, odd, now), catches(cut, even, now)].join());
    check("slices strike every other one, then the rest, for a moment only", struck.join("; ") === "true,false; false,true" && !catches(cut, odd, 6000 + strikeFor + 20) && !catches(cut, odd, 5990));

    const slam = attackOf("slam", 6000);
    check("a slam catches everyone near the golem, nobody further out", catches(slam, around(1, slamReach - 10), 6020) && !catches(slam, around(1, slamReach + 10), 6020) && !catches(slam, around(1, 300), 6000 + strikeFor + 20));

    const storm = attackOf("storm", 6000, 0, 3);
    const burnt = [0, 1, 2].map((beat) => [stormReach - 10, stormReach + 10, slamReach - 10, slamReach + 10].map((reach) => Number(catches(storm, around(1, reach), 6020 + beat * sliceEvery))).join(""));
    check("the storm burns everything far from the golem, then near it, then far again, each for a moment", burnt.join() === "0111,1110,0111" && [5990, 6020 + strikeFor, 5990 + sliceEvery].every((now) => !catches(storm, around(1, 800), now) && !catches(storm, around(1, 250), now)), burnt.join());

    const hunted = calmGame(2);
    hunted.hunters = [{ id: 5, until: 12000, legs: [{ x: 500, y: 300, at: 5000, alongX: 0, alongY: 0 }] }];
    const prey = { x: 1300, y: 800 };
    simulate(hunted, 5000, 9000, () => ({ 0: prey, 1: corner }));
    const [hunter] = hunted.hunters;
    const caughtAt = hunted.struck[0] ?? hunted.struck[1];
    check("a boulder rolls after the nearest runner, slower than one runs, and is gone after a while", caughtAt !== undefined && moves.hunter.speed * fastest.speeds < runnerSpeed * 0.8 && hunter.legs.length === 2 && Math.hypot(hunterAt(hunter, 9000).x - hunterAt(hunter, 9016).x, hunterAt(hunter, 9000).y - hunterAt(hunter, 9016).y) < 12 && (simulate(hunted, 9000, 12100, () => ({ 0: prey, 1: corner })), !hunted.hunters.length));

    const out = (degrees: number, reach: number) => (degrees * reach) / runnerSpeed;
    const reachable = paces.every(({ warns, falls }) => out(Math.PI / 3 - gapHalf, 400) * 1000 < moves.stomp.warning * warns && out(Math.PI / slices, 600) * 1000 < Math.min(moves.slices.warning * warns, sliceEvery) && ((slamReach - bossRadius) / runnerSpeed) * 1000 < moves.slam.warning * warns && ((Math.hypot(middle.x, middle.y) - stormReach) / runnerSpeed) * 1000 < moves.storm.warning * warns * 0.7 && ((rockRadius + runnerRadius) / runnerSpeed) * 1000 < falls);
    check("every attack leaves time to get clear, the last stage too", reachable);

    const rock = calmGame(2);
    rock.rocks.push({ id: 99, x: 500, y: 500, shows: 5000, lands: 5900 });
    const effects = simulate(rock, 5800, 5800 + stunFor + safeFor, () => ({ 0: { x: 500, y: 500 + rockRadius }, 1: { x: 500, y: 500 + rockRadius + runnerRadius + 2 } }));
    const stun = effects.find((effect) => effect.kind === "stun");
    check("a rock stuns 0.8 s whoever its shadow covers, once", stun?.kind === "stun" && stun.slot === 0 && stun.until - rock.struck[0]! === stunFor && rock.struck[1] === undefined && effects.filter((effect) => effect.kind === "stun").length === 1 && BossBattle.marks(rock, rock.struck[0]! + 100)[0]?.stunned === true);

    const hurt = calmGame(1);
    hurt.points[0] = 1;
    const marks: number[] = [];
    for (const lands of [5000, 5000 + stunFor + safeFor - 100, 5000 + stunFor + safeFor + 100]) hurt.rocks.push({ id: lands, x: 500, y: 500, shows: lands - 900, lands });
    simulate(hurt, 4900, 8000, () => {
        if (hurt.struck[0] && marks.at(-1) !== hurt.struck[0]) marks.push(hurt.struck[0]);
        return { 0: { x: 500, y: 500 } };
    });
    check("a hit costs 1 point, never below 0, and shields for 1.5 s after the stun", marks.length === 2 && hurt.points[0] === 0 && marks[1] - marks[0] >= stunFor + safeFor, marks.map((at) => at.toFixed(0)).join(", "));
};

const scheduleChecks = (check: Check) => {
    const attacksIn = (stage: number) => {
        const game = gameOf(4, 8);
        Object.assign(game, { stage, health: floorOf({ ...game, stage }) + 5 });
        const seen = new Map<number, Attack>();
        let [leastAhead, most] = [Infinity, 0];
        for (let now = goAt; now < game.endsAt; now += frame) {
            BossBattle.tick(game, now, { 0: corner }, {}, []);
            most = Math.max(most, game.attacks.length);
            for (const attack of game.attacks) {
                if (!seen.has(attack.id)) leastAhead = Math.min(leastAhead, attack.from - now);
                seen.set(attack.id, attack);
            }
            const broad = game.attacks.filter((attack) => attack.kind !== "rocks" && attack.kind !== "hunter");
            if (broad.length > 1) most = Infinity;
        }
        return { attacks: [...seen.values()], leastAhead, most };
    };
    const staged = [0, 1, 2, 3, 4].map((stage) => attacksIn(stage));
    const kinds = staged.map(({ attacks }) => new Set(attacks.map((attack) => attack.kind)).size);
    check("each stage adds an attack and comes quicker, every one announced", kinds.join() === "2,3,4,5,6" && staged.every(({ leastAhead, attacks }) => leastAhead > 130 && attacks[0].from >= goAt + firstAfter) && staged[4].attacks.length > staged[0].attacks.length * 1.4, `${kinds.join()}, ${staged.map(({ attacks }) => attacks.length).join()}`);
    check("one attack at a time, from stage 3 rocks along with it, then a boulder too, never two over the whole arena", staged.map(({ most }) => most).join() === "1,1,2,3,3", staged.map(({ most }) => most).join());
    const fights = [...Array(60).keys()].map((seed) => gameOf(4, seed)).map(({ golem, kinds: order }) => `${golem} ${order.join()}`);
    check("hardly two fights alike", new Set(fights).size > 45 && new Set(fights.map((fight) => fight[0])).size === 4, `${new Set(fights).size} of 60`);

    const angered = calmGame(3);
    const floor = floorOf(angered);
    Object.assign(angered, { health: floor + 1, attacks: [attackOf("beam", 6000)], rocks: [{ id: 90, x: 1, y: 1, shows: 1, lands: 9000 }] });
    const lit = angered.crystals.length;
    const spot = crystalAt(angered.crystals[0], goAt, 5000);
    const effects: Effect[] = [];
    BossBattle.tick(angered, 5000, { 0: { ...spot, dashing: true }, 1: around(2, 400) }, {}, effects);
    check("a fifth of its health gone it roars: attacks stop, everyone is pushed back, the crystals grow anew", angered.stage === 1 && angered.health === floor && !angered.attacks.length && !angered.rocks.length && angered.crystals.length === lit && angered.crystals.every((crystal) => crystal.born === 5000 + stageFor) && angered.nextAt === 5000 + stageFor && effects.filter((effect) => effect.kind === "push").length === 2 && angered.points[0] === smashWorth, JSON.stringify([angered.stage, angered.health, floor]));

    const cornered = calmGame(3);
    Object.assign(cornered, { stage: stages - 2, health: 1 + floorOf({ ...cornered, stage: stages - 2 }) });
    BossBattle.tick(cornered, 5000, { 0: { ...crystalAt(cornered.crystals[0], goAt, 5000), dashing: true }, 1: corner }, {}, []);
    simulate(cornered, 5020, 5040 + stageFor, () => ({ 0: corner, 1: corner }));
    check("the last stage opens with the storm, which no other stage knows", cornered.stage === stages - 1 && cornered.attacks[0]?.kind === "storm" && staged.slice(0, -1).every(({ attacks }) => attacks.every(({ kind }) => kind !== "storm")) && staged[4].attacks.some(({ kind }) => kind === "storm"));

    const away = gameOf(6, 4, new Set([2, 3, 4, 5]));
    simulate(away, goAt, goAt + length, () => ({ 0: corner, 1: { x: 1700, y: 300 }, 2: { x: 500, y: 500 }, 3: around(0, bossRadius + 20), 4: around(2, 400), 5: around(4, 300) }));
    check("away players count for no health or crystals, hit nothing and are never hit", away.most === healthFor(2) && away.crystals.length === crystalsFor(2) && [2, 3, 4, 5].every((slot) => !away.points[slot] && away.struck[slot] === undefined));

    const ranked = gameOf(4, 5);
    Object.assign(ranked.points, { 0: 9, 1: 14, 2: 9, 3: 1 });
    Object.assign(ranked.smashes, { 0: 2, 1: 4, 2: 1, 3: 0 });
    const award = BossBattle.award(ranked);
    check("ranked by hits, Giant Slayer to the most smashes, 2 at least", BossBattle.standings(ranked).map((standing) => standing.score).join() === "9,14,9,1" && BossBattle.resultOf(ranked, 3) === "1 Point" && award.entries.map((entry) => `${entry.slot} ${entry.text}`).join() === "0 2 Smashes,1 4 Smashes" && BossBattle.scoreOf(BossBattle.view(ranked), 1) === "14");
    check("a golem nobody beat goes home after 2 minutes", !BossBattle.done(ranked, goAt + length - 1) && BossBattle.done(ranked, goAt + length) && BossBattle.bonus(ranked) === 0);
};

const playWithBots = (count: number, seed: number, seen?: (game: BossBattleGame, now: number, positions: Positions) => void) => {
    const game = gameOf(count, seed);
    const positions: { [slot: number]: Point & { dashing?: boolean } } = {};
    const dashes: { [slot: number]: number } = {};
    let now = goAt;
    const bots = game.slots.map((slot) =>
        botOf(slot, seed, (message) => {
            if (message.kind !== "run") return;
            if (message.dash) dashes[slot] = now;
            positions[slot] = { x: Number(message.x), y: Number(message.y), dashing: now < (dashes[slot] ?? -Infinity) + 300 };
        }),
    );
    for (; !BossBattle.done(game, now); now += frame) {
        const view = BossBattle.view(game);
        bots.forEach((bot, slot) => bot.step((page: BotPage) => BossBattle.bot(view, page), BossBattle.control(view, slot), positions, now));
        const effects: Effect[] = [];
        BossBattle.tick(game, now, positions, {}, effects);
        for (const effect of effects) if (effect.slot !== undefined) bots[effect.slot].effect(effect, now);
        seen?.(game, now, positions);
    }
    return game;
};

const botChecks = (check: Check) => {
    for (const count of [2, 6, 10]) {
        const games = [1, 2, 3].map((seed) => playWithBots(count, seed));
        const seconds = games.map((game) => ((game.fell?.at ?? Infinity) - goAt) / 1000);
        const average = seconds.reduce((sum, value) => sum + value, 0) / seconds.length;
        const hits = games.flatMap((game) => Object.values(game.points));
        check(`${count} bots beat the golem, in 50 to 95 s on average`, seconds.every((value) => value < length / 1000) && average > 50 && average < 95 && hits.filter((points) => points > 0).length > hits.length * 0.9, `${seconds.map((value) => value.toFixed(0)).join(", ")} s`);
    }
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    const faults: string[] = [];
    const kinds = new Set<string>();
    let largest = 0;
    let inside = 0;
    let index = 0;
    const drawAt = (game: BossBattleGame, now: number, positions: Positions) => {
        const view = BossBattle.view(game);
        const marks = BossBattle.marks(game, now);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(marks)) faults.push(`view at ${now.toFixed(0)}`);
        for (const you of [0, 9]) BossBattle.draw(fakeContext(), view, { now, positions, you });
        kinds.add(game.fell ? "fell" : `stage ${game.stage}`);
        for (const { kind } of game.attacks) kinds.add(kind);
    };
    try {
        drawAt(gameOf(10), goAt - 2000, {});
        for (const seed of [1, 2, 3, 4]) {
            playWithBots(10, seed, (game, now, positions) => {
                inside += Object.values(positions).filter((spot) => spot && Math.hypot(spot.x - middle.x, spot.y - middle.y) < bossRadius + runnerRadius - 1).length;
                if (index++ % 10 === 0) drawAt(game, now, positions);
            });
        }
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    check("boss battle views survive JSON and stay small, every phase draws and nobody runs through the golem", !faults.length && largest < 9000 && inside === 0 && ["stage 0", "stage 4", "fell", "stomp", "beam", "slices", "slam", "storm", "rocks", "hunter"].every((kind) => kinds.has(kind)), faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, ${[...kinds].join(", ")}`);
};

export async function run({ check, fakeContext }: Harness) {
    hitChecks(check);
    attackChecks(check);
    scheduleChecks(check);
    botChecks(check);
    drawChecks(check, fakeContext);
}

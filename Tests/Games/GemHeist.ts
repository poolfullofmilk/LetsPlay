// Gem Heist, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Harness, Check, FakeContext } from "../games.ts";
import type { Effect, Point, Position, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import GemHeist, { type GemHeistGame, carrySpeed, inMiddle, length, middle, padRadius, protectFor, respawnAfter, spawnLead } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/GemHeist.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { newRunner, shove, shoveSpeed, shoveStun, startDash, step } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";

const frame = 1000 / 60;
const goAt = 4000;
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

// Start Spots On A Ring, As Cursor Party Gives Them
const spotsOf = (slots: number[]) =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(960 + Math.cos(angle) * 760), y: Math.round(576 + Math.sin(angle) * 400) }];
        }),
    );

const gameOf = (count: number, seed = 1): GemHeistGame => {
    const slots = [...Array(count).keys()];
    return GemHeist.start(slots, seeded(seed), goAt, spotsOf(slots));
};

// A Game Where carrier Holds The Gem Since since
const holding = (count: number, carrier: number, since: number) => {
    const game = gameOf(count);
    game.gem = { x: 960, y: 540, born: goAt, carrier, since };
    return game;
};

const tickAt = (game: GemHeistGame, now: number, positions: Positions) => {
    const effects: Effect[] = [];
    GemHeist.tick(game, now, positions, {}, effects);
    return effects;
};

const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [effect.slot === undefined ? effect.name : `${effect.name} ${effect.slot}`] : [])).join();

// Runners Chase The Gem Or Its Carrier, Dash Near It Once Its Shield Is Gone, Carry It Home
const bots = (game: GemHeistGame, seed: number) => {
    const random = seeded(seed);
    const runners = game.slots.map((slot) => newRunner(game.starts[slot]));
    return (now: number, effects: Effect[]): Positions => {
        // Last Tick's Shoves And Stuns, As The Board Applies Them
        for (const effect of effects) {
            if (effect.kind === "push") shove(runners[effect.slot], effect.x, effect.y, now);
            if (effect.kind === "stun") runners[effect.slot].stunUntil = effect.until;
        }
        const view = GemHeist.view(game);
        const gem = view.gem;
        for (const [slot, runner] of runners.entries()) {
            let goal: Point = runner;
            if (gem?.carrier === slot) goal = game.starts[slot];
            else if (gem && gem.carrier !== null) {
                goal = runners[gem.carrier];
                if (now >= gem.since + protectFor && Math.hypot(goal.x - runner.x, goal.y - runner.y) < 140 && random() < 0.2) startDash(runner, now);
            } else if (gem) goal = gem;
            step(runner, goal, frame, now, { speed: GemHeist.control(view, slot).speed });
        }
        return Object.fromEntries(runners.map((runner, slot): [number, Position] => [slot, { x: runner.x, y: runner.y, dashing: now < runner.dashUntil }]));
    };
};

// A Whole Game Of Bots, Watched Each Tick
const play = (count: number, seed: number, watch?: (game: GemHeistGame, now: number, positions: Positions) => void) => {
    const game = gameOf(count, seed);
    const positionsAt = bots(game, seed + 100);
    let effects: Effect[] = [];
    for (let now = goAt; now < game.endsAt; now += frame) {
        const positions = positionsAt(now, effects);
        effects = [];
        GemHeist.tick(game, now, positions, {}, effects);
        watch?.(game, now, positions);
    }
    const total = (bySlot: { [slot: number]: number }) => game.slots.reduce((sum, slot) => sum + bySlot[slot], 0);
    return { game, deliveries: total(game.points), steals: total(game.steals) };
};

const spawnChecks = (check: Check) => {
    // The Same Seed Plays The Same Game
    const first = play(4, 7);
    const again = play(4, 7);
    check("the same seed plays the same game", isDeepStrictEqual(GemHeist.view(first.game), GemHeist.view(again.game)) && isDeepStrictEqual(first.game.steals, again.game.steals) && first.deliveries > 0, `${first.deliveries} deliveries, ${first.steals} steals`);

    // The First Gem Waits In The Middle, Shown From Go
    check("the first gem waits loose in the middle, shown from go", isDeepStrictEqual(GemHeist.view(gameOf(3)).gem, { x: middle.x, y: middle.y, born: goAt, carrier: null, since: goAt }));

    // Every Later Gem Announced 150 Ms Ahead, Inside The Middle
    const leads: number[] = [];
    const spots: Point[] = [];
    for (let seed = 1; seed <= 4; seed++) {
        let shown = goAt;
        play(4, seed, (game, now) => {
            const gem = GemHeist.view(game).gem;
            if (!gem || gem.born === shown) return;
            shown = gem.born;
            leads.push(gem.born - now);
            spots.push(gem);
        });
    }
    check("every new gem reaches the view 150 ms before it shows, inside the middle", leads.length > 10 && leads.every((lead) => lead > spawnLead - frame - 1 && lead < spawnLead + 1) && spots.every(inMiddle), `${leads.length} gems, ${Math.min(...leads).toFixed(0)} to ${Math.max(...leads).toFixed(0)} ms ahead`);

    // The Best Of 6 Spots, Away From The Runners
    const standing = { 0: { x: 860, y: 480 }, 1: { x: 1060, y: 480 }, 2: { x: 860, y: 600 }, 3: { x: 1060, y: 600 } };
    const room = (spot: Point) => Math.min(...Object.values(standing).map((runner) => Math.hypot(runner.x - spot.x, runner.y - spot.y)));
    const random = seeded(99);
    const chosen: number[] = [];
    const plain: number[] = [];
    for (let seed = 1; seed <= 60; seed++) {
        const game = gameOf(4, seed);
        game.gem = null;
        game.respawnAt = 5000;
        tickAt(game, 5000 - spawnLead, standing);
        chosen.push(room(game.gem!));
        const angle = between(random, 0, Math.PI * 2);
        const reach = Math.sqrt(random());
        plain.push(room({ x: middle.x + Math.cos(angle) * reach * middle.width, y: middle.y + Math.sin(angle) * reach * middle.height }));
    }
    check("gems spawn away from the runners", average(chosen) > average(plain) * 1.3, `mean ${average(chosen).toFixed(0)} px against ${average(plain).toFixed(0)} px at random`);
};

const carryChecks = (check: Check) => {
    // Shown From born, The Nearer Of Two Runners Takes It
    const taking = gameOf(3);
    const close = { 0: { x: 960, y: 570 }, 1: { x: 960, y: 515 }, 2: { x: 1500, y: 540 } };
    const early = tickAt(taking, goAt - frame, close);
    const waited = taking.gem?.carrier === null && !early.length;
    const effects = tickAt(taking, goAt, close);
    check("a runner touching the loose gem picks it up, the nearer of two, a coin sound on their page", waited && taking.gem?.carrier === 1 && taking.gem.since === goAt && sounds(effects) === "coin 1", sounds(effects));

    // The Carrier Alone Runs Slower
    const view = GemHeist.view(taking);
    const carrying = GemHeist.control(view, 1);
    const free = GemHeist.control(view, 0);
    check("the carrier runs at 700, the others at the usual speed, all from their pad", carrying.mode === "run" && carrying.speed === carrySpeed && free.mode === "run" && free.speed === undefined && isDeepStrictEqual(free.at, taking.starts[0]) && carrySpeed === 700);

    // A Rival's Pad Scores Nothing, Their Own Pad Scores 1
    const pad = taking.starts[1];
    const rival = taking.starts[0];
    const passing = tickAt(taking, goAt + 300, { 1: rival });
    const passed = taking.gem?.carrier === 1 && taking.points[1] === 0 && !passing.length && taking.gem.x === rival.x;
    const edge = { x: pad.x + padRadius - 1, y: pad.y };
    const delivered = tickAt(taking, goAt + 600, { 1: edge });
    const pops = GemHeist.view(taking).deliveries;
    check("carrying the gem into your own pad scores 1, a bank sound on every page and a +1 there", passed && taking.points[1] === 1 && taking.gem === null && sounds(delivered) === "bank" && isDeepStrictEqual(pops, [{ slot: 1, x: pad.x, y: pad.y, at: goAt + 600 }]) && GemHeist.scoreOf(GemHeist.view(taking), 1) === "1", sounds(delivered));

    // A New Gem 1 S Later, Announced 150 Ms Ahead
    let appeared = -1;
    for (let now = goAt + 600 + frame; now < goAt + 600 + respawnAfter + 200 && appeared < 0; now += frame) {
        tickAt(taking, now, {});
        if (taking.gem) appeared = now;
    }
    const born = taking.gem?.born ?? 0;
    check("a new gem shows 1 s after a delivery, announced 150 ms ahead, loose in the middle", born === goAt + 600 + respawnAfter && born - appeared > spawnLead - frame && born - appeared <= spawnLead && taking.gem?.carrier === null && inMiddle(taking.gem) && !GemHeist.view(taking).deliveries.length, `born ${born}, in the view at ${appeared.toFixed(0)}`);
};

const stealChecks = (check: Check) => {
    // A Dash Into The Carrier Takes The Gem
    const robbed = holding(2, 1, 5000);
    const effects = tickAt(robbed, 6100, { 0: { x: 940, y: 540, dashing: true }, 1: { x: 960, y: 540 } });
    const pushed = effects.some((effect) => effect.kind === "push" && effect.slot === 1 && effect.x === shoveSpeed) && effects.some((effect) => effect.kind === "stun" && effect.slot === 1 && effect.until === 6100 + shoveStun);
    const knocked = GemHeist.marks(robbed, 6200)[1]?.knocked === true && GemHeist.marks(robbed, 6100 + shoveStun)[1] === undefined;
    check("a dash into the carrier steals the gem, shoving and stunning them: the shove sounds on both pages, then the thief hears the gem and the victim the drop", robbed.gem?.carrier === 0 && robbed.gem.since === 6100 && robbed.gem.x === 940 && robbed.steals[0] === 1 && sounds(effects) === "hit 0,bump 1,coin 0,drop 1" && pushed && knocked, sounds(effects));

    // A Plain Bump Only Pushes
    const bumped = holding(2, 1, 5000);
    const bumping = tickAt(bumped, 6100, { 0: { x: 940, y: 540 }, 1: { x: 960, y: 540 } });
    check("a plain bump into the carrier only pushes", bumped.gem?.carrier === 1 && bumped.steals[0] === 0 && !bumping.some((effect) => effect.kind === "stun" || effect.kind === "sound") && bumping.some((effect) => effect.kind === "push"));

    // A Fresh Carrier Is Safe 0.5 S, A Thief Too, Each Try 600 Ms Apart, Past The Pause That Keeps A Dash To One Shove A Rival
    const guarded = holding(2, 1, 5000);
    const together = (dasher: number) => ({ [dasher]: { x: 940, y: 540, dashing: true }, [1 - dasher]: { x: 960, y: 540 } });
    const shoved = tickAt(guarded, 5000 + protectFor - 10, together(0));
    const safe = guarded.gem?.carrier === 1 && shoved.some((effect) => effect.kind === "stun" && effect.slot === 1) && sounds(shoved) === "hit 0,bump 1";
    const stealAt = 5000 + protectFor + 600;
    tickAt(guarded, stealAt, together(0));
    const stolen = guarded.gem?.carrier === 0;
    tickAt(guarded, stealAt + protectFor - 10, together(1));
    const kept = guarded.gem?.carrier === 0;
    tickAt(guarded, stealAt + protectFor + 600, together(1));
    check("a fresh carrier is safe from theft for 0.5 s, a thief too", safe && stolen && kept && guarded.gem?.carrier === 1 && guarded.steals[0] === 1 && guarded.steals[1] === 1 && protectFor === 500);

    // Away Or Gone, The Carrier Drops It Where They Last Were
    const away = holding(3, 1, 5000);
    tickAt(away, 5500, { 1: { x: 700, y: 300 } });
    away.away = new Set([1]);
    tickAt(away, 5600, { 0: { x: 200, y: 900 } });
    const dropped = away.gem?.carrier === null && away.gem.x === 700 && away.gem.y === 300;
    const taken = tickAt(away, 5700, { 0: { x: 710, y: 300 } });
    const gone = holding(3, 2, 5000);
    tickAt(gone, 5500, { 2: { x: 1300, y: 700 } });
    gone.slots = [0, 1];
    tickAt(gone, 5600, { 0: { x: 200, y: 900 }, 2: { x: 1400, y: 700 } });
    check("a carrier gone Away or leaving drops the gem loose where they last were", dropped && away.gem?.carrier === 0 && sounds(taken) === "coin 0" && gone.gem?.carrier === null && gone.gem.x === 1300 && gone.gem.y === 700);
};

const roundChecks = (check: Check) => {
    // Ranked By Points, Master Thief To The Most Steals
    const ranked = gameOf(4, 5);
    Object.assign(ranked.points, { 0: 2, 1: 5, 2: 2, 3: 0 });
    Object.assign(ranked.steals, { 0: 3, 1: 1, 2: 0, 3: 0 });
    const award = GemHeist.award(ranked);
    check("ranked by points, Master Thief to the most steals", GemHeist.standings(ranked).map((standing) => standing.score).join() === "2,5,2,0" && award.title === "Master Thief" && !award.lowest && award.entries.map((entry) => `${entry.slot} ${entry.value} ${entry.text}`).join() === "0 3 3 Steals,1 1 1 Steal" && GemHeist.scoreOf(GemHeist.view(ranked), 1) === "5");

    // Done At 45 S, No Gem Shows After The End
    const late = gameOf(2);
    late.gem = null;
    late.respawnAt = late.endsAt + 50;
    tickAt(late, late.endsAt - 100, {});
    const soon = gameOf(2);
    soon.gem = null;
    soon.respawnAt = soon.endsAt - 500;
    tickAt(soon, soon.endsAt - 600, {});
    check("no gem shows after the end, done at 45 s", late.gem === null && soon.gem !== null && late.endsAt === goAt + length && !GemHeist.done(late, late.endsAt - 1) && GemHeist.done(late, late.endsAt));

    // Bots With 2, 4 And 8 Players: Both Deliveries And Steals Happen
    const rows = [2, 4, 8].map((count) => {
        const games = [1, 2, 3, 4, 5, 6].map((seed) => play(count, seed * 11));
        return { count, deliveries: average(games.map((game) => game.deliveries)), steals: average(games.map((game) => game.steals)) };
    });
    check("bots chasing the gem deliver about 5 to 25 times a game and steal it too", rows.every((row) => row.deliveries >= 5 && row.deliveries <= 25 && row.steals > 0), rows.map((row) => `${row.count} players: ${row.deliveries.toFixed(1)} deliveries, ${row.steals.toFixed(1)} steals`).join("; "));
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    // 8 Bots, A Full Game Drawn Every 20 Ticks
    const faults: string[] = [];
    const seen = { loose: 0, carried: 0, shielded: 0, pops: 0 };
    let largest = 0;
    let calls = 0;
    let index = 0;
    const drawAt = (game: GemHeistGame, now: number, positions: Positions) => {
        const view = GemHeist.view(game);
        const marks = GemHeist.marks(game, now);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!isDeepStrictEqual(view, JSON.parse(JSON.stringify(view))) || !isDeepStrictEqual(marks, JSON.parse(JSON.stringify(marks)))) faults.push(`view at ${now.toFixed(0)}`);
        if (view.gem?.carrier === null) seen.loose++;
        if (view.gem && view.gem.carrier !== null) seen.carried++;
        if (view.gem && view.gem.carrier !== null && now < view.gem.since + protectFor) seen.shielded++;
        if (view.deliveries.length) seen.pops++;
        for (const you of [0, 3, 7]) {
            const context = fakeContext();
            GemHeist.draw(context, view, { now, positions, you });
            calls += context.calls.count;
            if (GemHeist.control(view, you).mode !== "run" || GemHeist.scoreOf(view, you) !== String(game.points[you])) faults.push(`control or score at ${now.toFixed(0)}`);
        }
    };
    try {
        drawAt(gameOf(8, 12), goAt - 2000, {});
        play(8, 12, (game, now, positions) => {
            if (index++ % 20 === 0 || (game.gem && game.gem.carrier !== null && now < game.gem.since + frame * 2) || game.deliveries.some((delivery) => delivery.at > now - frame)) drawAt(game, now, positions);
        });
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    check("gem heist views survive JSON and stay small, and loose and carried gems draw", !faults.length && largest < 1500 && calls > 0 && Object.values(seen).every((count) => count > 0), faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, ${JSON.stringify(seen)}`);
};

export async function run({ check, fakeContext }: Harness) {
    spawnChecks(check);
    carryChecks(check);
    stealChecks(check);
    roundChecks(check);
    drawChecks(check, fakeContext);
}

import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect, GameMessage, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import LapDash, { type Item, type LapDashGame, behindFull, boxRest, bubbleAt, bubbleFor, bubbleRadius, bubbleSpeed, caughtFor, caughtSpeed, gapAlong, lagMost, lapsText, length, nudge, padBehindFor, padFor, padSpeed, placeOf, placeText, pullLeast, pullSpeed, roadHalf, rocketLead, shieldFor, slickBack, slickFor, slickLead, slickOwn, slipAfter, slipFor, slipReach, slipSpeed, speed, spinFor, spinRest, spinSpeed, spotAt, strikeFor, strikeLead, strikeSpeed, tracks, turboFor, turn, turboSpeed } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/LapDash.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { accept, newRunner, pushMilliseconds, runnerRadius, shove, startDash, step, sweep, touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardHeight, boardWidth, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, goAt, names, slotsOf, sounds, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed = 1): LapDashGame => LapDash.start(slotsOf(count), seeded(seed), goAt);

const harbour = tracks.findIndex((track) => track.id === "harbour");
const raceOf = (count: number) => {
    const game = gameOf(count);
    game.track = harbour;
    return game;
};
const at = (along: number, across = 0): Point => {
    const { x, y } = spotAt(tracks[harbour], along, across);
    return { x, y };
};

const tickAt = (game: LapDashGame, now: number, positions: Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    LapDash.tick(game, now, positions, lags, effects);
    return effects;
};
const paceOf = (game: LapDashGame, slot: number, now: number) => LapDash.control(LapDash.view(game), slot, now).speed;

const use = (game: LapDashGame, slot: number, item: Item, now: number, spot: Point, others: Positions = {}, lags: Lags = {}) => {
    game.held[slot] = item;
    game.signalled[slot] = false;
    return tickAt(game, now, { ...others, [slot]: { ...spot, dashing: true } }, lags);
};

const trackChecks = (check: Check) => {
    const faults: string[] = [];
    for (const track of tracks) {
        const { samples, lap, walls } = track;
        if (lap < 4200 || lap > 5400) faults.push(`${track.id} laps ${lap.toFixed(0)} px`);
        if (samples.some((sample) => sample.y - roadHalf < hudHeight || sample.y + roadHalf > boardHeight - hudHeight || sample.x - roadHalf < 0 || sample.x + roadHalf > boardWidth)) faults.push(`${track.id} leaves the board`);
        for (const [index, sample] of samples.entries()) for (const [other, far] of samples.entries()) if (Math.abs(gapAlong(samples.length, index, other)) * 10 > 400 && Math.hypot(sample.x - far.x, sample.y - far.y) < roadHalf * 2 + 40) faults.push(`${track.id} meets itself at ${sample.x}, ${sample.y}`);
        for (const spot of [...track.boosters, ...track.boxes]) if (touchesAny(spot, runnerRadius, walls)) faults.push(`${track.id} pad or box at ${spot.x}, ${spot.y}`);
        for (const along of [7, 1234, 3999]) {
            const place = placeOf(track, spotAt(track, along, 40));
            if (Math.abs(gapAlong(lap, along, place.along)) > 4 || Math.abs(place.across - 40) > 4) faults.push(`${track.id} place ${along} read ${place.along.toFixed(0)}, ${place.across.toFixed(0)}`);
        }
        for (let along = 0; along < lap; along += 111) {
            for (let way = 0; way < 8; way++) {
                const from = spotAt(track, along);
                const end = sweep(from, { x: from.x + Math.cos(way * 0.79) * 600, y: from.y + Math.sin(way * 0.79) * 600 }, runnerRadius, walls);
                if (Math.abs(placeOf(track, end).across) > roadHalf) faults.push(`${track.id} lets a runner out at ${end.x.toFixed(0)}, ${end.y.toFixed(0)}`);
            }
        }
    }
    check("five closed tracks between the bars, never meeting themselves, their barriers holding every way out", tracks.length === 5 && !faults.length, faults.length ? `${faults.length}: ${faults.slice(0, 3).join("; ")}` : tracks.map((track) => `${track.id} ${track.lap.toFixed(0)} px`).join(", "));

    const runner = newRunner(at(60, 60));
    const heading = tracks[harbour].samples[0].heading + 0.61;
    const before = placeOf(tracks[harbour], runner).along;
    for (let now = 0; now < 400; now += frame) step(runner, { x: runner.x + Math.cos(heading) * 500, y: runner.y + Math.sin(heading) * 500 }, frame, now, { speed, walls: tracks[harbour].walls });
    const slid = gapAlong(tracks[harbour].lap, before, placeOf(tracks[harbour], runner).along) / (0.4 * speed * Math.cos(0.61));
    check("a barrier slides you along instead of stopping you", slid > 0.85, `${(slid * 100).toFixed(0)}% kept`);

    const seen = new Set<number>();
    const badStarts: string[] = [];
    for (let seed = 1; seed <= 60; seed++) {
        const game = gameOf(10, seed);
        const track = tracks[game.track];
        seen.add(game.track);
        const starts = Object.values(game.starts);
        if (starts.some((start, index) => touchesAny(start, runnerRadius, track.walls) || gapAlong(track.lap, placeOf(track, start).along, 0) < 30 || starts.slice(index + 1).some((other) => Math.hypot(start.x - other.x, start.y - other.y) < runnerRadius * 2))) badStarts.push(`seed ${seed}`);
    }
    check("every track comes up, ten on the grid behind the line and apart", seen.size === 5 && !badStarts.length, badStarts.slice(0, 3).join());
};

const lapChecks = (check: Check) => {
    const { lap } = tracks[harbour];
    const game = raceOf(2);
    let now = goAt;
    const back = -game.progress[0];
    for (let along = -back; along <= lap; along += 9, now += frame) tickAt(game, now, { 0: at(along) });
    const round = game.laps[0];
    for (let along = lap; along >= lap - 400; along -= 9, now += frame) tickAt(game, now, { 0: at(along) });
    const reversed = game.laps[0];
    tickAt(game, now, { 0: at(lap / 2) });
    const jumped = game.laps[0];
    check("a lap is the way round the centre line, driven back it unwinds, and a jump adds nothing", Math.abs(round - 1) < 0.01 && Math.abs(round - reversed - 400 / lap) < 0.01 && jumped === reversed && game.laps[1] === 0, `${round}, ${reversed}, ${jumped}`);

    game.laps = { 0: 2.41, 1: 2.4 };
    game.progress = { 0: lap * 2.41, 1: lap * 2.4 };
    const view = LapDash.view(game);
    const many = { ...view, laps: Object.fromEntries([...Array(9).keys()].map((slot) => [slot, 5 - slot / 10])) };
    check("the pill shows the place and the laps, the place alone once nine play, most laps wins", LapDash.scoreOf(view, 0) === "1st · 2.4" && LapDash.scoreOf(view, 1) === "2nd · 2.4" && LapDash.scoreOf(many, 2) === "3rd" && placeText(4) === "4th" && placeText(10) === "10th" && LapDash.resultOf(game, 0) === "2.4 Laps" && lapsText(1) === "1.0 Lap" && lapsText(-0.01) === "0.0 Laps" && LapDash.standings(game)[0].score > LapDash.standings(game)[1].score);
    check("a race lasts 50 s", length === 50000 && !LapDash.done(game, goAt + length - 1) && LapDash.done(game, goAt + length));
};

const paceChecks = (check: Check) => {
    const [pad] = tracks[harbour].boosters;
    const padded = (behind: number, lag = 0) => {
        const game = raceOf(2);
        game.progress = { 0: 0, 1: behind };
        tickAt(game, goAt, { 0: pad, 1: at(1500) }, { 0: lag, 1: 0 });
        return (game.boosts[0]?.until ?? 0) - goAt;
    };
    const game = raceOf(2);
    tickAt(game, goAt, { 0: pad, 1: at(1500) });
    check("a pad gives 760 px/s, 0.6 s for the leader up to 1.7 s from 1600 px behind", paceOf(game, 0, goAt + 1) === padSpeed && paceOf(game, 1, goAt + 1) === speed && Math.abs(padded(0) - padFor) < 2 && Math.abs(padded(behindFull / 2) - padFor - padBehindFor / 2) < 12 && Math.abs(padded(9000) - padFor - padBehindFor) < 12, `${padded(0)}, ${padded(behindFull / 2)}, ${padded(9000)} ms`);

    const turbo = raceOf(2);
    const played = use(turbo, 0, "turbo", goAt, at(100));
    tickAt(turbo, goAt + 200, { 0: pad, 1: at(1500) });
    check("a turbo gives 860 px/s for 1.1 s, and no pad cuts it short", sounds(played) === "turbo 0" && turbo.held[0] === undefined && paceOf(turbo, 0, goAt + turboFor - 1) === turboSpeed && paceOf(turbo, 0, goAt + turboFor) === speed);

    const late = [50, 400].map((lag) => {
        const lagged = raceOf(2);
        use(lagged, 1, "turbo", goAt, at(100), {}, { 0: 0, 1: lag });
        return (lagged.boosts[1]?.until ?? 0) - goAt - turboFor;
    });
    check("a friend's boost lasts longer by what they learned late, 100 ms at most", late.join() === `50,${lagMost}`, late.join());

    const follow = (gap: number, across: number, milliseconds: number, way = 1) => {
        const driven = raceOf(2);
        for (let now = 0; now <= milliseconds; now += frame) tickAt(driven, goAt + now, { 0: at(1100 + (way * now * speed) / 1000), 1: at(1100 + gap + (way * now * speed) / 1000, across) });
        return paceOf(driven, 0, goAt + milliseconds + 1);
    };
    const [early, close, wide, far, wrongWay] = [follow(120, 0, slipAfter - 60), follow(120, 0, slipAfter + 60), follow(120, 70, 900), follow(slipReach + 20, 0, 900), follow(120, 0, 900, -1)];
    check("half a second close behind someone gives 640 px/s, not sooner, beside them, further back or driving the wrong way", close === slipSpeed && [early, wide, far, wrongWay].every((pace) => pace === speed), [early, close, wide, far, wrongWay].join());
    const pulled = raceOf(2);
    for (let now = 0; now <= 700; now += frame) tickAt(pulled, goAt + now, { 0: at(1100 + (now * speed) / 1000), 1: at(1220 + (now * speed) / 1000) });
    tickAt(pulled, goAt + 720, { 0: at(1510) });
    check("the pull holds a little after you leave it, then wears off", paceOf(pulled, 0, goAt + 900) === slipSpeed && paceOf(pulled, 0, goAt + 720 + slipFor) === speed);
};

const itemChecks = (check: Check) => {
    const [box] = tracks[harbour].boxes;
    const game = raceOf(2);
    const taken = tickAt(game, goAt, { 0: box, 1: at(0) });
    const item = game.held[0];
    tickAt(game, goAt + 100, { 0: at(200), 1: box });
    const empty = game.held[1] === undefined;
    tickAt(game, goAt + boxRest + 20, { 0: box, 1: at(0) });
    const full = game.held[0] === item && game.taken[0] === undefined;
    tickAt(game, goAt + boxRest + 40, { 0: at(200), 1: box });
    check("a box gives one item, is empty for 2 s, and gives nothing while you hold one", sounds(taken) === "coin 0" && item !== undefined && empty && full && game.held[1] !== undefined);

    const given = (progress: { [slot: number]: number }) => {
        const rolled = raceOf(2);
        const count: { [item in Item]: number } = { oil: 0, turbo: 0, shield: 0, bubble: 0, magnet: 0, rocket: 0, storm: 0 };
        for (let round = 0; round < 600; round++) {
            rolled.held = {};
            rolled.taken = {};
            rolled.last = {};
            rolled.progress = { ...progress };
            tickAt(rolled, goAt + round, { 0: box });
            count[rolled.held[0]!] += 1;
        }
        return count;
    };
    const [first, last] = [given({ 0: 2000, 1: 0 }), given({ 0: 0, 1: 2000 })];
    check("the last gets what brings them back, the leader oil, a shield or now and then a turbo", Math.min(last.turbo, last.magnet, last.storm) > 80 && Math.min(last.bubble, last.rocket) > 40 && last.oil + last.shield < 60 && first.turbo < 130 && first.oil > 200 && first.shield > 150 && !(first.bubble + first.magnet + first.rocket + first.storm), JSON.stringify([first, last]));

    const held = raceOf(2);
    use(held, 0, "shield", goAt, at(100));
    held.held[0] = "oil";
    tickAt(held, goAt + 100, { 0: { ...at(150), dashing: true } });
    const kept = held.held[0] === "oil";
    tickAt(held, goAt + 400, { 0: at(250) });
    const dropped = tickAt(held, goAt + 500, { 0: { ...at(300), dashing: true } });
    check("one right click uses one item, and an empty hand does nothing", kept && sounds(dropped) === "splash 0" && held.held[0] === undefined && !sounds(tickAt(raceOf(2), goAt, { 0: { ...at(100), dashing: true } })));

    const oiled = raceOf(3);
    use(oiled, 0, "oil", goAt, at(300), { 1: at(900) });
    const [slick] = Object.values(oiled.slicks);
    const behind = gapAlong(tracks[harbour].lap, placeOf(tracks[harbour], slick!).along, 300);
    tickAt(oiled, goAt + slickLead - 10, { 0: at(400), 1: slick });
    const early = oiled.spins[1] === undefined;
    tickAt(oiled, goAt + slickOwn, { 0: slick, 1: at(900) });
    const own = oiled.spins[0] === undefined;
    const hitAt = goAt + slickOwn + 20;
    oiled.boosts[1] = { speed: padSpeed, until: hitAt + 5000 };
    const hit = tickAt(oiled, hitAt, { 0: at(900), 1: slick });
    const mark = LapDash.marks(oiled, hitAt + 10)[1];
    const spinning = LapDash.control(LapDash.view(oiled), 1, hitAt + spinFor - 1);
    check("oil lands 50 px behind you and spins the first over it, not its owner for a second", Math.abs(behind - slickBack) < 3 && early && own && !Object.keys(oiled.slicks).length && sounds(hit) === "out 1" && mark?.knocked === true && oiled.tricks[0] === 1);
    check("a spin is 0.8 s at 280 px/s, barely steering, never a stop, and ends a boost", spinning.speed === spinSpeed && spinning.steer!.turn < 2 && paceOf(oiled, 1, hitAt + spinFor) === speed && !hit.some((effect) => effect.kind === "stun"));

    const again = (wait: number) => {
        oiled.slicks = { 9: { ...slick!, by: 0, at: goAt } };
        tickAt(oiled, hitAt + wait, { 1: slick });
        return Object.keys(oiled.slicks).length === 0;
    };
    const [soon, later] = [again(spinFor + spinRest - 40), again(spinFor + spinRest + 10)];
    check("nobody spins again within a second", !soon && later, `${soon}, ${later}`);

    const guarded = raceOf(2);
    use(guarded, 0, "shield", goAt, at(100));
    guarded.slicks = { 1: { ...at(300), by: 1, at: goAt }, 2: { ...at(500), by: 1, at: goAt } };
    const blocked = tickAt(guarded, goAt + 2000, { 0: at(300) });
    const saved = guarded.spins[0] === undefined && guarded.shields[0] === undefined && guarded.tricks[1] === 0;
    tickAt(guarded, goAt + 2100, { 0: at(500) });
    const worn = raceOf(2);
    use(worn, 0, "shield", goAt, at(100));
    tickAt(worn, goAt + shieldFor, { 0: at(100) });
    check("a shield blocks one slick and lasts 8 s", sounds(blocked) === "miss 0" && saved && guarded.spins[0] !== undefined && guarded.tricks[1] === 1 && worn.shields[0] === undefined);

    const blown = raceOf(3);
    const { lap } = tracks[harbour];
    const puffed = use(blown, 0, "bubble", goAt, at(300, 10), { 1: at(700, 10), 2: at(100, 10) });
    const [bubble] = Object.values(blown.bubbles);
    const meetAt = goAt + ((700 - bubble!.from - bubbleRadius - runnerRadius) * 1000) / bubbleSpeed;
    blown.boosts[1] = { speed: padSpeed, until: goAt + 9000 };
    tickAt(blown, meetAt - 20, { 0: bubbleAt(tracks[harbour], bubble!, meetAt - 20), 1: at(700, 10), 2: at(100, 10) });
    const flying = Object.keys(blown.bubbles).length === 1 && blown.caught[1] === undefined;
    const met = tickAt(blown, meetAt + 20, { 0: at(310, 10), 1: at(700, 10), 2: at(100, 10) });
    check("a bubble rolls ahead along the road, passes its owner and holds the first rival it meets", sounds(puffed) === "balloon 0" && Math.abs(gapAlong(lap, placeOf(tracks[harbour], bubbleAt(tracks[harbour], bubble!, meetAt)).along, 700) - bubbleRadius - runnerRadius) < 3 && flying && sounds(met) === "slow 1" && !Object.keys(blown.bubbles).length && blown.spins[1] === undefined && blown.caught[2] === undefined);
    check("held is 0.9 s at 380 px/s, still steering, never a stop, and a boost goes on after it", paceOf(blown, 1, meetAt + caughtFor) === caughtSpeed && LapDash.control(LapDash.view(blown), 1, meetAt + 100).steer!.turn === turn && paceOf(blown, 1, meetAt + 20 + caughtFor + 1) === padSpeed && !met.some((effect) => effect.kind !== "sound"));

    const after = (wait: number) => {
        const twice = raceOf(2);
        twice.caught[1] = goAt;
        twice.slicks = { 1: { ...at(700), by: 0, at: goAt - 5000 } };
        twice.bubbles = { 2: { by: 0, at: goAt + wait, from: 690, across: 0 } };
        tickAt(twice, goAt + wait, { 0: at(300), 1: at(700) });
        return Object.keys(twice.slicks).length + Object.keys(twice.bubbles).length;
    };
    const popped = raceOf(2);
    popped.shields[1] = goAt + 5000;
    popped.bubbles = { 1: { by: 0, at: goAt, from: 690, across: 0 }, 2: { by: 0, at: goAt - bubbleFor, from: 3000, across: 0 } };
    const spared = tickAt(popped, goAt, { 0: at(300), 1: at(700) });
    check("a shield pops a bubble, one nobody meets is gone after 1.4 s, and nobody is slowed twice within a second", sounds(spared) === "miss 1" && popped.shields[1] === undefined && popped.caught[1] === undefined && !Object.keys(popped.bubbles).length && after(spinRest - 10) === 2 && after(spinRest) === 1);

    const field = { 0: at(300), 1: at(900), 2: at(1500), 3: at(100) };
    const chase = () => {
        const chased = raceOf(4);
        chased.progress = { 0: 300, 1: 900, 2: 1500, 3: 100 };
        return chased;
    };
    const ahead = chase();
    const nobody = use(ahead, 2, "rocket", goAt, field[2], field);
    check("what needs a rival ahead stays in the leader's hand", sounds(nobody) === "miss 2" && ahead.held[2] === "rocket" && !Object.keys(ahead.rockets).length);

    const drawn = chase();
    const tugged = use(drawn, 0, "magnet", goAt, field[0], field);
    const pulling = paceOf(drawn, 0, goAt + 20);
    drawn.progress[0] = 860;
    tickAt(drawn, goAt + pullLeast - 20, field);
    const still = paceOf(drawn, 0, goAt + pullLeast - 10);
    tickAt(drawn, goAt + pullLeast + 20, field);
    check("a magnet pulls you at 820 px/s to the next one ahead, for 0.8 s at least", sounds(tugged) === "magnet" && pulling === pullSpeed && still === pullSpeed && paceOf(drawn, 0, goAt + pullLeast + 30) === speed);

    const shot = chase();
    const launched = use(shot, 0, "rocket", goAt, field[0], field);
    const flight = tickAt(shot, goAt + rocketLead - 20, field);
    const blasted = tickAt(shot, goAt + rocketLead + 20, field);
    const armoured = chase();
    armoured.shields[1] = goAt + 5000;
    use(armoured, 0, "rocket", goAt, field[0], field);
    const parried = tickAt(armoured, goAt + rocketLead + 20, field);
    check("a rocket spins the next one ahead, 0.9 s after its start at the earliest, and a shield stops it", sounds(launched) === "rocket" && !flight.length && sounds(blasted) === "burst,out 1,boom 1" && shot.spins[1] !== undefined && shot.spins[2] === undefined && sounds(parried) === "burst,miss 1" && armoured.spins[1] === undefined && armoured.shields[1] === undefined, `${sounds(blasted)}; ${sounds(parried)}`);

    const sky = chase();
    sky.shields[2] = goAt + 5000;
    const thundered = use(sky, 0, "storm", goAt, field[0], field);
    const told = paceOf(sky, 1, goAt + strikeLead - 10);
    tickAt(sky, goAt + strikeLead + 10, field);
    const struck = [0, 1, 2, 3].map((slot) => paceOf(sky, slot, goAt + strikeLead + 20));
    check("a storm slows everybody ahead to 400 px/s for 2 s, told a second before, and a shield takes it", sounds(thundered) === "quake,thunder" && told === speed && struck.join() === [speed, strikeSpeed, speed, speed].join() && sky.shields[2] === undefined && paceOf(sky, 1, goAt + strikeLead + strikeFor) === speed, struck.join());

    const dried = raceOf(2);
    use(dried, 0, "oil", goAt, at(300));
    tickAt(dried, goAt + slickLead + slickFor + 1, { 0: at(900) });
    const wide = raceOf(2);
    use(wide, 0, "oil", goAt, at(300, 68));
    check("oil dries after 10 s and always lies on the road", !Object.keys(dried.slicks).length && Object.values(wide.slicks).every((spot) => Math.abs(placeOf(tracks[harbour], spot!).across) <= roadHalf - 33));

    const clumsy = raceOf(2);
    clumsy.slicks = { 1: { ...at(300), by: 0, at: goAt - 5000 } };
    tickAt(clumsy, goAt, { 0: at(300) });
    clumsy.tricks[1] = 3;
    const award = LapDash.award(clumsy);
    check("the award counts rivals spun, never yourself", clumsy.spins[0] !== undefined && award.entries.length === 1 && award.entries[0].slot === 1 && award.entries[0].text === "3 Spins");
};

const bumpChecks = (check: Check) => {
    const game = raceOf(3);
    const side = { 0: at(300, 0), 1: at(310, 24), 2: at(900) };
    const pushes = tickAt(game, goAt, side);
    const heading = tracks[harbour].samples[0].heading;
    const across = (effect: Effect) => (effect.kind === "push" ? -effect.x * Math.sin(heading) + effect.y * Math.cos(heading) : 0);
    const along = (effect: Effect) => (effect.kind === "push" ? effect.x * Math.cos(heading) + effect.y * Math.sin(heading) : 0);
    check("a touch nudges both 60 px apart across the road, stunning and slowing nobody", (nudge * pushMilliseconds) / 2000 === 60 && pushes.length === 2 && across(pushes[0]) < 0 && across(pushes[1]) > 0 && pushes.every((effect) => Math.abs(along(effect)) < 1 && Math.abs(Math.abs(across(effect)) - nudge) < 1) && !Object.keys(LapDash.marks(game, goAt)).length && paceOf(game, 0, goAt) === speed);
    check("a pair bumps again only after 0.4 s", tickAt(game, goAt + 300, side).length === 0 && tickAt(game, goAt + 420, side).length === 2);
};

const seatChecks = (check: Check) => {
    const game = raceOf(3);
    game.away = new Set([1]);
    const [pad] = tracks[harbour].boosters;
    game.slicks = { 1: { x: Math.round(pad.x), y: Math.round(pad.y), by: 2, at: goAt - 5000 } };
    const effects = tickAt(game, goAt, { 0: at(1200), 1: pad, 2: { x: pad.x + 8, y: pad.y + 200 } });
    const ignored = !effects.length && game.boosts[1] === undefined && game.spins[1] === undefined && game.laps[1] === 0;
    game.held = { 0: "oil", 1: "oil" };
    game.slots = [0, 2];
    game.slicks[2] = { ...at(400), by: 1, at: goAt - 5000 };
    const left = tickAt(game, goAt + 20, { 0: at(400), 2: at(700) });
    const view = LapDash.view(game);
    check("an away runner races nobody, and a leaver leaves the places, their oil still slippery", ignored && sounds(left) === "out 0" && view.laps[1] === undefined && LapDash.standings(game).length === 2 && LapDash.award(game).entries.every((entry) => entry.slot !== 1));

    const full = gameOf(10);
    for (const slot of full.slots) {
        Object.assign(full, { held: { ...full.held, [slot]: "shield" }, boosts: { ...full.boosts, [slot]: { speed: turboSpeed, until: 1234567 } }, shields: { ...full.shields, [slot]: 1234567 }, spins: { ...full.spins, [slot]: 1234567 }, slips: { ...full.slips, [slot]: 1234567 }, caught: { ...full.caught, [slot]: 1234567 } });
        full.bubbles[200 + slot] = { by: 9, at: 1234567, from: 4567, across: -60 };
        full.rockets[300 + slot] = { by: 9, to: 8, at: 1234567, from: 4567, across: -60 };
        full.strikes[slot] = { at: 1234567, hit: true };
        full.laps[slot] = 7.654;
    }
    for (let id = 100; id < 160; id++) full.slicks[id] = { x: 1234, y: 1012, by: 9, at: 1234567 };
    for (const box of tracks[full.track].boxes.keys()) full.taken[box] = 1234567;
    const bytes = JSON.stringify(LapDash.view(full)).length;
    check("the view stays under 8,000 bytes with ten players, sixty slicks, ten bubbles, ten rockets and a storm", bytes < 8000, `${bytes} bytes`);
};

const wholeGame = (count: number, seed: number, check: Check, fakeContext: () => FakeContext) => {
    const game = gameOf(count, seed);
    const players = game.slots.map((slot) => ({ slot, name: names[slot] }));
    const sent: { [slot: number]: GameMessage | undefined } = {};
    const bots = game.slots.map((slot) => botOf(slot, seed, (message) => (sent[slot] = message)));
    const runners = game.slots.map((slot) => newRunner(game.starts[slot]));
    const faults: string[] = [];
    const heard: { [name: string]: number } = {};
    let positions: Positions = {};
    let largest = 0;
    let leader = -1;
    let leads = 0;
    let now = goAt;
    for (let tick = 0; !LapDash.done(game, now); tick++, now += frame) {
        const view = LapDash.view(game);
        const before = positions;
        positions = {};
        for (const slot of game.slots) {
            const control = LapDash.control(view, slot, now);
            const runner = runners[slot];
            bots[slot].step((page) => LapDash.bot(view, page), control, before, now);
            const { x, y, dash } = sent[slot] as unknown as Point & { dash: boolean };
            if (dash) startDash(runner, now, control.dash?.cooldown);
            const pushing = now - runner.pushAt < pushMilliseconds ? (Math.hypot(runner.pushX, runner.pushY) * pushMilliseconds) / 1000 : 0;
            Object.assign(runner, accept(runner, { x, y }, frame, { ...control, dashing: now < runner.dashUntil, slack: pushing }));
            positions[slot] = { x: runner.x, y: runner.y, dashing: now < runner.dashUntil };
        }
        const effects: Effect[] = [];
        LapDash.tick(game, now, positions, {}, effects);
        for (const effect of effects) {
            if (effect.kind === "sound") heard[effect.name] = (heard[effect.name] ?? 0) + 1;
            if (effect.slot === undefined || effect.kind === "sound") continue;
            if (effect.kind === "push") shove(runners[effect.slot], effect.x, effect.y, now);
            bots[effect.slot].effect(effect, now);
        }
        const first = LapDash.standings(game).reduce((best, standing) => (standing.score > best.score ? standing : best)).slot;
        if (first !== leader) leads += 1;
        leader = first;
        if (tick % 60) continue;
        largest = Math.max(largest, JSON.stringify(view).length);
        try {
            if (!survivesJson(view)) faults.push(`view at ${now.toFixed(0)}`);
            for (const you of [0, count - 1]) LapDash.draw(fakeContext(), view, { now, positions, you, players });
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
            break;
        }
    }
    const laps = game.slots.map((slot) => game.progress[slot] / tracks[game.track].lap).sort((one, other) => other - one);
    const used = (heard.coin ?? 0) > count * 2 && (heard.dash ?? 0) > count && (heard.out ?? 0) > 0;
    check(`bots race ${count} players round the ${tracks[game.track].id}, drawn throughout`, !faults.length && laps[0] < 9.5 && laps.at(-1)! > 5.5 && laps[0] - laps.at(-1)! < 1 && leads > 3 && used && largest < 8000, faults.length ? faults.slice(0, 2).join("; ") : `${laps[0].toFixed(1)} to ${laps.at(-1)!.toFixed(1)} laps, ${leads} leaders, ${JSON.stringify(heard)}, largest view ${largest} bytes`);
};

export async function run({ check, fakeContext }: Harness) {
    trackChecks(check);
    lapChecks(check);
    paceChecks(check);
    itemChecks(check);
    bumpChecks(check);
    seatChecks(check);
    for (const [count, id] of [[2, "summit"], [6, "candy"], [10, "harbour"]] as const) wholeGame(count, [...Array(99).keys()].find((seed) => tracks[gameOf(count, seed).track].id === id)!, check, fakeContext);
}

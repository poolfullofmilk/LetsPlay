import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Lags, Point, Positions, SoundEffect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import GoldenGoal, { type GoldenGoalGame, type Leg, type Mouths, ballAt, ballMost, ballRadius, cut, dropAfter, goldenFor, roundFor, rounds, kicked, mouth, newBall, pitch, secondAfter, seeBall, shoveWith, speed, touchReach, twoFrom } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/GoldenGoal.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { bumpSpeed } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { type Timed, frame, goAt, names, slotsOf, survivesJson } from "../Shared.ts";
import { middle, revealFor } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { roundBreak } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";

const open: Mouths = [mouth, mouth];

const gameOf = (count: number, seed = count): GoldenGoalGame => GoldenGoal.start(slotsOf(count), seeded(seed), goAt);
const legOf = (x: number, y: number, speedX = 0, speedY = 0, at = goAt): Leg => ({ x, y, speedX, speedY, at });

const matchOf = (blue: number[], amber: number[], ball: Leg): GoldenGoalGame => Object.assign(gameOf(blue.length + amber.length), { teams: [blue, amber], mouths: [...open], balls: [{ ...newBall(goAt), leg: ball }] });

const play = (game: GoldenGoalGame, from: number, to: number, positionsAt: (now: number) => Positions = () => ({}), lags: Lags = {}) => {
    const effects: Timed[] = [];
    for (let tick = 0; from + tick * frame < to; tick++) {
        const now = from + tick * frame;
        const ticked: Effect[] = [];
        GoldenGoal.tick(game, now, positionsAt(now), lags, ticked);
        effects.push(...ticked.map((effect) => ({ ...effect, now })));
    }
    return effects;
};
const sounds = (effects: readonly Timed[], name: string) => effects.filter((effect): effect is SoundEffect & { now: number } => effect.kind === "sound" && effect.name === name);
const paceOf = (leg: Leg) => Math.hypot(leg.speedX, leg.speedY);

const teamChecks = (check: Check) => {
    const faults: string[] = [];
    for (let count = 2; count <= 10; count++) {
        for (let seed = 1; seed <= 20; seed++) {
            const game = gameOf(count, seed);
            const beside = new Map<string, number>();
            const few = game.slots.map(() => 0);
            for (let round = 1; round <= rounds; round++) {
                const [blue, amber] = game.teams;
                const small = blue.length < amber.length ? 0 : 1;
                const own = Math.round((mouth * Math.min(blue.length, amber.length)) / Math.max(blue.length, amber.length));
                if ([...blue, ...amber].sort((one, other) => one - other).join() !== game.slots.join() || Math.abs(blue.length - amber.length) !== count % 2) faults.push(`${count} players as ${blue.join()} against ${amber.join()}`);
                if (game.mouths[small] !== own || game.mouths[1 - small] !== mouth) faults.push(`${count} players, mouths ${game.mouths.join()}`);
                if (count % 2) for (const slot of game.teams[small]) few[slot]++;
                for (const team of game.teams) for (const one of team) for (const other of team) if (one < other) beside.set(`${one}${other}`, (beside.get(`${one}${other}`) ?? 0) + 1);
                for (const slot of game.slots) {
                    const start = game.starts[slot];
                    if (start.x < middle.x !== blue.includes(slot) || Math.abs(Math.hypot(start.x - middle.x, start.y - middle.y) - 400) > 1) faults.push(`${count} players, slot ${slot} starts at ${start.x},${start.y}`);
                }
                play(game, game.goAt + roundFor - frame, game.goAt + roundFor + revealFor + frame * 2);
            }
            if (count % 2 && Math.max(...few) - Math.min(...few) > 1) faults.push(`${count} players outnumbered ${few.join()}`);
            if (count === 4 && beside.size !== 6) faults.push(`4 players, pairs ${[...beside.keys()].join()}`);
        }
    }
    check("fresh even teams each round: the smaller team's goal shrinks by the ratio, three are each alone twice, four play with everyone, starts equally far from the ball", !faults.length, faults.slice(0, 3).join("; "));
    const absent = [4, 5].map((count) => GoldenGoal.start(slotsOf(count), seeded(count), goAt, {}, new Set([1])));
    check("whoever is Away at the start is in neither team, and the others stay even", absent.map(({ teams }) => teams.map((team) => team.length).sort().join(" to ")).join() === "1 to 2,2 to 2" && absent.every(({ teams }) => !teams.flat().includes(1)), absent.map(({ teams }) => teams.join(" against ")).join("; "));
    const game = gameOf(6);
    game.away = new Set([2]);
    game.slots = game.slots.filter((slot) => slot !== 5);
    play(game, goAt + roundFor - frame, goAt + roundFor + revealFor + frame * 2);
    const waits = GoldenGoal.marks(game, game.goAt);
    check("someone Away or gone is left out of the next draw, and waits as a ghost beside the pitch", game.round === 2 && game.teams.flat().sort().join() === "0,1,3,4" && waits[2].ghost && !waits[0].ghost && GoldenGoal.control(GoldenGoal.view(game, game.goAt), 2, game.goAt).at !== undefined, game.teams.join(" against "));
};

const ballChecks = (check: Check) => {
    const second = ballAt(legOf(960, 540, 760), open, goAt + 1000);
    const still = ballAt(legOf(960, 540, 400, 100), open, goAt + 20000);
    check("the ball rolls out: 37% of its speed left after 1s, 400 px/s goes 400 px", Math.abs(paceOf(second) - 760 * Math.exp(-1)) < 0.01 && Math.abs(still.x - 1360) < 0.1 && Math.abs(still.y - 640) < 0.1);
    const side = legOf(960, pitch.top + ballRadius + 100, 300, -400);
    const hitAt = goAt - Math.log(1 - 100 / 400) * 1000;
    const [before, after] = [ballAt(side, open, hitAt - 0.01), ballAt(side, open, hitAt + 0.01)];
    check("a side gives back 80% of the speed into it and all along it", Math.abs(after.speedY + before.speedY * 0.8) < 0.1 && Math.abs(after.speedX - before.speedX) < 0.1 && Math.abs(after.y - pitch.top - ballRadius) < 0.1, `${before.speedY.toFixed(1)} to ${after.speedY.toFixed(1)}`);

    const random = seeded(5);
    const slant = Math.SQRT1_2;
    let [outside, leaps, goals, stuck] = [0, 0, 0, 0];
    for (let shot = 0; shot < 1500; shot++) {
        const angle = random() * Math.PI * 2;
        const pace = between(random, 300, ballMost);
        const mouths: Mouths = shot % 2 ? open : [150, 225];
        const leg = legOf(between(random, 300, 1620), between(random, 330, 750), Math.cos(angle) * pace, Math.sin(angle) * pace);
        let last = leg;
        for (let time = goAt; time < goAt + 5000 && last.into === undefined; time += 8) {
            const ball = ballAt(leg, mouths, time);
            const team = ball.x < middle.x ? 0 : 1;
            const inMouth = Math.abs(ball.y - middle.y) < mouths[team] / 2;
            const corner = (Math.min(ball.x - pitch.left, pitch.right - ball.x) + Math.min(ball.y - pitch.top, pitch.bottom - ball.y) - cut) * slant;
            const out = Math.max(pitch.top - ball.y, ball.y - pitch.bottom, inMouth ? -ballRadius : Math.max(pitch.left - ball.x, ball.x - pitch.right), -corner) + ballRadius;
            if (out > 0.01) outside++;
            if (ball.into === undefined && Math.hypot(ball.x - last.x, ball.y - last.y) > ballMost * 0.008 + 0.01) leaps++;
            last = ball;
        }
        if (last.into !== undefined) goals++;
        else if (Math.abs(paceOf(last)) > pace * Math.exp(-4.9)) stuck++;
    }
    check("1500 shots never leave the lines but into a goal, never leap and never stick", !outside && !leaps && !stuck && goals > 60, `${outside} outside, ${leaps} leaps, ${stuck} stuck, ${goals} goals`);
    const into = ballAt(legOf(400, 640, -900), open, goAt + 3000);
    const wide = ballAt(legOf(400, 640, -900), [150, mouth], goAt + 600);
    const post = ballAt(legOf(400, middle.y - mouth / 2, -900), open, goAt + 600);
    check("a goal is all of the ball over the line, a post or a narrower mouth sends it back", into.into === 0 && Math.abs(into.x - pitch.left + ballRadius) < 0.01 && into.y === 640 && wide.into === undefined && wide.speedX > 0 && post.into === undefined && post.speedX > 0);
};

const kickChecks = (check: Check) => {
    const still = legOf(960, 540);
    const kickBy = (aside: number, pace: number) => kicked(still, [{ x: 960 - Math.sqrt((touchReach - 2) ** 2 - aside ** 2), y: 540 - aside, speedX: pace, speedY: 0 }], open);
    const [straight, dash] = [kickBy(0, speed), kickBy(0, speed * 2)];
    check("running straight through it kicks it ahead faster than you run, a dash shoots at 1750 px/s", straight.speedX === Math.round(speed * 1.3) && straight.speedY === 0 && dash.speedX === ballMost, `${straight.speedX}, ${dash.speedX}`);
    const ways = [8, 16, 24, 32, 40].map((aside) => kickBy(aside, speed)).map((leg) => Math.atan2(leg.speedY, leg.speedX) * (180 / Math.PI));
    check("off centre it goes to the other side, no further than 25 degrees and never back", ways.every((way) => way > 0 && way < 25), ways.map((way) => way.toFixed(0)).join());
    const back = kicked(legOf(960, 540, -600), [{ x: 910, y: 540, speedX: 0, speedY: 0 }], open);
    check("a ball springs off someone standing still at 30% of its speed", back.speedX === 180 && Math.hypot(back.x - 910, back.y - 540) >= touchReach - 0.1, `${back.speedX}`);

    const pair = [{ x: 924, y: 540, speedX: speed, speedY: 0 }, { x: 996, y: 540, speedX: -speed, speedY: 0 }];
    const squeezed = kicked(still, pair, open);
    const pinned = kicked(legOf(960, pitch.top + ballRadius), [{ x: 960, y: pitch.top + ballRadius + 30, speedX: 0, speedY: -speed }], open);
    check(
        "a squeezed ball pops out sideways, clear of everyone and inside the lines",
        pair.every((mover) => Math.hypot(squeezed.x - mover.x, squeezed.y - mover.y) >= touchReach - 0.2) && Math.abs(squeezed.speedY) > 300 && pinned.y >= pitch.top + ballRadius - 0.1 && Math.hypot(pinned.x - 960, pinned.y - pitch.top - ballRadius - 30) >= touchReach - 0.2 && Math.abs(pinned.speedX) > 300,
        JSON.stringify({ squeezed, pinned }),
    );
};

const scoreChecks = (check: Check) => {
    const shoot = (at: number, touched: GoldenGoalGame["balls"][number]["touched"]) => {
        const game = matchOf([0, 2], [1, 3], legOf(pitch.right + ballRadius - 100, 540, 1000, 0, at - 106));
        Object.assign(game.balls[0], { judgedTo: at - 106, touched });
        return { game, effects: play(game, at - 200, at + dropAfter + 200) };
    };
    const { game, effects } = shoot(goAt + 5000, [2, 1]);
    const [drop] = sounds(effects, "drop");
    check("a goal pays its team 1 each and 1 more to the last of them on the ball", [0, 1, 2, 3].map((slot) => game.points[slot]).join() === "1,0,2,0" && game.score.join() === "1,0" && game.goal?.by === 2 && game.scored[2] === 1 && sounds(effects, "goal").length === 1, JSON.stringify(game.points));
    check("a new ball drops on the spot 1.5s later, announced 150 ms ahead, and nobody is moved", Math.abs((drop?.at ?? 0) - game.goal!.at - dropAfter) < 1 && drop.at! - drop.now > 125 && game.balls[0].leg.x === middle.x && game.balls[0].leg.speedX === 0 && game.balls[0].leg.at === drop.at && !effects.some((effect) => effect.kind === "snap"));
    const turn = goAt + roundFor - goldenFor;
    const [plain, golden, nobody] = [shoot(turn - 2, [2, 1]).game, shoot(turn + 2, [2, 1]).game, shoot(goAt + 5000, [null, 1]).game];
    check("goals in the last 5s count double, the one just before does not", plain.score[0] === 1 && !plain.goal!.golden && golden.score[0] === 2 && golden.goal!.golden && golden.points[0] === 2 && golden.points[2] === 4, `${plain.goal!.at - turn}, ${golden.goal!.at - turn}`);
    check("an own goal pays the other team, nobody's bonus if none of them touched it", nobody.points[0] === 1 && nobody.points[2] === 1 && nobody.points[1] === 0 && nobody.goal!.by === null);
    const left = matchOf([0, 2], [1, 3], legOf(pitch.right - 100, 540, 1000));
    left.balls[0].touched = [2, null];
    left.slots = [0, 1, 3];
    left.away = new Set([0]);
    play(left, goAt, goAt + 500);
    check("who is Away or left scores nothing, not even by their own last touch", left.score[0] === 1 && left.points[0] === 0 && left.points[2] === 0 && left.goal!.by === null);
};

const secondChecks = (check: Check) => {
    const [few, many] = [twoFrom - 1, twoFrom].map((count) => {
        const game = gameOf(count);
        return { game, drops: sounds(play(game, goAt, goAt + roundFor - frame), "drop") };
    });
    const [drop] = many.drops;
    check("from 8 players a second ball drops on the spot 3 s into the round, announced like the first", few.game.balls.length === 1 && !few.drops.length && many.game.balls.length === 2 && many.drops.length === 1 && drop.at === goAt + secondAfter && drop.at - drop.now > 125 && many.game.balls[1].leg.x === middle.x && many.game.balls[1].leg.at === drop.at);
    play(many.game, goAt + roundFor - frame, goAt + roundFor + revealFor + frame * 2);
    check("every round starts with one ball again", many.game.round === 2 && many.game.balls.length === 1);

    const both = matchOf([0, 2], [1, 3], legOf(pitch.right - 100, 540, 1000));
    const other = legOf(pitch.left + 700, 540, -300);
    both.balls[0].touched = [2, null];
    both.balls.push({ ...newBall(goAt), leg: other, touched: [0, 3] });
    const effects = play(both, goAt, goAt + 600);
    const rolling = both.score.join() === "1,0" && both.goal?.by === 2 && both.balls[1].goal === null && isDeepStrictEqual(both.balls[1].leg, other) && !GoldenGoal.marks(both, goAt + 600)[0].ghost && GoldenGoal.marks(both, goAt + 600)[0].unnamed === true;
    both.balls[1].leg = legOf(pitch.left + 100, 540, -1000, 0, goAt + 600);
    effects.push(...play(both, goAt + 600, goAt + 2800));
    check("a goal with one ball leaves the other rolling, each with its own last touch and its own new ball", rolling && both.score.join() === "1,1" && both.goal?.by === 3 && both.points[3] === 2 && sounds(effects, "drop").length === 2 && both.balls.every(({ leg, goal }) => leg.at === goal!.at + dropAfter && leg.x === middle.x), JSON.stringify(both.balls.map(({ leg }) => leg)));

    const pair = { ...GoldenGoal.view(both, goAt), goAt: goAt + 1 };
    pair.balls = [{ leg: legOf(700, 400, 100), goal: null }, { leg: legOf(1200, 700, -100), goal: null }];
    const seen = [0, 1].map((place) => seeBall(pair, { now: goAt + 500, you: undefined, positions: {} }, place));
    check("a page follows each ball on its own", seen[0].x > 700 && seen[0].y === 400 && seen[1].x < 1200 && seen[1].y === 700);
};

const runnerChecks = (check: Check) => {
    const run = (from: number, slot: number, dashing = false) => (now: number): Positions => ({ [slot]: { x: from + ((now - goAt) / 1000) * speed * (dashing ? 2 : 1), y: 540, dashing } });
    const game = matchOf([0], [1], legOf(960, 540));
    const kicks = sounds(play(game, goAt, goAt + 300, run(700, 0)), "kick");
    check("running into the ball kicks it the way you go, heard once", game.balls[0].touched[0] === 0 && game.balls[0].leg.speedX > speed && game.balls[0].leg.speedY === 0 && kicks.length === 1, JSON.stringify(game.balls[0].leg));
    const shot = matchOf([0], [1], legOf(960, 540));
    play(shot, goAt, goAt + 200, run(700, 0, true));
    check("dashing into it shoots", shot.balls[0].leg.speedX === ballMost, JSON.stringify(shot.balls[0].leg));

    const meeting = (slots: [number, number], dashing = false) => {
        const match = matchOf([0, 2], [1, 3], legOf(960, 800));
        return play(match, goAt, goAt + 400, (now) => ({ [slots[0]]: { x: 900 + Math.min(60, (now - goAt) / 2), y: 300, dashing }, [slots[1]]: { x: 980, y: 300 } }));
    };
    const [mates, rivals, dashed] = [meeting([0, 2]), meeting([0, 1]), meeting([0, 1], true)];
    const pushOf = (effects: Timed[], slot: number) => effects.filter((effect) => effect.kind === "push" && effect.slot === slot).map((effect) => (effect.kind === "push" ? Math.round(Math.hypot(effect.x, effect.y)) : 0));
    check("teammates pass, rivals bump, and a dash shoves a rival dizzy", !mates.length && pushOf(rivals, 1)[0] === bumpSpeed && pushOf(dashed, 1)[0] === shoveWith && dashed.some((effect) => effect.kind === "stun" && effect.slot === 1), `${mates.length}, ${pushOf(rivals, 1)}, ${pushOf(dashed, 1)}`);

    const block = (now: number): Positions => ({ 1: { x: 1200, y: 540 - Math.max(0, 80 - (now - goAt) / 4) } });
    const [near, far, farthest] = [0, 80, 300].map((late) => {
        const match = matchOf([0], [1], legOf(960, 540, 700));
        play(match, goAt, goAt + 900, (now) => block(now - late), { 0: 66, 1: 66 + late });
        return match.balls[0].leg;
    });
    check("the ball is judged as late as the runners, 100 ms at most, so a block counts where its player saw it", Math.abs(near.at - far.at) <= 4 && Math.abs(near.speedX - far.speedX) <= 8 && near.speedX < 0 && farthest.at > near.at + 30, JSON.stringify([near, far, farthest]));
};

const roundChecks = (check: Check) => {
    const game = gameOf(4);
    const end = goAt + roundFor;
    const next = end + roundBreak;
    const effects = play(game, goAt, next);
    const counts = [...sounds(effects, "count"), ...sounds(effects, "go")].map((sound) => Math.round(sound.at! - next));
    const snaps = effects.filter((effect) => effect.kind === "snap");
    check("a round lasts 14s, shows its result 1.5s, then new teams stand at their starts for 3 2 1 Go", game.round === 2 && game.goAt === next && counts.join() === "-3000,-2000,-1000,0" && snaps.length === 4 && snaps.every((snap) => Math.abs(snap.now - end - revealFor) < 20 && snap.x === game.starts[snap.slot].x), counts.join());
    const [gold] = sounds(effects, "whistle");
    check("the golden seconds are told a second before, once a round", sounds(effects, "whistle").length === 1 && gold.at === end - goldenFor - 1000 && gold.at - gold.now > 130);
    const frozen = (view: GoldenGoalGame, now: number) => GoldenGoal.control(GoldenGoal.view(view, now), 0, now).frozen;
    check("runners stand still until Go and from the final whistle", frozen(game, next - 1) === true && frozen(game, next) === false && frozen(game, next + roundFor) === true && GoldenGoal.view(game, next - 1).endsAt === next && GoldenGoal.view(game, next).endsAt === next + roundFor);
    const named = (now: number) => GoldenGoal.marks(game, now)[0].unnamed;
    check("names are off while the ball rolls", !named(next - 1) && named(next));
    play(game, next, next + (roundFor + roundBreak) * (rounds - 1) + 200);
    check("six rounds, then it is done after the last result", game.round === rounds && game.endedAt !== null && !GoldenGoal.done(game, game.endedAt + revealFor - 1) && GoldenGoal.done(game, game.endedAt + revealFor));

    Object.assign(game, { points: { 0: 4, 1: 4, 2: 1, 3: 0 }, scored: { 0: 1, 1: 0, 2: 1, 3: 0 } });
    const places = GoldenGoal.standings(game);
    const boot = GoldenGoal.award(game);
    check("ranked by points, ties kept, and the Golden Boot counts goals scored yourself", places.map((place) => place.score).join() === "4,4,1,0" && GoldenGoal.resultOf(game, 2) === "1 Point" && boot.title === "Golden Boot" && boot.entries.map((entry) => `${entry.slot} ${entry.text}`).join() === "0 1 Goal,2 1 Goal");
};

const pageChecks = (check: Check) => {
    const game = matchOf([0], [1], legOf(960, 540));
    game.seen = { 0: 60, 1: 140 };
    const view = GoldenGoal.view(game, goAt);
    const own = (now: number): Point => ({ x: 800 + ((now - goAt) / 1000) * speed, y: 540 });
    let [closest, leap, kickedAt] = [Infinity, 0, 0];
    let last: Point | null = null;
    for (let now = goAt; now < goAt + 400; now += frame) {
        if (now > goAt + 260) {
            game.balls[0].judgedTo = Math.max(game.balls[0].judgedTo, now - 100 - frame);
            play(game, now - 100, now - 99, (time) => ({ 0: { ...own(time) } }));
        }
        const ball = seeBall(now > goAt + 260 ? GoldenGoal.view(game, now) : view, { now, you: 0, positions: { 0: own(now) } }, 0);
        closest = Math.min(closest, ball.x - own(now).x);
        if (!kickedAt && ball.speedX > 0) kickedAt = now - goAt;
        if (last && kickedAt) leap = Math.max(leap, Math.abs(ball.x - last.x));
        last = ball;
    }
    const meets = ((160 - touchReach) / speed) * 1000;
    check("your own kick shows at once on your page, the ball never inside your runner", kickedAt > 0 && Math.abs(kickedAt - meets) < frame * 1.5 && closest > touchReach - 0.5 && leap < 40, `kicked after ${kickedAt.toFixed(0)} ms, ${closest.toFixed(1)} px away, ${leap.toFixed(0)} px in a frame`);

    const rolls = matchOf([0], [1], legOf(960, 540, 600));
    rolls.seen = { 0: 60, 1: 140 };
    const beside = [0, 1].map((rival) => {
        let x = 0;
        for (let now = goAt; now < goAt + 901; now += frame) x = seeBall({ ...GoldenGoal.view(rolls, now), round: rival, goAt: goAt - rival }, { now, you: rival ? 0 : undefined, positions: rival ? { 0: { x: 300, y: 300 }, 1: { x: 1400, y: 900 } } : {} }, 0).x;
        return x;
    });
    const behind = ballAt(rolls.balls[0].leg, open, goAt + 900 - 140).x;
    check("beside a rival the ball is drawn as late as they are", Math.abs(beside[1] - behind) < 4 && beside[0] > behind + 20, `${beside.map((x) => x.toFixed(0)).join(" and ")}, 140 ms late is ${behind.toFixed(0)}`);
};

const netChecks = (check: Check, fakeContext: () => FakeContext) => {
    const shot = matchOf([0], [1], legOf(1500, 540, 1200));
    const spots = { 0: { x: 1000, y: 300 }, 1: { x: 1700, y: 640 } };
    const blinks = [...Array(90).keys()].filter((step) => {
        const now = goAt + step * frame;
        GoldenGoal.tick(shot, now, spots, { 0: 60, 1: 140 }, []);
        const context = fakeContext();
        let seen = false;
        const createRadialGradient = (...[, , , , , reach]: number[]) => {
            seen ||= reach === ballRadius && context.globalAlpha !== 0;
            return { addColorStop: () => {} };
        };
        Object.assign(context, { createRadialGradient, globalAlpha: 1 });
        GoldenGoal.draw(context, GoldenGoal.view(shot, now), { now, you: 0, positions: spots });
        return !seen;
    });
    check("the ball is seen all the way into the net, however late a page draws it", shot.goal !== null && !blinks.length, `${blinks.length} of 90 frames without it`);
};

const wholeGame = (count: number, seed: number, fakeContext?: () => FakeContext) => {
    const game = gameOf(count, seed);
    const faults: string[] = [];
    const reported: Positions = {};
    const dashed: { [slot: number]: number } = {};
    const goals: { team: number; golden: boolean }[] = [];
    let [now, positions, size, deepest]: [number, Positions, number, number] = [goAt, {}, 0, 0];
    const bots = game.slots.map((slot) =>
        botOf(slot, seed, (message) => {
            if (message.dash) dashed[slot] = now + 300;
            reported[slot] = { x: Number(message.x), y: Number(message.y), dashing: now < (dashed[slot] ?? 0) };
        }),
    );
    for (let tick = 0; tick < 12000 && !GoldenGoal.done(game, now); tick++, now = goAt + tick * frame) {
        const view = GoldenGoal.view(game, now);
        for (const [slot, bot] of bots.entries()) bot.step((page) => GoldenGoal.bot(view, page), GoldenGoal.control(view, slot, now), positions, now);
        positions = { ...reported };
        const effects: Effect[] = [];
        const scored = game.goal;
        GoldenGoal.tick(game, now, positions, {}, effects);
        for (const effect of effects) if (effect.kind === "snap" || effect.kind === "push" || effect.kind === "stun") bots[effect.slot].effect(effect, now);
        if (game.goal && game.goal !== scored) goals.push(game.goal);
        for (const { leg, judgedTo } of game.balls) {
            const ball = ballAt(leg, game.mouths, now);
            if (game.endedAt === null && ball.into === undefined && leg.at < judgedTo) for (const spot of Object.values(positions)) deepest = Math.max(deepest, touchReach - Math.hypot(ball.x - spot!.x, ball.y - spot!.y));
        }
        if (!fakeContext || tick % 6) continue;
        try {
            const sent = GoldenGoal.view(game, now);
            size = Math.max(size, JSON.stringify(sent).length);
            if (!survivesJson(sent)) faults.push(`view at ${now.toFixed(0)}`);
            for (const you of [0, count - 1, undefined]) GoldenGoal.draw(fakeContext(), sent, { now: now + 16, positions, you, players: game.slots.map((slot) => ({ slot, name: names[slot] })) });
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
            break;
        }
    }
    return { game, goals, faults, size, deepest, seconds: (now - goAt) / 1000 };
};

const botChecks = (check: Check, fakeContext: () => FakeContext) => {
    for (const count of [2, 10]) {
        const { game, faults, size, seconds } = wholeGame(count, 3, fakeContext);
        check(`a whole game with ${count} players draws on every page and ends after 108s`, !faults.length && game.round === rounds && Math.abs(seconds - (roundFor * rounds + roundBreak * (rounds - 1) + revealFor) / 1000) < 0.1 && size < 1000, faults.length ? faults.slice(0, 2).join("; ") : `${seconds.toFixed(1)}s, largest view ${size} bytes`);
    }
    for (const count of [2, 6, 10]) {
        const games = Array.from({ length: 10 }, (_, seed) => wholeGame(count, seed + 1));
        const goals = games.flatMap((played) => played.goals);
        const blue = goals.filter((goal) => goal.team === 0).length / goals.length;
        const points = games.flatMap(({ game }) => Object.values(game.points));
        const average = goals.length / (10 * rounds);
        check(
            `10 games of ${count} bots: 2 to 5 goals a round for each ball, neither side favoured, nobody stuck at 0, the ball never inside anyone`,
            average >= 2 && average <= (count < twoFrom ? 5 : 10) && blue > 0.35 && blue < 0.65 && points.filter((value) => !value).length <= points.length / 10 && new Set(points).size >= 6 && Math.max(...games.map((played) => played.deepest)) < 5,
            `${average.toFixed(1)} goals a round, ${Math.round(blue * 100)}% blue, ${Math.min(...points)} to ${Math.max(...points)} points, deepest ${Math.max(...games.map((played) => played.deepest)).toFixed(1)} px`,
        );
    }
};

export async function run({ check, fakeContext }: Harness) {
    teamChecks(check);
    ballChecks(check);
    kickChecks(check);
    scoreChecks(check);
    secondChecks(check);
    runnerChecks(check);
    roundChecks(check);
    pageChecks(check);
    netChecks(check, fakeContext);
    botChecks(check, fakeContext);
}

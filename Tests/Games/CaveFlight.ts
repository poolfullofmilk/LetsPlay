// Cave Flight, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import CaveFlight, {
    type Cave,
    type CaveFlightGame,
    type Flap,
    breakFor,
    caveOf,
    edgesAt,
    exitAt,
    flapped,
    grace,
    gravity,
    heightAt,
    lift,
    openUntil,
    restFor,
    roundFor,
    rounds,
    showFor,
    togetherFor,
    touches,
    travelled,
} from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CaveFlight.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed = 1): CaveFlightGame => CaveFlight.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const clickAt = (game: CaveFlightGame, slot: number, now: number, lag = 0) => CaveFlight.click(game, slot, { kind: "click", x: 960, y: 540, lag }, now, []);

// Ticks The Host At 60 Hz, Players Acting First
const simulate = (game: CaveFlightGame, from: number, to: number, act: (now: number) => void = () => {}) => {
    const effects: (Effect & { now: number })[] = [];
    let now = from;
    for (; now < to && !CaveFlight.done(game, now); now += frame) {
        act(now);
        const pushed: Effect[] = [];
        CaveFlight.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
    }
    return { effects, now };
};

// The Bot's Own Flying, Its Hand Steady At 0.5
const steady = (game: CaveFlightGame, slot: number, now: number, lag = 0) => {
    if (CaveFlight.bot(CaveFlight.view(game, now), { slot, now, at: { x: 960, y: 540 }, positions: {}, luck: () => 0.5 })?.click) clickAt(game, slot, now + lag, lag);
};

// Every State A Flap Each 100 Ms Can Reach
const waysThrough = (cave: Cave) => {
    let states = new Map([["start", { height: 540, speed: -lift }]]);
    for (let time = 0; time < roundFor && states.size; time += 25) {
        const next: typeof states = new Map();
        for (const state of states.values()) {
            for (const flap of time % 100 ? [false] : [false, true]) {
                let { height } = state;
                let speed = flap ? -lift : state.speed;
                height += speed * 0.025 + (gravity / 2) * 0.025 ** 2;
                speed += gravity * 0.025;
                if (!touches(cave, travelled(time + 25), height)) next.set(`${Math.round(height / 6)} ${Math.round(speed / 60)}`, { height, speed });
            }
        }
        states = next;
    }
    return states.size;
};

const flightChecks = (check: Check) => {
    const flaps: Flap[] = [[0, 540]];
    const heights = slotsOf(600).map((time) => heightAt(flaps, time));
    const top = Math.min(...heights);
    const early = flapped(flaps, restFor - 1);
    const second = flapped(flaps, 400);
    const many = slotsOf(20).reduce((list, index) => flapped(list, index * 200), flaps);
    check(
        "a flap rises 80 px in 0.26 s, the next 100 ms later at least from where the flyer is, the last six kept",
        Math.round(540 - top) === 80 && heights.indexOf(top) === 258 && early === flaps && second.length === 2 && second[1][1] === Math.round(heightAt(flaps, 400)) && heightAt(second, 300) === heightAt(flaps, 300) && many.length === 6,
        `${(540 - top).toFixed(1)} px at ${heights.indexOf(top)} ms`,
    );
    const pace = (time: number) => (travelled(time + 1) - travelled(time)) * 1000;
    check("the cave comes at 380 px/s at go and 636 by its end, 16 s later", Math.round(pace(0)) === 380 && Math.round(pace(roundFor)) === 636 && roundFor === 16000 && travelled(-500) === 0);
};

const caveChecks = (check: Check) => {
    const faults: string[] = [];
    let steadyThrough = 0;
    let searched = 0;
    for (let seed = 1; seed <= 60; seed++) {
        for (let round = 1; round <= rounds; round++) {
            const cave = caveOf(seeded(seed), round);
            for (let x = -600; x < exitAt; x += 20) {
                const [top, bottom] = edgesAt(cave, x);
                if (top < 90 || bottom > 990 || bottom - top < 110) faults.push(`seed ${seed} round ${round} at ${x}: ${top.toFixed(0)} to ${bottom.toFixed(0)}`);
                if (x < openUntil - 100 && bottom - top < 400) faults.push(`seed ${seed} tight at ${x}`);
            }
            const game = gameOf(2, seed);
            Object.assign(game, { cave, round });
            game.away = new Set([1]);
            // Alone In It, So Only Rock Ends The Round
            for (let now = goAt; game.out[0] === undefined && now < goAt + roundFor; now += frame) {
                steady(game, 0, now);
                game.out[1] = undefined;
                CaveFlight.tick(game, now, {}, {}, []);
                game.endedAt = null;
            }
            if (game.out[0] === undefined) steadyThrough++;
            else {
                searched++;
                if (!waysThrough(cave)) faults.push(`seed ${seed} round ${round} has no way through`);
            }
        }
    }
    check("every cave can be flown to its end, open for its first 900 px and always on the board", !faults.length && steadyThrough > searched * 5, faults.slice(0, 3).join("; ") || `a steady bot flies ${steadyThrough} of ${steadyThrough + searched}, a way found through the rest`);

    const roomOf = (cave: Cave, from: number, to: number) => {
        const gaps: number[] = [];
        for (let x = from; x < to; x += 10) gaps.push(edgesAt(cave, x)[1] - edgesAt(cave, x)[0]);
        return gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    };
    const caves = slotsOf(30).map((seed) => caveOf(seeded(seed + 1), 1));
    const third = exitAt / 3;
    const tighter = caves.every((cave) => roomOf(cave, 0, third) > roomOf(cave, third * 2, exitAt) + 80);
    const busier = caves.every((cave) => cave.spikes.filter(([x]) => x < third).length < cave.spikes.filter(([x]) => x > third * 2).length);
    const harder = caves.every((cave, seed) => roomOf(cave, 0, exitAt) > roomOf(caveOf(seeded(seed + 1), 3), 0, exitAt));
    check("a cave narrows and fills with spikes toward its end, a later round's tighter still, the same from the same seed", tighter && busier && harder && isDeepStrictEqual(caveOf(seeded(9), 2), caveOf(seeded(9), 2)));
};

const fairChecks = (check: Check) => {
    // The Same Hands, One 150 Ms Behind
    const game = gameOf(2, 7);
    const late: number[] = [];
    simulate(game, goAt, goAt + 8000, (now) => {
        while (late.length && now - late[0] >= 149) clickAt(game, 1, now, now - late.shift()!);
        const before = game.flaps[0].length;
        const last = game.flaps[0].at(-1);
        if (now < goAt + 6000) steady(game, 0, now);
        if (game.flaps[0].length !== before || game.flaps[0].at(-1) !== last) late.push(now);
    });
    check("the same clicks fly the same way whatever the lag, crashing in the same moment", isDeepStrictEqual(game.flaps[0], game.flaps[1]) && game.beats[1] > 8 && game.out[0] === game.out[1] && game.out[0]! > goAt + 6000 && game.winner === null, `${game.beats[1]} flaps, out ${game.out[0]! - goAt} and ${game.out[1]! - goAt}`);

    // Nobody Flaps, So Both Fall To The Floor
    const falling = gameOf(2, 3);
    let hitAt = 0;
    for (let time = 0; !hitAt; time += 1) if (touches(falling.cave, travelled(time), heightAt([[0, 540]], time))) hitAt = time;
    simulate(falling, goAt, goAt + hitAt + grace - frame);
    const waited = falling.out[0] === undefined;
    clickAt(falling, 0, goAt + hitAt + grace - frame, 150);
    simulate(falling, goAt + hitAt + grace - frame, goAt + hitAt + grace + frame * 2);
    check("a crash waits 150 ms for clicks on their way, a far friend's flap seen in time saves them", waited && falling.out[0] === undefined && falling.out[1] !== undefined && Math.abs(falling.out[1]! - goAt - hitAt) <= frame, `floor at ${hitAt} ms, out at ${falling.out[1]! - goAt}`);

    const quiet = gameOf(2, 3);
    clickAt(quiet, 0, goAt - 10);
    clickAt(quiet, 0, goAt + 50);
    check("a click before go or within 100 ms of the last flap is nothing", quiet.flaps[0].length === 1 && quiet.beats[0] === 0);
};

const roundChecks = (check: Check) => {
    // 0 Flies, 1 And 2 Fall, 3 Is Away
    const game = gameOf(4, 5);
    game.away = new Set([3]);
    const { effects } = simulate(game, goAt, goAt + 2000, (now) => steady(game, 0, now));
    const named = (name: string) => effects.filter((effect) => effect.kind === "sound" && effect.name === name);
    const counts = effects.flatMap((effect) => (effect.kind === "sound" && (effect.name === "count" || effect.name === "go") ? [Math.round(effect.at! - effect.now)] : []));
    check(
        "two who crash together take nothing from each other, whoever is left gets a point each and the round, an Away player is out silently for nothing",
        game.points[0] === 2 && !game.points[1] && !game.points[2] && !game.points[3] && game.winner === 0 && game.endedAt !== null && named("boom").map((effect) => effect.slot).join() === "1,2" && named("out").length === 1 && named("finish").length === 1,
        JSON.stringify(game.points),
    );
    // Nobody Flaps, One Starting Lower, So One Lands First
    const closeCall = (height: number) => {
        const close = gameOf(2, 5);
        close.flaps[1] = [[0, height]];
        const crashed = close.out;
        simulate(close, goAt, goAt + 4000, () => {});
        return { points: close.points, apart: (crashed[0] ?? Infinity) - crashed[1]! };
    };
    const near = closeCall(700);
    check("crashes closer together than rivals are drawn late tie, so nobody outlasts someone they saw go on", near.apart > 80 && near.apart < togetherFor(2) && !near.points[0] && !near.points[1] && togetherFor(10) === 540, JSON.stringify(near));
    check("a count and go are heard together before the next round, 4.5 s after the last", counts.length === 4 && counts[3] === breakFor && breakFor === 4500, counts.join());
    const first = game.cave;
    const endedAt = game.endedAt!;
    simulate(game, goAt + 2000, endedAt + showFor + frame * 2);
    const view = CaveFlight.view(game, endedAt + showFor + frame * 2);
    check("the next round brings a fresh cave with everyone back in the middle", game.round === 2 && game.goAt === endedAt + breakFor && !isDeepStrictEqual(first, game.cave) && Object.keys(view.out).length === 0 && slotsOf(4).every((slot) => isDeepStrictEqual(view.flaps[slot], [[0, 540]])) && view.endsAt === game.goAt);

    // Everyone Left But One
    const alone = gameOf(3, 6);
    alone.slots = [2];
    const { now } = simulate(alone, goAt, goAt + 60000);
    check("leavers are waited for by nobody, the last one left ends it", CaveFlight.done(alone, now) && now < goAt + 15000 && CaveFlight.standings(alone).length === 1, `${((now - goAt) / 1000).toFixed(1)} s`);

    const ranked = gameOf(3, 6);
    Object.assign(ranked.points, { 0: 4, 1: 1, 2: 0 });
    Object.assign(ranked.beats, { 0: 80, 1: 1, 2: 0 });
    const award = CaveFlight.award(ranked);
    check("ranked by rivals outlasted, the most flaps feed Hummingbird", CaveFlight.standings(ranked).map((standing) => standing.score).join() === "4,1,0" && CaveFlight.resultOf(ranked, 0) === "4 Outlasted" && CaveFlight.scoreOf(CaveFlight.view(ranked, goAt), 0) === "4" && award.entries.map((entry) => `${entry.slot} ${entry.text}`).join() === "0 80 Flaps,1 1 Flap");
};

// Bots Play A Whole Game, Every Page Drawn
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 20 + count);
    const faults: string[] = [];
    const survived: number[] = [];
    let largest = 0;
    let round = 0;
    const hands = slotsOf(count).map((slot) => botOf(slot, 3, (message) => message.kind === "click" && clickAt(game, slot, time, 16)));
    let time = goAt;
    const { now } = simulate(game, goAt, goAt + 90000, (now) => {
        time = now;
        game.away = new Set(count > 2 && now > goAt + 30000 && now < goAt + 34000 ? [count - 1] : []);
        const view = CaveFlight.view(game, now);
        for (const slot of slotsOf(count)) hands[slot].step((page) => CaveFlight.bot(view, page), CaveFlight.control(), {}, now);
        if (game.endedAt !== null && round < game.round) {
            round = game.round;
            survived.push((game.endedAt - game.goAt) / 1000);
        }
        if (Math.round(now / frame) % 6) return;
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, 11]) {
            try {
                CaveFlight.draw(fakeContext(), view, { now, you, clickedAt: now - 50 });
            } catch (error) {
                faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
            }
        }
    });
    check(`a whole game of bots with ${count} players runs, views and draws on every page`, !faults.length && CaveFlight.done(game, now) && survived.length === rounds && survived.every((seconds) => seconds > 2.5 && seconds < 16.5) && largest < 8000 && CaveFlight.award(game).entries.length > 0, faults.length ? [...new Set(faults)].join("; ") : `rounds of ${survived.map((seconds) => seconds.toFixed(1)).join(", ")} s, view ${largest} bytes`);
};

export async function run({ check, fakeContext }: Harness) {
    flightChecks(check);
    caveChecks(check);
    fairChecks(check);
    roundChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

// Beat Drop, Every Rule On A Simulated Host Clock
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, SoundEffect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import BeatDrop, { type BeatDropGame, barSteps, bars, beatFrom, beatTo, doubleFrom, goodWithin, grace, noteAt, perfectWithin, songOf, soundLead } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/BeatDrop.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

const frame = 1000 / 60;
const goAt = 4000;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed = 1): BeatDropGame => BeatDrop.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));

const clickAt = (game: BeatDropGame, slot: number, now: number, lag = 0) => {
    const effects: Effect[] = [];
    BeatDrop.click(game, slot, { kind: "click", x: 960, y: 540, lag }, now, effects);
    return effects;
};

// Ticks The Host At 60 Hz, Players Acting First
const simulate = (game: BeatDropGame, from: number, to: number, act: (now: number) => void = () => {}) => {
    const effects: (Effect & { now: number })[] = [];
    let now = from;
    for (; now < to && !BeatDrop.done(game, now); now += frame) {
        act(now);
        const pushed: Effect[] = [];
        BeatDrop.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
    }
    return { effects, now };
};

const songChecks = (check: Check) => {
    const faults: string[] = [];
    const lengths: number[] = [];
    const counts: number[] = [];
    for (let seed = 1; seed <= 100; seed++) {
        const { beat, notes } = songOf(seeded(seed));
        const steps = notes.map(([step]) => step);
        if (beat < beatFrom || beat > beatTo || notes.some(([, pad]) => pad < 0 || pad > 4)) faults.push(`seed ${seed} beat or pad`);
        if (steps.some((step, index) => index > 0 && step <= steps[index - 1]) || steps[0] < barSteps || steps.at(-1)! >= bars * barSteps) faults.push(`seed ${seed} order`);
        if (notes.some(([step, pad], index) => index > 0 && pad === notes[index - 1][1] && Math.floor(step / barSteps) === Math.floor(notes[index - 1][0] / barSteps))) faults.push(`seed ${seed} one pad twice running`);
        // Each Part's First Bar Four Times, Notes Growing
        const barOf = (bar: number) => notes.filter(([step]) => Math.floor(step / barSteps) === bar).map(([step, pad]) => `${step % barSteps} ${pad}`).join();
        const parts = [1, 9, 17].map((first) => slotsOf(8).map((bar) => barOf(first + bar)));
        if (parts.some((part) => new Set([0, 2, 4, 6].map((bar) => part[bar])).size !== 1 || part[1] !== part[5])) faults.push(`seed ${seed} no tune`);
        const sizes = parts.map((part) => part.join().split(",").length);
        if (sizes[0] >= sizes[1] || sizes[0] >= sizes[2]) faults.push(`seed ${seed} notes ${sizes.join()}`);
        const onBeat = notes.filter(([step]) => step < 9 * barSteps).every(([step]) => step % 2 === 0);
        if (!onBeat) faults.push(`seed ${seed} off beat early`);
        lengths.push((BeatDrop.start([0, 1], seeded(seed), 0).endsAt) / 1000);
        counts.push(notes.length);
    }
    check(
        "a song is 120 to 130 beats a minute and 46 to 51 s, on the beat first, each part a tune whose first bar keeps coming back",
        !faults.length && 60000 / beatTo === 120 && Math.round(60000 / beatFrom) === 130 && Math.min(...lengths) > 46 && Math.max(...lengths) < 51 && isDeepStrictEqual(songOf(seeded(5)), songOf(seeded(5))),
        faults.slice(0, 3).join("; ") || `${Math.min(...counts)} to ${Math.max(...counts)} notes, ${Math.min(...lengths).toFixed(1)} to ${Math.max(...lengths).toFixed(1)} s`,
    );
    const closest = Math.min(...slotsOf(100).flatMap((seed) => songOf(seeded(seed)).notes.map(([step], index, notes) => (index ? step - notes[index - 1][0] : Infinity))));
    check("notes are a beat apart at least, so one click never meets two", closest === 2 && goodWithin * 2 < beatFrom, `${goodWithin * 2} ms of window, ${(beatFrom * closest) / 2} ms apart at least`);
};

const hitChecks = (check: Check) => {
    const verdictAt = (off: number) => {
        const game = gameOf(2);
        clickAt(game, 0, noteAt(game, 0) + off);
        return `${game.last[0]!.verdict} ${game.points[0]} ${game.combos[0]}`;
    };
    const verdicts = [0, perfectWithin, -perfectWithin, perfectWithin + 1, -goodWithin, goodWithin + 1].map(verdictAt);
    check("within 75 ms either side is perfect for 2, within 150 ms good for 1", verdicts.join() === "perfect 2 1,perfect 2 1,perfect 2 1,good 1 1,good 1 1,wild 0 0", verdicts.join());

    const running = gameOf(2);
    const gains = slotsOf(doubleFrom + 1).map((note) => {
        const before = running.points[0];
        clickAt(running, 0, noteAt(running, note) + (note % 2) * 80);
        return running.points[0] - before;
    });
    const held = running.points[0];
    const sounds = clickAt(running, 0, noteAt(running, doubleFrom) + goodWithin + 5);
    const wild = running.points[0] === held - 1 && running.combos[0] === 0 && running.last[0]!.verdict === "wild" && running.last[0]!.note === doubleFrom && isDeepStrictEqual(sounds, [{ kind: "sound", name: "miss", slot: 0 }]);
    const empty = gameOf(2);
    clickAt(empty, 0, goAt + 500);
    clickAt(empty, 0, goAt - 100);
    check("the tenth hit in a row and every one after pays double", gains.join() === "2,1,2,1,2,1,2,1,2,2,4", gains.join());
    check("a click far from any note costs a point and the combo, never below 0", wild && empty.points[0] === 0 && empty.last[0]!.at === goAt + 500);

    // One Hit A Note
    const twice = gameOf(2);
    clickAt(twice, 0, noteAt(twice, 0) - 20);
    clickAt(twice, 0, noteAt(twice, 0) + 20);
    check("a note is hit once, a second click on it is wild", twice.points[0] === 1 && twice.combos[0] === 0 && twice.next[0] === 1);
};

const lagChecks = (check: Check) => {
    // The Same Click, One 150 Ms On Its Way
    const game = gameOf(2);
    const seen = noteAt(game, 0) + 40;
    clickAt(game, 0, seen, 0);
    simulate(game, seen, seen + 149);
    const waiting = game.last[1] === undefined;
    clickAt(game, 1, seen + 150, 150);
    check("a click counts when it was seen, the host waiting 150 ms before a note is missed", waiting && isDeepStrictEqual(game.last[0], game.last[1]) && game.points[1] === 2);

    const missing = gameOf(2);
    const over = noteAt(missing, 0) + goodWithin + grace;
    simulate(missing, goAt, over - frame / 2);
    const early = missing.last[0] === undefined;
    simulate(missing, over + 1, over + 2);
    check("a note let go is a miss once no click for it can come, and costs no point", early && missing.last[0]?.verdict === "miss" && missing.last[0].note === 0 && missing.points[0] === 0);

    // Miss The Fourth, Hit The Fifth At Once
    const order = gameOf(2);
    for (const note of [0, 1, 2]) clickAt(order, 0, noteAt(order, note));
    const fifth = noteAt(order, 4);
    clickAt(order, 0, fifth);
    simulate(order, fifth, fifth + 150);
    check("a hit settles every note before it, so an old miss never ends a new combo", order.combos[0] === 1 && order.longest[0] === 3 && order.next[0] === 5 && order.points[0] === 8, `${order.combos[0]} in a row, ${order.points[0]} points`);
};

const soundChecks = (check: Check) => {
    const game = gameOf(2, 4);
    const { effects } = simulate(game, goAt, goAt + 60000);
    const sounds = effects.filter((effect): effect is SoundEffect & { now: number } => effect.kind === "sound");
    const source = readFileSync(new URL("../../LetsPlay.Desktop/Scripts/Sound.ts", import.meta.url), "utf8");
    const unknown = [...new Set(sounds.map((sound) => sound.name))].filter((name) => !source.includes(`    ${name}: [`));
    const ahead = sounds.filter((sound) => sound.at! > goAt + soundLead).map((sound) => sound.at! - sound.now);
    const named = (name: string) => sounds.filter((sound) => sound.name.startsWith(name)).length;
    const tuned = game.notes.every(([step, pad], note) => sounds.some((sound) => sound.name === `pad${pad}` && sound.at === Math.round(noteAt(game, note)) && step > 0));
    check(
        "the drums, the bass and every note go out 300 ms ahead for every page at once, each a tone the sound has, the music resting",
        !unknown.length && tuned && sounds.every((sound) => sound.slot === undefined) && Math.min(...ahead) > soundLead - frame - 1 && named("kick") === bars * 4 + 1 && named("hat") === bars * 4 && named("root") === bars * 2 + 1 && named("pad") === game.notes.length + 1 && BeatDrop.view(game).music === false,
        unknown.join(", ") || `${sounds.length} sounds, ${(Math.min(...ahead)).toFixed(0)} ms ahead at least`,
    );
};

const awayChecks = (check: Check) => {
    const game = gameOf(3, 2);
    for (const note of [0, 1]) clickAt(game, 1, noteAt(game, note));
    game.away = new Set([1]);
    clickAt(game, 1, noteAt(game, 2));
    simulate(game, noteAt(game, 1) + 1, goAt + 12000);
    const still = game.points[1] === 4 && game.combos[1] === 2 && game.last[1]!.verdict === "perfect";
    game.away = new Set();
    const next = game.next[1];
    clickAt(game, 1, noteAt(game, next));
    game.slots = [0, 1];
    simulate(game, goAt + 12000, goAt + 60000);
    const view = BeatDrop.view(game);
    check("an Away player misses nothing and scores nothing, then plays on, and a leaver is gone from the view", still && noteAt(game, next) > goAt + 11900 && game.points[1] === 6 && Object.keys(view.points).join() === "0,1" && BeatDrop.standings(game).length === 2, `${game.points[1]} points`);
};

// One Seat Its Bot, Another Clicking All The Time
const spamChecks = (check: Check) => {
    const results = [125, 160, 240].map((every) => {
        const scores = slotsOf(6).map((seed) => {
            const game = gameOf(2, seed + 1);
            let now = goAt;
            const hand = botOf(0, seed, (message) => message.kind === "click" && clickAt(game, 0, now, 16));
            let spamAt = goAt;
            simulate(game, goAt, goAt + 60000, (time) => {
                now = time;
                const view = BeatDrop.view(game);
                hand.step((page) => BeatDrop.bot(view, page), BeatDrop.control(), {}, now);
                if (now >= spamAt) {
                    clickAt(game, 1, now);
                    spamAt += every;
                }
            });
            return [game.points[0], game.points[1]];
        });
        return { every, bot: Math.min(...scores.map(([bot]) => bot)), spam: Math.max(...scores.map(([, spam]) => spam)) };
    });
    check("clicking all the time loses to a bot by far", results.every(({ bot, spam }) => spam < bot / 2), results.map(({ every, bot, spam }) => `every ${every} ms ${spam} against ${bot}`).join("; "));
};

const rankChecks = (check: Check) => {
    const game = gameOf(3);
    Object.assign(game.points, { 0: 120, 1: 1, 2: 0 });
    Object.assign(game.longest, { 0: 31, 1: 4, 2: 5 });
    const award = BeatDrop.award(game);
    check("ranked by points, the longest run of 5 or more feeds Metronome", BeatDrop.standings(game).map((standing) => standing.score).join() === "120,1,0" && BeatDrop.resultOf(game, 0) === "120 Points" && BeatDrop.resultOf(game, 1) === "1 Point" && BeatDrop.scoreOf(BeatDrop.view(game), 0) === "120" && award.entries.map((entry) => `${entry.slot} ${entry.text}`).join() === "0 31 in a Row,2 5 in a Row");
};

// Bots Play A Whole Game, Every Page Drawn
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 10 + count);
    const faults: string[] = [];
    let largest = 0;
    let time = goAt;
    const hands = slotsOf(count).map((slot) => botOf(slot, 5, (message) => message.kind === "click" && clickAt(game, slot, time, 16)));
    const { now } = simulate(game, goAt, goAt + 60000, (now) => {
        time = now;
        const view = BeatDrop.view(game);
        for (const slot of slotsOf(count)) hands[slot].step((page) => BeatDrop.bot(view, page), BeatDrop.control(), {}, now);
        if (Math.round(now / frame) % 6) return;
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, 11]) {
            try {
                BeatDrop.draw(fakeContext(), view, { now, you, clickedAt: now - 50 });
            } catch (error) {
                faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
            }
        }
    });
    const points = slotsOf(count).map((slot) => game.points[slot]);
    // Every Note Perfect
    const most = game.notes.length * 4 - (doubleFrom - 1) * 2;
    check(`a whole game of bots with ${count} players runs, views and draws on every page, good yet far from perfect`, !faults.length && BeatDrop.done(game, now) && largest < 8000 && points.every((score) => score > most * 0.25 && score < most * 0.85), faults.length ? [...new Set(faults)].join("; ") : `${Math.min(...points)} to ${Math.max(...points)} of ${most} points, view ${largest} bytes`);
};

export async function run({ check, fakeContext }: Harness) {
    songChecks(check);
    hitChecks(check);
    lagChecks(check);
    soundChecks(check);
    awayChecks(check);
    spamChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

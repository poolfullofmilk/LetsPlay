import { isDeepStrictEqual } from "node:util";
import type { Harness } from "../games.ts";
import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import QuickDraw, { type QuickDrawGame, type QuickDrawView, clickFor, fakeClear, fakeFor, fakeFrom, grace, guessUnder, lampRadius, lampY, pointsOf, resultFor, rounds, signalLead, waitFrom, waitTo } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/QuickDraw.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { keepOut } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { pointerSize, ringGap } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 5000;

const fresh = (count = 3, seed = 1): QuickDrawGame => QuickDraw.start([...Array(count).keys()], seeded(seed), goAt);

const tick = (game: QuickDrawGame, now: number) => {
    const effects: Effect[] = [];
    QuickDraw.tick(game, now, {}, {}, effects);
    return effects;
};

const simulate = (game: QuickDrawGame, from: number, to: number) => {
    const effects: Effect[] = [];
    for (let index = 0; from + index * frame < to; index++) effects.push(...tick(game, from + index * frame));
    return effects;
};

const click = (game: QuickDrawGame, slot: number, now: number, lag = 0) => {
    const effects: Effect[] = [];
    QuickDraw.click(game, slot, { kind: "click", x: 960, y: 540, lag }, now, effects);
    return effects;
};

const numbersIn = (value: unknown): number[] => (typeof value === "number" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(numbersIn) : []);

const lampFor = (view: QuickDrawView, you: number | undefined, now: number) => {
    const texts: string[] = [];
    const alphas: number[] = [];
    const target: { [name: string | symbol]: unknown } = { measureText: (text: unknown) => ({ width: String(text).length * 12 }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), createLinearGradient: () => ({ addColorStop: () => {} }), createRadialGradient: () => ({ addColorStop: () => {} }), globalAlpha: 1 };
    const context = new Proxy(target, {
        get: (object, name) => (name in object ? object[name] : name === "fillText" ? (text: string, x: number, y: number) => y === 540 && object.globalAlpha !== 0 && (texts.push(text), alphas.push(Number(object.globalAlpha))) : () => {}),
        set: (object, name, value) => ((object[name] = value), true),
    }) as unknown as CanvasRenderingContext2D;
    QuickDraw.draw(context, view, { now, you, players: [0, 1, 2].map((slot) => ({ slot, name: `Player ${slot}` })) });
    return texts[alphas.indexOf(Math.max(...alphas))];
};

export async function run({ check, fakeContext }: Harness) {
    const lamped = fresh(2, 90);
    const walls = QuickDraw.control().walls ?? [];
    const edge = keepOut({ x: 960, y: lampY + 30 }, pointerSize, walls);
    simulate(lamped, goAt, lamped.signalAt + 200);
    QuickDraw.click(lamped, 0, { kind: "click", ...edge, lag: 0 }, lamped.signalAt + 200, []);
    check("a pointer inside the lamp is drawn and judged on its edge, a click there still counts", walls.length === 1 && walls[0].radius === lampRadius + ringGap && Math.abs(Math.hypot(edge.x - 960, edge.y - lampY) - lampRadius - ringGap - pointerSize) < 0.01 && edge.y > lampY && lamped.reactions[0] === 200, `${edge.x.toFixed(0)}, ${edge.y.toFixed(0)}, reacted ${lamped.reactions[0]} ms`);

    const waits = [...Array(3000).keys()].map((seed) => {
        const game = fresh(2, seed + 1);
        return game.signalAt - game.roundStart;
    });
    const mean = waits.reduce((sum, wait) => sum + wait, 0) / waits.length;
    check("the signal waits a hidden 1.5 to 4.5 s", Math.min(...waits) >= waitFrom && Math.max(...waits) <= waitTo && Math.min(...waits) < waitFrom + 50 && Math.max(...waits) > waitTo - 50 && Math.abs(mean - 3000) < 60, `${Math.min(...waits)} to ${Math.max(...waits)} ms, mean ${mean.toFixed(0)}`);

    const quiet = fresh(3, 2);
    let leaks = 0;
    let announcedAt = 0;
    let sounds: Effect[] = [];
    for (let now = goAt; !announcedAt; now += frame) {
        const effects = tick(quiet, now);
        const view = QuickDraw.view(quiet);
        if (view.signalAt === null && numbersIn(view).includes(quiet.signalAt)) leaks += 1;
        if (view.signalAt !== null) {
            announcedAt = now;
            sounds = effects;
        }
    }
    check("the signal is announced 200 ms ahead, sound and view together, never before", leaks === 0 && announcedAt >= quiet.signalAt - signalLead && announcedAt < quiet.signalAt - signalLead + frame && sounds.length === 1 && sounds[0].kind === "sound" && sounds[0].name === "signal" && sounds[0].at === quiet.signalAt && sounds[0].slot === undefined, `${(quiet.signalAt - announcedAt).toFixed(0)} ms ahead`);

    const signal = quiet.signalAt;
    const hit = click(quiet, 0, signal + 300, 100);
    click(quiet, 1, signal + 500, 150);
    check("a click counts at its arrival minus the clicker's lag, 150 ms at most", quiet.reactions[0] === 200 && quiet.reactions[1] === 350 && hit.length === 1 && hit[0].kind === "sound" && hit[0].name === "shot" && hit[0].slot === 0, JSON.stringify(quiet.reactions));

    const jumpy = fresh(3, 3);
    simulate(jumpy, goAt, jumpy.signalAt - 500);
    const missed = click(jumpy, 2, jumpy.signalAt - 500, 0);
    click(jumpy, 1, jumpy.signalAt + 60, 120);
    simulate(jumpy, jumpy.signalAt - 500, jumpy.signalAt + 300);
    click(jumpy, 2, jumpy.signalAt + 300, 0);
    click(jumpy, 1, jumpy.signalAt + 320, 0);
    const jumpyView = QuickDraw.view(jumpy);
    check("a click before the signal sits you out that round, shown as too soon", jumpy.early.join() === "2,1" && !(2 in jumpy.reactions) && !(1 in jumpy.reactions) && missed[0]?.kind === "sound" && missed[0].name === "miss" && missed[0].slot === 2 && lampFor(jumpyView, 2, jumpy.signalAt - 100) === "Too Soon" && lampFor(jumpyView, 2, jumpy.signalAt + 400) === "Too Soon");

    const starts = [...Array(2000).keys()].map((seed) => fresh(2, seed + 1));
    const tricked = starts.filter((game) => game.fakes.length);
    const twice = tricked.filter((game) => game.fakes.length === 2);
    const misplaced = starts.filter((game) => game.fakes.some((fake, place) => fake < (place ? game.fakes[place - 1] + fakeClear : game.roundStart + fakeFrom) || fake > game.signalAt - fakeClear));
    check("about half the rounds show one or two fakes, clear of each other and of the green", Math.abs(tricked.length / starts.length - 0.5) < 0.05 && twice.length > 100 && !misplaced.length && fakeFor < fakeClear, `${tricked.length} of ${starts.length} with a fake, ${twice.length} with two`);

    const faked = tricked[0];
    const fake = faked.fakes[0];
    const before = simulate(faked, goAt, fake - signalLead - 1);
    const hidden = !QuickDraw.view(faked).fakes.length && !before.some((effect) => effect.kind === "sound");
    const told = simulate(faked, fake - signalLead - 1, fake + 100);
    const shown = QuickDraw.view(faked).fakes[0] === fake && told.some((effect) => effect.kind === "sound" && effect.name === "flip" && effect.at === fake);
    click(faked, 0, fake + 200);
    simulate(faked, fake + 100, faked.signalAt + 200);
    click(faked, 1, faked.signalAt + 200);
    check("a fake is announced like the green, and a click on it is too soon", hidden && shown && faked.early.join() === "0" && faked.reactions[1] === 200);

    const guessing = fresh(2, 9);
    simulate(guessing, goAt, guessing.signalAt + 50);
    click(guessing, 0, guessing.signalAt + guessUnder - 10, 0);
    click(guessing, 1, guessing.signalAt + guessUnder + 10, 0);
    check("a click under 100 ms after the signal is a guess, too soon", guessUnder === 100 && guessing.early.join() === "0" && guessing.reactions[1] === guessUnder + 10, JSON.stringify(guessing.reactions));

    const second = fresh(2, 4);
    simulate(second, goAt, second.signalAt);
    click(second, 0, second.signalAt + 200);
    click(second, 1, second.signalAt + 250);
    simulate(second, second.signalAt, second.signalAt + resultFor + 200);
    const roundTwo = second.round === 2 && second.roundStart >= second.endedAt! + resultFor - 0.001;
    click(second, 0, second.roundStart + 50, 100);
    const ignored = second.early.length === 0 && !(0 in second.reactions);
    click(second, 0, second.roundStart + 200, 100);
    check("a click from before the round began counts for nothing", roundTwo && ignored && second.early.join() === "0");

    const tied = { 0: 180, 1: 250, 2: 250, 3: 400 };
    const plain = { 0: 200, 1: 300, 2: 400, 3: 500 };
    check("the fastest three get 3, 2 and 1, ties share", [0, 1, 2, 3].map((slot) => pointsOf(tied, slot)).join() === "3,2,2,0" && [0, 1, 2, 3].map((slot) => pointsOf(plain, slot)).join() === "3,2,1,0");

    const prompt = fresh(3, 5);
    prompt.away = new Set([2]);
    simulate(prompt, goAt, prompt.signalAt + 100);
    click(prompt, 0, prompt.signalAt + 100);
    click(prompt, 1, prompt.signalAt + 140);
    const notes = simulate(prompt, prompt.signalAt + 140, prompt.signalAt + 140 + frame);
    check("a round ends once everyone present clicked, an away player never holds it up", prompt.endedAt !== null && prompt.endedAt < prompt.signalAt + 140 + frame && prompt.nextAt === prompt.endedAt + resultFor && prompt.totals[0] === 3 && prompt.totals[1] === 2 && notes.some((effect) => effect.kind === "note" && effect.text === `Finished Round 1 Of ${rounds}, Fastest 100ms`), JSON.stringify(prompt.totals));

    const slow = fresh(2, 6);
    simulate(slow, goAt, slow.signalAt + clickFor + grace - frame);
    click(slow, 0, slow.signalAt + clickFor + 100, 150);
    const open = slow.endedAt === null;
    simulate(slow, slow.signalAt + clickFor + grace - frame, slow.signalAt + clickFor + grace + frame);
    const late = fresh(2, 7);
    simulate(late, goAt, late.signalAt + clickFor + 50);
    click(late, 0, late.signalAt + clickFor + 50, 0);
    check("a round waits 1.5 s after the signal, a click still on its way counts, a later one does not", open && slow.reactions[0] === clickFor - 50 && slow.endedAt! >= slow.signalAt + clickFor + grace && !(0 in late.reactions) && late.early.length === 0);

    const restless = fresh(2, 8);
    simulate(restless, goAt, goAt + 1000);
    click(restless, 0, goAt + 1000);
    click(restless, 1, goAt + 1100);
    const effects = simulate(restless, goAt + 1100, restless.signalAt);
    const heldOpen = restless.endedAt === null && effects.some((effect) => effect.kind === "sound" && effect.name === "signal");
    simulate(restless, restless.signalAt, restless.signalAt + frame);
    check("a round where everyone jumped still shows its signal, then ends", heldOpen && restless.endedAt !== null && restless.endedAt < restless.signalAt + frame && Object.values(restless.totals).every((total) => total === 0));

    const party = fresh(3, 9);
    const faults: string[] = [];
    const context = fakeContext();
    let lastRound = 0;
    let roundsSeen = 0;
    let doneAt = 0;
    let now = goAt;
    for (; !doneAt && now < goAt + 120000; now += frame) {
        tick(party, now);
        for (const slot of [0, 1, 2]) if (party.endedAt === null && now >= party.signalAt + 200 + slot * 60 && !(slot in party.reactions)) click(party, slot, now);
        if (party.round !== lastRound) {
            lastRound = party.round;
            roundsSeen += 1;
        }
        if (QuickDraw.done(party, now)) doneAt = now;
        if (Math.round((now - goAt) / frame) % 10) continue;
        const view = QuickDraw.view(party);
        if (!isDeepStrictEqual(view, JSON.parse(JSON.stringify(view)))) faults.push(`view at ${now.toFixed(0)}`);
        try {
            for (const you of [0, 2, 9, undefined]) QuickDraw.draw(context, view, { now, you, players: [0, 1, 2].map((slot) => ({ slot, name: `Player ${slot}` })) });
        } catch (error) {
            faults.push(error instanceof Error ? error.message : String(error));
        }
    }
    const standings = QuickDraw.standings(party);
    check("seven rounds, the fastest scoring most, then done after the last results", roundsSeen === rounds && party.round === rounds && doneAt >= party.endedAt! + resultFor && doneAt < party.endedAt! + resultFor + frame && standings.map((standing) => standing.score).join() === "21,14,7", `${roundsSeen} rounds, ${standings.map((standing) => standing.score).join()}, ${((doneAt - goAt) / 1000).toFixed(1)} s`);
    check("quick draw views survive JSON and draw in every phase", !faults.length && context.calls.count > 0 && QuickDraw.control().mode === "point" && QuickDraw.scoreOf(QuickDraw.view(party), 0) === "21" && QuickDraw.view(party).endsAt === null, [...new Set(faults)].join("; "));

    const lightning = QuickDraw.award(party);
    const best = party.best[0]!;
    const sitter = fresh(2, 10);
    simulate(sitter, goAt, sitter.signalAt - 200);
    click(sitter, 1, sitter.signalAt - 200);
    simulate(sitter, sitter.signalAt - 200, sitter.signalAt + 150);
    click(sitter, 0, sitter.signalAt + 150);
    simulate(sitter, sitter.signalAt + 150, sitter.signalAt + 200);
    const onlyOne = QuickDraw.award(sitter).entries;
    check("lightning goes to the fastest reaction in ms, only to players who reacted", lightning.title === "Lightning" && lightning.lowest && lightning.entries.length === 3 && lightning.entries[0].value === best && best >= 200 && best < 200 + frame && lightning.entries[0].text === `${best}ms` && onlyOne.length === 1 && onlyOne[0].slot === 0, JSON.stringify(lightning.entries));

    const lamp = fresh(3, 11);
    simulate(lamp, goAt, lamp.signalAt);
    const waiting = lampFor(QuickDraw.view(lamp), 0, lamp.signalAt - 50);
    const lit = lampFor(QuickDraw.view(lamp), 0, lamp.signalAt + 400);
    click(lamp, 0, lamp.signalAt + 214);
    const timed = lampFor(QuickDraw.view(lamp), 0, lamp.signalAt + 400);
    simulate(lamp, lamp.signalAt, lamp.signalAt + clickFor + grace + frame);
    const slowPage = lampFor(QuickDraw.view(lamp), 1, lamp.signalAt + clickFor + 300);
    const watcher = lampFor(QuickDraw.view(lamp), 9, lamp.signalAt + clickFor + 300);
    check("the lamp says wait, click, your time or too slow", waiting === "Wait" && lit === "Click" && timed === "214ms" && slowPage === "Too Slow" && watcher === "Click", [waiting, lit, timed, slowPage, watcher].join(", "));
}

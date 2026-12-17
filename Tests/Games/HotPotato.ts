import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import HotPotato, { type HotPotatoGame, type Twist, burstsAhead, coolLeast, flightOf, hastyLife, hopAfter, length, lifeFor, lifeLeast, longestLife, payEvery, potatoesFor, restFor, seatAt, seatReach, signs, staysPay, stickFor, tickAfter, twisted, winPay, yourThrow } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/HotPotato.ts";
import { pictureWords } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Pictures.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { firstAfter, grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { boardWidth, edge, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { type Check, type FakeContext, type Harness, type Timed, frame, goAt, playersOf, slotsOf, sounds, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed: number): HotPotatoGame => HotPotato.start(slotsOf(count), seeded(seed), goAt);
const placeOf = (game: HotPotatoGame, slot: number) => seatAt(game.seats.length, game.seats.indexOf(slot));
const liveOf = (game: HotPotatoGame) => Object.values(game.potatoes).filter((potato) => !potato.settled);
const inOf = (game: HotPotatoGame) => game.slots.filter((slot) => !game.out.includes(slot) && !game.away?.has(slot));

const throwAt = (game: HotPotatoGame, slot: number, to: number, now: number, lag = 0) => {
    const effects: Effect[] = [];
    HotPotato.click(game, slot, { kind: "click", ...placeOf(game, to), lag }, now, effects);
    return effects;
};

const simulate = (game: HotPotatoGame, from: number, to: number, act: (now: number) => void = () => {}) => {
    const effects: Timed[] = [];
    let now = from;
    for (; now < to; now += frame) {
        const pushed: Effect[] = [];
        HotPotato.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        act(now);
        if (HotPotato.done(game, now)) break;
    }
    return { effects, now };
};

const flyFor = flightOf({ thing: "Potato" });
const thingOf = (twist: Twist): string => (twist === "none" ? "Potato" : twisted[twist][0]);

const caught = (count: number, seed: number, lasts = 8000, twist: Twist = "none") => {
    const game = gameOf(count, seed);
    game.things[0] = thingOf(twist);
    game.lights.length = 1;
    simulate(game, goAt, goAt + firstAfter + flightOf({ thing: game.things[0] }));
    const [potato] = liveOf(game);
    potato.burstsAt = potato.litAt + lasts;
    return { game, potato, holder: potato.to, others: game.slots.filter((slot) => slot !== potato.to) };
};

const playersFor = (game: HotPotatoGame, seed: number) => {
    const random = seeded(seed);
    const holds = new Map<string, number>();
    return (now: number) => {
        for (const [id, potato] of Object.entries(game.potatoes)) {
            const key = `${id} ${potato.landAt}`;
            if (potato.settled || now < potato.landAt) continue;
            if (!holds.has(key)) holds.set(key, 600 + random() * 2600);
            const targets = inOf(game).filter((slot) => slot !== potato.to && (slot !== potato.from || inOf(game).length === 2));
            if (now >= potato.landAt + holds.get(key)! && targets.length) throwAt(game, potato.to, targets[Math.floor(random() * targets.length)], now);
        }
    };
};

const seatChecks = (check: Check) => {
    const faults: string[] = [];
    for (let count = 2; count <= 10; count++) {
        const seats = slotsOf(count).map((place) => seatAt(count, place));
        const nearest = Math.min(...seats.flatMap((seat, index) => seats.slice(index + 1).map((other) => apart(seat, other))));
        if (nearest < seatReach * 2 || seats.some(({ x, y }) => x < edge + 60 || x > boardWidth - edge - 60 || y < hudHeight + 130 || y > 1080 - hudHeight - 100)) faults.push(`${count}: ${nearest.toFixed(0)} px`);
    }
    check("everyone's seat on the oval is clear of the bars and 200 px from the next", !faults.length, faults.join("; "));
    check("a hot thing for every two players still in, four at most", [2, 3, 4, 7, 8, 10].map(potatoesFor).join() === "1,1,2,3,4,4" && gameOf(8, 1).lights.length === 4 && gameOf(3, 1).lights.length === 1);
};

const holdChecks = (check: Check) => {
    const { game, potato, holder, others } = caught(4, 3);
    const at = potato.landAt;
    const shown = [0, 499, 500, 1700].map((after) => HotPotato.scoreOf(HotPotato.view(game), holder, at + after)).join();
    check("holding pays a point every 0.5 s, counted on every page without a word from the host", shown === "0,0,1,3" && payEvery === 500, shown);

    const early = throwAt(game, holder, others[0], at + 1010 - grace, grace);
    const wrong = throwAt(game, others[0], others[1], at + 1000);
    const self = throwAt(game, holder, holder, at + 1000);
    const thrown = throwAt(game, holder, others[0], at + 1300, 100);
    check("only the holder throws, to a rival, and lag comes off", early.length === 1 && !wrong.length && !self.length && !thrown.length && potato.to === others[0] && potato.landAt === Math.round(at + 1010 - 2 * grace) + flyFor, `${sounds(early)}, lands ${potato.landAt - at}`);

    const air = throwAt(game, others[0], others[1], potato.landAt - 10);
    const back = throwAt(game, others[0], holder, potato.landAt + 100);
    const on = throwAt(game, others[0], others[1], potato.landAt + 200);
    check("nobody throws one still in the air or straight back, anyone else is fine", !air.length && !back.length && on.length === 1 && potato.to === others[1]);

    const pair = caught(2, 5);
    throwAt(pair.game, pair.holder, pair.others[0], pair.potato.landAt + 300);
    const returned = throwAt(pair.game, pair.others[0], pair.holder, pair.potato.landAt + 300);
    check("with two left it may go straight back", returned.length === 1 && pair.potato.to === pair.holder);

    const mine = caught(4, 9);
    const view = HotPotato.view(mine.game);
    const clickedAt = mine.potato.landAt + 700;
    const guess = yourThrow(view, { you: mine.holder, now: clickedAt + 20, clickedAt, pointer: placeOf(mine.game, mine.others[1]) })[0];
    throwAt(mine.game, mine.holder, mine.others[1], clickedAt + 60, 60);
    check("your own page throws at the click exactly as the host will", guess.to === mine.others[1] && guess.landAt === mine.potato.landAt && guess.thrownAt === mine.potato.thrownAt, `${guess.landAt} and ${mine.potato.landAt}`);
};

const burstChecks = (check: Check) => {
    const { game, potato, holder, others } = caught(4, 7, 6000);
    const bursts = potato.burstsAt;
    let leaks = 0;
    const { effects } = simulate(game, potato.landAt, bursts + grace + frame, (now) => {
        const view = HotPotato.view(game);
        if (now < bursts - lead && JSON.stringify(view).includes(String(bursts))) leaks++;
    });
    const held = Math.floor((bursts - potato.landAt) / payEvery);
    const boom = effects.find((effect) => effect.kind === "sound" && effect.name === "boom");
    check("a burst is told only 150 ms ahead, with its sound", leaks === 0 && boom?.kind === "sound" && boom.at === bursts && boom.now >= bursts - lead, `${leaks} leaks`);
    check("whoever holds it is out and keeps half, everyone else gets 2", game.out.join() === String(holder) && game.points[holder] === Math.floor(held / 2) && others.every((slot) => game.points[slot] === staysPay), `${held} held, ${JSON.stringify(game.points)}`);
    const { effects: after } = simulate(game, bursts + grace + frame, bursts + restFor + frame);
    const next = liveOf(game)[0];
    check("a new potato flies 1.5 s later to someone who has held least", next?.litAt === bursts + restFor && others.includes(next.to) && sounds(after).startsWith("sling"), sounds(after));

    const late = caught(4, 7, 6000);
    simulate(late.game, late.potato.landAt, late.potato.burstsAt + 90);
    throwAt(late.game, late.holder, late.others[0], late.potato.burstsAt + 90, 100);
    simulate(late.game, late.potato.burstsAt + 90, late.potato.burstsAt + grace + frame);
    const tooLate = caught(4, 7, 6000);
    simulate(tooLate.game, tooLate.potato.landAt, tooLate.potato.burstsAt + 90);
    throwAt(tooLate.game, tooLate.holder, tooLate.others[0], tooLate.potato.burstsAt + 90, 80);
    simulate(tooLate.game, tooLate.potato.burstsAt + 90, tooLate.potato.burstsAt + grace + frame);
    check("a throw seen before the burst counts though it lands after, one seen later does not", late.game.out.join() === String(late.others[0]) && tooLate.game.out.join() === String(tooLate.holder), `${late.game.out} and ${tooLate.game.out}`);

    const beats = [1, 2, 3, 9, 10].map(tickAfter);
    check("the ticks come quicker as it heats up", beats[1] - beats[0] > 800 && beats[4] - beats[3] < 420, beats.map(Math.round).join());
};

const thingChecks = (check: Check) => {
    const odd = Object.values(twisted).flat();
    const faults: string[] = [];
    const met = new Set<string>();
    let most = 0;
    for (let seed = 1; seed <= 24; seed++) {
        const count = 2 + (seed % 9);
        const game = gameOf(count, seed);
        simulate(game, goAt, goAt + length + 5000, playersFor(game, seed));
        most = Math.max(most, game.nextId);
        for (const name of game.things.slice(0, game.nextId)) met.add(name);
        if (game.things[0] !== "Potato" || new Set(game.things).size !== 81 || game.things.some((name, index) => odd.includes(name) !== (index % 2 === 1)) || game.nextId > 36) faults.push(`seed ${seed}`);
    }
    check("144 things with a picture, the potato first, every other one with a twist and none twice in a game", !faults.length && new Set(odd).size === 40 && odd.every((name) => pictureWords.includes(name)) && met.size > 120 && Object.keys(signs).join() === Object.keys(twisted).join(), faults.join() || `at most ${most} in a game, ${met.size} met`);

    const paid = (["none", "double", "free"] as const).map((twist) => {
        const { game, potato, holder } = caught(4, 3, 8000, twist);
        const shown = HotPotato.scoreOf(HotPotato.view(game), holder, potato.landAt + 2000);
        throwAt(game, holder, potato.to === 0 ? 1 : 0, potato.landAt + 2000);
        return `${shown} ${HotPotato.scoreOf(HotPotato.view(game), holder, potato.landAt + 100)} ${game.longest[holder]}`;
    });
    check("some pay double and some nothing", paid.join() === "4 4 2000,8 8 2000,0 0 2000", paid.join());

    const sticky = caught(4, 3, 8000, "sticky");
    const stuck = throwAt(sticky.game, sticky.holder, sticky.others[0], sticky.potato.landAt + stickFor - 1);
    const loose = throwAt(sticky.game, sticky.holder, sticky.others[0], sticky.potato.landAt + stickFor);
    const back = caught(4, 3, 8000, "back");
    throwAt(back.game, back.holder, back.others[0], back.potato.landAt + 100);
    const returned = throwAt(back.game, back.others[0], back.holder, back.potato.landAt + 100);
    const heavy = caught(4, 3, 8000, "heavy");
    throwAt(heavy.game, heavy.holder, heavy.others[0], heavy.potato.landAt + 100);
    check("one sticks 1.2 s, one may go straight back and one flies a full second", !stuck.length && loose.length === 1 && returned.length === 1 && heavy.potato.landAt - heavy.potato.thrownAt === 1000);

    const hopping = caught(4, 3, 9000, "hops");
    const landed = hopping.potato.landAt;
    simulate(hopping.game, landed, landed + hopAfter + frame * 2);
    const hopped = hopping.potato.to !== hopping.holder && hopping.potato.thrownAt >= landed + hopAfter && hopping.potato.burstsAt === hopping.potato.litAt + 9000;
    const clock = caught(4, 3, 8000, "clock");
    const hasty = caught(4, 3, 8000, "hasty");
    check("one hops on by itself, a clock tells its time and a short fuse burns quicker", hopped && hasty.potato.burstBy - hasty.potato.litAt === hastyLife[1] && clock.potato.burstBy - clock.potato.litAt < lifeFor[1] && clock.game.things[0] === "Clock");
};

const setChecks = (check: Check) => {
    const { game, potato, others } = caught(2, 11, 4000);
    const { effects } = simulate(game, potato.landAt, potato.burstsAt + grace + frame * 2);
    const won = game.winner === others[0] && game.points[others[0]] === staysPay + winPay && sounds(effects).endsWith("cheer");
    simulate(game, game.wonAt! + frame, game.wonAt! + restFor + lead + frame * 2);
    check("the last one left gets 3 more, then everyone is back with a fresh potato", won && !game.out.length && game.wonAt === null && liveOf(game).length === 1);

    const lives = [2, 4, 6, 8, 10].map((players) => longestLife(length - firstAfter, players));
    check("a burst comes after 3 to 10 s, sooner in a big party so its sets fit the time", lives[0] === lifeFor[1] && lives.every((life) => life >= lifeLeast && life <= lifeFor[1]) && burstsAhead(10) === 4, lives.join());
    const faults: string[] = [];
    for (let seed = 1; seed <= 36; seed++) {
        const count = 2 + (seed % 9);
        const each = gameOf(count, seed);
        const { now } = simulate(each, goAt, goAt + length + 5000, playersFor(each, seed));
        if (!HotPotato.done(each, now) || now > goAt + length + frame || each.winner === null) faults.push(`seed ${seed}, ${count} players, ${((now - goAt) / 1000).toFixed(1)} s, winner ${each.winner}`);
    }
    check("every set started is played to its last player within the 90 s", !faults.length, faults.slice(0, 3).join("; "));
    const twins = [1, 2].map(() => {
        const twin = gameOf(7, 99);
        simulate(twin, goAt, goAt + length + 1000, playersFor(twin, 4));
        return JSON.stringify(HotPotato.standings(twin));
    });
    check("the same seed plays the same game", twins[0] === twins[1]);
};

const awayChecks = (check: Check) => {
    const { game, potato, holder, others } = caught(4, 13, 5000);
    const before = potato.burstsAt;
    game.away = new Set([holder]);
    simulate(game, potato.landAt + 4000, potato.landAt + 4000 + frame);
    const jumped = potato.to !== holder && others.includes(potato.to) && potato.burstsAt >= Math.max(before, potato.landAt + 1500);
    const refused = throwAt(game, potato.to, holder, potato.landAt + 50);
    check("an away holder's potato jumps on with time to throw it, and none goes to them", jumped && !refused.length);
    const leaver = potato.to;
    game.slots = game.slots.filter((slot) => slot !== leaver);
    simulate(game, potato.landAt + 100, potato.landAt + 100 + frame);
    check("a leaver's potato jumps on too", potato.to !== leaver && inOf(game).includes(potato.to) && HotPotato.standings(game).length === 3);

    const both = caught(4, 3, 8000);
    both.game.potatoes[7] = { ...both.potato, thing: "Boot", burstsAt: both.potato.burstsAt + 80 };
    simulate(both.game, both.potato.landAt, both.potato.burstsAt + grace + frame);
    const onlyOne = both.game.out.join() === String(both.holder) && Object.values(both.game.potatoes).every((each) => each.lost === both.holder);
    const full = caught(2, 3, 8000, "hops");
    full.game.potatoes[7] = { ...full.potato, thing: "Boot", to: full.others[0] };
    simulate(full.game, full.potato.landAt, full.potato.landAt + hopAfter + frame * 2);
    check("two that burst in one hand cost one player, and one that hops always finds a hand", onlyOne && full.potato.from === full.holder && full.game.slots.includes(full.potato.to), `${both.game.out} out, ${full.potato.to}`);

    const alone = gameOf(2, 15);
    alone.away = new Set([1]);
    simulate(alone, goAt, goAt + 20000);
    const idle = alone.points[0] === 0 && !liveOf(alone).length;
    alone.away = new Set();
    simulate(alone, goAt + 20000, goAt + 22000);
    check("a player alone is paid nothing, and the game goes on once someone is back", idle && liveOf(alone).length === 1, JSON.stringify(alone.points));
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 17);
    Object.assign(game, { points: { 0: 9, 1: 21, 2: 1 }, longest: { 0: coolLeast - 1, 1: 6400, 2: coolLeast } });
    const award = HotPotato.award(game);
    check("ranked by points, Cool Hands to the longest hold of 2 s or more", HotPotato.standings(game).map((standing) => standing.score).join() === "9,21,1" && award.title === "Cool Hands" && !award.lowest && award.entries.map(({ slot, text }) => `${slot} ${text}`).join() === "1 6.4s,2 2s" && HotPotato.resultOf(game, 2) === "1 Point");
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 40 + count);
    const act = playersFor(game, count);
    const phases = new Set<string>();
    const faults: string[] = [];
    const bot = { at: { x: 0, y: 0 }, positions: {}, luck: () => 0.5 };
    let [largest, calls, seen] = [0, 0, 0];
    const { effects, now: ended } = simulate(game, goAt - 1000, goAt + length + 5000, (now) => {
        if (count > 2) game.away = new Set(now > goAt + 4000 && now < goAt + 9000 ? [count - 1] : []);
        act(now);
        if (seen++ % 10) return;
        const view = HotPotato.view(game);
        const potatoes = Object.values(view.potatoes);
        phases.add(view.wonAt !== null ? "won" : potatoes.some((potato) => potato.lost !== null) ? "burst" : potatoes.some((potato) => now < potato.landAt) ? "flying" : potatoes.length ? "held" : "waiting");
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, 9]) {
            try {
                const context = fakeContext();
                HotPotato.draw(context, view, { now, you, positions: { [you]: placeOf(game, 1) }, pointer: placeOf(game, 1), clickedAt: now - 30, players: playersOf(count) });
                calls += context.calls.count;
                HotPotato.bot(view, { slot: you, now, ...bot });
                if (!Number.isFinite(Number(HotPotato.scoreOf(view, you, now)))) faults.push("score");
            } catch (error) {
                faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
            }
        }
    });
    if (!effects.every(survivesJson)) faults.push("effect");
    const everyPhase = ["won", "flying", "held", "waiting", ...(count > 2 ? ["burst"] : [])].every((phase) => phases.has(phase));
    check(`a whole game with ${count} players runs, views and draws in every phase`, !faults.length && everyPhase && HotPotato.done(game, ended) && largest < 2000 && calls > 1000, faults.length ? [...new Set(faults)].join("; ") : `view ${largest} bytes, ${((ended - goAt) / 1000).toFixed(1)} s, ${JSON.stringify(game.points)}`);
};

export async function run({ check, fakeContext }: Harness) {
    seatChecks(check);
    holdChecks(check);
    burstChecks(check);
    thingChecks(check);
    setChecks(check);
    awayChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

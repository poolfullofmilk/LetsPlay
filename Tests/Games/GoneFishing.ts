import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import GoneFishing, { type Fish, type GoneFishingGame, aimed, bed, boot, comingOf, dropsOn, floorAt, golden, groundsOf, haulsOf, holder, hookAt, kindsOf, levels, playFor, shoalsAt, shockFor, sinkSpeed, surface, swimAt, waters } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/GoneFishing.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { average, frame, goAt, names, playBots, slotsOf, sounds } from "../Shared.ts";

const gameOf = (count: number, seed: number): GoneFishingGame => GoneFishing.start(slotsOf(count), seeded(seed), goAt);

const seedOf = (water: number): number => {
    for (let seed = 1; ; seed++) if (gameOf(2, seed).grounds.water === water) return seed;
};

const still = (kind: number, x: number, y: number, at: number, speed = 1): Fish => [kind, y, Math.round(at - ((speed > 0 ? x + 100 : x - 2020) / speed) * 1000), speed];

const withFish = (count: number, fish: { [id: string]: Fish }): GoneFishingGame => Object.assign(gameOf(count, seedOf(0)), { shoal: fish, coming: [] });

const clickAt = (game: GoneFishingGame, slot: number, x: number, now: number, lag = 0) => {
    const effects: Effect[] = [];
    GoneFishing.click(game, slot, { kind: "click", x, y: 500, lag }, now, effects);
    return sounds(effects);
};

const tickTo = (game: GoneFishingGame, from: number, to: number) => {
    const effects: Effect[] = [];
    for (let now = from; now <= to; now += frame) GoneFishing.tick(game, now, {}, {}, effects);
    GoneFishing.tick(game, to, {}, {}, effects);
    return sounds(effects);
};

const fallFor = (y: number) => ((y - surface) / sinkSpeed) * 1000;

const shoalChecks = (check: Check) => {
    const [lake] = kindsOf;
    for (const [water, kinds] of kindsOf.entries()) {
        const faults: string[] = [];
        const counts = kinds.map(() => 0);
        const grounds = groundsOf(seeded(5), water);
        for (let seed = 1; seed <= 20; seed++)
            for (const [, [kind, y, , speed]] of comingOf(seeded(seed), 6, goAt, grounds)) {
                const { top, bottom, slow, fast, high } = kinds[kind];
                counts[kind]++;
                if (y < top || y > bottom || y + high > bed || Math.abs(speed) < slow || Math.abs(speed) > fast * 1.11) faults.push(`${kind} at ${y}, ${speed} px/s`);
                if (grounds.flow && Math.sign(speed) !== grounds.flow) faults.push("against the current");
            }
        const total = counts.reduce((sum, count) => sum + count, 0);
        const shares = counts.map((count) => Math.round((count / total) * 100));
        const soonest = Math.min(...kinds.map(({ top, high }) => fallFor(top - high) * 2));
        check(`${waters[water].name}: six of its own, the same depths and worths, the golden one rare`, !faults.length && kinds.length === 6 && kinds.every(({ points, top }, kind) => points === lake[kind].points && top === lake[kind].top) && shares[golden] >= 5 && shares[golden] <= 11 && shares[holder] <= 5 && counts.every(Boolean) && soonest > grace + frame, faults[0] ?? `${shares.join(", ")}%, up in ${soonest.toFixed(0)} ms at least`);
    }
    const swimmers = levels.slice(0, boot);
    check("deeper fish pay more", swimmers.every(({ points, top }, kind) => !kind || (points > swimmers[kind - 1].points && top > swimmers[kind - 1].bottom)), swimmers.map(({ points }) => points).join());
    const catches = waters.flatMap((water) => water.catches.map(({ name }) => name));
    const dealt = new Set(Array.from({ length: 60 }, (_, seed) => gameOf(2, seed + 1).grounds.water));
    check("no catch lives in two waters, and the seed picks from them all", new Set(catches).size === 36 && dealt.size === waters.length && waters.length >= 5, `${waters.length} waters, ${catches.length} catches`);
    const lively = [2, 6, 10].map((count) => average(Array.from({ length: 10 }, (_, seed) => Object.values(gameOf(count, seed + 1).shoal).filter((fish) => swimAt(fish, goAt) > 0 && swimAt(fish, goAt) < 1920).length)));
    check("the water is stocked at Go and fuller with more players", lively[0] > 10 && lively[2] > lively[0] * 1.7, lively.map(Math.round).join(", "));
    check("the same seed is the same water", isDeepStrictEqual(gameOf(4, 9), gameOf(4, 9)) && !isDeepStrictEqual(gameOf(4, 9).coming, gameOf(4, 10).coming));
    const crowd = [2, 10].map((count) => shoalsAt.map((share) => Math.max(...[-0.06, -0.03, 0, 0.03, 0.06, 0.09].map((late) => gameOf(count, 12).coming.filter(([, [, , at]]) => Math.abs(at - goAt - (share + late) * playFor) < 2500).length))));
    check("two shoals come by in a game", crowd.flat().every((fish) => fish >= 12), crowd.flat().join(", "));
    const game = gameOf(6, 3);
    const [id, [, , at]] = game.coming[0];
    tickTo(game, at - lead - frame, at - lead - 1);
    const hidden = !(id in GoneFishing.view(game).shoal);
    GoneFishing.tick(game, at - lead, {}, {}, []);
    check("a fish reaches the view 150 ms before it swims in", hidden && id in GoneFishing.view(game).shoal);
};

const placeChecks = (check: Check) => {
    const at = goAt + 1000;
    const placed = (water: number, fish: { [id: string]: Fish } = {}) => Object.assign(withFish(2, fish), { grounds: groundsOf(seeded(7), water) });
    const reef = placed(1);
    const [[middle, half, top], [other]] = reef.grounds.spots;
    const beside = Math.round((middle + half + other - reef.grounds.spots[1][1]) / 2);
    Object.assign(reef.shoal, { a: still(golden, middle, 870, at), b: still(golden, beside, 870, at) });
    for (const [slot, x] of [[0, middle], [1, beside]]) clickAt(reef, slot, x, at);
    const hauls = haulsOf(reef.grounds, reef.shoal, reef.drops);
    check("coral stops a hook and hides what swims behind it", hauls[0].fish === null && hauls[0].y === top && hauls[1].fish === "b" && floorAt(reef.grounds, beside) === bed, `${hauls[0].y} and ${hauls[1].y}`);
    const ice = placed(3);
    const holes = ice.grounds.spots.map(([hole]) => hole);
    clickAt(ice, 0, holes[2] + 50, at);
    check("on the ice a line drops through the nearest hole", holes.length === 7 && ice.drops[0].x === holes[2] && Array.from({ length: 96 }, (_, step) => aimed(ice.grounds, step * 20)).every((x) => holes.includes(x)));
    const port = placed(4);
    const [[boat, wide]] = port.grounds.spots;
    const around = [boat - 40, boat + 40, boat - wide - 200].map((x) => aimed(port.grounds, x));
    check("in the harbour a line drops beside a boat, never through it", around[0] < boat - wide && around[1] > boat + wide && around[2] === Math.max(76, boat - wide - 200), around.join(", "));
    const ways = new Set(Array.from({ length: 12 }, (_, seed) => groundsOf(seeded(seed), 2).flow));
    check("the river runs left or right, coral, holes and boats move with the seed", ways.size === 2 && !ways.has(0) && [1, 3, 4].every((water) => !isDeepStrictEqual(groundsOf(seeded(1), water).spots, groundsOf(seeded(2), water).spots)));
    const reachable = Array.from({ length: 30 }, (_, seed) => groundsOf(seeded(seed), 1)).map((grounds) => Array.from({ length: 180 }, (_, step) => floorAt(grounds, 80 + step * 10)).filter((floor) => floor === bed).length / 180);
    check("at least a third of the reef is open to the bottom", Math.min(...reachable) > 0.33, `${Math.round(Math.min(...reachable) * 100)}%`);
};

const dropChecks = (check: Check) => {
    const at = goAt + 1000;
    const pike = withFish(2, { a: still(1, 600, 560, at), b: still(2, 900, 700, at), c: still(golden, 900, 870, at) });
    const dropped = clickAt(pike, 0, 900, at);
    const haul = haulsOf(pike.grounds, pike.shoal, pike.drops)[0];
    const top = 700 - kindsOf[0][2].high;
    const down = hookAt(pike.drops[0], haul, at + 200);
    check("a hook falls straight down at 750 px/s onto the first thing in its way", dropped === "splash 0" && haul.fish === "b" && haul.at === Math.round(at + fallFor(top)) && Math.abs(down - surface - 150) < 0.01, `${haul.fish} after ${haul.at - at} ms`);
    const again = clickAt(pike, 0, 600, haul.up - 100);
    tickTo(pike, at, haul.up - 20);
    const before = pike.points[0];
    const landed = tickTo(pike, haul.up, haul.up + frame);
    check("a catch pays once it is up, and only then the hook drops again", !again.includes("splash") && before === 0 && pike.points[0] === 3 && landed === "coin 0" && !("b" in pike.shoal) && clickAt(pike, 0, 600, haul.up + 50) === "splash 0");
    const deep = haulsOf(pike.grounds, pike.shoal, { 0: { x: 900, from: 900, at: haul.up, haul: null } })[0];
    check("with the pike gone the carp below it bites", deep.fish === "c" && levels[deep.kind].points === 6);

    const junk = withFish(3, { a: still(boot, 400, 600, at), b: still(holder, 1000, 600, at) });
    for (const [slot, x] of [[0, 400], [1, 1000], [2, 1500]]) clickAt(junk, slot, x, at);
    const hauls = haulsOf(junk.grounds, junk.shoal, junk.drops);
    const bites = tickTo(junk, at, hauls[1].up);
    check("a boot pays nothing and comes up slowly", junk.points[0] === 0 && junk.boots[0] === 1 && hauls[0].up - hauls[0].at > 2.5 * (hauls[0].at - at) && bites.includes("splat 0"), `${hauls[0].up - hauls[0].at} ms up`);
    check("a jellyfish holds the line for 1.5 s and swims on", hauls[1].up - hauls[1].at - (hauls[1].at - at) === shockFor && junk.points[1] === 0 && "b" in junk.shoal && bites.includes("trap 1"));
    check("an empty hook reaches the bottom and comes back", hauls[2].fish === null && hauls[2].y === bed && junk.drops[2].haul?.up === Math.round(at + fallFor(bed) * 2) && junk.points[2] === 0);

    const moving = withFish(1, { a: still(0, 700, 420, at, 200) });
    clickAt(moving, 0, 750, at);
    const met = haulsOf(moving.grounds, moving.shoal, moving.drops)[0];
    check("a fish swimming into the hook while it passes is caught", met.fish === "a" && Math.abs(swimAt(moving.shoal.a, met.at) - 750) <= kindsOf[0][0].long + 8, `${Math.abs(swimAt(moving.shoal.a, met.at) - 750).toFixed(0)} px apart`);
};

const lagChecks = (check: Check) => {
    const at = goAt + 2000;
    const game = withFish(3, { a: still(1, 800, 560, at), b: still(2, 800, 720, at) });
    clickAt(game, 0, 800, at + 60);
    const first = haulsOf(game.grounds, game.shoal, game.drops)[0].fish;
    const late = clickAt(game, 1, 810, at + 170, 150);
    const hauls = haulsOf(game.grounds, game.shoal, game.drops);
    check("a click that arrives late but was made first takes the fish, the other hook falls on", first === "a" && late === "splash 1" && hauls[1].fish === "a" && hauls[0].fish === "b");
    tickTo(game, at + 170, at + 3000);
    check("each is paid for what is on the hook in the end", game.points[0] === 3 && game.points[1] === 2 && game.points[2] === 0, JSON.stringify(game.points));

    const timed = withFish(3, { a: still(0, 500, 420, goAt + playFor) });
    const soon = clickAt(timed, 0, 500, goAt + 100, 150);
    const last = clickAt(timed, 1, 500, timed.endsAt + 100, 120);
    const over = clickAt(timed, 2, 500, timed.endsAt + 20, 10);
    const { up } = haulsOf(timed.grounds, timed.shoal, timed.drops)[1];
    tickTo(timed, timed.endsAt, timed.endsAt + grace);
    const waits = !GoneFishing.done(timed, timed.endsAt + grace);
    tickTo(timed, timed.endsAt + grace, up + 700);
    check("a click before Go or after the end is nothing, one made in time is waited for", soon === "" && last === "splash 1" && over === "" && waits && timed.points[1] === 1 && GoneFishing.done(timed, up + 700));
};

const awayChecks = (check: Check) => {
    const at = goAt + 2000;
    const game = withFish(4, { a: still(0, 500, 420, at), b: still(0, 900, 420, at) });
    for (const [slot, x] of [[0, 500], [1, 900]]) clickAt(game, slot, x, at);
    game.away = new Set([1, 2]);
    game.slots = [1, 2, 3];
    const quiet = clickAt(game, 2, 600, at + 10) + clickAt(game, 0, 600, at + 10);
    tickTo(game, at + 20, at + 1000);
    const view = GoneFishing.view(game);
    check("someone away or gone drops and scores nothing, and a leaver frees their fish", quiet === "" && game.points[1] === 0 && "a" in game.shoal && Object.keys(view.drops).join() === "1,2,3" && GoneFishing.standings(game).length === 3);
    game.away = new Set([1, 2, 3]);
    clickAt(game, 3, 500, at + 1010);
    check("nobody waits for someone away", GoneFishing.done(game, game.endsAt + grace));
};

const pageChecks = (check: Check) => {
    const game = gameOf(2, 8);
    const view = GoneFishing.view(game);
    const page = { now: goAt + 533, you: 0, clickedAt: goAt + 500, pointer: { x: 700.4, y: 600 } };
    const mine = dropsOn(view, page)[0];
    const second = dropsOn(view, { ...page, now: goAt + 650, clickedAt: goAt + 620, pointer: { x: 900, y: 600 } })[0];
    check("your hook drops at your click, a second click while it is out is no second drop", mine.x === 700 && mine.at === goAt + 500 && mine.haul === null && second.x !== 900, JSON.stringify(second));
    const fresh = dropsOn(view, { ...page, now: goAt + 2033, clickedAt: goAt + 2000 })[0];
    clickAt(game, 0, 700.4, goAt + 2012, 10);
    const said = GoneFishing.view(game);
    const answered = dropsOn(said, { ...page, now: goAt + 2100, clickedAt: goAt + 2000 })[0];
    const lost = dropsOn(view, { ...page, now: goAt + 2700, clickedAt: goAt + 2000 })[0];
    check("the host's drop takes the place of your guess, a click it never heard is taken back", fresh.at === goAt + 2000 && answered.at === goAt + 2002 && lost === view.drops[0]);
    check("a watcher sees the drops as sent", dropsOn(view, { ...page, you: undefined }) === view.drops && dropsOn(view, { ...page, you: 7 }) === view.drops);
    check("every pointer is hidden", game.slots.every((slot) => GoneFishing.marks(game)[slot]?.hidden === true));
};

const rankChecks = (check: Check) => {
    const game = Object.assign(gameOf(4, 15), { points: { 0: 41, 1: 56, 2: 41, 3: 1 }, boots: { 0: 3, 1: 1, 2: 2, 3: 0 } });
    const award = GoneFishing.award(game);
    const entries = [{ slot: 0, value: 3, text: "3 Boots" }, { slot: 2, value: 2, text: "2 Boots" }];
    check("ranked by points, Boot Collector to the most boots, 2 at least", GoneFishing.standings(game).map((standing) => standing.score).join() === "41,56,41,1" && award.title === "Boot Collector" && !award.lowest && isDeepStrictEqual(award.entries, entries) && GoneFishing.resultOf(game, 3) === "1 Point");
};

const sceneChecks = (check: Check, fakeContext: () => FakeContext) => {
    const drawn = waters.map((_, water) => {
        const game = gameOf(10, seedOf(water));
        const context = fakeContext();
        for (let now = goAt - 1000; now < goAt + 24000; now += 400) {
            tickTo(game, now - 400, now);
            if (now > goAt) clickAt(game, (now / 400) % 10, (now * 0.37) % 1900, now);
            if (now % 2000 < 400) for (const you of [0, undefined]) GoneFishing.draw(context, GoneFishing.view(game), { now, positions: {}, you, pointer: you === undefined ? undefined : { x: 900, y: 700 }, players: slotsOf(10).map((slot) => ({ slot, name: names[slot] })) });
        }
        return context.calls.count;
    });
    check("every water draws, with all that swims in it", Math.min(...drawn) > 5000, drawn.join(", "));
};

const wholeGame = (check: Check, fakeContext: (() => FakeContext) | undefined, count: number, water: number) => {
    const seed = seedOf(water);
    const game = gameOf(count, seed);
    const { ended, largest, calls, faults } = playBots(GoneFishing, game, seed, {
        fakeContext,
        act: (now) => {
            if (count < 3) return;
            game.away = new Set(now > goAt + 8000 && now < goAt + 14000 ? [1] : []);
            if (now > goAt + 45000) game.slots = game.slots.filter((slot) => slot !== 2);
        },
    });
    const points = game.slots.map((slot) => game.points[slot]);
    const length = (ended - goAt) / 1000;
    check(`a whole game of ${count} bots in the ${waters[water].name} runs${fakeContext ? " and draws on every page" : ""}`, !faults.length && largest < 6500 && (!fakeContext || calls > 1000) && length >= 65 && length < 72 && Math.min(...points) > 8 && new Set(points).size > 1, faults[0] ?? `${Math.min(...points)} to ${Math.max(...points)} points, view ${largest} bytes, ${length.toFixed(1)} s`);
};

const seatChecks = (check: Check) => {
    const totals = slotsOf(4).map(() => 0);
    const waterTotals = waters.map(() => 0);
    for (let seed = 1; seed <= 6; seed++) {
        const game = Object.assign(gameOf(4, seedOf(seed - 1)), { endsAt: goAt + 30000 });
        playBots(GoneFishing, game, seed);
        for (const slot of game.slots) totals[slot] += game.points[slot] / 6;
        waterTotals[seed - 1] = average(game.slots.map((slot) => game.points[slot]));
    }
    check("no seat is better than another", Math.min(...totals) > average(totals) * 0.78 && Math.max(...totals) < average(totals) * 1.22, totals.map(Math.round).join(", "));
    check("every water feeds its anglers", Math.min(...waterTotals) > average(waterTotals) * 0.55, waterTotals.map(Math.round).join(", "));
};

export async function run({ check, fakeContext }: Harness) {
    shoalChecks(check);
    placeChecks(check);
    dropChecks(check);
    lagChecks(check);
    awayChecks(check);
    pageChecks(check);
    rankChecks(check);
    sceneChecks(check, fakeContext);
    wholeGame(check, fakeContext, 2, 4);
    wholeGame(check, undefined, 10, 5);
    seatChecks(check);
}

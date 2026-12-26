import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import Untangle, { type Bench, type Net, type UntangleGame, benchOn, buttonAt, buttonGap, cushionReach, dealOf, isTangled, knotsOf, netOf, onMat, plan, pressed, radius, revealFor, rounds, starts, tailFor, weaves } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Untangle.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { firstAfter, grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { belowRound, boardHeight, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, goAt, playBots, slotsOf, sounds } from "../Shared.ts";

const gameOf = (count: number, seed: number): UntangleGame => Untangle.start(slotsOf(count), seeded(seed), goAt);
const pointOf = ([x, y]: readonly [number, number]): Point => ({ x, y });

const clickAt = (game: UntangleGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    Untangle.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return sounds(effects);
};

const toRound = (game: UntangleGame, from: number): Net => {
    const round = game.round;
    for (let now = from; now < from + 60000; now += frame) {
        Untangle.tick(game, now, {}, {}, []);
        if (game.round > round && game.net) return game.net;
    }
    throw new Error("No Round Started");
};

const benchOf = (game: UntangleGame, slot: number): Bench => Untangle.secret(game, slot)!;

const almost = (game: UntangleGame, slot: number) => {
    const net = game.net!;
    const tangled = net.spots.map((spot, button) => ({ button, spot })).find(({ button, spot }) => {
        const spots = game.loose.map((other, place) => (place === button ? spot : other));
        return button >= (weaves[net.weave].sewn ?? 0) && knotsOf(net, spots).count && spots.every((other, place) => place === button || apart(pointOf(other), pointOf(spot)) > buttonGap);
    })!;
    game.benches[slot] = { spots: game.loose.map((other, place) => (place === tangled.button ? tangled.spot : other)), held: -1, heard: net.at, refused: 0 };
    return { from: pointOf(tangled.spot), to: pointOf(game.loose[tangled.button]), button: tangled.button };
};

const finish = (game: UntangleGame, slot: number, at: number, lag = 0) => {
    const { from, to } = almost(game, slot);
    clickAt(game, slot, from, at - 100, lag);
    return clickAt(game, slot, to, at, lag);
};

const netChecks = (check: Check) => {
    for (const [weave, { name, sewn = 0, hoop, cushion }] of weaves.entries()) {
        const faults: string[] = [];
        const counts: number[] = [];
        for (const start of starts.keys())
            for (let round = 1 + (start % 3); round <= rounds; round += 3) {
                const { net, loose } = netOf(seeded(weave * 40 + start * 5 + round), round, 0, { weave, start, cloth: 0 });
                const { count } = knotsOf(net, net.spots);
                counts.push(count);
                if (count < plan[round - 1].least || net.until !== plan[round - 1].time) faults.push(`${count} crossings in round ${round}`);
                if (knotsOf(net, loose).count || !loose.slice(0, sewn).every((spot, button) => isDeepStrictEqual(spot, net.spots[button]))) faults.push(`round ${round} ${starts[start].name} cannot be solved`);
                if (new Set(net.threads.map((thread) => [...thread].sort().join())).size !== net.threads.length || net.threads.flat().some((button) => !net.spots[button])) faults.push(`round ${round} a thread twice`);
                if (net.spots.some((_, button) => !knotsOf({ weave, threads: net.threads.filter((thread) => !thread.includes(button)) }, net.spots).count)) faults.push(`round ${round} ${starts[start].name} comes undone in one move`);
                for (const spots of [net.spots, loose])
                    spots.forEach((spot, button) => {
                        const [x, y] = onMat({ hoop, cushion }, pointOf(spot));
                        if (Math.abs(x - spot[0]) + Math.abs(y - spot[1]) > 2 || spot[1] - radius < belowRound || spot[1] + radius > boardHeight - hudHeight) faults.push(`round ${round} button off the mat`);
                        if (spots.some((other, place) => place < button && apart(pointOf(other), pointOf(spot)) < buttonGap)) faults.push(`round ${round} buttons touching`);
                    });
            }
        check(`${name}: from every start it can be solved, never in one move, and lies whole on the mat`, !faults.length, faults[0] ?? `${counts.length} nets, ${Math.min(...counts)} to ${Math.max(...counts)} crossings`);
    }
    const deals = Array.from({ length: 60 }, (_, seed) => dealOf(seeded(seed)));
    const apartIn = (key: "weave" | "start" | "cloth") => deals.every((deal) => deal.length === rounds && new Set(deal.map((net) => net[key])).size === rounds);
    check("eight nets a game, no weave, start or cloth twice, all of them dealt", rounds === 8 && apartIn("weave") && apartIn("start") && apartIn("cloth") && new Set(deals.flat().map(({ weave, start }) => `${weave} ${start}`)).size > 120 && weaves.length >= 14, `${weaves.length} weaves, ${starts.length} starts`);
    check("5 to 9 buttons, 10 to 20 s, at least 3 to 7 crossings, never less than the round before", plan.map(({ buttons }) => buttons).join() === "5,6,6,7,7,8,8,9" && plan.map(({ time }) => time / 1000).join() === "10,12,14,15,17,18,19,20" && plan.every(({ buttons, least }) => least === buttons - 2));
    const dealt = { weave: 0, start: 0, cloth: 0 };
    check("the same seed is the same net for everyone", isDeepStrictEqual(netOf(seeded(4), 2, 0, dealt), netOf(seeded(4), 2, 0, dealt)) && !isDeepStrictEqual(netOf(seeded(4), 2, 0, dealt), netOf(seeded(5), 2, 0, dealt)));
    const spots: [number, number][] = [[400, 400], [800, 800], [400, 800], [800, 400], [600, 606], [900, 900]];
    check("threads cross when they meet or lie on a button, not when they share one", isTangled(spots, [0, 1], [2, 3]) && !isTangled(spots, [0, 2], [1, 3]) && !isTangled(spots, [0, 1], [0, 2]) && isTangled(spots, [0, 1], [2, 4]) && isTangled(spots, [0, 1], [0, 5]) && knotsOf({ weave: 0, threads: [[0, 1], [2, 3], [0, 2]] }, spots).count === 1);
    const cushioned = weaves.findIndex(({ cushion }) => cushion);
    const beside: [number, number][] = [[600, 560 - cushionReach - 2], [1300, 560 - cushionReach - 2], [600, 560], [1300, 560]];
    const [pushedX, pushedY] = onMat({ cushion: true }, { x: 990, y: 560 });
    check("a thread on the pincushion counts as a crossing, no button can be put there", knotsOf({ weave: cushioned, threads: [[0, 1]] }, beside).count === 0 && knotsOf({ weave: cushioned, threads: [[2, 3]] }, beside).count === 1 && knotsOf({ weave: 0, threads: [[2, 3]] }, beside).count === 0 && pushedX > 960 + cushionReach + radius && pushedY === 560 && Math.hypot(...onMat({ cushion: true }, { x: 960, y: 560 }).map((side, place) => side - [960, 560][place])) > cushionReach + radius);
};

const plainOf = (count: number, seed: number, weave = 0): UntangleGame => {
    const game = gameOf(count, seed);
    game.dealt = game.dealt.map((net, round) => (round ? net : { weave, start: 0, cloth: 0 }));
    return game;
};

const clickChecks = (check: Check) => {
    const fixed = plainOf(2, 3, 1);
    const sewn = toRound(fixed, goAt);
    const stuck = clickAt(fixed, 0, pointOf(sewn.spots[1]), sewn.at + 100);
    const free = clickAt(fixed, 0, pointOf(sewn.spots[5]), sewn.at + 300);
    check("a button sewn fast cannot be lifted, the others can", stuck === "miss 0" && free === "flip 0" && benchOf(fixed, 0).held === 5);
    const hooped = plainOf(2, 3, 7);
    const ring = toRound(hooped, goAt);
    clickAt(hooped, 0, pointOf(ring.spots[0]), ring.at + 100);
    clickAt(hooped, 0, { x: 400, y: 900 }, ring.at + 300);
    const [left, low] = benchOf(hooped, 0).spots[0];
    check("in the small hoop a button stays inside the ring", Math.abs(Math.hypot((left - 960) / 400, (low - 560) / 300) - 1) < 0.01, `${left}, ${low}`);
    const game = plainOf(3, 21);
    Untangle.tick(game, goAt + firstAfter - lead - 1, {}, {}, []);
    const hidden = Untangle.view(game).net === null;
    Untangle.tick(game, goAt + firstAfter - lead, {}, {}, []);
    const view = Untangle.view(game);
    const net = view.net!;
    check("a net reaches the view 150 ms before it shows, its solution only at the end", hidden && net.at === goAt + firstAfter && view.loose === null);
    const first = pointOf(net.spots[0]);
    const early = clickAt(game, 0, first, net.at + 20, 40);
    const empty = clickAt(game, 0, { x: 960, y: 560 }, net.at + 100);
    const lifted = clickAt(game, 0, first, net.at + 300, 100);
    check("a click before the net or beside a button lifts nothing, one on a button lifts it", early === "" && empty === "" && lifted === "flip 0" && benchOf(game, 0).held === 0 && benchOf(game, 0).heard === net.at + 200);
    const onto = clickAt(game, 0, pointOf(net.spots[1]), net.at + 500);
    const still = benchOf(game, 0);
    const put = clickAt(game, 0, { x: 960, y: 560 }, net.at + 700);
    check("a button cannot be put on another and stays where it is put", onto === "miss 0" && still.held === 0 && put === "stack 0" && isDeepStrictEqual(benchOf(game, 0).spots[0], [960, 560]) && benchOf(game, 0).held === -1);
    clickAt(game, 0, { x: 960, y: 560 }, net.at + 800);
    clickAt(game, 0, { x: 20, y: 1060 }, net.at + 900);
    const [x, y] = benchOf(game, 0).spots[0];
    check("a button put down off the mat stays at its edge", isDeepStrictEqual([x, y], onMat({}, { x: 0, y: 1080 })) && buttonAt(benchOf(game, 0).spots, { x, y }) === 0, `${x}, ${y}`);
    check("the view counts each net's crossings, the nets themselves and every pointer hidden", game.knots[0] === knotsOf(net, benchOf(game, 0).spots).count && isDeepStrictEqual(benchOf(game, 1).spots, net.spots) && !("benches" in Untangle.view(game)) && Untangle.secret(game, 9) === null && game.slots.every((slot) => Untangle.marks(game)[slot]?.hidden === true));
    game.away = new Set([2]);
    check("someone away lifts nothing", clickAt(game, 2, first, net.at + 950) === "" && benchOf(game, 2).held === -1);
};

const placeChecks = (check: Check) => {
    const game = plainOf(5, 8);
    const net = toRound(game, goAt);
    const done = finish(game, 0, net.at + 3200);
    finish(game, 1, net.at + 3300, 150);
    finish(game, 2, net.at + 3500);
    const again = clickAt(game, 2, pointOf(benchOf(game, 2).spots[0]), net.at + 3520);
    Untangle.tick(game, net.at + 3500 + tailFor + grace - 10, {}, {}, []);
    const waits = game.endedAt === null;
    finish(game, 3, net.at + 3600 + tailFor, 120);
    Untangle.tick(game, net.at + 3500 + tailFor + grace, {}, {}, []);
    check("4, 3 and 2 by the time they let go, 1 for who follows within 5 s of the third", done === "finish 0" && again === "" && waits && game.endedAt !== null && isDeepStrictEqual(game.times, { 0: 3200, 1: 3150, 2: 3500, 3: 3480 + tailFor }) && isDeepStrictEqual(game.points, { 0: 3, 1: 4, 2: 2, 3: 1, 4: 0 }), JSON.stringify(game.points));
    check("who is not done scores nothing, their crossings counted for a tie", game.left[4] === knotsOf(net, net.spots).count && game.left[0] === 0 && Untangle.view(game).loose?.length === net.spots.length);
    const ended = game.endedAt!;
    const second = toRound(game, ended + frame);
    check("the next net comes after the reveal, tangled for everyone", second.round === 2 && second.at === game.nextAt && second.at === ended + revealFor && Object.keys(game.benches).length === 0 && Object.values(game.knots).every((count) => count >= plan[1].least));

    const quick = plainOf(4, 13);
    const other = toRound(quick, goAt);
    quick.away = new Set([2]);
    finish(quick, 0, other.at + 5000);
    finish(quick, 1, other.at + 6000);
    quick.slots = [0, 1, 2];
    Untangle.tick(quick, other.at + 6010, {}, {}, []);
    check("a round ends once everyone present is done, never waiting for away or gone players", quick.endedAt !== null && quick.points[0] === 4 && quick.points[1] === 3);
    const slow = plainOf(2, 14);
    const last = toRound(slow, goAt);
    const late = finish(slow, 1, last.until + 60, 50);
    const just = finish(slow, 0, last.until + 60, 70);
    slow.slots = [1];
    for (let now = last.at; now < last.until + grace + frame; now += frame) Untangle.tick(slow, now, {}, {}, []);
    check("the time ends a round, a net let go just before it by its player's own clock still counts", slow.endedAt !== null && slow.endedAt >= last.until + grace && slow.points[1] === 0 && late === "" && just === "finish 0");
};

const pageChecks = (check: Check) => {
    const game = plainOf(2, 8);
    const net = toRound(game, goAt);
    const at = net.at + 500;
    const view = Untangle.view(game);
    const page = { now: at + 33, you: 0, secret: benchOf(game, 0), clickedAt: at, pointer: pointOf(net.spots[2]) };
    const lifted = benchOn(view, net, page);
    const put = benchOn(view, net, { ...page, now: at + 200, clickedAt: at + 180, pointer: { x: 960, y: 560 } });
    check("your button lifts and drops at your click, by the rule the host uses", lifted.held === 2 && put.held === -1 && isDeepStrictEqual(put.spots, pressed(net, pressed(net, benchOf(game, 0), pointOf(net.spots[2]), at), { x: 960, y: 560 }, at + 180).spots));
    clickAt(game, 0, pointOf(net.spots[2]), at + 60, 55);
    const answered = benchOn(view, net, { ...page, now: at + 230, clickedAt: at + 180, secret: benchOf(game, 0) });
    const lost = benchOn(view, net, { ...page, now: at + 1400, clickedAt: at + 180 });
    check("the host's answer takes the place of your guess, a click it never heard is taken back", answered.held === -1 && isDeepStrictEqual(answered.spots[2], [960, 560]) && isDeepStrictEqual(lost.spots, net.spots) && isDeepStrictEqual(benchOn(view, net, { ...page, you: 1, secret: "no bench" }).spots, net.spots));
};

const rankChecks = (check: Check) => {
    const game = gameOf(3, 15);
    Object.assign(game, { points: { 0: 4, 1: 7, 2: 4 }, left: { 0: 9, 1: 30, 2: 3 }, fastest: { 1: 6200, 2: 9100 } });
    const scores = Untangle.standings(game).map((standing) => standing.score);
    const award = Untangle.award(game);
    check("ranked by points, a tie to the fewest crossings left", scores[1] > scores[2] && scores[2] > scores[0] && scores[0] > 3 && Untangle.resultOf(game, 1) === "7 Points", scores.join());
    check("Unraveler to the fastest net", award.title === "Unraveler" && award.lowest && isDeepStrictEqual(award.entries, [{ slot: 1, value: 6200, text: "6.2s" }, { slot: 2, value: 9100, text: "9.1s" }]));
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const solved: { [round: number]: number } = {};
    const { ended, largest, calls, faults } = playBots(Untangle, game, count, {
        fakeContext,
        act: (now) => {
            if (game.endedAt !== null) solved[game.round] = Object.keys(game.times).length;
            if (count < 3) return;
            game.away = new Set(now > goAt + 8000 && now < goAt + 20000 ? [1] : []);
            if (now > goAt + 25000) game.slots = game.slots.filter((slot) => slot !== 2);
        },
    });
    const points = game.slots.map((slot) => game.points[slot]);
    const length = (ended - goAt) / 1000;
    const nets = Object.values(solved);
    check(`a whole game of ${count} bots runs, draws on every page and comes undone`, !faults.length && Untangle.done(game, ended) && game.round === rounds && nets.length === rounds && nets.filter(Boolean).length >= 6 && largest < 3000 && calls > 1000 && length > 70 && length < 150 && Math.max(...points) > 6, faults[0] ?? `${Math.min(...points)} to ${Math.max(...points)} points, ${nets.join(", ")} solved, view ${largest} bytes, ${length.toFixed(1)} s`);
    const longest = plan.reduce((sum, { time }) => sum + time + grace + frame + revealFor, firstAfter) / 1000;
    if (count === 2) check("even a game nobody solves stays under two and a half minutes", longest < 150, `${longest.toFixed(1)} s`);
};

export async function run({ check, fakeContext }: Harness) {
    netChecks(check);
    clickChecks(check);
    placeChecks(check);
    pageChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

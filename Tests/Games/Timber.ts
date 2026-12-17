import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import Timber, { type TimberGame, betweenFor, branchOf, chopLeast, dizzyFor, goldPays, icedPays, isGold, isIced, jackOn, landFor, rounds, sideOf, treeFor, treeLength, treeOf, woods } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Timber.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { grace } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { average, frame, goAt, playBots, slotsOf, sounds } from "../Shared.ts";

const gameOf = (count: number, seed: number): TimberGame => Timber.start(slotsOf(count), seeded(seed), goAt);
const withTree = (count: number, tree: string): TimberGame => Object.assign(gameOf(count, 1), { trees: [{ wood: 0, tree: tree.padEnd(treeLength, "o") }, ...gameOf(count, 1).trees.slice(1)] });
const xOf = (side: number) => 960 + side * 200;

const chop = (game: TimberGame, slot: number, side: number, now: number, lag = 0) => {
    const effects: Effect[] = [];
    Timber.click(game, slot, { kind: "click", x: xOf(side), y: 500, lag }, now, effects);
    return sounds(effects);
};

const safeSide = (tree: string, chops: number, side: number) => [side, -side].find((way) => branchOf(tree, chops) !== way && branchOf(tree, chops + 1) !== way);

const treeChecks = (check: Check) => {
    const faults: string[] = [];
    const looks: string[] = [];
    for (const [index, wood] of woods.entries()) {
        const counts = { left: 0, right: 0, gold: 0, iced: 0, turns: 0, all: 0 };
        for (let seed = 1; seed <= 30; seed++) {
            const tree = treeOf(seeded(seed * 7 + index), wood);
            let last = 0;
            for (let place = 0; place < treeLength; place++) {
                const side = branchOf(tree, place);
                if (side < 0) counts.left++;
                if (side > 0) counts.right++;
                if (side && last && side !== last) counts.turns++;
                last = side || last;
                if (isGold(tree, place)) counts.gold++;
                if (isIced(tree, place)) counts.iced++;
                counts.all++;
                if (place < 3 && side) faults.push(`${wood.name} has a branch on piece ${place}`);
                if (safeSide(tree, place, 1) === undefined) faults.push(`${wood.name} stuck at ${place}`);
            }
            if (tree.length !== treeLength) faults.push(`${tree.length} pieces`);
        }
        const [branches, gold] = [(counts.left + counts.right) / counts.all, counts.gold / counts.all];
        if (Math.abs(counts.left / counts.right - 1) > 0.3) faults.push(`${wood.name} leans ${counts.left} to ${counts.right}`);
        if (Math.abs(gold - (wood.gold ?? 1 / 14)) > 0.02 || counts.iced > 0 !== Boolean(wood.iced)) faults.push(`${wood.name} ${gold.toFixed(2)} golden`);
        looks.push(`${wood.name} ${(branches * 100).toFixed(0)}%/${counts.turns / 30 | 0}`);
    }
    check("480 trees of 16 kinds can be chopped from end to end, the first three pieces bare, neither side favoured", !faults.length, faults.slice(0, 3).join("; "));
    const told = looks.map((look) => Number(look.match(/(\d+)%/)![1]));
    check("every kind has branches of its own, from one in five pieces to four in five", Math.min(...told) < 30 && Math.max(...told) > 75 && new Set(looks.map((look) => look.slice(look.lastIndexOf(" ")))).size >= 14, looks.join(", "));
    check("a tree outlasts the quickest chopping", treeLength > treeFor / chopLeast);
    const games = Array.from({ length: 200 }, (_, seed) => gameOf(2, seed + 1).trees.map(({ wood }) => wood));
    check("a game fells four kinds, never one twice, each in another place than the last", games.every((trees) => new Set(trees).size === rounds && trees.every((wood, place) => !place || woods[wood].place !== woods[trees[place - 1]].place)) && new Set(games.flat()).size === woods.length && woods.length === rounds * 4 && new Set(woods.map(({ name }) => name)).size === woods.length);
    check("the same seed is the same trees for everyone", isDeepStrictEqual(gameOf(3, 5).trees, gameOf(3, 5).trees) && !isDeepStrictEqual(gameOf(3, 5).trees, gameOf(3, 6).trees) && sideOf(959) === -1 && sideOf(960) === 1);
};

const chopChecks = (check: Check) => {
    const game = withTree(2, "ooOrol");
    const first = chop(game, 0, 1, goAt + 100);
    const quick = chop(game, 0, 1, goAt + 100 + chopLeast - 1);
    const second = chop(game, 0, 1, goAt + 100 + chopLeast);
    check("a chop takes out a piece and scores 1, the next 80 ms later at the soonest", first === "dig 0" && quick === "" && second === "dig 0" && game.jacks[0].chops === 2 && game.jacks[0].points === 2);
    const golden = chop(game, 0, -1, goAt + 400);
    check("a golden piece pays 3", golden === "coin 0" && game.jacks[0].points === 2 + goldPays);
    const walked = chop(game, 0, 1, goAt + 600);
    const during = chop(game, 0, -1, goAt + 600 + dizzyFor - 1);
    check("walking into a branch chops nothing and costs a second", walked === "bump 0" && during === "" && game.jacks[0].chops === 3 && game.jacks[0].until === goAt + 600 + dizzyFor);
    const on = chop(game, 0, -1, goAt + 600 + dizzyFor);
    const hit = chop(game, 0, -1, goAt + 800 + dizzyFor);
    check("a branch coming down on your side bonks you, the piece gone without a point", on === "dig 0" && hit === "bump 0" && game.jacks[0].chops === 5 && game.jacks[0].points === 6 && game.jacks[0].until === goAt + 800 + dizzyFor * 2);
    check("a bonk starts your streak over, the best one kept", game.streaks[0] === 0 && game.longest[0] === 3, JSON.stringify([game.streaks, game.longest]));
    check("everyone chops their own copy", game.jacks[1].chops === 0 && chop(game, 1, 1, goAt + 900) === "dig 1");
};

const roundChecks = (check: Check) => {
    const iced = withTree(1, "oxoao");
    const way = [100, 200, 300, 400, 500, 600].map((at) => chop(iced, 0, 1, goAt + at));
    check("a frozen piece cracks first, then goes and pays 2, its branch still biting", way.join() === "dig 0,tick 0,dig 0,dig 0,tick 0,dig 0" && iced.jacks[0].chops === 4 && iced.jacks[0].points === 2 + icedPays * 2 && chop(withTree(1, "a"), 0, -1, goAt + 100) === "bump 0");

    const game = gameOf(3, 12);
    chop(game, 0, 1, goAt + 300);
    const effects: Effect[] = [];
    const starts: number[] = [];
    let now = goAt;
    for (; now < goAt + 100000 && !Timber.done(game, now); now += frame) {
        const { round, at } = game;
        if (round === 1 && now > at + treeFor + 200 && now < at + treeFor + 200 + frame) chop(game, 1, 1, now);
        Timber.tick(game, now, {}, {}, effects);
        if (game.round > round) starts.push(game.at - at);
        if (game.round > round && (game.jacks[0].chops || game.at - now < landFor - frame * 2)) starts.push(-1);
        if (game.round > round && Timber.view(game, now).endsAt !== null) starts.push(-2);
    }
    const length = (now - goAt) / 1000;
    check("four trees of 15 s, each falling before the next one lands, all points kept", starts.join() === Array(rounds - 1).fill(treeFor + betweenFor).join() && game.jacks[0].points === 1 && game.jacks[1].points === 0 && Math.abs(length - 70.5) < 0.1, `${length.toFixed(1)} s, ${starts}`);
    check("every tree comes down once and every new one lands once", sounds(effects) === ["whistle,boom", "drop,whistle,boom", "drop,whistle,boom", "drop,whistle,boom"].join(), sounds(effects));
};

const lagChecks = (check: Check) => {
    const game = withTree(3, "ooolo");
    const early = chop(game, 0, 1, goAt + 100, 120);
    const late = chop(game, 0, 1, goAt + 250, 150);
    const last = chop(game, 1, 1, goAt + treeFor + 140, 150);
    const over = chop(game, 2, 1, goAt + treeFor + 30, 20);
    check("a click counts when it was seen, up to 150 ms past the end", early === "" && late === "dig 0" && game.jacks[0].at === goAt + 100 && last === "dig 1" && over === "" && betweenFor - landFor > grace);

    const away = gameOf(3, 6);
    away.away = new Set([1]);
    away.slots = [0, 1];
    const quiet = chop(away, 1, 1, goAt + 500) + chop(away, 2, 1, goAt + 500);
    check("someone away or gone chops nothing", quiet === "" && Object.keys(Timber.view(away, goAt).jacks).join() === "0,1" && Timber.standings(away).length === 2);
};

const pageChecks = (check: Check) => {
    const game = withTree(2, "oooroo");
    const view = Timber.view(game, goAt);
    const page = { now: goAt + 533, you: 0, clickedAt: goAt + 500, pointer: { x: xOf(1), y: 400 } };
    const one = jackOn(view, page);
    const two = jackOn(view, { ...page, now: goAt + 650, clickedAt: goAt + 620 });
    const bonk = jackOn(view, { ...page, now: goAt + 770, clickedAt: goAt + 740 });
    check("your tree drops at your click, a branch bonks you at once", one?.chops === 1 && two?.chops === 2 && two.points === 2 && bonk?.chops === 3 && bonk.until === goAt + 740 + dizzyFor, JSON.stringify([one?.chops, two?.chops, bonk?.until]));
    chop(game, 0, 1, goAt + 560, 55);
    const answered = jackOn(Timber.view(game, goAt), { ...page, now: goAt + 780, clickedAt: goAt + 740 });
    const lost = jackOn(view, { ...page, now: goAt + 1700, clickedAt: goAt + 740 });
    check("the host's answer takes the place of your guess, a click it never heard is taken back", answered?.chops === 3 && lost?.chops === 0);
    check("a watcher has no tree of their own, every pointer is hidden", jackOn(view, { ...page, you: undefined }) === undefined && jackOn(view, { ...page, you: 9 }) === undefined && game.slots.every((slot) => Timber.marks(game)[slot]?.hidden === true));
};

const rankChecks = (check: Check) => {
    const game = gameOf(4, 15);
    [41, 56, 41, 1].forEach((points, slot) => (game.jacks[slot].points = points));
    Object.assign(game, { longest: { 0: 64, 1: 39, 2: 40, 3: 1 } });
    const award = Timber.award(game);
    const entries = [{ slot: 0, value: 64, text: "64 in a Row" }, { slot: 2, value: 40, text: "40 in a Row" }];
    check("ranked by points, Tree Surgeon to the longest streak of 40 or more", Timber.standings(game).map((standing) => standing.score).join() === "41,56,41,1" && award.title === "Tree Surgeon" && !award.lowest && isDeepStrictEqual(award.entries, entries) && Timber.resultOf(game, 1) === "56 Points" && Timber.resultOf(game, 3) === "1 Point");
};

const botChecks = (check: Check) => {
    const games = Array.from({ length: 5 }, (_, seed) => {
        const game = gameOf(4, seed + 1);
        playBots(Timber, game, seed + 1);
        return game;
    });
    const points = games.flatMap((game) => game.slots.map((slot) => game.jacks[slot].points));
    check("bots chop well but not perfectly", Math.min(...points) > 110 && Math.max(...points) < 460 && Math.max(...points) - Math.min(...points) > 80, `${Math.min(...points)} to ${Math.max(...points)}, ${average(points).toFixed(0)} on average`);
    const seats = slotsOf(4).map((slot) => average(games.map((game) => game.jacks[slot].points)));
    check("no seat is better than another", Math.min(...seats) > average(seats) * 0.8, seats.map(Math.round).join(", "));
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const act = (now: number) => {
        if (count < 3) return;
        game.away = new Set(now > goAt + 8000 && now < goAt + 22000 ? [1] : []);
        if (now > goAt + 30000) game.slots = game.slots.filter((slot) => slot !== 2);
    };
    const { largest, calls, faults } = playBots(Timber, game, 30 + count, { fakeContext, act });
    const points = game.slots.map((slot) => game.jacks[slot].points);
    check(`a whole game of ${count} bots runs and draws on every page`, !faults.length && largest < 3000 && calls > 1000 && Math.min(...points) > 60 && new Set(points).size > 1, faults[0] ?? `${Math.min(...points)} to ${Math.max(...points)} points, view ${largest} bytes`);
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    const faults = woods.flatMap((wood, index) => {
        const game = Object.assign(gameOf(3, index + 1), { trees: [{ wood: index, tree: treeOf(seeded(index), wood) }] });
        for (let hit = 0; hit < 12; hit++) chop(game, hit % 3, hit % 2 ? 1 : -1, goAt + 100 + hit * 100);
        const context = fakeContext();
        Timber.draw(context, Timber.view(game, goAt + 1300), { now: goAt + 1300, positions: {}, you: 0, pointer: { x: 700, y: 500 }, players: [] });
        return context.calls.count > 300 ? [] : [wood.name];
    });
    check("every kind of tree draws", !faults.length, faults.join());
};

export async function run({ check, fakeContext }: Harness) {
    treeChecks(check);
    chopChecks(check);
    roundChecks(check);
    lagChecks(check);
    pageChecks(check);
    rankChecks(check);
    botChecks(check);
    drawChecks(check, fakeContext);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

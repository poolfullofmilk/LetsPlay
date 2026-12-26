import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect, Point } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { pictureWords } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Pictures.ts";
import PairUp, { type PairUpGame, type PairUpView, cardAt, columnsOf, dealAfter, dealLeft, length, missFor, pairFor, rows } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/PairUp.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, boardWidth, edge, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { type Timed, frame, goAt, slotsOf, sounds, survivesJson } from "../Shared.ts";
import { lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";

const gameOf = (count: number, seed: number): PairUpGame => PairUp.start(slotsOf(count), seeded(seed), goAt);

const spotOf = (columns: number, card: number): Point => {
    const box = cardAt(columns, card);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const clickAt = (game: PairUpGame, slot: number, card: number, now: number, lag = 0) => {
    const effects: Effect[] = [];
    const spot = spotOf(game.columns, card);
    PairUp.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return effects;
};

const tickAt = (game: PairUpGame, now: number) => {
    const effects: Effect[] = [];
    PairUp.tick(game, now, {}, {}, effects);
    return effects;
};

const pairIn = (game: PairUpGame, face = game.deck[0]) => {
    const [first, second] = game.deck.flatMap((each, card) => (each === face ? [card] : []));
    const other = game.deck.findIndex((each) => each !== face);
    return { first, second, other };
};

const botsOf = (game: PairUpGame, slots: number[], seed: number) => {
    const random = seeded(seed);
    const known = new Map<number, number>();
    const nextAt = new Map<number, number>();
    let deal = game.deal;
    return (now: number) => {
        if (game.deal !== deal) known.clear();
        deal = game.deal;
        for (const [key, up] of Object.entries(PairUp.view(game).up)) known.set(Number(key), up.face);
        for (const card of game.gone) known.delete(card);
        for (const slot of slots) {
            if (game.away?.has(slot) || now < (nextAt.get(slot) ?? goAt + 300)) continue;
            nextAt.set(slot, now + 300 + random() * 700);
            const view = PairUp.view(game);
            const mine = Object.values(view.up).filter((up) => up.by === slot);
            if (mine.length >= 2) continue;
            const free = slotsOf(game.deck.length).filter((card) => !view.up[card] && !view.gone.includes(card));
            if (!free.length) continue;
            const wanted = mine.length ? mine[0].face : free.map((card) => known.get(card)).find((face, index, faces) => face !== undefined && faces.indexOf(face) !== index);
            const sure = wanted === undefined ? undefined : free.find((card) => known.get(card) === wanted);
            const unknown = free.filter((card) => !known.has(card));
            const card = sure ?? (unknown.length ? unknown : free)[Math.floor(random() * (unknown.length || free.length))];
            clickAt(game, slot, card, now, slot * 15);
        }
    };
};

const dealChecks = (check: Check) => {
    const sizes = [2, 3, 4, 6, 7, 10].map((count) => gameOf(count, 1).deck.length);
    check("24 cards for 2 or 3 players, 32 for 4 to 6, 40 for 7 or more", sizes.join() === "24,24,32,32,40,40" && rows === 4, sizes.join());
    const faults: string[] = [];
    for (const columns of [6, 8, 10]) {
        const boxes = slotsOf(columns * rows).map((card) => cardAt(columns, card));
        for (const [index, box] of boxes.entries()) {
            if (box.x < edge || box.x + box.width > boardWidth - edge || box.y < hudHeight || box.y + box.height > boardHeight - hudHeight) faults.push(`${columns} card ${index} outside`);
            for (const other of boxes.slice(index + 1)) if (box.x < other.x + other.width && other.x < box.x + box.width && box.y < other.y + other.height && other.y < box.y + box.height) faults.push(`${columns} card ${index} overlaps`);
        }
    }
    check("cards never overlap and stay inside the play area", !faults.length && columnsOf(10) === 10, faults.slice(0, 2).join("; "));
    const decks = new Set<string>();
    const seen = new Set<number>();
    let twice = true;
    for (let seed = 1; seed <= 30; seed++) {
        const deck = gameOf(5, seed).deck;
        decks.add(deck.join());
        const counts = new Map<number, number>();
        for (const face of deck) counts.set(face, (counts.get(face) ?? 0) + 1);
        if (counts.size !== 16 || [...counts.values()].some((count) => count !== 2) || [...counts.keys()].some((face) => !pictureWords[face])) twice = false;
        for (const face of counts.keys()) seen.add(face);
    }
    check("every picture twice, the deal different for every seed, all pictures used", twice && decks.size === 30 && seen.size > pictureWords.length * 0.9, `${seen.size} of ${pictureWords.length} pictures in 30 decks`);
};

const flipChecks = (check: Check) => {
    const game = gameOf(3, 4);
    const { first, second, other } = pairIn(game);
    const turned = clickAt(game, 0, first, goAt + 100);
    const view = PairUp.view(game);
    const shown = sounds(turned) === "flip 0" && view.up[first]?.face === game.deck[first] && view.up[first].by === 0 && view.up[first].downAt === null;
    const held = clickAt(game, 1, first, goAt + 120);
    check("a click turns a free card up for you, a card someone holds refuses", shown && !held.length && PairUp.view(game).up[first].by === 0);

    const early = gameOf(2, 4);
    const before = clickAt(early, 0, 0, goAt + 50, 100);
    const after = clickAt(early, 0, 0, goAt + 50, 40);
    check("lag comes off, a click seen before go is nothing", !before.length && sounds(after) === "flip 0");

    const paired = clickAt(game, 0, second, goAt + 400);
    const third = clickAt(game, 0, other, goAt + 500);
    tickAt(game, goAt + 400 + pairFor - 1);
    const stayed = game.up[first]?.pair === true && game.up[second]?.pair === true;
    tickAt(game, goAt + 400 + pairFor);
    const goneTry = clickAt(game, 1, first, goAt + 1200);
    check("a pair scores 1 with a chime to you alone, stays 700 ms and is gone", sounds(paired) === "flip 0,match 0" && game.points[0] === 1 && stayed && !game.up[first] && game.gone.includes(first) && game.gone.includes(second) && !goneTry.length);
    check("two cards up at most, a third click waits", !third.length);

    const miss = gameOf(2, 6);
    const pair = pairIn(miss);
    clickAt(miss, 1, pair.first, goAt + 100);
    const missed = clickAt(miss, 1, pair.other, goAt + 200);
    const meanwhile = clickAt(miss, 1, pair.second, goAt + 300);
    tickAt(miss, goAt + 200 + missFor - 1);
    const stayed900 = !!miss.up[pair.first] && !!miss.up[pair.other];
    tickAt(miss, goAt + 200 + missFor);
    const back = !miss.up[pair.first] && !miss.up[pair.other] && !miss.gone.length;
    check("a mismatch misses to you alone, stays 900 ms then turns back, your clicks meanwhile nothing", sounds(missed) === "flip 1,miss 1" && !meanwhile.length && stayed900 && back && miss.points[1] === 0);
};

const awayChecks = (check: Check) => {
    const game = gameOf(3, 9);
    clickAt(game, 2, 0, goAt + 100);
    game.away = new Set([2]);
    tickAt(game, goAt + 200);
    const turnedDown = !game.up[0];
    const ignored = clickAt(game, 2, 1, goAt + 300);
    clickAt(game, 1, 3, goAt + 300);
    game.slots = [0, 2];
    game.away = new Set();
    tickAt(game, goAt + 400);
    check("an away or gone player's cards turn back down at once and their clicks are nothing", turnedDown && !ignored.length && !game.up[3]);
};

const clearAt = (game: PairUpGame, now: number) => {
    const faces = [...new Set(game.deck)];
    faces.forEach((face, index) => {
        const { first, second } = pairIn(game, face);
        const at = index === faces.length - 1 ? now : now - (faces.length - index) * 2;
        clickAt(game, 0, first, at);
        clickAt(game, 0, second, at);
        tickAt(game, at + (index === faces.length - 1 ? 0 : pairFor));
    });
};

const clearChecks = (check: Check) => {
    const game = gameOf(2, 11);
    const taken = goAt + 20000;
    clearAt(game, taken);
    const scheduled = game.nextDealAt === taken + dealAfter && game.points[0] === 12;
    let shownAt = -1;
    for (let now = taken; now < taken + dealAfter + 100 && shownAt < 0; now += frame) {
        tickAt(game, now);
        if (game.deal === 2) shownAt = now;
    }
    const fresh = game.dealtAt === taken + dealAfter && game.dealtAt - shownAt <= lead && game.dealtAt - shownAt > lead - frame && !game.gone.length && !Object.keys(game.up).length;
    check("a cleared deck deals again 1 s later with 5 s or more left, announced 150 ms ahead", scheduled && fresh && !PairUp.done(game, taken + dealAfter), `in the view ${(game.dealtAt - shownAt).toFixed(0)} ms ahead`);
    const late = gameOf(2, 12);
    const lateAt = goAt + length - dealLeft + 100;
    clearAt(late, lateAt);
    check("a deck cleared with less than 5 s left ends the game at once", late.nextDealAt === null && late.endsAt === lateAt && PairUp.done(late, lateAt) && PairUp.done(gameOf(2, 1), goAt + length) && !PairUp.done(gameOf(2, 1), goAt + length - 1));
};

const botChecks = (check: Check) => {
    const game = gameOf(4, 13);
    const { first, second } = pairIn(game);
    game.gone = slotsOf(game.deck.length).filter((card) => card !== first && card !== second);
    clickAt(game, 0, first, goAt + 1000);
    const [holder, other] = [0, 1].map((slot) => PairUp.bot(PairUp.view(game), { slot, now: goAt + 1500, at: { x: 0, y: 0 }, positions: {}, luck: () => 0.5 }));
    check("with one pair left a bot leaves the second card to whoever holds the first", other === null && isDeepStrictEqual(holder, { ...spotOf(game.columns, second), click: true }));
};

const rankChecks = (check: Check) => {
    const game = gameOf(2, 14);
    const faces = [...new Set(game.deck)];
    const take = (face: number, at: number) => {
        const { first, second } = pairIn(game, face);
        clickAt(game, 0, first, at);
        clickAt(game, 0, second, at);
        tickAt(game, at + pairFor);
    };
    take(faces[0], goAt + 1000);
    take(faces[1], goAt + 2000);
    clickAt(game, 0, pairIn(game, faces[2]).first, goAt + 3000);
    clickAt(game, 0, pairIn(game, faces[4]).first, goAt + 3000);
    tickAt(game, goAt + 3000 + missFor);
    take(faces[2], goAt + 4000);
    clickAt(game, 1, pairIn(game, faces[3]).first, goAt + 5000);
    clickAt(game, 1, pairIn(game, faces[3]).second, goAt + 5000);
    const award = PairUp.award(game);
    const shark = award.title === "Card Shark" && !award.lowest && isDeepStrictEqual(award.entries, [{ slot: 0, value: 2, text: "2 in a Row" }]);
    const texts = PairUp.resultOf(game, 0) === "3 Pairs" && PairUp.resultOf(game, 1) === "1 Pair" && PairUp.scoreOf(PairUp.view(game), 0) === "3";
    check("ranked by pairs, Card Shark to the longest run of pairs with no miss between, 2 at least", PairUp.standings(game).map((standing) => standing.score).join() === "3,1" && shark && texts && game.run[0] === 1);
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 40 + count);
    const slots = slotsOf(count);
    const bots = botsOf(game, slots, count);
    const faults: string[] = [];
    const phases = new Set<string>();
    let largest = 0;
    let calls = 0;
    let leaks = 0;
    const effects: Timed[] = [];
    let now = goAt - 1000;
    for (; now < goAt + 70000; now += frame) {
        game.away = new Set(count > 2 && now > goAt + 6000 && now < goAt + 14000 ? [count - 1] : []);
        if (now >= goAt) bots(now);
        const pushed: Effect[] = [];
        PairUp.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        const view: PairUpView = JSON.parse(JSON.stringify(PairUp.view(game)));
        if (/deck/.test(JSON.stringify(view)) || Object.entries(view.up).some(([card, up]) => up.face !== game.deck[Number(card)])) leaks++;
        if (Object.values(view.up).some((up) => up.pair)) phases.add("pair");
        if (Object.values(view.up).some((up) => !up.pair && up.downAt !== null)) phases.add("miss");
        if (view.gone.length) phases.add("gone");
        largest = Math.max(largest, JSON.stringify(view).length);
        if (Math.round(now / frame) % 6 === 0) {
            if (!survivesJson(PairUp.view(game))) faults.push("view");
            for (const you of [0, count - 1, 9]) {
                try {
                    const context = fakeContext();
                    PairUp.draw(context, view, { now, positions: { [you]: spotOf(view.columns, (Math.round(now / 500) + you) % (view.columns * rows)) }, you });
                    calls += context.calls.count;
                    if (PairUp.control().mode !== "point") faults.push("control");
                } catch (error) {
                    faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
                }
            }
        }
        if (PairUp.done(game, now)) break;
    }
    const pairs = slots.reduce((sum, slot) => sum + game.points[slot], 0);
    const length = (now - goAt) / 1000;
    const finished = PairUp.done(game, now) && PairUp.standings(game).length === count && effects.every(survivesJson);
    check(
        `a whole game with ${count} players runs, views and draws on every page, never showing a face down card`,
        !faults.length && !leaks && finished && ["pair", "miss", "gone"].every((phase) => phases.has(phase)) && pairs > 8 && largest < 8000 && calls > 1000 && length <= 60.1,
        faults.length ? [...new Set(faults)].join("; ") : `${pairs} pairs over ${game.deal} decks, ${leaks} leaks, view ${largest} bytes, ${length.toFixed(1)} s`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    dealChecks(check);
    flipChecks(check);
    awayChecks(check);
    clearChecks(check);
    botChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

import { isDeepStrictEqual } from "node:util";
import type { BySlot, Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import BlindAuction, { type BlindAuctionGame, type Kind, allowance, bidFor, chestHolds, closingFor, coinsAPoint, copiesFor, gavelAfter, paidFor, pressed, purse, railX, railY, rounds, saleOf, showFor, signs, specialLots, step, stopAt, things, worths, yourBid } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/BlindAuction.ts";
import { pictureWords } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Pictures.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { firstAfter, grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { boardWidth, edge } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { type Check, type FakeContext, type Harness, type Timed, frame, goAt, playersOf, slotsOf, sounds, survivesJson } from "../Shared.ts";

const gameOf = (count: number, seed: number, kinds?: Kind[]): BlindAuctionGame => Object.assign(BlindAuction.start(slotsOf(count), seeded(seed), goAt), kinds && { kinds });

const plain = Array<Kind>(rounds).fill("plain");

const bidAt = (game: BlindAuctionGame, slot: number, coins: number, now: number, lag = 0) => {
    const effects: Effect[] = [];
    BlindAuction.click(game, slot, { kind: "click", x: railX(coins), y: railY, lag }, now, effects);
    return effects;
};

const simulate = (game: BlindAuctionGame, from: number, to: number, act: (now: number) => void = () => {}) => {
    const effects: Timed[] = [];
    let now = from;
    for (; now < to; now += frame) {
        const pushed: Effect[] = [];
        BlindAuction.tick(game, now, {}, {}, pushed);
        effects.push(...pushed.map((effect) => ({ ...effect, now })));
        act(now);
        if (BlindAuction.done(game, now)) break;
    }
    return { effects, now };
};

const toLot = (game: BlindAuctionGame, round: number, from = goAt) => {
    for (let now = from; now < from + 120000; now += frame) {
        BlindAuction.tick(game, now, {}, {}, []);
        if (game.round === round && game.lot && game.endedAt === null) return game.lot;
    }
    throw new Error(`No Lot ${round}`);
};

const sell = (game: BlindAuctionGame, round: number, bids: BySlot) => {
    const lot = toLot(game, round, (game.endedAt ?? goAt - frame) + frame);
    for (const [slot, coins] of Object.entries(bids)) bidAt(game, Number(slot), coins, lot.at + 500);
    const effects: Effect[] = [];
    for (let now = lot.at + 500; game.endedAt === null; now += frame) BlindAuction.tick(game, now, {}, {}, effects);
    return { lot, effects };
};

const lotChecks = (check: Check) => {
    const faults: string[] = [];
    const [plans, met] = [new Set<string>(), new Set<string>()];
    for (let seed = 1; seed <= 80; seed++) {
        const game = gameOf(4, seed);
        const special = game.kinds.filter((kind) => kind !== "plain");
        plans.add(game.kinds.join());
        for (const name of game.things) met.add(name);
        if ([...game.worths].sort((one, other) => one - other).join() !== worths.join() || new Set(game.things).size !== rounds || game.kinds.length !== rounds || special.length !== specialLots || new Set(special).size !== specialLots || game.kinds[0] !== "plain" || game.kinds[rounds - 1] !== "plain") faults.push(`seed ${seed}`);
    }
    check("every game sells eight other things for 2 to 12 points, four of them each in a way of its own", !faults.length && plans.size > 70 && worths.length === rounds, faults.join() || `${plans.size} plans`);
    check("at least 48 things with a picture of their own and 7 special lots", Object.keys(things).length >= 48 && met.size === Object.keys(things).length && new Set(Object.values(things)).size === Object.keys(things).length && Object.values(things).every((word) => pictureWords.includes(word)) && Object.keys(signs).length === 7, `${Object.keys(things).length} things`);
    check("one for sale with up to 5 players, two up to 8, three from 9", [2, 5, 6, 8, 9, 10].map(copiesFor).join() === "1,1,2,2,3,3");

    const game = gameOf(3, 7, ["mystery", ...plain.slice(1)]);
    const lot = toLot(game, 1);
    const hidden = lot.worth === null && !JSON.stringify(BlindAuction.view(game)).includes(`"worth":${game.worths[0]}`);
    simulate(game, lot.until, lot.until + grace + frame);
    check("a mystery box says its worth only once it is sold", hidden && BlindAuction.view(game).sale?.worth === game.worths[0]);
};

const kindChecks = (check: Check) => {
    const bids = { 0: 60, 1: 35, 2: 35, 3: 20, 4: 0 };
    const told = (["plain", "lowest", "second", "everyone", "half"] as const).map((kind) => `${kind} ${saleOf(bids, 1, kind).join()} ${JSON.stringify(paidFor(bids, saleOf(bids, 1, kind), kind))}`);
    check(
        "the lowest bid, the second price, everyone paying and half price",
        isDeepStrictEqual(told, ['plain 0 {"0":60}', 'lowest 3 {"3":20}', 'second 0 {"0":35}', 'everyone 0 {"0":60,"1":35,"2":35,"3":20,"4":0}', 'half 0 {"0":30}']) && isDeepStrictEqual(paidFor({ 1: 40 }, [1], "second"), { 1: 0 }),
        told.join(" | "),
    );
    const game = gameOf(3, 11, ["twins", "chest", ...plain.slice(2)]);
    sell(game, 1, { 0: 40, 1: 10 });
    const doubled = game.points[0] === game.worths[0] * 2 && game.coins[0] === 60;
    sell(game, 2, { 0: 10, 1: 45 });
    const view = BlindAuction.view(game);
    check("two for one pays double, the chest pays 60 coins and no points", doubled && game.coins[1] === purse + allowance - 45 + chestHolds && game.points[1] === 0 && view.lot?.worth === 0, JSON.stringify(game.coins));
    check("everyone gets 10 coins with every new lot, so nobody is ever out of it", game.coins[2] === purse + allowance && game.coins[0] === 60 + allowance);
};

const railChecks = (check: Check) => {
    const stops = [0, 5, 45, 100].map((coins) => stopAt({ x: railX(coins) + 20, y: railY + 40 }, purse)).join();
    const capped = stopAt({ x: railX(90), y: railY }, 35) === 35 && stopAt({ x: railX(purse) + 60, y: railY }, 140) === purse && stopAt({ x: railX(50), y: railY + 100 }, purse) === null;
    check("a click on the rail bids in steps of 5 up to what you have left", stops === "0,5,45,100" && capped && step === 5 && railX(0) > edge && railX(purse) < boardWidth - edge, stops);
    const first = pressed(null, 40);
    const locked = pressed(first, 40);
    const moved = pressed(locked, 55);
    check("a click on your bid again locks it, one elsewhere opens it again", isDeepStrictEqual([first, locked, moved], [{ coins: 40, locked: false }, { coins: 40, locked: true }, { coins: 55, locked: false }]));
};

const saleChecks = (check: Check) => {
    const cases: [BySlot, number, string][] = [
        [{ 0: 30, 1: 20, 2: 10 }, 1, "0"],
        [{ 0: 30, 1: 30, 2: 10 }, 1, "2"],
        [{ 0: 30, 1: 30, 2: 10, 3: 10 }, 1, ""],
        [{ 0: 50, 1: 30, 2: 30, 3: 20, 4: 10 }, 2, "0,3"],
        [{ 0: 0, 1: 0, 2: 0 }, 1, ""],
        [{ 0: 0, 1: 5 }, 3, "1"],
    ];
    const wrong = cases.filter(([bids, copies, wanted]) => saleOf(bids, copies).join() !== wanted);
    check("the highest bids win, equal ones cancel out and a pass buys nothing", !wrong.length, JSON.stringify(wrong));

    const game = gameOf(4, 8, plain);
    const { lot, effects } = sell(game, 1, { 0: 60, 1: 60, 2: 35, 3: 20 });
    const paid = isDeepStrictEqual(game.coins, { 0: 100, 1: 100, 2: 65, 3: 100 }) && game.points[2] === game.worths[0] && game.points[0] === 0;
    check("only the winner pays, the cancelled hear a miss and the gavel falls as it shows", paid && sounds(effects).endsWith("cash 2,miss 0,miss 1,hit") && game.sale?.winners.join() === "2", sounds(effects));
    const view = JSON.parse(JSON.stringify(BlindAuction.view(game))) as ReturnType<typeof BlindAuction.view>;
    const closed = game.endedAt !== null && game.endedAt >= lot.until + grace && game.nextAt === game.endedAt + showFor && lot.at === goAt + firstAfter && sell(game, 2, { 0: 10 }).lot.until === game.lot!.at + bidFor;
    const before = BlindAuction.scoreOf(view, 2, view.endedAt! + gavelAfter - 1);
    const after = BlindAuction.scoreOf(view, 2, view.endedAt! + gavelAfter);
    check("a lot takes 8 s, and scores wait for the gavel", closed && before === "0" && after === String(game.worths[0]), `${before} then ${after}`);
};

const clickChecks = (check: Check) => {
    const game = gameOf(3, 21);
    const lot = toLot(game, 1);
    const early = bidAt(game, 0, 20, lot.at - 5);
    const late = bidAt(game, 0, 20, lot.until + 100, 50);
    const lagged = bidAt(game, 0, 25, lot.until + 100, 120);
    check("bids count within the 8 s by seen time", !early.length && !late.length && sounds(lagged) === "tick 0" && game.bids[0].coins === 25);
    const view = BlindAuction.view(game);
    check("the view says only who bid, the secret what", view.bidders.join() === "0" && !view.locked.length && view.sale === null && !JSON.stringify(view).includes("25") && isDeepStrictEqual(BlindAuction.secret(game, 0), { coins: 25, locked: false }) && BlindAuction.secret(game, 1) === null);

    const page = { you: 1, now: lot.at + 920, clickedAt: lot.at + 900, pointer: { x: railX(40), y: railY }, secret: null };
    const shown = yourBid(view, page);
    const twice = yourBid(view, { ...page, now: lot.at + 1020, clickedAt: lot.at + 1000 });
    const unheard = yourBid(view, { ...page, now: lot.at + 1700, clickedAt: lot.at + 1000 });
    check("your own bid and lock show at the click, and go when the host never took them", isDeepStrictEqual([shown, twice, unheard], [{ coins: 40, locked: false }, { coins: 40, locked: true }, null]), JSON.stringify([shown, twice, unheard]));

    const quick = gameOf(3, 13);
    quick.away = new Set([2]);
    const open = toLot(quick, 1);
    for (const slot of [0, 1]) for (const after of [300, 500]) bidAt(quick, slot, 10 + slot * 10, open.at + after);
    simulate(quick, open.at + 500, open.at + 500 + frame * 2);
    const slow = gameOf(2, 13);
    const last = toLot(slow, 1);
    for (const slot of [0, 1]) bidAt(slow, slot, 10, last.at + 900);
    simulate(slow, last.at + 900, last.at + 900 + frame);
    check("once everyone present has bid it closes within 3 s", last.until === Math.round(last.at + 900 + closingFor), `${last.until - last.at} ms`);
    check("the lot closes once everyone present locked in, never waiting for an away player", quick.endedAt !== null && quick.endedAt <= open.at + 500 + frame * 2 && quick.sale?.winners.join() === "1");
};

const awayChecks = (check: Check) => {
    const game = gameOf(4, 17);
    const lot = toLot(game, 1);
    for (const slot of [0, 1, 2]) bidAt(game, slot, 70 - slot * 10, lot.at + 400);
    game.away = new Set([0]);
    game.slots = [0, 2, 3];
    simulate(game, lot.until, lot.until + grace + frame);
    check("whoever is away or gone buys nothing", game.sale?.winners.join() === "2" && game.coins[0] === 100 && BlindAuction.standings(game).length === 3);
};

const endChecks = (check: Check) => {
    const game = gameOf(3, 23, plain);
    for (let round = 1; round <= rounds; round++) sell(game, round, { 0: 10, 1: round === 4 ? 25 : 0 });
    const own = game.worths.reduce((sum, worth, index) => sum + (index === 3 ? 0 : worth), 0);
    const all = purse + allowance * (rounds - 1);
    const wanted = { 0: own + Math.floor((all - 70) / coinsAPoint), 1: game.worths[3] + Math.floor((all - 25) / coinsAPoint), 2: Math.floor(all / coinsAPoint) };
    check("every 20 coins left pay a point after the last lot", isDeepStrictEqual(game.points, wanted), `${JSON.stringify(game.points)} of ${JSON.stringify(wanted)}`);
    const award = BlindAuction.award(game);
    check("ranked by points, Bargain Hunter to the most points for each coin", BlindAuction.standings(game).map((standing) => standing.score).join() === Object.values(wanted).join() && award.title === "Bargain Hunter" && !award.lowest && award.entries.length === 2 && award.entries[1].text === `${game.worths[3]} for 25` && award.entries[0].text.endsWith(" for 10"));
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, 30 + count);
    const random = seeded(count);
    const phases = new Set<string>();
    const faults: string[] = [];
    const plans = new Map<string, { at: number; coins: number }>();
    let [largest, calls, seen, early] = [0, 0, 0, 0];
    const { effects, now: ended } = simulate(game, goAt - 1000, goAt + 120000, (now) => {
        const lot = game.lot;
        if (count > 2) game.away = new Set(now > goAt + 6000 && now < goAt + 14000 ? [count - 1] : []);
        for (const slot of game.slots) {
            if (!lot || game.away?.has(slot)) continue;
            const key = `${lot.round} ${slot}`;
            if (!plans.has(key)) plans.set(key, { at: lot.at + 300 + random() * 6000, coins: Math.floor(random() * 5) * step });
            if (now >= plans.get(key)!.at && !game.bids[slot]?.locked) bidAt(game, slot, plans.get(key)!.coins, now, slot * 10);
        }
        if (Object.values(game.coins).some((coins) => coins < 0 || coins % 1)) faults.push("coins");
        if (seen++ % 14) return;
        const view = BlindAuction.view(game);
        if (lot && lot.at - now > lead) early++;
        if (lot) phases.add(view.endedAt === null ? (now >= lot.at ? "bid" : "lead") : now >= view.endedAt + gavelAfter ? "sold" : "raise");
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, 9]) {
            try {
                const context = fakeContext();
                const spot = { x: railX(30), y: railY };
                BlindAuction.draw(context, view, { now, you, positions: { [you]: spot }, pointer: spot, clickedAt: now - 40, secret: JSON.parse(JSON.stringify(BlindAuction.secret(game, you))), players: playersOf(count) });
                calls += context.calls.count;
            } catch (error) {
                faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
            }
        }
    });
    if (!effects.every(survivesJson)) faults.push("effect");
    const seconds = (ended - goAt) / 1000;
    check(
        `a whole game with ${count} players runs, views and draws in every phase`,
        !faults.length && early === 0 && ["bid", "raise", "sold"].every((phase) => phases.has(phase)) && game.round === rounds && largest < 1000 && calls > 1000 && seconds < (rounds * (bidFor + grace + showFor)) / 1000 + 2,
        faults.length ? [...new Set(faults)].join("; ") : `view ${largest} bytes, ${seconds.toFixed(1)} s, ${JSON.stringify(game.points)}`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    lotChecks(check);
    kindChecks(check);
    railChecks(check);
    saleChecks(check);
    clickChecks(check);
    awayChecks(check);
    endChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

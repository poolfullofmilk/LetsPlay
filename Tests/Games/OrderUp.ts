// Order Up, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import OrderUp, { type OrderUpGame, changeEvery, fillings, grace, length, openAfter, runOf, slideFor, stationOn, stopFor, trayAt, trayCentre } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/OrderUp.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, boardWidth, edge, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 4000;
const openAt = goAt + openAfter;
const slotsOf = (count: number) => [...Array(count).keys()];
const gameOf = (count: number, seed: number): OrderUpGame => OrderUp.start(slotsOf(count), seeded(seed), goAt);
const survivesJson = (value: unknown) => isDeepStrictEqual(value, JSON.parse(JSON.stringify(value)));
const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot ?? ""}`.trim()] : [])).join();

const clickAt = (game: OrderUpGame, slot: number, spot: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    OrderUp.click(game, slot, { kind: "click", x: spot.x, y: spot.y, lag }, now, effects);
    return sounds(effects);
};

// The Tray Holding What The Ticket Wants, Or Any Other
const rightTray = (game: OrderUpGame, slot: number) => {
    const { tickets, trays, stack } = game.stations[slot];
    return trays[1].indexOf(tickets[1][stack]);
};
const wrongTray = (game: OrderUpGame, slot: number) => (rightTray(game, slot) + 1) % fillings.length;

// Burgers Served One After Another, A Click Every 100 Ms
const serve = (game: OrderUpGame, slot: number, burgers: number, from: number) => {
    const until = game.stations[slot].served + burgers;
    let now = from;
    for (; game.stations[slot].served < until; now += 100) clickAt(game, slot, trayCentre(rightTray(game, slot)), now);
    return now - 100;
};

const runChecks = (check: Check) => {
    const faults: string[] = [];
    let twice = 0;
    for (let seed = 1; seed <= 100; seed++) {
        const { tickets, layouts } = runOf(seeded(seed));
        tickets.forEach((ticket, index) => {
            if (ticket.length !== Math.min(7, 3 + Math.floor(index / 2))) faults.push(`${ticket.length} on ticket ${index + 1}`);
            if (!ticket.includes("0")) faults.push(`no patty in ${ticket}`);
            if (/(.)\1\1/.test(ticket) || /[^0-7]/.test(ticket)) faults.push(ticket);
            if (/(.)\1/.test(ticket)) twice++;
        });
        for (const layout of layouts) if ([...layout].sort().join("") !== "01234567") faults.push(`trays ${layout}`);
    }
    check("tickets grow from 3 fillings to 7, each with a patty, the same one twice running now and then, never three times", !faults.length && twice > 1000 && twice < 4500, faults.slice(0, 3).join("; ") || `${((twice / 6000) * 100).toFixed(0)}% with a double`);
    const apart = gameOf(4, 3);
    const same = [1, 2, 3].every((slot) => isDeepStrictEqual(apart.stations[slot], apart.stations[0]));
    serve(apart, 0, 4, openAt + 500);
    serve(apart, 2, 4, openAt + 20000);
    check("everyone meets the same orders and trays, however quick they are", same && apart.stations[0].tickets.join() === apart.stations[2].tickets.join() && apart.stations[0].trays.join() === apart.stations[2].trays.join());
    const inside = fillings.every((_, place) => {
        const { x, y } = trayCentre(place);
        return trayAt({ x, y }) === place && trayAt({ x: x + 97, y: y + 79 }) === place && trayAt({ x: x + 103, y }) === -1 && y + 80 < boardHeight - hudHeight;
    });
    check("eight trays stand clear of each other and the pills, a click between two on neither", inside && trayCentre(0).x - 98 > edge && trayCentre(7).x + 98 < boardWidth - edge && trayAt({ x: boardWidth / 2, y: 500 }) === -1);
};

const clickChecks = (check: Check) => {
    const game = gameOf(3, 5);
    const ticket = game.stations[0].tickets[1];
    const early = clickAt(game, 0, trayCentre(rightTray(game, 0)), openAt + 20, 40);
    const beside = clickAt(game, 0, { x: 960, y: 500 }, openAt + 300);
    const first = clickAt(game, 0, trayCentre(rightTray(game, 0)), openAt + 400, 50);
    check("a click before the kitchen opens or beside the trays is nothing, a right one lands", early === "" && beside === "" && first === "pad0 0" && game.stations[0].stack === 1 && game.points[0] === 1 && OrderUp.view(game).plates[0] === ticket[0]);
    const wrong = clickAt(game, 0, trayCentre(wrongTray(game, 0)), openAt + 600, 100);
    const stopped = clickAt(game, 0, trayCentre(rightTray(game, 0)), openAt + 500 + stopFor - 1);
    const again = clickAt(game, 0, trayCentre(rightTray(game, 0)), openAt + 500 + stopFor);
    check("a wrong tray lands nothing and stops your hands for 0.8 s from when you clicked", wrong === "miss 0" && stopped === "" && again === "pad1 0" && game.stations[0].stack === 2 && game.points[0] === 2);
    const last = clickAt(game, 0, trayCentre(rightTray(game, 0)), openAt + 1400);
    const { served, stack, tickets } = game.stations[0];
    check("the last filling serves the burger and the next ticket is up at once", last === "finish 0" && served === 1 && stack === 0 && tickets[0] === ticket && tickets[1] === game.run.tickets[1] && tickets[2] === game.run.tickets[2] && game.points[0] === 3 && clickAt(game, 0, trayCentre(rightTray(game, 0)), openAt + 1500) === "pad0 0");

    // Trays Slide After Every Third Burger
    const before = game.stations[1].trays[1];
    const servedAt = serve(game, 1, changeEvery, openAt + 500);
    const { trays } = game.stations[1];
    const during = clickAt(game, 1, trayCentre(wrongTray(game, 1)), servedAt + slideFor - 1);
    const after = clickAt(game, 1, trayCentre(rightTray(game, 1)), servedAt + slideFor);
    check("trays change places after every third burger, a click while they slide is neither right nor wrong", trays[0] === before && trays[1] === game.run.layouts[1] && trays[1] !== before && during === "" && after === "pad0 1" && game.stations[1].stopped === 0);

    const late = clickAt(game, 2, trayCentre(rightTray(game, 2)), game.endsAt + 100, 120);
    const over = clickAt(game, 2, trayCentre(rightTray(game, 2)), game.endsAt + 20, 10);
    check("a click made in time counts on its way, up to 150 ms past the end", late === "pad0 2" && over === "" && game.points[2] === 1 && !OrderUp.done(game, game.endsAt + grace - 1) && OrderUp.done(game, game.endsAt + grace) && game.endsAt === openAt + length);
    const away = gameOf(3, 6);
    away.away = new Set([1]);
    away.slots = [0, 1];
    const quiet = [1, 2].map((slot) => clickAt(away, slot, trayCentre(rightTray(away, slot)), openAt + 500));
    check("someone away or gone stacks nothing and leaves the pass", quiet.join("") === "" && Object.keys(OrderUp.view(away).plates).join() === "0,1" && OrderUp.standings(away).length === 2);
    check("someone back in a seat they left watches, with no kitchen", OrderUp.secret(away, 1) === away.stations[1] && OrderUp.secret(away, 2) === null);
};

const pageChecks = (check: Check) => {
    const game = gameOf(2, 8);
    const view = OrderUp.view(game);
    const mine = OrderUp.secret(game, 0);
    const { tickets, trays } = game.stations[0];
    check("only your own page gets your orders, the view no ticket at all", isDeepStrictEqual(mine, game.stations[0]) && OrderUp.secret(game, 9) === null && !JSON.stringify(view).includes(tickets[1]) && !JSON.stringify(view).includes(trays[1]));

    // Your Page Stacks At The Click, And Only Once
    const trayOf = (place: number) => ({ 0: trayCentre(trays[1].indexOf(tickets[1][place])) });
    const page = { now: openAt + 533, you: 0, clickedAt: openAt + 500, secret: mine, positions: trayOf(0) };
    const one = stationOn(view, page);
    const two = stationOn(view, { ...page, now: page.now + 150, clickedAt: page.clickedAt + 150, positions: trayOf(1) });
    const three = stationOn(view, { ...page, now: page.now + 300, clickedAt: page.clickedAt + 300, positions: trayOf(2) });
    check("your burger grows at your click and goes out at once, the next order up", one?.stack === 1 && two?.stack === 2 && three?.served === 1 && three.stack === 0 && three.tickets[0] === tickets[1] && three.tickets[1] === tickets[2] && three.servedAt === openAt + 800);
    clickAt(game, 0, trayOf(0)[0], openAt + 560, 55);
    const answered = stationOn(view, { ...page, now: page.now + 310, clickedAt: page.clickedAt + 300, secret: OrderUp.secret(game, 0), positions: trayOf(2) });
    const lost = stationOn(view, { ...page, now: page.now + 1000, clickedAt: page.clickedAt + 300, positions: trayOf(2) });
    check("the host's answer takes the place of your guess, a click it never heard is taken back", answered?.served === 1 && lost?.stack === 0 && lost.served === 0);
    const missed = stationOn(view, { ...page, now: page.now + 1100, clickedAt: page.clickedAt + 1080, positions: { 0: trayCentre(wrongTray(game, 1)) } });
    check("a wrong tray stops your hands on your page at once, a watcher has no kitchen", missed?.stopped === openAt + 1580 + stopFor && stationOn(view, { ...page, secret: null }) === null && stationOn(view, { ...page, you: undefined }) === null);
};

const rankChecks = (check: Check) => {
    const game = gameOf(4, 15);
    Object.assign(game, { points: { 0: 41, 1: 56, 2: 41, 3: 1 }, longest: { 0: 34, 1: 9, 2: 10, 3: 1 } });
    const award = OrderUp.award(game);
    const entries = [
        { slot: 0, value: 34, text: "34 in a Row" },
        { slot: 2, value: 10, text: "10 in a Row" },
    ];
    check("ranked by points, equal numbers tied, Employee of the Month to the longest streak of 10 or more", OrderUp.standings(game).map((standing) => standing.score).join() === "41,56,41,1" && award.title === "Employee of the Month" && !award.lowest && isDeepStrictEqual(award.entries, entries) && OrderUp.resultOf(game, 1) === "56 Points" && OrderUp.resultOf(game, 3) === "1 Point");
    const streak = gameOf(1, 4);
    const end = serve(streak, 0, 3, openAt + 100);
    clickAt(streak, 0, trayCentre(wrongTray(streak, 0)), end + 1000);
    clickAt(streak, 0, trayCentre(rightTray(streak, 0)), end + 3000);
    check("a wrong tray breaks the streak, the best one kept", streak.longest[0] === 10 && streak.streaks[0] === 1);
    check("the rule and the blurb fit, every pointer hidden", OrderUp.rule.length <= 70 && OrderUp.blurb.length <= 34 && game.slots.every((slot) => OrderUp.marks(game)[slot]?.hidden === true));
};

// Bots In Every Seat, The Pages Drawn When Asked
const playOut = (count: number, seed: number, each: (game: OrderUpGame, now: number, positions: Positions) => void = () => {}) => {
    const game = gameOf(count, seed);
    const positions: Positions = {};
    let now = goAt;
    const bots = slotsOf(count).map((slot) =>
        botOf(slot, seed, (message) => {
            if (message.kind === "point") positions[slot] = { x: Number(message.x), y: Number(message.y) };
            else if (message.kind === "click") clickAt(game, slot, { x: Number(message.x), y: Number(message.y) }, now, slot * 15);
        }),
    );
    for (; !OrderUp.done(game, now); now += frame) {
        const view = OrderUp.view(game);
        for (const slot of game.slots) bots[slot].step((page) => OrderUp.bot(view, { ...page, secret: OrderUp.secret(game, slot) }), OrderUp.control(), positions, now);
        each(game, now, positions);
    }
    return game;
};

const botChecks = (check: Check) => {
    const points = Array.from({ length: 20 }, (_, seed) => Object.values(playOut(2, seed + 1).points)).flat();
    const mean = points.reduce((sum, each) => sum + each, 0) / points.length;
    check("a bot makes 40 to 100 points a game, tips included, some quick, some slow", Math.min(...points) >= 36 && Math.max(...points) <= 100 && mean > 55 && mean < 80 && Math.max(...points) - Math.min(...points) > 20, `${Math.min(...points)} to ${Math.max(...points)}, ${mean.toFixed(0)} on average`);
};

// A Whole Bot Game, Someone Away, Someone Gone
const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const faults: string[] = [];
    let [largest, calls, index] = [0, 0, 0];
    const game = playOut(count, 30 + count, (state, now, positions) => {
        if (count > 2) state.away = new Set(now > goAt + 8000 && now < goAt + 20000 ? [1] : []);
        if (count > 2 && now > goAt + 30000) state.slots = state.slots.filter((slot) => slot !== 2);
        if (index++ % 6) return;
        const view = OrderUp.view(state);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view) || !survivesJson(OrderUp.secret(state, 0))) faults.push("view");
        // Drawn Before Go Too, When Nobody Has Orders Yet
        for (const [you, secret] of [[0, true], [count - 1, true], [0, false], [11, false]] as const) {
            const context = fakeContext();
            OrderUp.draw(context, view, { now: secret ? now : goAt - 1000, positions, you, secret: secret ? OrderUp.secret(state, you) : null, players: slotsOf(count).map((slot) => ({ slot, name: `Bot ${slot}` })) });
            calls += context.calls.count;
        }
    });
    const points = game.slots.map((slot) => game.points[slot]);
    check(`a whole game of ${count} bots runs and draws on every page`, !faults.length && largest < 1200 && calls > 1000 && points.every((each) => each > 15) && new Set(points).size > 1, faults.length ? [...new Set(faults)].join("; ") : `${Math.min(...points)} to ${Math.max(...points)} points, view ${largest} bytes`);
};

export async function run({ check, fakeContext }: Harness) {
    runChecks(check);
    clickChecks(check);
    pageChecks(check);
    rankChecks(check);
    botChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

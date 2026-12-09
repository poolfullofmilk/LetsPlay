// Treasure Trail, Every Rule On A Simulated Host Clock
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Positions, Seat } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import type { CursorPartyState } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import { readyFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import TreasureTrail from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureTrail.ts";
import { gemClear, mapOf, neighboursOf, rollFor, spaceRadius, stepsFrom, walk } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureMap.ts";
import type { Roll } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureMap.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];
const playersOf = (count: number): Seat[] => [...Array(count).keys()].map((slot) => ({ slot, name: names[slot] }));
const click = (state: CursorPartyState, slot: number, now: number) => TreasureTrail.input(state, slot, { kind: "click", x: 960, y: 540, lag: 0 }, now);

// A Party Just Out Of A Mini Game's Results, Each Seat Placed In Order Unless Places Say Otherwise
const boardOf = (count: number, seed: number, places = [...Array(count).keys()].map((slot) => slot + 1)) => {
    const state = TreasureTrail.start(playersOf(count), { seed, now: 0 });
    Object.assign(state, { phase: "results", endsAt: 1000, played: ["targetRush"], results: { game: "targetRush", doubled: false, rows: places.map((place, slot) => ({ slot, place, result: "" })) } });
    TreasureTrail.tick(state, 1000, {}, {});
    state.effects.length = 0;
    return state;
};

const mapChecks = (check: Check) => {
    const boards = new Set<string>();
    let wrong = 0;
    for (let seed = 1; seed <= 200; seed++) {
        const map = mapOf(seeded(seed));
        boards.add(JSON.stringify(map.spaces));
        const joined = stepsFrom(map, 0).every((steps) => steps !== Infinity);
        const ways = map.spaces.map((space, index) => neighboursOf(map, index).length);
        const clear = map.spaces.every((space) => space.y - spaceRadius >= hudHeight && space.y + spaceRadius <= boardHeight - hudHeight);
        if (map.spaces.length !== 24 || !joined || ways.some((count) => count < 2 || count > 3) || !clear || map.start < 0 || map.start >= 24) wrong++;
    }
    check("over 200 seeds the board has 24 spaces, all joined, 2 or 3 ways out of each, none under the top bar or the score pills, no two alike", wrong === 0 && boards.size === 200, `${wrong} wrong, ${boards.size} boards`);

    // The Shortest Way, Stopping On The Gem, A Roll's Steps At Most
    const map = mapOf(seeded(7));
    let walksWrong = 0;
    for (let from = 0; from < 24; from++) {
        for (const gem of [3, 12, 20]) {
            if (from === gem) continue;
            const toGem = stepsFrom(map, gem);
            for (let rolled = 1; rolled <= 6; rolled++) {
                const path = walk(map, from, [gem], rolled);
                const descends = path.every((space, index) => toGem[space] === toGem[from] - index - 1);
                if (path.length !== Math.min(rolled, toGem[from]) || !descends || (toGem[from] <= rolled && path.at(-1) !== gem)) walksWrong++;
            }
        }
    }
    check("a walk takes the shortest way to the nearest gem and stops on it", walksWrong === 0, `${walksWrong} wrong`);
};

const turnChecks = (check: Check) => {
    // Placement Order, Ties In An Order The Seed Draws
    const orders = new Set<string>();
    let orderWrong = 0;
    for (let seed = 1; seed <= 20; seed++) {
        const state = boardOf(4, seed, [2, 4, 1, 2]);
        const order = state.treasure!.turn!.order;
        orders.add(order.join());
        if (state.phase !== "board" || order[0] !== 2 || order[3] !== 1 || ![0, 3].includes(order[1]) || ![0, 3].includes(order[2])) orderWrong++;
    }
    check("players roll in the order they placed, tied players in an order the seed draws", orderWrong === 0 && orders.size === 2, [...orders].join(" | "));

    // Thousands Of Rolls: 1 To 6 Evenly, Never Further Than Rolled, Each Gem Counted Once And Its Replacement Clear Of Every Pawn
    const counts = [0, 0, 0, 0, 0, 0];
    let farther = 0;
    let takes = 0;
    let crowded = 0;
    let unclear = 0;
    let counted = true;
    for (let seed = 1; counts.reduce((sum, count) => sum + count, 0) < 6000; seed++) {
        const state = boardOf(4, seed);
        const treasure = state.treasure!;
        const turn = treasure.turn!;
        while (turn.next < turn.order.length) {
            const before = turn.order.reduce((sum, slot) => sum + (treasure.held[slot] ?? 0), 0);
            click(state, turn.order[turn.next], turn.opensAt);
            const rolled: Roll = turn.rolls.at(-1)!;
            counts[rolled.value - 1]++;
            if (rolled.path.length > rolled.value) farther++;
            const after = turn.order.reduce((sum, slot) => sum + (treasure.held[slot] ?? 0), 0);
            counted &&= after - before === (rolled.took === null ? 0 : 1);
            if (rolled.drop === null) continue;
            takes++;
            const pawns = turn.order.map((slot) => treasure.pawns[slot]!);
            const clearance = (space: number) => Math.min(...pawns.map((pawn) => stepsFrom(treasure.map, pawn)[space]));
            const possible = treasure.map.spaces.some((spot, space) => !treasure.gems.includes(space) && !pawns.includes(space) && clearance(space) >= gemClear);
            if (!possible) crowded++;
            else if (clearance(rolled.drop) < gemClear) unclear++;
        }
    }
    const total = counts.reduce((sum, count) => sum + count, 0);
    check("a roll is 1 to 6, each number about a sixth of the time over 6,000 rolls", counts.every((count) => Math.abs(count / total - 1 / 6) < 0.02), counts.join(", "));
    check("a pawn never moves further than its roll", farther === 0);
    check("a gem taken counts once and the new one lands 3 steps at least from every pawn", counted && takes > 100 && unclear === 0, `${takes} taken, ${crowded} with no space that far`);
    check("one gem lies on the board, two from 6 players", TreasureTrail.start(playersOf(5), { seed: 3, now: 0 }).treasure!.gems.length === 1 && TreasureTrail.start(playersOf(6), { seed: 3, now: 0 }).treasure!.gems.length === 2);

    // An Away Roller Rolls At Once, Nobody Waits, The Next Opens As That Die Lands
    const sleepy = boardOf(3, 30);
    const sleepyTurn = sleepy.treasure!.turn!;
    TreasureTrail.away(sleepy, sleepyTurn.order[0], true, 1000);
    TreasureTrail.tick(sleepy, 1000 + frame, {}, {});
    check("an away player rolls at once and holds nobody up", sleepyTurn.next === 1 && sleepyTurn.rolls[0].slot === sleepyTurn.order[0] && sleepyTurn.opensAt === sleepyTurn.rolls[0].at);

    // 2 S Without A Click Rolls, A Click From Anyone But The Roller Does Nothing
    const waiting = boardOf(3, 31);
    const waitingTurn = waiting.treasure!.turn!;
    click(waiting, waitingTurn.order[1], 1100);
    click(waiting, waitingTurn.order[2], 1200);
    const ignored = waitingTurn.next === 0;
    TreasureTrail.tick(waiting, 1000 + rollFor - 1, {}, {});
    const held = waitingTurn.next === 0;
    TreasureTrail.tick(waiting, 1000 + rollFor, {}, {});
    check("a click from anyone but the roller does nothing, 2 s without a click rolls", ignored && held && waitingTurn.next === 1 && rollFor === 2000);

    // Treasures Rank Above Stars, Stars Break A Tie: The Last Placed Picks Next
    const ranked = boardOf(3, 32);
    Object.assign(ranked.treasure!.held, { 0: 2, 1: 1, 2: 1 });
    ranked.players[0].score = 1;
    ranked.players[1].score = 20;
    ranked.players[2].score = 5;
    const rankedTurn = ranked.treasure!.turn!;
    for (let now = 1000; ranked.phase === "board" && now < 30000; now += frame) {
        if (rankedTurn.next < rankedTurn.order.length && now >= rankedTurn.opensAt) {
            // Every Roll A Miss, So The Count Stays As Set
            ranked.treasure!.gems = [];
            click(ranked, rankedTurn.order[rankedTurn.next], now);
        }
        TreasureTrail.tick(ranked, now, {}, {});
    }
    check("treasures rank above stars and stars break a tie: the last placed by both picks next", ranked.phase === "choosing" && ranked.chooser === 2, `chooser ${ranked.chooser}`);

    // A Late Joiner's Pawn Goes On The Start Space As They Begin To Play
    const late = TreasureTrail.start(playersOf(2), { seed: 33, now: 0 });
    TreasureTrail.join(late, { slot: 2, name: "Robin" });
    const before = late.treasure!.pawns[2];
    TreasureTrail.input(late, late.chooser!, { kind: "pick", game: late.offer[0] }, 1000);
    check("a late joiner starts on the start space when they begin to play", before === undefined && late.treasure!.pawns[2] === late.treasure!.map.start && !late.players[2].watching);
};

// Whole Games With Bots: Ready Clicks, Rolls, Wandering Runners And Pointers
const wholeGame = (count: number, long: boolean, check: Check, fakeContext: () => FakeContext) => {
    const state = TreasureTrail.start(playersOf(count), { seed: 40 + count, now: 0, long });
    const random = seeded(count);
    const phases = new Set<string>();
    const faults: string[] = [];
    let largestView = 0;
    let gems = 0;
    let now = 0;
    for (; now < 4000000 && !TreasureTrail.over(state); now += frame) {
        const turnBefore = state.treasure!.turn;
        const before = turnBefore?.rolls.length ?? 0;
        if (state.phase === "choosing" && now >= state.endsAt - 5000) TreasureTrail.input(state, state.chooser!, { kind: "pick", game: state.offer[0] }, now);
        if (state.phase === "ready" && now >= state.endsAt - readyFor + 1500) for (const player of state.players) click(state, player.slot, now);
        const turn = state.treasure!.turn;
        if (state.phase === "board" && turn && turn.next < turn.order.length && now >= turn.opensAt + 300) click(state, turn.order[turn.next], now);
        if (state.phase === "play" && random() < 0.05) click(state, Math.floor(random() * count), now);
        const positions: Positions = Object.fromEntries(state.players.map((player) => [player.slot, { x: 200 + random() * 1500, y: 150 + random() * 800 }]));
        TreasureTrail.tick(state, now, positions, {});
        gems += turnBefore?.rolls.slice(before).filter((roll) => roll.took !== null).length ?? 0;
        state.effects.length = 0;
        phases.add(state.phase);
        if (Math.round(now / frame) % 90) continue;
        try {
            const view = TreasureTrail.view(state, now);
            largestView = Math.max(largestView, JSON.stringify(view).length);
            for (const you of [0, count - 1]) {
                TreasureTrail.draw(fakeContext(), view, null, { now, positions, you });
                TreasureTrail.panel(view, null, you);
                TreasureTrail.control(view, null, you, now);
            }
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
            break;
        }
    }
    const held = state.players.map((player) => state.treasure!.held[player.slot] ?? 0);
    check(`a whole ${long ? "Long" : "Short"} game with ${count} players draws in every phase and ends`, !faults.length && TreasureTrail.over(state) && ["choosing", "ready", "warmUp", "play", "results", "board", "podium", "awards"].every((phase) => phases.has(phase)) && held.reduce((sum, each) => sum + each, 0) === gems, faults.length ? faults.slice(0, 2).join("; ") : `${gems} gems, the winner ${Math.max(...held)}, largest view ${largestView} bytes, ${(now / 60000).toFixed(1)} minutes`);
};

export async function run({ check, fakeContext }: Harness) {
    mapChecks(check);
    turnChecks(check);
    for (const long of [false, true]) for (const count of [2, 10]) wholeGame(count, long, check, fakeContext);
}

import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import type { CursorPartyState } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import { miniGames, readyFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import TreasureTrail from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/TreasureTrail.ts";
import { drawPreview } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Draw.ts";
import { bestWay, boardOf, boards, dropGem, endsOf, gemClear, gemsFor, kindClear, kindCount, kindsOf, mapChoices, roadsOf, toward, waysFrom } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Map.ts";
import type { Board, SpaceKind, Step } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Map.ts";
import { backFor, bagMost, ballEvery, ballSteps, balloonReach, betweenMoves, boltEvery, botGo, burstEvery, cardsOf, chooseFor, coinStars, farSteps, firstMove, flightFor, flights, ghostSteps, ghostWakes, heartsMost, itemRollFor, items, jumpFor, landingOf, lit, luckyStars, newsFor, newsOf, optionsOf as waysOpen, pickGrace, planFor, prices, prizeFor, readFor, rollFor, rushing, rushSteps, shotCount, showFor, shownOf, soonFor, spaceRadius, stepFor, struckFor, tumbleFor, waveEvery, chestHolds, giftFor, merchantStars, merchantStays, preyOf, priceOf, rideFor, roadsFor } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Turn.ts";
import type { Go, Item, Treasure } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Turn.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, boardWidth, edge, hudHeight, paces } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, playersOf } from "../Shared.ts";

export const hubOf = (board: Board): number => board.ways[board.lane.at(-1)!].find((space) => !board.lane.includes(space))!;

export const clickOn = (state: CursorPartyState, slot: number, space: number, now: number) => {
    const spot = boardOf(state.treasure!.board).spaces[space];
    return TreasureTrail.input(state, slot, { kind: "click", x: spot.x, y: spot.y, lag: 0 }, now);
};

const turnOf = (count: number, seed: number, places = [...Array(count).keys()].map((slot) => slot + 1), map?: string) => {
    const state = TreasureTrail.start(playersOf(count), { seed, now: 0, map });
    Object.assign(state, { phase: "results", endsAt: 1000, played: ["targetRush"], results: { game: "targetRush", doubled: false, rows: places.map((place, slot) => ({ slot, place, result: "" })) } });
    TreasureTrail.tick(state, 1000, {}, {});
    state.treasure!.bags = {};
    for (const slot of Object.keys(state.treasure!.pawns)) state.treasure!.pawns[Number(slot)] = hubOf(boardOf(state.treasure!.board));
    Object.assign(state.treasure!.turn!, { opensAt: 1000, prizes: [] });
    TreasureTrail.tick(state, 1000, {}, {});
    state.effects.length = 0;
    return state;
};

const playOut = (state: CursorPartyState, from: number, until: (state: CursorPartyState) => boolean) => {
    let now = from;
    for (; now < from + 240000 && !until(state); now += frame) TreasureTrail.tick(state, now, {}, {});
    return now;
};

const optionsOf = (state: CursorPartyState): Step[] => waysOpen(state.treasure!, state.players, state.treasure!.turn!.go!);

export const playGo = (state: CursorPartyState, now: number, rolled: number, firstOf: (options: Step[]) => number) => {
    const turn = state.treasure!.turn!;
    const go = turn.go!;
    TreasureTrail.input(state, go.slot, { kind: "click", x: 5, y: 900, lag: 0 }, Math.max(now, go.since));
    Object.assign(go, { rolled, left: rolled });
    let at = go.rolledAt! + tumbleFor;
    while (turn.go === go) {
        if (go.stage === "pick") clickOn(state, go.slot, firstOf(optionsOf(state)), at);
        if (go.stage === "gift") playCard(state, at, () => true);
        at = go.until;
        TreasureTrail.tick(state, at, {}, {});
    }
    return at;
};
const firstWay = (options: Step[]) => options[0].path[0];

const longWay = (board: Board) => waysFrom(board, hubOf(board), null, 3).find((option) => option.path.length === 3)!.path;

const linked = (board: Board, one: number, other: number) => board.ways[one].includes(other);

const mapChecks = (check: Check) => {
    const faults: string[] = [];
    for (const board of boards) {
        const joined = board.far[0].every((steps) => steps !== Infinity);
        const ways = board.ways.map((each) => each.length);
        const inside = board.spaces.every((space) => space.y - spaceRadius >= hudHeight + 8 && space.y + spaceRadius <= boardHeight - hudHeight && space.x - spaceRadius >= edge && space.x + spaceRadius <= boardWidth - edge);
        const closest = Math.min(...board.spaces.flatMap((space, index) => board.spaces.slice(index + 1).map((other) => Math.hypot(space.x - other.x, space.y - other.y))));
        const marked = [...board.lane, board.lair, ...board.portals.flat()];
        if (!joined) faults.push(`${board.id} not joined`);
        if (ways.some((count, space) => (space === board.start ? count !== 1 : count < 2 || count > 4))) faults.push(`${board.id} ways ${Math.min(...ways)} to ${Math.max(...ways)}`);
        if (!inside) faults.push(`${board.id} off the play area`);
        if (closest < spaceRadius * 2 + 8) faults.push(`${board.id} spaces ${closest.toFixed(0)} px apart`);
        if (new Set(marked).size !== marked.length || board.portals.flat().some((space) => board.ways[space].length !== 2)) faults.push(`${board.id} marks`);
        if (!/^Suits \d+ to \d+ Players$/.test(board.about)) faults.push(`${board.id} about`);
    }
    const sizes = boards.map((board) => board.spaces.length);
    check("six boards of 40 to 90 spaces, all joined, 2 to 4 ways out of each but the start, clear of the bars and each other, start, lair and portals apart", !faults.length && sizes.join() === "77,75,69,54,90,40" && TreasureTrail.maps.map((map) => map.id).join() === "cloudCastle,lavaLagoon,lostTemple,frostPeak,pirateCove,neonHarbor", faults.length ? faults.join("; ") : sizes.join());

    const chosen = (picked: string | null) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((players) => TreasureTrail.mapFor(players, picked));
    const suited = chosen(null);
    check("the smallest board that suits the players is suggested, listed with how many it suits", suited.join() === "cloudCastle,cloudCastle,cloudCastle,lavaLagoon,lavaLagoon,lostTemple,lostTemple,frostPeak,pirateCove,neonHarbor" && TreasureTrail.maps[1].about === "Suits 4 to 5 Players", suited.join());
    const [small, big, unknown] = ["cloudCastle", "neonHarbor", "moon"].map(chosen);
    check("a board picked by hand stays while it has room for everybody, which Cloud Castle has for 6", small.join() === [...Array<string>(6).fill("cloudCastle"), ...suited.slice(6)].join() && big.every((id) => id === "neonHarbor") && unknown.join() === suited.join() && TreasureTrail.maps.map(({ most = 10 }) => most).join() === "6,10,10,10,10,10", small.join());

    const roadFaults: string[] = [];
    for (const board of boards) {
        const junctions = board.ways.filter((each) => each.length > 2).length;
        let longest = 0;
        board.ways.forEach((each, space) => {
            if (each.length < 3) return;
            for (const first of each) {
                let [before, at, run] = [space, first, 0];
                while (board.ways[at].length === 2 && !board.lane.includes(at) && run < board.spaces.length) {
                    run += 1;
                    [before, at] = [at, board.ways[at].find((other) => other !== before)!];
                }
                longest = Math.max(longest, run);
            }
        });
        const gaps = board.links.map(([one, other]) => Math.hypot(board.spaces[one].x - board.spaces[other].x, board.spaces[one].y - board.spaces[other].y));
        if (junctions * 6 < board.spaces.length || longest > 5 || Math.min(...gaps) < 80 || Math.max(...gaps) > 125) roadFaults.push(`${board.id}: ${junctions} junctions, ${longest} plain spaces in a row, gaps ${Math.min(...gaps).toFixed(0)} to ${Math.max(...gaps).toFixed(0)} px`);
    }
    check("every board is a net of roads: a junction for every 6 spaces at least, 5 plain spaces in a row at most, spaces 80 to 125 px apart", !roadFaults.length, roadFaults.join("; "));

    const mirrors = boards.map((board) => {
        const [left, right] = [Math.min(...board.spaces.map((space) => space.x)), Math.max(...board.spaces.map((space) => space.x))];
        const [top, bottom] = [Math.min(...board.spaces.map((space) => space.y)), Math.max(...board.spaces.map((space) => space.y))];
        const shareOf = (flip: (space: { x: number; y: number }) => { x: number; y: number }) => board.spaces.filter((space) => board.spaces.some((other) => Math.hypot(flip(space).x - other.x, flip(space).y - other.y) < spaceRadius)).length / board.spaces.length;
        return Math.max(shareOf(({ x, y }) => ({ x: left + right - x, y })), shareOf(({ x, y }) => ({ x, y: top + bottom - y })), shareOf(({ x, y }) => ({ x: left + right - x, y: top + bottom - y })));
    });
    check("no board mirrors itself: flipped or turned round, under half its spaces land on another", mirrors.every((share) => share < 0.5), mirrors.map((share) => `${(share * 100).toFixed(0)}%`).join(", "));

    const kindFaults: string[] = [];
    for (const board of boards) {
        const layouts = new Set<string>();
        for (let seed = 1; seed <= 200; seed++) {
            const kinds = kindsOf(board, seeded(seed));
            const spaces = Object.keys(kinds).map(Number);
            layouts.add(JSON.stringify(kinds));
            const counts = (["shop", "gift", "lucky", "again", "heal"] as SpaceKind[]).map((kind) => spaces.filter((space) => kinds[space] === kind).length - kindCount(board, kind));
            const marked = [...board.lane, board.lair, ...board.portals.flat()];
            const apart = spaces.every((space) => board.ways[space].length === 2 && [...marked, ...spaces.filter((other) => other !== space)].every((other) => board.far[other][space] >= kindClear));
            if (counts.some((off) => off !== 0) || !apart) kindFaults.push(`${board.id} seed ${seed}: ${counts.join(", ")} off`);
        }
        const hearts = Array.from({ length: 50 }, (_, seed) => kindsOf(board, seeded(seed))).flatMap((kinds) => board.spaces.flatMap((_, space) => (kinds[space] === "heal" ? [board.far[board.lair][space]] : [])));
        if (Math.min(...hearts) < 4) kindFaults.push(`${board.id} has a healing space ${Math.min(...hearts)} steps from the ghost`);
        if (layouts.size < 190) kindFaults.push(`${board.id} only ${layouts.size} layouts`);
    }
    check("over 200 seeds each board gets a gift for every 8 spaces, a lucky space and a Roll Again for every 12 and a healing one for every 24, on plain stretches, 2 steps from each other and from the start, the lair and the portals, the healing ones 4 from the ghost's home", !kindFaults.length, kindFaults.slice(0, 2).join("; "));
};

const reachChecks = (check: Check) => {
    const faults: string[] = [];
    const counts = new Set<number>();
    for (const board of boards) {
        const onward = (from: number) => board.ways[from].filter((space) => !board.lane.includes(space) || board.lane.indexOf(space) === board.lane.indexOf(from) + 1 && board.lane.includes(from));
        for (let from = 0; from < board.spaces.length; from++) {
            for (const before of [null, ...board.ways[from].filter((space) => !board.lane.includes(from) || board.lane.includes(space))]) {
                for (let left = 1; left <= 6; left++) {
                    const options = waysFrom(board, from, before, left);
                    counts.add(options.length);
                    const open = onward(from).filter((space) => space !== before);
                    if (!open.length) continue;
                    if (options.map((option) => option.path[0]).join() !== open.join()) faults.push(`${board.id} from ${from} misses a way`);
                    for (const { end, path } of options) {
                        const walked = [from, ...path];
                        const steps = path.every((space, index) => linked(board, walked[index], space) && (index === 0 || space !== walked[index - 1]));
                        const through = path.slice(0, -1).every((space, index) => onward(space).filter((next) => next !== walked[index]).length === 1);
                        const stops = path.length === left || (path.length < left && board.ways[end].length > 2);
                        if (path.at(-1) !== end || !steps || !through || !stops) faults.push(`${board.id} from ${from} with ${left} to ${end}`);
                    }
                }
            }
        }
    }
    check("every way on from a space but the one walked in by can be picked, each running to the next fork or the last step, never turning back", !faults.length && [...counts].sort().join() === "1,2,3,4", faults.slice(0, 2).join("; "));

    let endsWrong = 0;
    for (const board of boards) {
        const walkOn = (at: number, before: number | null, left: number): number[] => (left === 0 ? [at] : waysFrom(board, at, before, left).flatMap(({ end, path }) => walkOn(end, path.at(-2) ?? at, left - path.length)));
        for (let from = 0; from < board.spaces.length; from += 7)
            for (const { path, end } of waysFrom(board, from, null, 6)) {
                const real = [...new Set(walkOn(end, path.at(-2) ?? from, 6 - path.length))].sort((one, other) => one - other);
                if (endsOf(board, from, path[0], 6).sort((one, other) => one - other).join() !== real.join()) endsWrong++;
            }
    }
    check("the ends ringed for a direction are exactly those its forks can lead to", endsWrong === 0, `${endsWrong} wrong`);

    const board = boards[0];
    const from = hubOf(board);
    const [one, other] = board.ways[from];
    const greedy = bestWay(board, from, null, 1, [other], () => false).first === other;
    const safe = bestWay(board, from, null, 1, [], (space) => space !== other).first === other;
    const far = board.far[from].indexOf(Math.max(...board.far[from]));
    const nearer = board.far[far][bestWay(board, from, null, 1, [far], () => false).first] === Math.min(...board.ways[from].filter((space) => !board.lane.includes(space)).map((space) => board.far[far][space]));
    const long = waysFrom(board, from, null, 6).filter((option) => option.path.length > 1);
    const rich = long.every((option) => bestWay(board, from, null, 2, [option.path[0], option.path[1], option.path[0] === one ? other : one], () => false).first === option.path[0]);
    check("the pick for someone away takes the way with the most gems, else ends on something good, else nearest a gem", greedy && safe && nearer && long.length > 0 && rich);

    let wrong = 0;
    for (const each of boards) {
        for (let target = 0; target < each.spaces.length; target += 5) {
            const path = toward(each, each.lair, target, ghostSteps);
            const nearer = path.every((space, index) => each.far[target][space] === each.far[target][each.lair] - index - 1);
            if (path.length !== Math.min(ghostSteps, each.far[target][each.lair]) || !nearer) wrong++;
        }
    }
    check("the ghost walks 3 steps at most, each one nearer its prey, and stops on it", wrong === 0 && ghostSteps === 3, `${wrong} wrong`);
};

const gemChecks = (check: Check) => {
    const [wide, small] = ["neonHarbor", "cloudCastle"].map((map) => [2, 3, 4, 5, 6, 8, 10].map((count) => gemsFor(count, boardOf(map))).join());
    const starts = [2, 6, 10].map((count) => TreasureTrail.start(playersOf(count), { seed: 3, now: 0 }).treasure!.gems.length);
    check("two more gems lie on the board than players, ten and one for every 6 spaces at most", wide === "4,5,6,7,8,10,10" && small === "4,5,6,6,6,6,6" && starts.join() === "4,8,10", `${wide} and ${small}`);

    let unclear = 0;
    let onSpecial = 0;
    let crowded = 0;
    for (const board of boards) {
        for (let seed = 1; seed <= 300; seed++) {
            const random = seeded(seed);
            const kinds = kindsOf(board, random);
            const pawns = [...Array(1 + (seed % 10)).keys()].map(() => Math.floor(random() * board.spaces.length));
            const gems = [Math.floor(random() * board.spaces.length)];
            const blocked = [...board.lane, board.lair, ...board.portals.flat(), ...Object.keys(kinds).map(Number)];
            const dropped = dropGem(board, random, Object.keys(kinds).map(Number), pawns, gems, pawns[0]);
            const clearOf = (space: number) => Math.min(...[...pawns, ...gems].map((other) => board.far[other][space]));
            const possible = board.spaces.some((spot, space) => !blocked.includes(space) && board.ways[space].length === 2 && !pawns.includes(space) && !gems.includes(space) && clearOf(space) >= gemClear);
            if (blocked.includes(dropped) || board.ways[dropped].length !== 2 || pawns.includes(dropped) || gems.includes(dropped)) onSpecial++;
            if (!possible) crowded++;
            else if (clearOf(dropped) < gemClear) unclear++;
        }
    }
    check("a new gem lands on a free plain space and never a fork, 3 steps at least from every pawn and gem", unclear === 0 && onSpecial === 0 && crowded < 20, `${unclear} too near, ${onSpecial} on a special space, ${crowded} with no space that far`);
    const packed = boards.filter((board) => {
        const every = board.spaces.map((spot, space) => space);
        const gems = every.filter((space) => board.ways[space].length === 2).slice(0, gemsFor(10, board) + 1);
        const landed = dropGem(board, seeded(1), every, every, gems, 0);
        return board.spaces[landed] === undefined || gems.includes(landed);
    });
    check("a gem still finds a space when every plain one is taken", !packed.length, packed.map((board) => board.id).join());
};

const turnChecks = (check: Check) => {
    const orders = new Set<string>();
    let orderWrong = 0;
    for (let seed = 1; seed <= 400; seed++) {
        const turn = turnOf(4, seed, [2, 4, 1, 2]).treasure!.turn!;
        const order = [turn.go!.slot, ...turn.next];
        if (seed <= 20) orders.add(order.join());
        if (order.length !== 4 || order[0] !== 2 || order[3] !== 1) orderWrong++;
    }
    check("players go in the order they placed, tied players first in an order the seed draws", orderWrong === 0 && orders.size === 2, [...orders].join(" | "));

    const tied = turnOf(3, 5, [1, 1, 1]);
    const went: number[][] = [];
    for (let round = 0; round < 6; round++) {
        const turn = tied.treasure!.turn!;
        went.push(turn.go ? [turn.go.slot, ...turn.next] : turn.next);
        Object.assign(tied, { phase: "results", endsAt: 200000 * (round + 1), results: { game: "targetRush", doubled: false, rows: [0, 1, 2].map((slot) => ({ slot, place: 1, result: "" })) } });
        TreasureTrail.tick(tied, 200000 * (round + 1), {}, {});
    }
    check("tied players take turns: whoever went later last time goes first", went.every((order, round) => order.length === 3 && (round === 0 || order.join() === [...went[round - 1]].reverse().join())), went.join(" | "));

    const rolls = [0, 0, 0, 0, 0, 0];
    const again: string[] = [];
    let cheated = 0;
    for (let seed = 1; seed <= 1200; seed++) {
        const state = turnOf(2, seed);
        const go = state.treasure!.turn!.go!;
        TreasureTrail.input(state, 1, { kind: "click", x: 900, y: 500, lag: 0 }, 1500);
        if (go.stage !== "roll") cheated++;
        TreasureTrail.input(state, 0, { kind: "click", x: 900, y: 500, lag: 0, rolled: 6 }, 1500);
        rolls[go.rolled! - 1]++;
        if (seed === 9) again.push(String(go.rolled));
    }
    const twin = turnOf(2, 9);
    TreasureTrail.input(twin, 0, { kind: "click", x: 1, y: 900, lag: 0 }, 1900);
    check("a click rolls the die, only for the player whose go it is, 1 to 6 from the party's seed, each about a sixth of the time", cheated === 0 && again[0] === String(twin.treasure!.turn!.go!.rolled) && rolls.every((count) => Math.abs(count / 1200 - 1 / 6) < 0.035), rolls.join(", "));

    const state = turnOf(3, 11);
    const treasure = state.treasure!;
    treasure.gems = [];
    const turn = treasure.turn!;
    const board = boardOf(treasure.board);
    const go = turn.go!;
    const opened = go.until - rollFor;
    TreasureTrail.input(state, 0, { kind: "click", x: 960, y: 540, lag: 0 }, opened + 700);
    Object.assign(go, { rolled: 1, left: 1 });
    const mine = optionsOf(state);
    const tooSoon = go.rolledAt! + tumbleFor - 1;
    clickOn(state, 0, mine[0].end, tooSoon);
    const early = go.stage === "pick" && go.rolledAt === opened + 700;
    const open = tooSoon + 1;
    const notAWay = board.spaces.findIndex((spot) => mine.every((option) => [treasure.pawns[0]!, ...option.path].every((space) => Math.hypot(spot.x - board.spaces[space].x, spot.y - board.spaces[space].y) > 80)));
    clickOn(state, 0, notAWay, open);
    clickOn(state, 1, mine[0].end, open);
    const off = go.stage === "pick" && turn.moves.length === 0;
    const controls = [0, 1, 2].map((slot) => TreasureTrail.control(TreasureTrail.view(state, open), null, slot, open).mode);
    state.effects.length = 0;
    clickOn(state, 0, mine[0].end, open + 10);
    const ticks = state.effects.filter((effect) => effect.kind === "sound" && effect.name === "tick" && effect.slot === 0).length;
    clickOn(state, 0, mine.at(-1)!.end, open + 20);
    const move = turn.moves[0];
    const walks = turn.moves.length === 1 && move.path.at(-1) === mine[0].end && move.at === open + 10 + firstMove && move.path.length === 1 && ticks === 1;
    check("a click on a direction walks it once, with a tick to you alone; before the die lands, off every way or from anyone else is nothing", early && off && walks);
    check("only the player whose go it is points, seen by everyone, and nobody while a pawn walks", controls.join() === "point,none,none" && TreasureTrail.control(TreasureTrail.view(state, open + 20), null, 0, open + 20).mode === "none" && !JSON.stringify(TreasureTrail.view(state, open).marks).includes("hidden"));
    const view = TreasureTrail.view(state, open + 20);
    check("the board keeps no secret: the view says whose go, the number, the walk and who comes next", view.treasure!.turn!.go!.slot === 0 && view.treasure!.turn!.next.join() === "1,2" && TreasureTrail.secret(state, 0, open + 20) === null);

    const until = go.until;
    const landed = landingOf(move) + (move.warp === null ? 0 : 400);
    TreasureTrail.tick(state, until - 1, {}, {});
    const waited = turn.go!.slot === 0;
    TreasureTrail.tick(state, until, {}, {});
    check("pawns walk one after another, 250 ms a step, the next player rolling 650 ms after the last one stands", waited && until === landed + betweenMoves && betweenMoves === 650 && turn.go!.slot === 1 && turn.go!.stage === "roll" && turn.next.join() === "2" && stepFor === 250);

    const forks = turnOf(2, 13);
    const forkTurn = forks.treasure!.turn!;
    const forkGo = forkTurn.go!;
    forks.treasure!.kinds = {};
    TreasureTrail.input(forks, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1500);
    Object.assign(forkGo, { rolled: 12, left: 12 });
    const asked: string[] = [];
    let forkAt = forkGo.rolledAt! + tumbleFor;
    while (forkTurn.go === forkGo) {
        if (forkGo.stage === "pick") {
            const ways = optionsOf(forks);
            const behind = forkGo.before !== null && ways.some((option) => option.path[0] === forkGo.before);
            asked.push(`${ways.length > 1 && !behind && forkGo.until === forkGo.since + planFor + (asked.length ? 0 : tumbleFor)}`);
            clickOn(forks, 0, ways.at(-1)!.path[0], forkAt);
        }
        const points = TreasureTrail.control(TreasureTrail.view(forks, forkAt), null, 0, forkAt).mode === "point";
        if (points !== forkGo.left > 0) asked.push("pointer");
        forkAt = forkGo.until;
        TreasureTrail.tick(forks, forkAt, {}, {});
    }
    const steps = forkTurn.moves.map((each) => each.path.length);
    const joined = forkTurn.moves.every((each, index) => index === 0 || (each.from === forkTurn.moves[index - 1].path.at(-1) && each.at >= landingOf(forkTurn.moves[index - 1])));
    check("a roll stops at every fork for a new direction, never back, until every step is walked", steps.length > 2 && asked.length === steps.length && asked.every((each) => each === "true") && joined && steps.reduce((sum, each) => sum + each, 0) === 12, `${steps.join("+")}, ${asked.join()}`);

    const slow = turnOf(3, 12);
    slow.treasure!.kinds = {};
    const slowTurn = slow.treasure!.turn!;
    const slowGo = slowTurn.go!;
    const rollEnds = slowGo.until;
    TreasureTrail.tick(slow, rollEnds + pickGrace - 1, {}, {});
    const held = slowGo.stage === "roll";
    TreasureTrail.tick(slow, rollEnds + pickGrace, {}, {});
    const rolled = slowGo.stage === "pick" && slowGo.until === slowGo.rolledAt! + tumbleFor + planFor;
    const pickEnds = slowGo.until;
    TreasureTrail.tick(slow, pickEnds + pickGrace - 1, {}, {});
    const heldAgain = slowGo.stage === "pick";
    TreasureTrail.tick(slow, pickEnds + pickGrace, {}, {});
    const walked = slowGo.stage === "walk";
    const alone = playOut(slow, pickEnds + pickGrace, () => slowTurn.go !== slowGo) - pickEnds < 6 * 1300 + betweenMoves + 1000;
    const wholly = slowTurn.moves.reduce((sum, each) => sum + each.path.length, 0) === slowGo.rolled;
    const awayFrom = slowGo.until + frame;
    TreasureTrail.away(slow, 1, true, awayFrom);
    TreasureTrail.tick(slow, awayFrom + frame, {}, {});
    const awayGo = slowTurn.go!;
    const atOnce = awayGo.slot === 1 && awayGo.stage === "pick";
    TreasureTrail.tick(slow, awayGo.rolledAt! + tumbleFor + readFor, {}, {});
    check("8 s without a click rolls and 12 s more picks that fork and every one after, clicks still on their way waited for 150 ms; someone away rolls at once and walks once the number was read", held && rolled && heldAgain && walked && alone && wholly && atOnce && awayGo.stage === "walk" && rollFor === 8000 && planFor === 12000 && pickGrace === 150);
};

export const staged = (count: number, seed: number, setUp: (treasure: Treasure, board: Board) => void, map?: string) => {
    const state = turnOf(count, seed, undefined, map);
    const treasure = state.treasure!;
    const board = boardOf(treasure.board);
    treasure.kinds = {};
    treasure.gems = [];
    setUp(treasure, board);
    return { state, treasure, board, turn: treasure.turn! };
};

const moveChecks = (check: Check) => {
    const race = staged(2, 21, (treasure, board) => {
        const long = waysFrom(board, hubOf(board), null, 3).find((option) => option.path.length === 3)!;
        treasure.gems = long.path.slice(0, 2);
        treasure.kinds = { [long.path[2]]: "lucky" };
    });
    const [near, next] = race.treasure.gems;
    const then = playGo(race.state, 1500, 3, () => near);
    const left = race.treasure.gems.slice();
    playGo(race.state, then, 1, () => near);
    const [first, second] = race.turn.moves;
    const both = first.took.map((take) => take.gem).join() === `${near},${next}` && first.path.length === 3 && race.treasure.held[0] === 2 && first.found === "lucky";
    const timed = first.took.every((take, index) => take.at === first.at + (index + 1) * stepFor);
    const fresh = !left.includes(near) && first.took.some((take) => take.drop !== null) && first.took.every((take) => take.drop === null || !first.path.includes(take.drop));
    const sounds = race.state.effects.flatMap((effect) => (effect.kind === "sound" && effect.name === "gem" ? [effect.at] : []));
    check("every gem walked over is taken as the pawn passes and the walk goes on to its last step; new ones land off its path, and the next pawn finds nothing", both && timed && fresh && second.took.length === 0 && sounds.join() === first.took.map((take) => take.at).join(), JSON.stringify(race.turn.moves));

    const passed = staged(2, 25, (treasure, board) => {
        const long = waysFrom(board, hubOf(board), null, 3).find((option) => option.path.length === 3)!;
        treasure.kinds = { [long.path[0]]: "again", [long.path[1]]: "gift" };
        treasure.traps = { [long.path[1]]: 1 };
    });
    const passedFirst = Number(Object.keys(passed.treasure.kinds).find((space) => passed.treasure.kinds[Number(space)] === "again"));
    playGo(passed.state, 1500, 3, () => passedFirst);
    check("gifts, extra goes and traps walked past do nothing, only the last step lands", passed.turn.moves.length === 1 && passed.turn.moves[0].found === null && passed.turn.go!.slot === 1 && !passed.treasure.bags[0]?.length && Object.keys(passed.treasure.traps).length === 1, JSON.stringify(passed.turn.moves));

    const special = staged(2, 22, (treasure, board) => {
        const [one, other] = board.ways[hubOf(board)];
        Object.assign(treasure.kinds, { [one]: "lucky", [other]: "again" });
    });
    const [luckyAt, againAt] = special.board.ways[hubOf(special.board)];
    const before = special.state.players.map((player) => player.score);
    const after = playGo(special.state, 1500, 1, () => luckyAt);
    const more = playGo(special.state, after, 1, () => againAt);
    const lucky = special.state.players[0].score === before[0] + luckyStars && special.turn.moves[0].found === "lucky" && luckyStars === 2;
    const another = special.turn.moves[1].found === "again" && special.turn.go?.slot === 1 && special.turn.go.stage === "roll" && special.turn.go.rolled === null && special.turn.go.again === 0;
    special.treasure.kinds = {};
    playGo(special.state, more, 1, firstWay);
    check("a lucky space pays 2 stars; Roll Again gives one whole go more at once, then the turn goes on", lucky && another && special.turn.go === null && special.turn.moves.length === 3, JSON.stringify(special.turn.moves));

    const warp = staged(2, 23, (treasure, board) => (treasure.pawns[0] = board.ways[board.portals[0][0]][0]));
    const [portal, twin] = warp.board.portals[0];
    playGo(warp.state, 1500, 1, () => portal);
    check("landing on a portal carries the pawn to its twin", warp.turn.moves[0].warp === twin && warp.treasure.pawns[0] === twin && warp.turn.moves[0].path.join() === String(portal));
};

const playCard = (state: CursorPartyState, now: number, wanted: (card: ReturnType<typeof cardsOf>[number]) => boolean) => {
    const card = cardsOf(state.treasure!, state.players).find(wanted)!;
    const { slot, stage, since } = state.treasure!.turn!.go!;
    return TreasureTrail.input(state, slot, { kind: "click", x: card.x + card.width / 2, y: card.y + card.height / 2, lag: 0 }, stage === "roll" ? now : Math.max(now, since + paces.deal));
};

const itemChecks = (check: Check) => {
    const won = TreasureTrail.start(playersOf(3), { seed: 51, now: 0 });
    Object.assign(won, { phase: "results", endsAt: 1000, played: ["targetRush"], results: { game: "targetRush", doubled: false, rows: [1, 1, 3].map((place, slot) => ({ slot, place, result: "" })) } });
    TreasureTrail.tick(won, 1000, {}, {});
    const prizes = won.treasure!.turn!.prizes;
    const opens = won.treasure!.turn!.opensAt === 1000 + prizeFor && won.treasure!.turn!.go === null;
    const prized = prizes.map((prize) => prize.slot).join() === "0,1" && prizes.every((prize) => won.treasure!.bags[prize.slot]!.join() === prize.item) && !won.treasure!.bags[2];
    const seen = new Set<Item>();
    let bagWrong = 0;
    for (let seed = 1; seed <= 400; seed++) {
        const gift = staged(2, seed, (treasure, board) => {
            for (const next of board.ways[hubOf(board)]) treasure.kinds[next] = "gift";
            treasure.bags = { 1: ["shield", "swap"] };
        });
        const then = playGo(gift.state, 1500, 1, firstWay);
        const [first] = gift.turn.moves;
        seen.add(first.gift!);
        if (first.found !== "gift" || gift.treasure.bags[0]!.join() !== first.gift) bagWrong++;
        gift.turn.go!.item = "twice";
        playGo(gift.state, then, 1, firstWay);
        const bag = gift.treasure.bags[1]!;
        if (bag.length !== bagMost || new Set(bag).size !== bagMost) bagWrong++;
    }
    const full = staged(2, 52, (treasure, board) => {
        for (const next of board.ways[hubOf(board)]) treasure.kinds[next] = "gift";
        treasure.bags = { 0: ["shield", "trap", "swap"] };
    });
    playGo(full.state, 1500, 1, firstWay);
    const starred = full.turn.moves[0].gift === null && full.treasure.bags[0]!.length === bagMost && bagMost === 3 && full.state.players[0].score === luckyStars;
    check("a mini game's winners and gift spaces give an item, never one already held, three at most, 2 stars when the bag is full", prized && opens && bagWrong === 0 && seen.size === items.length && starred, `${bagWrong} wrong, ${seen.size} kinds seen`);

    const double = staged(2, 53, (treasure) => (treasure.bags = { 0: ["twice", "shield"] }));
    double.turn.go!.until = 1000 + itemRollFor;
    const cards = cardsOf(double.treasure, double.state.players);
    TreasureTrail.input(double.state, 0, { kind: "click", x: cards[0].x - 40, y: cards[0].y + 10, lag: 0 }, 1500);
    const missed = double.turn.go!.stage === "roll";
    playCard(double.state, 1600, (card) => card.item === "twice");
    const spent = double.treasure.bags[0]!.join() === "shield" && double.turn.go!.item === "twice" && cardsOf(double.treasure, double.state.players).length === 0 && double.turn.go!.until === 1600 + soonFor + rollFor;
    TreasureTrail.input(double.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1600 + soonFor - 1);
    const seenFirst = double.turn.go!.stage === "roll" && soonFor === 250;
    TreasureTrail.input(double.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1600 + soonFor);
    const sum = double.turn.go!.dice.length === 2 && double.turn.go!.rolled === double.turn.go!.dice[0] + double.turn.go!.dice[1];
    check("Double Dice rolls two dice for their sum, one item a go, the roll 250 ms after it, and a click beside a card rolls nothing", cards.length === 2 && missed && spent && seenFirst && sum, JSON.stringify(double.turn.go));

    const lucky = staged(2, 54, (treasure) => (treasure.bags = { 0: ["number"] }));
    playCard(lucky.state, 1500, (card) => card.item === "number");
    const asks = lucky.turn.go!.stage === "choose" && lucky.turn.go!.until === 1500 + chooseFor && cardsOf(lucky.treasure, lucky.state.players).map((card) => card.number).join() === "1,2,3,4,5,6";
    playCard(lucky.state, 1800, (card) => card.number === 5);
    const five = lucky.turn.go!.stage === "pick" && lucky.turn.go!.rolled === 5 && !lucky.treasure.bags[0]!.length;
    const kept = staged(2, 55, (treasure) => (treasure.bags = { 0: ["number"] }));
    playCard(kept.state, 1500, (card) => card.item === "number");
    TreasureTrail.tick(kept.state, 1500 + chooseFor + pickGrace, {}, {});
    check("Lucky Die walks the number picked, and stays in the bag when nothing was picked within 12 s", asks && five && kept.turn.go!.stage === "pick" && kept.turn.go!.item === null && kept.treasure.bags[0]!.join() === "number");

    const swap = staged(3, 56, (treasure) => {
        treasure.bags = { 0: ["swap"] };
        treasure.pawns[2] = 30;
    });
    playCard(swap.state, 1500, (card) => card.item === "swap");
    const rivals = cardsOf(swap.treasure, swap.state.players).map((card) => card.slot).join();
    playCard(swap.state, 1900, (card) => card.slot === 2);
    check("Swap trades places with the rival picked, none on your own space, then the player rolls", rivals === "2" && swap.treasure.pawns[0] === 30 && swap.treasure.pawns[2] === hubOf(swap.board) && swap.turn.jumps.length === 2 && swap.turn.go!.stage === "roll" && swap.turn.go!.until === 1900 + soonFor + rollFor);

    const pulls = (steps: number) => {
        const magnet = staged(2, 57, (treasure, board) => {
            treasure.bags = { 0: ["magnet"] };
            const [end] = board.ways[hubOf(board)];
            treasure.gems = [board.far[end].findIndex((far, space) => far === steps && board.far[hubOf(board)][space] > 1)];
        });
        const [gem] = magnet.treasure.gems;
        playCard(magnet.state, 1500, (card) => card.item === "magnet");
        playGo(magnet.state, 1600, 1, firstWay);
        return magnet.turn.moves[0].took[0]?.gem === gem && magnet.treasure.held[0] === 1;
    };
    check("a Magnet pulls in a gem 3 steps from where you land, never one 4 steps away", pulls(3) && pulls(1) && !pulls(4));

    const withItem = (item: Item, steps: number, setUp: (treasure: Treasure, board: Board) => void = () => {}) => {
        const one = staged(2, 64, (treasure, board) => {
            treasure.bags = { 0: [item] };
            setUp(treasure, board);
        });
        playCard(one.state, 1500, (card) => card.item === item);
        return { ...one, from: one.treasure.pawns[0]!, then: playGo(one.state, 1600, steps, firstWay) };
    };
    const encore = withItem("again", 1);
    const twice = encore.turn.go!.slot === 0 && encore.turn.go!.item === null;
    playGo(encore.state, encore.then, 1, firstWay);
    const walked = withItem("stars", 5);
    const golden = withItem("gold", 1, (treasure, board) => (treasure.gems = [board.ways[hubOf(board)][0]]));
    const flown = withItem("balloon", 1, (treasure, board) => (treasure.gems = [board.far[hubOf(board)].indexOf(Math.max(...board.far[hubOf(board)]))]));
    check("Encore gives a second go, Star Trail a star every 2 steps, Golden Touch counts gems double and Balloon flies 3 steps from the farthest gem", twice && encore.turn.go!.slot === 1 && walked.state.players[0].score === 2 && golden.treasure.held[0] === 2 && flown.turn.jumps.length === 1 && flown.board.far[flown.treasure.gems[0]][flown.from] === balloonReach, JSON.stringify([walked.state.players[0].score, golden.treasure.held, flown.turn.jumps]));

    const trapped = (shielded: boolean) => {
        const trap = staged(2, 58, (treasure, board) => {
            treasure.bags = { 0: ["trap"] };
            treasure.pawns[0] = board.ways[hubOf(board)][0];
            if (shielded) treasure.shields = [1];
        });
        const under = trap.treasure.pawns[0]!;
        trap.state.players[1].score = 2;
        playCard(trap.state, 1500, (card) => card.item === "trap");
        const lies = trap.treasure.traps[under] === 0;
        const then = playGo(trap.state, 1600, 1, firstWay);
        playGo(trap.state, then, 1, () => under);
        return { ...trap, lies, under, move: trap.turn.moves[1] };
    };
    const open = trapped(false);
    const guardedTrap = trapped(true);
    const caught = open.lies && open.move.found === "trap" && open.move.owner === 0 && open.turn.go === null && open.state.players[0].score === 2 && open.state.players[1].score === 0 && open.treasure.traps[open.under] === undefined;
    const held = guardedTrap.move.blocked && !guardedTrap.treasure.shields.length && guardedTrap.state.players[1].score === 2;
    const own = staged(2, 59, (treasure, board) => (treasure.traps = { [board.ways[hubOf(board)][0]]: 0 }));
    playGo(own.state, 1500, 1, () => own.board.ways[hubOf(own.board)][0]);
    const idle = staged(2, 60, (treasure, board) => Object.assign(treasure, { bags: { 0: ["trap"] }, pawns: { 0: board.start, 1: board.start } }));
    const barred = cardsOf(idle.treasure, idle.state.players)[0].idle === "Not on this space";
    playCard(idle.state, 1500, () => true);
    check("a Trap hands over 2 stars at most from the next rival to stop there, spares its owner, cannot lie on a special space, and a Shield takes the blow", caught && held && own.turn.moves[0].found === null && own.treasure.traps[own.turn.moves[0].path[0]] === 0 && barred && idle.turn.go!.item === null, JSON.stringify([open.move, guardedTrap.move]));

    const shield = staged(2, 61, (treasure) => (treasure.bags = { 0: ["shield"] }));
    playCard(shield.state, 1500, (card) => card.item === "shield");
    const worn = shield.treasure.shields.join() === "0";
    const haunted = staged(2, 62, (treasure, board) => {
        treasure.pawns[0] = board.ways[board.lair][0];
        treasure.held = { 0: 2 };
        treasure.shields = [0];
    });
    playGo(haunted.state, playGo(haunted.state, 1500, 1, firstWay), 1, firstWay);
    const haunt = haunted.turn.haunt!;
    check("a Shield blocks one catch of the ghost, then it is gone", worn && haunt.caught === 0 && haunt.blocked && haunt.drop === null && haunted.treasure.held[0] === 2 && !haunted.treasure.shields.length);

    const bot = staged(2, 63, () => {});
    const page = { slot: 0, now: 5000, at: { x: 0, y: 0 }, positions: {}, luck: () => 0.5 };
    check("a bot clicks only in its own go, after thinking a moment", botGo(bot.treasure, bot.state.players, page)?.click === true && botGo(bot.treasure, bot.state.players, { ...page, slot: 1 }) === null && botGo(bot.treasure, bot.state.players, { ...page, now: 1100 }) === null);
};

const armed = (item: Item, setUp: (treasure: Treasure, board: Board) => void = () => {}, count = 2) =>
    staged(count, 71, (treasure, board) => {
        treasure.bags = { 0: [item] };
        treasure.pawns[1] = board.ways[hubOf(board)][0];
        setUp(treasure, board);
    });

const weaponChecks = (check: Check) => {
    const shoot = (item: Item, setUp?: (treasure: Treasure, board: Board) => void) => {
        const shot = armed(item, setUp);
        playCard(shot.state, 1500, (card) => card.item === item);
        if (shot.turn.go!.stage === "choose") playCard(shot.state, 1800, (card) => card.slot === 1);
        return { ...shot, use: shot.turn.uses[0] };
    };
    const rocket = shoot("rocket");
    const landsAt = rocket.use.lands;
    const waits = landsAt === 1800 + flightFor && rocket.turn.go!.since === landsAt + struckFor && rocket.turn.go!.stage === "roll";
    TreasureTrail.input(rocket.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, landsAt);
    const held = rocket.turn.go!.stage === "roll";
    TreasureTrail.input(rocket.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, landsAt + struckFor);
    const left = [rocket, shoot("sling"), shoot("bomb"), shoot("storm")].map((shot) => shot.treasure.hearts[1]);
    check("a Rocket and a Bomb take 3 hearts, a Slingshot and a Thunderstorm 2, and the roll waits until it was seen", left.join() === "2,3,2,3" && waits && held && rocket.turn.go!.rolled !== null && !rocket.treasure.bags[0]!.length, left.join());

    const out = shoot("rocket", (treasure) => Object.assign(treasure, { hearts: { 1: 2 }, held: { 1: 3 } }));
    const [jump] = out.turn.jumps;
    check("at 0 hearts a pawn wakes at the start with 5 hearts, and one treasure it held lies as a gem where it fell", out.treasure.pawns[1] === out.board.start && out.treasure.hearts[1] === heartsMost && out.treasure.held[1] === 2 && out.treasure.gems.join() === String(out.use.struck[0].hurt!.drop) && out.board.far[out.use.struck[0].space][out.treasure.gems[0]] <= 1 && out.use.struck[0].hurt!.out && jump.to === out.board.start && jump.at === out.use.lands + struckFor && jump.takes === jumpFor && jump.by === null && heartsMost === 5);

    const safe = armed("rocket", (treasure, board) => (treasure.pawns[1] = board.lane[1]));
    const inside = armed("storm", (treasure, board) => (treasure.pawns[0] = board.start));
    const far = armed("sling", (treasure, board) => (treasure.pawns[1] = board.far[hubOf(board)].findIndex((steps, space) => steps === 7 && !board.lane.includes(space))));
    const reasons = [safe, inside, far].map((each) => cardsOf(each.treasure, each.state.players)[0].idle);
    check("the way out from the start is safe both ways, and a Slingshot reaches 6 steps", reasons.join() === "Nobody in reach,Not from the start,Nobody in reach", reasons.join());

    const blocked = shoot("rocket", (treasure) => (treasure.shields = [1]));
    const turned = shoot("rocket", (treasure) => (treasure.mirrors = [1]));
    const foiled = shoot("thief", (treasure) => Object.assign(treasure, { mirrors: [1], held: { 1: 2 } }));
    check("a Shield blocks a weapon and breaks, a Mirror sends it back and leaves a thief with nothing", blocked.treasure.hearts[1] === undefined && !blocked.treasure.shields.length && turned.treasure.hearts[0] === 2 && turned.treasure.hearts[1] === undefined && !turned.treasure.mirrors.length && foiled.treasure.held[1] === 2 && !foiled.treasure.held[0]);

    const thief = shoot("thief", (treasure) => (treasure.held = { 1: 2 }));
    const pocket = shoot("pocket", (treasure) => (treasure.bags[1] = ["gold"]));
    const purse = armed("purse");
    purse.state.players[1].score = 3;
    playCard(purse.state, 1500, (card) => card.item === "purse");
    playCard(purse.state, 1600, (card) => card.slot === 1);
    check("a Gem Thief takes one treasure, a Pickpocket one item and Star Grab 3 stars at most", thief.treasure.held[0] === 1 && thief.treasure.held[1] === 1 && pocket.treasure.bags[0]!.join() === "gold" && !pocket.treasure.bags[1]!.length && purse.state.players.map((player) => player.score).join() === "3,0");

    const slow = shoot("slow");
    slow.turn.go = null;
    TreasureTrail.tick(slow.state, 9000, {}, {});
    TreasureTrail.input(slow.state, 1, { kind: "click", x: 5, y: 900, lag: 0 }, 9500);
    const halved = slow.turn.go as unknown as Go;
    const boots = armed("boots");
    playCard(boots.state, 1500, (card) => card.item === "boots");
    TreasureTrail.input(boots.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1500 + soonFor);
    const triple = armed("triple");
    playCard(triple.state, 1500, (card) => card.item === "triple");
    TreasureTrail.input(triple.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1500 + soonFor);
    const [shod, three] = [boots.turn.go!, triple.turn.go!];
    check("an Hourglass halves the next roll once, Speed Boots add 3 steps and Triple Dice rolls three", halved.slot === 1 && halved.rolled === Math.ceil(halved.dice[0] / 2) && !slow.treasure.slowed.length && shod.rolled === shod.dice[0] + 3 && three.dice.length === 3 && three.rolled === three.dice.reduce((sum, die) => sum + die, 0));

    const mined = armed("trap", (treasure, board) => Object.assign(treasure, { mines: { [board.ways[hubOf(board)][0]]: 1 }, hearts: { 0: 2 } }));
    playGo(mined.state, 1500, 1, firstWay);
    const mended = armed("trap", (treasure, board) => Object.assign(treasure, { kinds: { [board.ways[hubOf(board)][0]]: "heal" }, hearts: { 0: 1 } }));
    playGo(mended.state, 1500, 1, firstWay);
    const aid = armed("heal", (treasure) => (treasure.hearts = { 0: 3 }));
    playCard(aid.state, 1500, (card) => card.item === "heal");
    check("a Mine costs a rival 3 hearts once, a healing space gives 2 and First Aid 3, never over 5", mined.turn.moves[0].found === "mine" && mined.treasure.pawns[0] === mined.board.start && !Object.keys(mined.treasure.mines).length && mended.treasure.hearts[0] === 3 && aid.treasure.hearts[0] === 5);

    const map = armed("map");
    playCard(map.state, 1500, (card) => card.item === "map");
    check("a Treasure Map drops a gem 2 to 4 steps away", map.treasure.gems.length === 1 && Math.abs(map.board.far[hubOf(map.board)][map.treasure.gems[0]] - 3) < 2);

    const shopping = (stars: number, bag: Item[] = [], steps = 3) => {
        const shop = staged(2, 72, (treasure, board) => Object.assign(treasure, { kinds: { [longWay(board)[0]]: "shop" }, bags: { 0: bag } }));
        const go = shop.turn.go!;
        shop.state.players[0].score = stars;
        TreasureTrail.input(shop.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1500);
        Object.assign(go, { rolled: steps, left: steps });
        clickOn(shop.state, 0, longWay(shop.board)[0], go.rolledAt! + tumbleFor);
        TreasureTrail.tick(shop.state, go.until, {}, {});
        return { ...shop, go, at: go.since };
    };
    const shop = shopping(30);
    const goods = cardsOf(shop.treasure, shop.state.players);
    const [wanted] = goods;
    const open = shop.go.stage === "shop" && shop.go.left === 2 && shop.treasure.pawns[0] === longWay(shop.board)[0];
    playCard(shop.state, shop.at + 100, (card) => card.item === wanted.item);
    const bought = shop.treasure.bags[0]!.join() === wanted.item && shop.state.players[0].score === 30 - prices[wanted.item!]! && shop.go.stage === "pick";
    TreasureTrail.tick(shop.state, shop.at + readFor, {}, {});
    check("walking onto a shop opens it with 4 different items, takes one's price in stars, hands it over and walks on", open && goods.length === 4 && new Set(goods.map((card) => card.item)).size === 4 && goods.every((card) => card.price === prices[card.item!]) && bought && shop.treasure.pawns[0] === longWay(shop.board)[2], JSON.stringify(shop.go));
    const gone = shopping(30);
    TreasureTrail.input(gone.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, gone.at + paces.deal);
    const waited = shopping(30);
    TreasureTrail.tick(waited.state, waited.at + chooseFor + pickGrace, {}, {});
    const ended = shopping(30, [], 1);
    TreasureTrail.tick(ended.state, ended.at + chooseFor + pickGrace, {}, {});
    TreasureTrail.tick(ended.state, ended.at + chooseFor + pickGrace, {}, {});
    const passed = [shopping(0), shopping(30, ["twice", "shield", "trap"])].every((each) => each.turn.moves.length === 1 && each.treasure.pawns[0] === longWay(each.board)[2]);
    check("a click beside the goods or 12 s leave the shop, also on the last step, and a full bag or too few stars walk straight past", gone.go.stage === "pick" && waited.go.stage === "pick" && ended.turn.go?.slot === 1 && passed && !gone.treasure.bags[0]!.length, JSON.stringify([waited.go, ended.turn.go]));
};

const useIt = (item: Item, setUp: (treasure: Treasure, board: Board) => void = () => {}, count = 2, seed = 71, map?: string, rival = 1) => {
    const used = staged(count, seed, (treasure, board) => {
        treasure.bags = { 0: [item] };
        treasure.pawns[1] = board.ways[hubOf(board)][0];
        setUp(treasure, board);
    }, map);
    playCard(used.state, 1500, (card) => card.item === item);
    if (used.turn.go!.stage === "choose") playCard(used.state, 1800, (card) => card.slot === rival || card.number === rival);
    return { ...used, go: used.turn.go!, use: used.turn.uses[0] };
};

const plainAt = ({ gems, kinds, traps, mines, bananas }: Treasure, board: Board, space: number) => board.ways[space].length === 2 && ![...board.lane, board.lair, ...board.portals.flat(), ...gems, ...Object.keys({ ...kinds, ...traps, ...mines, ...bananas }).map(Number)].includes(space);

const cluttered = (seed: number, gems = 4) => (treasure: Treasure, board: Board) => {
    const random = seeded(seed);
    treasure.kinds = kindsOf(board, random);
    for (const laid of ["traps", "mines", "bananas"] as const) {
        const open = board.spaces.map((_, space) => space).filter((space) => plainAt(treasure, board, space));
        treasure[laid][open[Math.floor(random() * open.length)]] = 1;
    }
    for (let count = 0; count < gems; count++) treasure.gems.push(dropGem(board, random, Object.keys({ ...treasure.kinds, ...treasure.traps, ...treasure.mines, ...treasure.bananas }).map(Number), [], treasure.gems, null));
};

const rich = (treasure: Treasure, board: Board) => {
    Object.assign(treasure, { hearts: { 0: 2 }, held: { 1: 2 }, gems: [board.far[hubOf(board)].indexOf(6)] });
    treasure.bags[1] = ["gold"];
};

const useChecks = (check: Check) => {
    const recorded = items.map((item) => {
        const used = staged(2, 71, (treasure, board) => {
            treasure.bags = { 0: [item] };
            treasure.pawns[1] = board.ways[hubOf(board)][0];
            rich(treasure, board);
        });
        used.state.players[1].score = 5;
        playCard(used.state, 1500, (card) => card.item === item);
        const { go, uses } = used.turn;
        const asked = go!.stage === "choose" && item !== "box";
        if (asked) playCard(used.state, 1500, (card) => card.slot === 1 || card.number === 1);
        const at = asked ? 1500 + paces.deal : 1500;
        const [use] = uses;
        const hits = use.struck.filter((each) => each.slot === 1);
        const waits = item === "box" ? go!.since >= use.lands : go!.since === (item === "number" ? at : hits.length ? hits.at(-1)!.at + struckFor : at + soonFor);
        return { item, right: use.item === item && use.slot === 0 && use.from === hubOf(used.board) && use.at === at && use.lands > use.at && waits && !used.treasure.bags[0]!.includes(item), hits: hits.length };
    });
    const victims = recorded.filter((each) => each.hits).map((each) => each.item);
    check("every item used leaves a record of who, where and when; without a victim its player rolls 250 ms later, after a hit 700 ms", recorded.every((each) => each.right) && victims.join() === "trade,sling,rocket,bomb,storm,bowl,fireworks,slow,pocket,purse,thief,whistle,ufo", [...recorded.filter((each) => !each.right).map((each) => each.item), "hit:", ...victims].join());

    const early = Object.entries(flights).filter(([item, [after, takes]]) => item !== "ufo" && after + takes > soonFor + tumbleFor);
    check("whoever flies by balloon, swap, cannon or whirlwind has landed before they can walk", !early.length, early.join());

    const slots = armed("slots");
    const prizes: { [prize: string]: number } = {};
    let unpaid = 0;
    for (let spin = 0; spin < 4000; spin++) {
        const hurt = spin < 2000;
        Object.assign(slots.turn.go!, { stage: "roll", item: null, since: 0, until: 9000 });
        Object.assign(slots.treasure, { bags: { 0: ["slots", "gold"] }, hearts: { 0: hurt ? 2 : 5 }, held: {} });
        slots.turn.uses = [];
        slots.state.players[0].score = 0;
        playCard(slots.state, 1500, (card) => card.item === "slots");
        const { prize, struck, lands } = slots.turn.uses[0];
        const [stars, bag, held, hearts] = [slots.state.players[0].score, slots.treasure.bags[0]!, slots.treasure.held[0] ?? 0, slots.treasure.hearts[0]];
        const item = items.includes(prize as Item);
        const kind = item ? "item" : prize!;
        prizes[`${hurt} ${kind}`] = (prizes[`${hurt} ${kind}`] ?? 0) + 1;
        const paid = kind === "2 Stars" ? stars === 2 : kind === "4 Stars" ? stars === 4 : kind === "1 Treasure" ? held === 1 : kind === "5 Hearts" ? hearts === 5 && struck[0].hurt!.hearts === -3 && struck[0].at === lands : bag.length === 2 && bag[1] === prize && prize !== "gold";
        if (!paid || stars + held * 9 + (bag.length - 1) * 9 + (hearts === 5 && hurt ? 9 : 0) > 9) unpaid++;
    }
    const shares = Object.fromEntries(Object.entries(prizes).map(([kind, count]) => [kind, count / 20]));
    const fair = Object.entries({ "true 2 Stars": 35, "true 4 Stars": 20, "true item": 25, "true 5 Hearts": 10, "true 1 Treasure": 10, "false 2 Stars": 45, "false 4 Stars": 20, "false item": 25, "false 1 Treasure": 10 }).every(([kind, share]) => Math.abs((shares[kind] ?? 0) - share) < 4);
    check("the Slot Machine always pays one prize: 2 stars 35 times in 100, 4 stars 20, an item 25, all hearts and a treasure 10 each, with full hearts 2 stars instead", fair && unpaid === 0 && Object.keys(shares).length === 9, `${unpaid} wrong, ${JSON.stringify(shares)}`);

    const becomes = (setUp: (treasure: Treasure, board: Board) => void) => {
        const faults: string[] = [];
        const kinds = new Set<Item>();
        for (let seed = 1; seed <= 250; seed++) {
            const box = staged(2, seed, (treasure, board) => {
                treasure.bags = { 0: ["box", "shield"] };
                treasure.pawns[1] = board.ways[hubOf(board)][0];
                setUp(treasure, board);
            });
            box.state.players[1].score = 5;
            const usable = items.filter((item) => item !== "box" && !box.treasure.bags[0]!.includes(item) && !cardsOf({ ...box.treasure, bags: { 0: [item], 1: box.treasure.bags[1] } }, box.state.players)[0].idle);
            playCard(box.state, 1500, (card) => card.item === "box");
            const { go, uses } = box.turn;
            const became = uses[0].became!;
            kinds.add(became);
            const asks = go!.stage === "choose";
            if (asks) {
                const [card] = cardsOf(box.treasure, box.state.players);
                const click = { kind: "click", x: card.x + 9, y: card.y + 9, lag: 0 };
                TreasureTrail.input(box.state, 0, click, 1500 + showFor + paces.deal - 1);
                if (go!.stage !== "choose" || uses.length !== 1) faults.push(`${became} chosen before it was seen`);
                TreasureTrail.input(box.state, 0, click, 1500 + showFor + paces.deal);
            }
            if (!usable.includes(became) || uses[1].item !== became || uses[1].at !== 1500 + showFor + (asks ? paces.deal : 0) || box.treasure.bags[0]!.filter((item) => item === became).length !== Number(uses[2]?.prize === became || uses[1].prize === became)) faults.push(`${seed} ${became}`);
        }
        return { faults, kinds };
    };
    const anywhere = becomes(rich);
    const poor = becomes((treasure, board) => (treasure.pawns[0] = board.start));
    check("a Mystery Box turns into any item its player does not hold and that works right now, 900 ms later, its rival or number picked after that", !anywhere.faults.length && !poor.faults.length && anywhere.kinds.size > 25 && ![...poor.kinds].some((item) => ["trap", "mine", "banana", "heal", "quake", "balloon", "swap", "storm", "ufo", "trade"].includes(item)), [...anywhere.faults, ...poor.faults, anywhere.kinds.size, [...poor.kinds].join(" ")].join("; "));
    const alone = armed("rocket", () => {}, 3);
    playCard(alone.state, 1500, (card) => card.item === "rocket");
    const go = alone.turn.go!;
    const waited = go.stage;
    for (const slot of [1, 2]) TreasureTrail.leave(alone.state, slot, 1900);
    alone.treasure.bags[0]!.push("boots");
    TreasureTrail.tick(alone.state, 1900, {}, {});
    const cards = cardsOf(alone.treasure, alone.state.players).map((card) => `${card.item} ${card.idle}`).join();
    if (cards.includes("boots")) playCard(alone.state, go.since, (card) => card.item === "boots");
    check("whoever picks a rival as the last one leaves has the item back and may play another", waited === "choose" && cards === "rocket Nobody in reach,boots undefined" && go.item === "boots" && alone.treasure.bags[0]!.join() === "rocket", `${waited}, ${cards}, ${JSON.stringify(go)}`);
    const left = staged(2, 1, (treasure) => (treasure.bags = { 0: ["box"] }));
    for (let seed = 1; left.turn.go!.stage !== "choose" && seed < 60; seed++) {
        Object.assign(left, staged(2, seed, (treasure) => (treasure.bags = { 0: ["box"] })));
        playCard(left.state, 1500, () => true);
    }
    const inside = left.turn.uses[0].became!;
    left.state.players[0].away = true;
    TreasureTrail.tick(left.state, 1500 + showFor, {}, {});
    check("whoever leaves a Mystery Box's choice open rolls and keeps the item", left.turn.go!.stage === "pick" && left.treasure.bags[0]!.join() === inside, `${inside}, ${left.turn.go!.stage}`);

    const dropFaults: string[] = [];
    for (const board of boards) for (let seed = 1; seed <= 40; seed++) {
        const shot = useIt("cannon", cluttered(seed), 2, seed, board.id);
        const [flight] = shot.turn.jumps;
        const taken = useIt("ufo", cluttered(seed), 2, seed, board.id);
        const [carried] = taken.turn.jumps;
        const up = useIt("balloon", cluttered(seed), 2, seed, board.id);
        for (const [item, jump, treasure] of [["cannon", flight, shot.treasure], ["ufo", carried, taken.treasure], ["balloon", up.turn.jumps[0], up.treasure]] as const) {
            const most = Math.max(...board.spaces.map((_, space) => (plainAt(treasure, board, space) && !board.tricky.flat().includes(space) ? board.far[jump.from][space] : 0)));
            if (!plainAt(treasure, board, jump.to) || board.tricky.flat().includes(jump.to) || (item !== "balloon" && board.far[jump.from][jump.to] < Math.min(farSteps, most)) || jump.by !== item || treasure.pawns[jump.slot] !== jump.to || jump.slot !== Number(item === "ufo")) dropFaults.push(`${board.id} ${seed} ${item} ${board.far[jump.from][jump.to]} of ${most}`);
        }
        if (flight.at !== 1500 + flights.cannon![0] || flight.takes !== flights.cannon![1] || carried.at !== 1800 + flightFor) dropFaults.push(`${board.id} ${seed} times`);
    }
    const packed = armed("cannon", (treasure, board) => (treasure.gems = board.spaces.map((_, space) => space)));
    const noRoom = cardsOf(packed.treasure, packed.state.players)[0].idle;
    const beamed = armed("ufo");
    playCard(beamed.state, 1500, (card) => card.item === "ufo");
    beamed.treasure.gems = beamed.board.spaces.map((_, space) => space);
    playCard(beamed.state, 1800, (card) => card.slot === 1);
    const [nowhere] = beamed.turn.jumps;
    check("a Cannon, a UFO and a Balloon drop on plain empty spaces of every board, the first two 5 steps away or as far as there is room", !dropFaults.length && farSteps === 5 && noRoom === "No free space left", `${noRoom}, ${dropFaults.slice(0, 5).join("; ")}`);

    check("a UFO whose last free space went before its rival was picked sets them down where they stood", nowhere.slot === 1 && nowhere.to === nowhere.from && beamed.treasure.pawns[1] === nowhere.from, JSON.stringify(nowhere));

    const lone = useIt("cannon", (treasure, board) => (treasure.pawns[0] = board.start));
    const barred = (["twister", "ufo", "bowl", "fireworks", "trade"] as const).map((item) => cardsOf(armed(item, (treasure, board) => Object.assign(treasure, { pawns: { 0: board.start, 1: hubOf(board) }, hearts: { 0: 1 } })).treasure, playersOf(2) as CursorPartyState["players"])[0].idle);
    const free = (["slots", "box", "cannon", "quake"] as const).map((item) => cardsOf(armed(item, (treasure, board) => Object.assign(treasure, { pawns: { 0: board.start, 1: hubOf(board) }, gems: [hubOf(board)] })).treasure, playersOf(2) as CursorPartyState["players"])[0].idle);
    const nothing = (["trade", "quake", "balloon"] as const).map((item) => cardsOf(armed(item).treasure, playersOf(2) as CursorPartyState["players"])[0].idle);
    check("from the start lane only what harms nobody works, and what would do nothing says why", !lone.board.lane.includes(lone.treasure.pawns[0]!) && new Set(barred).size === 1 && barred[0] === "Not from the start" && free.every((idle) => idle === undefined) && nothing.join() === "Nobody has more hearts,No gem on the map,No gem on the map", [...barred, ...free, ...nothing].join());

    const whirlFaults: string[] = [];
    for (let seed = 1; seed <= 60; seed++) {
        const spun = useIt("twister", (treasure, board) => Object.assign(treasure.pawns, { 1: hubOf(board), 2: longWay(board)[1], 3: longWay(board)[2], 4: board.lane[1] }), 5, seed);
        const { jumps } = spun.turn;
        const stood = jumps.map((jump) => jump.from);
        if (jumps.map((jump) => jump.slot).sort().join() !== "0,1,2,3" || jumps.some((jump) => jump.to === jump.from || !stood.includes(jump.to) || spun.treasure.pawns[jump.slot] !== jump.to || jump.at !== 1500 + flights.twister![0]) || spun.treasure.pawns[4] !== spun.board.lane[1]) whirlFaults.push(`${seed} ${JSON.stringify(jumps)}`);
    }
    check("a Whirlwind sets everybody outside the start lane down where somebody else stood", !whirlFaults.length, whirlFaults[0]);

    const quakeFaults: string[] = [];
    for (const board of boards) for (const count of [2, mapChoices.find(({ id }) => id === board.id)!.most ?? Number(/\d+(?= Players)/.exec(board.about)![0])]) for (let seed = 1; seed <= 30; seed++) {
        const most = gemsFor(count, board) + 2;
        let old: number[] = [];
        const shaken = useIt("quake", (treasure, each) => {
            cluttered(seed, most)(treasure, each);
            old = [...treasure.gems];
        }, count, seed, board.id);
        const { gems } = shaken.treasure;
        const near = Math.abs(board.far[hubOf(board)][gems[0]] - 3);
        if (gems.length !== most || new Set(gems).size !== gems.length || gems.some((gem, index) => gem === old[index] || !plainAt({ ...shaken.treasure, gems: [] }, board, gem)) || near > 2 || shaken.use.gems!.map((gem) => gem.from).join() !== old.join() || shaken.use.gems!.map((gem) => gem.to).join() !== gems.join() || shaken.use.lands !== 1500 + showFor) quakeFaults.push(`${board.id} ${count} ${seed} ${near} ${old} to ${gems}`);
    }
    check("an Earthquake moves every gem to another free space, one of them about 3 steps from you, also on a full board", !quakeFaults.length, quakeFaults.slice(0, 3).join("; "));

    const { way } = useIt("bowl").use;
    const pins = (setUp: (treasure: Treasure) => void) => useIt("bowl", (treasure, board) => {
        Object.assign(treasure.pawns, { 1: way![1], 2: way![4], 3: board.lane[1] });
        setUp(treasure);
    }, 4);
    const strike = pins(() => {});
    const both = strike.use.way!.join() === way!.join() && way!.length === ballSteps && new Set(way).size === ballSteps && way!.every((space, step) => linked(strike.board, space, way![step - 1] ?? hubOf(strike.board)) && !strike.board.lane.includes(space)) && [1, 2, 3].map((slot) => strike.treasure.hearts[slot]).join() === "3,3," && strike.use.struck.map((each) => each.at).join() === [2, 5].map((steps) => 1500 + soonFor + steps * ballEvery).join();
    const stopped = pins((treasure) => (treasure.shields = [1]));
    const rolledBack = pins((treasure) => (treasure.mirrors = [1]));
    const stops = [stopped, rolledBack].every((each) => each.use.way!.length === 2 && each.treasure.hearts[1] === undefined && each.treasure.hearts[2] === undefined) && !stopped.treasure.shields.length && rolledBack.treasure.hearts[0] === 3 && rolledBack.use.struck[1].at === rolledBack.use.struck[0].at + backFor;
    const told = [strike, stopped].map((each) => each.state.effects.flatMap((effect) => (effect.kind === "note" ? [effect.text] : [])).join()).join("; ");
    check("a Bowling Ball rolls 8 steps by the nearest rival and on, 2 hearts from each it passes, stopped by a Shield and sent back by a Mirror, and the log names whom it hit", both && stops && told === "Sam Used bowl On Alex, Robin; Sam Used bowl On Alex", JSON.stringify([way, strike.use, rolledBack.use, told]));

    const { id } = boards.find((board) => longWay(board).every((space) => ![board.lair, ...board.portals.flat()].includes(space)))!;
    const peel = (setUp: (treasure: Treasure) => void = () => {}, slot = 1) => {
        const slip = staged(2, 71, (treasure, board) => {
            treasure.bananas = { [longWay(board)[1]]: slot };
            setUp(treasure);
        }, id);
        const [first] = longWay(slip.board);
        TreasureTrail.input(slip.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1500);
        Object.assign(slip.turn.go!, { rolled: 3, left: 3 });
        const ends = endsOf(roadsFor(slip.treasure, slip.state.players, 0), hubOf(slip.board), first, 3).join();
        clickOn(slip.state, 0, first, 1500 + tumbleFor);
        const go = slip.turn.go!;
        for (let now = 1500 + tumbleFor; slip.turn.go === go && now < 9000; now += frame) TreasureTrail.tick(slip.state, now, {}, {});
        return { ...slip, ends, move: slip.turn.moves[0], at: longWay(slip.board).indexOf(slip.treasure.pawns[0]!), lies: slip.treasure.bananas[longWay(slip.board)[1]] };
    };
    const [slipped, spared, shielded] = [peel(), peel(() => {}, 0), peel((treasure) => (treasure.shields = [0]))];
    const thrown = useIt("banana");
    const lies = thrown.treasure.bananas[hubOf(thrown.board)] === 0 && thrown.go.stage === "roll";
    const slips = slipped.at === 1 && slipped.move.found === "banana" && slipped.move.owner === 1 && !slipped.move.blocked && slipped.move.path.length === 2 && slipped.ends === String(longWay(slipped.board)[1]) && slipped.lies === undefined && slipped.turn.go!.slot === 1 && slipped.state.effects.some((effect) => effect.kind === "sound" && effect.name === "slip" && effect.at === landingOf(slipped.move));
    check("a Banana Peel ends the walk of the next rival to cross it, spares its owner, and with a Shield the walk goes on", lies && slips && spared.at === 2 && spared.lies === 0 && shielded.at === 2 && shielded.move.blocked && !shielded.treasure.shields.length && shielded.lies === undefined, JSON.stringify([slipped.move, slipped.ends, spared.at, shielded.at]));

    let burstWrong = 0;
    for (let seed = 1; seed <= 60; seed++) {
        const shown = useIt("fireworks", (treasure, board) => {
            Object.assign(treasure.pawns, { 2: longWay(board)[1], 3: board.lane[1] });
            if (seed % 3 === 0) treasure.shields = [1];
            if (seed % 3 === 1) treasure.mirrors = [2];
        }, 4, seed);
        const hits = shown.use.struck.filter((each) => each.slot !== 0);
        const lostOf = (slot: number) => heartsMost - (shown.treasure.hearts[slot] ?? heartsMost);
        const guards = hits.filter((each) => each.guard).length;
        if (hits.map((each) => each.at).join() !== [0, 1, 2].map((rocket) => 1500 + flightFor + rocket * burstEvery).join() || lostOf(1) + lostOf(2) + guards !== 3 || guards > 1 || lostOf(3) !== 0 || lostOf(0) !== Number(seed % 3 === 1 && guards === 1)) burstWrong++;
    }
    check("Fireworks send 3 rockets 180 ms apart, each a heart from a random rival outside the lane, a Shield or a Mirror takes one", burstWrong === 0, `${burstWrong} wrong`);

    const trading = (setUp: (treasure: Treasure) => void = () => {}) => useIt("trade", (treasure) => {
        treasure.hearts = { 0: 2, 1: 4, 2: 2, 3: 5 };
        setUp(treasure);
    }, 4);
    const offered = armed("trade", (treasure) => Object.assign(treasure, { hearts: { 0: 2, 1: 4, 2: 2 }, pawns: { ...treasure.pawns, 3: boardOf(treasure.board).lane[1] } }), 4);
    playCard(offered.state, 1500, () => true);
    const traded = trading();
    const kept = [trading((treasure) => (treasure.shields = [1])), trading((treasure) => (treasure.mirrors = [1]))].every((each) => each.treasure.hearts[0] === 2 && each.treasure.hearts[1] === 4 && each.use.struck.length === 1 && !each.treasure.shields.length && !each.treasure.mirrors.length);
    check("Heart Swap trades hearts with a rival who has more, a Shield or a Mirror stops it", cardsOf(offered.treasure, offered.state.players).map((card) => card.slot).join() === "1" && traded.treasure.hearts[0] === 4 && traded.treasure.hearts[1] === 2 && traded.use.struck.map((each) => each.hurt!.hearts).join() === "2,-2" && kept, JSON.stringify(traded.use));

    const abduct = (guard: "shields" | "mirrors") => useIt("ufo", (treasure) => (treasure[guard] = [1]));
    const [refused, returned] = [abduct("shields"), abduct("mirrors")];
    check("a Shield keeps the UFO away and a Mirror has it carry off whoever sent it", !refused.turn.jumps.length && !refused.treasure.shields.length && returned.turn.jumps.length === 1 && returned.turn.jumps[0].slot === 0 && returned.turn.jumps[0].at === 1800 + flightFor + backFor && returned.board.far[hubOf(returned.board)][returned.treasure.pawns[0]!] >= farSteps);

    const near = (treasure: Treasure, board: Board) => Object.assign(treasure.pawns, { 1: longWay(board)[0], 2: longWay(board)[2], 3: hubOf(board) });
    const storm = useIt("storm", near, 4);
    const bomb = useIt("bomb", near, 4);
    const after = (used: typeof storm) => used.use.struck.map((each) => [each.slot, each.at - 1500 - flightFor]).join();
    const last = Math.max(...bomb.use.struck.map((each) => each.at));
    check("a storm strikes one rival after another, 90 ms apart, a bomb's wave runs 60 ms a step, and the roll waits for the last", after(storm) === [[1, 0], [2, boltEvery], [3, boltEvery * 2]].join() && after(bomb) === [[1, waveEvery], [2, waveEvery * 3], [3, 0]].join() && bomb.go.since === last + struckFor && storm.state.effects.filter((effect) => effect.kind === "sound" && effect.name === "thunder").length === 3, `${after(storm)} and ${after(bomb)}`);

    const old = useIt("sling", (treasure) => (treasure.hearts = { 1: 1 }));
    old.go.startedAt = 99999;
    const shown = [2000, 1800 + flightFor + struckFor + 12001].map((now) => shownOf(old.treasure, now).turn!).map((turn) => [turn.uses.length, turn.jumps.length].join());
    check("a friend is sent the uses and flights of the last 12 s", shown.join(" ") === "1,1 0,0", shown.join(" "));
};

const eventChecks = (check: Check) => {
    const nextTurn = (state: CursorPartyState, now: number) => {
        Object.assign(state, { phase: "results", endsAt: now, results: { game: "targetRush", doubled: false, rows: state.players.map(({ slot }) => ({ slot, place: slot + 2, result: "" })) } });
        TreasureTrail.tick(state, now, {}, {});
        return state.treasure!.turn!;
    };
    const atRound = (map: string, round: number, setUp: (treasure: Treasure, board: Board) => void = () => {}) => {
        const party = staged(2, 70, (treasure, board) => {
            treasure.round = round;
            treasure.ghost.restsUntil = 99;
            setUp(treasure, board);
        }, map);
        return { ...party, next: nextTurn(party.state, 90000) };
    };

    const soon = atRound("pirateCove", 1);
    const shown = soon.treasure.event?.round === 3 && soon.treasure.event.spaces.length === shotCount && !soon.next.shots.length && newsOf(soon.treasure).join() === "merchant,soon" && soon.next.opensAt === 90000 + newsFor;
    const aimed = soon.treasure.event!.spaces;
    const plain = aimed.every((space) => !soon.treasure.kinds[space] && space !== soon.board.start && space !== soon.board.lair);
    soon.treasure.gems = [];
    soon.treasure.pawns = { 0: aimed[2], 1: hubOf(soon.board) };
    const fired = nextTurn(soon.state, 120000);
    const landed = fired.shots.join() === aimed.join() && soon.treasure.coins.join() === aimed.join() && soon.treasure.pawns[0] === aimed[2] && newsOf(soon.treasure).join() === "chest,strike";
    TreasureTrail.tick(soon.state, fired.opensAt, {}, {});
    const [stars] = soon.state.players.map((player) => player.score);
    playGo(soon.state, fired.opensAt + 500, 1, (options) => (options.find((option) => !aimed.includes(option.path[0])) ?? options[0]).path[0]);
    const paid = soon.state.players[0].score === stars + fired.moves[0].coins.length * coinStars && fired.moves[0].coins.includes(aimed[2]) && !soon.treasure.coins.includes(aimed[2]);
    const calm = nextTurn(soon.state, 150000);
    check("every third round something good happens, shown a round ahead: Pirate Cove's ship fires gold onto ten plain spaces, a star each to whoever walks over it", shown && plain && landed && paid && soon.treasure.event === null && !calm.shots.length && calm.opensAt === 150000, JSON.stringify(fired.moves));

    const lights = atRound("frostPeak", 2, (treasure) => (treasure.event = { round: 3, spaces: [] }));
    TreasureTrail.tick(lights.state, lights.next.opensAt, {}, {});
    TreasureTrail.input(lights.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, lights.next.opensAt + 500);
    const go = lights.next.go!;
    const doubled = lit(lights.treasure) && go.rolled === go.dice[0] * 2 && go.left === go.rolled;
    nextTurn(lights.state, 150000);
    check("Frost Peak's northern lights double every roll of their round", doubled && !lit(lights.treasure), JSON.stringify(go));

    const temple = atRound("lostTemple", 1);
    temple.treasure.bags = { 1: ["shield", "trap", "swap"] };
    const [, richer] = temple.state.players.map((player) => player.score);
    const given = nextTurn(temple.state, 120000);
    check("the Lost Temple's idol gives everyone an item, 2 stars with a full bag", given.prizes.length === 1 && given.prizes[0].slot === 0 && temple.treasure.bags[0]?.length === 1 && temple.treasure.bags[1]!.length === bagMost && temple.state.players[1].score === richer + luckyStars, JSON.stringify(given.prizes));

    const second = (map: string) => {
        const party = atRound(map, 5, (treasure) => (treasure.event = { round: 6, spaces: [] }));
        return { ...party, gems: party.treasure.gems.length };
    };
    const tide = second("pirateCove");
    const rain = second("lostTemple");
    const sale = second("frostPeak");
    const halved = sale.treasure.shop.every((item) => priceOf(sale.treasure, item) === Math.ceil(prices[item]! / 2));
    nextTurn(sale.state, 130000);
    const full = sale.treasure.shop.every((item) => priceOf(sale.treasure, item) === prices[item]);
    check("every board's second event takes turns with the first: 2 gems with the tide, all hearts and a shield with the rain, half prices at the market", tide.gems === 2 && !tide.next.shots.length && rain.treasure.shields.join() === "0,1" && !Object.keys(rain.treasure.hearts).length && halved && full && boards.every((board) => board.spec.events[0].kind !== board.spec.events[1].kind));

    const rush = atRound("pirateCove", 6, (treasure, board) => {
        treasure.gems = [board.ways[hubOf(board)][0]];
        treasure.ghost.restsUntil = 0;
        treasure.held = { 1: 2 };
        treasure.pawns[1] = board.far[board.lair].indexOf(Math.max(...board.far[board.lair]));
        treasure.kinds = {};
    });
    const first = rushing(rush.treasure) && newsOf(rush.treasure).includes("rush") && !rushing({ round: 6, rounds: 8 }) && !rushing({ round: 1, rounds: 1 });
    TreasureTrail.tick(rush.state, rush.next.opensAt, {}, {});
    let now = playGo(rush.state, rush.next.opensAt + 500, 1, () => rush.treasure.gems[0]);
    now = playGo(rush.state, now, 1, firstWay);
    check("Final Rush, the last two rounds: a gem is worth 2 and the ghost walks 5 steps", first && rush.treasure.held[0] === 2 && rush.next.moves[0].worth === 2 && rush.next.haunt!.path.length === rushSteps && rushSteps === 5 && now > 0);
};

const trickChecks = (check: Check) => {
    const lost: string[] = [];
    for (const board of boards) {
        for (let round = 1; round <= 12; round++) {
            for (let wear = 0; wear <= 4; wear++) {
                const roads = roadsOf(board, { round, wear }, 0);
                const reach = new Set([board.start]);
                for (const space of reach) for (const next of roads.ways[space]) reach.add(next);
                const stuck = roads.ways.some((ways, space) => !ways.some((next) => !board.lane.includes(next)) && !board.lane.includes(space));
                const inside = board.tricky.flatMap((spaces) => spaces.slice(1, -1));
                if (stuck || board.spaces.some((_, space) => !reach.has(space) && !inside.includes(space) && space !== board.lair)) lost.push(`${board.id} round ${round} wear ${wear}`);
            }
        }
    }
    check("whatever a board's trick closes, nobody is stuck and every space outside it can still be walked to", !lost.length, lost.slice(0, 3).join("; "));

    const waysAt = (map: string, from: number, state: { round?: number; wear?: number }, stars = 0) => roadsOf(boardOf(map), { round: 1, wear: 0, ...state }, stars).ways[from];
    const trailOf = (map: string, trail = 0) => boardOf(map).tricky[trail];
    const [dock, island] = boardOf("pirateCove").ride!;
    const sails = waysAt("pirateCove", dock, { round: 1 }).includes(island) && !waysAt("pirateCove", island, { round: 1 }).includes(dock) && !waysAt("pirateCove", dock, { round: 2 }).includes(island) && waysAt("pirateCove", island, { round: 2 }).includes(dock);
    const [arcade, hill] = boardOf("neonHarbor").ride!;
    const rides = waysAt("neonHarbor", arcade, {}, 2).includes(hill) && waysAt("neonHarbor", hill, {}, 2).includes(arcade) && !waysAt("neonHarbor", arcade, {}, 1).includes(hill);
    check("Pirate Cove's ferry takes you from the side it lies on and crosses every round, Neon Harbor's monorail runs both ways for 2 stars", sails && rides);

    const stones = [1, 2, 3, 4, 5, 6, 7].map((round) => waysAt("lavaLagoon", trailOf("lavaLagoon")[0], { round }).includes(trailOf("lavaLagoon")[1]));
    const out = waysAt("lavaLagoon", trailOf("lavaLagoon")[1], { round: 4 }).includes(trailOf("lavaLagoon")[0]) && waysAt("lavaLagoon", boardOf("lavaLagoon").lair, { round: 4 }).length === 2;
    check("Lava Lagoon's stones sink in rounds 4, 7, 10 and so on, and whoever stands on them still walks off", stones.join() === "true,true,true,false,true,true,false" && out, stones.join());

    const bow = trailOf("cloudCastle");
    const bows = [1, 2, 3, 4].map((round) => waysAt("cloudCastle", bow[0], { round }).includes(bow[1]) && waysAt("cloudCastle", bow.at(-1)!, { round }).includes(bow.at(-2)!));
    const down = [0, 1].every((end) => waysAt("cloudCastle", bow.at(end ? -2 : 1)!, { round: 2 }).includes(bow.at(end ? -1 : 0)!));
    check("Cloud Castle's rainbow is there every second round, and whoever stands on it still walks off", bows.join() === "true,false,true,false" && down && bow.length === 6, bows.join());

    const cross = (map: string, trail: number, times: number) => {
        const spaces = boardOf(map).tricky[trail];
        const walked = staged(2, 21, (treasure) => (treasure.pawns = { 0: spaces[1], 1: hubOf(boardOf(map)) }), map);
        const rounds: boolean[] = [];
        const open = () => waysAt(map, spaces[0], walked.treasure).includes(spaces[1]);
        for (let time = 0; time < times; time++) {
            walked.turn.go = null;
            walked.turn.next = [0];
            walked.treasure.pawns[0] = spaces[1];
            TreasureTrail.tick(walked.state, 5000 + time * 30000, {}, {});
            playGo(walked.state, 5500 + time * 30000, 1, () => spaces[0]);
            rounds.push(open());
            walked.turn.endsAt = null;
        }
        return { ...walked, rounds, open };
    };
    const ice = cross("frostPeak", 0, 3);
    const later = [0, 1].map((round) => {
        Object.assign(ice.state, { phase: "results", endsAt: 200000 + round * 90000, results: { game: "targetRush", doubled: false, rows: [0, 1].map((slot) => ({ slot, place: 2, result: "" })) } });
        TreasureTrail.tick(ice.state, 200000 + round * 90000, {}, {});
        return ice.open();
    });
    check("Frost Peak's lake ice breaks after 3 crossings, stays broken for the next round and freezes over after it", ice.rounds.join() === "true,true,false" && later.join() === "false,true", `${ice.rounds} ${later}`);

    const doors = cross("lostTemple", 1, 1);
    const [first, second] = boardOf("lostTemple").tricky;
    check("in the Lost Temple the door you walked through shuts behind you and the other one opens", doors.rounds.join() === "false" && !waysAt("lostTemple", first[0], { wear: 0 }).includes(first[1]) && waysAt("lostTemple", first[0], doors.treasure).includes(first[1]) && waysAt("lostTemple", second[0], { wear: 0 }).includes(second[1]));

    const ferry = staged(2, 22, (treasure, board) => Object.assign(treasure, { round: 1, pawns: { 0: board.ride![0], 1: hubOf(board) } }), "pirateCove");
    playGo(ferry.state, 1500, 1, () => ferry.board.ride![1]);
    const [sail] = ferry.turn.moves;
    const rail = staged(2, 22, (treasure, board) => Object.assign(treasure, { round: 1, pawns: { 0: board.ride![0], 1: hubOf(board) } }), "neonHarbor");
    rail.state.players[0].score = 5;
    playGo(rail.state, 1500, 1, () => rail.board.ride![1]);
    check("a ride counts as one step and takes its time, the monorail costs 2 stars", ferry.treasure.pawns[0] === ferry.board.ride![1] && sail.ride === rideFor && landingOf(sail) === sail.at + rideFor + stepFor && rail.state.players[0].score === 3 && rail.treasure.pawns[0] === rail.board.ride![1]);
};

const findChecks = (check: Check) => {
    const market = (stars: number) => {
        const deal = staged(2, 91, (treasure, board) => (treasure.merchant = longWay(board)[0]));
        deal.state.players[0].score = stars;
        playGo(deal.state, 1500, 2, () => deal.treasure.merchant!);
        return deal;
    };
    const [rich, poor] = [market(merchantStars + 1), market(merchantStars - 1)];
    check("walking past the merchant with 10 stars buys one treasure, with fewer nothing happens", rich.treasure.held[0] === 1 && rich.state.players[0].score === 1 && rich.turn.moves[0].bought === rich.treasure.merchant && !poor.treasure.held[0] && poor.state.players[0].score === merchantStars - 1);

    const chest = staged(2, 92, (treasure, board) => {
        const [key, , at] = longWay(board);
        treasure.chest = { at, key, holder: null, since: 0 };
    });
    const { at, key } = chest.treasure.chest!;
    playGo(chest.state, 1500, 3, () => key!);
    const without = staged(2, 92, (treasure, board) => (treasure.chest = { at: longWay(board)[0], key: board.lair, holder: 1, since: 0 }));
    playGo(without.state, 1500, 1, () => without.treasure.chest!.at);
    check("the key opens the chest for 3 treasures, and without it you walk past", chest.treasure.held[0] === chestHolds && chest.treasure.chest === null && chest.turn.moves[0].key === key && chest.turn.moves[0].chest === at && !without.treasure.held[0] && without.treasure.chest !== null);

    const dropped = staged(2, 93, (treasure, board) => {
        treasure.bags = { 0: ["rocket"] };
        treasure.pawns[1] = board.ways[hubOf(board)][0];
        treasure.hearts = { 1: 2 };
        treasure.chest = { at: board.lair, key: null, holder: 1, since: 0 };
    });
    playCard(dropped.state, 1500, (card) => card.item === "rocket");
    playCard(dropped.state, 1600, (card) => card.slot === 1);
    const fallen = dropped.treasure.chest!.holder === null && dropped.treasure.chest!.key !== null;
    const quit = staged(2, 94, (treasure, board) => (treasure.chest = { at: board.lair, key: null, holder: 1, since: 0 }));
    TreasureTrail.leave(quit.state, 1, 1500);
    check("the key falls where its holder is knocked out or leaves", fallen && quit.treasure.chest!.holder === null && quit.treasure.chest!.key !== null);

    const placed: string[] = [];
    for (const board of boards) {
        for (let seed = 1; seed <= 40; seed++) {
            const state = TreasureTrail.start(playersOf(2 + (seed % (board.id === "cloudCastle" ? 5 : 9))), { seed, now: 0, map: board.id, length: "12" });
            const treasure = state.treasure!;
            for (let round = 1; round <= 8; round++) {
                Object.assign(state, { phase: "results", endsAt: round * 100000, results: { game: "targetRush", doubled: false, rows: state.players.map(({ slot }) => ({ slot, place: 2, result: "" })) } });
                TreasureTrail.tick(state, round * 100000, {}, {});
                const spots = [treasure.merchant, treasure.chest?.at, treasure.chest?.key].filter((space) => typeof space === "number");
                const barred = [...board.lane, board.lair, ...board.portals.flat(), ...board.tricky.flat(), ...treasure.gems, ...Object.keys(treasure.kinds).map(Number)];
                if (new Set(spots).size !== spots.length || spots.some((space) => barred.includes(space))) placed.push(`${board.id} seed ${seed} round ${round}`);
                if ((treasure.merchant !== null) !== (round >= merchantStays) || (round >= 3) !== (treasure.chest !== null)) placed.push(`${board.id} seed ${seed} round ${round} missing`);
            }
        }
    }
    const cramped = TreasureTrail.start(playersOf(2), { seed: 1, now: 0, map: "cloudCastle", length: "12" });
    const only = cramped.treasure!.gems[0];
    Object.assign(cramped.treasure!, { round: 2, gems: boardOf("cloudCastle").spaces.flatMap((_, space) => (space === only ? [] : [space])) });
    Object.assign(cramped, { phase: "results", endsAt: 1000, results: { game: "targetRush", doubled: false, rows: cramped.players.map(({ slot }) => ({ slot, place: 2, result: "" })) } });
    TreasureTrail.tick(cramped, 1000, {}, {});
    const locked = cramped.treasure!.chest;
    check("with one free space left the key lies under its own chest", locked?.at === only && locked.key === only, JSON.stringify(locked));
    check("a merchant comes in round 2 and moves every 2 rounds, a locked chest and its key in round 3, all on free plain spaces, with up to 6 players on Cloud Castle", !placed.length, placed.slice(0, 3).join("; "));

    const gift = staged(2, 95, (treasure, board) => {
        for (const next of board.ways[hubOf(board)]) treasure.kinds[next] = "gift";
        treasure.bags = { 0: ["shield"] };
    });
    const go = gift.turn.go!;
    TreasureTrail.input(gift.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1500);
    Object.assign(go, { rolled: 1, left: 1 });
    clickOn(gift.state, 0, optionsOf(gift.state)[0].end, go.rolledAt! + tumbleFor);
    TreasureTrail.tick(gift.state, go.until, {}, {});
    const offer = [...go.gifts];
    const asked = go.stage === "gift" && go.until - go.since === giftFor && offer.length === 2 && offer[0] !== offer[1] && !offer.includes("shield");
    playCard(gift.state, go.since + 500, (card) => card.item === offer[1]);
    const idle = staged(2, 95, (treasure) => (treasure.bags = { 0: [] }));
    Object.assign(idle.turn.go!, { stage: "gift", gifts: ["swap", "map"], since: 1000, until: 11000 });
    idle.turn.moves.push({ ...gift.turn.moves[0], gift: null });
    TreasureTrail.tick(idle.state, 11000 + pickGrace, {}, {});
    check("a gift lets you pick one of two new items, the first one if you take too long", asked && gift.treasure.bags[0]!.join() === `shield,${offer[1]}` && go.stage === "walk" && idle.treasure.bags[0]!.join() === "swap");
};

const ghostChecks = (check: Check) => {
    const playAll = (state: CursorPartyState) => {
        let now = 1500;
        while (state.treasure!.turn!.go) now = playGo(state, now, 1, firstWay);
        return now;
    };
    const quiet = staged(2, 31, (treasure) => Object.assign(treasure.held, { 0: 1 }));
    playAll(quiet.state);
    const sleeps = quiet.turn.haunt === null && quiet.treasure.ghost.at === quiet.board.lair && quiet.turn.endsAt !== null;

    const hunt = staged(3, 32, (treasure, board) => {
        const far = board.far[board.lair];
        treasure.pawns[1] = far.indexOf(Math.max(...far));
        Object.assign(treasure.held, { 0: 2, 1: 2, 2: 0 });
    });
    hunt.state.players[1].score = 50;
    const last = playAll(hunt.state);
    const haunt = hunt.turn.haunt!;
    const prey = hunt.treasure.pawns[1]!;
    const nearer = haunt.path.length === ghostSteps && hunt.board.far[prey][hunt.treasure.ghost.at] === hunt.board.far[prey][hunt.board.lair] - ghostSteps && haunt.caught === null && haunt.at === last && last > landingOf(hunt.turn.moves.at(-1)!);
    check("the ghost sleeps until someone holds 2 treasures, then after the last pawn walks 3 steps a turn toward the leader, stars breaking a tie", sleeps && nearer && ghostWakes === 2, JSON.stringify(haunt));

    const whistled = staged(3, 34, (treasure, board) => {
        const far = board.far[board.lair];
        Object.assign(treasure, { bags: { 0: ["whistle"] }, held: { 1: 5, 2: 1 } });
        treasure.pawns[2] = far.indexOf(Math.max(...far));
        treasure.ghost.restsUntil = 99;
    });
    const reached = (playCard(whistled.state, 1500, (card) => card.item === "whistle"), cardsOf(whistled.treasure, whistled.state.players).map((card) => card.slot).join());
    playCard(whistled.state, 1600, (card) => card.slot === 2);
    const chased = whistled.treasure.whistled === 2 && preyOf(whistled.treasure, whistled.state.players)?.slot === 2;
    let until = whistled.turn.go!.since;
    while (whistled.turn.go) until = playGo(whistled.state, until, 1, firstWay);
    check("a Ghost Whistle sends even a resting ghost 5 steps after the rival picked, for this round alone", reached === "1,2" && chased && whistled.turn.haunt?.path.length === rushSteps && whistled.treasure.whistled === null, JSON.stringify(whistled.turn.haunt));

    const caught = staged(2, 33, (treasure, board) => {
        treasure.pawns[0] = board.ways[board.lair][0];
        Object.assign(treasure.held, { 0: 2 });
    });
    const round = caught.treasure.round;
    playAll(caught.state);
    const taken = caught.turn.haunt!;
    const dropped = taken.caught === 0 && caught.treasure.held[0] === 1 && taken.drop !== null && caught.treasure.gems.includes(taken.drop) && caught.treasure.ghost.at === caught.board.lair && caught.treasure.ghost.restsUntil === round + 1;
    const boom = caught.state.effects.some((effect) => effect.kind === "sound" && effect.name === "boom");
    check("a pawn the ghost reaches drops a treasure for anyone to take, and the ghost goes home to rest a turn", dropped && boom, JSON.stringify([taken, caught.treasure.ghost]));
};

const partyChecks = (check: Check) => {
    const ranked = turnOf(3, 41);
    Object.assign(ranked.treasure!.held, { 0: 2, 1: 1, 2: 1 });
    ranked.pickedAt = { 0: 1, 2: 0 };
    ranked.treasure!.gems = [];
    ranked.treasure!.kinds = {};
    Object.assign(ranked.treasure!.ghost, { restsUntil: 99 });
    playOut(ranked, 1000, (state) => state.phase !== "board");
    check("after the board whoever has not picked yet picks next, wherever they stand", ranked.phase === "choosing" && ranked.chooser === 1, `chooser ${ranked.chooser}`);

    const plain = (treasure: Treasure | null): unknown => JSON.parse(JSON.stringify({ ...treasure, chest: treasure?.chest && { ...treasure.chest, since: 0 } }));
    const went = TreasureTrail.start(playersOf(3), { seed: 9, now: 500, kept: JSON.parse(JSON.stringify(TreasureTrail.keep!(ranked))) });
    check("the next host goes on with the same board, treasures, items and pawns", went.phase === "choosing" && JSON.stringify(plain(went.treasure)) === JSON.stringify(plain(ranked.treasure)), went.phase);

    const late = TreasureTrail.start(playersOf(2), { seed: 42, now: 0, map: "frostPeak" });
    TreasureTrail.join(late, { slot: 2, name: "Robin" });
    const before = late.treasure!.pawns[2];
    TreasureTrail.input(late, late.chooser!, { kind: "pick", game: late.offer[0] }, 1000);
    check("the host's board is the one played, and a late joiner starts on its start space", late.treasure!.board === "frostPeak" && before === undefined && late.treasure!.pawns[2] === boardOf("frostPeak").start && !late.players[2].watching && TreasureTrail.start(playersOf(2), { seed: 1, now: 0, map: "nowhere" }).treasure!.board === "pirateCove");

    const lengths = TreasureTrail.lengths.map((length) => [length.id, length.title, TreasureTrail.lastsFor!(length.id, 4)].join(" | "));
    const totals = ["5", "10", "15", "20", "30", "50", undefined].map((length) => TreasureTrail.start(playersOf(2), { seed: 1, now: 0, length }).total);
    check("six lengths from 5 to 50 rounds, each with its minutes", totals.join() === "5,10,15,20,30,50,8" && lengths.length === 6 && lengths[5].includes("50 Rounds") && lengths.every((length) => /About \d/.test(length)), lengths.join("; "));
};

const voteChecks = (check: Check) => {
    const vote = (state: CursorPartyState, slot: number, what: "pause" | "end", now: number) => TreasureTrail.input(state, slot, { kind: "vote", what }, now);
    const early = turnOf(3, 80);
    early.players[2].bot = true;
    vote(early, 0, "end", 2000);
    const asked = early.total === 8 && early.votes.end.join() === "0" && TreasureTrail.view(early, 2000).voters === 2;
    vote(early, 0, "end", 2000);
    const takenBack = !early.votes.end.length;
    vote(early, 0, "end", 2000);
    vote(early, 1, "end", 2000);
    const agreed = early.total === 1 && early.treasure!.rounds === 1 && early.ending;
    playOut(early, 2000, (state) => state.phase !== "board");
    check("End Game needs everyone's vote, bots aside, can be taken back, and ends with the podium after the round", asked && takenBack && agreed && early.phase === "podium", `${early.phase}, ${early.total}`);

    const mid = TreasureTrail.start(playersOf(2), { seed: 8, now: 0 });
    TreasureTrail.input(mid, mid.chooser!, { kind: "pick", game: mid.offer[0] }, 1000);
    const from = playOut(mid, 1000, () => mid.phase === "play");
    for (const slot of [0, 1]) vote(mid, slot, "end", from);
    playOut(mid, from, () => mid.phase === "results");
    check("voted during a mini game, that one becomes the last and counts double", mid.total === 1 && mid.results!.doubled, JSON.stringify([mid.total, mid.results?.doubled]));

    const rest = turnOf(2, 81);
    for (const slot of [0, 1]) vote(rest, slot, "pause", 2000);
    const still = rest.phase === "board" && rest.pausing;
    const at = playOut(rest, 2000, (state) => state.phase !== "board");
    const paused = rest.phase === "paused";
    TreasureTrail.tick(rest, at + 3600000, {}, {});
    TreasureTrail.input(rest, 0, { kind: "click", x: 900, y: 500, lag: 0 }, at + 3600000);
    TreasureTrail.tick(rest, at + 3600100, {}, {});
    const waits = rest.phase === "paused";
    TreasureTrail.input(rest, 1, { kind: "click", x: 900, y: 500, lag: 0 }, at + 3600200);
    TreasureTrail.tick(rest, at + 3600300, {}, {});
    const on = rest.phase === "choosing" && rest.endsAt > at + 3600300 && !rest.pausing;
    const forced = turnOf(2, 81);
    TreasureTrail.force!(forced, "pause", 2000);
    const until = playOut(forced, 2000, (state) => state.phase !== "board");
    const held = forced.phase === "paused";
    vote(forced, 0, "pause", until);
    TreasureTrail.tick(forced, until + frame, {}, {});
    const alone = forced.phase === "paused";
    TreasureTrail.force!(forced, "pause", until);
    check("a pause starts after the round and lasts until everyone clicked, the host alone never ending it", still && paused && waits && on && alone, JSON.stringify([still, paused, waits, on, alone]));
    check("the owner's word pauses without a vote and ends the pause again", held && forced.phase === "choosing", JSON.stringify([held, forced.phase]));
    const over = TreasureTrail.start(playersOf(3), { seed: 8, now: 0 });
    TreasureTrail.input(over, 1, { kind: "vote", what: "end", force: true }, 500);
    const refused = !over.ending;
    TreasureTrail.force!(over, "end", 600);
    check("the owner's word ends the game after one round, a friend's own force counts as a plain vote", refused && over.ending && over.total === 1, JSON.stringify([refused, over.ending, over.total]));
};

const wholeGame = (count: number, length: string, map: string, check: Check, fakeContext: () => FakeContext) => {
    const state = TreasureTrail.start(playersOf(count), { seed: 40 + count, now: 0, length, map });
    const board = boardOf(map);
    const random = seeded(count);
    const drawn = new Map<string, number>();
    const used = new Set<string>();
    const phases = new Set<string>();
    const faults: string[] = [];
    let largestView = 0;
    let gems = 0;
    let catches = 0;
    let bought = 0;
    let lost = 0;
    let duels = 0;
    let won = 0;
    let boardTime = 0;
    let turns = 0;
    let counted: unknown = null;
    let now = 0;
    for (; now < 6000000 && !TreasureTrail.over(state); now += frame) {
        if (state.phase === "choosing" && now >= state.endsAt - 5000) TreasureTrail.input(state, state.chooser!, { kind: "pick", game: state.offer[0] }, now);
        if (state.phase === "ready" && now >= state.endsAt - readyFor + 1500) for (const player of state.players) TreasureTrail.input(state, player.slot, { kind: "click", x: 960, y: 540, lag: 0 }, now);
        const turn = state.treasure!.turn;
        const go = turn?.go;
        if (state.phase === "board" && go) {
            const luck = (key: string | number) => drawn.get(`${go.slot} ${key}`) ?? drawn.set(`${go.slot} ${key}`, random()).get(`${go.slot} ${key}`)!;
            for (const slot of turn.duel && go.stage === "duel" ? turn.duel.slots : [go.slot]) {
                const move = botGo(state.treasure!, state.players, { slot, now, at: { x: 0, y: 0 }, positions: {}, luck });
                if (move?.click) TreasureTrail.input(state, slot, { kind: "click", x: move.x ?? 0, y: move.y ?? 0, lag: 0 }, now);
            }
            if (go.item) used.add(go.item);
        }
        if (state.phase === "play" && random() < 0.05) TreasureTrail.input(state, Math.floor(random() * count), { kind: "click", x: 200 + random() * 1500, y: 150 + random() * 800, lag: 0 }, now);
        const positions: Positions = Object.fromEntries(state.players.map((player) => [player.slot, { x: 200 + random() * 1500, y: 150 + random() * 800 }]));
        TreasureTrail.tick(state, now, positions, {});
        const after = state.treasure!.turn;
        if (state.phase === "board") boardTime += frame;
        if (after?.endsAt && counted !== after) {
            counted = after;
            turns++;
            gems += after.moves.reduce((total, move) => total + move.worth * move.took.length, 0);
            bought += after.moves.reduce((total, move) => total + Number(move.bought !== null) + (move.chest === null ? 0 : chestHolds), 0);
            lost += [...after.moves.map((move) => move.hurt), ...after.uses.flatMap((use) => use.struck.map((each) => each.hurt))].filter((hurt) => hurt && hurt.drop !== null).length;
            won += after.uses.filter((use) => use.prize === "1 Treasure").length;
            duels += Number(after.duel !== null);
            catches += after.haunt?.caught != null && !after.haunt.blocked ? 1 : 0;
        }
        state.effects.length = 0;
        phases.add(state.phase);
        if (Math.round(now / frame) % 45) continue;
        try {
            const view = TreasureTrail.view(state, now);
            if (state.phase === "board") largestView = Math.max(largestView, JSON.stringify(view).length);
            for (const you of [0, count - 1]) {
                TreasureTrail.draw(fakeContext(), view, TreasureTrail.secret(state, you, now), { now, positions, you });
                TreasureTrail.panel(view, null, you);
                TreasureTrail.control(view, null, you, now);
            }
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
            break;
        }
    }
    const held = state.players.map((player) => state.treasure!.held[player.slot] ?? 0);
    const sum = held.reduce((total, each) => total + each, 0);
    const everyPhase = ["choosing", "ready", "warmUp", "play", "results", "board", "podium", "awards"].every((phase) => phases.has(phase));
    check(
        `a whole game of ${length} rounds on ${board.title} with ${count} players draws in every phase and ends`,
        !faults.length && TreasureTrail.over(state) && everyPhase && sum === gems + bought + won - catches - lost && held.every((each) => each >= 0) && used.size > 2 && largestView > 0 && largestView < 16000,
        faults.length ? faults.slice(0, 2).join("; ") : `${gems} gems, ${bought} bought or from a chest, ${won} from a slot machine, ${lost} lost at 0 hearts, ${duels} duels, ${catches} caught by the ghost, the winner ${Math.max(...held)}, ${[...used].join(" ")} used, ${(boardTime / turns / 1000).toFixed(1)} s a board, the board's largest view ${largestView} bytes, ${(now / 60000).toFixed(1)} minutes`,
    );
};

const seatChecks = (check: Check, fakeContext: () => FakeContext) => {
    const gone = staged(3, 5, (treasure, board) => (treasure.gems = [board.ways[hubOf(board)][0]]));
    TreasureTrail.input(gone.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1200);
    TreasureTrail.leave(gone.state, 0, 1400);
    TreasureTrail.leave(gone.state, 1, 1400);
    TreasureTrail.tick(gone.state, 1400 + frame, {}, {});
    const passed = gone.turn.go!.slot === 2 && gone.turn.go!.stage === "roll" && gone.turn.next.length === 0;
    check("a leaver's go passes on at once and their pawn never moves or takes a gem", passed && gone.turn.moves.length === 0 && gone.treasure.pawns[0] === hubOf(gone.board) && gone.treasure.gems.length === 1, JSON.stringify(gone.turn));

    const swap = staged(3, 6, (treasure) => (treasure.shields = [2]));
    Object.assign(swap.state, { pickedAt: { 2: 3 }, awayTotal: { 2: 900 } });
    swap.state.history = [{ game: "targetRush", rows: [0, 1, 2].map((slot) => ({ slot, place: slot + 1, gained: 1 })) }];
    TreasureTrail.leave(swap.state, 2, 1300);
    TreasureTrail.join(swap.state, { slot: 2, name: "Dan", returning: false });
    const cleared = !swap.turn.next.includes(2) && swap.treasure.pawns[2] === undefined && !swap.treasure.shields.includes(2);
    const forgotten = swap.state.pickedAt[2] === undefined && swap.state.awayTotal[2] === undefined && swap.state.history[0].rows.every((row) => row.slot !== 2);
    playOut(swap.state, 1400, () => swap.turn.endsAt !== null);
    const taken = staged(2, 6, () => {});
    TreasureTrail.leave(taken.state, 0, 1300);
    TreasureTrail.join(taken.state, { slot: 0, name: "Dan", returning: false });
    TreasureTrail.tick(taken.state, 1300 + frame, {}, {});
    const broken = items.flatMap((item) => [0, 1].filter((slot) => {
        const { state, turn } = armed(item, rich, 3);
        state.players[1].score = 5;
        playCard(state, 1500, (card) => card.item === item);
        if (turn.go!.stage === "choose" && item !== "box") playCard(state, 1800, (card) => card.slot === 1 || card.number === 1);
        TreasureTrail.leave(state, slot, 2000);
        TreasureTrail.join(state, { slot, name: "Dan", returning: false }, 2000);
        try {
            for (let now = 2000; now < 5000; now += 90) {
                TreasureTrail.tick(state, now, {}, {});
                TreasureTrail.draw(fakeContext(), JSON.parse(JSON.stringify(TreasureTrail.view(state, now))), null, { now, positions: {}, you: 2 });
            }
        } catch {
            return true;
        }
        return false;
    }).map((slot) => `${item} ${slot}`));
    check("someone new in the seat of a player a show is about breaks nobody's picture", !broken.length, broken.join());
    check("someone new in a freed seat takes nothing of the leaver's: no go, pawn, shield or award stats", cleared && forgotten && [...new Set(swap.turn.moves.map((move) => move.slot))].join() === "0,1" && taken.turn.go!.slot === 1, JSON.stringify({ next: swap.turn.next, shields: swap.treasure.shields }));

    const home = staged(3, 6, (treasure) => Object.assign(treasure, { held: { 0: 2 }, bags: { 0: ["shield"] } }));
    home.state.players[0].score = 9;
    TreasureTrail.leave(home.state, 0, 1100);
    TreasureTrail.tick(home.state, 1100 + frame, {}, {});
    TreasureTrail.join(home.state, { slot: 0, name: "Sam", returning: true });
    const kept = home.state.players[0].score === 9 && !home.state.players[0].watching && home.treasure.held[0] === 2 && home.treasure.bags[0]!.join() === "shield" && home.treasure.pawns[0] !== undefined;
    check("a player back on the board has their stars, treasures, items and pawn, and still gets their go", kept && home.turn.go!.slot === 1 && home.turn.next.at(-1) === 0, JSON.stringify(home.turn.next));

    const mid = TreasureTrail.start(playersOf(3), { seed: 8, now: 0 });
    TreasureTrail.input(mid, mid.chooser!, { kind: "pick", game: mid.offer[0] }, 1000);
    const leftAt = playOut(mid, 1000, () => mid.phase === "play");
    TreasureTrail.leave(mid, 0, leftAt);
    TreasureTrail.join(mid, { slot: 0, name: "Sam", returning: true });
    const sitsOut = mid.players[0].watching;
    playOut(mid, leftAt + frame, () => mid.phase === "board");
    check("a player back during a mini game sits out that one alone and has a go on the board after it", sitsOut && !mid.players[0].watching && mid.treasure!.turn!.next.includes(0), JSON.stringify(mid.treasure!.turn?.next));

    const back = staged(2, 6, () => {});
    TreasureTrail.leave(back.state, 0, 1100);
    TreasureTrail.join(back.state, { slot: 0, name: "Sam", returning: true });
    TreasureTrail.tick(back.state, 1100 + frame, {}, {});
    check("a player back in the middle of their go keeps it, and gets no second one", back.turn.go!.slot === 0 && !back.state.players[0].watching && !back.turn.next.includes(0), JSON.stringify(back.turn));

    const lateClick = (lag: number) => {
        const late = staged(2, 7, () => {});
        const go = late.turn.go!;
        TreasureTrail.input(late.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1500);
        Object.assign(go, { rolled: 1, left: 1 });
        const wanted = optionsOf(late.state).at(-1)!.end;
        const spot = late.board.spaces[wanted];
        TreasureTrail.tick(late.state, go.until, {}, {});
        TreasureTrail.input(late.state, 0, { kind: "click", x: spot.x, y: spot.y, lag }, go.until + 100);
        return late.turn.moves[0]?.path.at(-1) === wanted;
    };
    check("a click seen inside the 12 s counts though it arrives after, one seen after does not", lateClick(120) && !lateClick(20));

    const full = staged(2, 8, (treasure, board) => {
        const next = board.ways[hubOf(board)][0];
        const others = board.spaces.map((spot, space) => space).filter((space) => space !== hubOf(board) && board.far[hubOf(board)][space] > 6).slice(0, gemsFor(2, board));
        treasure.gems = [next, ...others];
    });
    const over = full.treasure.gems.length;
    playGo(full.state, 1500, 1, () => full.treasure.gems[0]);
    const taker = full.turn.moves.flatMap((move) => move.took)[0];
    check("a gem taken while the board holds more than its count is not replaced", over === gemsFor(2, full.board) + 1 && taker !== undefined && taker.drop === null && full.treasure.gems.length === gemsFor(2, full.board), `${over} then ${full.treasure.gems.length}`);

    const ended = TreasureTrail.start(playersOf(3), { seed: 5, now: 0, length: "8" });
    Object.assign(ended, { played: miniGames.slice(0, 8).map((miniGame) => miniGame.id), phase: "results", results: null, endsAt: 1000 });
    [20, 21, 5].forEach((score, slot) => (ended.players[slot].score = score));
    ended.treasure!.held = { 0: 3, 1: 0, 2: 1 };
    TreasureTrail.tick(ended, 1000, {}, {});
    const spoon = ended.reveal.find((award) => award.title === "Wooden Spoon");
    check("party awards follow the treasure standings: the wooden spoon goes to the fewest treasures", ended.phase === "podium" && spoon?.slot === 1 && !ended.reveal.some((award) => award.title === "Photo Finish"), ended.reveal.map((award) => `${award.title} ${award.slot}`).join(", "));
};

export async function run({ check, fakeContext }: Harness) {
    mapChecks(check);
    reachChecks(check);
    gemChecks(check);
    turnChecks(check);
    moveChecks(check);
    itemChecks(check);
    weaponChecks(check);
    useChecks(check);
    trickChecks(check);
    findChecks(check);
    eventChecks(check);
    ghostChecks(check);
    partyChecks(check);
    voteChecks(check);
    seatChecks(check, fakeContext);
    let drawn = 0;
    for (const board of boards) {
        const context = fakeContext();
        drawPreview(context, board.id);
        drawn += context.calls.count;
    }
    check("each board draws alone for the lobby's preview", drawn > 1000, `${drawn} calls`);
    wholeGame(2, "8", "pirateCove", check, fakeContext);
    wholeGame(10, "8", "frostPeak", check, fakeContext);
    wholeGame(3, "15", "lostTemple", check, fakeContext);
    wholeGame(10, "15", "pirateCove", check, fakeContext);
    wholeGame(4, "8", "lavaLagoon", check, fakeContext);
    wholeGame(10, "15", "neonHarbor", check, fakeContext);
    wholeGame(3, "8", "cloudCastle", check, fakeContext);
}

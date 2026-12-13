// Treasure Trail, Every Rule On A Simulated Host Clock
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Positions, Seat } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import type { CursorPartyState } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import { miniGames, readyFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import TreasureTrail from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureTrail.ts";
import { drawPreview } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureDraw.ts";
import { autoPick, boardOf, boards, dropGem, gemClear, gemsFor, kindClear, kindCount, kindsOf, reach, toward, withoutLink } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureMap.ts";
import type { Board, SpaceKind, Step } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureMap.ts";
import { bagMost, betweenMoves, botGo, cardsOf, chooseFor, firstMove, ghostSteps, ghostWakes, itemRollFor, items, landingOf, luckyStars, newsFor, newsOf, optionsOf as waysOpen, pickGrace, planFor, prizeFor, readFor, rollFor, rushing, rushSteps, shotCount, spaceRadius, stepFor, stormy, tumbleFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureTurn.ts";
import type { Item, Treasure } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureTurn.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, boardWidth, edge, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];
const playersOf = (count: number): Seat[] => [...Array(count).keys()].map((slot) => ({ slot, name: names[slot] }));

// A Click On A Space Of The Party's Board
const clickOn = (state: CursorPartyState, slot: number, space: number, now: number) => {
    const spot = boardOf(state.treasure!.board).spaces[space];
    return TreasureTrail.input(state, slot, { kind: "click", x: spot.x, y: spot.y, lag: 0 }, now);
};

// Party After Results, Seats In Order Unless Places Say Otherwise
const turnOf = (count: number, seed: number, places = [...Array(count).keys()].map((slot) => slot + 1), map?: string) => {
    const state = TreasureTrail.start(playersOf(count), { seed, now: 0, map });
    Object.assign(state, { phase: "results", endsAt: 1000, played: ["targetRush"], results: { game: "targetRush", doubled: false, rows: places.map((place, slot) => ({ slot, place, result: "" })) } });
    TreasureTrail.tick(state, 1000, {}, {});
    state.treasure!.bags = {};
    Object.assign(state.treasure!.turn!, { opensAt: 1000, prizes: [] });
    TreasureTrail.tick(state, 1000, {}, {});
    state.effects.length = 0;
    return state;
};

// Ticks The Party Until Something Is So
const playOut = (state: CursorPartyState, from: number, until: (state: CursorPartyState) => boolean) => {
    let now = from;
    for (; now < from + 120000 && !until(state); now += frame) TreasureTrail.tick(state, now, {}, {});
    return now;
};

const optionsOf = (state: CursorPartyState): Step[] => waysOpen(state.treasure!, state.treasure!.turn!.go!);

// One Go By Hand, Returns When The Next Begins
const playGo = (state: CursorPartyState, now: number, rolled: number, endOf: (options: Step[]) => number) => {
    const turn = state.treasure!.turn!;
    const go = turn.go!;
    TreasureTrail.input(state, go.slot, { kind: "click", x: 5, y: 900, lag: 0 }, now);
    go.rolled = rolled;
    clickOn(state, go.slot, endOf(optionsOf(state)), go.rolledAt! + tumbleFor);
    const until = go.until;
    TreasureTrail.tick(state, until, {}, {});
    return until;
};
const firstEnd = (options: Step[]) => options[0].end;

const linked = (board: Board, one: number, other: number) => board.ways[one].includes(other);

const mapChecks = (check: Check) => {
    const faults: string[] = [];
    for (const board of boards) {
        const joined = board.far[0].every((steps) => steps !== Infinity);
        const ways = board.ways.map((each) => each.length);
        const inside = board.spaces.every((space) => space.y - spaceRadius >= hudHeight + 8 && space.y + spaceRadius <= boardHeight - hudHeight && space.x - spaceRadius >= edge && space.x + spaceRadius <= boardWidth - edge);
        const closest = Math.min(...board.spaces.flatMap((space, index) => board.spaces.slice(index + 1).map((other) => Math.hypot(space.x - other.x, space.y - other.y))));
        const marked = [board.start, board.lair, ...board.portals.flat()];
        if (!joined) faults.push(`${board.id} not joined`);
        if (ways.some((count) => count < 2 || count > 4)) faults.push(`${board.id} ways ${Math.min(...ways)} to ${Math.max(...ways)}`);
        if (!inside) faults.push(`${board.id} off the play area`);
        if (closest < spaceRadius * 2 + 8) faults.push(`${board.id} spaces ${closest.toFixed(0)} px apart`);
        if (new Set(marked).size !== marked.length || board.portals.flat().some((space) => board.ways[space].length !== 2)) faults.push(`${board.id} marks`);
        if (board.about !== `${board.spaces.length} Spaces`) faults.push(`${board.id} about`);
    }
    const sizes = boards.map((board) => board.spaces.length);
    check("three boards of 66 to 74 spaces, all joined, 2 to 4 ways out of each, clear of the bars and each other, start, lair and portals apart", !faults.length && boards.length === 3 && sizes.join() === "74,72,66" && TreasureTrail.maps.map((map) => map.id).join() === "pirateCove,frostPeak,lostTemple", faults.length ? faults.join("; ") : sizes.join());

    // Many Junctions, Short Stretches, Spaces Evenly Apart
    const roadFaults: string[] = [];
    for (const board of boards) {
        const junctions = board.ways.filter((each) => each.length > 2).length;
        let longest = 0;
        board.ways.forEach((each, space) => {
            if (each.length < 3) return;
            for (const first of each) {
                let [before, at, run] = [space, first, 0];
                while (board.ways[at].length === 2 && run < board.spaces.length) {
                    run += 1;
                    [before, at] = [at, board.ways[at].find((other) => other !== before)!];
                }
                longest = Math.max(longest, run);
            }
        });
        const gaps = board.links.map(([one, other]) => Math.hypot(board.spaces[one].x - board.spaces[other].x, board.spaces[one].y - board.spaces[other].y));
        if (junctions * 6 < board.spaces.length || longest > 5 || Math.min(...gaps) < 80 || Math.max(...gaps) > 120) roadFaults.push(`${board.id}: ${junctions} junctions, ${longest} plain spaces in a row, gaps ${Math.min(...gaps).toFixed(0)} to ${Math.max(...gaps).toFixed(0)} px`);
    }
    check("every board is a net of roads: a junction for every 6 spaces at least, 5 plain spaces in a row at most, spaces 80 to 120 px apart", !roadFaults.length, roadFaults.join("; "));

    // Turned Over Or Round, Few Spaces Land On Another
    const mirrors = boards.map((board) => {
        const [left, right] = [Math.min(...board.spaces.map((space) => space.x)), Math.max(...board.spaces.map((space) => space.x))];
        const [top, bottom] = [Math.min(...board.spaces.map((space) => space.y)), Math.max(...board.spaces.map((space) => space.y))];
        const shareOf = (flip: (space: { x: number; y: number }) => { x: number; y: number }) => board.spaces.filter((space) => board.spaces.some((other) => Math.hypot(flip(space).x - other.x, flip(space).y - other.y) < spaceRadius)).length / board.spaces.length;
        return Math.max(shareOf(({ x, y }) => ({ x: left + right - x, y })), shareOf(({ x, y }) => ({ x, y: top + bottom - y })), shareOf(({ x, y }) => ({ x: left + right - x, y: top + bottom - y })));
    });
    check("no board mirrors itself: flipped or turned round, under half its spaces land on another", mirrors.every((share) => share < 0.5), mirrors.map((share) => `${(share * 100).toFixed(0)}%`).join(", "));

    // Lucky Spaces And Snares Per Board, Apart, Fresh Per Seed
    const kindFaults: string[] = [];
    for (const board of boards) {
        const layouts = new Set<string>();
        for (let seed = 1; seed <= 200; seed++) {
            const kinds = kindsOf(board, seeded(seed));
            const spaces = Object.keys(kinds).map(Number);
            layouts.add(JSON.stringify(kinds));
            const counts = (["gift", "lucky", "snare"] as SpaceKind[]).map((kind) => spaces.filter((space) => kinds[space] === kind).length - kindCount(board, kind));
            const marked = [board.start, board.lair, ...board.portals.flat()];
            const apart = spaces.every((space) => board.ways[space].length === 2 && [...marked, ...spaces.filter((other) => other !== space)].every((other) => board.far[other][space] >= kindClear));
            if (counts.some((off) => off !== 0) || !apart) kindFaults.push(`${board.id} seed ${seed}: ${counts.join(", ")} off`);
        }
        if (layouts.size < 190) kindFaults.push(`${board.id} only ${layouts.size} layouts`);
    }
    check("over 200 seeds each board gets a gift for every 9 spaces, a lucky space for every 12 and a snare for every 14, on plain stretches, 2 steps from each other and from the start, the lair and the portals", !kindFaults.length, kindFaults.slice(0, 2).join("; "));
};

const reachChecks = (check: Check) => {
    // Every End Is The Roll Away Or A Nearer Gem
    const faults: string[] = [];
    let fewest = Infinity;
    let most = 0;
    for (const board of boards) {
        const gems = [3, 17, 31];
        for (let from = 0; from < board.spaces.length; from++) {
            if (gems.includes(from)) continue;
            for (let rolled = 1; rolled <= 6; rolled++) {
                const options = reach(board, from, rolled, gems);
                fewest = Math.min(fewest, options.length);
                most = Math.max(most, options.length);
                for (const { end, path } of options) {
                    const walked = [from, ...path];
                    const steps = path.every((space, index) => linked(board, walked[index], space) && (index === 0 || space !== walked[index - 1]));
                    const stops = gems.includes(end) ? path.length <= rolled : path.length === rolled;
                    const passes = path.slice(0, -1).some((space) => gems.includes(space));
                    if (path.at(-1) !== end || !steps || !stops || passes) faults.push(`${board.id} from ${from} rolled ${rolled} to ${end}`);
                }
                if (new Set(options.map((option) => option.end)).size !== options.length) faults.push(`${board.id} from ${from} twice`);
            }
        }
    }
    check("a pawn can end exactly its roll away along any way without turning back, or on a gem met sooner, and always has somewhere to go", !faults.length && fewest >= 1 && most >= 4, faults.length ? faults.slice(0, 2).join("; ") : `${fewest} to ${most} ends`);

    // Away Pick: Gem In Reach, Else Nearest, Avoid Snares
    const board = boards[0];
    const [from] = [board.start];
    const options = reach(board, from, 3, []);
    const safe = autoPick(board, options, [], (space) => options.slice(0, -1).some((option) => option.end === space));
    const gem = options[0].end;
    const greedy = autoPick(board, reach(board, from, 3, [gem]), [gem], () => false);
    const far = board.far[from].indexOf(Math.max(...board.far[from]));
    const nearer = autoPick(board, options, [far], () => false);
    check("the pick for someone away takes a gem in reach, else the end nearest a gem, and a snare only when nothing else is open", options.length >= 2 && safe.end === options.at(-1)!.end && greedy.end === gem && options.every((option) => board.far[far][nearer.end] <= board.far[far][option.end]));

    // The Ghost's Way: Each Step Nearer, Never Past Its Prey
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
    const counts = [2, 3, 4, 5, 6, 8, 10].map(gemsFor);
    const starts = [2, 6, 10].map((count) => TreasureTrail.start(playersOf(count), { seed: 3, now: 0 }).treasure!.gems.length);
    check("two more gems lie on the board than players, ten at most", counts.join() === "4,5,6,7,8,10,10" && starts.join() === "4,8,10", counts.join());

    // New Gem Avoids Special Spaces, Stays Clear Of Pawns
    let unclear = 0;
    let onSpecial = 0;
    let crowded = 0;
    for (const board of boards) {
        for (let seed = 1; seed <= 300; seed++) {
            const random = seeded(seed);
            const kinds = kindsOf(board, random);
            const pawns = [...Array(1 + (seed % 10)).keys()].map(() => Math.floor(random() * board.spaces.length));
            const gems = [Math.floor(random() * board.spaces.length)];
            const blocked = [board.start, board.lair, ...board.portals.flat(), ...Object.keys(kinds).map(Number)];
            const dropped = dropGem(board, random, Object.keys(kinds).map(Number), pawns, gems, pawns[0]);
            const clearOf = (space: number) => Math.min(...[...pawns, ...gems].map((other) => board.far[other][space]));
            const possible = board.spaces.some((spot, space) => !blocked.includes(space) && !pawns.includes(space) && !gems.includes(space) && clearOf(space) >= gemClear);
            if (blocked.includes(dropped) || pawns.includes(dropped) || gems.includes(dropped)) onSpecial++;
            if (!possible) crowded++;
            else if (clearOf(dropped) < gemClear) unclear++;
        }
    }
    check("a new gem lands on a free plain space, 3 steps at least from every pawn and gem", unclear === 0 && onSpecial === 0 && crowded < 20, `${unclear} too near, ${onSpecial} on a special space, ${crowded} with no space that far`);
};

const turnChecks = (check: Check) => {
    // Placement Order, Ties By Seed
    const orders = new Set<string>();
    let orderWrong = 0;
    for (let seed = 1; seed <= 400; seed++) {
        const turn = turnOf(4, seed, [2, 4, 1, 2]).treasure!.turn!;
        const order = [turn.go!.slot, ...turn.next];
        if (seed <= 20) orders.add(order.join());
        if (order.length !== 4 || order[0] !== 2 || order[3] !== 1) orderWrong++;
    }
    check("players go in the order they placed, tied players in an order the seed draws", orderWrong === 0 && orders.size === 2, [...orders].join(" | "));

    // Only Whose Go It Is Rolls, The Seed Decides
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
    TreasureTrail.input(twin, 0, { kind: "click", x: 1, y: 1, lag: 0 }, 1900);
    check("a click rolls the die, only for the player whose go it is, 1 to 6 from the party's seed, each about a sixth of the time", cheated === 0 && again[0] === String(twin.treasure!.turn!.go!.rolled) && rolls.every((count) => Math.abs(count / 1200 - 1 / 6) < 0.035), rolls.join(", "));

    // Clicking Your Own End Walks There At Once
    const state = turnOf(3, 11);
    const treasure = state.treasure!;
    const turn = treasure.turn!;
    const board = boardOf(treasure.board);
    const go = turn.go!;
    const opened = go.until - rollFor;
    TreasureTrail.input(state, 0, { kind: "click", x: 960, y: 540, lag: 0 }, opened + 700);
    const mine = optionsOf(state);
    const tooSoon = go.rolledAt! + tumbleFor - 1;
    clickOn(state, 0, mine[0].end, tooSoon);
    const early = go.stage === "pick" && go.rolledAt === opened + 700;
    const open = tooSoon + 1;
    const notAnEnd = board.spaces.findIndex((spot) => mine.every((option) => Math.hypot(spot.x - board.spaces[option.end].x, spot.y - board.spaces[option.end].y) > 80));
    clickOn(state, 0, notAnEnd, open);
    clickOn(state, 1, mine[0].end, open);
    const off = go.stage === "pick" && turn.moves.length === 0;
    const controls = [0, 1, 2].map((slot) => TreasureTrail.control(TreasureTrail.view(state, open), null, slot, open).mode);
    state.effects.length = 0;
    clickOn(state, 0, mine[0].end, open + 10);
    const ticks = state.effects.filter((effect) => effect.kind === "sound" && effect.name === "tick" && effect.slot === 0).length;
    clickOn(state, 0, mine.at(-1)!.end, open + 20);
    const move = turn.moves[0];
    const walks = turn.moves.length === 1 && move.path.at(-1) === mine[0].end && move.at === open + 10 + firstMove && move.path.length <= go.rolled! && ticks === 1;
    check("a click on one of your ends walks there once, with a tick to you alone; before the die lands, off your ends or from anyone else is nothing", early && off && walks);
    check("only the player whose go it is points, seen by everyone, and nobody while a pawn walks", controls.join() === "point,none,none" && TreasureTrail.control(TreasureTrail.view(state, open + 20), null, 0, open + 20).mode === "none" && !JSON.stringify(TreasureTrail.view(state, open).marks).includes("hidden"));
    const view = TreasureTrail.view(state, open + 20);
    check("the board keeps no secret: the view says whose go, the number, the walk and who comes next", view.treasure!.turn!.go!.slot === 0 && view.treasure!.turn!.next.join() === "1,2" && TreasureTrail.secret(state, 0, open + 20) === null);

    // One After Another, The Next Once The Pawn Stands
    const until = go.until;
    const landed = landingOf(move) + (move.warp === null ? 0 : 400);
    TreasureTrail.tick(state, until - 1, {}, {});
    const waited = turn.go!.slot === 0;
    TreasureTrail.tick(state, until, {}, {});
    check("pawns walk one after another, 180 ms a step, the next player rolling 0.5 s after the last one stands", waited && until === landed + betweenMoves && betweenMoves === 500 && turn.go!.slot === 1 && turn.go!.stage === "roll" && turn.next.join() === "2" && stepFor === 180);

    // Time Out Rolls And Picks, Away At Once
    const slow = turnOf(3, 12);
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
    TreasureTrail.away(slow, 1, true, slowGo.until);
    const awayFrom = slowGo.until;
    TreasureTrail.tick(slow, awayFrom, {}, {});
    TreasureTrail.tick(slow, awayFrom + frame, {}, {});
    const awayGo = slowTurn.go!;
    const atOnce = awayGo.slot === 1 && awayGo.stage === "pick";
    TreasureTrail.tick(slow, awayGo.rolledAt! + tumbleFor + readFor, {}, {});
    check("4 s without a click rolls and 6 s more picks, clicks still on their way waited for 150 ms; someone away rolls at once and walks once the number was read", held && rolled && heldAgain && walked && atOnce && awayGo.stage === "walk" && rollFor === 4000 && planFor === 6000 && pickGrace === 150);
};

// A Turn Set Up By Hand, The First Go Open
const staged = (count: number, seed: number, setUp: (treasure: Treasure, board: Board) => void, map?: string) => {
    const state = turnOf(count, seed, undefined, map);
    const treasure = state.treasure!;
    const board = boardOf(treasure.board);
    treasure.kinds = {};
    treasure.gems = [];
    setUp(treasure, board);
    return { state, treasure, board, turn: treasure.turn! };
};

const moveChecks = (check: Check) => {
    // Two Pawns Go For One Gem, Better Placed Wins
    const race = staged(2, 21, (treasure, board) => (treasure.gems = [board.ways[board.start][0]]));
    const gem = race.treasure.gems[0];
    const then = playGo(race.state, 1500, 2, () => gem);
    const open = optionsOf({ ...race.state, treasure: { ...race.treasure, turn: { ...race.turn, go: { ...race.turn.go!, rolled: 2 } } } });
    playGo(race.state, then, 2, firstEnd);
    const [first, second] = race.turn.moves;
    const took = first.took === gem && first.path.join() === String(gem) && race.treasure.held[0] === 1 && first.drop !== null;
    const tooLate = !open.some((option) => option.end === gem) && second.took === null && second.path.length === 2;
    const sounds = race.state.effects.filter((effect) => effect.kind === "sound" && effect.name === "gem");
    check("two pawns near one gem: the better placed goes first, stops on it and takes it, a new gem lands, and the other finds an empty space", took && tooLate && sounds.length === 1 && sounds[0].kind === "sound" && sounds[0].at === landingOf(first), JSON.stringify(race.turn.moves));

    // Lucky Space Pays Stars, Snare Costs The Next Go
    const special = staged(2, 22, (treasure, board) => {
        const [one, other] = board.ways[board.start];
        Object.assign(treasure.kinds, { [one]: "lucky", [other]: "snare" });
    });
    const [luckyAt, snareAt] = special.board.ways[special.board.start];
    const before = special.state.players.map((player) => player.score);
    const after = playGo(special.state, 1500, 1, () => luckyAt);
    const done = playGo(special.state, after, 1, () => snareAt);
    const lucky = special.state.players[0].score === before[0] + luckyStars && special.turn.moves[0].found === "lucky" && luckyStars === 3;
    const caught = special.turn.moves[1].found === "snare" && special.treasure.snared.join() === "1" && special.state.players[1].score === before[1];
    // Snared Player Gets No Go Next Turn, Then One
    const nextTurn = () => {
        Object.assign(special.state, { phase: "results", endsAt: 0, results: { game: "targetRush", doubled: false, rows: [0, 1].map((slot) => ({ slot, place: slot + 2, result: "" })) } });
        for (let open = 0; open < 2; open++) TreasureTrail.tick(special.state, done + 20000 + open * newsFor, {}, {});
        return special.treasure.turn!;
    };
    const sitting = nextTurn();
    const sat = sitting.skipped.join() === "1" && sitting.go!.slot === 0 && !sitting.next.length && special.treasure.snared.length === 0;
    const free = nextTurn();
    check("a lucky space pays 3 stars; a snare costs the next go, then the player rolls again", lucky && caught && sat && free.skipped.length === 0 && free.next.join() === "1", JSON.stringify([special.turn.moves, sitting.skipped]));

    // A Portal Carries A Pawn To Its Twin
    const warp = staged(2, 23, (treasure, board) => (treasure.pawns[0] = board.ways[board.portals[0][0]][0]));
    const [portal, twin] = warp.board.portals[0];
    playGo(warp.state, 1500, 1, () => portal);
    check("landing on a portal carries the pawn to its twin", warp.turn.moves[0].warp === twin && warp.treasure.pawns[0] === twin && warp.turn.moves[0].path.join() === String(portal));
};

// A Card Clicked In Its Middle
const playCard = (state: CursorPartyState, now: number, wanted: (card: ReturnType<typeof cardsOf>[number]) => boolean) => {
    const card = cardsOf(state.treasure!, state.players).find(wanted)!;
    return TreasureTrail.input(state, state.treasure!.turn!.go!.slot, { kind: "click", x: card.x + card.width / 2, y: card.y + card.height / 2, lag: 0 }, now);
};

const itemChecks = (check: Check) => {
    // Winner Or Gift Gets Item, Two Max, Never The Same
    const won = TreasureTrail.start(playersOf(3), { seed: 51, now: 0 });
    Object.assign(won, { phase: "results", endsAt: 1000, played: ["targetRush"], results: { game: "targetRush", doubled: false, rows: [1, 1, 3].map((place, slot) => ({ slot, place, result: "" })) } });
    TreasureTrail.tick(won, 1000, {}, {});
    const prizes = won.treasure!.turn!.prizes;
    const opens = won.treasure!.turn!.opensAt === 1000 + prizeFor && won.treasure!.turn!.go === null;
    const prized = prizes.map((prize) => prize.slot).join() === "0,1" && prizes.every((prize) => won.treasure!.bags[prize.slot]!.join() === prize.item) && !won.treasure!.bags[2];
    const seen = new Set<Item>();
    let bagWrong = 0;
    for (let seed = 1; seed <= 60; seed++) {
        const gift = staged(2, seed, (treasure, board) => {
            for (const next of board.ways[board.start]) treasure.kinds[next] = "gift";
            treasure.bags = { 1: ["shield"] };
        });
        const then = playGo(gift.state, 1500, 1, firstEnd);
        const [first] = gift.turn.moves;
        seen.add(first.gift!);
        if (first.found !== "gift" || gift.treasure.bags[0]!.join() !== first.gift) bagWrong++;
        gift.turn.go!.item = "twice";
        playGo(gift.state, then, 1, firstEnd);
        const bag = gift.treasure.bags[1]!;
        if (bag.length !== bagMost || new Set(bag).size !== bagMost) bagWrong++;
    }
    const full = staged(2, 52, (treasure, board) => {
        for (const next of board.ways[board.start]) treasure.kinds[next] = "gift";
        treasure.bags = { 0: ["shield", "trap"] };
    });
    playGo(full.state, 1500, 1, firstEnd);
    const starred = full.turn.moves[0].gift === null && full.treasure.bags[0]!.length === 2 && full.state.players[0].score === luckyStars;
    check("a mini game's winners and gift spaces give an item, never one already held, two at most, 3 stars when the bag is full", prized && opens && bagWrong === 0 && seen.size === items.length && starred, `${bagWrong} wrong, ${seen.size} kinds seen`);

    // Cards Show Only While Usable, Clicks Beside Never Roll
    const double = staged(2, 53, (treasure) => (treasure.bags = { 0: ["twice", "shield"] }));
    double.turn.go!.until = 1000 + itemRollFor;
    const cards = cardsOf(double.treasure, double.state.players);
    TreasureTrail.input(double.state, 0, { kind: "click", x: cards[0].x - 40, y: cards[0].y + 10, lag: 0 }, 1500);
    const missed = double.turn.go!.stage === "roll";
    playCard(double.state, 1600, (card) => card.item === "twice");
    const spent = double.treasure.bags[0]!.join() === "shield" && double.turn.go!.item === "twice" && cardsOf(double.treasure, double.state.players).length === 0 && double.turn.go!.until === 1600 + rollFor;
    TreasureTrail.input(double.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1700);
    const sum = double.turn.go!.dice.length === 2 && double.turn.go!.rolled === double.turn.go!.dice[0] + double.turn.go!.dice[1];
    check("Double Dice rolls two dice for their sum, one item a go, and a click beside a card rolls nothing", cards.length === 2 && missed && spent && sum, JSON.stringify(double.turn.go));

    // Pick Your Number, Nothing In Time Keeps The Item
    const lucky = staged(2, 54, (treasure) => (treasure.bags = { 0: ["number"] }));
    playCard(lucky.state, 1500, (card) => card.item === "number");
    const asks = lucky.turn.go!.stage === "choose" && lucky.turn.go!.until === 1500 + chooseFor && cardsOf(lucky.treasure, lucky.state.players).map((card) => card.number).join() === "1,2,3,4,5,6";
    playCard(lucky.state, 1800, (card) => card.number === 5);
    const five = lucky.turn.go!.stage === "pick" && lucky.turn.go!.rolled === 5 && !lucky.treasure.bags[0]!.length;
    const kept = staged(2, 55, (treasure) => (treasure.bags = { 0: ["number"] }));
    playCard(kept.state, 1500, (card) => card.item === "number");
    TreasureTrail.tick(kept.state, 1500 + chooseFor + pickGrace, {}, {});
    check("Lucky Die walks the number picked, and stays in the bag when nothing was picked within 7 s", asks && five && kept.turn.go!.stage === "pick" && kept.turn.go!.item === null && kept.treasure.bags[0]!.join() === "number");

    // Swap Trades Places, Then The Go Goes On
    const swap = staged(3, 56, (treasure) => {
        treasure.bags = { 0: ["swap"] };
        treasure.pawns[2] = 30;
    });
    playCard(swap.state, 1500, (card) => card.item === "swap");
    const rivals = cardsOf(swap.treasure, swap.state.players).map((card) => card.slot).join();
    playCard(swap.state, 1900, (card) => card.slot === 2);
    check("Swap trades places with the rival picked, then the player rolls", rivals === "1,2" && swap.treasure.pawns[0] === 30 && swap.treasure.pawns[2] === swap.board.start && swap.turn.jumps.length === 2 && swap.turn.go!.stage === "roll" && swap.turn.go!.until === 1900 + rollFor);

    // Magnet Pulls Nearest Gem Within 3 Steps Of Landing
    const pulls = (steps: number) => {
        const magnet = staged(2, 57, (treasure, board) => {
            treasure.bags = { 0: ["magnet"] };
            const [end] = reach(board, board.start, 1, []).map((option) => option.end);
            treasure.gems = [board.far[end].findIndex((far, space) => far === steps && board.far[board.start][space] > 1)];
        });
        const [gem] = magnet.treasure.gems;
        playCard(magnet.state, 1500, (card) => card.item === "magnet");
        playGo(magnet.state, 1600, 1, firstEnd);
        return magnet.turn.moves[0].took === gem && magnet.treasure.held[0] === 1;
    };
    check("a Magnet pulls in a gem 3 steps from where you land, never one 4 steps away", pulls(3) && pulls(1) && !pulls(4));

    // Trap Snares Next Rival, Takes 3 Stars, Never Its Owner
    const trapped = (shielded: boolean) => {
        const trap = staged(2, 58, (treasure, board) => {
            treasure.bags = { 0: ["trap"] };
            treasure.pawns[0] = board.ways[board.start][0];
            if (shielded) treasure.shields = [1];
        });
        const under = trap.treasure.pawns[0]!;
        trap.state.players[1].score = 2;
        playCard(trap.state, 1500, (card) => card.item === "trap");
        const lies = trap.treasure.traps[under] === 0;
        const then = playGo(trap.state, 1600, 1, firstEnd);
        playGo(trap.state, then, 1, () => under);
        return { ...trap, lies, under, move: trap.turn.moves[1] };
    };
    const open = trapped(false);
    const guardedTrap = trapped(true);
    const caught = open.lies && open.move.found === "trap" && open.move.owner === 0 && open.treasure.snared.join() === "1" && open.state.players[0].score === 2 && open.state.players[1].score === 0 && open.treasure.traps[open.under] === undefined;
    const held = guardedTrap.move.blocked && !guardedTrap.treasure.snared.length && !guardedTrap.treasure.shields.length && guardedTrap.state.players[1].score === 2;
    const own = staged(2, 59, (treasure, board) => (treasure.traps = { [board.ways[board.start][0]]: 0 }));
    playGo(own.state, 1500, 1, () => own.board.ways[own.board.start][0]);
    const idle = staged(2, 60, (treasure) => (treasure.bags = { 0: ["trap"] }));
    const barred = cardsOf(idle.treasure, idle.state.players)[0].idle === true;
    playCard(idle.state, 1500, () => true);
    check("a Trap snares the next rival there and hands over 3 stars at most, spares its owner, cannot lie on a special space, and a Shield takes the blow", caught && held && own.turn.moves[0].found === null && own.treasure.traps[own.turn.moves[0].path[0]] === 0 && barred && idle.turn.go!.item === null, JSON.stringify([open.move, guardedTrap.move]));

    // A Shield Stops A Snare And The Ghost, Once
    const shield = staged(2, 61, (treasure, board) => {
        treasure.bags = { 0: ["shield"] };
        treasure.kinds = { [board.ways[board.start][0]]: "snare" };
    });
    playCard(shield.state, 1500, (card) => card.item === "shield");
    const worn = shield.treasure.shields.join() === "0";
    playGo(shield.state, 1600, 1, () => shield.board.ways[shield.board.start][0]);
    const haunted = staged(2, 62, (treasure, board) => {
        treasure.pawns[0] = board.ways[board.lair][0];
        treasure.held = { 0: 2 };
        treasure.shields = [0];
    });
    playGo(haunted.state, playGo(haunted.state, 1500, 1, firstEnd), 1, firstEnd);
    const haunt = haunted.turn.haunt!;
    check("a Shield blocks one snare or one catch of the ghost, then it is gone", worn && shield.turn.moves[0].blocked && !shield.treasure.snared.length && !shield.treasure.shields.length && haunt.caught === 0 && haunt.blocked && haunt.drop === null && haunted.treasure.held[0] === 2 && !haunted.treasure.shields.length);

    // A Bot Plays Its Own Go Only
    const bot = staged(2, 63, () => {});
    const page = { slot: 0, now: 5000, at: { x: 0, y: 0 }, positions: {}, luck: () => 0.5 };
    check("a bot clicks only in its own go, after thinking a moment", botGo(bot.treasure, bot.state.players, page)?.click === true && botGo(bot.treasure, bot.state.players, { ...page, slot: 1 }) === null && botGo(bot.treasure, bot.state.players, { ...page, now: 1100 }) === null);
};

const eventChecks = (check: Check) => {
    // The Next Round Of A Party, Straight From Its Results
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

    // Shown A Round Ahead, In Every Third Round
    const soon = atRound("pirateCove", 1);
    const shown = soon.treasure.event?.round === 3 && soon.treasure.event.spaces.length === shotCount && !soon.next.shots.length && newsOf(soon.treasure).join() === "soon" && soon.next.opensAt === 90000 + newsFor;
    const aimed = soon.treasure.event!.spaces;
    soon.treasure.pawns = { 0: aimed[2], 1: aimed[5] };
    soon.treasure.shields = [1];
    const fired = nextTurn(soon.state, 120000);
    const hit = fired.shots.join() === aimed.join() && soon.treasure.pawns[0] === soon.board.start && soon.treasure.pawns[1] === aimed[5] && !soon.treasure.shields.length && fired.jumps.length === 2 && newsOf(soon.treasure).join() === "strike" && !aimed.includes(soon.board.start);
    const calm = nextTurn(soon.state, 150000);
    check("every third round something strikes, shown a round ahead: Pirate Cove's ship fires at ten spaces and sends pawns there home, a shield excepted", shown && hit && soon.treasure.event === null && !calm.shots.length && calm.opensAt === 150000, JSON.stringify(fired.jumps));

    // Frost Peak's Wind Halves Every Roll, Rounded Up
    const snow = atRound("frostPeak", 2, (treasure) => (treasure.event = { round: 3, spaces: [] }));
    TreasureTrail.tick(snow.state, snow.next.opensAt, {}, {});
    TreasureTrail.input(snow.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, snow.next.opensAt + 500);
    const go = snow.next.go!;
    const halved = stormy(snow.treasure) && go.rolled === Math.ceil(go.dice[0] / 2);
    nextTurn(snow.state, 150000);
    check("Frost Peak's blizzard halves every roll of its round, rounded up", halved && !stormy(snow.treasure), JSON.stringify(go));

    // Temple Shuts One Path For Good, Never Splitting Board
    const temple = atRound("lostTemple", 1);
    const [one, other] = temple.treasure.event!.spaces;
    nextTurn(temple.state, 120000);
    const shut = temple.treasure.shut?.join() === `${one},${other}`;
    Object.assign(temple.treasure, { gems: [], pawns: { 0: one, 1: one } });
    Object.assign(temple.treasure.turn!, { go: { slot: 0, stage: "pick", rolled: 1 } });
    const blocked = !optionsOf(temple.state).some((option) => option.end === other);
    let cut = 0;
    let safe = 0;
    for (const board of boards) for (const link of board.links) withoutLink(board, link) ? safe++ : cut++;
    const stuck = boards.flatMap((board) => board.links.flatMap((link) => [withoutLink(board, link)].filter((left) => left !== null))).filter((left) => left.spaces.some((spot, space) => [1, 2, 3, 4, 5, 6].some((rolled) => !reach(left, space, rolled, []).length)));
    check("the Lost Temple shuts a path and opens another at its next strike, never one that cuts the board in two or leaves a pawn stuck", shut && blocked && safe > 200 && !stuck.length, `${safe} paths may shut, ${cut} never`);

    // Last Two Rounds: Gems Count Double, Ghost Runs
    const rush = atRound("pirateCove", 6, (treasure, board) => {
        treasure.gems = [board.ways[board.start][0]];
        treasure.ghost.restsUntil = 0;
        treasure.held = { 1: 2 };
        treasure.pawns[1] = board.far[board.lair].indexOf(Math.max(...board.far[board.lair]));
        treasure.kinds = {};
    });
    const first = rushing(rush.treasure) && newsOf(rush.treasure).includes("rush") && !rushing({ round: 6, rounds: 8 }) && !rushing({ round: 1, rounds: 1 });
    TreasureTrail.tick(rush.state, rush.next.opensAt, {}, {});
    let now = playGo(rush.state, rush.next.opensAt + 500, 1, () => rush.treasure.gems[0]);
    now = playGo(rush.state, now, 1, firstEnd);
    check("Final Rush, the last two rounds: a gem is worth 2 and the ghost walks 5 steps", first && rush.treasure.held[0] === 2 && rush.next.moves[0].worth === 2 && rush.next.haunt!.path.length === rushSteps && rushSteps === 5 && now > 0);
};

const ghostChecks = (check: Check) => {
    const playAll = (state: CursorPartyState) => {
        let now = 1500;
        while (state.treasure!.turn!.go) now = playGo(state, now, 1, firstEnd);
        return now;
    };
    // Nobody Holds Two Treasures Yet, So The Ghost Sleeps
    const quiet = staged(2, 31, (treasure) => Object.assign(treasure.held, { 0: 1 }));
    playAll(quiet.state);
    const sleeps = quiet.turn.haunt === null && quiet.treasure.ghost.at === quiet.board.lair && quiet.turn.endsAt !== null;

    // Ghost Hunts The Leader: Most Treasures, Stars On Tie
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

    // Caught: Treasure Falls Far Away, Ghost Goes Home, Rests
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
    // Treasures Rank Above Stars, Stars Break A Tie: The Last Placed Picks Next
    const ranked = turnOf(3, 41);
    Object.assign(ranked.treasure!.held, { 0: 2, 1: 1, 2: 1 });
    ranked.players[0].score = 1;
    ranked.players[1].score = 20;
    ranked.players[2].score = 5;
    ranked.treasure!.gems = [];
    ranked.treasure!.kinds = {};
    Object.assign(ranked.treasure!.ghost, { restsUntil: 99 });
    playOut(ranked, 1000, (state) => state.phase !== "board");
    check("treasures rank above stars and stars break a tie: the last placed by both picks next", ranked.phase === "choosing" && ranked.chooser === 2, `chooser ${ranked.chooser}`);

    // A Late Joiner's Pawn Goes On The Start Space As They Begin To Play
    const late = TreasureTrail.start(playersOf(2), { seed: 42, now: 0, map: "frostPeak" });
    TreasureTrail.join(late, { slot: 2, name: "Robin" });
    const before = late.treasure!.pawns[2];
    TreasureTrail.input(late, late.chooser!, { kind: "pick", game: late.offer[0] }, 1000);
    check("the host's board is the one played, and a late joiner starts on its start space", late.treasure!.board === "frostPeak" && before === undefined && late.treasure!.pawns[2] === boardOf("frostPeak").start && !late.players[2].watching && TreasureTrail.start(playersOf(2), { seed: 1, now: 0, map: "nowhere" }).treasure!.board === "pirateCove");

    // The Lengths And Boards A Host May Pick
    const lengths = TreasureTrail.lengths.map((length) => [length.id, length.title, length.about].join(" | "));
    const totals = ["short", "long", "marathon", undefined].map((length) => TreasureTrail.start(playersOf(2), { seed: 1, now: 0, length }).total);
    check("three lengths: 8 games, 16, and a marathon of every mini game once", totals.join() === `8,16,${miniGames.length},8` && lengths.length === 3 && lengths[2].includes(`${miniGames.length} Games`), lengths.join("; "));
};

// Whole Games With Bots: Ready Clicks, Picks, Wandering Runners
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
    let boardTime = 0;
    let turns = 0;
    let counted: unknown = null;
    let now = 0;
    for (; now < 6000000 && !TreasureTrail.over(state); now += frame) {
        if (state.phase === "choosing" && now >= state.endsAt - 5000) TreasureTrail.input(state, state.chooser!, { kind: "pick", game: state.offer[0] }, now);
        if (state.phase === "ready" && now >= state.endsAt - readyFor + 1500) for (const player of state.players) TreasureTrail.input(state, player.slot, { kind: "click", x: 960, y: 540, lag: 0 }, now);
        const turn = state.treasure!.turn;
        // The App's Own Bot Plays Every Go
        const go = turn?.go;
        if (state.phase === "board" && go) {
            const luck = (key: string | number) => drawn.get(`${go.slot} ${key}`) ?? drawn.set(`${go.slot} ${key}`, random()).get(`${go.slot} ${key}`)!;
            const move = botGo(state.treasure!, state.players, { slot: go.slot, now, at: { x: 0, y: 0 }, positions: {}, luck });
            if (move?.click) TreasureTrail.input(state, go.slot, { kind: "click", x: move.x, y: move.y, lag: 0 }, now);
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
            gems += after.moves.reduce((total, move) => total + move.worth, 0);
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
        `a whole ${length} game on ${board.title} with ${count} players draws in every phase and ends`,
        !faults.length && TreasureTrail.over(state) && everyPhase && sum === gems - catches && held.every((each) => each >= 0) && used.size > 2 && largestView > 0 && largestView < 8000,
        faults.length ? faults.slice(0, 2).join("; ") : `${gems} gems, ${catches} caught by the ghost, the winner ${Math.max(...held)}, ${[...used].join(" ")} used, ${(boardTime / turns / 1000).toFixed(1)} s a board, the board's largest view ${largestView} bytes, ${(now / 60000).toFixed(1)} minutes`,
    );
};

// Leavers, Newcomers, Late Clicks And Gems Kept At Count
const seatChecks = (check: Check) => {
    // A Leaver Passes Their Go On, Their Pawn Stays
    const gone = staged(3, 5, (treasure, board) => (treasure.gems = [board.ways[board.start][0]]));
    TreasureTrail.input(gone.state, 0, { kind: "click", x: 5, y: 5, lag: 0 }, 1200);
    TreasureTrail.leave(gone.state, 0, 1400);
    TreasureTrail.leave(gone.state, 1, 1400);
    TreasureTrail.tick(gone.state, 1400 + frame, {}, {});
    const passed = gone.turn.go!.slot === 2 && gone.turn.go!.stage === "roll" && gone.turn.next.length === 0;
    check("a leaver's go passes on at once and their pawn never moves or takes a gem", passed && gone.turn.moves.length === 0 && gone.treasure.pawns[0] === gone.board.start && gone.treasure.gems.length === 1, JSON.stringify(gone.turn));

    // A Newcomer Mid Turn: No Go, Pawn, Snare Or Stats
    const swap = staged(3, 6, (treasure) => (treasure.snared = [2]));
    Object.assign(swap.state, { chose: { 2: 3 }, awayTotal: { 2: 900 } });
    swap.state.history = [{ game: "targetRush", rows: [0, 1, 2].map((slot) => ({ slot, place: slot + 1, gained: 1 })) }];
    TreasureTrail.leave(swap.state, 2, 1300);
    TreasureTrail.join(swap.state, { slot: 2, name: "Dan", returning: false });
    const cleared = !swap.turn.next.includes(2) && swap.treasure.pawns[2] === undefined && !swap.treasure.snared.includes(2);
    const forgotten = swap.state.chose[2] === undefined && swap.state.awayTotal[2] === undefined && swap.state.history[0].rows.every((row) => row.slot !== 2);
    playOut(swap.state, 1400, () => swap.turn.endsAt !== null);
    // A Go Taken Over At Once Passes On Too
    const taken = staged(2, 6, () => {});
    TreasureTrail.leave(taken.state, 0, 1300);
    TreasureTrail.join(taken.state, { slot: 0, name: "Dan", returning: false });
    TreasureTrail.tick(taken.state, 1300 + frame, {}, {});
    check("someone new in a freed seat takes nothing of the leaver's: no go, pawn, snare or award stats", cleared && forgotten && swap.turn.moves.map((move) => move.slot).join() === "0,1" && taken.turn.go!.slot === 1, JSON.stringify({ next: swap.turn.next, snared: swap.treasure.snared }));

    // Someone Back But Still Watching Walks By Themselves, No Wait
    const back = staged(2, 6, () => {});
    TreasureTrail.leave(back.state, 0, 1100);
    TreasureTrail.join(back.state, { slot: 0, name: "Sam", returning: true });
    const backAt = playOut(back.state, 1100, () => back.turn.moves.length === 1);
    check("a player back mid turn is rolled for and walked at once, so the turn never stalls", back.turn.moves[0].slot === 0 && backAt < 1100 + tumbleFor + readFor + 100, `${backAt.toFixed(0)} ms`);

    // A Click Seen In Time Counts Though It Arrives Late
    const lateClick = (lag: number) => {
        const late = staged(2, 7, () => {});
        const go = late.turn.go!;
        TreasureTrail.input(late.state, 0, { kind: "click", x: 5, y: 5, lag: 0 }, 1500);
        go.rolled = 3;
        const wanted = optionsOf(late.state).at(-1)!.end;
        const spot = late.board.spaces[wanted];
        TreasureTrail.tick(late.state, go.until, {}, {});
        TreasureTrail.input(late.state, 0, { kind: "click", x: spot.x, y: spot.y, lag }, go.until + 100);
        return late.turn.moves[0]?.path.at(-1) === wanted;
    };
    check("a click seen inside the 6 s counts though it arrives after, one seen after does not", lateClick(120) && !lateClick(20));

    // A Gem Taken Over The Count Is Not Replaced
    const full = staged(2, 8, (treasure, board) => {
        const next = board.ways[board.start][0];
        const others = board.spaces.map((spot, space) => space).filter((space) => space !== board.start && board.far[board.start][space] > 6).slice(0, gemsFor(2));
        treasure.gems = [next, ...others];
    });
    const over = full.treasure.gems.length;
    playGo(full.state, 1500, 1, () => full.treasure.gems[0]);
    const taker = full.turn.moves.find((move) => move.took !== null);
    check("a gem taken while the board holds more than its count is not replaced", over === gemsFor(2) + 1 && taker !== undefined && taker.drop === null && full.treasure.gems.length === gemsFor(2), `${over} then ${full.treasure.gems.length}`);

    // Party Awards Rank By Treasures, Then Stars, Like The Podium
    const ended = TreasureTrail.start(playersOf(3), { seed: 5, now: 0, length: "short" });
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
    eventChecks(check);
    ghostChecks(check);
    partyChecks(check);
    seatChecks(check);
    // The Preview Draws Every Board Without A Party
    let drawn = 0;
    for (const board of boards) {
        const context = fakeContext();
        drawPreview(context, board.id);
        drawn += context.calls.count;
    }
    check("each board draws alone for the lobby's preview", drawn > 1000, `${drawn} calls`);
    wholeGame(2, "short", "pirateCove", check, fakeContext);
    wholeGame(10, "short", "frostPeak", check, fakeContext);
    wholeGame(3, "long", "lostTemple", check, fakeContext);
    wholeGame(10, "long", "pirateCove", check, fakeContext);
}

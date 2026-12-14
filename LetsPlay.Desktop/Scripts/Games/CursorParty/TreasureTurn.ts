// Treasure Trail's Rules: Goes, Items, Map Events And The Ghost
import type { BotMove, BotPage, Effect, Point, Random } from "../Contract.ts";
import { pick, shuffle, whole } from "../Random.ts";
import { boardWidth, gap, hudHeight } from "../Theme.ts";
import type { CursorPartyPlayer } from "./CursorParty.ts";
import { apart, bestWay, boardOf, dropGem, gemsFor, kindsOf, toward, twinOf, waysFrom } from "./TreasureMap.ts";
import type { Board, Kinds, SpaceKind, Step } from "./TreasureMap.ts";

export type Item = "twice" | "number" | "again" | "stars" | "gold" | "balloon" | "magnet" | "shield" | "swap" | "trap";
export const items: Item[] = ["twice", "number", "again", "stars", "gold", "balloon", "magnet", "shield", "swap", "trap"];

// A Gem Taken, And The New One Dropped
export interface Take {
    gem: number;
    at: number;
    drop: number | null;
}

// One Walk To A Fork Or The End
export interface Move {
    slot: number;
    from: number;
    path: number[];
    at: number;

    took: Take[];
    worth: number;

    // Spaces Whose Gold It Took, And Stars Each Step Gave
    coins: number[];
    stars: number;
    found: SpaceKind | "trap" | null;

    // The Item A Gift Held, Or Whose Trap It Was
    gift: Item | null;
    owner: number | null;

    // A Shield Took The Blow
    blocked: boolean;
    warp: number | null;
}

// Pawn Sent Elsewhere Without Walking: Swap Or Balloon
export interface Jump {
    slot: number;
    from: number;
    to: number;
    at: number;
}

// The Ghost's Walk, Who It Caught, Where Treasure Fell
export interface Haunt {
    at: number;
    from: number;
    path: number[];
    caught: number | null;
    blocked: boolean;
    drop: number | null;
}

// Player's Go: Item, Roll, Then Pick And Walk Per Fork
export interface Go {
    slot: number;
    startedAt: number;
    stage: "roll" | "choose" | "pick" | "walk";
    since: number;

    // When This Stage Ends, A Click Ends It Sooner
    until: number;
    item: Item | null;
    dice: number[];
    rolled: number | null;
    rolledAt: number | null;

    // Steps Left, And The Space Behind, Never Walked Back To
    left: number;
    before: number | null;

    // Once A Choice Timed Out The Rest Walks By Itself
    auto: boolean;

    // How Many More Goes Follow This One
    again: number;
}

// Everyone Goes Once, One After Another, Then The Ghost
export interface Turn {
    openedAt: number;

    // The First Go Waits For What Is Shown First
    opensAt: number;
    prizes: { slot: number; item: Item }[];

    // Spaces The Ship Fires Gold Onto As This Turn Opens
    shots: number[];
    go: Go | null;

    // Who Goes After, Better Placed First
    next: number[];
    moves: Move[];
    jumps: Jump[];
    haunt: Haunt | null;
    endsAt: number | null;
}

// Board Wide Round Event, Shown One Round Ahead
export interface BoardEvent {
    round: number;
    spaces: number[];
}

export interface Treasure {
    board: string;
    kinds: Kinds;
    pawns: { [slot: number]: number | undefined };
    gems: number[];
    held: { [slot: number]: number | undefined };
    bags: { [slot: number]: Item[] | undefined };
    shields: number[];

    // Whose Trap Lies On A Space
    traps: { [space: number]: number | undefined };

    // Spaces With Gold On Them
    coins: number[];
    ghost: { at: number; restsUntil: number };
    event: BoardEvent | null;
    round: number;

    // Boards This Party, One After Every Mini Game
    rounds: number;
    turn: Turn | null;
}

// Roll, Choose, Pick, Tumble, Read, Step, Ghost And Rest Timings
export const rollFor = 4000;
export const itemRollFor = 9000;
export const chooseFor = 7000;
export const planFor = 6000;
export const tumbleFor = 900;
export const readFor = 500;

// A Click Seen In Time May Arrive This Late
export const pickGrace = 150;
export const firstMove = 120;
export const stepFor = 180;
export const betweenMoves = 500;
export const warpFor = 400;
export const jumpFor = 500;
export const ghostStepFor = 260;
export const ghostSteps = 3;
export const boardRest = 1500;

// News And Prizes Show Before The First Go
export const newsFor = 2600;
export const prizeFor = 1400;

// Lucky Pays 3 Stars, A Trap Takes 3
export const luckyStars = 3;
export const coinStars = 2;
export const bagMost = 3;
export const magnetReach = 3;
export const balloonReach = 3;

// Two Rounds From The End Gems Count Double
export const rushRounds = 2;
export const rushSteps = 5;

// Something Good Happens Every Third Round
export const eventEvery = 3;
export const shotCount = 10;
export const shotEvery = 70;
export const shotFor = 650;

// The Ghost Wakes Once Someone Holds This Many Treasures
export const ghostWakes = 2;

export const spaceRadius = 28;
const pickReach = 18;

export const eventOf = (board: Board): "coins" | "lights" | "gifts" => (board.look === "cove" ? "coins" : board.look === "peak" ? "lights" : "gifts");

export const rushing = (treasure: Pick<Treasure, "round" | "rounds">): boolean => treasure.rounds > rushRounds && treasure.round > treasure.rounds - rushRounds;
export const worthOf = (treasure: Pick<Treasure, "round" | "rounds">): number => (rushing(treasure) ? 2 : 1);

// The Northern Lights Double Every Roll Of Their Round
export const lit = (treasure: Pick<Treasure, "board" | "event" | "round">): boolean => treasure.event?.round === treasure.round && eventOf(boardOf(treasure.board)) === "lights";

// Pawns On Start, Ghost In Lair, Gems Far Away
export const newTreasure = (id: string | undefined, random: Random, slots: readonly number[], rounds: number): Treasure => {
    const board = boardOf(id);
    const treasure: Treasure = { board: board.id, kinds: kindsOf(board, random), pawns: Object.fromEntries(slots.map((slot) => [slot, board.start])), gems: [], held: {}, bags: {}, shields: [], traps: {}, coins: [], ghost: { at: board.lair, restsUntil: 0 }, event: null, round: 0, rounds, turn: null };
    for (let count = gemsFor(slots.length); count > 0; count--) treasure.gems.push(dropGem(board, random, takenOf(treasure), [board.start], treasure.gems, null));
    return treasure;
};

const takenOf = (treasure: Pick<Treasure, "kinds" | "traps" | "coins">) => [...Object.keys(treasure.kinds).map(Number), ...Object.keys(treasure.traps).map(Number), ...treasure.coins];

const standingOf = (treasure: Pick<Treasure, "held">, player: CursorPartyPlayer) => (treasure.held[player.slot] ?? 0) * 1000 + player.score;
const playing = (treasure: Pick<Treasure, "pawns">, players: readonly CursorPartyPlayer[]) => players.filter((player) => !player.gone && !player.watching && treasure.pawns[player.slot] !== undefined);
const pawnsOf = (treasure: Treasure, players: readonly CursorPartyPlayer[]) => playing(treasure, players).map((player) => treasure.pawns[player.slot]!);
const leaderOf = (treasure: Treasure, players: readonly CursorPartyPlayer[]) => playing(treasure, players).reduce<CursorPartyPlayer | null>((best, player) => (!best || standingOf(treasure, player) > standingOf(treasure, best) ? player : best), null);

// Whom The Ghost Hunts, The Leader, Nearest On Tie
export const preyOf = (treasure: Pick<Treasure, "board" | "pawns" | "held" | "ghost">, players: readonly CursorPartyPlayer[]): CursorPartyPlayer | null => {
    const board = boardOf(treasure.board);
    const nearness = (player: CursorPartyPlayer) => board.far[treasure.ghost.at][treasure.pawns[player.slot]!];
    return playing(treasure, players)
        .filter((player) => (treasure.held[player.slot] ?? 0) >= ghostWakes)
        .reduce<CursorPartyPlayer | null>((best, player) => (!best || standingOf(treasure, player) > standingOf(treasure, best) || (standingOf(treasure, player) === standingOf(treasure, best) && nearness(player) < nearness(best)) ? player : best), null);
};

// An Item, Or Stars When The Bag Is Full
const give = (treasure: Treasure, random: Random, player: CursorPartyPlayer): Item | null => {
    const { slot } = player;
    const bag = treasure.bags[slot] ?? [];
    if (bag.length >= bagMost) {
        player.score += luckyStars;
        return null;
    }
    const item = pick(
        random,
        items.filter((each) => !bag.includes(each)),
    );
    treasure.bags[slot] = [...bag, item];
    return item;
};

const spend = (treasure: Treasure, slot: number, item: Item) => (treasure.bags[slot] = (treasure.bags[slot] ?? []).filter((each) => each !== item));

// A Shield Breaks On The First Bad Thing
const guarded = (treasure: Treasure, slot: number): boolean => {
    if (!treasure.shields.includes(slot)) return false;
    treasure.shields = treasure.shields.filter((other) => other !== slot);
    return true;
};

// Nothing Else On It, So A Trap Can Lie There
const isBare = (treasure: Treasure, space: number) => {
    const board = boardOf(treasure.board);
    return !treasure.kinds[space] && treasure.traps[space] === undefined && twinOf(board, space) === null && space !== board.start && space !== board.lair;
};

// Last Round's Preview Happens, Next One Is Shown
const strike = (treasure: Treasure, turn: Turn, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const board = boardOf(treasure.board);
    const kind = eventOf(board);
    const event = treasure.event;
    if (event && event.round < treasure.round) treasure.event = null;
    if (event?.round === treasure.round) {
        if (kind === "coins") {
            turn.shots = event.spaces.filter((space) => !treasure.gems.includes(space) && treasure.traps[space] === undefined);
            treasure.coins = [...turn.shots];
            turn.shots.forEach((_, index) => effects.push({ kind: "sound", name: "coin", at: now + index * shotEvery + shotFor }));
        }
        if (kind === "gifts") for (const player of playing(treasure, players)) reward(treasure, turn, random, player);
        effects.push({ kind: "sound", name: "win" }, { kind: "note", text: `The Board's ${kind === "coins" ? "Ship Fired Gold" : kind === "lights" ? "Northern Lights Came" : "Idol Gave Everyone An Item"}` });
    }
    const ahead = treasure.round + 1;
    if (ahead % eventEvery === 0 && ahead <= treasure.rounds) {
        const plain = board.spaces.map((_, space) => space).filter((space) => isBare(treasure, space));
        treasure.event = { round: ahead, spaces: kind === "coins" ? shuffle(random, plain).slice(0, shotCount) : [] };
        effects.push({ kind: "sound", name: "signal" });
    }
};

// Banners As A Turn Opens
export const newsOf = (treasure: Treasure): ("rush" | "soon" | "strike")[] => [
    ...(rushing(treasure) && treasure.round === treasure.rounds - rushRounds + 1 ? (["rush"] as const) : []),
    ...(treasure.event ? ([treasure.event.round === treasure.round ? "strike" : "soon"] as const) : []),
];

const reward = (treasure: Treasure, turn: Turn, random: Random, player: CursorPartyPlayer) => {
    const item = give(treasure, random, player);
    if (item) turn.prizes.push({ slot: player.slot, item });
};

// New Turn: The Map's Event, Then Winners' Items
export const openTurn = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], order: readonly number[], winners: readonly number[], now: number, effects: Effect[]): void => {
    const openedAt = Math.round(now);
    treasure.round += 1;
    const turn: Turn = { openedAt, opensAt: openedAt, prizes: [], shots: [], go: null, next: [...order], moves: [], jumps: [], haunt: null, endsAt: null };
    treasure.turn = turn;
    strike(treasure, turn, random, players, openedAt, effects);
    for (const player of playing(treasure, players)) if (winners.includes(player.slot)) reward(treasure, turn, random, player);
    if (turn.prizes.length) effects.push({ kind: "sound", name: "bank" });
    turn.opensAt += newsOf(treasure).length ? newsFor : turn.prizes.length ? prizeFor : 0;
};

// Where A Direction's Arrow Sits, Beside The Pawn
export const arrowOf = (board: Board, at: number, { path }: Step): Point => {
    const [from, to] = [board.spaces[at], board.spaces[path[0]]];
    return { x: from.x + (to.x - from.x) * 0.55, y: from.y + (to.y - from.y) * 0.55 };
};

// The Direction Under A Spot, By Arrow Or Space
export const wayAt = (board: Board, at: number, options: readonly Step[], spot: Point): Step | undefined => {
    const near = options
        .flatMap((option) => [arrowOf(board, at, option), ...option.path.map((space) => board.spaces[space])].map((point, index) => ({ option, index, off: apart(point, spot) })))
        .filter(({ off }) => off <= spaceRadius + pickReach)
        // A Space Two Directions Share Counts For The Shorter
        .sort((one, other) => one.off - other.off || one.index - other.index);
    return near[0]?.option;
};

// When A Move's Pawn Lands Or Steps Through
export const landingOf = (move: Move): number => move.at + move.path.length * stepFor;
const settledOf = (move: Move): number => landingOf(move) + (move.warp === null ? 0 : warpFor);
export const passedAt = (move: Move, space: number): number => move.at + (move.path.indexOf(space) + 1) * stepFor;
export const caughtAt = (haunt: Haunt): number => haunt.at + haunt.path.length * ghostStepFor;

// Top Bar Cards: Your Items, Or An Item's Question
export interface Card extends Point {
    width: number;
    height: number;
    item?: Item;
    number?: number;
    slot?: number;

    // Shown Faint, A Trap Cannot Lie Here
    idle?: boolean;
}

export const cardHeight = 92;
const itemWidth = 400;
const numberWidth = 92;
const rivalWidth = 170;

export const cardsOf = (treasure: Treasure, players: readonly CursorPartyPlayer[]): Card[] => {
    const go = treasure.turn?.go;
    if (!go) return [];
    const row = (width: number, cards: Omit<Card, "x" | "y" | "width" | "height">[]): Card[] =>
        cards.map((card, place) => ({ ...card, x: (boardWidth - cards.length * (width + gap) + gap) / 2 + place * (width + gap), y: hudHeight + gap, width, height: cardHeight }));
    // Never One On The Same Space, That Would Waste It
    const rivals = playing(treasure, players).filter((player) => treasure.pawns[player.slot] !== treasure.pawns[go.slot]);
    if (go.stage === "roll" && !go.item) return row(itemWidth, (treasure.bags[go.slot] ?? []).map((item) => ({ item, idle: (item === "trap" && !isBare(treasure, treasure.pawns[go.slot]!)) || (item === "swap" && !rivals.length) })));
    if (go.stage !== "choose") return [];
    if (go.item === "number") return row(numberWidth, [1, 2, 3, 4, 5, 6].map((number) => ({ number })));
    return row(
        rivalWidth,
        rivals.map(({ slot }) => ({ slot })),
    );
};

export const cardAt = (cards: readonly Card[], spot: Point): Card | undefined => cards.find((card) => spot.x >= card.x && spot.x <= card.x + card.width && spot.y >= card.y && spot.y <= card.y + card.height);

const rollStage = (treasure: Treasure, go: Go, now: number) => {
    const usable = !go.item && (treasure.bags[go.slot]?.length ?? 0) > 0;
    Object.assign(go, { stage: "roll", since: now, until: now + (usable ? itemRollFor : rollFor) } satisfies Partial<Go>);
};

// Only The Host Rolls, From The Party's Seed
const roll = (treasure: Treasure, go: Go, random: Random, now: number, effects: Effect[], chosen: number | null = null) => {
    const rolledAt = Math.round(now);
    const dice = chosen !== null ? [chosen] : Array.from({ length: go.item === "twice" ? 2 : 1 }, () => whole(random, 1, 6));
    const sum = dice.reduce((total, die) => total + die, 0);
    Object.assign(go, { stage: "pick", since: rolledAt, dice, rolled: lit(treasure) ? sum * 2 : sum, rolledAt, before: null, until: rolledAt + tumbleFor + planFor } satisfies Partial<Go>);
    go.left = go.rolled!;
    effects.push({ kind: "sound", name: "roll" });
};

// One Item A Go, Before The Roll
const play = (treasure: Treasure, go: Go, item: Item, random: Random, now: number, effects: Effect[]) => {
    const at = Math.round(now);
    go.item = item;
    effects.push({ kind: "sound", name: "ready" });
    if (item === "number" || item === "swap") {
        Object.assign(go, { stage: "choose", since: at, until: at + chooseFor } satisfies Partial<Go>);
        return;
    }
    spend(treasure, go.slot, item);
    if (item === "shield") treasure.shields = [...treasure.shields, go.slot];
    if (item === "trap") treasure.traps[treasure.pawns[go.slot]!] = go.slot;
    if (item === "again") go.again += 1;
    if (item === "balloon") {
        const from = treasure.pawns[go.slot]!;
        const to = balloonSpot(treasure, random, from);
        treasure.turn!.jumps.push({ slot: go.slot, from, to, at });
        treasure.pawns[go.slot] = to;
    }
    rollStage(treasure, go, at);
};

// A Few Steps From The Gem Farthest Away
const balloonSpot = (treasure: Treasure, random: Random, from: number): number => {
    const { far, spaces } = boardOf(treasure.board);
    const gem = treasure.gems.reduce((best, each) => (far[from][each] > far[from][best] ? each : best), treasure.gems[0]);
    const near = spaces.map((_, space) => space).filter((space) => far[gem]?.[space] === balloonReach && treasure.traps[space] === undefined);
    return near.length ? pick(random, near) : from;
};

const choose = (treasure: Treasure, go: Go, card: Card, random: Random, now: number, effects: Effect[]) => {
    spend(treasure, go.slot, go.item!);
    if (card.number !== undefined) return roll(treasure, go, random, now, effects, card.number);
    const at = Math.round(now);
    const [mine, theirs] = [treasure.pawns[go.slot]!, treasure.pawns[card.slot!]!];
    treasure.turn!.jumps.push({ slot: go.slot, from: mine, to: theirs, at }, { slot: card.slot!, from: theirs, to: mine, at });
    Object.assign(treasure.pawns, { [go.slot]: theirs, [card.slot!]: mine });
    effects.push({ kind: "sound", name: "dash" });
    rollStage(treasure, go, at);
};

const takeGem = (treasure: Treasure, move: Move, gem: number, at: number, random: Random, players: readonly CursorPartyPlayer[]) => {
    const take: Take = { gem, at, drop: null };
    move.took.push(take);
    treasure.held[move.slot] = (treasure.held[move.slot] ?? 0) + move.worth;
    treasure.gems = treasure.gems.filter((other) => other !== gem);
    // A Fallen Treasure Taken Leaves The Board At Its Count
    if (treasure.gems.length >= gemsFor(playing(treasure, players).length)) return;
    const leader = leaderOf(treasure, players);
    // Never On The Way Being Walked
    take.drop = dropGem(boardOf(treasure.board), random, [...takenOf(treasure), ...move.path], pawnsOf(treasure, players), treasure.gems, leader && treasure.pawns[leader.slot]!);
    treasure.gems.push(take.drop);
};

// What A Space Does To Whoever Lands On It
const land = (treasure: Treasure, go: Go, move: Move, end: number, random: Random, players: readonly CursorPartyPlayer[]) => {
    const board = boardOf(treasure.board);
    const player = players.find((each) => each.slot === move.slot)!;
    const kind = treasure.kinds[end];
    const owner = treasure.traps[end];
    if (kind === "lucky") {
        move.found = "lucky";
        player.score += luckyStars;
    } else if (kind === "gift") {
        move.found = "gift";
        move.gift = give(treasure, random, player);
    } else if (kind === "again") {
        move.found = "again";
        go.again += 1;
    } else if (owner !== undefined && owner !== move.slot) {
        move.found = "trap";
        move.owner = owner;
        delete treasure.traps[end];
        move.blocked = guarded(treasure, move.slot);
        if (move.blocked) return;
        const paid = Math.min(luckyStars, player.score);
        player.score -= paid;
        const rival = players.find((each) => each.slot === owner && !each.gone);
        if (rival) rival.score += paid;
    } else if (twinOf(board, end) !== null) {
        move.warp = twinOf(board, end);
        treasure.pawns[move.slot] = move.warp!;
    }
};

const soundOf = (move: Move) => (move.found === null ? (move.warp !== null ? "dash" : null) : move.blocked ? "seat" : move.found === "trap" ? "miss" : move.found === "again" ? "ready" : "coin");

// Everything A Go's Walks Did, For The Log
const noteOf = (moves: readonly Move[], go: Go, name: string): string => {
    const gems = moves.reduce((total, move) => total + move.took.length, 0);
    const { found, warp } = moves.at(-1)!;
    const what = [gems ? `Took ${gems} Gem${gems > 1 ? "s" : ""}` : null, found && `Found A ${found[0].toUpperCase()}${found.slice(1)}`, warp !== null ? "Took A Portal" : null].filter(Boolean);
    return [`${name} Rolled ${go.rolled}${go.item ? ` With ${go.item}` : ""}`, ...what].join(" And ");
};

// Walks To The Next Fork, Only The Last Step Lands
const walk = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], { path, end }: Step, now: number, effects: Effect[]) => {
    const turn = treasure.turn!;
    const go = turn.go!;
    const board = boardOf(treasure.board);
    const from = treasure.pawns[go.slot]!;
    const player = players.find((each) => each.slot === go.slot)!;
    const move: Move = { slot: go.slot, from, path, at: Math.round(now) + firstMove, took: [], worth: worthOf(treasure) * (go.item === "gold" ? 2 : 1), coins: [], stars: go.item === "stars" ? path.length : 0, found: null, gift: null, owner: null, blocked: false, warp: null };
    treasure.pawns[go.slot] = end;
    const met = treasure.gems;
    path.forEach((space, index) => {
        if (met.includes(space) && treasure.gems.includes(space)) takeGem(treasure, move, space, move.at + (index + 1) * stepFor, random, players);
    });
    // Gold Under A Pawn Is Taken As It Sets Off
    move.coins = treasure.coins.filter((space) => space === from || path.includes(space));
    treasure.coins = treasure.coins.filter((space) => !move.coins.includes(space));
    for (const space of move.coins) effects.push({ kind: "sound", name: "coin", at: passedAt(move, space) });
    player.score += move.stars + move.coins.length * coinStars;
    turn.moves.push(move);
    Object.assign(go, { stage: "walk", since: Math.round(now), left: go.left - path.length, before: path.at(-2) ?? from, until: landingOf(move) } satisfies Partial<Go>);
    if (go.left === 0) {
        land(treasure, go, move, end, random, players);
        // A Magnet Pulls In The Nearest Gem Within Reach
        const at = treasure.pawns[go.slot]!;
        const near = go.item === "magnet" ? treasure.gems.filter((gem) => board.far[at][gem] <= magnetReach).sort((one, other) => board.far[at][one] - board.far[at][other]) : [];
        if (near.length) takeGem(treasure, move, near[0], landingOf(move), random, players);
        const sound = soundOf(move);
        if (sound) effects.push({ kind: "sound", name: sound, at: landingOf(move) });
        effects.push({ kind: "note", text: noteOf(
            walksOf(turn, go),
            go,
            player.name,
        ) });
        go.until = settledOf(move) + betweenMoves;
    }
    for (const { at } of move.took) effects.push({ kind: "sound", name: "gem", at });
};

// This Go's Own Walks, Not Those Of One Before It
export const walksOf = (turn: Turn, go: Go): Move[] => turn.moves.filter((move) => move.slot === go.slot && move.at >= go.startedAt);

export const ghostFade = 600;

// The Ghost Moves Last, Then The Board Rests
const haunting = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const turn = treasure.turn!;
    const board = boardOf(treasure.board);
    const ghost = treasure.ghost;
    const at = Math.round(now);
    turn.go = null;
    turn.endsAt = at + boardRest;
    // Asleep After A Catch, With No Prey Walks Home
    if (treasure.round <= ghost.restsUntil || !turn.moves.length) return;
    const prey = preyOf(treasure, players);
    const target = prey ? treasure.pawns[prey.slot]! : board.lair;
    const haunt: Haunt = { at, from: ghost.at, path: toward(board, ghost.at, target, rushing(treasure) ? rushSteps : ghostSteps), caught: null, blocked: false, drop: null };
    if (!prey && !haunt.path.length) return;
    ghost.at = haunt.path.at(-1) ?? ghost.at;
    if (prey && ghost.at === target) {
        haunt.caught = prey.slot;
        haunt.blocked = guarded(treasure, prey.slot);
        // Caught, Treasure Falls Far Away, Ghost Goes Home
        if (!haunt.blocked) {
            treasure.held[prey.slot] = (treasure.held[prey.slot] ?? 0) - 1;
            haunt.drop = dropGem(board, random, takenOf(treasure), pawnsOf(treasure, players), treasure.gems, target);
            treasure.gems.push(haunt.drop);
        }
        ghost.at = board.lair;
        ghost.restsUntil = treasure.round + 1;
        effects.push({ kind: "sound", name: haunt.blocked ? "seat" : "boom", at: caughtAt(haunt) }, { kind: "note", text: `The Ghost Caught ${prey.name}${haunt.blocked ? "'s Shield" : ""}` });
    }
    turn.haunt = haunt;
    turn.endsAt = caughtAt(haunt) + (haunt.caught === null ? 0 : ghostFade) + boardRest;
};

export const optionsOf = (treasure: Pick<Treasure, "board" | "pawns">, go: Pick<Go, "slot" | "left" | "before">): Step[] => waysFrom(boardOf(treasure.board), treasure.pawns[go.slot]!, go.before, go.left);

const bestOf = (treasure: Treasure, slot: number, left: number, before: number | null) => bestWay(boardOf(treasure.board), treasure.pawns[slot]!, before, left, treasure.gems, (space) => (treasure.traps[space] ?? slot) !== slot);

const autoStep = (treasure: Treasure, go: Go): Step => {
    const { first } = bestOf(treasure, go.slot, go.left, go.before);
    return optionsOf(treasure, go).find((option) => option.path[0] === first)!;
};

// Only Whose Go It Is, By When They Saw It
export const clickBoard = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], slot: number, click: Point & { lag: number }, now: number, effects: Effect[]): void => {
    const go = treasure.turn?.go;
    if (!go || go.slot !== slot || treasure.pawns[slot] === undefined || now - click.lag >= go.until) return;
    const cards = cardsOf(treasure, players);
    const card = cardAt(cards, click);
    if (go.stage === "roll") {
        if (card?.item && !card.idle) play(treasure, go, card.item, random, now, effects);
        // Beside A Card Is A Missed Card, Never A Roll
        else if (!cards.length || click.y > cards[0].y + cardHeight + gap) roll(treasure, go, random, now, effects);
        return;
    }
    if (go.stage === "choose") {
        if (card) choose(treasure, go, card, random, now, effects);
        return;
    }
    if (go.stage !== "pick" || now < go.rolledAt! + tumbleFor) return;
    const picked = wayAt(boardOf(treasure.board), treasure.pawns[slot]!, optionsOf(treasure, go), click);
    if (!picked) return;
    effects.push({ kind: "sound", name: "tick", slot });
    walk(treasure, random, players, picked, now, effects);
};

// The Turn's Clock, True Once It Is Over
export const turnTick = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]): boolean => {
    const turn = treasure.turn!;
    if (turn.endsAt !== null) return now >= turn.endsAt;
    if (now < turn.opensAt) return false;
    // A Leaver's Pawn Stays, A Newcomer's Waits For The Start
    const here = (slot: number) => players.some((player) => player.slot === slot && !player.gone) && treasure.pawns[slot] !== undefined;
    const go = turn.go;
    if (go?.stage === "walk" && go.left > 0 && now >= go.until && here(go.slot)) {
        // At A Fork With Steps Left, The Next Choice
        Object.assign(go, { stage: "pick", since: go.until, until: go.until + planFor } satisfies Partial<Go>);
        effects.push({ kind: "sound", name: "ready", slot: go.slot });
    }
    if (!go || (go.stage === "walk" ? now >= go.until : !here(go.slot))) {
        const slot = go?.again && here(go.slot) ? go.slot : turn.next.find(here);
        if (slot === undefined) haunting(treasure, random, players, now, effects);
        else {
            const again = slot === go?.slot;
            if (!again) turn.next = turn.next.slice(turn.next.indexOf(slot) + 1);
            turn.go = { slot, startedAt: Math.round(now), stage: "roll", since: 0, until: 0, item: null, dice: [], rolled: null, rolledAt: null, left: 0, before: null, auto: false, again: again ? go.again - 1 : 0 };
            rollStage(treasure, turn.go, Math.round(now));
            effects.push({ kind: "sound", name: "ready", slot });
        }
        return false;
    }
    if (go.stage === "walk") return false;
    // Someone Away Or Watching Never Holds Others Up
    const idle = players.some((player) => player.slot === go.slot && (player.away || player.watching));
    // Clicks Seen In Time, Still On Their Way, Count
    const late = now >= go.until + pickGrace;
    if (go.stage === "roll" || go.stage === "choose") {
        // An Item Nothing Was Chosen For Stays In The Bag
        if (go.stage === "choose" && (idle || late)) go.item = null;
        if (idle || late) roll(treasure, go, random, now, effects);
        return false;
    }
    go.auto ||= late;
    // With One Way Only There Is Nothing To Choose
    if (late || ((idle || go.auto || optionsOf(treasure, go).length === 1) && now >= go.rolledAt! + tumbleFor + readFor)) walk(treasure, random, players, autoStep(treasure, go), now, effects);
    return false;
};

// What The Board Waits For Next
export const waitsUntil = (treasure: Treasure, now: number): number => treasure.turn?.endsAt ?? treasure.turn?.go?.until ?? Math.max(now, treasure.turn?.opensAt ?? now);

// Bot's Go: Plays Most Items, Heads For Gems, Sometimes Strays
export const botGo = (treasure: Treasure, players: readonly CursorPartyPlayer[], { slot, now, luck }: BotPage): BotMove | null => {
    const go = treasure.turn?.go;
    if (!go || go.slot !== slot || go.stage === "walk") return null;
    const board = boardOf(treasure.board);
    const draw = (key: string) => luck(`${treasure.round} ${key}`);
    const cards = cardsOf(treasure, players).filter((card) => !card.idle);
    const onCard = (card: Card | undefined): BotMove | null => (card ? { x: card.x + card.width / 2, y: card.y + card.height / 2, click: true } : null);
    if (now < go.since + 700 + draw(go.stage) * 900) return null;
    if (go.stage === "roll") return (draw("use") < 0.7 ? onCard(pick(() => draw("item"), cards)) : null) ?? { ...board.die, click: true };
    if (go.stage === "choose" && go.item === "swap") {
        const leader = [...cards].sort((one, other) => (treasure.held[other.slot!] ?? 0) - (treasure.held[one.slot!] ?? 0))[0];
        return onCard(leader);
    }
    if (go.stage === "choose") {
        const worth = (card: Card) => bestOf(treasure, slot, card.number!, null).score;
        return onCard(cards.reduce((best, card) => (worth(card) > worth(best) ? card : best)));
    }
    if (now < go.rolledAt! + tumbleFor + 600) return null;
    const options = optionsOf(treasure, go);
    const step = draw(`stray ${go.left}`) < 0.15 ? pick(() => draw(`way ${go.left}`), options) : autoStep(treasure, go);
    return { ...board.spaces[step.path[0]], click: true };
};

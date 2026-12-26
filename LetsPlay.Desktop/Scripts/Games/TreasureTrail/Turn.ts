import type { BotMove, BotPage, Effect, Point, Random } from "../Contract.ts";
import { apart, isIn } from "../Geometry.ts";
import { pick, shuffle, whole } from "../Random.ts";
import { boardWidth, countText, edge, gap, hudHeight, paces } from "../Theme.ts";
import type { Weather } from "../Toy/Weather.ts";
import type { CursorPartyPlayer } from "../CursorParty/CursorParty.ts";
import type { BoardEvent } from "./Boards/Board.ts";
import type { TrickState } from "./Boards/Tricks.ts";
import { botDuel, clickDuel, duelKinds, duelStars, duelUntil, newDuel, tickDuel } from "./Duel.ts";
import type { Duel, DuelKind } from "./Duel.ts";
import { bestWay, boardOf, dropGem, gemsFor, kindsOf, roadsOf, toward, twinOf, waysFrom } from "./Map.ts";
import type { Board, Kinds, SpaceKind, Step } from "./Map.ts";

export const prices = {
    twice: 5,
    triple: 8,
    number: 6,
    boots: 3,
    again: 8,
    balloon: 6,
    swap: 5,
    cannon: 3,
    twister: 5,

    stars: null,
    gold: 8,
    magnet: 5,
    map: 8,
    quake: 5,
    slots: 4,
    box: 3,

    shield: 4,
    mirror: 5,
    heal: 3,
    trade: 4,

    trap: 3,
    mine: 5,
    banana: 2,

    sling: 3,
    rocket: 6,
    bomb: 6,
    storm: 8,
    bowl: 5,
    fireworks: 5,
    slow: 4,
    pocket: 5,
    purse: null,
    thief: 15,
    whistle: 6,
    ufo: 5,
} as const satisfies { [item: string]: number | null };
export type Item = keyof typeof prices;
export const items = Object.keys(prices) as Item[];

export const reaches: { [item in Item]?: number } = { swap: Infinity, trade: Infinity, slow: Infinity, whistle: Infinity, rocket: Infinity, ufo: Infinity, sling: 6, pocket: 5, purse: 5, thief: 4 };

export const harms: { [item in Item]?: number } = { sling: 2, storm: 2, rocket: 3, bomb: 3, mine: 3, bowl: 2, fireworks: 1 };

interface Take {
    gem: number;
    at: number;
    drop: number | null;
}

interface Move {
    slot: number;
    from: number;
    path: number[];
    at: number;
    took: Take[];
    worth: number;
    coins: number[];
    stars: number;
    found: Exclude<SpaceKind, "shop"> | "trap" | "mine" | "banana" | "spare" | null;
    gift: Item | null;
    owner: number | null;
    paid: number;
    hurt: Hurt | null;
    blocked: boolean;
    warp: number | null;
    ride: number;
    key: number | null;
    chest: number | null;
    bought: number | null;
}

export interface Hurt {
    hearts: number;
    before: number;
    out: boolean;
    drop: number | null;
}

interface Struck {
    slot: number;
    space: number;
    at: number;
    guard: "shield" | "mirror" | null;
    hurt: Hurt | null;
    loot: string | null;
}

export interface Use {
    item: Item;
    slot: number;
    from: number;
    at: number;
    lands: number;
    struck: Struck[];
    way?: number[];
    gems?: { from: number | null; to: number }[];
    prize?: string;
    became?: Item;
}

interface Jump {
    slot: number;
    from: number;
    to: number;
    at: number;
    takes: number;
    by: Item | null;
}

export interface Haunt {
    at: number;
    from: number;
    path: number[];
    caught: number | null;
    blocked: boolean;
    drop: number | null;
}

export interface Go {
    slot: number;
    startedAt: number;
    stage: "roll" | "shop" | "choose" | "pick" | "walk" | "gift" | "duel";
    since: number;
    until: number;
    item: Item | null;
    dice: number[];
    rolled: number | null;
    rolledAt: number | null;
    left: number;
    before: number | null;
    auto: boolean;
    again: number;
    shopped: boolean;
    gifts: Item[];
    rival: number | null;
}

export interface Turn {
    openedAt: number;
    opensAt: number;
    prizes: { slot: number; item: Item }[];
    shots: number[];
    go: Go | null;
    next: number[];
    moves: Move[];
    jumps: Jump[];
    uses: Use[];
    haunt: Haunt | null;
    duel: Duel | null;
    endsAt: number | null;
}

interface Chest {
    at: number;
    key: number | null;
    holder: number | null;
    since: number;
}

interface ComingEvent {
    round: number;
    spaces: number[];
}

export interface Treasure {
    board: string;
    weather?: Weather | null;
    kinds: Kinds;
    pawns: { [slot: number]: number | undefined };
    gems: number[];
    held: { [slot: number]: number | undefined };
    bags: { [slot: number]: Item[] | undefined };
    shields: number[];
    mirrors: number[];
    slowed: number[];
    hearts: { [slot: number]: number | undefined };
    shop: Item[];
    traps: { [space: number]: number | undefined };
    mines: { [space: number]: number | undefined };
    bananas: { [space: number]: number | undefined };
    coins: number[];
    ghost: { at: number; restsUntil: number };
    event: ComingEvent | null;
    merchant: number | null;
    chest: Chest | null;
    whistled: number | null;
    duels: DuelKind[];
    wear: number;
    trick: { at: number; before: TrickState };
    round: number;
    rounds: number;
    turn: Turn | null;
}

export const rollFor = 8000;
export const itemRollFor = 15000;
export const chooseFor = 12000;
export const planFor = 12000;
export const giftFor = 8000;
export const tumbleFor = 1000;
export const readFor = 500;

export const pickGrace = 150;
export const firstMove = 80;
export const stepFor = 250;
export const betweenMoves = 650;
export const warpFor = 480;
export const rideFor = 700;
export const jumpFor = 560;
export const ghostStepFor = 300;
export const ghostSteps = 3;
const boardRest = 1300;

export const soonFor = 250;
export const showFor = 900;
export const flightFor = 650;
export const struckFor = 700;
export const backFor = 400;
export const boltEvery = 90;
export const waveEvery = 60;
export const ballEvery = 90;
export const burstEvery = 180;
export const flights: { [item in Item]?: [after: number, takes: number] } = { balloon: [250, 800], swap: [250, 650], cannon: [450, 600], twister: [250, 800], ufo: [0, 900] };

export const newsFor = 3200;
export const prizeFor = 1500;

export const luckyStars = 2;
export const coinStars = 1;
export const trailSteps = 2;
export const bagMost = 3;
export const magnetReach = 3;
export const balloonReach = 3;

export const heartsMost = 5;
export const healSpace = 2;
export const healItem = 3;
export const bootSteps = 3;
export const bombReach = 3;
export const mapReach = 3;
export const purseStars = 3;
export const farSteps = 5;
export const ballSteps = 8;
export const rockets = 3;
export const merchantStars = 10;
export const merchantStays = 2;
export const chestHolds = 3;
const chestEvery = 5;
const chestFirst = 3;
const chestLeast = 2;
const quietClear = 4;
const tideGems = 2;
const shopSize = 4;

const rushRounds = 2;
export const rushSteps = 5;

const eventEvery = 3;
export const shotCount = 10;
export const shotEvery = 70;
export const shotFor = 650;

export const ghostWakes = 2;

export const spaceRadius = 28;
const pickReach = 18;

export const rushing = (treasure: Pick<Treasure, "round" | "rounds">): boolean => treasure.rounds > rushRounds && treasure.round > treasure.rounds - rushRounds;
export const worthOf = (treasure: Pick<Treasure, "round" | "rounds">): number => (rushing(treasure) ? 2 : 1);

export const lit = (treasure: Pick<Treasure, "board" | "event" | "round">): boolean => treasure.event?.round === treasure.round && eventOf(treasure)?.kind === "lights";

export const eventOf = (treasure: Pick<Treasure, "board" | "event">): BoardEvent | null => treasure.event && boardOf(treasure.board).spec.events[(treasure.event.round / eventEvery + 1) % 2];

export const priceOf = (treasure: Treasure, item: Item): number => Math.ceil(prices[item]! / (treasure.event?.round === treasure.round && eventOf(treasure)?.kind === "sale" ? 2 : 1));

export const newTreasure = (id: string | undefined, random: Random, slots: readonly number[], rounds: number): Treasure => {
    const board = boardOf(id);
    const treasure: Treasure = { board: board.id, kinds: kindsOf(board, random), pawns: Object.fromEntries(slots.map((slot) => [slot, board.start])), gems: [], held: {}, bags: {}, shields: [], mirrors: [], slowed: [], hearts: {}, shop: [], traps: {}, mines: {}, bananas: {}, coins: [], ghost: { at: board.lair, restsUntil: 0 }, event: null, merchant: null, chest: null, whistled: null, duels: [], wear: 0, trick: { at: 0, before: { round: 0, wear: 0 } }, round: 0, rounds, turn: null };
    for (let count = gemsFor(slots.length, board); count > 0; count--) treasure.gems.push(dropGem(board, random, takenOf(treasure), [board.start], treasure.gems, null));
    treasure.duels = shuffle(random, duelKinds);
    return treasure;
};

const finds = ({ merchant, chest }: Pick<Treasure, "merchant" | "chest">) => [merchant, chest?.at, chest?.key].filter((space) => typeof space === "number");

const takenOf = (treasure: Pick<Treasure, "kinds" | "traps" | "mines" | "bananas" | "coins" | "merchant" | "chest">) => [...finds(treasure), ...[treasure.kinds, treasure.traps, treasure.mines, treasure.bananas].flatMap((each) => Object.keys(each).map(Number)), ...treasure.coins];

export const heartsOf = (treasure: Pick<Treasure, "hearts">, slot: number): number => treasure.hearts[slot] ?? heartsMost;

export const isSafe = (treasure: Pick<Treasure, "board" | "pawns">, slot: number): boolean => boardOf(treasure.board).lane.includes(treasure.pawns[slot]!);

const standingOf = (treasure: Pick<Treasure, "held">, player: CursorPartyPlayer) => (treasure.held[player.slot] ?? 0) * 1000 + player.score;
const playing = (treasure: Pick<Treasure, "pawns">, players: readonly CursorPartyPlayer[]) => players.filter((player) => !player.gone && !player.watching && treasure.pawns[player.slot] !== undefined);
const pawnsOf = (treasure: Treasure, players: readonly CursorPartyPlayer[]) => playing(treasure, players).map((player) => treasure.pawns[player.slot]!);
const leaderOf = (treasure: Treasure, players: readonly CursorPartyPlayer[]) => playing(treasure, players).reduce<CursorPartyPlayer | null>((best, player) => (!best || standingOf(treasure, player) > standingOf(treasure, best) ? player : best), null);

export const preyOf = (treasure: Pick<Treasure, "board" | "pawns" | "held" | "ghost" | "whistled">, players: readonly CursorPartyPlayer[]): CursorPartyPlayer | null => {
    const board = boardOf(treasure.board);
    const nearness = (player: CursorPartyPlayer) => board.far[treasure.ghost.at][treasure.pawns[player.slot]!];
    const loose = playing(treasure, players).filter((player) => (treasure.held[player.slot] ?? 0) > 0 && !isSafe(treasure, player.slot));
    const called = loose.find((player) => player.slot === treasure.whistled);
    if (called) return called;
    return loose
        .filter((player) => treasure.held[player.slot]! >= ghostWakes)
        .reduce<CursorPartyPlayer | null>((best, player) => (!best || standingOf(treasure, player) > standingOf(treasure, best) || (standingOf(treasure, player) === standingOf(treasure, best) && nearness(player) < nearness(best)) ? player : best), null);
};

const chanceOf = (price: number | null) => (price === null ? 3 : price <= 4 ? 4 : price <= 6 ? 3 : price <= 8 ? 2 : 1);
const chances = items.flatMap((item): Item[] => Array(chanceOf(prices[item])).fill(item));

const give = (treasure: Treasure, random: Random, player: CursorPartyPlayer): Item | null => {
    const { slot } = player;
    const bag = treasure.bags[slot] ?? [];
    if (bag.length >= bagMost) {
        player.score += luckyStars;
        return null;
    }
    const item = freshItem(random, bag);
    treasure.bags[slot] = [...bag, item];
    return item;
};

const freshItem = (random: Random, held: readonly Item[]): Item =>
    pick(
        random,
        chances.filter((each) => !held.includes(each)),
    );

const spend = (treasure: Treasure, slot: number, item: Item) => (treasure.bags[slot] = (treasure.bags[slot] ?? []).filter((_, place, bag) => place !== bag.indexOf(item)));

const guarded = (treasure: Treasure, slot: number): boolean => {
    if (!treasure.shields.includes(slot)) return false;
    treasure.shields = treasure.shields.filter((other) => other !== slot);
    return true;
};

const laidOn = (treasure: Treasure, space: number): number | undefined => treasure.traps[space] ?? treasure.mines[space] ?? treasure.bananas[space];

const isBare = (treasure: Treasure, space: number) => {
    const board = boardOf(treasure.board);
    return !treasure.kinds[space] && laidOn(treasure, space) === undefined && twinOf(board, space) === null && !board.lane.includes(space) && space !== board.lair && !finds(treasure).includes(space);
};

const openSpots = (treasure: Treasure) => {
    const board = boardOf(treasure.board);
    return board.spaces.map((_, space) => space).filter((space) => board.ways[space].length === 2 && isBare(treasure, space) && !treasure.gems.includes(space));
};

const firmSpots = (treasure: Treasure) => openSpots(treasure).filter((space) => boardOf(treasure.board).tricky.every((spaces) => !spaces.includes(space)));

const quietSpot = (treasure: Treasure, random: Random, others: readonly number[], clear: number): number | null => {
    const { far } = boardOf(treasure.board);
    const open = firmSpots(treasure);
    const clearOf = (space: number) => Math.min(clear, ...others.map((other) => far[other][space]));
    const most = Math.max(...open.map(clearOf));
    return open.length ? pick(random, open.filter((space) => clearOf(space) === most)) : null;
};

const nearestSpot = (treasure: Treasure, from: number): number | null => {
    const { far } = boardOf(treasure.board);
    return openSpots(treasure).reduce<number | null>((best, space) => (best === null || far[from][space] < far[from][best] ? space : best), null);
};

const spotNear = (treasure: Treasure, random: Random, spots: readonly number[], from: number, steps: number): number | null => {
    const { far } = boardOf(treasure.board);
    const offOf = (space: number) => Math.abs(far[from][space] - steps);
    const least = Math.min(...spots.map(offOf));
    return spots.length ? pick(random, spots.filter((space) => offOf(space) === least)) : null;
};

export const chestComes = (rounds: number, round: number): boolean => round % chestEvery === chestFirst && round <= rounds - chestLeast;

const openRound = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const { round, wear } = treasure;
    const { rested } = boardOf(treasure.board).spec.trick;
    treasure.trick = { at: now, before: { round: round - 1, wear } };
    if (rested) treasure.wear = rested(wear);
    const pawns = pawnsOf(treasure, players);
    if (round % merchantStays === 0) {
        treasure.merchant = null;
        treasure.merchant = quietSpot(treasure, random, pawns, quietClear);
    }
    if (treasure.chest || !chestComes(treasure.rounds, round)) return;
    const at = quietSpot(treasure, random, pawns, quietClear);
    if (at === null) return;
    treasure.chest = { at, key: null, holder: null, since: now };
    treasure.chest.key = quietSpot(treasure, random, [at, ...pawns], Math.max(quietClear, Math.max(...boardOf(treasure.board).far[at]) / 2)) ?? nearestSpot(treasure, at) ?? at;
    effects.push({ kind: "sound", name: "spawn" });
};

const strike = (treasure: Treasure, turn: Turn, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const board = boardOf(treasure.board);
    const event = treasure.event;
    const struck = event?.round === treasure.round ? eventOf(treasure) : null;
    if (event && event.round < treasure.round) treasure.event = null;
    if (event && struck) {
        const { kind, log } = struck;
        if (kind === "coins") {
            turn.shots = event.spaces.filter((space) => !treasure.gems.includes(space) && laidOn(treasure, space) === undefined);
            treasure.coins = [...turn.shots];
            turn.shots.forEach((_, index) => effects.push({ kind: "sound", name: "coin", at: now + index * shotEvery + shotFor }));
        }
        if (kind === "gifts") for (const player of playing(treasure, players)) reward(treasure, turn, random, player);
        if (kind === "gems") for (let gem = 0; gem < tideGems; gem++) treasure.gems.push(dropGem(board, random, takenOf(treasure), pawnsOf(treasure, players), treasure.gems, null));
        if (kind === "care") {
            treasure.hearts = {};
            treasure.shields = playing(treasure, players).map((player) => player.slot);
        }
        effects.push({ kind: "sound", name: "win" }, { kind: "note", text: log });
    }
    const ahead = treasure.round + 1;
    if (ahead % eventEvery === 0 && ahead <= treasure.rounds) {
        const plain = board.spaces.map((_, space) => space).filter((space) => isBare(treasure, space));
        treasure.event = { round: ahead, spaces: [] };
        if (eventOf(treasure)!.kind === "coins") treasure.event.spaces = shuffle(random, plain).slice(0, shotCount);
        effects.push({ kind: "sound", name: "signal" });
    }
};

export const newsOf = (treasure: Treasure): ("rush" | "merchant" | "chest" | "soon" | "strike")[] => [
    ...(rushing(treasure) && treasure.round === treasure.rounds - rushRounds + 1 ? (["rush"] as const) : []),
    ...(treasure.merchant !== null && treasure.round === merchantStays ? (["merchant"] as const) : []),
    ...(treasure.chest && treasure.chest.since === treasure.turn?.openedAt ? (["chest"] as const) : []),
    ...(treasure.event ? ([treasure.event.round === treasure.round ? "strike" : "soon"] as const) : []),
];

const reward = (treasure: Treasure, turn: Turn, random: Random, player: CursorPartyPlayer) => {
    const item = give(treasure, random, player);
    if (item) turn.prizes.push({ slot: player.slot, item });
};

const freshTurn = (openedAt: number, next: number[] = []): Turn => ({ openedAt, opensAt: openedAt, prizes: [], shots: [], go: null, next, moves: [], jumps: [], uses: [], haunt: null, duel: null, endsAt: null });

export const openedAhead = (treasure: Treasure, now: number): Treasure => ({ ...treasure, round: treasure.round + 1, trick: { at: now - 1, before: { round: treasure.round, wear: treasure.wear } }, turn: freshTurn(now) });

export const openTurn = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], order: readonly number[], winners: readonly number[], now: number, effects: Effect[]): void => {
    const openedAt = Math.round(now);
    treasure.round += 1;
    const turn = freshTurn(openedAt, [...order]);
    treasure.turn = turn;
    treasure.shop = [...new Set(shuffle(random, chances.filter((item) => prices[item] !== null)))].slice(0, shopSize);
    openRound(treasure, random, players, openedAt, effects);
    strike(treasure, turn, random, players, openedAt, effects);
    for (const player of playing(treasure, players)) if (winners.includes(player.slot)) reward(treasure, turn, random, player);
    if (turn.prizes.length) effects.push({ kind: "sound", name: "bank" });
    turn.opensAt += newsOf(treasure).length ? newsFor : turn.prizes.length ? prizeFor : 0;
};

const arrowMost = 64;

export const arrowOf = (board: Board, at: number, { path }: Step): Point => {
    const [from, to] = [board.spaces[at], board.spaces[path[0]]];
    const share = Math.min(0.55, arrowMost / apart(from, to));
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
};

export const wayAt = (board: Board, at: number, options: readonly Step[], spot: Point): Step | undefined => {
    const near = options
        .flatMap((option) => [arrowOf(board, at, option), ...option.path.map((space) => board.spaces[space])].map((point, index) => ({ option, index, off: apart(point, spot) })))
        .filter(({ off }) => off <= spaceRadius + pickReach)
        .sort((one, other) => one.off - other.off || one.index - other.index);
    return near[0]?.option;
};

export const landingOf = (move: Move): number => move.at + move.ride + move.path.length * stepFor;
const settledOf = (move: Move): number => landingOf(move) + (move.warp === null ? 0 : warpFor);
export const passedAt = (move: Move, space: number): number => move.at + move.ride + (move.path.indexOf(space) + 1) * stepFor;
export const caughtAt = (haunt: Haunt): number => haunt.at + haunt.path.length * ghostStepFor;

export interface Card extends Point {
    width: number;
    height: number;
    item?: Item;
    number?: number;
    slot?: number;
    price?: number;
    idle?: string;
}

export const cardTop = hudHeight + gap;
export const cardHeight = 172;
const cardSizes = { item: [232, cardHeight], number: [104, 108] } as const;
const rivalWidth = (rivals: number) => 114 + 162 / Math.max(3, rivals);

const lootOf = (treasure: Treasure, slot: number, rival: number) => (treasure.bags[rival] ?? []).filter((item) => !(treasure.bags[slot] ?? []).includes(item));

const ballWay = (treasure: Treasure, players: readonly CursorPartyPlayer[], from: number): number[] => {
    const { spaces, ways, lane } = roadsOf(boardOf(treasure.board), treasure, -1);
    const pawns = pawnsOf(treasure, players);
    const roads = new Map<number, number[]>([[from, []]]);
    for (const [space, road] of roads) {
        if (space !== from && pawns.includes(space)) {
            while (road.length < ballSteps) {
                const [before, at] = [road.at(-2) ?? from, road.at(-1)!].map((each) => spaces[each]);
                const ahead = { x: at.x * 2 - before.x, y: at.y * 2 - before.y };
                const on = ways[road.at(-1)!].filter((next) => next !== from && !road.includes(next) && !lane.includes(next));
                if (!on.length) break;
                road.push(on.reduce((best, next) => (apart(spaces[next], ahead) < apart(spaces[best], ahead) ? next : best)));
            }
            return road;
        }
        if (road.length < ballSteps) for (const next of ways[space]) if (!roads.has(next) && !lane.includes(next)) roads.set(next, [...road, next]);
    }
    return [];
};

const rivalsFor = (treasure: Treasure, players: readonly CursorPartyPlayer[], slot: number, item: Item): CursorPartyPlayer[] => {
    if (isSafe(treasure, slot)) return [];
    const at = treasure.pawns[slot]!;
    const { far } = boardOf(treasure.board);
    const reach = item === "bomb" ? bombReach : (reaches[item] ?? Infinity);
    const way = item === "bowl" ? ballWay(treasure, players, at) : [];
    return playing(treasure, players).filter((player) => {
        if (player.slot === slot || isSafe(treasure, player.slot) || far[at][treasure.pawns[player.slot]!] > reach) return false;
        if (item === "swap" || item === "twister") return treasure.pawns[player.slot] !== at;
        if (item === "bowl") return way.includes(treasure.pawns[player.slot]!);
        if (item === "trade") return heartsOf(treasure, player.slot) > heartsOf(treasure, slot);
        if (item === "slow") return !treasure.slowed.includes(player.slot);
        if (item === "thief" || item === "whistle") return (treasure.held[player.slot] ?? 0) > 0;
        if (item === "purse") return player.score > 0;
        return item !== "pocket" || lootOf(treasure, slot, player.slot).length > 0;
    });
};

const strikes: { [item in Item]?: [thrown: string, landed: string] } = { sling: ["sling", "hit"], rocket: ["rocket", "boom"], bomb: ["sling", "hit"], storm: ["signal", "thunder"], bowl: ["bowl", "pins"], fireworks: ["fireworks", "burst"], slow: ["sling", "slow"], whistle: ["whistle", "ghost"], pocket: ["dash", "steal"], purse: ["dash", "steal"], thief: ["dash", "steal"], ufo: ["ufo", "beam"], trade: ["trade", "heal"] };

const idleOf = (treasure: Treasure, players: readonly CursorPartyPlayer[], slot: number, item: Item): string | undefined => {
    if ((item === "trap" || item === "mine" || item === "banana") && !isBare(treasure, treasure.pawns[slot]!)) return "Not on this space";
    if (item === "heal" && heartsOf(treasure, slot) >= heartsMost) return "Your hearts are full";
    if ((item === "shield" && treasure.shields.includes(slot)) || (item === "mirror" && treasure.mirrors.includes(slot))) return "One is up already";
    if ((item === "quake" || item === "balloon") && !treasure.gems.length) return "No gem on the map";
    if ((item === "balloon" || item === "cannon" || item === "ufo") && !firmSpots(treasure).length) return "No free space left";
    if ((strikes[item] || item === "swap" || item === "twister") && !rivalsFor(treasure, players, slot, item).length) return isSafe(treasure, slot) ? "Not from the start" : item === "trade" ? "Nobody has more hearts" : "Nobody in reach";
    return undefined;
};

const starsOf = (players: readonly CursorPartyPlayer[], slot: number) => players.find((player) => player.slot === slot)?.score ?? 0;

const unsoldOf = (treasure: Treasure, players: readonly CursorPartyPlayer[], slot: number, item: Item) => (treasure.bags[slot]?.includes(item) ? "You hold one already" : starsOf(players, slot) < priceOf(treasure, item) ? "Not enough stars" : undefined);

export const cardsOf = (treasure: Treasure, players: readonly CursorPartyPlayer[]): Card[] => {
    const go = treasure.turn?.go;
    if (!go) return [];
    const row = ([width, height]: readonly [number, number], cards: Omit<Card, "x" | "y" | "width" | "height">[]): Card[] =>
        cards.map((card, place) => ({ ...card, x: (boardWidth - cards.length * (width + gap) + gap) / 2 + place * (width + gap), y: cardTop, width, height }));
    const { slot } = go;
    const bag = treasure.bags[slot] ?? [];
    if (go.stage === "roll" && !go.item) {
        return row(cardSizes.item, bag.map((item) => ({ item, idle: idleOf(treasure, players, slot, item) })));
    }
    if (go.stage === "shop") return row(cardSizes.item, treasure.shop.map((item) => ({ item, price: priceOf(treasure, item), idle: unsoldOf(treasure, players, slot, item) })));
    if (go.stage === "gift") return row(cardSizes.item, go.gifts.map((item) => ({ item })));
    if (go.stage !== "choose") return [];
    if (go.item === "number") return row(cardSizes.number, [1, 2, 3, 4, 5, 6].map((number) => ({ number })));
    const rivals = rivalsFor(treasure, players, slot, go.item!);
    return row([rivalWidth(rivals.length), 132], rivals.map((rival) => ({ slot: rival.slot })));
};

export const cardAt = (cards: readonly Card[], spot: Point): Card | undefined => cards.find((card) => isIn(card, spot));

const byCards = (cards: readonly Card[], { x, y }: Point) => cards.length > 0 && x >= cards[0].x - edge && x <= cards.at(-1)!.x + cards.at(-1)!.width + edge && y <= cards[0].y + cards[0].height + edge;

const rollStage = (treasure: Treasure, players: readonly CursorPartyPlayer[], go: Go, now: number) => {
    Object.assign(go, { stage: "roll", since: now } satisfies Partial<Go>);
    go.until = now + (cardsOf(treasure, players).some((card) => !card.idle) ? itemRollFor : rollFor);
};

const roll = (treasure: Treasure, go: Go, random: Random, now: number, effects: Effect[], chosen: number | null = null) => {
    const rolledAt = Math.round(now);
    const dice = chosen !== null ? [chosen] : Array.from({ length: go.item === "twice" ? 2 : go.item === "triple" ? 3 : 1 }, () => whole(random, 1, 6));
    const sum = dice.reduce((total, die) => total + die, go.item === "boots" ? bootSteps : 0);
    const steps = treasure.slowed.includes(go.slot) ? Math.ceil(sum / 2) : sum;
    treasure.slowed = treasure.slowed.filter((slot) => slot !== go.slot);
    Object.assign(go, { stage: "pick", since: rolledAt, dice, rolled: lit(treasure) ? steps * 2 : steps, rolledAt, before: null, until: rolledAt + tumbleFor + planFor } satisfies Partial<Go>);
    go.left = go.rolled!;
    effects.push({ kind: "sound", name: "roll" }, { kind: "sound", name: "land", at: rolledAt + tumbleFor * 0.85 });
};

export const dropKey = (treasure: Treasure, slot: number, from: number, at: number): void => {
    if (treasure.chest?.holder === slot) Object.assign(treasure.chest, { holder: null, key: nearestSpot(treasure, from) ?? from, since: Math.round(at) } satisfies Partial<Chest>);
};

const fly = (treasure: Treasure, by: Item | null, slot: number, to: number, at: number) => {
    const [after, takes] = (by && flights[by]) ?? [struckFor, jumpFor];
    treasure.turn!.jumps.push({ slot, from: treasure.pawns[slot]!, to, at: at + after, takes, by });
    treasure.pawns[slot] = to;
};

const mend = (treasure: Treasure, slot: number, hearts: number): Hurt => {
    const before = heartsOf(treasure, slot);
    treasure.hearts[slot] = Math.min(heartsMost, hearts);
    return { hearts: before - treasure.hearts[slot]!, before, out: false, drop: null };
};

const harm = (treasure: Treasure, slot: number, hearts: number, at: number): Hurt => {
    const before = heartsOf(treasure, slot);
    const out = before <= hearts;
    treasure.hearts[slot] = out ? heartsMost : before - hearts;
    const hurt: Hurt = { hearts, before, out, drop: null };
    if (!out) return hurt;
    const from = treasure.pawns[slot]!;
    fly(treasure, null, slot, boardOf(treasure.board).start, at);
    dropKey(treasure, slot, from, at + struckFor);
    if (!treasure.held[slot]) return hurt;
    hurt.drop = nearestSpot(treasure, from);
    if (hurt.drop === null) return hurt;
    treasure.held[slot]! -= 1;
    treasure.gems.push(hurt.drop);
    return hurt;
};

const hit = (treasure: Treasure, use: Use, slot: number, at: number): Struck => {
    const struck: Struck = { slot, space: treasure.pawns[slot]!, at, guard: null, hurt: null, loot: null };
    use.struck.push(struck);
    return struck;
};

const suffer = (treasure: Treasure, random: Random, { item }: Use, struck: Struck) => {
    const { slot, space, at } = struck;
    if (harms[item]) struck.hurt = harm(treasure, slot, harms[item], at);
    else if (item === "slow") treasure.slowed = [...new Set([...treasure.slowed, slot])];
    else if (item === "whistle") treasure.whistled = slot;
    else if (item === "ufo") fly(treasure, item, slot, quietSpot(treasure, random, [space], farSteps) ?? space, at);
};

const grabs: readonly Item[] = ["pocket", "purse", "thief", "trade"];

const strikeAt = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], use: Use, slot: number, at: number): void => {
    const { item } = use;
    const struck = hit(treasure, use, slot, at);
    if (treasure.mirrors.includes(slot)) {
        struck.guard = "mirror";
        treasure.mirrors = treasure.mirrors.filter((other) => other !== slot);
        if (!grabs.includes(item) && !isSafe(treasure, use.slot)) suffer(treasure, random, use, hit(treasure, use, use.slot, at + backFor));
        return;
    }
    if (guarded(treasure, slot)) {
        struck.guard = "shield";
        return;
    }
    suffer(treasure, random, use, struck);
    const [mine, theirs] = [use.slot, slot].map((each) => players.find((player) => player.slot === each)!);
    if (item === "purse") {
        const stars = Math.min(purseStars, theirs.score);
        theirs.score -= stars;
        mine.score += stars;
        struck.loot = countText(stars, "Star");
    } else if (item === "thief") {
        treasure.held[slot] = treasure.held[slot]! - 1;
        treasure.held[use.slot] = (treasure.held[use.slot] ?? 0) + 1;
        struck.loot = "1 Treasure";
    } else if (item === "pocket") {
        const taken = pick(random, lootOf(treasure, use.slot, slot));
        spend(treasure, slot, taken);
        treasure.bags[use.slot] = [...(treasure.bags[use.slot] ?? []), taken];
        struck.loot = taken;
    } else if (item === "trade") {
        const [few, many] = [use.slot, slot].map((each) => heartsOf(treasure, each));
        struck.hurt = mend(treasure, slot, few);
        hit(treasure, use, use.slot, at).hurt = mend(treasure, use.slot, many);
    }
};

const useOf = (treasure: Treasure, go: Go, now: number, after: number): Use => {
    const at = Math.round(now);
    const use: Use = { item: go.item!, slot: go.slot, from: treasure.pawns[go.slot]!, at, lands: at + after, struck: [] };
    treasure.turn!.uses.push(use);
    return use;
};

const strikeAll = (treasure: Treasure, go: Go, targets: readonly number[], random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const item = go.item!;
    const use = useOf(treasure, go, now, item === "bowl" ? soonFor : flightFor);
    const { far } = boardOf(treasure.board);
    const strikeAfter = (slot: number, after: number) => strikeAt(treasure, random, players, use, slot, use.lands + after);
    if (item === "bowl") {
        use.way = [];
        for (const space of ballWay(treasure, players, use.from)) {
            use.way.push(space);
            for (const slot of targets) if (treasure.pawns[slot] === space) strikeAfter(slot, use.way.length * ballEvery);
            if (use.struck.some((each) => each.guard)) break;
        }
    } else if (item === "fireworks") {
        for (let rocket = 0; rocket < rockets; rocket++) {
            const loose = targets.filter((slot) => !isSafe(treasure, slot));
            if (loose.length) strikeAfter(pick(random, loose), rocket * burstEvery);
        }
    } else targets.forEach((slot, index) => strikeAfter(slot, item === "storm" ? index * boltEvery : item === "bomb" ? far[use.from][treasure.pawns[slot]!] * waveEvery : 0));
    const out = use.struck.filter((each) => each.hurt?.out);
    const [thrown, landed] = strikes[item]!;
    const times = [...new Set(use.struck.map((each) => each.at))];
    effects.push({ kind: "sound", name: thrown, at: use.at });
    if (item === "bomb") effects.push({ kind: "sound", name: "boom", at: use.lands });
    for (const at of times) effects.push({ kind: "sound", name: use.struck.every((each) => each.at !== at || each.guard) ? "shield" : landed, at });
    for (const each of out) effects.push({ kind: "sound", name: "out", at: each.at + struckFor });
    const namesOf = (slots: readonly number[]) => slots.map((slot) => players.find((player) => player.slot === slot)?.name).join(", ");
    effects.push({ kind: "note", text: `${namesOf([go.slot])} Used ${item} On ${namesOf([...new Set(use.struck.map((each) => each.slot))])}${out.length ? ` And Knocked Out ${namesOf(out.map((each) => each.slot))}` : ""}` });
    rollStage(treasure, players, go, Math.max(...times) + struckFor + (out.length ? jumpFor : 0));
};

const slowly: readonly Item[] = ["slots", "box", "map", "quake"];

const play = (treasure: Treasure, go: Go, item: Item, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]): void => {
    const at = Math.round(now);
    const { slot } = go;
    go.item = item;
    if (item === "number" || reaches[item]) {
        effects.push({ kind: "sound", name: "ready", at });
        Object.assign(go, { stage: "choose", since: at, until: at + chooseFor } satisfies Partial<Go>);
        return;
    }
    const targets = strikes[item] ? rivalsFor(treasure, players, slot, item).map((player) => player.slot) : [];
    spend(treasure, slot, item);
    if (targets.length) return strikeAll(treasure, go, targets, random, players, now, effects);
    effects.push({ kind: "sound", name: item, at });
    const use = useOf(treasure, go, now, slowly.includes(item) ? showFor : soonFor);
    const { from, lands } = use;
    if (item === "shield") treasure.shields = [...treasure.shields, slot];
    if (item === "mirror") treasure.mirrors = [...treasure.mirrors, slot];
    if (item === "heal") hit(treasure, use, slot, lands).hurt = mend(treasure, slot, heartsOf(treasure, slot) + healItem);
    if (item === "trap") treasure.traps[from] = slot;
    if (item === "mine") treasure.mines[from] = slot;
    if (item === "banana") treasure.bananas[from] = slot;
    if (item === "again") go.again += 1;
    if (item === "map") {
        use.gems = [{ from: null, to: gemSpot(treasure, random, players, from) }];
        treasure.gems.push(use.gems[0].to);
    }
    if (item === "quake") use.gems = shakeGems(treasure, random, players, from);
    if (use.gems) effects.push({ kind: "sound", name: "spawn", at: lands });
    if (item === "slots") {
        use.prize = spin(treasure, random, players.find((player) => player.slot === slot)!, use);
        effects.push({ kind: "sound", name: "lucky", at: lands });
    }
    if (item === "balloon") {
        const { far } = boardOf(treasure.board);
        const farthest = treasure.gems.reduce((best, gem) => (far[from][gem] > far[from][best] ? gem : best));
        fly(treasure, item, slot, spotNear(treasure, random, firmSpots(treasure), farthest, balloonReach)!, at);
    }
    if (item === "cannon") fly(treasure, item, slot, quietSpot(treasure, random, [from], farSteps)!, at);
    if (item === "twister") whirl(treasure, random, players, at);
    if (item === "box") {
        use.became = pick(random, chances.filter((each) => each !== item && !treasure.bags[slot]!.includes(each) && !idleOf(treasure, players, slot, each)));
        treasure.bags[slot]!.push(use.became);
        effects.push({ kind: "sound", name: "gift", at: lands });
        return play(treasure, go, use.became, random, players, lands, effects);
    }
    rollStage(treasure, players, go, at + soonFor);
};

const gemSpot = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], from: number): number => spotNear(treasure, random, openSpots(treasure), from, mapReach) ?? dropGem(boardOf(treasure.board), random, takenOf(treasure), pawnsOf(treasure, players), treasure.gems, null);

const shakeGems = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], from: number): NonNullable<Use["gems"]> => {
    const old = treasure.gems;
    treasure.gems = [old[0]];
    treasure.gems = [gemSpot(treasure, random, players, from)];
    while (treasure.gems.length < old.length) treasure.gems.push(dropGem(boardOf(treasure.board), random, [...takenOf(treasure), old[treasure.gems.length]], pawnsOf(treasure, players), treasure.gems, null));
    return old.map((gem, index) => ({ from: gem, to: treasure.gems[index] }));
};

const spin = (treasure: Treasure, random: Random, player: CursorPartyPlayer, use: Use): string => {
    const luck = whole(random, 1, 100);
    const { slot } = player;
    if (luck <= 10) {
        treasure.held[slot] = (treasure.held[slot] ?? 0) + 1;
        return "1 Treasure";
    }
    if (luck <= 20 && heartsOf(treasure, slot) < heartsMost) {
        hit(treasure, use, slot, use.lands).hurt = mend(treasure, slot, heartsMost);
        return countText(heartsMost, "Heart");
    }
    if (luck > 20 && luck <= 45) return give(treasure, random, player) ?? countText(luckyStars, "Star");
    const stars = luck > 80 ? luckyStars * 2 : luckyStars;
    player.score += stars;
    return countText(stars, "Star");
};

const whirl = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], at: number) => {
    const ring = shuffle(random, playing(treasure, players).map((player) => player.slot).filter((slot) => !isSafe(treasure, slot)));
    const stood = ring.map((slot) => treasure.pawns[slot]!);
    ring.forEach((slot, place) => fly(treasure, "twister", slot, [...stood.slice(place + 1), ...stood].find((space) => space !== stood[place])!, at));
};

const opensFor = (treasure: Treasure, players: readonly CursorPartyPlayer[], go: Go, space: number): boolean =>
    treasure.kinds[space] === "shop" && !go.shopped && (treasure.bags[go.slot] ?? []).length < bagMost && treasure.shop.some((item) => !unsoldOf(treasure, players, go.slot, item));

const leaveShop = (go: Go, now: number) => Object.assign(go, (go.left && go.rival === null ? { stage: "pick", since: now, until: now + planFor } : { stage: "walk", until: now }) satisfies Partial<Go>);

const buy = (treasure: Treasure, go: Go, item: Item, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const player = players.find(({ slot }) => slot === go.slot)!;
    player.score -= priceOf(treasure, item);
    treasure.bags[go.slot] = [...(treasure.bags[go.slot] ?? []), item];
    effects.push({ kind: "sound", name: "buy" }, { kind: "note", text: `${player.name} Bought ${item} For ${countText(priceOf(treasure, item), "Star")}` });
    leaveShop(go, Math.round(now));
};

const choose = (treasure: Treasure, go: Go, card: Card, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    spend(treasure, go.slot, go.item!);
    if (go.item !== "swap" && card.number === undefined) return strikeAll(treasure, go, [card.slot!], random, players, now, effects);
    const { at, from } = useOf(treasure, go, now, soonFor);
    if (card.number !== undefined) return roll(treasure, go, random, now, effects, card.number);
    fly(treasure, "swap", go.slot, treasure.pawns[card.slot!]!, at);
    fly(treasure, "swap", card.slot!, from, at);
    effects.push({ kind: "sound", name: "portal", at });
    rollStage(treasure, players, go, at + soonFor);
};

const takeGem = (treasure: Treasure, move: Move, gem: number, at: number, random: Random, players: readonly CursorPartyPlayer[]) => {
    const take: Take = { gem, at, drop: null };
    move.took.push(take);
    treasure.held[move.slot] = (treasure.held[move.slot] ?? 0) + move.worth;
    treasure.gems = treasure.gems.filter((other) => other !== gem);
    if (treasure.gems.length >= gemsFor(playing(treasure, players).length, boardOf(treasure.board))) return;
    const leader = leaderOf(treasure, players);
    take.drop = dropGem(boardOf(treasure.board), random, [...takenOf(treasure), ...move.path], pawnsOf(treasure, players), treasure.gems, leader && treasure.pawns[leader.slot]!);
    treasure.gems.push(take.drop);
};

const land = (treasure: Treasure, go: Go, move: Move, end: number, random: Random, players: readonly CursorPartyPlayer[]) => {
    const board = boardOf(treasure.board);
    const player = players.find((each) => each.slot === move.slot)!;
    const kind = treasure.kinds[end];
    const owner = treasure.traps[end];
    const layer = treasure.mines[end];
    if (kind === "lucky") {
        move.found = "lucky";
        player.score += luckyStars;
    } else if (kind === "gift") {
        const bag = treasure.bags[move.slot] ?? [];
        move.found = bag.length < bagMost ? "gift" : "spare";
        if (move.found === "spare") player.score += luckyStars;
        else {
            const first = freshItem(random, bag);
            go.gifts = [first, freshItem(random, [...bag, first])];
        }
    } else if (kind === "again") {
        move.found = "again";
        go.again += 1;
    } else if (kind === "heal") {
        move.found = "heal";
        move.hurt = mend(treasure, move.slot, heartsOf(treasure, move.slot) + healSpace);
    } else if (layer !== undefined && layer !== move.slot) {
        move.found = "mine";
        move.owner = layer;
        delete treasure.mines[end];
        move.blocked = guarded(treasure, move.slot);
        if (!move.blocked) move.hurt = harm(treasure, move.slot, harms.mine!, landingOf(move));
    } else if (owner !== undefined && owner !== move.slot) {
        move.found = "trap";
        move.owner = owner;
        delete treasure.traps[end];
        move.blocked = guarded(treasure, move.slot);
        if (move.blocked) return;
        move.paid = Math.min(luckyStars, player.score);
        player.score -= move.paid;
        const rival = players.find((each) => each.slot === owner && !each.gone);
        if (rival) rival.score += move.paid;
    } else if (twinOf(board, end) !== null) {
        move.warp = twinOf(board, end);
        treasure.pawns[move.slot] = move.warp!;
    }
};

const foundSounds: { [found in NonNullable<Move["found"]>]: string } = { lucky: "lucky", gift: "gift", spare: "lucky", again: "again", heal: "heal", trap: "snap", mine: "boom", banana: "slip" };
const soundOf = (move: Move) => (move.found === null ? (move.warp !== null ? "portal" : null) : move.blocked ? "shield" : foundSounds[move.found]);

const noteOf = (moves: readonly Move[], go: Go, name: string): string => {
    const gems = moves.reduce((total, move) => total + move.took.length, 0);
    const { found, warp } = moves.at(-1)!;
    const what = [gems ? `Took ${gems} Gem${gems > 1 ? "s" : ""}` : null, found && `Found A ${found[0].toUpperCase()}${found.slice(1)}`, warp !== null ? "Took A Portal" : null].filter(Boolean);
    return [`${name} Rolled ${go.rolled}${go.item ? ` With ${go.item}` : ""}`, ...what].join(" And ");
};

const meetFinds = (treasure: Treasure, move: Move, player: CursorPartyPlayer, effects: Effect[]) => {
    for (const space of move.path) {
        const { chest, merchant } = treasure;
        const at = passedAt(move, space);
        if (space === merchant && player.score >= merchantStars) {
            move.bought = space;
            player.score -= merchantStars;
            treasure.held[move.slot] = (treasure.held[move.slot] ?? 0) + 1;
            effects.push({ kind: "sound", name: "buy", at }, { kind: "note", text: `${player.name} Bought A Treasure` });
        }
        if (chest?.key === space && at >= chest.since) {
            move.key = space;
            Object.assign(chest, { key: null, holder: move.slot, since: at } satisfies Partial<Chest>);
            effects.push({ kind: "sound", name: "ding", at });
        }
        if (chest?.at === space && chest.holder === move.slot) {
            move.chest = space;
            treasure.chest = null;
            treasure.held[move.slot] = (treasure.held[move.slot] ?? 0) + chestHolds;
            effects.push({ kind: "sound", name: "win", at }, { kind: "note", text: `${player.name} Opened The Chest` });
        }
    }
};

const wearTrick = (treasure: Treasure, move: Move) => {
    const { tricky, spec } = boardOf(treasure.board);
    const { wears, shut } = spec.trick;
    const { round, wear } = treasure;
    if (!wears) return;
    const route = [move.from, ...move.path];
    const left = route.findIndex((space, step) => step > 0 && tricky.some((spaces, trail) => !shut?.({ round, wear }, trail) && [spaces[0], spaces.at(-1)].includes(space) && spaces.slice(1, -1).includes(route[step - 1])));
    if (left < 0) return;
    treasure.trick = { at: passedAt(move, route[left]), before: { round, wear } };
    treasure.wear += 1;
};

const walk = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], step: Step, now: number, effects: Effect[]) => {
    const turn = treasure.turn!;
    const go = turn.go!;
    const path = step.path.slice(0, step.path.findIndex((space) => opensFor(treasure, players, go, space) || rivalOn(treasure, players, go.slot, space)) + 1 || undefined);
    const end = path.at(-1)!;
    const board = boardOf(treasure.board);
    const from = treasure.pawns[go.slot]!;
    const player = players.find((each) => each.slot === go.slot)!;
    const move: Move = { slot: go.slot, from, path, at: Math.round(now) + firstMove, took: [], worth: worthOf(treasure) * (go.item === "gold" ? 2 : 1), coins: [], stars: go.item === "stars" ? Math.floor((go.rolled! - go.left + path.length) / trailSteps) - Math.floor((go.rolled! - go.left) / trailSteps) : 0, found: null, gift: null, owner: null, paid: 0, hurt: null, blocked: false, warp: null, ride: 0, key: null, chest: null, bought: null };
    if (!board.ways[from].includes(path[0])) {
        move.ride = rideFor;
        player.score -= board.spec.trick.ride!.stars;
        effects.push({ kind: "sound", name: "splash", at: move.at });
    }
    treasure.pawns[go.slot] = end;
    for (const space of path) effects.push({ kind: "sound", name: "step", at: passedAt(move, space) });
    const met = treasure.gems;
    for (const space of path) if (met.includes(space) && treasure.gems.includes(space)) takeGem(treasure, move, space, passedAt(move, space), random, players);
    move.coins = treasure.coins.filter((space) => space === from || path.includes(space));
    treasure.coins = treasure.coins.filter((space) => !move.coins.includes(space));
    for (const space of move.coins) effects.push({ kind: "sound", name: "coin", at: passedAt(move, space) });
    player.score += move.stars + move.coins.length * coinStars;
    meetFinds(treasure, move, player, effects);
    wearTrick(treasure, move);
    turn.moves.push(move);
    const peel = treasure.bananas[end];
    if (peel !== undefined && peel !== go.slot) {
        delete treasure.bananas[end];
        Object.assign(move, { found: "banana", owner: peel, blocked: guarded(treasure, go.slot) } satisfies Partial<Move>);
    }
    Object.assign(go, { stage: "walk", since: Math.round(now), left: move.found && !move.blocked ? 0 : go.left - path.length, before: path.at(-2) ?? from, until: landingOf(move) } satisfies Partial<Go>);
    if (go.left === 0) {
        land(treasure, go, move, end, random, players);
        const at = treasure.pawns[go.slot]!;
        const near = go.item === "magnet" ? treasure.gems.filter((gem) => board.far[at][gem] <= magnetReach).sort((one, other) => board.far[at][one] - board.far[at][other]) : [];
        if (near.length) takeGem(treasure, move, near[0], landingOf(move), random, players);
        effects.push({ kind: "note", text: noteOf(
            walksOf(turn, go),
            go,
            player.name,
        ) });
        if (move.hurt?.out) effects.push({ kind: "sound", name: "out", at: landingOf(move) + struckFor });
        go.until = settledOf(move) + (go.gifts.length || opensFor(treasure, players, go, at) ? briefly : betweenMoves) + (move.hurt?.out ? struckFor : 0);
    }
    go.rival = move.hurt?.out ? null : (rivalOn(treasure, players, go.slot, treasure.pawns[go.slot]!)?.slot ?? null);
    if (go.rival !== null) {
        go.until = settledOf(move);
        effects.push({ kind: "sound", name: "signal", at: go.until - stepFor });
    }
    const sound = soundOf(move);
    if (sound) effects.push({ kind: "sound", name: sound, at: landingOf(move) });
    for (const { at, drop } of move.took) {
        effects.push({ kind: "sound", name: "gem", at });
        if (drop !== null) effects.push({ kind: "sound", name: "spawn", at: at + gemFallFor * 0.6 });
    }
};

const briefly = 250;

const rivalOn = (treasure: Treasure, players: readonly CursorPartyPlayer[], slot: number, space: number): CursorPartyPlayer | undefined =>
    treasure.turn!.duel || boardOf(treasure.board).lane.includes(space) || players.some((player) => player.slot === slot && player.away)
        ? undefined
        : playing(treasure, players)
              .filter((player) => player.slot !== slot && !player.away && treasure.pawns[player.slot] === space)
              .sort((one, other) => standingOf(treasure, other) - standingOf(treasure, one))[0];

const settleDuel = (treasure: Treasure, duel: Duel, players: readonly CursorPartyPlayer[], effects: Effect[]) => {
    const [winner, loser] = [duel.winner, duel.slots.find((slot) => slot !== duel.winner)].map((slot) => players.find((player) => player.slot === slot));
    if (!winner || !loser) return;
    duel.stars = Math.min(duelStars, loser.score);
    loser.score -= duel.stars;
    winner.score += duel.stars;
    if (treasure.chest?.holder === loser.slot) treasure.chest.holder = winner.slot;
    effects.push({ kind: "note", text: `${winner.name} Won The Duel With ${loser.name}` });
};

const takeGift = (treasure: Treasure, go: Go, item: Item, now: number, effects: Effect[]) => {
    treasure.bags[go.slot] = [...(treasure.bags[go.slot] ?? []), item];
    treasure.turn!.moves.findLast((move) => move.slot === go.slot)!.gift = item;
    effects.push({ kind: "sound", name: "bank" });
    Object.assign(go, { stage: "walk", gifts: [], since: Math.round(now), until: Math.round(now) + betweenMoves } satisfies Partial<Go>);
};

const movesShownFor = 12000;
export const shownOf = (treasure: Treasure, now: number): Treasure => {
    const { turn } = treasure;
    if (!turn) return treasure;
    const recent = <Act extends { at: number }>(acts: readonly Act[]) => acts.filter((act) => act.at > now - movesShownFor || (turn.go && act.at >= turn.go.startedAt));
    return { ...treasure, turn: { ...turn, duel: turn.duel && { ...turn.duel, hidden: [] }, moves: recent(turn.moves), jumps: recent(turn.jumps), uses: recent(turn.uses) } };
};

export const walksOf = (turn: Turn, go: Go): Move[] => turn.moves.filter((move) => move.slot === go.slot && move.at >= go.startedAt);

export const ghostFade = 480;

export const gemFallFor = 900;

const haunting = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const turn = treasure.turn!;
    const board = boardOf(treasure.board);
    const ghost = treasure.ghost;
    const at = Math.round(now);
    turn.go = null;
    turn.endsAt = at + boardRest;
    const prey = preyOf(treasure, players);
    const called = prey !== null && prey.slot === treasure.whistled;
    treasure.whistled = null;
    if ((treasure.round <= ghost.restsUntil && !called) || !turn.moves.length) return;
    const target = prey ? treasure.pawns[prey.slot]! : board.lair;
    const haunt: Haunt = { at, from: ghost.at, path: toward(board, ghost.at, target, called || rushing(treasure) ? rushSteps : ghostSteps), caught: null, blocked: false, drop: null };
    if (!prey && !haunt.path.length) return;
    ghost.at = haunt.path.at(-1) ?? ghost.at;
    if (prey && ghost.at === target) {
        haunt.caught = prey.slot;
        haunt.blocked = guarded(treasure, prey.slot);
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
    if (haunt.path.length) effects.push({ kind: "sound", name: "ghost" });
    turn.endsAt = caughtAt(haunt) + (haunt.caught === null ? 0 : ghostFade) + boardRest;
};

export const roadsFor = (treasure: Pick<Treasure, "board" | "pawns" | "bananas" | "round" | "wear">, players: readonly CursorPartyPlayer[], slot: number): Board => {
    const roads = roadsOf(boardOf(treasure.board), treasure, starsOf(players, slot));
    for (const [space, owner] of Object.entries(treasure.bananas)) if (owner !== slot && Number(space) !== treasure.pawns[slot]) roads.ways[Number(space)] = [];
    return roads;
};

export const optionsOf = (treasure: Pick<Treasure, "board" | "pawns" | "bananas" | "round" | "wear">, players: readonly CursorPartyPlayer[], go: Pick<Go, "slot" | "left" | "before">): Step[] => waysFrom(roadsFor(treasure, players, go.slot), treasure.pawns[go.slot]!, go.before, go.left);

const goalsOf = ({ gems, merchant, chest }: Treasure, players: readonly CursorPartyPlayer[], slot: number): number[] => [...gems, ...(merchant !== null && starsOf(players, slot) >= merchantStars ? [merchant] : []), ...(chest && chest.key !== null ? [chest.key] : chest?.holder === slot ? [chest.at] : [])];

const bestOf = (treasure: Treasure, players: readonly CursorPartyPlayer[], slot: number, left: number, before: number | null) => bestWay(roadsFor(treasure, players, slot), treasure.pawns[slot]!, before, left, goalsOf(treasure, players, slot), (space) => (treasure.traps[space] ?? treasure.mines[space] ?? slot) !== slot);

const autoStep = (treasure: Treasure, players: readonly CursorPartyPlayer[], go: Go): Step => {
    const { first } = bestOf(treasure, players, go.slot, go.left, go.before);
    return optionsOf(treasure, players, go).find((option) => option.path[0] === first)!;
};

export const clickBoard = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], slot: number, click: Point & { lag: number }, now: number, effects: Effect[]): void => {
    const { go, duel } = treasure.turn ?? {};
    if (go?.stage === "duel" && duel?.slots.includes(slot)) return clickDuel(duel, slot, now - click.lag);
    if (!go || go.slot !== slot || treasure.pawns[slot] === undefined || now - click.lag >= go.until) return;
    const cards = cardsOf(treasure, players);
    const card = cardAt(cards, click);
    if (go.stage === "roll") {
        if (now - click.lag < go.since) return;
        if (card?.item && !card.idle) play(treasure, go, card.item, random, players, now, effects);
        else if (!byCards(cards, click)) roll(treasure, go, random, now, effects);
        return;
    }
    if (cards.length && now - click.lag < go.since + paces.deal) return;
    if (go.stage === "shop") {
        if (card && !card.idle) buy(treasure, go, card.item!, players, now, effects);
        else if (!byCards(cards, click)) leaveShop(go, Math.round(now));
        return;
    }
    if (go.stage === "choose") {
        if (card) choose(treasure, go, card, random, players, now, effects);
        return;
    }
    if (go.stage === "gift" && card) return takeGift(treasure, go, card.item!, now, effects);
    if (go.stage !== "pick" || now < go.rolledAt! + tumbleFor) return;
    const picked = wayAt(boardOf(treasure.board), treasure.pawns[slot]!, optionsOf(treasure, players, go), click);
    if (!picked) return;
    effects.push({ kind: "sound", name: "tick", slot });
    walk(treasure, random, players, picked, now, effects);
};

export const turnTick = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]): boolean => {
    const turn = treasure.turn!;
    if (turn.endsAt !== null) return now >= turn.endsAt;
    if (now < turn.opensAt) return false;
    const here = (slot: number) => players.some((player) => player.slot === slot && !player.gone) && treasure.pawns[slot] !== undefined;
    const go = turn.go;
    if (go?.stage === "duel") {
        if (turn.duel && tickDuel(turn.duel, players, now, effects)) settleDuel(treasure, turn.duel, players, effects);
        go.until = turn.duel ? duelUntil(turn.duel) : now;
        if (now < go.until) return false;
        Object.assign(go, { stage: "walk", until: Math.round(now) } satisfies Partial<Go>);
    }
    if (go?.stage === "walk" && now >= go.until && here(go.slot) && opensFor(treasure, players, go, treasure.pawns[go.slot]!)) {
        Object.assign(go, { stage: "shop", shopped: true, since: Math.round(now), until: Math.round(now) + chooseFor } satisfies Partial<Go>);
        effects.push({ kind: "sound", name: "shop" });
        return false;
    }
    if (go?.stage === "walk" && now >= go.until && here(go.slot)) {
        if (go.gifts.length) {
            Object.assign(go, { stage: "gift", since: Math.round(now), until: Math.round(now) + giftFor } satisfies Partial<Go>);
            return false;
        }
        if (go.rival !== null && here(go.rival)) {
            const [kind, ...others] = treasure.duels;
            treasure.duels = others.length ? others : shuffle(random, duelKinds.filter((each) => each !== kind));
            turn.duel = newDuel(kind, [go.slot, go.rival], random, now, effects);
            Object.assign(go, { stage: "duel", rival: null, until: duelUntil(turn.duel) } satisfies Partial<Go>);
            return false;
        }
        if (go.left > 0) {
            Object.assign(go, { stage: "pick", since: go.until, until: go.until + planFor } satisfies Partial<Go>);
            effects.push({ kind: "sound", name: "ready", slot: go.slot });
        }
    }
    if (!go || (go.stage === "walk" ? now >= go.until : !here(go.slot))) {
        const slot = go?.again && here(go.slot) ? go.slot : turn.next.find(here);
        if (slot === undefined) haunting(treasure, random, players, now, effects);
        else {
            const again = slot === go?.slot;
            if (!again) turn.next = turn.next.slice(turn.next.indexOf(slot) + 1);
            turn.go = { slot, startedAt: Math.round(now), stage: "roll", since: 0, until: 0, item: null, dice: [], rolled: null, rolledAt: null, left: 0, before: null, auto: false, again: again ? go.again - 1 : 0, shopped: false, gifts: [], rival: null };
            rollStage(treasure, players, turn.go, Math.round(now));
            effects.push({ kind: "sound", name: "turn", slot });
        }
        return false;
    }
    if (go.stage === "walk" || go.stage === "duel") return false;
    const idle = players.some((player) => player.slot === go.slot && (player.away || player.watching));
    const late = now >= go.until + pickGrace;
    if (go.stage === "gift") {
        if (idle || late) takeGift(treasure, go, go.gifts[0], now, effects);
        return false;
    }
    if (go.stage === "shop") {
        if (idle || late) leaveShop(go, Math.round(now));
        return false;
    }
    if (go.stage === "roll" || go.stage === "choose") {
        if (now < go.since) return false;
        const alone = go.stage === "choose" && !cardsOf(treasure, players).length;
        if (go.stage === "choose" && (idle || late || alone)) go.item = null;
        if (idle || late) roll(treasure, go, random, now, effects);
        else if (alone) rollStage(treasure, players, go, Math.round(now));
        return false;
    }
    go.auto ||= late;
    if (late || ((idle || go.auto || optionsOf(treasure, players, go).length === 1) && now >= go.rolledAt! + tumbleFor + readFor)) walk(treasure, random, players, autoStep(treasure, players, go), now, effects);
    return false;
};

export const waitsUntil = (treasure: Treasure, now: number): number => treasure.turn?.endsAt ?? treasure.turn?.go?.until ?? Math.max(now, treasure.turn?.opensAt ?? now);

export const botGo = (treasure: Treasure, players: readonly CursorPartyPlayer[], { slot, now, luck }: BotPage): BotMove | null => {
    const { go, duel } = treasure.turn ?? {};
    if (go?.stage === "duel" && duel?.slots.includes(slot)) return botDuel(duel, slot, now);
    if (!go || go.slot !== slot || go.stage === "walk" || go.stage === "duel") return null;
    const board = boardOf(treasure.board);
    const draw = (key: string) => luck(`${treasure.round} ${key}`);
    const cards = cardsOf(treasure, players).filter((card) => !card.idle);
    const onCard = (card: Card | undefined): BotMove | null => (card ? { x: card.x + card.width / 2, y: card.y + card.height / 2, click: true } : null);
    if (now < go.since + 700 + draw(go.stage) * 900) return null;
    if (go.stage === "roll") return (draw("use") < 0.7 ? onCard(pick(() => draw("item"), cards)) : null) ?? { ...board.die, click: true };
    if (go.stage === "gift") return onCard(pick(() => draw("gift"), cards));
    if (go.stage === "shop") return onCard(cards[0]) ?? { ...board.die, click: true };
    if (go.stage === "choose" && go.item !== "number") {
        const wealth = ({ slot: rival }: Card) => (go.item === "trade" ? heartsOf(treasure, rival!) : (treasure.held[rival!] ?? 0));
        return onCard([...cards].sort((one, other) => wealth(other) - wealth(one))[0]);
    }
    if (go.stage === "choose") {
        const worth = (card: Card) => bestOf(treasure, players, slot, card.number!, null).score;
        return onCard(cards.reduce((best, card) => (worth(card) > worth(best) ? card : best)));
    }
    if (now < go.rolledAt! + tumbleFor + 600) return null;
    const options = optionsOf(treasure, players, go);
    const step = draw(`stray ${go.left}`) < 0.15 ? pick(() => draw(`way ${go.left}`), options) : autoStep(treasure, players, go);
    return { ...board.spaces[step.path[0]], click: true };
};

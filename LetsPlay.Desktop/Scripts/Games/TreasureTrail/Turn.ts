import type { BotMove, BotPage, Effect, Point, Random } from "../Contract.ts";
import { apart } from "../Geometry.ts";
import { newSeed, pick, shuffle, whole } from "../Random.ts";
import { boardWidth, countText, edge, gap, hudHeight } from "../Theme.ts";
import type { CursorPartyPlayer } from "../CursorParty/CursorParty.ts";
import type { BoardEvent } from "./Boards/Board.ts";
import type { TrickState } from "./Boards/Tricks.ts";
import { botDuel, clickDuel, duelStars, duelUntil, newDuel, tickDuel } from "./Duel.ts";
import type { Duel } from "./Duel.ts";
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

    stars: null,
    gold: 8,
    magnet: 5,
    map: 8,

    shield: 4,
    mirror: 5,
    heal: 3,

    trap: 3,
    mine: 5,

    sling: 3,
    rocket: 6,
    bomb: 6,
    storm: 8,
    slow: 4,
    pocket: 5,
    purse: null,
    thief: 15,
    whistle: 6,
} as const satisfies { [item: string]: number | null };
export type Item = keyof typeof prices;
export const items = Object.keys(prices) as Item[];

export const reaches: { [item in Item]?: number } = { swap: Infinity, slow: Infinity, whistle: Infinity, rocket: Infinity, sling: 6, pocket: 5, purse: 5, thief: 4 };

export const harms: { [item in Item]?: number } = { sling: 2, storm: 2, rocket: 3, bomb: 3, mine: 3 };

export interface Take {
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
    found: Exclude<SpaceKind, "shop"> | "trap" | "mine" | "spare" | null;
    gift: Item | null;
    owner: number | null;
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
    guard: "shield" | "mirror" | null;
    hurt: Hurt | null;
    loot: string | null;
}

export interface Blow {
    item: Item;
    slot: number;
    from: number;
    at: number;
    lands: number;
    struck: Struck[];
}

interface Jump {
    slot: number;
    from: number;
    to: number;
    at: number;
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
    blows: Blow[];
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
    coins: number[];
    ghost: { at: number; restsUntil: number };
    event: ComingEvent | null;
    merchant: number | null;
    chest: Chest | null;
    whistled: number | null;
    wear: number;
    trick: { at: number; before: TrickState };
    round: number;
    rounds: number;
    turn: Turn | null;
}

export const rollFor = 10000;
export const itemRollFor = 20000;
export const chooseFor = 15000;
export const planFor = 15000;
export const giftFor = 10000;
export const tumbleFor = 1300;
export const readFor = 800;

export const pickGrace = 150;
export const firstMove = 120;
export const stepFor = 320;
export const betweenMoves = 1000;
export const warpFor = 600;
export const rideFor = 900;
export const jumpFor = 700;
export const ghostStepFor = 380;
export const ghostSteps = 3;
const boardRest = 2000;

export const flightFor = 800;
export const struckFor = 900;

export const newsFor = 4000;
export const prizeFor = 2000;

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
    const treasure: Treasure = { board: board.id, kinds: kindsOf(board, random), pawns: Object.fromEntries(slots.map((slot) => [slot, board.start])), gems: [], held: {}, bags: {}, shields: [], mirrors: [], slowed: [], hearts: {}, shop: [], traps: {}, mines: {}, coins: [], ghost: { at: board.lair, restsUntil: 0 }, event: null, merchant: null, chest: null, whistled: null, wear: 0, trick: { at: 0, before: { round: 0, wear: 0 } }, round: 0, rounds, turn: null };
    for (let count = gemsFor(slots.length); count > 0; count--) treasure.gems.push(dropGem(board, random, takenOf(treasure), [board.start], treasure.gems, null));
    return treasure;
};

const finds = ({ merchant, chest }: Pick<Treasure, "merchant" | "chest">) => [merchant, chest?.at, chest?.key].filter((space) => typeof space === "number");

const takenOf = (treasure: Pick<Treasure, "kinds" | "traps" | "mines" | "coins" | "merchant" | "chest">) => [...finds(treasure), ...[treasure.kinds, treasure.traps, treasure.mines].flatMap((each) => Object.keys(each).map(Number)), ...treasure.coins];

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

const spend = (treasure: Treasure, slot: number, item: Item) => (treasure.bags[slot] = (treasure.bags[slot] ?? []).filter((each) => each !== item));

const guarded = (treasure: Treasure, slot: number): boolean => {
    if (!treasure.shields.includes(slot)) return false;
    treasure.shields = treasure.shields.filter((other) => other !== slot);
    return true;
};

const isBare = (treasure: Treasure, space: number) => {
    const board = boardOf(treasure.board);
    return !treasure.kinds[space] && treasure.traps[space] === undefined && treasure.mines[space] === undefined && twinOf(board, space) === null && !board.lane.includes(space) && space !== board.lair && !finds(treasure).includes(space);
};

const openSpots = (treasure: Treasure) => {
    const board = boardOf(treasure.board);
    return board.spaces.map((_, space) => space).filter((space) => board.ways[space].length === 2 && isBare(treasure, space) && !treasure.gems.includes(space));
};

const quietSpot = (treasure: Treasure, random: Random, others: readonly number[], clear: number): number | null => {
    const { far, tricky } = boardOf(treasure.board);
    const open = openSpots(treasure).filter((space) => tricky.every((spaces) => !spaces.includes(space)));
    const quiet = open.filter((space) => others.every((other) => far[other][space] >= clear));
    return open.length ? pick(random, quiet.length ? quiet : open) : null;
};

const nearestSpot = (treasure: Treasure, from: number): number | null => {
    const { far } = boardOf(treasure.board);
    return openSpots(treasure).reduce<number | null>((best, space) => (best === null || far[from][space] < far[from][best] ? space : best), null);
};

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
    if (treasure.chest || round % chestEvery !== chestFirst || round > treasure.rounds - chestLeast) return;
    const at = quietSpot(treasure, random, pawns, quietClear);
    if (at === null) return;
    treasure.chest = { at, key: null, holder: null, since: now };
    treasure.chest.key = quietSpot(treasure, random, [at, ...pawns], Math.max(quietClear, Math.max(...boardOf(treasure.board).far[at]) / 2)) ?? nearestSpot(treasure, at);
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
            turn.shots = event.spaces.filter((space) => !treasure.gems.includes(space) && treasure.traps[space] === undefined && treasure.mines[space] === undefined);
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

export const openTurn = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], order: readonly number[], winners: readonly number[], now: number, effects: Effect[]): void => {
    const openedAt = Math.round(now);
    treasure.round += 1;
    const turn: Turn = { openedAt, opensAt: openedAt, prizes: [], shots: [], go: null, next: [...order], moves: [], jumps: [], blows: [], haunt: null, duel: null, endsAt: null };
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

export const cardHeight = 92;
export const headWidth = 196;
const itemWidth = (boardWidth - edge * 2 - headWidth) / 4 - gap;
const rivalWidth = 160;

const lootOf = (treasure: Treasure, slot: number, rival: number) => (treasure.bags[rival] ?? []).filter((item) => !(treasure.bags[slot] ?? []).includes(item));

const rivalsFor = (treasure: Treasure, players: readonly CursorPartyPlayer[], slot: number, item: Item): CursorPartyPlayer[] => {
    if (isSafe(treasure, slot)) return [];
    const at = treasure.pawns[slot]!;
    const { far } = boardOf(treasure.board);
    const reach = item === "bomb" ? bombReach : (reaches[item] ?? Infinity);
    return playing(treasure, players).filter((player) => {
        if (player.slot === slot || isSafe(treasure, player.slot) || far[at][treasure.pawns[player.slot]!] > reach) return false;
        if (item === "swap") return treasure.pawns[player.slot] !== at;
        if (item === "slow") return !treasure.slowed.includes(player.slot);
        if (item === "thief" || item === "whistle") return (treasure.held[player.slot] ?? 0) > 0;
        if (item === "purse") return player.score > 0;
        return item !== "pocket" || lootOf(treasure, slot, player.slot).length > 0;
    });
};

const idleOf = (treasure: Treasure, players: readonly CursorPartyPlayer[], slot: number, item: Item): string | undefined => {
    if ((item === "trap" || item === "mine") && !isBare(treasure, treasure.pawns[slot]!)) return "Not on this space";
    if (item === "heal" && heartsOf(treasure, slot) >= heartsMost) return "Your hearts are full";
    if ((item === "shield" && treasure.shields.includes(slot)) || (item === "mirror" && treasure.mirrors.includes(slot))) return "One is up already";
    if ((reaches[item] || item === "bomb" || item === "storm") && !rivalsFor(treasure, players, slot, item).length) return isSafe(treasure, slot) ? "Not from the start" : "Nobody in reach";
    return undefined;
};

const starsOf = (players: readonly CursorPartyPlayer[], slot: number) => players.find((player) => player.slot === slot)?.score ?? 0;

const unsoldOf = (treasure: Treasure, players: readonly CursorPartyPlayer[], slot: number, item: Item) => (treasure.bags[slot]?.includes(item) ? "You hold one already" : starsOf(players, slot) < priceOf(treasure, item) ? "Not enough stars" : undefined);

export const cardsOf = (treasure: Treasure, players: readonly CursorPartyPlayer[]): Card[] => {
    const go = treasure.turn?.go;
    if (!go) return [];
    const row = (width: number, cards: Omit<Card, "x" | "y" | "width" | "height">[]): Card[] =>
        cards.map((card, place) => ({ ...card, x: (boardWidth - headWidth - cards.length * (width + gap)) / 2 + headWidth + gap + place * (width + gap), y: hudHeight + gap, width, height: cardHeight }));
    const { slot } = go;
    const bag = treasure.bags[slot] ?? [];
    if (go.stage === "roll" && !go.item) {
        return row(itemWidth, bag.map((item) => ({ item, idle: idleOf(treasure, players, slot, item) })));
    }
    if (go.stage === "shop") return row(itemWidth, treasure.shop.map((item) => ({ item, price: priceOf(treasure, item), idle: unsoldOf(treasure, players, slot, item) })));
    if (go.stage === "gift") return row(itemWidth, go.gifts.map((item) => ({ item })));
    if (go.stage !== "choose") return [];
    if (go.item === "number") return row(cardHeight, [1, 2, 3, 4, 5, 6].map((number) => ({ number })));
    return row(
        rivalWidth,
        rivalsFor(treasure, players, slot, go.item!).map((rival) => ({ slot: rival.slot })),
    );
};

export const cardAt = (cards: readonly Card[], spot: Point): Card | undefined => cards.find((card) => spot.x >= card.x && spot.x <= card.x + card.width && spot.y >= card.y && spot.y <= card.y + card.height);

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

const harm = (treasure: Treasure, slot: number, hearts: number, at: number): Hurt => {
    const before = heartsOf(treasure, slot);
    const out = before <= hearts;
    treasure.hearts[slot] = out ? heartsMost : before - hearts;
    const hurt: Hurt = { hearts, before, out, drop: null };
    if (!out) return hurt;
    const from = treasure.pawns[slot]!;
    const { start } = boardOf(treasure.board);
    treasure.turn!.jumps.push({ slot, from, to: start, at: at + struckFor });
    treasure.pawns[slot] = start;
    dropKey(treasure, slot, from, at + struckFor);
    if (!treasure.held[slot]) return hurt;
    hurt.drop = nearestSpot(treasure, from);
    if (hurt.drop === null) return hurt;
    treasure.held[slot]! -= 1;
    treasure.gems.push(hurt.drop);
    return hurt;
};

const strikeAt = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], blow: Blow, slot: number): void => {
    const { item, lands } = blow;
    const struck: Struck = { slot, space: treasure.pawns[slot]!, guard: null, hurt: null, loot: null };
    blow.struck.push(struck);
    if (treasure.mirrors.includes(slot)) {
        struck.guard = "mirror";
        treasure.mirrors = treasure.mirrors.filter((other) => other !== slot);
        if (harms[item]) blow.struck.push({ slot: blow.slot, space: blow.from, guard: null, hurt: harm(treasure, blow.slot, harms[item], lands), loot: null });
        else if (item === "slow") treasure.slowed = [...new Set([...treasure.slowed, blow.slot])];
        else if (item === "whistle") treasure.whistled = blow.slot;
        return;
    }
    if (guarded(treasure, slot)) {
        struck.guard = "shield";
        return;
    }
    const [mine, theirs] = [blow.slot, slot].map((each) => players.find((player) => player.slot === each)!);
    if (harms[item]) struck.hurt = harm(treasure, slot, harms[item], lands);
    else if (item === "slow") treasure.slowed = [...treasure.slowed, slot];
    else if (item === "whistle") treasure.whistled = slot;
    else if (item === "purse") {
        const stars = Math.min(purseStars, theirs.score);
        theirs.score -= stars;
        mine.score += stars;
        struck.loot = countText(stars, "Star");
    } else if (item === "thief") {
        treasure.held[slot] = treasure.held[slot]! - 1;
        treasure.held[blow.slot] = (treasure.held[blow.slot] ?? 0) + 1;
        struck.loot = "1 Treasure";
    } else if (item === "pocket") {
        const taken = pick(random, lootOf(treasure, blow.slot, slot));
        spend(treasure, slot, taken);
        treasure.bags[blow.slot] = [...(treasure.bags[blow.slot] ?? []), taken];
        struck.loot = taken;
    }
};

const blowSounds: { [item in Item]?: [thrown: string, landed: string] } = { sling: ["sling", "hit"], rocket: ["rocket", "boom"], bomb: ["sling", "boom"], storm: ["signal", "thunder"], slow: ["sling", "slow"], whistle: ["whistle", "ghost"], pocket: ["dash", "steal"], purse: ["dash", "steal"], thief: ["dash", "steal"] };

const strikeAll = (treasure: Treasure, go: Go, targets: readonly number[], random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const item = go.item!;
    const at = Math.round(now);
    const blow: Blow = { item, slot: go.slot, from: treasure.pawns[go.slot]!, at, lands: at + flightFor, struck: [] };
    treasure.turn!.blows.push(blow);
    for (const slot of targets) strikeAt(treasure, random, players, blow, slot);
    const out = blow.struck.filter((each) => each.hurt?.out).map((each) => each.slot);
    const [thrown, landed] = blowSounds[item]!;
    effects.push({ kind: "sound", name: thrown }, { kind: "sound", name: blow.struck.every((each) => each.guard) ? "shield" : landed, at: blow.lands });
    if (out.length) effects.push({ kind: "sound", name: "out", at: blow.lands + struckFor });
    const namesOf = (slots: readonly number[]) => slots.map((slot) => players.find((player) => player.slot === slot)?.name).join(", ");
    effects.push({ kind: "note", text: `${namesOf([go.slot])} Used ${item} On ${namesOf(targets)}${out.length ? ` And Knocked Out ${namesOf(out)}` : ""}` });
    rollStage(treasure, players, go, blow.lands + struckFor + (out.length ? jumpFor : 0));
};

const play = (treasure: Treasure, go: Go, item: Item, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const at = Math.round(now);
    go.item = item;
    if (item === "number" || reaches[item]) {
        effects.push({ kind: "sound", name: "ready" });
        Object.assign(go, { stage: "choose", since: at, until: at + chooseFor } satisfies Partial<Go>);
        return;
    }
    const targets = item === "bomb" || item === "storm" ? rivalsFor(treasure, players, go.slot, item).map((player) => player.slot) : [];
    spend(treasure, go.slot, item);
    if (targets.length) return strikeAll(treasure, go, targets, random, players, now, effects);
    effects.push({ kind: "sound", name: item });
    const from = treasure.pawns[go.slot]!;
    if (item === "shield") treasure.shields = [...treasure.shields, go.slot];
    if (item === "mirror") treasure.mirrors = [...treasure.mirrors, go.slot];
    if (item === "heal") treasure.hearts[go.slot] = Math.min(heartsMost, heartsOf(treasure, go.slot) + healItem);
    if (item === "trap") treasure.traps[from] = go.slot;
    if (item === "mine") treasure.mines[from] = go.slot;
    if (item === "again") go.again += 1;
    if (item === "map") treasure.gems.push(mapSpot(treasure, random, players, from));
    if (item === "balloon") {
        const to = balloonSpot(treasure, random, from);
        treasure.turn!.jumps.push({ slot: go.slot, from, to, at });
        treasure.pawns[go.slot] = to;
    }
    rollStage(treasure, players, go, at);
};

const mapSpot = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], from: number): number => {
    const board = boardOf(treasure.board);
    const free = openSpots(treasure).filter((space) => Math.abs(board.far[from][space] - mapReach) < 2);
    const near = free.filter((space) => board.far[from][space] === mapReach);
    return free.length ? pick(random, near.length ? near : free) : dropGem(board, random, takenOf(treasure), pawnsOf(treasure, players), treasure.gems, null);
};

const opensFor = (treasure: Treasure, players: readonly CursorPartyPlayer[], go: Go, space: number): boolean =>
    treasure.kinds[space] === "shop" && !go.shopped && (treasure.bags[go.slot] ?? []).length < bagMost && treasure.shop.some((item) => !unsoldOf(treasure, players, go.slot, item));

const leaveShop = (go: Go, now: number) => Object.assign(go, (go.left ? { stage: "pick", since: now, until: now + planFor } : { stage: "walk", until: now }) satisfies Partial<Go>);

const buy = (treasure: Treasure, go: Go, item: Item, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const player = players.find(({ slot }) => slot === go.slot)!;
    player.score -= priceOf(treasure, item);
    treasure.bags[go.slot] = [...(treasure.bags[go.slot] ?? []), item];
    effects.push({ kind: "sound", name: "buy" }, { kind: "note", text: `${player.name} Bought ${item} For ${countText(priceOf(treasure, item), "Star")}` });
    leaveShop(go, Math.round(now));
};

const balloonSpot = (treasure: Treasure, random: Random, from: number): number => {
    const { far, spaces, lane } = boardOf(treasure.board);
    const gem = treasure.gems.reduce((best, each) => (far[from][each] > far[from][best] ? each : best), treasure.gems[0]);
    const near = spaces.map((_, space) => space).filter((space) => far[gem]?.[space] === balloonReach && treasure.traps[space] === undefined && treasure.mines[space] === undefined && !lane.includes(space));
    return near.length ? pick(random, near) : from;
};

const choose = (treasure: Treasure, go: Go, card: Card, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    spend(treasure, go.slot, go.item!);
    if (card.number !== undefined) return roll(treasure, go, random, now, effects, card.number);
    if (go.item !== "swap") return strikeAll(treasure, go, [card.slot!], random, players, now, effects);
    const at = Math.round(now);
    const [mine, theirs] = [treasure.pawns[go.slot]!, treasure.pawns[card.slot!]!];
    treasure.turn!.jumps.push({ slot: go.slot, from: mine, to: theirs, at }, { slot: card.slot!, from: theirs, to: mine, at });
    Object.assign(treasure.pawns, { [go.slot]: theirs, [card.slot!]: mine });
    effects.push({ kind: "sound", name: "portal" });
    rollStage(treasure, players, go, at + jumpFor);
};

const takeGem = (treasure: Treasure, move: Move, gem: number, at: number, random: Random, players: readonly CursorPartyPlayer[]) => {
    const take: Take = { gem, at, drop: null };
    move.took.push(take);
    treasure.held[move.slot] = (treasure.held[move.slot] ?? 0) + move.worth;
    treasure.gems = treasure.gems.filter((other) => other !== gem);
    if (treasure.gems.length >= gemsFor(playing(treasure, players).length)) return;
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
        const before = heartsOf(treasure, move.slot);
        treasure.hearts[move.slot] = Math.min(heartsMost, before + healSpace);
        move.hurt = { hearts: before - treasure.hearts[move.slot]!, before, out: false, drop: null };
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
        const paid = Math.min(luckyStars, player.score);
        player.score -= paid;
        const rival = players.find((each) => each.slot === owner && !each.gone);
        if (rival) rival.score += paid;
    } else if (twinOf(board, end) !== null) {
        move.warp = twinOf(board, end);
        treasure.pawns[move.slot] = move.warp!;
    }
};

const foundSounds: { [found in NonNullable<Move["found"]>]: string } = { lucky: "lucky", gift: "gift", spare: "lucky", again: "again", heal: "heal", trap: "snap", mine: "boom" };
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
    const path = step.path.slice(0, step.path.findIndex((space) => opensFor(treasure, players, go, space)) + 1 || undefined);
    const end = path.at(-1)!;
    const board = boardOf(treasure.board);
    const from = treasure.pawns[go.slot]!;
    const player = players.find((each) => each.slot === go.slot)!;
    const move: Move = { slot: go.slot, from, path, at: Math.round(now) + firstMove, took: [], worth: worthOf(treasure) * (go.item === "gold" ? 2 : 1), coins: [], stars: go.item === "stars" ? Math.floor((go.rolled! - go.left + path.length) / trailSteps) - Math.floor((go.rolled! - go.left) / trailSteps) : 0, found: null, gift: null, owner: null, hurt: null, blocked: false, warp: null, ride: 0, key: null, chest: null, bought: null };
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
    Object.assign(go, { stage: "walk", since: Math.round(now), left: go.left - path.length, before: path.at(-2) ?? from, until: landingOf(move) } satisfies Partial<Go>);
    if (go.left === 0) {
        land(treasure, go, move, end, random, players);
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
        if (move.hurt?.out) effects.push({ kind: "sound", name: "out", at: landingOf(move) + struckFor });
        const rival = move.hurt?.out ? undefined : rivalAt(treasure, players, go.slot);
        go.rival = rival?.slot ?? null;
        go.until = settledOf(move) + (go.gifts.length || rival || opensFor(treasure, players, go, at) ? briefly : betweenMoves) + (move.hurt?.out ? struckFor : 0);
    }
    for (const { at, drop } of move.took) {
        effects.push({ kind: "sound", name: "gem", at });
        if (drop !== null) effects.push({ kind: "sound", name: "spawn", at: at + gemFallFor * 0.6 });
    }
};

const briefly = 350;

const rivalAt = (treasure: Treasure, players: readonly CursorPartyPlayer[], slot: number): CursorPartyPlayer | undefined =>
    treasure.turn!.duel || isSafe(treasure, slot)
        ? undefined
        : playing(treasure, players)
              .filter((player) => player.slot !== slot && !player.away && treasure.pawns[player.slot] === treasure.pawns[slot])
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
    return turn ? { ...treasure, turn: { ...turn, moves: turn.moves.filter((move) => move.at > now - movesShownFor || (turn.go && move.at >= turn.go.startedAt)) } } : treasure;
};

export const walksOf = (turn: Turn, go: Go): Move[] => turn.moves.filter((move) => move.slot === go.slot && move.at >= go.startedAt);

export const ghostFade = 600;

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

export const roadsFor = (treasure: Pick<Treasure, "board" | "round" | "wear">, players: readonly CursorPartyPlayer[], slot: number): Board => roadsOf(boardOf(treasure.board), treasure, starsOf(players, slot));

export const optionsOf = (treasure: Pick<Treasure, "board" | "pawns" | "round" | "wear">, players: readonly CursorPartyPlayer[], go: Pick<Go, "slot" | "left" | "before">): Step[] => waysFrom(roadsFor(treasure, players, go.slot), treasure.pawns[go.slot]!, go.before, go.left);

const goalsOf = ({ gems, merchant, chest }: Treasure, players: readonly CursorPartyPlayer[], slot: number): number[] => [...gems, ...(merchant !== null && starsOf(players, slot) >= merchantStars ? [merchant] : []), ...(chest && chest.key !== null ? [chest.key] : chest?.holder === slot ? [chest.at] : [])];

const bestOf = (treasure: Treasure, players: readonly CursorPartyPlayer[], slot: number, left: number, before: number | null) => bestWay(roadsFor(treasure, players, slot), treasure.pawns[slot]!, before, left, goalsOf(treasure, players, slot), (space) => (treasure.traps[space] ?? treasure.mines[space] ?? slot) !== slot);

const autoStep = (treasure: Treasure, players: readonly CursorPartyPlayer[], go: Go): Step => {
    const { first } = bestOf(treasure, players, go.slot, go.left, go.before);
    return optionsOf(treasure, players, go).find((option) => option.path[0] === first)!;
};

export const clickBoard = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], slot: number, click: Point & { lag: number }, now: number, effects: Effect[]): void => {
    const { go, duel } = treasure.turn ?? {};
    if (go?.stage === "duel" && duel?.slots.includes(slot)) return clickDuel(duel, slot, now - click.lag, effects);
    if (!go || go.slot !== slot || treasure.pawns[slot] === undefined || now - click.lag >= go.until) return;
    const cards = cardsOf(treasure, players);
    const card = cardAt(cards, click);
    if (go.stage === "roll") {
        if (now - click.lag < go.since) return;
        if (card?.item && !card.idle) play(treasure, go, card.item, random, players, now, effects);
        else if (!cards.length || click.y > cards[0].y + cardHeight + gap) roll(treasure, go, random, now, effects);
        return;
    }
    if (go.stage === "shop") {
        if (card && !card.idle) buy(treasure, go, card.item!, players, now, effects);
        else if (click.y > cards[0].y + cardHeight + gap) leaveShop(go, Math.round(now));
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
    if (go?.stage === "walk" && now >= go.until && here(go.slot) && opensFor(treasure, players, go, treasure.pawns[go.slot]!)) {
        Object.assign(go, { stage: "shop", shopped: true, since: Math.round(now), until: Math.round(now) + chooseFor } satisfies Partial<Go>);
        effects.push({ kind: "sound", name: "shop" });
        return false;
    }
    if (go?.stage === "walk" && go.left > 0 && now >= go.until && here(go.slot)) {
        Object.assign(go, { stage: "pick", since: go.until, until: go.until + planFor } satisfies Partial<Go>);
        effects.push({ kind: "sound", name: "ready", slot: go.slot });
    }
    if (go?.stage === "duel" && turn.duel) {
        if (tickDuel(turn.duel, now, effects)) settleDuel(treasure, turn.duel, players, effects);
        go.until = duelUntil(turn.duel);
        if (now < go.until) return false;
    }
    if (go?.stage === "walk" && now >= go.until && here(go.slot)) {
        if (go.gifts.length) {
            Object.assign(go, { stage: "gift", since: Math.round(now), until: Math.round(now) + giftFor } satisfies Partial<Go>);
            return false;
        }
        if (go.rival !== null && here(go.rival)) {
            turn.duel = newDuel([go.slot, go.rival], newSeed(random), now);
            Object.assign(go, { stage: "duel", rival: null, until: duelUntil(turn.duel) } satisfies Partial<Go>);
            effects.push({ kind: "sound", name: "signal" });
            return false;
        }
    }
    if (!go || (go.stage === "walk" || go.stage === "duel" ? now >= go.until : !here(go.slot))) {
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
        if (go.stage === "choose" && (idle || late)) go.item = null;
        if (idle || late) roll(treasure, go, random, now, effects);
        return false;
    }
    go.auto ||= late;
    if (late || ((idle || go.auto || optionsOf(treasure, players, go).length === 1) && now >= go.rolledAt! + tumbleFor + readFor)) walk(treasure, random, players, autoStep(treasure, players, go), now, effects);
    return false;
};

export const waitsUntil = (treasure: Treasure, now: number): number => treasure.turn?.endsAt ?? treasure.turn?.go?.until ?? Math.max(now, treasure.turn?.opensAt ?? now);

export const botGo = (treasure: Treasure, players: readonly CursorPartyPlayer[], { slot, now, luck }: BotPage): BotMove | null => {
    const { go, duel } = treasure.turn ?? {};
    if (go?.stage === "duel" && duel?.slots.includes(slot)) return botDuel(duel, slot, now, luck);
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
        const leader = [...cards].sort((one, other) => (treasure.held[other.slot!] ?? 0) - (treasure.held[one.slot!] ?? 0))[0];
        return onCard(leader);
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

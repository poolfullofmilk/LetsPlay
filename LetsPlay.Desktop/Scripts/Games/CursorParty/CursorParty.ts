import type { BotMove, BotPage, Choice, Control, DrawPage, Effect, GameModule, Lags, Marks, MiniGame, MiniGameState, Point, Position, Positions, Random, Tally } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarker, drawMarkers, lookOf, placementPoints, standingsText } from "../Players.ts";
import { pick, seeded, shuffle } from "../Random.ts";
import { dashFactor, runnerSpeed } from "../Runner.ts";
import { alphas, boardHeight, boardWidth, colours, countFrom, countText, drawBoxes, drawCount, drawCross, drawGlow, drawHud, drawNotice, drawResultCards, drawRim, drawStamp, drawText, durationText, ease, edge, fadeFor, fitText, gap, goFor, hudHeight, markers, newsOutFor, noticeLog, overLayer, padding, pillHeight, pillsAt, radii, shownFor, sizes, stampFor, tagHeight, textWidth } from "../Theme.ts";
import { bounceIn, drawAir, drawConfetti, drawEmote, drawRays, emoteFor, emotes } from "../Toon.ts";
import { awardsFor, awardsShownFor, drawAwards, floor, ordinal, partyAwards, pickAwards, winnerOf } from "./Awards.ts";
import type { Played } from "./Awards.ts";
import { drawRounds, drawScoreboard, drawVotes } from "./Scoreboard.ts";
import { drawTrail } from "./TreasureDraw.ts";
import { boardOf, mapChoices } from "./TreasureMap.ts";
import type { Look } from "./TreasureMap.ts";
import { drawCelebration, drawParty, drawStep } from "./PartyScenery.ts";
import { botGo, clickBoard, newTreasure, openTurn, turnTick, waitsUntil } from "./TreasureTurn.ts";
import type { Treasure } from "./TreasureTurn.ts";
import BeatDrop from "./BeatDrop.ts";
import BlendIn from "./BlendIn.ts";
import BlindStop from "./BlindStop.ts";
import CashOut from "./CashOut.ts";
import CaveFlight from "./CaveFlight.ts";
import ChainReaction from "./ChainReaction.ts";
import CoinRush from "./CoinRush.ts";
import ColorCall from "./ColorCall.ts";
import CupShuffle from "./CupShuffle.ts";
import CursorTag from "./CursorTag.ts";
import FairShare from "./FairShare.ts";
import FoodFight from "./FoodFight.ts";
import FruitSlice from "./FruitSlice.ts";
import GemHeist from "./GemHeist.ts";
import GlassBridge from "./GlassBridge.ts";
import GoldenGoal from "./GoldenGoal.ts";
import HeadCount from "./HeadCount.ts";
import Hoops from "./Hoops.ts";
import Jaywalk from "./Jaywalk.ts";
import KingOfTheHill from "./KingOfTheHill.ts";
import LapDash from "./LapDash.ts";
import LightTrails from "./LightTrails.ts";
import LoneWolf from "./LoneWolf.ts";
import MazeRace from "./MazeRace.ts";
import MemoryLights from "./MemoryLights.ts";
import MeteorShower from "./MeteorShower.ts";
import MusicalChairs from "./MusicalChairs.ts";
import OddOneOut from "./OddOneOut.ts";
import OrderUp from "./OrderUp.ts";
import PaintGrab from "./PaintGrab.ts";
import PairUp from "./PairUp.ts";
import PipeRush from "./PipeRush.ts";
import QuickDraw from "./QuickDraw.ts";
import Sheepdog from "./Sheepdog.ts";
import ShortFuse from "./ShortFuse.ts";
import SketchIt from "./SketchIt.ts";
import Slalom from "./Slalom.ts";
import SlideShot from "./SlideShot.ts";
import SpinJump from "./SpinJump.ts";
import Statues from "./Statues.ts";
import SteadyHand from "./SteadyHand.ts";
import SumoRing from "./SumoRing.ts";
import TargetRush from "./TargetRush.ts";
import ThinIce from "./ThinIce.ts";
import TowerStack from "./TowerStack.ts";
import TreasureDig from "./TreasureDig.ts";
import WallBall from "./WallBall.ts";
import WordTrap from "./WordTrap.ts";

// Each Map Has Its Own Loop
export const mapSongs: { [look in Look]: string } = { cove: "shanty", peak: "frost", temple: "jungle" };

export type CursorPartyPhase = "choosing" | "ready" | "warmUp" | "play" | "results" | "board" | "paused" | "podium" | "awards";

export type Vote = "pause" | "end";

// A Surprise Round's Twist
export type Twist = "double" | "speed" | "tiny" | "dark" | "dash";
export const twistTexts: { [twist in Twist]: { title: string; about: string } } = {
    double: { title: "Double Stars", about: "This round counts double" },
    speed: { title: "Turbo", about: "Everyone runs much faster" },
    tiny: { title: "Tiny Players", about: "Everyone shrinks" },
    dark: { title: "Lights Out", about: "You only see what is near you" },
    dash: { title: "Dash Frenzy", about: "Dashes are ready again in no time" },
};

// What Plain Running Games Can Take, Every Other Only Doubles
const twistable = ["cursorTag", "kingOfTheHill", "paintGrab", "meteorShower", "sumoRing", "musicalChairs", "colorCall", "coinRush", "gemHeist", "treasureDig", "goldenGoal", "jaywalk"];
const darkable = [...twistable, "targetRush", "fruitSlice", "oddOneOut"];
const twistChance = 0.3;
const turbo = 1.6;
const frenzyCooldown = 900;

export interface CursorPartyPlayer {
    slot: number;
    name: string;
    score: number;
    gained: number;
    away: boolean;
    gone: boolean;

    // Joined Mid Game, Plays From The Next One
    watching: boolean;

    // Came Back, Plays On Once No Mini Game Runs
    back?: boolean;

    // Agrees With Every Vote
    bot?: boolean;
}

export interface CursorPartyResults {
    game: string;
    doubled: boolean;

    // Each Player's Place And What They Did In It, Said Whole
    rows: { slot: number; place: number; result: string; score: number }[];
}

export interface CursorPartyAward {
    title: string;
    slot: number;
    name: string;
    text: string;

    // One Of Its Two Lines, Drawn By The Seed When It Was Won
    line: string;

    // When It Shows, One By One, Set As The Podium Comes
    at: number;
}

// Only The Mini Game Itself Knows What Its View Holds
type MiniView = { endsAt: number | null; music?: boolean };

// Any Mini Game, As Cursor Party Calls It
type PartyMiniGame = MiniGame<MiniGameState, MiniView>;

export interface CursorPartyState {
    // Cursor Party Or Treasure Trail, For The Log
    title: string;
    random: Random;
    effects: Effect[];
    players: CursorPartyPlayer[];

    // Mini Games This Party, Every One In A Marathon
    total: number;
    played: string[];

    // Times Each Was Offered Or Played, Least Seen At 0
    tally: { [game: string]: number };

    // Mini Game Awards As They Were Won, And The Ones The Awards Show
    awards: CursorPartyAward[];
    reveal: CursorPartyAward[];

    // Places And Stars, When Each Last Picked, Ticks Away
    history: Played[];
    pickedAt: { [slot: number]: number | undefined };
    awayTotal: { [slot: number]: number | undefined };
    offer: string[];
    chooser: number | null;

    // Who Clicked On The Ready Screen
    ready: number[];

    // Who Voted, And What Everyone Agreed On
    votes: { [vote in Vote]: number[] };
    pausing: boolean;
    ending: boolean;

    // Games Switched Off, And The One Practised
    skip: string[];
    only: string | null;

    // Surprise Rounds Draw Their Own Luck, Null When Off
    surprises: Random | null;
    twist: Twist | null;
    emotes: { [slot: number]: { emote: number; at: number } | undefined };

    // Who Went When On The Last Board, For Ties
    lastOrder: number[];

    // Treasure Trail's Board, Null In Cursor Party
    treasure: Treasure | null;
    results: CursorPartyResults | null;
    gameId: string | null;
    game: MiniGameState | null;

    // Ticks Of The Running Mini Game, And Each Player's Ticks Away In It
    ticks: number;
    awayTicks: { [slot: number]: number };

    // A Levelled Game's Recent Spots Of Each Runner, And Where Each Was Last Shown To It
    trail: { [slot: number]: (Position & { at: number })[] | undefined };
    shown: { [slot: number]: Point | undefined };
    over: boolean;
    phase: CursorPartyPhase;
    endsAt: number;
}

// No Phase And No Timer Before The First Choice
type FreshState = Omit<CursorPartyState, "phase" | "endsAt"> & Partial<Pick<CursorPartyState, "phase" | "endsAt">>;

export interface CursorPartyView {
    phase: CursorPartyPhase;
    endsAt: number;
    number: number;
    total: number;
    played: string[];
    chooser: number | null;
    offer: string[];
    ready: number[];
    votes: { [vote in Vote]: number[] };

    // How Many Must Agree
    voters: number;
    pausing: boolean;
    ending: boolean;
    skip: string[];
    only: string | null;
    twist: Twist | null;
    emotes: { [slot: number]: { emote: number; at: number } | undefined };

    // Mini Games Each Won
    wins: { [slot: number]: number | undefined };
    treasure: Treasure | null;
    results: CursorPartyResults | null;
    gameId: string | null;
    game: MiniView | null;

    // The Loop Playing: The Mini Game's While It Plays, The Podium's After The Last, Else None
    music: string | null;
    marks: Marks;
    players: CursorPartyPlayer[];
    awards: CursorPartyAward[];
}

export const miniGames = [TargetRush, CursorTag, MazeRace, KingOfTheHill, PaintGrab, CashOut, MeteorShower, LightTrails, SumoRing, MusicalChairs, ColorCall, CoinRush, SteadyHand, QuickDraw, MemoryLights, OddOneOut, GemHeist, TreasureDig, Statues, WordTrap, BlindStop, CupShuffle, TowerStack, SpinJump, Slalom, LoneWolf, PairUp, LapDash, BlendIn, Jaywalk, WallBall, SlideShot, SketchIt, CaveFlight, ThinIce, BeatDrop, PipeRush, Sheepdog, FairShare, FoodFight, FruitSlice, GoldenGoal, Hoops, ShortFuse, ChainReaction, GlassBridge, OrderUp, HeadCount];

// Mini Games Per Length, All Plays Every One
export const gamesFor = (length: string | undefined): number => (length === "all" ? miniGames.length : Number(length) || 8);
const roundChoices = ["5", "10", "15", "20", "30", "all"];

// Minutes Of One Mini Game, And One Board Go
const gameMinutes = 1.1;
const goMinutes = 0.24;
export const chooseFor = 10000;
export const readyFor = 15000;
export const warmUpFor = 4000;
export const podiumFor = 10000;
// The Winner Alone First, Then The Table
export const winnerFor = 2600;
export const resultsFor = 6000 + winnerFor;
export const passedFor = 5000;

// Away For More Than This Share Of The Play Ranks Last
export const awayShare = 0.25;

// A Levelled Game Sees Every Runner As Old As The Slowest Friend's, 100 Ms At Most
export const levelMost = 100;
const none: Control = { mode: "none" };

// Switching Games Off Leaves At Least This Many
export const fewestGames = 5;
const emoteEvery = 600;
const isEmote = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < emotes.length;

// Every Game Captures The Mouse, The Board Leaves It Free
const boardPoint: Control = { mode: "point" };
const readyPoint: Control = { mode: "point", capture: true };

// The Only Cast: Mini Games Get Their Own State Back
const miniGameOf = (id: string | null) => miniGames.find((miniGame) => miniGame.id === id) as unknown as PartyMiniGame;
const playerOf = (state: CursorPartyState, slot: number) => state.players.find((player) => player.slot === slot);

// Start Spots On A Wide Ring, Clear Of Every Pillar
const spotsFor = (slots: number[]) =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(960 + Math.cos(angle) * 760), y: Math.round(576 + Math.sin(angle) * 400) }];
        }),
    );

const snapRunners = (state: Pick<CursorPartyState, "game" | "effects">) => {
    for (const [slot, spot] of Object.entries(state.game!.starts ?? {})) state.effects.push({ slot: Number(slot), kind: "snap", x: spot.x, y: spot.y });
};

// Standing: Treasures First In Treasure Trail, Stars Break A Tie, Stars Alone In Cursor Party
const rankOf = (treasure: Pick<Treasure, "held"> | null, player: CursorPartyPlayer) => (treasure?.held[player.slot] ?? 0) * 1000 + player.score;

// Everyone Picks In Turn, Away Players Skipped
const chooserOf = (state: FreshState) => {
    const here = state.players.filter((player) => !player.gone && !player.watching);
    const awake = here.filter((player) => !player.away);
    const candidates = shuffle(state.random, awake.length ? awake : here);
    const lastPick = (player: CursorPartyPlayer) => state.pickedAt[player.slot] ?? -1;
    return candidates.sort((one, other) => lastPick(one) - lastPick(other))[0]?.slot ?? null;
};

// The Ready Screen: Late Joiners Start Now, At The Lowest Score, Returning Players Keep A Higher One
const intro = (state: FreshState, id: string, now: number) => {
    const scores = state.players.filter((player) => !player.gone && !player.watching).map((player) => player.score);
    const lowest = scores.length ? Math.min(...scores) : 0;
    for (const player of state.players.filter((entry) => entry.watching && !entry.gone)) {
        player.watching = false;
        player.score = Math.max(player.score, lowest);
        // A Late Joiner's Pawn Goes On The Start Space As They Begin To Play
        if (state.treasure) state.treasure.pawns[player.slot] ??= boardOf(state.treasure.board).start;
    }
    count(state, [id]);
    // Never First Or Last, Nor Two In A Row
    const middle = state.played.length > 0 && state.played.length < state.total - 1;
    const twists: Twist[] = twistable.includes(id) ? ["double", "speed", "tiny", "dark", "dash"] : darkable.includes(id) ? ["double", "dark"] : ["double"];
    state.twist = state.surprises && middle && !state.twist && state.surprises() < twistChance ? twists[Math.floor(state.surprises() * twists.length)] : null;
    state.phase = "ready";
    state.gameId = id;
    state.endsAt = now + readyFor;
    state.ready = [];
    state.offer = [];
    // Run Out Of Time It Still Was Their Turn
    if (state.chooser !== null) state.pickedAt[state.chooser] = state.played.length;
    state.chooser = null;
};

// Everyone Playing And Not Away Clicked
const votersOf = (state: CursorPartyState) => state.players.filter((player) => !player.gone && !player.watching && !player.away && !player.bot);

// Once Everyone Here Agrees, Carried Out After The Round
const settleVotes = (state: CursorPartyState, now: number) => {
    const voters = votersOf(state);
    for (const vote of ["pause", "end"] as const) {
        if (!state.votes[vote].length || !voters.every((player) => state.votes[vote].includes(player.slot))) continue;
        state.effects.push({ kind: "note", text: `Everyone Agreed To ${vote === "end" ? "End The Game" : "Pause"}` });
        agree(state, vote);
    }
    carryOut(state, now);
};

const agree = (state: CursorPartyState, vote: Vote) => {
    state.votes[vote] = [];
    state.effects.push({ kind: "sound", name: "signal" });
    if (vote === "pause") {
        state.pausing = true;
        return;
    }
    // The Round Going On Becomes The Last, Counting Double
    const started = state.phase === "ready" || state.phase === "warmUp" || state.phase === "play" || !state.played.length;
    state.ending = true;
    state.pausing = false;
    state.total = state.played.length + (started ? 1 : 0);
    if (state.treasure) state.treasure.rounds = state.total;
};

const carryOut = (state: CursorPartyState, now: number) => {
    // Nothing Runs While Choosing, So It Happens At Once
    if (state.phase === "choosing" && (state.pausing || state.played.length >= state.total)) nextOrEnd(state, now);
    if (state.phase === "paused" && state.ending) resume(state, now);
};

// Back From A Pause, Straight Into The Next Choice
const resume = (state: CursorPartyState, now: number) => {
    state.ready = [];
    state.pausing = false;
    state.votes.pause = [];
    state.effects.push({ kind: "sound", name: "ready" }, { kind: "note", text: "Went On After The Pause" });
    nextOrEnd(state, now);
};

// The Owner's Right Click, No Vote Needed
const force = (state: CursorPartyState, what: Vote, now: number) => {
    if (state.ending || state.only || state.phase === "podium" || state.phase === "awards") return;
    state.effects.push({ kind: "note", text: `The Owner Forced ${what === "end" ? "The End" : "A Pause Or Its End"}` });
    if (what === "pause" && state.phase === "paused") return resume(state, now);
    if (what === "pause" && state.pausing) state.pausing = false;
    else agree(state, what);
    carryOut(state, now);
};

const allReady = (state: CursorPartyState) => state.players.every((player) => player.gone || player.watching || player.away || state.ready.includes(player.slot));

const awayIn = (state: CursorPartyState) => new Set(state.players.filter((player) => player.away).map((player) => player.slot));

// The Countdown And The Mini Game Itself, For Everyone Playing
const launch = (state: CursorPartyState, now: number) => {
    const id = state.gameId!;
    const slots = state.players.filter((player) => !player.gone && !player.watching).map((player) => player.slot);
    state.phase = "warmUp";
    state.endsAt = now + warmUpFor;
    state.game = miniGameOf(id).start(slots, state.random, state.endsAt, spotsFor(slots), awayIn(state));
    state.ticks = 0;
    state.awayTicks = {};
    state.trail = {};
    state.shown = {};
    // Runners Wait On Their Spots, Every Page Counts Together
    snapRunners(state);
    for (let count = countFrom; count > 0; count--) state.effects.push({ kind: "sound", name: "count", at: state.endsAt - count * 1000 });
    state.effects.push({ kind: "sound", name: "go", at: state.endsAt });
    state.effects.push({ kind: "note", text: `Started ${miniGameOf(id).title}, Mini Game ${state.played.length + 1} Of ${state.total}` });
};

// Counted From Least Seen, A New Game Ties With It
const tallyFrom = (kept: Tally): CursorPartyState["tally"] => {
    const least = Math.min(...miniGames.flatMap((miniGame) => kept[miniGame.id] ?? []));
    return Object.fromEntries(miniGames.map((miniGame) => [miniGame.id, (kept[miniGame.id] ?? least) - least || 0]));
};

const count = (state: FreshState, ids: readonly string[]) => {
    if (state.only) return;
    for (const id of ids) state.tally[id] += 1;
    state.effects.push({ kind: "tally", tally: { ...state.tally } });
};

// Two Unplayed, Least Seen First, One Runner And One Pointer
const offerOf = (state: FreshState): string[] => {
    const seen = (miniGame: { id: string }) => state.tally[miniGame.id];
    const [first, ...rest] = shuffle(
        state.random,
        miniGames.filter((miniGame) => !state.played.includes(miniGame.id) && !state.skip.includes(miniGame.id)),
    ).sort((one, other) => seen(one) - seen(other));
    const second = rest.find((miniGame) => miniGame.mouse !== first.mouse && seen(miniGame) <= seen(rest[0]) + 1) ?? rest[0];
    return second ? [first.id, second.id] : [first.id];
};

const choose: (state: FreshState, now: number) => asserts state is CursorPartyState = (state, now) => {
    state.phase = "choosing";
    state.offer = offerOf(state);
    count(state, state.offer);
    state.chooser = chooserOf(state);
    state.endsAt = now + chooseFor;
};

// The Choosing Passes On At Once, With Time To Read
const passChoice = (state: CursorPartyState, slot: number, now: number) => {
    if (state.phase !== "choosing" || state.chooser !== slot) return;
    state.chooser = chooserOf(state);
    state.endsAt = Math.max(state.endsAt, now + passedFor);
};

// Stars For Places, The Last Mini Game Counts Double
const finish = (state: CursorPartyState, now: number) => {
    const miniGame = miniGameOf(state.gameId);
    // Away Over A Quarter Of The Play Sat It Out, A Blip Did Not
    const satOut = (slot: number) => (state.awayTicks[slot] ?? 0) > state.ticks * awayShare;
    // Leavers Are Unranked, Those Who Sat Out Rank Below Players
    const standings = miniGame
        .standings(state.game!)
        .filter((standing) => !playerOf(state, standing.slot)?.gone)
        .map((standing) => (satOut(standing.slot) ? { ...standing, score: -Infinity } : standing));
    const points = placementPoints(standings);
    const factor = !state.only && (state.played.length === state.total - 1 || state.twist === "double") ? 2 : 1;
    for (const player of state.players) {
        player.gained = (points[player.slot] ?? 0) * factor;
        player.score += player.gained;
    }
    const rows = standings.map((standing) => ({ slot: standing.slot, score: standing.score, place: 1 + standings.filter((other) => other.score > standing.score).length })).sort((first, second) => first.place - second.place || first.slot - second.slot);
    state.results = { game: state.gameId!, doubled: factor === 2, rows: rows.map((row) => ({ ...row, result: miniGame.resultOf(state.game!, row.slot) })) };
    // Places And Stars Kept For The Party's Own Awards
    state.history.push({ game: state.gameId!, rows: rows.map((row) => ({ ...row, gained: playerOf(state, row.slot)?.gained ?? 0 })) });
    const award = miniGame.award(state.game!);
    const playing = (slot: number) => playerOf(state, slot) && !playerOf(state, slot)!.gone && !satOut(slot);
    const winner = award && winnerOf(state.random, award.lowest, award.entries.filter((entry) => playing(entry.slot)));
    // The Name Stays With The Award, Whoever Takes The Seat
    if (winner) state.awards.push({ title: award.title, slot: winner.slot, name: playerOf(state, winner.slot)!.name, text: winner.text, line: pick(state.random, award.lines), at: 0 });
    state.effects.push({ kind: "note", text: `Finished ${miniGame.title}, ${state.results.rows.map((row) => `${playerOf(state, row.slot)!.name} ${ordinal(row.place)}`).join(", ")}${factor === 2 ? ", Double Stars" : ""}` });
    state.played.push(state.gameId!);
    state.gameId = null;
    state.game = null;
    state.phase = "results";
    state.endsAt = now + resultsFor;
    state.effects.push({ kind: "sound", name: "cheer" });
};

// Everyone's Runner As Old As The Slowest Friend's, 100 Ms At Most, Each Carrying Where It Was Shown The Tick Before
const levelled = (state: CursorPartyState, now: number, positions: Positions, lags: Lags): Positions => {
    const slots = Object.keys(positions).map(Number);
    for (const slot of Object.keys(state.trail).map(Number)) {
        if (positions[slot]) continue;
        delete state.trail[slot];
        delete state.shown[slot];
    }
    const behind = (slot: number) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), levelMost);
    const oldest = Math.max(0, ...slots.map(behind));
    const level: Positions = {};
    for (const slot of slots) {
        const trail = (state.trail[slot] ??= []);
        trail.push({ ...positions[slot]!, at: now });
        while (trail.length > 1 && trail[1].at <= now - (oldest - behind(slot))) trail.shift();
        level[slot] = { x: trail[0].x, y: trail[0].y, dashing: trail[0].dashing, from: state.shown[slot] };
        state.shown[slot] = { x: trail[0].x, y: trail[0].y };
    }
    return level;
};

// Results Then Treasure Trail's Board, Better Placed Go First
const afterResults = (state: CursorPartyState, now: number) => {
    const results = state.results;
    state.results = null;
    // Whoever Came Back Meanwhile Plays On From Here
    for (const player of state.players) if (player.back && !player.gone) Object.assign(player, { watching: false, back: false });
    if (!state.treasure || !results) return nextOrEnd(state, now);
    const places = [...new Set(results.rows.map((row) => row.place))].sort((first, second) => first - second);
    // Tied Players Take Turns, Whoever Went Later Last Time First
    const order = places.flatMap((place) => shuffle(state.random, results.rows.filter((row) => row.place === place).map((row) => row.slot)).sort((one, other) => state.lastOrder.indexOf(other) - state.lastOrder.indexOf(one)));
    // Unranked, So Last, But Never Without A Go
    order.push(...state.players.map((player) => player.slot).filter((slot) => !order.includes(slot)));
    state.lastOrder = order;
    const winners = results.rows.filter((row) => row.place === 1).map((row) => row.slot);
    openTurn(state.treasure, state.random, state.players, order, winners, now, state.effects);
    state.phase = "board";
    boardTick(state, now);
};

// A Newcomer In A Freed Seat Inherits Nothing
const forget = (state: CursorPartyState, slot: number) => {
    delete state.pickedAt[slot];
    delete state.awayTotal[slot];
    state.history = state.history.map((played) => ({ ...played, rows: played.rows.filter((row) => row.slot !== slot) }));
    if (state.results) state.results = { ...state.results, rows: state.results.rows.filter((row) => row.slot !== slot) };
    const treasure = state.treasure;
    if (!treasure) return;
    delete treasure.pawns[slot];
    delete treasure.held[slot];
    delete treasure.bags[slot];
    delete treasure.hearts[slot];
    for (const list of ["shields", "mirrors", "slowed"] as const) treasure[list] = treasure[list].filter((other) => other !== slot);
    for (const laid of ["traps", "mines"] as const) treasure[laid] = Object.fromEntries(Object.entries(treasure[laid]).filter(([, owner]) => owner !== slot));
    const turn = treasure.turn;
    if (!turn) return;
    turn.next = turn.next.filter((other) => other !== slot);
    turn.moves = turn.moves.filter((move) => move.slot !== slot);
    turn.jumps = turn.jumps.filter((jump) => jump.slot !== slot);
    turn.blows = turn.blows.map((blow) => ({ ...blow, struck: blow.struck.filter((each) => each.slot !== slot) }));
    turn.prizes = turn.prizes.filter((prize) => prize.slot !== slot);
};

// The Next Choice, Or The Podium After The Last
const nextOrEnd = (state: CursorPartyState, now: number) => {
    // Practice Is One Mini Game, Then Home
    if (state.only && state.played.length) {
        state.over = true;
        return;
    }
    if (state.pausing && state.played.length < state.total) {
        state.phase = "paused";
        state.offer = [];
        state.chooser = null;
        state.ready = [];
        state.endsAt = now;
        state.effects.push({ kind: "note", text: "Paused The Game" });
        return;
    }
    if (state.played.length < state.total) {
        choose(state, now);
        return;
    }
    state.phase = "podium";
    state.endsAt = now + podiumFor;
    // The Awards To Show: Every Mini Game Award Won And The Party's Own, A Winner With None Yet First
    const playing = state.players.filter((player) => !player.gone && !player.watching);
    // Treasure Trail Ranks By Treasures, Then Stars
    const contenders = playing.map((player) => ({ ...player, rank: rankOf(state.treasure, player) }));
    const earned = [...state.awards, ...partyAwards(state.random, state.history, contenders, state.awayTotal)];
    state.reveal = pickAwards(state.random, earned, awardsShownFor(state.total), state.endsAt);
    const standing = state.treasure ? playing.map((player) => ({ name: player.name, score: state.treasure!.held[player.slot] ?? 0 })) : playing;
    state.effects.push({ kind: "sound", name: "win" }, { kind: "note", text: `Finished ${state.title}, ${standingsText(standing)}` });
};

// The Board's Clock, Turn Then Next Choice Or Podium
const boardTick = (state: CursorPartyState, now: number) => {
    const treasure = state.treasure!;
    if (turnTick(treasure, state.random, state.players, now, state.effects)) {
        treasure.turn = null;
        nextOrEnd(state, now);
        return;
    }
    state.endsAt = waitsUntil(treasure, now);
};

const standingsOf = (view: CursorPartyView) => view.players.filter((player) => !player.watching).sort((first, second) => rankOf(view.treasure, second) - rankOf(view.treasure, first) || first.slot - second.slot);

// The Pills Outside A Mini Game: Treasures In Treasure Trail, Stars In Cursor Party And On The Results
const totalOf = (view: CursorPartyView, player: CursorPartyPlayer) => String(view.treasure && view.phase !== "results" ? (view.treasure.held[player.slot] ?? 0) : player.score);

const scoresOf = (players: CursorPartyPlayer[], valueOf: (player: CursorPartyPlayer) => string) => players.map((player) => ({ slot: player.slot, name: player.name, value: valueOf(player), away: player.away }));

// Who Is Out And Still Here, Away Said Instead
const outsOf = (miniGame: ReturnType<typeof miniGameOf>, game: ReturnType<ReturnType<typeof miniGameOf>["view"]>, players: readonly CursorPartyPlayer[], now: number): number[] =>
    (miniGame.outs?.(game, now) ?? []).filter((slot) => players.some((player) => player.slot === slot && !player.away && !player.gone && !player.watching));

// Out Told Alike Everywhere: Your Stamp, Everyone Else's Line
const drawOuts = (context: CanvasRenderingContext2D, players: readonly CursorPartyPlayer[], outs: readonly number[], you: number | undefined, now: number, top?: number) => {
    const ages = new Map(players.map(({ slot }) => [slot, shownFor(`out ${slot}`, outs.includes(slot) ? 1 : null, now)]));
    const others = players.filter(({ slot }) => slot !== you && outs.includes(slot) && ages.get(slot)! < newsOutFor).sort((one, other) => ages.get(other.slot)! - ages.get(one.slot)!);
    others.forEach(({ slot, name }, place) => {
        const age = ages.get(slot)!;
        const text = `${fitText(context, name, 300, sizes.body, 700)} is out`;
        const box = { x: edge, y: hudHeight + gap + place * (pillHeight + gap / 2), width: padding * 2 + markers.card * 2 + gap + textWidth(context, text, sizes.body, 700), height: pillHeight, radius: radii.pill, tint: colours.dangerTonal };
        const middle = box.y + pillHeight / 2;
        context.globalAlpha = Math.min(1, age / fadeFor, (newsOutFor - age) / fadeFor);
        drawBoxes(context, [box], { fill: colours.popover });
        drawMarker(context, slot, box.x + padding + markers.card, middle, markers.card);
        drawCross(context, box.x + padding + markers.card, middle, markers.card);
        drawText(context, text, box.x + padding + markers.card * 2 + gap, middle, { size: sizes.body, weight: 700, colour: colours.danger });
        context.globalAlpha = 1;
    });
    if (you === undefined || !outs.includes(you)) return;
    const age = ages.get(you)!;
    drawRim(context, colours.danger, age < stampFor ? 1 : alphas.soft);
    // A Round's Own Result Or Count Goes First
    if (age >= stampFor && noticeLog.bottom === 0) drawNotice(context, { text: "You are out, watch the others", bad: true, top });
    drawStamp(context, "You Are Out", age);
};

// Mini Game Cards In Rows Of Ten, Played Faded
const drawLineup = (context: CanvasRenderingContext2D, view: CursorPartyView) => {
    const lineup = miniGames.filter((miniGame) => !view.skip.includes(miniGame.id));
    const perRow = 10;
    const rows = Math.ceil(lineup.length / perRow);
    const width = (boardWidth - edge * 2 - gap * (perRow - 1)) / perRow;
    const height = tagHeight;
    // A Shorter Last Row Sits Centred
    const shortBy = (place: number) => perRow - Math.min(perRow, lineup.length - place + (place % perRow));
    const boxes = lineup.map((miniGame, place) => ({ x: edge + (place % perRow) * (width + gap) + (shortBy(place) * (width + gap)) / 2, y: floor - height * rows - gap * (rows - 1) + Math.floor(place / perRow) * (height + gap), width, height, radius: radii.pill }));
    drawBoxes(context, boxes);
    // One Size The Longest Title Fits Its Card At
    const longest = Math.max(...lineup.map((miniGame) => textWidth(context, miniGame.title, sizes.label, 700)));
    const size = Math.min(sizes.label, Math.floor((sizes.label * (width - gap)) / longest));
    lineup.forEach((miniGame, place) => {
        drawText(context, miniGame.title, boxes[place].x + width / 2, boxes[place].y + height / 2, { size, weight: 700, colour: view.played.includes(miniGame.id) ? colours.textFaint : colours.text, align: "center" });
    });
};

const drawPodium = (context: CanvasRenderingContext2D, view: CursorPartyView) => {
    const top = standingsOf(view).slice(0, 3);
    const placeOf = (player: CursorPartyPlayer) => top.findIndex((other) => rankOf(view.treasure, other) === rankOf(view.treasure, player));
    // Tied Players Stand At The Same Height
    const heights = [360, 260, 190];
    const blocks = [
        { place: 0, x: boardWidth / 2 },
        { place: 1, x: boardWidth / 2 - 320 },
        { place: 2, x: boardWidth / 2 + 320 },
    ]
        .filter((block) => top[block.place])
        .map((block) => ({ ...block, height: heights[placeOf(top[block.place])] }));
    for (const block of blocks) drawStep(context, block.x - 140, floor - block.height, 280, block.height, placeOf(top[block.place]));
    drawMarkers(
        context,
        blocks.map((block) => ({ slot: top[block.place].slot, x: block.x, y: floor - block.height - 96, size: 32 })),
    );
    for (const block of blocks) {
        const player = top[block.place];
        const y = floor - block.height;
        // Everyone Tied For Third Stands On Its Block
        const names = block.place === 2 ? standingsOf(view).slice(2).filter((other) => rankOf(view.treasure, other) === rankOf(view.treasure, player)).map((other) => other.name).join(" & ") : player.name;
        drawText(context, fitText(context, names, 360, sizes.title, 700), block.x, y - 36, { size: sizes.title, weight: 700, align: "center" });
        drawText(context, String(placeOf(player) + 1), block.x, y + 64, { size: sizes.display, weight: 700, colour: colours.accent, align: "center" });
        // Treasure Trail Reads 3 Treasures, Its Stars Under It
        if (view.treasure) drawText(context, countText(view.treasure.held[player.slot] ?? 0, "Treasure"), block.x, y + 120, { size: sizes.body, colour: colours.text, align: "center" });
        drawText(context, countText(player.score, "Star"), block.x, view.treasure ? y + 158 : y + 128, { size: view.treasure ? sizes.label : sizes.body, colour: colours.textSoft, align: "center" });
    }
};

export const progressOf = (view: CursorPartyView): string => (view.only ? "Practice" : `Game ${view.number} of ${view.total}`);

// Ready Screen Panel Top And Side Room
const readyTop = 290;
const readyInside = 64;

// Whoever Came Back Reads Their Stars Are Safe
const watchText = (me?: { score: number }) => (me?.score ? `Your ${countText(me.score, "Star")} are safe, you join the next game` : "Watching, you join the next game");

// Draws The Coming Game Once, So Its Start Never Hitches
let rehearsed = "";
const rehearse = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, you?: number) => {
    const next = `${view.gameId} ${view.endsAt}`;
    if (next === rehearsed || page.now < view.endsAt - readyFor + fadeFor * 2) return;
    rehearsed = next;
    const miniGame = miniGameOf(view.gameId);
    const slots = view.players.filter((player) => !player.gone && !player.watching).map((player) => player.slot);
    const game = miniGame.start(slots, seeded(1), page.now + warmUpFor, spotsFor(slots));
    context.save();
    miniGame.draw(context, miniGame.view(game, page.now), { ...page, you, positions: spotsFor(slots), players: view.players, secret: you === undefined ? undefined : miniGame.secret?.(game, you, page.now) });
    context.restore();
};

// Ready Screen, Name, Rule, Mouse Panel, Player Cards Turning Green
const drawReady = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, you?: number) => {
    const miniGame = miniGameOf(view.gameId);
    const since = view.endsAt - readyFor;
    const rule = fitText(context, miniGame.rule, boardWidth - edge * 2 - readyInside * 2, sizes.title);
    // A Rule Naming Right Click Already Explains It
    const pointing = miniGame.click ? "Your mouse is your pointer, left click counts" : "Your mouse is your pointer";
    const mouse = miniGame.mouse === "point" ? pointing : /right click/i.test(miniGame.rule) ? "Your mouse steers your runner" : "Your mouse steers your runner, right click dashes";
    const twist = view.twist && twistTexts[view.twist];
    const doubled = !view.only && (view.number === view.total || Boolean(twist));
    // Explanation On A Glass Panel Under A Shadow
    const width = readyInside * 2 + Math.max(textWidth(context, miniGame.title, sizes.display, 700), textWidth(context, rule, sizes.title), textWidth(context, mouse, sizes.body));
    context.globalAlpha = ease((page.now - since) / fadeFor);
    drawBoxes(context, [{ x: (boardWidth - width) / 2, y: readyTop, width, height: (doubled ? 636 : 566) - readyTop, radius: radii.panel }]);
    drawText(context, miniGame.title, boardWidth / 2, 360, { size: sizes.display, weight: 700, align: "center" });
    drawText(context, rule, boardWidth / 2, 450, { size: sizes.title, colour: colours.textSoft, align: "center" });
    drawText(context, mouse, boardWidth / 2, 520, { size: sizes.body, align: "center" });
    if (doubled) drawText(context, twist ? `Surprise Round: ${twist.title}, ${twist.about.toLowerCase()}` : "This one counts double", boardWidth / 2, 590, { size: sizes.title, weight: 700, colour: colours.accent, align: "center" });
    context.globalAlpha = 1;
    const cards = view.players
        .filter((player) => !player.watching && !player.gone)
        .map((player) => {
            const ready = view.ready.includes(player.slot);
            return { slot: player.slot, value: ready ? "Ready" : "Waiting", colour: ready ? colours.good : colours.textSoft, scored: ready, since };
        });
    drawResultCards(context, cards, { ...page, players: view.players });
    const me = view.players.find((player) => player.slot === you);
    const notice = !me || me.watching ? { text: watchText(me), soft: true } : view.ready.includes(me.slot) ? { text: "Waiting for the others", soft: true } : { text: "Click when you are ready" };
    drawHud(context, { title: miniGame.title, progress: progressOf(view), endsAt: view.endsAt, now: page.now, scores: scoresOf(standingsOf(view), (player) => totalOf(view, player)), you, notice });
};

// Everyone Clicks When Back, However Long It Takes
const drawPaused = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, you?: number) => {
    drawText(context, "Paused", boardWidth / 2, 360, { size: sizes.display, weight: 700, align: "center" });
    drawText(context, "The scores are kept, the game goes on once everyone is back", boardWidth / 2, 450, { size: sizes.title, weight: 700, align: "center" });
    const cards = view.players
        .filter((player) => !player.watching && !player.gone)
        .map((player) => {
            const ready = view.ready.includes(player.slot);
            return { slot: player.slot, value: ready ? "Back" : "Waiting", colour: ready ? colours.good : colours.textSoft, scored: ready, since: 0 };
        });
    drawResultCards(context, cards, { ...page, players: view.players });
    const notice = you !== undefined && view.ready.includes(you) ? { text: "Waiting for the others", soft: true } : { text: "Click when you are back" };
    drawHud(context, { progress: progressOf(view), now: page.now, scores: scoresOf(standingsOf(view), (player) => totalOf(view, player)), you, notice });
};

// The Winner Jumps On Screen, Rays Turning Behind, Paper Flying
const drawWinner = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, age: number) => {
    const winners = view.results!.rows.filter((row) => row.place === 1);
    const tints = winners.map((row) => lookOf(row.slot).colour);
    const middle = 500;
    context.save();
    context.globalAlpha = 0.28 * ease(age / fadeFor);
    drawRays(context, boardWidth / 2, middle, tints[0] ?? colours.accent, page.now);
    context.restore();
    const size = winners.length > 3 ? 56 : winners.length > 1 ? 84 : 120;
    const apart = Math.min(size * 3, (boardWidth - edge * 4) / Math.max(1, winners.length));
    const hop = Math.abs(Math.sin(age / 240)) * size * 0.35 * (age > 420 ? 1 : 0);
    winners.forEach((row, place) => {
        const x = boardWidth / 2 + (place - (winners.length - 1) / 2) * apart;
        const grown = size * bounceIn((age - place * 80) / 420);
        if (grown <= 0) return;
        drawGlow(context, x, middle, size * 2.4, tints[place]);
        drawMarkers(context, [{ slot: row.slot, x, y: middle - hop, size: grown }]);
    });
    const names = winners.map((row) => view.players.find((player) => player.slot === row.slot)?.name ?? "").join(" & ");
    const grown = bounceIn((age - 180) / 420);
    if (grown > 0) {
        const title = fitText(context, `${names} ${winners.length > 1 ? "Win" : "Wins"}`, boardWidth - edge * 4, sizes.display, 700);
        drawText(context, title, boardWidth / 2, 250, { size: Math.max(1, sizes.display * 1.2 * grown), weight: 700, align: "center" });
        drawText(context, `${miniGameOf(view.results!.game).title}, ${winners[0]?.result ?? ""}`, boardWidth / 2, 760, { size: Math.max(1, sizes.heading * grown), weight: 700, colour: colours.warning, align: "center" });
    }
    drawConfetti(context, [...tints, ...tints, colours.warning, "#ffffff"], age);
};

// Night Over The Board But Around You And The Others
let night: HTMLCanvasElement | null = null;
const drawNight = (context: CanvasRenderingContext2D, page: DrawPage, you: number | undefined) => {
    const mine = you === undefined ? null : page.positions?.[you];
    if (!mine) return;
    night ??= globalThis.document?.createElement?.("canvas") ?? null;
    const own = night?.getContext("2d");
    if (!night || !own) return;
    // A Quarter The Size, Soft Edges Hide It
    if (night.width !== boardWidth / 4) Object.assign(night, { width: boardWidth / 4, height: boardHeight / 4 });
    own.setTransform(0.25, 0, 0, 0.25, 0, 0);
    own.globalCompositeOperation = "copy";
    own.fillStyle = "rgba(8, 6, 28, 0.94)";
    own.fillRect(0, 0, boardWidth, boardHeight);
    own.globalCompositeOperation = "destination-out";
    for (const [slot, spot] of Object.entries(page.positions ?? {})) {
        if (!spot) continue;
        const reach = Number(slot) === you ? 330 : 90;
        const light = own.createRadialGradient(spot.x, spot.y, reach * 0.35, spot.x, spot.y, reach);
        light.addColorStop(0, "rgba(0, 0, 0, 1)");
        light.addColorStop(1, "rgba(0, 0, 0, 0)");
        own.fillStyle = light;
        own.fillRect(spot.x - reach, spot.y - reach, reach * 2, reach * 2);
    }
    context.drawImage(night, 0, 0, boardWidth, boardHeight);
};

// Default Bot Roams, Clicks And Dashes Occasionally
const wander = ({ now, luck }: BotPage): BotMove => {
    const leg = Math.floor(now / 900);
    return { x: 200 + luck(`x ${leg}`) * 1520, y: 180 + luck(`y ${leg}`) * 720, click: luck(`click ${leg}`) < 0.6, dash: luck(`dash ${leg}`) < 0.1 };
};

// Reads The Choices And The Rule Like A Person
const botReadFor = 1500;

// Every Phase As Painted, Under The Scoreboard
const paint = (context: CanvasRenderingContext2D, view: CursorPartyView, secret: unknown, page: DrawPage, title: string) => {
    const you = page.you ?? page.slot;
    const players = view.players.filter((player) => !player.watching && !player.gone);
    if (view.game) {
        const miniGame = miniGameOf(view.gameId);
        // Board.js Sends No Names, The View Holds Them
        // The Air Floats Behind The Play, Never Over It
        overLayer.draw = () => drawAir(context, view.gameId, page.now);
        miniGame.draw(context, view.game, { ...page, players: view.players, secret });
        overLayer.draw = null;
        if (view.twist === "dark" && view.phase === "play") drawNight(context, page, you);
        const me = view.players.find((player) => player.slot === you);
        const notice = me?.watching ? { text: watchText(me), soft: true, top: miniGame.noticeTop } : view.phase === "warmUp" && view.twist ? { text: `${twistTexts[view.twist].title}, ${twistTexts[view.twist].about.toLowerCase()}`, top: miniGame.noticeTop } : view.phase === "warmUp" && view.number === view.total && !view.only ? { text: "This one counts double", top: miniGame.noticeTop } : null;
        const outs = outsOf(miniGame, view.game, players, page.now);
        drawOuts(context, players, outs, you, page.now, miniGame.noticeTop);
        const scores = scoresOf(players, (player) => miniGame.scoreOf(view.game!, player.slot, page.now)).map((score) => ({ ...score, out: outs.includes(score.slot) }));
        drawHud(context, { title: miniGame.title, progress: progressOf(view), rule: miniGame.rule, endsAt: view.phase === "warmUp" ? view.endsAt : view.game.endsAt, now: page.now, scores, you, notice });
        // 3 2 1 Go, Together On Every Page
        const left = view.endsAt - page.now;
        if (view.phase === "warmUp" && left > 0 && left <= countFrom * 1000) drawCount(context, String(Math.ceil(left / 1000)), Math.ceil(left / 1000) * 1000 - left);
        else if ((view.phase === "warmUp" || view.phase === "play") && left <= 0 && -left < goFor) drawCount(context, "Go", -left);
        return;
    }
    if (view.phase === "board") return drawTrail(context, view, page, title);
    if (view.phase === "ready") rehearse(context, view, page, you);
    drawParty(context, page.now);
    const age = view.phase === "results" ? resultsFor - (view.endsAt - page.now) : Infinity;
    if (view.results && age < winnerFor) {
        drawWinner(context, view, page, age);
        return drawHud(context, { title, progress: progressOf(view), now: page.now, scores: scoresOf(standingsOf(view), (player) => totalOf(view, player)), you });
    }
    drawAir(context, "fruitSlice", page.now);
    if (view.phase === "podium" || view.phase === "awards") drawCelebration(context, page.now);
    if (view.phase === "ready") return drawReady(context, view, page, you);
    if (view.phase === "paused") return drawPaused(context, view, page, you);
    if (view.phase === "choosing" || view.phase === "results") drawLineup(context, view);
    else if (view.phase === "podium") drawPodium(context, view);
    else drawAwards(context, view, page.now);
    const rule = view.phase === "choosing" ? "Everyone picks in turn, each game once" : view.phase === "results" ? "Stars added to the totals" : view.phase === "podium" ? "Final Standings" : "Awards";
    drawHud(context, { title, progress: progressOf(view), rule, endsAt: view.endsAt, now: page.now, scores: scoresOf(standingsOf(view), (player) => totalOf(view, player)), you });
};

// Same Party Either Way, With Or Without A Board
export const partyOf = ({ id, title, board }: { id: string; title: string; board: boolean }) => ({
    id,
    title,
    fewest: 2,
    most: 10,
    lengths: roundChoices.map((each): Choice => ({ id: each, title: each === "all" ? `All ${gamesFor(each)} Rounds` : `${each} Rounds`, about: "" })),
    maps: board ? mapChoices : [],
    lastsFor: (length, players) => `About ${durationText(Math.round(gamesFor(length) * (gameMinutes + (board ? goMinutes * Math.max(players, 2) : 0))) * 60000)}`,

    start: (players, { seed, now, length, map, skip: off = [], only = null, surprises = false, tally = {} }) => {
        const random = seeded(seed);
        // Too Few Left Plays Them All
        const known = miniGames.filter((miniGame) => off.includes(miniGame.id)).map((miniGame) => miniGame.id);
        const skip = miniGames.length - known.length >= fewestGames ? known : [];
        const total = only ? 1 : Math.min(gamesFor(length), miniGames.length - skip.length);
        // Picked Board, Pawns On Start, Specials And Gems From Seed
        const treasure: Treasure | null = board ? newTreasure(map, random, players.map((player) => player.slot), total) : null;
        const state: FreshState = {
            title,
            random,
            effects: [],
            players: players.map((player) => ({ slot: player.slot, name: player.name, score: 0, gained: 0, away: Boolean(player.away), gone: false, watching: false, bot: player.bot })),
            total,
            played: [],
            skip,
            only: miniGames.some((miniGame) => miniGame.id === only) ? only : null,
            surprises: surprises ? seeded(seed ^ 0x5eed) : null,
            twist: null,
            emotes: {},
            tally: tallyFrom(tally),
            awards: [],
            reveal: [],
            history: [],
            pickedAt: {},
            awayTotal: {},
            offer: [],
            chooser: null,
            ready: [],
            votes: { pause: [], end: [] },
            pausing: false,
            ending: false,
            lastOrder: [],
            treasure,
            results: null,
            gameId: null,
            game: null,
            ticks: 0,
            awayTicks: {},
            trail: {},
            shown: {},
            over: false,
        };
        choose(state, now);
        // Practice Goes Straight To Its Ready Screen
        if (state.only) intro(state, state.only, now);
        return state;
    },

    input: (state, slot, message, now) => {
        if (!message) return state;
        if (message.kind === "emote") {
            const last = state.emotes[slot]?.at ?? -Infinity;
            if (!playerOf(state, slot) || playerOf(state, slot)!.gone || !isEmote(message.emote) || now - last < emoteEvery) return state;
            state.emotes[slot] = { emote: message.emote, at: now };
            state.effects.push({ kind: "sound", name: "emote" });
            return state;
        }
        if (message.kind === "vote" && (message.what === "pause" || message.what === "end")) {
            const player = playerOf(state, slot);
            if (!player || player.gone || player.watching || state.ending || state.only || state.phase === "podium" || state.phase === "awards") return state;
            // While Paused The Button Says You Are Back
            if (message.what === "pause" && state.phase === "paused") {
                if (!state.ready.includes(slot)) state.ready.push(slot);
                return state;
            }
            // Everyone Agreed, One Is Enough To Take It Back
            if (message.what === "pause" && state.pausing) state.pausing = false;
            else {
                const votes = state.votes[message.what];
                state.votes[message.what] = votes.includes(slot) ? votes.filter((other) => other !== slot) : [...votes, slot];
                state.effects.push({ kind: "sound", name: "ready" });
                settleVotes(state, now);
            }
            return state;
        }
        if (state.phase === "choosing" && slot === state.chooser && message.kind === "pick" && typeof message.game === "string" && state.offer.includes(message.game)) {
            intro(state, message.game, now);
        } else if ((state.phase === "ready" || state.phase === "paused") && message.kind === "click") {
            // A Click Readies A Player Who Plays, Once
            const player = playerOf(state, slot);
            if (!player || player.gone || player.watching || state.ready.includes(slot)) return state;
            state.ready.push(slot);
            state.effects.push({ kind: "sound", name: "ready", slot });
        } else if (state.phase === "board" && isClick(message)) {
            // A Click Rolls, Then Picks Where To Walk
            if (state.treasure) clickBoard(state.treasure, state.random, state.players, slot, message, now, state.effects);
        } else if (state.phase === "play" && message.kind === "click") miniGameOf(state.gameId).click?.(state.game!, slot, message, now, state.effects);
        return state;
    },

    tick: (state, now, positions = {}, lags = {}) => {
        // Someone Leaving Or Away May Settle A Vote
        if (state.votes.pause.length || state.votes.end.length) settleVotes(state, now);
        // Everyone Is Back, The Away Waited For Too
        if (state.phase === "paused" && state.players.every((player) => player.gone || player.watching || state.ready.includes(player.slot))) resume(state, now);
        if (state.phase === "choosing" && now >= state.endsAt) intro(state, state.offer[0], now);
        else if (state.phase === "ready" && (allReady(state) || now >= state.endsAt)) launch(state, now);
        else if (state.phase === "warmUp" && now >= state.endsAt) state.phase = "play";
        else if (state.phase === "play") {
            const miniGame = miniGameOf(state.gameId);
            // Away Players Sit Out The Running Mini Game
            const away = awayIn(state);
            state.game!.away = away;
            // Every Tick Is The Same Step, So Ticks Add Up Away Time
            state.ticks += 1;
            for (const slot of away) {
                state.awayTicks[slot] = (state.awayTicks[slot] ?? 0) + 1;
                state.awayTotal[slot] = (state.awayTotal[slot] ?? 0) + 1;
            }
            // Object.entries Forgets Key Types, The Kept Ones Are Still Positions
            const present = Object.fromEntries(Object.entries(positions).filter(([slot]) => !away.has(Number(slot)))) as Positions;
            miniGame.tick(state.game!, now, miniGame.level ? levelled(state, now, present, lags) : present, lags, state.effects);
            if (miniGame.done(state.game!, now)) finish(state, now);
        } else if (state.phase === "results" && now >= state.endsAt) afterResults(state, now);
        else if (state.phase === "board") boardTick(state, now);
        else if (state.phase === "podium" && now >= state.endsAt) {
            state.phase = "awards";
            state.endsAt = now + awardsFor(state.reveal.length);
            // Each Award Sounds As It Shows, On Every Page Together
            for (const award of state.reveal) state.effects.push({ kind: "sound", name: "award", at: award.at });
        } else if (state.phase === "awards" && now >= state.endsAt) state.over = true;
        return state;
    },

    view: (state, now) => {
        const miniGame = state.game && state.gameId ? miniGameOf(state.gameId) : null;
        const game = miniGame ? miniGame.view(state.game!, now) : null;
        // Away Fades On Top Of A Game's Marks, Never Unhides
        const own: Marks = (miniGame && miniGame.marks?.(state.game!, now)) ?? {};
        const outs = game && miniGame ? Object.fromEntries(outsOf(miniGame, game, state.players, now).map((slot) => [slot, { ...own[slot], ghost: true, out: true }])) : {};
        const tiny = state.twist === "tiny" && state.phase === "play" ? Object.fromEntries(state.players.map(({ slot }) => [slot, { ...own[slot], ...outs[slot], tiny: true }])) : {};
        const faded = Object.fromEntries(state.players.filter((player) => player.away && !player.gone).map((player) => [player.slot, { ...own[player.slot], ghost: true }]));
        return {
            phase: state.phase,
            endsAt: state.endsAt,
            number: Math.min(state.played.length + 1, state.total),
            total: state.total,
            played: state.played,
            chooser: state.chooser,
            offer: state.phase === "choosing" ? state.offer : [],
            ready: state.ready,
            votes: state.votes,
            voters: votersOf(state).length,
            pausing: state.pausing,
            ending: state.ending,
            skip: state.skip,
            only: state.only,
            twist: state.twist,
            emotes: Object.fromEntries(Object.entries(state.emotes).filter(([, shown]) => shown && now - shown.at < emoteFor)),
            wins: Object.fromEntries(state.players.map(({ slot }) => [slot, state.history.filter((played) => played.rows.some((row) => row.slot === slot && row.place === 1)).length])),
            treasure: state.treasure,
            results: state.results,
            gameId: state.gameId,
            game,
            music: state.phase === "play" && miniGame && game?.music !== false ? miniGame.track : state.phase === "board" && state.treasure ? mapSongs[boardOf(state.treasure.board).look] : state.phase === "podium" || state.phase === "awards" ? "podium" : null,
            marks: state.phase === "board" ? Object.fromEntries(state.players.map(({ slot }) => [slot, { unnamed: true }])) : { ...own, ...outs, ...tiny, ...faded },
            players: state.players.map(({ slot, name, score, gained, away, gone, watching }) => ({ slot, name, score, gained, away, gone, watching })),
            awards: state.phase === "awards" ? state.reveal : [],
        };
    },

    // A Mini Game's Own Secret
    secret: (state, slot, now) => (state.phase === "play" && state.game ? (miniGameOf(state.gameId).secret?.(state.game, slot, now) ?? null) : null),

    control: (view, secret, slot, now) => {
        const player = view.players.find((entry) => entry.slot === slot);
        if (!player || player.watching || player.gone) return none;
        if (view.phase === "ready") return readyPoint;
        if (view.phase === "paused") return boardPoint;
        // Only Whose Go It Is Points, Everyone Sees It
        if (view.phase === "board") return view.treasure?.turn?.go?.slot === slot && (view.treasure.turn.go.stage !== "walk" || view.treasure.turn.go.left > 0) ? boardPoint : none;
        if (!view.game) return none;
        const plain = miniGameOf(view.gameId).control(view.game, slot, now);
        // A Surprise Round Changes Every Runner, Host And Pages Alike
        const faster = view.twist === "speed" ? { speed: (plain.speed ?? runnerSpeed) * turbo } : {};
        const frenzied = view.twist === "dash" ? { dash: { factor: plain.dash?.factor ?? dashFactor, cooldown: frenzyCooldown } } : {};
        const control: Control = { ...plain, ...faster, ...frenzied, capture: true };
        // Nobody Moves Before Go, By Every Page's Own Clock So All Start Together; A Click Still Captures The Mouse
        return view.phase === "warmUp" ? { ...control, frozen: control.frozen || now < view.endsAt } : control;
    },

    bot: (view, secret, page) => {
        const player = view.players.find((entry) => entry.slot === page.slot);
        if (!player || player.watching || player.gone) return null;
        // Fresh Luck Each Mini Game
        const own = { ...page, secret, luck: (key: string | number) => page.luck(`${view.number} ${key}`) };
        const left = view.endsAt - page.now;
        if (view.phase === "choosing") return view.chooser === page.slot && left < chooseFor - botReadFor * (1 + own.luck("choose")) ? { message: { kind: "pick", game: pick(() => own.luck("game"), view.offer) } } : null;
        if (view.phase === "ready") return { click: !view.ready.includes(page.slot) && left < readyFor - botReadFor * (1 + own.luck("ready")) };
        if (view.phase === "paused") return { click: !view.ready.includes(page.slot) };
        if (view.phase === "board") return view.treasure ? botGo(view.treasure, view.players, own) : null;
        if (view.phase !== "play" || !view.game) return null;
        const miniGame = miniGameOf(view.gameId);
        return miniGame.bot ? miniGame.bot(view.game, own) : wander(own);
    },

    panel: (view, secret, slot, now = view.endsAt) => {
        if (view.phase === "results" && now < view.endsAt - resultsFor + winnerFor) return null;
        if (view.phase === "results" && view.results) {
            const nameOf = (rowSlot: number) => view.players.find((player) => player.slot === rowSlot);
            return {
                title: `${miniGameOf(view.results.game).title} Results`,
                text: view.results.doubled ? "This one counted double" : null,
                columns: ["Result", "Stars", "Total"],
                items: view.results.rows.map((row) => ({ id: `row${row.slot}`, label: `${ordinal(row.place)}  ${nameOf(row.slot)?.name ?? ""}`, cells: [row.result, `+${nameOf(row.slot)?.gained ?? 0}`, String(nameOf(row.slot)?.score ?? 0)], slot: row.slot, ...(row.place === 1 ? { state: "win" } : {}) })),
                endsAt: view.endsAt,
            };
        }
        if (view.phase !== "choosing") return null;
        const mine = slot === view.chooser;
        const chooser = view.players.find((player) => player.slot === view.chooser);
        return {
            title: mine ? "Pick the Next Game" : chooser ? `${chooser.name} is Choosing` : "Picking the Next Game",
            text: `Mini Game ${view.number} of ${view.total}`,
            items: view.offer.map((id) => ({ id, label: miniGameOf(id).title, detail: miniGameOf(id).blurb, ...(mine ? { message: { kind: "pick", game: id } } : {}) })),
            endsAt: view.endsAt,
        };
    },

    draw: (context, view, secret, page) => {
        paint(context, view, secret, page, title);
        if (!view.only) drawRounds(context, view);
        for (const [slot, shown] of Object.entries(view.emotes)) {
            const pill = pillsAt.get(Number(slot));
            if (pill && shown) drawEmote(context, shown.emote, pill.x + pill.width / 2, pill.y - 44, 52, page.now - shown.at);
        }
        if (view.phase === "podium" || view.phase === "awards") return;
        drawVotes(context, view);
        drawScoreboard(context, view, page, (player) => rankOf(view.treasure, player));
    },

    join: (state, player) => {
        const fresh = { slot: player.slot, name: player.name, score: 0, gained: 0, away: false, gone: false, watching: true };
        const known = state.players.findIndex((entry) => entry.slot === player.slot);
        if (known < 0) state.players.push(fresh);
        else if (state.players[known].gone && player.returning) {
            // All Is Kept, Only A Running Game Is Missed
            const was = state.players[known];
            const back = was.back || !was.watching;
            state.players[known] = { ...was, name: player.name, gone: false, away: false, watching: state.game !== null || !back, back };
            // A Turn They Missed Still Comes
            const turn = state.phase === "board" ? state.treasure?.turn : null;
            if (turn && back && turn.endsAt === null && turn.go?.slot !== player.slot && !turn.next.includes(player.slot) && !turn.moves.some((move) => move.slot === player.slot)) turn.next.push(player.slot);
        } else if (state.players[known].gone) {
            // Someone Else In The Seat Starts With Nothing
            state.players[known] = fresh;
            forget(state, player.slot);
        }
        return state;
    },

    leave: (state, slot, now) => {
        const player = playerOf(state, slot);
        if (player) player.gone = true;
        passChoice(state, slot, now);
        if (state.game) state.game.slots = state.game.slots.filter((other) => other !== slot);
        return state;
    },

    away: (state, slot, away, now) => {
        const player = playerOf(state, slot);
        if (player) player.away = Boolean(away);
        if (away) passChoice(state, slot, now);
        return state;
    },

    over: (state) => state.over,

    force,
}) satisfies GameModule<CursorPartyState, CursorPartyView, unknown>;

export default partyOf({ id: "cursorParty", title: "Cursor Party", board: false });

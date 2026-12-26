import type { BotMove, BotPage, Choice, Control, DrawPage, Effect, GameModule, Lags, Likes, Mark, Marks, MiniGame, MiniGameState, Point, Position, Positions, Random, Seat, Standing } from "../Contract.ts";
import { behindHost } from "../Lag.ts";
import { countdown } from "../Rounds.ts";
import { isClick } from "../Contract.ts";
import { claimed, crown, drawBumped, drawMarker, drawMarkers, lookOf, placementPoints, standingsText } from "../Players.ts";
import { pick, seeded, shuffle } from "../Random.ts";
import { runnerDrawn, runnerRadius, runnerSpeed } from "../Runner.ts";
import { type TeamGame, type Teams, both, drawTeams, squads } from "../Teams.ts";
import { alphas, boardHeight, boardWidth, cardsTop, colours, countText, depths, drawBoxes, drawCountdown, drawCross, drawGlow, drawHud, drawNotice, drawPicture, drawPlate, drawResultCards, drawRim, drawShadows, drawStamp, drawText, durationText, ease, edge, fadeFor, fadeNotice, fitText, gap, glideOf, hudHeight, leaveFor, markers, named, newsOutFor, noticeLog, overLayer, padding, pillHeight, pillsAt, pointerSize, popFor, radii, shownFor, sizes, stampFor, tagHeight, textWidth, tileGap } from "../Theme.ts";
import { bounceIn, drawAir, drawConfetti, drawEmote, drawRays, emoteFor, emotes, readyBits } from "../Toon.ts";
import { awardsFor, awardsShownFor, drawAwards, floor, ordinal, partyAwards, pickAwards, winnerOf } from "./Awards.ts";
import type { Played } from "./Awards.ts";
import { type News, drawNews, drawScoreboard, drawVotes, newsFor, rankedBy, scoresOf, statusOf } from "./Scoreboard.ts";
import { drawTrail } from "../TreasureTrail/Draw.ts";
import { duelSound } from "../TreasureTrail/Duel.ts";
import { boardOf, mapChoices, mapFor } from "../TreasureTrail/Map.ts";
import { disc } from "../Scenery.ts";
import { focus, focusOn } from "../Toy/Focus.ts";
import { drawPoof, readySmoke } from "../Toy/Smoke.ts";
import { comingAs, hasToys } from "../Toy/Toys.ts";
import { type Weather, weatherOf } from "../Toy/Weather.ts";
import { drawCelebration, drawParty, drawStep } from "./PartyScenery.ts";
import { botGo, clickBoard, dropKey, newTreasure, openedAhead, openTurn, shownOf, turnTick, waitsUntil } from "../TreasureTrail/Turn.ts";
import type { Treasure } from "../TreasureTrail/Turn.ts";
import { type Luck, type Lucky, drawLucky, isTurbo, newLuck, tickLuck, turboFactor } from "./Lucky.ts";
import { type Snowball, drawSnow, readySnow, throwEvery, throwSnow, tickSnow } from "./Snowballs.ts";
import { type Twist, twistFor, twisted, twistTexts } from "./Twists.ts";
import BalloonBash from "../MiniGames/BalloonBash.ts";
import BeatDrop from "../MiniGames/BeatDrop.ts";
import BigFish from "../MiniGames/BigFish.ts";
import BlendIn from "../MiniGames/BlendIn.ts";
import BlindAuction from "../MiniGames/BlindAuction.ts";
import BlindStop from "../MiniGames/BlindStop.ts";
import BossBattle from "../MiniGames/BossBattle.ts";
import Broadside from "../MiniGames/Broadside.ts";
import CashOut from "../MiniGames/CashOut.ts";
import CaveFlight from "../MiniGames/CaveFlight.ts";
import ChainReaction from "../MiniGames/ChainReaction.ts";
import CoinRush from "../MiniGames/CoinRush.ts";
import ColorCall from "../MiniGames/ColorCall.ts";
import CupShuffle from "../MiniGames/CupShuffle.ts";
import CursorTag from "../MiniGames/CursorTag.ts";
import DontSpill from "../MiniGames/DontSpill.ts";
import DrawAndGuess from "../MiniGames/DrawAndGuess.ts";
import DuckLine from "../MiniGames/DuckLine.ts";
import FairShare from "../MiniGames/FairShare.ts";
import FoodFight from "../MiniGames/FoodFight.ts";
import FruitSlice from "../MiniGames/FruitSlice.ts";
import GemHeist from "../MiniGames/GemHeist.ts";
import GhostMunch from "../MiniGames/GhostMunch.ts";
import GlassBridge from "../MiniGames/GlassBridge.ts";
import GoldenGoal from "../MiniGames/GoldenGoal.ts";
import GoneFishing from "../MiniGames/GoneFishing.ts";
import GreatMinds from "../MiniGames/GreatMinds.ts";
import HeadCount from "../MiniGames/HeadCount.ts";
import HighTide from "../MiniGames/HighTide.ts";
import Hoops from "../MiniGames/Hoops.ts";
import HotPotato from "../MiniGames/HotPotato.ts";
import Jaywalk from "../MiniGames/Jaywalk.ts";
import JellyPop from "../MiniGames/JellyPop.ts";
import KeepyUppy from "../MiniGames/KeepyUppy.ts";
import KingOfTheHill from "../MiniGames/KingOfTheHill.ts";
import LapDash from "../MiniGames/LapDash.ts";
import LightTrails from "../MiniGames/LightTrails.ts";
import LoneWolf from "../MiniGames/LoneWolf.ts";
import MazeRace from "../MiniGames/MazeRace.ts";
import MemoryLights from "../MiniGames/MemoryLights.ts";
import MeteorShower from "../MiniGames/MeteorShower.ts";
import MidnightSnack from "../MiniGames/MidnightSnack.ts";
import MineSweep from "../MiniGames/MineSweep.ts";
import MiniGolf from "../MiniGames/MiniGolf.ts";
import MusicalChairs from "../MiniGames/MusicalChairs.ts";
import NumberRush from "../MiniGames/NumberRush.ts";
import OddOneOut from "../MiniGames/OddOneOut.ts";
import OrderUp from "../MiniGames/OrderUp.ts";
import PaintGrab from "../MiniGames/PaintGrab.ts";
import PairUp from "../MiniGames/PairUp.ts";
import PipeRush from "../MiniGames/PipeRush.ts";
import Plinko from "../MiniGames/Plinko.ts";
import QuickDraw from "../MiniGames/QuickDraw.ts";
import RockPaperScissors from "../MiniGames/RockPaperScissors.ts";
import SafeCracker from "../MiniGames/SafeCracker.ts";
import Sheepdog from "../MiniGames/Sheepdog.ts";
import ShortFuse from "../MiniGames/ShortFuse.ts";
import SketchIt from "../MiniGames/SketchIt.ts";
import Slalom from "../MiniGames/Slalom.ts";
import SlideShot from "../MiniGames/SlideShot.ts";
import SpinJump from "../MiniGames/SpinJump.ts";
import SpotTheDifference from "../MiniGames/SpotTheDifference.ts";
import Statues from "../MiniGames/Statues.ts";
import SteadyHand from "../MiniGames/SteadyHand.ts";
import SumoRing from "../MiniGames/SumoRing.ts";
import SwitchTrack from "../MiniGames/SwitchTrack.ts";
import TargetRush from "../MiniGames/TargetRush.ts";
import ThinIce from "../MiniGames/ThinIce.ts";
import Timber from "../MiniGames/Timber.ts";
import TowerStack from "../MiniGames/TowerStack.ts";
import TreasureDig from "../MiniGames/TreasureDig.ts";
import TugOfWar from "../MiniGames/TugOfWar.ts";
import Untangle from "../MiniGames/Untangle.ts";
import WallBall from "../MiniGames/WallBall.ts";
import WindShot from "../MiniGames/WindShot.ts";
import WordTrap from "../MiniGames/WordTrap.ts";

type CursorPartyPhase = "choosing" | "ready" | "warmUp" | "play" | "results" | "board" | "paused" | "podium" | "awards";

type Vote = "pause" | "end";

export interface CursorPartyPlayer {
    slot: number;
    name: string;
    score: number;
    gained: number;
    away: boolean;
    lost: boolean;
    gone: boolean;
    watching: boolean;
    back?: boolean;
    bot?: boolean;
}

interface CursorPartyResults {
    game: string;
    doubled: boolean;
    notes: string[];
    rows: { slot: number; place: number; result: string; score: number }[];
}

export interface CursorPartyAward {
    title: string;
    slot: number;
    name: string;
    text: string;
    line: string;
    at: number;
}

type MiniView = { endsAt: number | null; music?: boolean };

type PartyMiniGame = MiniGame<MiniGameState, MiniView>;

export interface CursorPartyState {
    title: string;
    random: Random;
    effects: Effect[];
    players: CursorPartyPlayer[];
    total: number;
    played: string[];
    tally: { [game: string]: number };
    likes: Likes;
    awards: CursorPartyAward[];
    reveal: CursorPartyAward[];
    history: Played[];
    pickedAt: { [slot: number]: number | undefined };
    awayTotal: { [slot: number]: number | undefined };
    offer: string[];
    picked: { game: string; over: string } | null;
    chooser: number | null;
    ready: number[];
    votes: { [vote in Vote]: number[] };
    pausing: boolean;
    ending: boolean;
    skip: string[];
    only: string | null;
    surprises: Random | null;
    twist: Twist | null;
    luckRandom: Random;
    luck: Luck | null;
    squads: TeamGame;
    crown: number | null;
    snow: Snowball[];
    goldenAt: number | null;
    emotes: { [slot: number]: { emote: number; at: number } | undefined };
    news: News[];
    lastOrder: number[];
    treasure: Treasure | null;
    results: CursorPartyResults | null;
    gameId: string | null;
    weather?: Weather | null;
    coming: { seed: number; view: MiniView } | null;
    game: MiniGameState | null;
    ticks: number;
    awayTicks: { [slot: number]: number };
    trail: { [slot: number]: (Position & { at: number })[] | undefined };
    shown: { [slot: number]: Point | undefined };
    over: boolean;
    phase: CursorPartyPhase;
    endsAt: number;
}

const keptFields = ["players", "total", "played", "awards", "history", "pickedAt", "awayTotal", "ending", "skip", "crown", "lastOrder", "treasure", "results"] as const;

type Kept = Pick<CursorPartyState, (typeof keptFields)[number]> & { surprises: boolean };

type FreshState = Omit<CursorPartyState, "phase" | "endsAt"> & Partial<Pick<CursorPartyState, "phase" | "endsAt">>;

export interface CursorPartyView {
    phase: CursorPartyPhase;
    endsAt: number;
    number: number;
    total: number;
    played: string[];
    chooser: number | null;
    offer: string[];
    picked: { game: string; over: string } | null;
    ready: number[];
    votes: { [vote in Vote]: number[] };
    voters: number;
    pausing: boolean;
    ending: boolean;
    skip: string[];
    only: string | null;
    twist: Twist | null;
    teams: Teams | null;
    crown: number | null;
    snow: Snowball[];
    goldenAt: number | null;
    lucky: Lucky | null;
    emotes: { [slot: number]: { emote: number; at: number } | undefined };
    news: News[];
    wins: { [slot: number]: number | undefined };
    treasure: Treasure | null;
    results: CursorPartyResults | null;
    gameId: string | null;
    weather?: Weather | null;
    coming: MiniView | null;
    game: MiniView | null;
    music: string | null;
    marks: Marks;
    players: CursorPartyPlayer[];
    awards: CursorPartyAward[];
}

export const miniGames = [TargetRush, CursorTag, MazeRace, KingOfTheHill, PaintGrab, CashOut, MeteorShower, LightTrails, SumoRing, MusicalChairs, ColorCall, CoinRush, SteadyHand, QuickDraw, MemoryLights, OddOneOut, GemHeist, TreasureDig, Statues, WordTrap, BlindStop, CupShuffle, TowerStack, SpinJump, Slalom, LoneWolf, PairUp, LapDash, BlendIn, Jaywalk, WallBall, SlideShot, SketchIt, CaveFlight, ThinIce, BeatDrop, PipeRush, Sheepdog, FairShare, FoodFight, FruitSlice, GoldenGoal, Hoops, ShortFuse, ChainReaction, GlassBridge, OrderUp, HeadCount, DrawAndGuess, TugOfWar, RockPaperScissors, MiniGolf, DuckLine, HotPotato, BigFish, Timber, GhostMunch, MineSweep, Broadside, GreatMinds, HighTide, GoneFishing, MidnightSnack, JellyPop, BalloonBash, Plinko, DontSpill, SwitchTrack, SpotTheDifference, NumberRush, WindShot, KeepyUppy, Untangle, SafeCracker, BlindAuction, BossBattle];

const gamesFor = (length: string | undefined): number => Number(length) || 8;
const roundChoices = ["5", "10", "15", "20", "30", "50"];

const gameMinutes = 1.4;
const goMinutes = 0.2;
export const chooseFor = 8000;
export const readyFor = 12000;
export const warmUpFor = 4000;
export const podiumFor = 10000;
export const winnerFor = 2000;
export const resultsFor = 5000 + winnerFor;
export const passedFor = 5000;

const awayShare = 0.25;

const levelMost = 100;
const none: Control = { mode: "none" };

const fewestGames = 5;
export const goldenFor = 8000;
const goldenNoticeFor = 2600;
export const boss = BossBattle.id;
const emoteEvery = 600;
const isEmote = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < emotes.length;

const boardPoint: Control = { mode: "point" };
const readyPoint: Control = { mode: "point", capture: true };

const miniGameOf = (id: string | null) => miniGames.find((miniGame) => miniGame.id === id) as unknown as PartyMiniGame;
const playerOf = (state: CursorPartyState, slot: number) => state.players.find((player) => player.slot === slot);

const spotsFor = (slots: number[], seed = 0) =>
    Object.fromEntries(
        shuffle(seeded(seed + 1), slots).map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(960 + Math.cos(angle) * 760), y: Math.round(576 + Math.sin(angle) * 400) }];
        }),
    );

const snapRunners = (state: Pick<CursorPartyState, "game" | "effects">) => {
    for (const [slot, spot] of Object.entries(state.game!.starts ?? {})) state.effects.push({ slot: Number(slot), kind: "snap", x: spot.x, y: spot.y });
};

const rankOf = (treasure: Pick<Treasure, "held"> | null, player: CursorPartyPlayer) => (treasure?.held[player.slot] ?? 0) * 1000 + player.score;

const plays = (player: CursorPartyPlayer) => !player.gone && !player.watching;

const chooserOf = (state: FreshState) => {
    const here = state.players.filter(plays);
    const awake = here.filter((player) => !player.away);
    const candidates = shuffle(state.random, awake.length ? awake : here);
    const lastPick = (player: CursorPartyPlayer) => state.pickedAt[player.slot] ?? -1;
    return candidates.sort((one, other) => lastPick(one) - lastPick(other))[0]?.slot ?? null;
};

const slotsIn = ({ players }: Pick<CursorPartyState, "players">) => players.filter(plays).map((player) => player.slot);

const intro = (state: FreshState, id: string, now: number) => {
    const scores = state.players.filter(plays).map((player) => player.score);
    const lowest = scores.length ? Math.min(...scores) : 0;
    for (const player of state.players.filter((entry) => entry.watching && !entry.gone)) {
        player.watching = false;
        player.score = Math.max(player.score, lowest);
        if (state.treasure) state.treasure.pawns[player.slot] ??= boardOf(state.treasure.board).start;
    }
    count(state, [id]);
    const middle = state.played.length > 0 && state.played.length < state.total - 1;
    const playing = state.players.filter((player) => plays(player) && !player.away).map((player) => player.slot);
    state.twist = state.surprises && middle && !state.twist && id !== boss ? twistFor(state.surprises, miniGameOf(id), playing.length) : null;
    if (state.twist === "teams") {
        state.squads.slots = playing;
        drawTeams(state.squads);
    }
    state.phase = "ready";
    state.gameId = id;
    state.endsAt = now + readyFor;
    const seed = Math.floor(state.random() * 2 ** 32);
    const [miniGame, slots] = [miniGameOf(id), slotsIn(state)];
    state.weather = state.twist === "dark" ? null : weatherOf(id, seed);
    state.coming = { seed, view: miniGame.view(miniGame.start(slots, seeded(seed), state.endsAt + warmUpFor, spotsFor(slots, seed), awayIn(state)), now) };
    state.ready = [];
    state.offer = [];
    state.picked = null;
    if (state.chooser !== null) state.pickedAt[state.chooser] = state.played.length;
    state.chooser = null;
};

const votersOf = (state: CursorPartyState) => state.players.filter((player) => plays(player) && !player.away && !player.bot);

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
    const started = state.phase === "ready" || state.phase === "warmUp" || state.phase === "play" || !state.played.length;
    state.ending = true;
    state.pausing = false;
    state.total = state.played.length + (started ? 1 : 0);
    if (state.treasure) state.treasure.rounds = state.total;
};

const carryOut = (state: CursorPartyState, now: number) => {
    if (state.phase === "choosing" && (state.pausing || state.played.length >= state.total)) nextOrEnd(state, now);
    if (state.phase === "paused" && state.ending) resume(state, now);
};

const resume = (state: CursorPartyState, now: number) => {
    state.ready = [];
    state.pausing = false;
    state.votes.pause = [];
    state.effects.push({ kind: "sound", name: "ready" }, { kind: "note", text: "Went On After The Pause" });
    nextOrEnd(state, now);
};

const force = (state: CursorPartyState, what: Vote, now: number) => {
    if (state.ending || state.only || state.phase === "podium" || state.phase === "awards") return;
    state.effects.push({ kind: "note", text: `The Owner Forced ${what === "end" ? "The End" : state.phase === "paused" ? "The Pause To End" : state.pausing ? "No Pause After All" : "A Pause"}` });
    if (what === "pause" && state.phase === "paused") return resume(state, now);
    if (what === "pause" && state.pausing) state.pausing = false;
    else agree(state, what);
    carryOut(state, now);
};

const allReady = (state: CursorPartyState) => state.players.every((player) => !plays(player) || player.away || state.ready.includes(player.slot));

const awayIn = (state: FreshState) => new Set(state.players.filter((player) => player.away).map((player) => player.slot));

const launch = (state: CursorPartyState, now: number) => {
    const id = state.gameId!;
    const slots = slotsIn(state);
    state.phase = "warmUp";
    state.endsAt = now + warmUpFor;
    state.game = miniGameOf(id).start(slots, seeded(state.coming!.seed), state.endsAt, spotsFor(slots, state.coming!.seed), awayIn(state));
    state.coming = null;
    state.luck = newLuck(state.luckRandom, state.endsAt);
    state.snow = [];
    state.goldenAt = miniGameOf(id).golden ? miniGameOf(id).view(state.game, state.endsAt).endsAt! - goldenFor : null;
    if (state.goldenAt) state.effects.push({ kind: "sound", name: "gold", at: state.goldenAt });
    state.ticks = 0;
    state.awayTicks = {};
    state.trail = {};
    state.shown = {};
    snapRunners(state);
    countdown(state.endsAt, state.effects);
    state.effects.push({ kind: "note", text: `Started ${miniGameOf(id).title}, Mini Game ${state.played.length + 1} Of ${state.total}` });
};

const count = (state: FreshState, ids: readonly string[]) => {
    if (state.only) return;
    for (const id of ids) state.tally[id] += 1;
    state.effects.push({ kind: "tally", tally: { ...state.tally } });
};

const offerOf = (state: FreshState): string[] => {
    const left = miniGames.filter((miniGame) => miniGame.id !== boss && !state.played.includes(miniGame.id) && !state.skip.includes(miniGame.id));
    const stepOf = (id: string) => {
        const [likes, dislikes] = state.likes[id] ?? [0, 0];
        return 4 ** ((dislikes - likes) / (likes + dislikes + 2));
    };
    const seen = ({ id }: { id: string }) => Math.floor(state.tally[id] * stepOf(id));
    const least = Math.min(...left.map(seen));
    for (const id in state.tally) state.tally[id] = Math.max(0, state.tally[id] - least / stepOf(id));
    const [first, ...rest] = shuffle(state.random, left).sort((one, other) => seen(one) - seen(other));
    const second = rest.find((miniGame) => miniGame.mouse !== first.mouse && seen(miniGame) <= seen(rest[0]) + 1) ?? rest[0];
    return second ? [first.id, second.id] : [first.id];
};

const choose: (state: FreshState, now: number) => asserts state is CursorPartyState = (state, now) => {
    if (!state.only && state.total >= fewestGames && state.played.length === Math.floor(state.total / 2) && !state.played.includes(boss) && !state.skip.includes(boss)) {
        state.effects.push({ kind: "sound", name: "boom" });
        return intro(state, boss, now);
    }
    state.phase = "choosing";
    state.offer = offerOf(state);
    count(state, state.offer);
    state.chooser = chooserOf(state);
    callChooser(state);
    state.endsAt = now + chooseFor;
};

const callChooser = ({ chooser, effects }: FreshState) => {
    if (chooser !== null) effects.push({ kind: "sound", name: "turn", slot: chooser });
};

const tell = (state: CursorPartyState, slot: number, kind: News["kind"], now: number) => {
    state.news = [...state.news.filter((news) => news.slot !== slot && now - news.at < newsFor), { slot, kind, at: Math.round(now) }];
    state.effects.push({ kind: "sound", name: kind === "left" || kind === "lost" ? "leave" : "join" });
};

const passChoice = (state: CursorPartyState, slot: number, now: number) => {
    if (state.phase !== "choosing" || state.chooser !== slot) return;
    state.chooser = chooserOf(state);
    callChooser(state);
    state.endsAt = Math.max(state.endsAt, now + passedFor);
};

const trailShare = 3;

const listed = new Intl.ListFormat("en-GB");

const teamed = (state: CursorPartyState, standings: Standing[]): { teams: Standing[]; text: string | null } => {
    if (state.twist !== "teams") return { teams: standings, text: null };
    const points = placementPoints(standings);
    const averages = both.map((team) => {
        const here = state.squads.teams[team].filter((slot) => points[slot] !== undefined);
        return here.reduce((sum, slot) => sum + points[slot], 0) / Math.max(1, here.length);
    });
    const inFront = both.map((team) => Math.max(...state.squads.teams[team].map((slot) => points[slot] ?? 0)));
    const lead = Math.sign(averages[0] - averages[1]) || Math.sign(inFront[0] - inFront[1]);
    const winner = lead > 0 ? 0 : 1;
    return {
        teams: standings.map((standing) => (standing.score === -Infinity ? standing : { ...standing, score: points[standing.slot] + (lead !== 0 && state.squads.teams[winner].includes(standing.slot) ? standings.length : 0) })),
        text: lead ? `${squads[winner].name} beat ${squads[1 - winner].name}` : `${squads[0].name} and ${squads[1].name} drew`,
    };
};

const finish = (state: CursorPartyState, now: number) => {
    const miniGame = miniGameOf(state.gameId);
    const satOut = (slot: number) => (state.awayTicks[slot] ?? 0) > state.ticks * awayShare;
    const standings = miniGame
        .standings(state.game!)
        .filter((standing) => !playerOf(state, standing.slot)?.gone)
        .map((standing) => (satOut(standing.slot) ? { ...standing, score: -Infinity } : standing));
    const { teams, text } = teamed(state, standings);
    const points = placementPoints(teams);
    const factor = !state.only && (state.played.length === state.total - 1 || state.twist === "double") ? 2 : 1;
    const bonus = miniGame.bonus?.(state.game!) ?? 0;
    const king = teams.find((standing) => standing.slot === state.crown && standing.score > -Infinity);
    const beaten = king ? teams.filter((standing) => standing.score > king.score).map((standing) => standing.slot) : [];
    for (const player of state.players) {
        player.gained = Math.floor(((points[player.slot] ?? 0) * factor) / (state.treasure ? trailShare : 1)) + (player.slot in points && !satOut(player.slot) ? bonus : 0) + Number(beaten.includes(player.slot));
        player.score += player.gained;
    }
    const rows = teams.map((standing, index) => ({ slot: standing.slot, score: standings[index].score, place: 1 + teams.filter((other) => other.score > standing.score).length })).sort((first, second) => first.place - second.place || first.slot - second.slot);
    const firsts = rows.filter((row) => row.place === 1);
    const beat = beaten.length === 1 ? named(beaten[0], playerOf(state, beaten[0])!.name) : countText(beaten.length, "player");
    const notes = [text, bonus && `Golem Beaten: ${countText(bonus, "Star")} for everyone`, factor === 2 && "Stars counted double", beaten.length && `Crown Beaten: 1 Star for ${beat}`].filter((note) => typeof note === "string");
    state.crown = firsts.length === 1 && rows.length > 1 ? firsts[0].slot : null;
    state.results = { game: state.gameId!, doubled: factor === 2, notes, rows: rows.map((row) => ({ ...row, result: miniGame.resultOf(state.game!, row.slot) })) };
    state.history.push({ game: state.gameId!, rows: rows.map((row) => ({ ...row, gained: playerOf(state, row.slot)?.gained ?? 0 })) });
    const award = miniGame.award(state.game!);
    const playing = (slot: number) => playerOf(state, slot) && !playerOf(state, slot)!.gone && !satOut(slot);
    const winner = award && winnerOf(state.random, award.lowest, award.entries.filter((entry) => playing(entry.slot)));
    if (winner) state.awards.push({ title: award.title, slot: winner.slot, name: playerOf(state, winner.slot)!.name, text: winner.text, line: pick(state.random, award.lines), at: 0 });
    state.effects.push({ kind: "note", text: `Finished ${miniGame.title}, ${state.results.rows.map((row) => `${playerOf(state, row.slot)!.name} ${ordinal(row.place)}`).join(", ")}${factor === 2 ? ", Double Stars" : ""}` });
    state.played.push(state.gameId!);
    state.gameId = null;
    state.game = null;
    state.luck = null;
    state.snow = [];
    state.phase = "results";
    state.endsAt = now + resultsFor;
    state.effects.push({ kind: "sound", name: "cheer" });
};

const levelled = (state: CursorPartyState, now: number, positions: Positions, lags: Lags): Positions => {
    const slots = Object.keys(positions).map(Number);
    for (const slot of Object.keys(state.trail).map(Number)) {
        if (positions[slot]) continue;
        delete state.trail[slot];
        delete state.shown[slot];
    }
    const behind = (slot: number) => behindHost(lags, slot, levelMost);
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

const afterResults = (state: CursorPartyState, now: number) => {
    const results = state.results;
    state.results = null;
    for (const player of state.players) if (player.back && !player.gone) Object.assign(player, { watching: false, back: false });
    if (!state.treasure || !results) return nextOrEnd(state, now);
    const places = [...new Set(results.rows.map((row) => row.place))].sort((first, second) => first - second);
    const order = places.flatMap((place) => shuffle(state.random, results.rows.filter((row) => row.place === place).map((row) => row.slot)).sort((one, other) => state.lastOrder.indexOf(other) - state.lastOrder.indexOf(one)));
    order.push(...state.players.map((player) => player.slot).filter((slot) => !order.includes(slot)));
    state.lastOrder = order;
    const winners = results.rows.filter((row) => row.place === 1).map((row) => row.slot);
    openTurn(state.treasure, state.random, state.players, order, winners, now, state.effects);
    state.phase = "board";
    boardTick(state, now);
};

const forget = (state: CursorPartyState, slot: number) => {
    delete state.pickedAt[slot];
    delete state.awayTotal[slot];
    state.history = state.history.map((played) => ({ ...played, rows: played.rows.filter((row) => row.slot !== slot) }));
    if (state.results) state.results = { ...state.results, rows: state.results.rows.filter((row) => row.slot !== slot) };
    if (state.crown === slot) state.crown = null;
    const treasure = state.treasure;
    if (!treasure) return;
    const pawn = treasure.pawns[slot] ?? boardOf(treasure.board).start;
    delete treasure.pawns[slot];
    delete treasure.held[slot];
    delete treasure.bags[slot];
    delete treasure.hearts[slot];
    for (const list of ["shields", "mirrors", "slowed"] as const) treasure[list] = treasure[list].filter((other) => other !== slot);
    for (const laid of ["traps", "mines", "bananas"] as const) treasure[laid] = Object.fromEntries(Object.entries(treasure[laid]).filter(([, owner]) => owner !== slot));
    if (treasure.chest?.holder === slot) dropKey(treasure, slot, pawn, 0);
    if (treasure.whistled === slot) treasure.whistled = null;
    const turn = treasure.turn;
    if (!turn) return;
    if (turn.duel?.slots.includes(slot)) turn.duel = null;
    turn.next = turn.next.filter((other) => other !== slot);
    turn.moves = turn.moves.filter((move) => move.slot !== slot);
    turn.jumps = turn.jumps.filter((jump) => jump.slot !== slot);
    turn.uses = turn.uses.filter((use) => use.slot !== slot && use.struck.every((each) => each.slot !== slot));
    turn.prizes = turn.prizes.filter((prize) => prize.slot !== slot);
};

const nextOrEnd = (state: CursorPartyState, now: number) => {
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
    const playing = state.players.filter(plays);
    const contenders = playing.map((player) => ({ ...player, rank: rankOf(state.treasure, player) }));
    const earned = [...state.awards, ...partyAwards(state.random, state.history, contenders, state.awayTotal)];
    state.reveal = pickAwards(state.random, earned, awardsShownFor(state.total), state.endsAt);
    const standing = state.treasure ? playing.map((player) => ({ name: player.name, score: state.treasure!.held[player.slot] ?? 0 })) : playing;
    state.effects.push({ kind: "sound", name: "win" }, { kind: "note", text: `Finished ${state.title}, ${standingsText(standing)}` });
};

const boardTick = (state: CursorPartyState, now: number) => {
    const treasure = state.treasure!;
    if (turnTick(treasure, state.random, state.players, now, state.effects)) {
        treasure.turn = null;
        nextOrEnd(state, now);
        return;
    }
    state.endsAt = waitsUntil(treasure, now);
};

const standingsOf = (view: CursorPartyView) => rankedBy(view.players, (player) => rankOf(view.treasure, player));

const totalOf = (view: CursorPartyView, player: CursorPartyPlayer) => String(view.treasure && view.phase !== "results" ? (view.treasure.held[player.slot] ?? 0) : player.score);

const totalsOf = (view: CursorPartyView) => scoresOf(standingsOf(view), (player) => totalOf(view, player), view.chooser);

const goldenly = (state: CursorPartyState, { golden }: PartyMiniGame, now: number, run: () => void) => {
    if (!golden || state.goldenAt === null || now < state.goldenAt) return run();
    const points = (state.game as MiniGameState & { [kind in "points" | "held"]: { [slot: number]: number } })[golden];
    const before = { ...points };
    run();
    for (const slot of Object.keys(points).map(Number)) points[slot] += Math.max(0, points[slot] - (before[slot] ?? 0));
};

const throwersOf = (miniGame: PartyMiniGame, game: MiniView, players: readonly CursorPartyPlayer[], now: number): number[] => (miniGame.snowless ? [] : outsOf(miniGame, game, players, now));

const throwersIn = (state: CursorPartyState, miniGame: PartyMiniGame, now: number): number[] => (miniGame.outs && !miniGame.snowless ? outsOf(miniGame, miniGame.view(state.game!, now), state.players, now) : []);

const outsOf = (miniGame: PartyMiniGame, game: MiniView, players: readonly CursorPartyPlayer[], now: number): number[] =>
    (miniGame.outs?.(game, now) ?? []).filter((slot) => players.some((player) => player.slot === slot && plays(player) && !player.away));

const drawOuts = (context: CanvasRenderingContext2D, players: readonly CursorPartyPlayer[], outs: readonly number[], you: number | undefined, now: number, top?: number, throws = false) => {
    const ages = new Map(players.map(({ slot }) => [slot, shownFor(`out ${slot}`, outs.includes(slot) ? 1 : null, now)]));
    const others = players.filter(({ slot }) => slot !== you && outs.includes(slot) && ages.get(slot)! < newsOutFor + fadeFor).sort((one, other) => ages.get(other.slot)! - ages.get(one.slot)!);
    let down = hudHeight + gap;
    others.forEach(({ slot, name }) => {
        const age = ages.get(slot)!;
        const text = `${fitText(context, name, 300, sizes.body, 700)} is out`;
        const box = { x: edge, y: down, width: padding * 2 + markers.card * 2 + gap + textWidth(context, text, sizes.body, 700), height: pillHeight, radius: radii.pill, tint: colours.dangerTonal };
        const middle = box.y + pillHeight / 2;
        down += (pillHeight + tileGap) * Math.min(1, (newsOutFor + fadeFor - age) / fadeFor);
        if (age >= newsOutFor) return;
        context.globalAlpha = ease(Math.min(age, newsOutFor - age) / fadeFor);
        drawBoxes(context, [box], { fill: colours.popover });
        drawMarker(context, slot, box.x + padding + markers.card, middle, markers.card);
        drawCross(context, box.x + padding + markers.card, middle, markers.card);
        drawText(context, text, box.x + padding + markers.card * 2 + gap, middle, { size: sizes.body, weight: 700 });
        context.globalAlpha = 1;
    });
    const age = you !== undefined && outs.includes(you) ? ages.get(you)! : null;
    fadeNotice(context, "out", age !== null && age >= stampFor && noticeLog.bottom === 0 ? { text: throws ? "Click to throw snowballs" : "Watch the others until the next round", bad: true, top } : null);
    if (age === null) return;
    drawRim(context, colours.danger, 1 - (1 - alphas.soft) * ease((age - stampFor + fadeFor) / fadeFor));
    overLayer.last = () => drawStamp(context, "You Are Out", age);
};

const stood = new Map<number, Point & { size: number; alpha: number }>();
const drawLeaving = (context: CanvasRenderingContext2D, { marks }: CursorPartyView, { mouse, dust }: PartyMiniGame, players: readonly CursorPartyPlayer[], outs: readonly number[], { positions, now }: DrawPage, you: number | undefined) => {
    for (const { slot } of mouse === "run" ? players : []) {
        const [spot, from] = [positions?.[slot], stood.get(slot)];
        if (!outs.includes(slot)) {
            if (spot) stood.set(slot, { x: spot.x, y: spot.y, size: runnerRadius * runnerDrawn * (marks[slot]?.tiny ? 0.5 : 1), alpha: slot === you ? 1 : marks[slot]?.ghost ? alphas.ghost : alphas.others });
            else stood.delete(slot);
            continue;
        }
        const age = shownFor(`out ${slot}`, 1, now);
        if (!from || age >= popFor) continue;
        const left = 1 - (age / leaveFor) ** 2;
        if (left > 0) drawBumped(context, slot, from.x, from.y, from.size * left, from.alpha);
        if (dust && hasToys()) drawPoof(context, dust, from.x, from.y, 70, age / popFor);
    }
};

const lineupTop = 726;
const drawLineup = (context: CanvasRenderingContext2D, view: CursorPartyView) => {
    const lineup = miniGames.filter((miniGame) => miniGame.id !== boss && !view.skip.includes(miniGame.id));
    const perRow = 10;
    const rows = Math.ceil(lineup.length / perRow);
    const space = rows > 5 ? tileGap : gap;
    const width = (boardWidth - edge * 2 - space * (perRow - 1)) / perRow;
    const height = Math.min(tagHeight, (floor - lineupTop - space * (rows - 1)) / rows);
    const shortBy = (place: number) => perRow - Math.min(perRow, lineup.length - place + (place % perRow));
    const boxes = lineup.map((miniGame, place) => ({ x: edge + (place % perRow) * (width + space) + (shortBy(place) * (width + space)) / 2, y: floor - height * rows - space * (rows - 1) + Math.floor(place / perRow) * (height + space), width, height, radius: radii.pill }));
    drawBoxes(context, boxes);
    const longest = Math.max(...lineup.map((miniGame) => textWidth(context, miniGame.title, sizes.label, 700)));
    const size = Math.min(sizes.label, Math.floor((sizes.label * (width - gap)) / longest));
    lineup.forEach((miniGame, place) => {
        drawText(context, miniGame.title, boxes[place].x + width / 2, boxes[place].y + height / 2, { size, weight: 700, colour: view.played.includes(miniGame.id) ? colours.textFaint : colours.text, align: "center" });
    });
};

const drawPodium = (context: CanvasRenderingContext2D, view: CursorPartyView) => {
    const standings = standingsOf(view).filter(plays);
    const top = standings.slice(0, 3);
    const placeOf = (player: CursorPartyPlayer) => top.findIndex((other) => rankOf(view.treasure, other) === rankOf(view.treasure, player));
    const heights = [360, 260, 190];
    const blocks = [
        { place: 0, x: boardWidth / 2 },
        { place: 1, x: boardWidth / 2 - 320 },
        { place: 2, x: boardWidth / 2 + 320 },
    ]
        .filter((block) => top[block.place])
        .map((block) => ({ ...block, height: heights[placeOf(top[block.place])] }));
    for (const block of blocks) drawStep(context, block.x - 140, floor - block.height, 280, block.height, placeOf(top[block.place]));
    for (const block of blocks) drawGlow(context, block.x, floor - block.height - 96, 90, "#ffffff");
    drawMarkers(
        context,
        blocks.map((block) => ({ slot: top[block.place].slot, x: block.x, y: floor - block.height - 96, size: 32, mood: placeOf(top[block.place]) === 0 ? "win" : top[block.place] === standings.at(-1) ? "lose" : undefined })),
    );
    for (const block of blocks) {
        const player = top[block.place];
        const y = floor - block.height;
        const names = block.place === 2 ? standings.slice(2).filter((other) => rankOf(view.treasure, other) === rankOf(view.treasure, player)).map((other) => other.name).join(" & ") : player.name;
        const tall = Math.max(sizes.label, Math.floor(sizes.title * Math.min(1, 270 / textWidth(context, names, sizes.title, 700))));
        drawPlate(context, fitText(context, names, 270, tall, 700), block.x, y - 36, tall);
        drawText(context, String(placeOf(player) + 1), block.x, y + 64, { size: sizes.display, weight: 700, align: "center" });
        if (view.treasure) drawText(context, countText(view.treasure.held[player.slot] ?? 0, "Treasure"), block.x, y + 120, { size: sizes.body, align: "center" });
        drawText(context, countText(player.score, "Star"), block.x, view.treasure ? y + 158 : y + 128, { size: view.treasure ? sizes.label : sizes.body, colour: colours.textSoft, align: "center" });
    }
};

const withNames = (view: CursorPartyView): CursorPartyView => ({ ...view, players: view.players.map((player) => ({ ...player, name: named(player.slot, player.name) })), awards: view.awards.map((award) => ({ ...award, name: named(award.slot, award.name) })) });

const progressOf = (view: CursorPartyView): string => (view.only ? "Practice" : `Game ${view.number} of ${view.total}`);

const readyLine = 46;
const readyBullet = 28;
const readyPicture = { width: 576, height: 324 };

const watchText = (me?: { score: number }) => (me?.score ? `Your ${countText(me.score, "star is", "stars are")} safe for the next game` : "You join the next game");

let rehearsed = "";
const rehearse = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, you?: number) => {
    const next = `${view.phase} ${view.endsAt}`;
    const treasure = view.phase === "results" && view.treasure && openedAhead(view.treasure, page.now);
    const from = view.endsAt - (treasure ? resultsFor : readyFor) + fadeFor * 2;
    if (next === rehearsed || !(treasure || view.coming) || page.now < from) return;
    const slots = slotsIn(view);
    const own = { ...page, you, positions: spotsFor(slots), pictureOf: undefined };
    const tried = comingAs(context, "cursorParty", next, () => ({ view: { ...view, ...(treasure ? { phase: "board", treasure } : { phase: "warmUp", game: view.coming }) }, secret: null, page: own, worn: claimed }));
    if (!tried || (treasure && page.now < from + winnerFor)) return;
    rehearsed = next;
    focusOn(view.gameId, view.weather);
    readySmoke();
    context.save();
    tried(() => (treasure ? drawTrail(context, { ...view, treasure }, own) : miniGameOf(view.gameId).draw(context, view.coming!, { ...own, players: view.players })));
    context.restore();
};

const teamOf = ({ teams }: CursorPartyView, slot: number) => (teams ? both.findIndex((team) => teams[team].includes(slot)) : -1);
const squadOf = (view: CursorPartyView, slot: number) => squads[teamOf(view, slot)] as (typeof squads)[number] | undefined;

const drawReady = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, you?: number) => {
    const miniGame = miniGameOf(view.gameId);
    const since = view.endsAt - readyFor;
    const twist = view.twist && twistTexts[view.twist];
    const special = twist ?? (view.gameId === boss ? { title: "Boss Round", about: "Beat it together for 1 star more each" } : view.number === view.total && !view.only ? { title: "Last Round", about: "This one counts double" } : null);
    const steers = miniGame.mouse === "run" ? ["Your mouse steers your runner", ...(miniGame.rules.some((rule) => /right click/i.test(rule)) ? [] : ["Right click dashes"])] : [];
    const points = [...miniGame.rules, ...steers, ...(special ? [special.about] : [])];
    const wide = Math.max(textWidth(context, miniGame.title, sizes.display, 700), ...points.map((point) => readyBullet + textWidth(context, point, sizes.body, 500)));
    const tag = special ? { width: textWidth(context, special.title, sizes.label, 700) + padding * 2, height: tagHeight } : null;
    const width = edge * 3 + readyPicture.width + wide;
    const said = 72 + gap + (tag ? tag.height + gap * 2 : 0) + points.length * readyLine;
    const height = edge * 2 + Math.max(readyPicture.height, said);
    const left = (boardWidth - width) / 2;
    const textLeft = left + edge * 2 + readyPicture.width;
    const top = Math.max(hudHeight + pillHeight + gap * 2, cardsTop - gap * 3 - height);
    context.globalAlpha = ease((page.now - since) / fadeFor);
    drawBoxes(context, [{ x: left, y: top, width, height, radius: radii.panel }], { fill: colours.popover, depth: depths.panel });
    const picture = { x: left + edge, y: top + (height - readyPicture.height) / 2, ...readyPicture };
    drawShadows(context, [{ ...picture, radius: radii.inner }]);
    drawPicture(context, page.pictureOf?.(miniGame.id), picture.x, picture.y, picture.width, picture.height, radii.inner);
    let y = top + (height - said) / 2 + 32;
    drawText(context, miniGame.title, textLeft, y, { size: sizes.display, weight: 700 });
    y += 40 + gap;
    if (tag) {
        drawBoxes(context, [{ x: textLeft, y, ...tag, radius: radii.pill }], { fill: colours.tonal, depth: null });
        drawText(context, special!.title, textLeft + tag.width / 2, y + tag.height / 2, { weight: 700, align: "center" });
        y += tag.height + gap * 2;
    }
    for (const point of points) {
        disc(context, colours.accent, textLeft + 5, y + readyLine / 2, 5);
        drawText(context, point, textLeft + readyBullet, y + readyLine / 2, { size: sizes.body, weight: 500 });
        y += readyLine;
    }
    context.globalAlpha = 1;
    const cards = view.players
        .filter(plays)
        .map((player) => {
            const ready = view.ready.includes(player.slot);
            return { slot: player.slot, value: ready ? "Ready" : (statusOf(player) ?? "Waiting"), scored: ready, since, tint: squadOf(view, player.slot)?.tint };
        })
        .sort((one, other) => teamOf(view, one.slot) - teamOf(view, other.slot));
    drawResultCards(context, cards, { ...page, players: view.players });
    const me = view.players.find((player) => player.slot === you);
    const notice = !me || me.watching ? { text: watchText(me), soft: true } : view.ready.includes(me.slot) ? { text: "Waiting for the others", soft: true } : { text: "Click when you are ready" };
    drawHud(context, { title: miniGame.title, progress: progressOf(view), endsAt: view.endsAt, now: page.now, scores: totalsOf(view), you, notice });
};

const drawPaused = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, you?: number) => {
    drawText(context, "Paused", boardWidth / 2, 360, { size: sizes.display, weight: 700, align: "center" });
    drawText(context, "The game goes on once everyone is back", boardWidth / 2, 450, { size: sizes.title, weight: 700, align: "center" });
    const cards = view.players
        .filter(plays)
        .map((player) => {
            const ready = view.ready.includes(player.slot);
            return { slot: player.slot, value: ready ? "Back" : "Waiting", scored: ready, since: 0 };
        });
    drawResultCards(context, cards, { ...page, players: view.players });
    const notice = you !== undefined && view.ready.includes(you) ? { text: "Waiting for the others", soft: true } : { text: "Click when you are back" };
    drawHud(context, { progress: progressOf(view), now: page.now, scores: totalsOf(view), you, notice });
};

const drawWinner = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, age: number) => {
    const winners = view.results!.rows.filter((row) => row.place === 1);
    const tints = winners.map((row) => lookOf(row.slot).colour);
    const middle = 600;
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
        drawMarkers(context, [{ slot: row.slot, x, y: middle - hop, size: grown, mood: "win" }]);
    });
    const names = winners.map((row) => view.players.find((player) => player.slot === row.slot)?.name ?? "").join(" & ");
    const grown = bounceIn((age - 180) / 420);
    if (grown > 0) {
        const title = `${names} ${winners.length > 1 ? "Win" : "Wins"}`;
        const tall = sizes.display * Math.min(1.2, (boardWidth - edge * 4) / textWidth(context, title, sizes.display, 700));
        drawPlate(context, title, boardWidth / 2, 200, Math.max(1, Math.round(tall * grown)));
        drawText(context, winners[0]?.result ?? "", boardWidth / 2, 840, { size: Math.max(1, sizes.heading * grown), weight: 700, align: "center" });
    }
    drawConfetti(context, [...tints, ...tints, colours.warning, "#ffffff"], age);
};

let night: HTMLCanvasElement | null = null;
const drawNight = (context: CanvasRenderingContext2D, { marks }: CursorPartyView, page: DrawPage, you: number | undefined, share: number) => {
    const mine = you === undefined ? null : page.positions?.[you];
    if (!mine) return;
    night ??= globalThis.document?.createElement?.("canvas") ?? null;
    const own = night?.getContext("2d");
    if (!night || !own) return;
    if (night.width !== boardWidth / 4) Object.assign(night, { width: boardWidth / 4, height: boardHeight / 4 });
    own.setTransform(0.25, 0, 0, 0.25, 0, 0);
    own.globalCompositeOperation = "copy";
    own.fillStyle = "rgba(8, 6, 28, 0.94)";
    own.fillRect(0, 0, boardWidth, boardHeight);
    own.globalCompositeOperation = "destination-out";
    for (const [slot, spot] of Object.entries(page.positions ?? {})) {
        if (!spot || (Number(slot) !== you && marks[Number(slot)]?.out)) continue;
        const reach = Number(slot) === you ? 330 : 90;
        const light = own.createRadialGradient(spot.x, spot.y, reach * 0.35, spot.x, spot.y, reach);
        light.addColorStop(0, "rgba(0, 0, 0, 1)");
        light.addColorStop(1, "rgba(0, 0, 0, 0)");
        own.fillStyle = light;
        own.fillRect(spot.x - reach, spot.y - reach, reach * 2, reach * 2);
    }
    own.fillStyle = "#000000";
    for (const { x, y, width, height, radius, share: lit } of noticeLog.lit) {
        own.globalAlpha = lit;
        own.beginPath();
        own.roundRect(x, y, width, height, radius);
        own.fill();
    }
    own.globalAlpha = 1;
    context.globalAlpha = share;
    context.drawImage(night, 0, 0, boardWidth, boardHeight);
    context.globalAlpha = 1;
};

const wander = ({ now, luck }: BotPage): BotMove => {
    const leg = Math.floor(now / 900);
    return { x: 200 + luck(`x ${leg}`) * 1520, y: 180 + luck(`y ${leg}`) * 720, click: luck(`click ${leg}`) < 0.6, dash: luck(`dash ${leg}`) < 0.1 };
};

const botThrow = (view: CursorPartyView, { slot, now, positions, luck }: BotPage): BotMove => {
    const turn = Math.floor(now / (throwEvery * 1.6));
    const others = Object.entries(positions).flatMap(([key, spot]) => (spot && Number(key) !== slot && !view.marks[Number(key)]?.out ? [spot] : []));
    const spot = others.length ? pick(() => luck(`snow ${turn}`), others) : { x: boardWidth / 2, y: boardHeight / 2 };
    const aside = (way: string) => (luck(`${way} ${turn}`) - 0.5) * 180;
    return { x: spot.x + aside("across"), y: spot.y + aside("down"), click: luck(`throw ${turn}`) < 0.7 };
};

const botReadFor = 1500;

const paint = (context: CanvasRenderingContext2D, view: CursorPartyView, secret: unknown, page: DrawPage, title: string) => {
    const you = page.you ?? page.slot;
    const players = view.players.filter(plays);
    readyBits(context, view.phase === "warmUp" ? [...players.map(({ slot }) => lookOf(slot).colour), colours.warning, colours.accent, "#ffffff"] : []);
    if (view.game) {
        const miniGame = miniGameOf(view.gameId);
        overLayer.draw = () => {
            const { air } = miniGame;
            if (focus.weather !== "rain") drawAir(context, page.now, focus.weather === "night" && (air === "petals" || air === "leaves") ? "fireflies" : air);
        };
        focusOn(view.gameId, view.weather);
        noticeLog.lit = [];
        miniGame.draw(context, view.game, { ...page, players: view.players, secret });
        overLayer.draw = null;
        const outs = outsOf(miniGame, view.game, players, page.now);
        drawLeaving(context, view, miniGame, players, outs, page, you);
        const { endedAt = null, goAt = 0 } = view.game as MiniView & { endedAt?: number | null; goAt?: number };
        const dark = glideOf("night", view.twist === "dark" && view.phase === "play" && endedAt === null && page.now >= goAt, page.now, 300);
        if (dark) drawNight(context, view, page, you, dark);
        if (view.lucky) {
            drawLucky(context, view.lucky, (miniGame.mouse === "run" && page.positions) || {}, page.now);
            const pointer = you === undefined || miniGame.mouse === "run" ? null : page.positions?.[you];
            if (pointer && view.lucky.by === null) drawMarkers(context, [{ slot: you!, x: pointer.x, y: pointer.y, size: pointerSize }]);
        }
        const me = view.players.find((player) => player.slot === you);
        const mates = you === undefined ? undefined : squadOf(view, you);
        const golden = view.goldenAt !== null && page.now >= view.goldenAt && view.phase === "play";
        if (golden) drawRim(context, colours.warning, (0.55 + 0.35 * Math.sin(page.now / 180)) * ease((page.now - view.goldenAt!) / fadeFor));
        drawSnow(context, view.snow, (slot) => page.positions?.[slot] ?? { x: boardWidth / 2, y: boardHeight }, page.now);
        const warming = view.phase === "warmUp";
        const watching = me?.watching ? watchText(me) : null;
        const said = golden && page.now < view.goldenAt! + goldenNoticeFor ? "Points count double now" : mates && warming ? `You play for ${mates.name}` : (watching ?? (warming && view.twist ? twistTexts[view.twist].about : warming && view.number === view.total && !view.only ? "This one counts double" : null));
        const notice = said ? { text: said, soft: said === watching, top: miniGame.noticeTop } : null;
        const throws = view.phase === "play" && !miniGame.snowless;
        if (miniGame.outs && !miniGame.snowless) readySnow(context);
        drawOuts(context, players, outs, you, page.now, miniGame.noticeTop, throws);
        const scores = scoresOf(rankedBy(view.players, () => 0), (player) => (players.includes(player) ? miniGame.scoreOf(view.game!, player.slot, page.now) : "")).map((score) => ({ ...score, out: outs.includes(score.slot), tint: squadOf(view, score.slot)?.tint }));
        drawHud(context, { title: miniGame.title, progress: progressOf(view), rule: miniGame.rules.join(" · "), endsAt: warming ? view.endsAt : view.game.endsAt, now: page.now, scores, you, notice });
        const left = view.endsAt - page.now;
        if (warming || (view.phase === "play" && left <= 0)) drawCountdown(context, left);
        return;
    }
    if (view.phase === "board") return drawTrail(context, view, page);
    if (view.phase === "ready" || view.phase === "results") rehearse(context, view, page, you);
    drawParty(context, page.now);
    const age = view.phase === "results" ? resultsFor - (view.endsAt - page.now) : Infinity;
    if (view.results && age < winnerFor) {
        drawWinner(context, view, page, age);
        return drawHud(context, { title, progress: progressOf(view), now: page.now, scores: totalsOf(view), you });
    }
    drawAir(context, page.now, "petals");
    if (view.phase === "podium" || view.phase === "awards") drawCelebration(context, page.now);
    if (view.phase === "ready") return drawReady(context, view, page, you);
    if (view.phase === "paused") return drawPaused(context, view, page, you);
    if (view.phase === "choosing") drawLineup(context, view);
    else if (view.phase === "podium") drawPodium(context, view);
    else if (view.phase === "awards") drawAwards(context, view, page.now);
    const rule = view.phase === "choosing" ? "Everyone picks in turn" : view.phase === "results" ? "Stars added to the totals" : view.phase === "podium" ? "Final Standings" : "Awards";
    drawHud(context, { title, progress: progressOf(view), rule, endsAt: view.endsAt, now: page.now, scores: totalsOf(view), you });
};

const isKept = (value: unknown): value is Kept => typeof value === "object" && value !== null && keptFields.every((field) => field in value) && Array.isArray((value as Kept).players);

const goOn: (fresh: FreshState, kept: Kept, seats: readonly Seat[], seed: number, now: number) => asserts fresh is CursorPartyState = (fresh, kept, seats, seed, now) => {
    const state = Object.assign(fresh, { phase: "results", endsAt: now } as const) as CursorPartyState;
    for (const field of keptFields) Object.assign(state, { [field]: kept[field] });
    state.surprises = kept.surprises ? seeded(seed ^ 0x5eed) : null;
    for (const player of kept.players) {
        const seat = seats.find((each) => each.slot === player.slot);
        Object.assign(player, { away: Boolean(seat?.away), lost: false, gone: !seat });
    }
    for (const { slot, name, bot } of seats) if (!playerOf(state, slot)) state.players.push({ slot, name, score: 0, gained: 0, away: false, lost: false, gone: false, watching: true, bot });
    if (state.treasure?.chest) state.treasure.chest.since = 0;
    afterResults(state, now);
};

export const partyOf = ({ id, title, board }: { id: string; title: string; board: boolean }) => ({
    id,
    title,
    fewest: 2,
    most: 10,
    lengths: roundChoices.map((each): Choice => ({ id: each, title: `${each} Rounds`, about: "" })),
    maps: board ? mapChoices : [],
    mapFor,
    lastsFor: (length, players) => `About ${durationText(Math.round(gamesFor(length) * (gameMinutes + (board ? goMinutes * Math.max(players, 2) : 0))) * 60000)}`,

    start: (players, { seed, now, length, map, skip: off = [], only = null, surprises = false, tally = {}, likes = {}, kept }) => {
        const random = seeded(seed);
        const known = miniGames.filter((miniGame) => off.includes(miniGame.id)).map((miniGame) => miniGame.id);
        const skip = miniGames.length - known.length >= fewestGames ? known : [];
        const total = only ? 1 : Math.min(gamesFor(length), miniGames.length - skip.length);
        const treasure: Treasure | null = board ? newTreasure(map, random, players.map((player) => player.slot), total) : null;
        if (treasure) treasure.weather = weatherOf(treasure.board, seed);
        const state: FreshState = {
            title,
            random,
            effects: [],
            players: players.map((player) => ({ slot: player.slot, name: player.name, score: 0, gained: 0, away: Boolean(player.away), lost: false, gone: false, watching: false, bot: player.bot })),
            total,
            played: [],
            skip,
            only: miniGames.some((miniGame) => miniGame.id === only) ? only : null,
            surprises: surprises ? seeded(seed ^ 0x5eed) : null,
            twist: null,
            luckRandom: seeded(seed ^ 0x1c4),
            luck: null,
            squads: { random: seeded(seed ^ 0x7ea), slots: [], teams: [[], []], outnumbered: {}, together: {} },
            crown: null,
            snow: [],
            goldenAt: null,
            emotes: {},
            news: [],
            tally: Object.fromEntries(miniGames.map((miniGame) => [miniGame.id, tally[miniGame.id] ?? 0])),
            likes,
            awards: [],
            reveal: [],
            history: [],
            pickedAt: {},
            awayTotal: {},
            offer: [],
            picked: null,
            chooser: null,
            ready: [],
            votes: { pause: [], end: [] },
            pausing: false,
            ending: false,
            lastOrder: [],
            treasure,
            results: null,
            gameId: null,
            coming: null,
            game: null,
            ticks: 0,
            awayTicks: {},
            trail: {},
            shown: {},
            over: false,
        };
        if (isKept(kept)) goOn(state, kept, players, seed, now);
        else choose(state, now);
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
            if (!player || !plays(player) || state.ending || state.only || state.phase === "podium" || state.phase === "awards") return state;
            if (message.what === "pause" && state.phase === "paused") {
                if (!state.ready.includes(slot)) state.ready.push(slot);
                return state;
            }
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
            const over = state.offer.find((id) => id !== message.game);
            intro(state, message.game, now);
            if (over && !playerOf(state, slot)?.bot) state.picked = { game: message.game, over };
        } else if ((state.phase === "ready" || state.phase === "paused") && message.kind === "click") {
            const player = playerOf(state, slot);
            if (!player || !plays(player) || state.ready.includes(slot)) return state;
            state.ready.push(slot);
            state.effects.push({ kind: "sound", name: "ready", slot });
        } else if (state.phase === "board" && isClick(message)) {
            if (state.treasure) clickBoard(state.treasure, state.random, state.players, slot, message, now, state.effects);
        } else if (state.phase === "play" && message.kind === "click") {
            const miniGame = miniGameOf(state.gameId);
            if (isClick(message) && throwersIn(state, miniGame, now).includes(slot)) throwSnow(state.snow, slot, message, now, state.effects);
            else goldenly(state, miniGame, now, () => miniGame.click?.(state.game!, slot, message, now, state.effects));
        }
        return state;
    },

    tick: (state, now, positions = {}, lags = {}) => {
        if (state.votes.pause.length || state.votes.end.length) settleVotes(state, now);
        if (state.phase === "paused" && state.players.every((player) => !plays(player) || state.ready.includes(player.slot))) resume(state, now);
        if (state.phase === "choosing" && now >= state.endsAt) intro(state, state.offer[0], now);
        else if (state.phase === "ready" && (allReady(state) || now >= state.endsAt)) launch(state, now);
        else if (state.phase === "warmUp" && now >= state.endsAt) state.phase = "play";
        else if (state.phase === "play") {
            const miniGame = miniGameOf(state.gameId);
            const away = awayIn(state);
            state.game!.away = away;
            state.ticks += 1;
            for (const slot of away) {
                state.awayTicks[slot] = (state.awayTicks[slot] ?? 0) + 1;
                state.awayTotal[slot] = (state.awayTotal[slot] ?? 0) + 1;
            }
            const present = Object.fromEntries(Object.entries(positions).filter(([slot]) => !away.has(Number(slot)))) as Positions;
            const level = levelled(state, now, present, lags);
            const throwers = throwersIn(state, miniGame, now);
            for (const slot of throwers) {
                delete present[slot];
                delete level[slot];
            }
            goldenly(state, miniGame, now, () => miniGame.tick(state.game!, now, miniGame.level ? level : present, lags, state.effects));
            state.snow = throwers.length ? tickSnow(state.snow, miniGame.mouse === "run" ? present : {}, now, state.effects) : [];
            const winner = tickLuck(state.luck!, level, { runs: miniGame.mouse === "run", turbo: miniGame.twists === "all", spots: miniGame.luckySpots?.(state.game!, now), endsAt: state.goldenAt ? state.goldenAt + goldenFor : undefined }, now, state.effects);
            if (winner !== null) playerOf(state, winner)!.score += 1;
            if (miniGame.done(state.game!, now)) finish(state, now);
        } else if (state.phase === "results" && now >= state.endsAt) afterResults(state, now);
        else if (state.phase === "board") boardTick(state, now);
        else if (state.phase === "podium" && now >= state.endsAt) {
            state.phase = "awards";
            state.endsAt = now + awardsFor(state.reveal.length);
            for (const award of state.reveal) state.effects.push({ kind: "sound", name: "award", at: award.at });
        } else if (state.phase === "awards" && now >= state.endsAt) state.over = true;
        return state;
    },

    view: (state, now) => {
        const miniGame = state.game && state.gameId ? miniGameOf(state.gameId) : null;
        const game = miniGame ? miniGame.view(state.game!, now) : null;
        const own: Marks = (miniGame && miniGame.marks?.(state.game!, now)) ?? {};
        const outs = game && miniGame ? outsOf(miniGame, game, state.players, now) : [];
        const teams = state.twist === "teams" ? state.squads.teams : null;
        const marks = state.players.map(({ slot, away, gone }) => {
            const mark: Mark = { ...own[slot], ...(outs.includes(slot) && { ghost: true, out: true }), ...(away && !gone && { ghost: true }) };
            if (state.twist === "tiny" && state.phase === "play") mark.tiny = true;
            if (teams && game) mark.ring = squads[both.find((team) => teams[team].includes(slot)) ?? -1]?.colour;
            return [slot, mark] as const;
        });
        return {
            phase: state.phase,
            endsAt: state.endsAt,
            number: Math.min(state.played.length + 1, state.total),
            total: state.total,
            played: state.played,
            chooser: state.chooser,
            offer: state.phase === "choosing" ? state.offer : [],
            picked: state.picked,
            ready: state.ready,
            votes: state.votes,
            voters: votersOf(state).length,
            pausing: state.pausing,
            ending: state.ending,
            skip: state.skip,
            only: state.only,
            twist: state.twist,
            teams,
            crown: state.crown,
            snow: state.snow.map(({ slot, x, y, at }) => ({ slot, x, y, at })),
            goldenAt: state.goldenAt,
            lucky: state.luck?.lucky ?? null,
            emotes: Object.fromEntries(Object.entries(state.emotes).filter(([, shown]) => shown && now - shown.at < emoteFor)),
            news: state.news.filter((news) => now - news.at < newsFor),
            wins: Object.fromEntries(state.players.map(({ slot }) => [slot, state.history.filter((played) => played.rows.some((row) => row.slot === slot && row.place === 1)).length])),
            treasure: state.treasure && shownOf(state.treasure, now),
            results: state.results,
            coming: state.coming?.view ?? null,
            gameId: state.gameId,
            weather: state.weather ?? null,
            game,
            music: state.phase === "play" && miniGame && game?.music !== false ? miniGame.track : state.phase === "board" && state.treasure ? boardOf(state.treasure.board).spec.song : state.phase === "podium" || state.phase === "awards" ? "podium" : null,
            marks: state.phase === "board" ? Object.fromEntries(state.players.map(({ slot }) => [slot, { unnamed: true }])) : Object.fromEntries(marks.filter(([, mark]) => Object.values(mark).some((value) => value !== undefined))),
            players: state.players.map(({ slot, name, score, gained, away, lost, gone, watching }) => ({ slot, name, score, gained, away, lost, gone, watching })),
            awards: state.phase === "awards" ? state.reveal : [],
        };
    },

    secret: (state, slot, now) => (state.phase === "play" && state.game ? (miniGameOf(state.gameId).secret?.(state.game, slot, now) ?? null) : null),

    control: (view, secret, slot, now) => {
        const player = view.players.find((entry) => entry.slot === slot);
        if (!player || player.watching || player.gone) return none;
        if (view.phase === "ready") return readyPoint;
        if (view.phase === "paused") return boardPoint;
        if (view.phase === "board") {
            const { go, duel } = view.treasure?.turn ?? {};
            if (go?.stage === "duel") return duel?.slots.includes(slot) ? { ...boardPoint, click: duelSound(duel, slot, now) } : none;
            return go?.slot === slot && (go.stage !== "walk" || go.left > 0) ? boardPoint : none;
        }
        if (!view.game) return none;
        const miniGame = miniGameOf(view.gameId);
        if (view.phase === "play" && throwersOf(miniGame, view.game, view.players, now).includes(slot)) return readyPoint;
        const control: Control = { ...twisted(miniGame.control(view.game, slot, now), view.twist), capture: true };
        if (isTurbo(view.lucky, slot, now)) control.speed = (control.speed ?? runnerSpeed) * turboFactor;
        return view.phase === "warmUp" ? { ...control, frozen: control.frozen || now < view.endsAt } : control;
    },

    bot: (view, secret, page) => {
        const player = view.players.find((entry) => entry.slot === page.slot);
        if (!player || player.watching || player.gone) return null;
        const own = { ...page, secret, luck: (key: string | number) => page.luck(`${view.number} ${key}`) };
        const left = view.endsAt - page.now;
        if (view.phase === "choosing") return view.chooser === page.slot && left < chooseFor - botReadFor * (1 + own.luck("choose")) ? { message: { kind: "pick", game: pick(() => own.luck("game"), view.offer) } } : null;
        if (view.phase === "ready") return { click: !view.ready.includes(page.slot) && left < readyFor - botReadFor * (1 + own.luck("ready")) };
        if (view.phase === "paused") return { click: !view.ready.includes(page.slot) };
        if (view.phase === "board") return view.treasure ? botGo(view.treasure, view.players, own) : null;
        if (view.phase !== "play" || !view.game) return null;
        const miniGame = miniGameOf(view.gameId);
        if (throwersOf(miniGame, view.game, view.players, page.now).includes(page.slot)) return botThrow(view, own);
        return miniGame.bot ? miniGame.bot(view.game, own) : wander(own);
    },

    panel: (plain, secret, slot, now = plain.endsAt) => {
        const view = withNames(plain);
        if (view.phase === "results" && now < view.endsAt - resultsFor + winnerFor) return null;
        if (view.phase === "results" && view.results) {
            return {
                title: miniGameOf(view.results.game).title,
                lines: view.results.notes,
                columns: ["Result", "Stars", "Total"],
                items: view.results.rows.map((row) => {
                    const { name = "", gained = 0, score = 0 } = view.players.find((player) => player.slot === row.slot) ?? {};
                    return { id: `row${row.slot}`, place: ordinal(row.place), label: name, cells: [row.result, `+${gained}`, String(score)], slot: row.slot, ...(row.place === 1 ? { state: "win" } : {}) };
                }),
                likes: view.results.game === boss ? undefined : view.results.game,
                endsAt: view.endsAt,
            };
        }
        if (view.phase !== "choosing") return null;
        const mine = slot === view.chooser;
        const chooser = view.players.find((player) => player.slot === view.chooser);
        return {
            title: mine ? "You Pick the Next Game" : chooser ? `${chooser.name} is Choosing` : "Picking the Next Game",
            slot: view.chooser ?? undefined,
            mine,
            lines: [mine ? "Click one of the two" : `Mini Game ${view.number} of ${view.total}`],
            items: view.offer.map((id) => ({ id, picture: id, label: miniGameOf(id).title, detail: miniGameOf(id).blurb, ...(mine ? { message: { kind: "pick", game: id } } : {}) })),
            endsAt: view.endsAt,
        };
    },

    draw: (context, plain, secret, page) => {
        const view = withNames(plain);
        crown(view.crown);
        paint(context, view, secret, page, title);
        if (view.phase === "choosing" && view.chooser === (page.you ?? page.slot)) drawRim(context, colours.accent, 0.7 + 0.3 * Math.sin(page.now / 260));
        for (const [slot, shown] of Object.entries(view.emotes)) {
            const pill = pillsAt.get(Number(slot));
            if (pill && shown) drawEmote(context, shown.emote, pill.x + pill.width / 2, pill.y - 44, 52, page.now - shown.at);
        }
    },

    drawOver: (context, plain, page) => {
        const view = withNames(plain);
        if (view.phase === "results" && page.records?.game === view.results?.game && page.records) drawNotice(context, { text: `New Record by ${listed.format(page.records.names.map((name) => named(view.players.find((player) => player.name === name)?.slot ?? 0, name)))}` });
        drawNews(context, view, page.you, page.now);
        if (view.phase === "podium" || view.phase === "awards") return;
        drawVotes(context, view);
        drawScoreboard(context, view, page, (player) => rankOf(view.treasure, player));
    },

    join: (state, player, now = 0) => {
        tell(state, player.slot, player.returning ? "back" : "joined", now);
        const fresh = { slot: player.slot, name: player.name, score: 0, gained: 0, away: false, lost: false, gone: false, watching: true };
        const known = state.players.findIndex((entry) => entry.slot === player.slot);
        if (known < 0) state.players.push(fresh);
        else if (state.players[known].gone && player.returning) {
            const was = state.players[known];
            const back = was.back || !was.watching;
            state.players[known] = { ...was, name: player.name, gone: false, away: false, lost: false, watching: state.game !== null || !back, back };
            const turn = state.phase === "board" ? state.treasure?.turn : null;
            if (turn && back && turn.endsAt === null && turn.go?.slot !== player.slot && !turn.next.includes(player.slot) && !turn.moves.some((move) => move.slot === player.slot)) turn.next.push(player.slot);
        } else if (state.players[known].gone) {
            state.players[known] = fresh;
            forget(state, player.slot);
        }
        return state;
    },

    leave: (state, slot, now) => {
        const player = playerOf(state, slot);
        if (player) player.gone = true;
        tell(state, slot, "left", now);
        for (const vote of ["pause", "end"] as const) state.votes[vote] = state.votes[vote].filter((other) => other !== slot);
        if (state.treasure) dropKey(state.treasure, slot, state.treasure.pawns[slot]!, now);
        passChoice(state, slot, now);
        if (state.game) state.game.slots = state.game.slots.filter((other) => other !== slot);
        return state;
    },

    away: (state, slot, away, now, lost = false) => {
        const player = playerOf(state, slot);
        if (player && player.lost !== lost) tell(state, slot, lost ? "lost" : "back", now);
        if (player) Object.assign(player, { away, lost });
        if (away) passChoice(state, slot, now);
        return state;
    },

    over: (state) => state.over,

    keep: (state) => {
        if (state.phase === "podium") return null;
        if (state.only || !["choosing", "results", "paused"].includes(state.phase)) return undefined;
        return { ...Object.fromEntries(keptFields.map((field) => [field, state[field]])), surprises: state.surprises !== null };
    },

    force,
}) satisfies GameModule<CursorPartyState, CursorPartyView, unknown>;

export default partyOf({ id: "cursorParty", title: "Cursor Party", board: false });

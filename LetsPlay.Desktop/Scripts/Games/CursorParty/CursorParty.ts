import type { AwardEntry, Control, Effect, GameModule, Marks, MiniGame, MiniGameState, Positions, Random } from "../Contract.ts";
import { drawMarkers, placementPoints, standingsText } from "../Players.ts";
import { seeded, shuffle } from "../Random.ts";
import { boardHeight, boardWidth, colours, countFrom, drawBoxes, drawCount, drawHud, drawSurface, drawText, edge, fitText, gap, goFor, hudHeight, pillHeight, radii, sizes, textWidth } from "../Theme.ts";
import BlindStop from "./BlindStop.ts";
import CashOut from "./CashOut.ts";
import CoinRush from "./CoinRush.ts";
import ColorCall from "./ColorCall.ts";
import CupShuffle from "./CupShuffle.ts";
import CursorTag from "./CursorTag.ts";
import GemHeist from "./GemHeist.ts";
import KingOfTheHill from "./KingOfTheHill.ts";
import LightTrails from "./LightTrails.ts";
import MazeRace from "./MazeRace.ts";
import MemoryLights from "./MemoryLights.ts";
import MeteorShower from "./MeteorShower.ts";
import MusicalChairs from "./MusicalChairs.ts";
import OddOneOut from "./OddOneOut.ts";
import PaintGrab from "./PaintGrab.ts";
import QuickDraw from "./QuickDraw.ts";
import Statues from "./Statues.ts";
import SteadyHand from "./SteadyHand.ts";
import SumoRing from "./SumoRing.ts";
import TargetRush from "./TargetRush.ts";
import TreasureDig from "./TreasureDig.ts";
import WordTrap from "./WordTrap.ts";

export type CursorPartyPhase = "choosing" | "warmUp" | "play" | "results" | "podium" | "awards";

export interface CursorPartyPlayer {
    slot: number;
    name: string;
    score: number;
    gained: number;
    away: boolean;
    gone: boolean;

    // Joined Mid Game, Plays From The Next One
    watching: boolean;
}

export interface CursorPartyResults {
    game: string;
    doubled: boolean;
    rows: { slot: number; place: number }[];
}

export interface CursorPartyAward {
    title: string;
    slot: number;
    name: string;
    text: string;
}


// Only The Mini Game Itself Knows What Its View Holds
type MiniView = { endsAt: number | null; music?: boolean };

// Any Mini Game, As Cursor Party Calls It
type PartyMiniGame = MiniGame<MiniGameState, MiniView>;

export interface CursorPartyState {
    random: Random;
    effects: Effect[];
    players: CursorPartyPlayer[];

    // Mini Games This Party, 6 Or 12 When Long
    total: number;
    played: string[];
    awards: CursorPartyAward[];
    offer: string[];
    chooser: number | null;
    results: CursorPartyResults | null;
    gameId: string | null;
    game: MiniGameState | null;

    // Ticks Of The Running Mini Game, And Each Player's Ticks Away In It
    ticks: number;
    awayTicks: { [slot: number]: number };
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
    results: CursorPartyResults | null;
    gameId: string | null;
    game: MiniView | null;

    // The Music Loop Plays While A Mini Game Runs
    music: boolean;
    marks: Marks;
    players: CursorPartyPlayer[];
    awards: CursorPartyAward[];
}

export const miniGames = [TargetRush, CursorTag, MazeRace, KingOfTheHill, PaintGrab, CashOut, MeteorShower, LightTrails, SumoRing, MusicalChairs, ColorCall, CoinRush, SteadyHand, QuickDraw, MemoryLights, OddOneOut, GemHeist, TreasureDig, Statues, WordTrap, BlindStop, CupShuffle];
export const chooseFor = 10000;
export const warmUpFor = 4000;
export const podiumFor = 10000;
export const awardsFor = 10000;
export const resultsFor = 4000;
export const passedFor = 5000;

// Away For More Than This Share Of The Play Ranks Last
export const awayShare = 0.25;
const none: Control = { mode: "none" };
// Awards Past This Many Take A Second Column
const awardsPerColumn = 6;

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

// Last Placed Picks, Away Players Skipped, Ties Broken At Random
const chooserOf = (state: FreshState) => {
    const here = state.players.filter((player) => !player.gone && !player.watching);
    const awake = here.filter((player) => !player.away);
    const candidates = shuffle(state.random, awake.length ? awake : here);
    if (!state.played.length) return candidates[0]?.slot ?? null;
    return candidates.reduce<CursorPartyPlayer | null>((lowest, player) => (!lowest || player.score < lowest.score ? player : lowest), null)?.slot ?? null;
};

const begin = (state: FreshState, id: string, now: number) => {
    // Late Joiners Start Now, At The Lowest Score, Returning Players Keep A Higher One
    const scores = state.players.filter((player) => !player.gone && !player.watching).map((player) => player.score);
    const lowest = scores.length ? Math.min(...scores) : 0;
    for (const player of state.players.filter((entry) => entry.watching && !entry.gone)) {
        player.watching = false;
        player.score = Math.max(player.score, lowest);
    }
    const slots = state.players.filter((player) => !player.gone).map((player) => player.slot);
    state.phase = "warmUp";
    state.gameId = id;
    state.endsAt = now + warmUpFor;
    state.game = miniGameOf(id).start(slots, state.random, state.endsAt, spotsFor(slots));
    state.ticks = 0;
    state.awayTicks = {};
    // Runners Wait On Their Spots, Every Page Counts Together
    snapRunners(state);
    for (let count = countFrom; count > 0; count--) state.effects.push({ kind: "sound", name: "count", at: state.endsAt - count * 1000 });
    state.effects.push({ kind: "sound", name: "go", at: state.endsAt });
    state.effects.push({ kind: "note", text: `Started ${miniGameOf(id).title}, Mini Game ${state.played.length + 1} Of ${state.total}` });
    state.offer = [];
    state.chooser = null;
};

const choose: (state: FreshState, now: number) => asserts state is CursorPartyState = (state, now) => {
    // Two Not Played Yet, Each Mini Game Once A Party
    state.phase = "choosing";
    state.offer = shuffle(
        state.random,
        miniGames.map((miniGame) => miniGame.id).filter((id) => !state.played.includes(id)),
    ).slice(0, 2);
    state.chooser = chooserOf(state);
    state.endsAt = now + chooseFor;
};

// Each Award Goes To One Player, Larger Sample Wins Ties
const winnerOf = <Entry extends AwardEntry>(random: Random, lowest: boolean, entries: Entry[]) =>
    shuffle(random, entries).reduce<Entry | null>((best, entry) => {
        if (!best) return entry;
        const better = lowest ? entry.value < best.value : entry.value > best.value;
        return better || (entry.value === best.value && (entry.weight ?? 0) > (best.weight ?? 0)) ? entry : best;
    }, null);

// The Choosing Passes On At Once, With Time To Read
const passChoice = (state: CursorPartyState, slot: number, now: number) => {
    if (state.phase !== "choosing" || state.chooser !== slot) return;
    state.chooser = chooserOf(state);
    state.endsAt = Math.max(state.endsAt, now + passedFor);
};

// Placement Points, The Last Mini Game Counts Double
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
    const factor = state.played.length === state.total - 1 ? 2 : 1;
    for (const player of state.players) {
        player.gained = (points[player.slot] ?? 0) * factor;
        player.score += player.gained;
    }
    state.results = {
        game: state.gameId!,
        doubled: factor === 2,
        rows: standings.map((standing) => ({ slot: standing.slot, place: 1 + standings.filter((other) => other.score > standing.score).length })).sort((first, second) => first.place - second.place || first.slot - second.slot),
    };
    const award = miniGame.award(state.game!);
    const playing = (slot: number) => playerOf(state, slot) && !playerOf(state, slot)!.gone && !satOut(slot);
    const winner = award && winnerOf(state.random, award.lowest, award.entries.filter((entry) => playing(entry.slot)));
    // The Name Stays With The Award, Whoever Takes The Seat
    if (winner) state.awards.push({ title: award.title, slot: winner.slot, name: playerOf(state, winner.slot)!.name, text: winner.text });
    state.effects.push({ kind: "note", text: `Finished ${miniGame.title}, ${state.results.rows.map((row) => `${playerOf(state, row.slot)!.name} ${ordinal(row.place)}`).join(", ")}${factor === 2 ? ", Double Points" : ""}` });
    state.played.push(state.gameId!);
    state.gameId = null;
    state.game = null;
    state.phase = "results";
    state.endsAt = now + resultsFor;
};

// After The Results Comes The Next Choice Or The Podium
const afterResults = (state: CursorPartyState, now: number) => {
    state.results = null;
    if (state.played.length < state.total) {
        choose(state, now);
        return;
    }
    state.phase = "podium";
    state.endsAt = now + podiumFor;
    state.effects.push({ kind: "sound", name: "win" }, { kind: "note", text: `Finished Cursor Party, ${standingsText(state.players.filter((player) => !player.gone && !player.watching))}` });
};

const ordinal = (place: number) => (place === 1 ? "1st" : place === 2 ? "2nd" : place === 3 ? "3rd" : `${place}th`);

const standingsOf = (view: CursorPartyView) => view.players.filter((player) => !player.watching).sort((first, second) => second.score - first.score || first.slot - second.slot);

// Cards And Podium Stand Clear Of The Score Row
const floor = boardHeight - (hudHeight - pillHeight) / 2 - pillHeight - gap;
// Awards Centre Between The Hud And The Score Row
const middle = (hudHeight + floor + gap) / 2;

const scoresOf = (players: CursorPartyPlayer[], valueOf: (player: CursorPartyPlayer) => string) => players.map((player) => ({ slot: player.slot, name: player.name, value: valueOf(player), away: player.away }));

// Mini Games As Cards In Three Rows Under The Panel, Played Ones Faded
const drawLineup = (context: CanvasRenderingContext2D, view: CursorPartyView) => {
    const rows = 3;
    const perRow = Math.ceil(miniGames.length / rows);
    const width = (boardWidth - edge * 2 - gap * (perRow - 1)) / perRow;
    const height = pillHeight;
    // A Shorter Last Row Sits Centred
    const shortBy = (place: number) => perRow - Math.min(perRow, miniGames.length - place + (place % perRow));
    const boxes = miniGames.map((miniGame, place) => ({ x: edge + (place % perRow) * (width + gap) + (shortBy(place) * (width + gap)) / 2, y: floor - height * rows - gap * (rows - 1) + Math.floor(place / perRow) * (height + gap), width, height, radius: radii.pill }));
    drawBoxes(context, boxes);
    miniGames.forEach((miniGame, place) => {
        // Long Titles Shrink To Fit Their Card, Never Cut
        const size = Math.min(sizes.label, Math.floor((sizes.label * (width - gap * 2)) / textWidth(context, miniGame.title, sizes.label, 700)));
        drawText(context, miniGame.title, boxes[place].x + width / 2, boxes[place].y + height / 2, { size, weight: 700, colour: view.played.includes(miniGame.id) ? colours.textFaint : colours.text, align: "center" });
    });
};

const drawPodium = (context: CanvasRenderingContext2D, view: CursorPartyView) => {
    const top = standingsOf(view).slice(0, 3);
    // Tied Players Stand At The Same Height
    const heights = [360, 260, 190];
    const blocks = [
        { place: 0, x: boardWidth / 2 },
        { place: 1, x: boardWidth / 2 - 320 },
        { place: 2, x: boardWidth / 2 + 320 },
    ]
        .filter((block) => top[block.place])
        .map((block) => ({ ...block, height: heights[top.findIndex((other) => other.score === top[block.place].score)] }));
    drawBoxes(
        context,
        blocks.map((block) => ({ x: block.x - 140, y: floor - block.height, width: 280, height: block.height, radius: radii.panel })),
    );
    drawMarkers(
        context,
        blocks.map((block) => ({ slot: top[block.place].slot, x: block.x, y: floor - block.height - 96, size: 32 })),
    );
    for (const block of blocks) {
        const player = top[block.place];
        const y = floor - block.height;
        // Everyone Tied For Third Stands On Its Block
        const names = block.place === 2 ? standingsOf(view).slice(2).filter((other) => other.score === player.score).map((other) => other.name).join(" & ") : player.name;
        drawText(context, fitText(context, names, 360, sizes.title, 700), block.x, y - 36, { size: sizes.title, weight: 700, align: "center" });
        drawText(context, String(top.findIndex((other) => other.score === player.score) + 1), block.x, y + 64, { size: sizes.display, weight: 700, colour: colours.accent, align: "center" });
        drawText(context, `${player.score} Points`, block.x, y + 128, { size: sizes.body, colour: colours.textSoft, align: "center" });
    }
};

const drawAwards = (context: CanvasRenderingContext2D, view: CursorPartyView) => {
    if (!view.awards.length) {
        drawText(context, "No awards this time", boardWidth / 2, middle, { size: sizes.heading, weight: 700, colour: colours.textSoft, align: "center" });
        return;
    }
    // One Column Of Rows, Two Past Six Awards
    const columns = view.awards.length > awardsPerColumn ? 2 : 1;
    const rows = Math.ceil(view.awards.length / columns);
    const width = columns === 1 ? 1200 : (boardWidth - edge * 2 - gap) / 2;
    const height = 104;
    const top = middle - (rows * (height + gap) - gap) / 2;
    const left = columns === 1 ? 360 : edge;
    // Title, Shape And Name, Then The Number Right
    const markerAt = columns === 1 ? 540 : 360;
    const nameWidth = columns === 1 ? 440 : 200;
    const boxes = view.awards.map((award, place) => ({ x: left + Math.floor(place / rows) * (width + gap), y: top + (place % rows) * (height + gap), width, height, radius: radii.panel }));
    drawBoxes(context, boxes);
    drawMarkers(
        context,
        view.awards.map((award, place) => ({ slot: award.slot, x: boxes[place].x + markerAt, y: boxes[place].y + height / 2, size: 20 })),
    );
    view.awards.forEach((award, place) => {
        const { x, y } = boxes[place];
        const name = award.name ?? view.players.find((player) => player.slot === award.slot)?.name ?? "";
        drawText(context, award.title, x + 40, y + height / 2, { size: sizes.heading, weight: 700, colour: colours.accent });
        drawText(context, fitText(context, name, nameWidth, sizes.title, 700), x + markerAt + 44, y + height / 2, { size: sizes.title, weight: 700 });
        drawText(context, award.text, x + width - 40, y + height / 2, { size: sizes.title, colour: colours.textSoft, align: "right" });
    });
};

export default {
    id: "cursorParty",
    title: "Cursor Party",
    fewest: 2,
    most: 10,

    start: (players, { seed, now, long }) => {
        const state: FreshState = {
            random: seeded(seed),
            effects: [],
            players: players.map((player) => ({ slot: player.slot, name: player.name, score: 0, gained: 0, away: Boolean(player.away), gone: false, watching: false })),
            // Short Plays 6 Of The Mini Games, Long 12
            total: long ? 12 : 6,
            played: [],
            awards: [],
            offer: [],
            chooser: null,
            results: null,
            gameId: null,
            game: null,
            ticks: 0,
            awayTicks: {},
            over: false,
        };
        choose(state, now);
        return state;
    },

    input: (state, slot, message, now) => {
        if (!message) return state;
        if (state.phase === "choosing" && slot === state.chooser && message.kind === "pick" && typeof message.game === "string" && state.offer.includes(message.game)) begin(state, message.game, now);
        else if (state.phase === "play" && message.kind === "click") miniGameOf(state.gameId).click?.(state.game!, slot, message, now, state.effects);
        return state;
    },

    tick: (state, now, positions = {}, lags = {}) => {
        if (state.phase === "choosing" && now >= state.endsAt) begin(state, state.offer[0], now);
        else if (state.phase === "warmUp" && now >= state.endsAt) state.phase = "play";
        else if (state.phase === "play") {
            const miniGame = miniGameOf(state.gameId);
            // Away Players Sit Out The Running Mini Game
            const away = new Set(state.players.filter((player) => player.away).map((player) => player.slot));
            state.game!.away = away;
            // Every Tick Is The Same Step, So Ticks Add Up Away Time
            state.ticks += 1;
            for (const slot of away) state.awayTicks[slot] = (state.awayTicks[slot] ?? 0) + 1;
            // Object.entries Forgets Key Types, The Kept Ones Are Still Positions
            const present = Object.fromEntries(Object.entries(positions).filter(([slot]) => !away.has(Number(slot)))) as Positions;
            miniGame.tick(state.game!, now, present, lags, state.effects);
            if (miniGame.done(state.game!, now)) finish(state, now);
        } else if (state.phase === "results" && now >= state.endsAt) afterResults(state, now);
        else if (state.phase === "podium" && now >= state.endsAt) {
            state.phase = "awards";
            state.endsAt = now + awardsFor;
        } else if (state.phase === "awards" && now >= state.endsAt) state.over = true;
        return state;
    },

    view: (state, now) => {
        const miniGame = state.gameId ? miniGameOf(state.gameId) : null;
        const game = miniGame ? miniGame.view(state.game!, now) : null;
        return {
            phase: state.phase,
            endsAt: state.endsAt,
            number: Math.min(state.played.length + 1, state.total),
            total: state.total,
            played: state.played,
            chooser: state.chooser,
            offer: state.phase === "choosing" ? state.offer : [],
            results: state.results,
            gameId: state.gameId,
            game,
            music: state.phase === "play" && game?.music !== false,
            // Away Runners Fade Like Their Score Pill, Games Ignore Them
            marks: { ...miniGame?.marks?.(state.game!, now), ...Object.fromEntries(state.players.filter((player) => player.away && !player.gone).map((player) => [player.slot, { ghost: true }])) },
            players: state.players.map(({ slot, name, score, gained, away, gone, watching }) => ({ slot, name, score, gained, away, gone, watching })),
            awards: state.phase === "awards" ? state.awards : [],
        };
    },

    secret: () => null,

    control: (view, secret, slot, now) => {
        if (!view.game) return none;
        const player = view.players.find((entry) => entry.slot === slot);
        if (!player || player.watching || player.gone) return none;
        const control = miniGameOf(view.gameId).control(view.game, slot, now);
        // Nobody Moves Before Go, A Click Still Captures The Mouse
        return view.phase === "warmUp" ? { ...control, frozen: true } : control;
    },

    panel: (view, secret, slot) => {
        if (view.phase === "results" && view.results) {
            const nameOf = (rowSlot: number) => view.players.find((player) => player.slot === rowSlot);
            return {
                title: `${miniGameOf(view.results.game).title} Results`,
                text: view.results.doubled ? "This one counted double" : null,
                items: view.results.rows.map((row) => ({ id: `row${row.slot}`, label: `${ordinal(row.place)}  ${nameOf(row.slot)?.name ?? ""}`, detail: `+${nameOf(row.slot)?.gained ?? 0} Points, ${nameOf(row.slot)?.score ?? 0} Total`, slot: row.slot, ...(row.place === 1 ? { state: "win" } : {}) })),
                endsAt: view.endsAt,
            };
        }
        if (view.phase !== "choosing") return null;
        const mine = slot === view.chooser;
        const chooser = view.players.find((player) => player.slot === view.chooser);
        return {
            title: mine ? "Pick The Next Game" : chooser ? `${chooser.name} Is Choosing` : "Picking The Next Game",
            text: `Mini Game ${view.number} of ${view.total}`,
            items: view.offer.map((id) => ({ id, label: miniGameOf(id).title, detail: miniGameOf(id).blurb, ...(mine ? { message: { kind: "pick", game: id } } : {}) })),
            endsAt: view.endsAt,
        };
    },

    draw: (context, view, secret, page) => {
        drawSurface(context);
        const you = page.you ?? page.slot;
        const players = view.players.filter((player) => !player.watching && !player.gone);
        if (view.game) {
            const miniGame = miniGameOf(view.gameId);
            // Board.js Sends No Names, The View Holds Them
            miniGame.draw(context, view.game, { ...page, players: view.players });
            const watching = view.players.find((player) => player.slot === you)?.watching;
            const notice = watching ? { text: "Watching, you join the next game", soft: true, top: miniGame.noticeTop } : view.phase === "warmUp" && view.number === view.total ? { text: "This one counts double", top: miniGame.noticeTop } : null;
            const scores = scoresOf(players, (player) => miniGame.scoreOf(view.game!, player.slot, page.now));
            drawHud(context, { title: miniGame.title, rule: miniGame.rule, endsAt: view.phase === "warmUp" ? view.endsAt : view.game.endsAt, now: page.now, scores, you, notice });
            // 3 2 1 Then Go, Together On Every Page
            const left = view.endsAt - page.now;
            if (view.phase === "warmUp" && left > 0 && left <= countFrom * 1000) drawCount(context, String(Math.ceil(left / 1000)), Math.ceil(left / 1000) * 1000 - left);
            else if (view.phase === "play" && left <= 0 && -left < goFor) drawCount(context, "Go", -left);
            return;
        }
        if (view.phase === "choosing" || view.phase === "results") drawLineup(context, view);
        else if (view.phase === "podium") drawPodium(context, view);
        else drawAwards(context, view);
        const rule = view.phase === "choosing" ? "Last place picks, each game once" : view.phase === "results" ? "Points added to the totals" : view.phase === "podium" ? "Final Standings" : "Awards";
        drawHud(context, { title: "Cursor Party", rule, endsAt: view.endsAt, now: page.now, scores: scoresOf(standingsOf(view), (player) => String(player.score)), you });
    },

    join: (state, player) => {
        const fresh = { slot: player.slot, name: player.name, score: 0, gained: 0, away: false, gone: false, watching: true };
        const known = state.players.findIndex((entry) => entry.slot === player.slot);
        if (known < 0) state.players.push(fresh);
        // A Returning Player Keeps Their Score, Someone Else In The Seat Starts At 0
        else if (state.players[known].gone) state.players[known] = player.returning ? { ...state.players[known], name: player.name, gone: false, away: false, watching: true } : fresh;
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
} satisfies GameModule<CursorPartyState, CursorPartyView, null>;

import type { Award, AwardEntry, Control, Effect, GameModule, Marks, MiniGame, MiniGameState, Positions, Random } from "../Contract.ts";
import { drawMarkers, placementPoints, standingsText } from "../Players.ts";
import { seeded, shuffle } from "../Random.ts";
import { boardHeight, boardWidth, colours, drawBoxes, drawHud, drawSurface, drawText, fitText, gap, hudHeight, pillHeight, radii, sizes } from "../Theme.ts";
import CashOut from "./CashOut.ts";
import CursorTag from "./CursorTag.ts";
import KingOfTheHill from "./KingOfTheHill.ts";
import MazeRace from "./MazeRace.ts";
import PaintGrab from "./PaintGrab.ts";
import TargetRush from "./TargetRush.ts";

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
type MiniView = { endsAt: number | null };

// Any Of The Six, As Cursor Party Calls It
type PartyMiniGame = MiniGame<MiniGameState, MiniView>;

export interface CursorPartyState {
    random: Random;
    effects: Effect[];
    players: CursorPartyPlayer[];
    played: string[];
    awards: CursorPartyAward[];
    offer: string[];
    chooser: number | null;
    results: CursorPartyResults | null;
    gameId: string | null;
    game: MiniGameState | null;
    over: boolean;
    phase: CursorPartyPhase;
    endsAt: number;
}

// Before The First Choice There Is No Phase And No Timer Yet
type FreshState = Omit<CursorPartyState, "phase" | "endsAt"> & Partial<Pick<CursorPartyState, "phase" | "endsAt">>;

export interface CursorPartyView {
    phase: CursorPartyPhase;
    endsAt: number;
    number: number;
    played: string[];
    chooser: number | null;
    offer: string[];
    results: CursorPartyResults | null;
    gameId: string | null;
    game: MiniView | null;
    marks: Marks;
    players: CursorPartyPlayer[];
    awards: CursorPartyAward[];
}

export const miniGames = [TargetRush, CursorTag, MazeRace, KingOfTheHill, PaintGrab, CashOut];
export const chooseFor = 10000;
export const warmUpFor = 5000;
export const podiumFor = 10000;
export const awardsFor = 10000;
export const resultsFor = 4000;
export const passedFor = 5000;
const awardOrder = ["Sharpshooter", "Slippery", "Bulldozer", "Daredevil", "Speedrunner"];
const none: Control = { mode: "none" };

// The One Cast: Each Mini Game Takes Only Its Own State And View, And Cursor Party Hands It Back What It Made Itself
const miniGameOf = (id: string | null) => miniGames.find((miniGame) => miniGame.id === id) as unknown as PartyMiniGame;
const playerOf = (state: CursorPartyState, slot: number) => state.players.find((player) => player.slot === slot);
export const warmUpOf = (miniGame: { warmUp?: number }) => miniGame.warmUp ?? warmUpFor;

// Start Spots On A Wide Ring, Clear Of Every Pillar
const spotsFor = (slots: number[]) =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(960 + Math.cos(angle) * 760), y: Math.round(576 + Math.sin(angle) * 400) }];
        }),
    );

const snapRunners = (state: CursorPartyState) => {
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
    // Late Joiners Start Now, At The Lowest Score
    const scores = state.players.filter((player) => !player.gone && !player.watching).map((player) => player.score);
    const lowest = scores.length ? Math.min(...scores) : 0;
    for (const player of state.players.filter((entry) => entry.watching && !entry.gone)) {
        player.watching = false;
        player.score = lowest;
    }
    const slots = state.players.filter((player) => !player.gone).map((player) => player.slot);
    state.phase = "warmUp";
    state.gameId = id;
    state.endsAt = now + warmUpOf(miniGameOf(id));
    state.game = miniGameOf(id).start(slots, state.random, state.endsAt, spotsFor(slots));
    state.effects.push({ kind: "note", text: `Started ${miniGameOf(id).title}, Mini Game ${state.played.length + 1} Of ${miniGames.length}` });
    state.offer = [];
    state.chooser = null;
};

const choose: (state: FreshState, now: number) => asserts state is CursorPartyState = (state, now) => {
    const left = miniGames.map((miniGame) => miniGame.id).filter((id) => !state.played.includes(id));
    if (left.length === 1) {
        begin(state, left[0], now);
        return;
    }
    state.phase = "choosing";
    state.offer = shuffle(state.random, left).slice(0, 2);
    state.chooser = chooserOf(state);
    state.endsAt = now + chooseFor;
};

// Each Award Goes To One Player, Larger Sample Wins Ties
const winnerOf = (random: Random, award: Award) =>
    shuffle(random, award.entries).reduce<AwardEntry | null>((best, entry) => {
        if (!best) return entry;
        const better = award.lowest ? entry.value < best.value : entry.value > best.value;
        return better || (entry.value === best.value && (entry.weight ?? 0) > (best.weight ?? 0)) ? entry : best;
    }, null);

// The Choosing Passes On At Once, With Time To Read
const passChoice = (state: CursorPartyState, slot: number, now: number) => {
    if (state.phase !== "choosing" || state.chooser !== slot) return;
    state.chooser = chooserOf(state);
    state.endsAt = Math.max(state.endsAt, now + passedFor);
};

// Placement Points, The Sixth Mini Game Counts Double
const finish = (state: CursorPartyState, now: number) => {
    const miniGame = miniGameOf(state.gameId);
    // Leavers Are Not Ranked, Whoever Is Away At The End Places Below Everyone Who Played
    const standings = miniGame
        .standings(state.game!)
        .filter((standing) => !playerOf(state, standing.slot)?.gone)
        .map((standing) => (playerOf(state, standing.slot)?.away ? { ...standing, score: -Infinity } : standing));
    const points = placementPoints(standings);
    const factor = state.played.length === miniGames.length - 1 ? 2 : 1;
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
    const playing = (slot: number) => playerOf(state, slot) && !playerOf(state, slot)!.gone && !playerOf(state, slot)!.away;
    const winner = award && winnerOf(state.random, { ...award, entries: award.entries.filter((entry) => playing(entry.slot)) });
    // The Name Stays With The Award, Whoever Sits In That Seat Later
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
    if (state.played.length < miniGames.length) {
        choose(state, now);
        return;
    }
    state.awards.sort((first, second) => awardOrder.indexOf(first.title) - awardOrder.indexOf(second.title));
    state.phase = "podium";
    state.endsAt = now + podiumFor;
    state.effects.push({ kind: "sound", name: "win" }, { kind: "note", text: `Finished Cursor Party, ${standingsText(state.players.filter((player) => !player.gone && !player.watching))}` });
};

const ordinal = (place: number) => (place === 1 ? "1st" : place === 2 ? "2nd" : place === 3 ? "3rd" : `${place}th`);

const standingsOf = (view: CursorPartyView) => view.players.filter((player) => !player.watching).sort((first, second) => second.score - first.score || first.slot - second.slot);

// Cards And Podium Stand Clear Of The Score Row
const floor = boardHeight - (hudHeight - pillHeight) / 2 - pillHeight - gap;

const scoresOf = (players: CursorPartyPlayer[], valueOf: (player: CursorPartyPlayer) => string) => players.map((player) => ({ slot: player.slot, name: player.name, value: valueOf(player), away: player.away }));

// The Six Mini Games As Cards, Played Ones Faded
const drawLineup = (context: CanvasRenderingContext2D, view: CursorPartyView) => {
    const width = 280;
    const height = 72;
    const boxes = miniGames.map((miniGame, place) => ({ x: boardWidth / 2 + (place - (miniGames.length - 1) / 2) * (width + gap) - width / 2, y: floor - height, width, height, radius: radii.panel }));
    drawBoxes(context, boxes);
    miniGames.forEach((miniGame, place) => drawText(context, miniGame.title, boxes[place].x + width / 2, floor - height / 2, { size: sizes.body, weight: 700, colour: view.played.includes(miniGame.id) ? colours.textFaint : colours.text, align: "center" }));
};

const drawPodium = (context: CanvasRenderingContext2D, view: CursorPartyView) => {
    const top = standingsOf(view).slice(0, 3);
    // Tied Players Stand At The Same Height
    const heights = [360, 260, 190];
    const blocks = [
        { place: 0, x: 960 },
        { place: 1, x: 640 },
        { place: 2, x: 1280 },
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
        // Everyone Level With The Third Stands On Its Block, Not Only The Lowest Seat
        const names = block.place === 2 ? standingsOf(view).slice(2).filter((other) => other.score === player.score).map((other) => other.name).join(" & ") : player.name;
        drawText(context, fitText(context, names, 360, sizes.title, 700), block.x, y - 36, { size: sizes.title, weight: 700, align: "center" });
        drawText(context, String(top.findIndex((other) => other.score === player.score) + 1), block.x, y + 64, { size: sizes.display, weight: 700, colour: colours.accent, align: "center" });
        drawText(context, `${player.score} Points`, block.x, y + 128, { size: sizes.body, colour: colours.textSoft, align: "center" });
    }
};

const drawAwards = (context: CanvasRenderingContext2D, view: CursorPartyView) => {
    if (!view.awards.length) {
        drawText(context, "No Awards This Time", 960, 544, { size: sizes.heading, weight: 700, colour: colours.textSoft, align: "center" });
        return;
    }
    const width = 1200;
    const height = 104;
    const top = 544 - (view.awards.length * (height + gap) - gap) / 2;
    const boxes = view.awards.map((award, place) => ({ x: 360, y: top + place * (height + gap), width, height, radius: radii.panel }));
    drawBoxes(context, boxes);
    drawMarkers(
        context,
        view.awards.map((award, place) => ({ slot: award.slot, x: 900, y: boxes[place].y + height / 2, size: 20 })),
    );
    view.awards.forEach((award, place) => {
        const y = boxes[place].y + height / 2;
        const name = award.name ?? view.players.find((player) => player.slot === award.slot)?.name ?? "";
        drawText(context, award.title, 400, y, { size: sizes.heading, weight: 700, colour: colours.accent });
        drawText(context, fitText(context, name, 440, sizes.title, 700), 944, y, { size: sizes.title, weight: 700 });
        drawText(context, award.text, 1520, y, { size: sizes.title, colour: colours.textSoft, align: "right" });
    });
};

export default {
    id: "cursorParty",
    title: "Cursor Party",
    fewest: 2,
    most: 8,

    start: (players, { seed, now }) => {
        const state: FreshState = {
            random: seeded(seed),
            effects: [],
            players: players.map((player) => ({ slot: player.slot, name: player.name, score: 0, gained: 0, away: Boolean(player.away), gone: false, watching: false })),
            played: [],
            awards: [],
            offer: [],
            chooser: null,
            results: null,
            gameId: null,
            game: null,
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
        else if (state.phase === "warmUp" && now >= state.endsAt) {
            state.phase = "play";
            snapRunners(state);
        } else if (state.phase === "play") {
            const miniGame = miniGameOf(state.gameId);
            // Away Players Sit Out The Running Mini Game
            const away = new Set(state.players.filter((player) => player.away).map((player) => player.slot));
            state.game!.away = away;
            // Object.entries Forgets Which Key Held What, The Kept Ones Are Still Positions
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
        return {
            phase: state.phase,
            endsAt: state.endsAt,
            number: Math.min(state.played.length + 1, miniGames.length),
            played: state.played,
            chooser: state.chooser,
            offer: state.phase === "choosing" ? state.offer : [],
            results: state.results,
            gameId: state.gameId,
            game: miniGame ? miniGame.view(state.game!, now) : null,
            // Away Runners Fade Like Their Score Pill, The Games Ignore Them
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
        return miniGameOf(view.gameId).control(view.game, slot, now);
    },

    panel: (view, secret, slot) => {
        if (view.phase === "results" && view.results) {
            const nameOf = (rowSlot: number) => view.players.find((player) => player.slot === rowSlot);
            return {
                title: `${miniGameOf(view.results.game).title} Results`,
                text: view.results.doubled ? "This One Counted Double" : null,
                items: view.results.rows.map((row) => ({ id: `row${row.slot}`, label: `${ordinal(row.place)}  ${nameOf(row.slot)?.name ?? ""}`, detail: `+${nameOf(row.slot)?.gained ?? 0} Points, ${nameOf(row.slot)?.score ?? 0} Total`, slot: row.slot, ...(row.place === 1 ? { state: "win" } : {}) })),
                endsAt: view.endsAt,
            };
        }
        if (view.phase !== "choosing") return null;
        const mine = slot === view.chooser;
        const chooser = view.players.find((player) => player.slot === view.chooser);
        return {
            title: mine ? "Pick The Next Game" : chooser ? `${chooser.name} Is Choosing` : "Picking The Next Game",
            text: `Mini Game ${view.number} Of ${miniGames.length}`,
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
            const notice = watching ? { text: "Watching, You Join The Next Game", soft: true, top: miniGame.noticeTop } : view.phase === "warmUp" ? { text: view.number === miniGames.length ? "Warm Up, This One Counts Double" : "Warm Up, Nothing Counts Yet", top: miniGame.noticeTop } : null;
            const scores = scoresOf(players, (player) => miniGame.scoreOf(view.game!, player.slot, page.now));
            drawHud(context, { title: miniGame.title, rule: miniGame.rule, endsAt: view.phase === "warmUp" ? view.endsAt : view.game.endsAt, now: page.now, scores, you, notice });
            return;
        }
        if (view.phase === "choosing" || view.phase === "results") drawLineup(context, view);
        else if (view.phase === "podium") drawPodium(context, view);
        else drawAwards(context, view);
        const rule = view.phase === "choosing" ? "Everyone Plays Each Game Once" : view.phase === "results" ? "Points Added To The Totals" : view.phase === "podium" ? "Final Standings" : "Awards";
        drawHud(context, { title: "Cursor Party", rule, endsAt: view.endsAt, now: page.now, scores: scoresOf(standingsOf(view), (player) => String(player.score)), you });
    },

    join: (state, player) => {
        const fresh = { slot: player.slot, name: player.name, score: 0, gained: 0, away: false, gone: false, watching: true };
        const known = state.players.findIndex((entry) => entry.slot === player.slot);
        if (known < 0) state.players.push(fresh);
        else if (state.players[known].gone) state.players[known] = fresh;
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

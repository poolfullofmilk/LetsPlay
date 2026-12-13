// Run: node Tests/Games/Bots.ts <id> <players> <seeds>, Prints Bot Play
import { pathToFileURL } from "node:url";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import cursorParty, { miniGames } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import type { CursorPartyState } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import { boards } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureMap.ts";
import treasureTrail from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureTrail.ts";
import type { Harness } from "../games.ts";

const frame = 1000 / 60;
const longest = 200000;

interface Played {
    seconds: number;

    // Pixels Each Seat Moved, And What It Clicked
    moved: number[];
    clicked: number[];
    faults: string[];
}

const seats = (count: number) => Array.from({ length: count }, (_, slot) => ({ slot, name: `Bot ${slot}` }));

// Small Host Without Lag, Applying The Real Host's Rules
const host = (module: typeof cursorParty, started: CursorPartyState, count: number, seed: number, over: (state: CursorPartyState) => boolean, most: number): Played => {
    let state = started;
    const moved = Array.from({ length: count }, () => 0);
    const clicked = Array.from({ length: count }, () => 0);
    const faults: string[] = [];
    const last: Positions = {};
    const reported: Positions = {};
    const dashed: { [slot: number]: number } = {};
    let now = 0;
    const bots = seats(count).map(({ slot }) =>
        botOf(slot, seed, (message) => {
            if (message.kind === "run" || message.kind === "point") {
                const spot = { x: Number(message.x), y: Number(message.y) };
                if (!Number.isFinite(spot.x) || !Number.isFinite(spot.y)) faults.push(`seat ${slot} went to ${message.x}, ${message.y}`);
                const before = last[slot];
                // A Dash Lasts 300 Ms, As Runner.ts Has It
                if (message.dash === true) dashed[slot] = now + 300;
                reported[slot] = { ...spot, dashing: now < (dashed[slot] ?? 0) || undefined, from: before && { x: before.x, y: before.y } };
                if (before) moved[slot] += Math.hypot(spot.x - before.x, spot.y - before.y);
                last[slot] = spot;
            } else if (message.kind === "click") {
                clicked[slot] += 1;
                state = module.input(state, slot, { ...message, lag: 0 }, now);
            } else state = module.input(state, slot, message, now);
        }),
    );
    let positions: Positions = {};
    for (; now < most && !over(state); now += frame) {
        const view = module.view(state, now);
        for (const [slot, bot] of bots.entries()) {
            const secret = module.secret(state, slot, now);
            const control = module.control(view, secret, slot, now);
            if (control.mode === "none") delete reported[slot];
            bot.step((page) => module.bot(view, secret, page), control, positions, now);
        }
        positions = Object.fromEntries(Object.entries(reported).map(([slot, spot]) => [slot, { ...spot! }]));
        state.effects.length = 0;
        state = module.tick(state, now, positions, {});
        for (const effect of state.effects) if (effect.kind === "snap" || effect.kind === "push" || effect.kind === "stun") bots[effect.slot].effect(effect, now);
    }
    if (!over(state)) faults.push("never ended");
    return { seconds: now / 1000, moved, clicked, faults };
};

// Straight To The Mini Game Asked For, Everyone Ready
const play = (id: string, count: number, seed: number) => {
    const state = cursorParty.start(seats(count), { seed, now: 0 });
    state.offer = [id];
    cursorParty.input(state, state.chooser!, { kind: "pick", game: id }, 0);
    state.ready = seats(count).map((seat) => seat.slot);
    const played = host(cursorParty, state, count, seed, (current) => current.phase === "results", longest);
    return { ...played, rows: state.results?.rows ?? [] };
};

// Whole Party From First Choice To Last Award
const party = (module: typeof cursorParty, count: number, seed: number, length: string, map?: string) => {
    const state = module.start(seats(count), { seed, now: 0, length, map });
    return { ...host(module, state, count, seed, (current) => current.over, 2 * 3600 * 1000), state };
};

export const run = async ({ check }: Harness): Promise<void> => {
    const idle: string[] = [];
    const without = (miniGames as readonly { title: string; bot?: unknown }[]).filter((miniGame) => !miniGame.bot).map((miniGame) => miniGame.title);
    for (const miniGame of miniGames) {
        for (const count of [2, 6]) {
            const { rows, moved, clicked, faults } = play(miniGame.id, count, 5);
            const asleep = moved.filter((pixels, slot) => pixels < 100 && !clicked[slot]).length;
            if (faults.length || rows.length !== count || asleep) idle.push(`${miniGame.title} with ${count}: ${faults[0] ?? `${rows.length} ranked, ${asleep} asleep`}`);
        }
    }
    check("every mini game says how a bot plays it", !without.length, without.join(", "));
    check("bots play every mini game to its end, none standing still", !idle.length, idle.join("; "));
    const trails = boards.map((board, place) => ({ board: board.id, ...party(treasureTrail, 3, place + 1, "short", board.id) }));
    const treasures = trails.map(({ state }) => Object.values(state.treasure!.held).reduce<number>((sum, held) => sum + (held ?? 0), 0));
    check("bots play a whole Treasure Trail on every board, picking up gems", trails.every((trail) => !trail.faults.length && trail.state.played.length === trail.state.total) && treasures.every((count) => count >= 3), trails.map((trail, place) => `${trail.board} ${(trail.seconds / 60).toFixed(1)} m, ${treasures[place]} treasures ${trail.faults.join()}`).join("; "));
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const [id, players = "4", seeds = "3", length = "short"] = process.argv.slice(2);
    const whole = [cursorParty, treasureTrail].find((module) => module.id === id);
    for (let seed = 1; seed <= Number(seeds); seed++) {
        if (whole) {
            const { seconds, faults, state } = party(whole, Number(players), seed, length);
            console.log(`seed ${seed}, ${(seconds / 60).toFixed(1)} m: ${state.players.map((player) => `${player.score} stars${state.treasure ? ` ${state.treasure.held[player.slot] ?? 0} treasures` : ""}`).join(" | ")}; ${state.played.join(" ")}${faults.length ? `; FAULTS ${faults.slice(0, 3).join(", ")}` : ""}`);
            continue;
        }
        const { rows, seconds, moved, clicked, faults } = play(id, Number(players), seed);
        console.log(`seed ${seed}, ${seconds.toFixed(1)} s: ${rows.map((row) => `${row.place}. ${row.result}`).join(" | ")}; moved ${moved.map(Math.round).join(" ")}; clicks ${clicked.join(" ")}${faults.length ? `; FAULTS ${faults.slice(0, 3).join(", ")}` : ""}`);
    }
}

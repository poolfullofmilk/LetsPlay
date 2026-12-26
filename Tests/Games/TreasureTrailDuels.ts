import type { Harness } from "../Shared.ts";
import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import type { CursorPartyState } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";
import { botDuel, clickDuel, drawDuel, duelKinds, duelSound, goOf, newDuel, tickDuel } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Duel.ts";
import type { Duel, DuelKind } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Duel.ts";
import { boardOf, waysFrom } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Map.ts";
import type { Board } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Map.ts";
import TreasureTrail from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/TreasureTrail.ts";
import { tumbleFor } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Turn.ts";
import type { Go, Treasure } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Turn.ts";
import { average, frame, survivesJson } from "../Shared.ts";
import { clickOn, hubOf, staged } from "./TreasureTrail.ts";

type Plays = (duel: Duel, slot: number, time: number, now: number) => boolean;

const fight = (kind: DuelKind, seed: number, plays: Plays, { away = [], gone = [], lags = [0, 0], from = 0 }: { away?: number[]; gone?: number[]; lags?: number[]; from?: number } = {}) => {
    const effects: Effect[] = [];
    const duel = newDuel(kind, [0, 1], seeded(seed), 1000, effects);
    const goAt = effects.flatMap((effect) => (effect.kind === "sound" && effect.name === "go" ? [effect.at!] : []))[0];
    const players = [0, 1].map((slot) => ({ slot, away: away.includes(slot), gone: false }));
    const late: { at: number; slot: number; seen: number }[] = [];
    let now = 1000;
    for (; duel.endsAt === null && now < 60000; now += frame) {
        for (const player of players) player.gone = gone.includes(player.slot) && now > goAt + from;
        for (const slot of [0, 1]) if (plays(duel, slot, now - goAt, now)) late.push({ at: now + lags[slot], slot, seen: now });
        for (const click of late.splice(0).toSorted((one, other) => one.at - other.at)) click.at <= now ? clickDuel(duel, click.slot, Math.max(click.seen, now - grace)) : late.push(click);
        tickDuel(duel, players, now, effects);
    }
    return { duel, effects, took: now - goAt, sounds: effects.flatMap((effect) => (effect.kind === "sound" ? [effect.name] : [])) };
};

const every = (gaps: readonly number[]): Plays => {
    const last = [-Infinity, -Infinity];
    return (_, slot, time) => {
        if (time < 0 || time < last[slot] + gaps[slot]) return false;
        last[slot] = time;
        return true;
    };
};
const once = (times: readonly number[]): Plays => {
    const done = [false, false];
    return (_, slot, time) => !done[slot] && time >= times[slot] && (done[slot] = true);
};
const bots: Plays = (duel, slot, _, now) => botDuel(duel, slot, now) !== null;
const nobody: Plays = () => false;

const kindChecks = (check: Harness["check"]) => {
    const green = (slots: readonly number[]): Plays => (duel, slot, _, now) => slots.includes(slot) && duelSound(duel, slot, now) === "perfect";
    const [plank, level, wild] = [fight("plank", 5, green([0])), fight("plank", 5, green([0, 1])), fight("plank", 5, every([30, Infinity]))];
    check("Walk the Plank: two greens ahead win, equal ones are a draw after five passes and a pass takes one click", plank.duel.winner === 0 && plank.took < 3000 && level.duel.winner === null && level.took > 5200 && level.took < 6000 && Object.values(wild.duel.clicks[0]).length <= 5, `${plank.took.toFixed(0)} and ${level.took.toFixed(0)} ms, ${Object.values(wild.duel.clicks[0]).length} clicks`);

    const after = (waits: readonly number[]): Plays => (duel, slot, time) => time >= (duel.told.at(-1) ?? Infinity) + waits[slot] && time < (duel.told.at(-1) ?? Infinity) + waits[slot] + 40;
    const [quick, early, shy] = [fight("draw", 7, after([240, 300])), fight("draw", 7, (duel, slot, time, now) => (slot ? after([0, 300])(duel, slot, time, now) : time > 300 && duel.told.length < 2)), fight("draw", 7, nobody)];
    check("Quick Draw: the first click after the bell wins a round, one before it loses the round, two rounds decide and nobody clicking is a draw", quick.duel.winner === 0 && quick.duel.told.length === 2 && early.duel.winner === 1 && Math.min(...Object.values(early.duel.clicks[0])) < early.duel.told[0] && shy.duel.winner === null && shy.duel.told.length === 3, `${quick.took.toFixed(0)} ms, bells at ${quick.duel.told.join(", ")}`);

    const [pulled, even, wild14] = [fight("tug", 3, every([110, 260])), fight("tug", 3, every([150, 150])), fight("tug", 3, every([1, 75]))];
    const busiest = (duel: Duel, slot: number) => Math.max(...Object.values(duel.clicks[slot]).map((click, _, clicks) => clicks.filter((other) => other >= click && other < click + 1000).length));
    check("Tug of War: more clicks win, ten ahead win early, equal ones are a draw and 14 a second count at most", pulled.duel.winner === 0 && pulled.took < 3500 && even.duel.winner === null && even.took < 5300 && busiest(wild14.duel, 0) <= 14, `${pulled.took.toFixed(0)} ms, ${busiest(wild14.duel, 0)} a second`);

    const upTo = (most: readonly number[]): Plays => (duel, slot, time) => time > 0 && Object.values(duel.clicks[slot] ?? {}).length < most[slot] && time > (Object.values(duel.clicks[slot] ?? {}).at(-1) ?? 0) + 100;
    const [larger, burst, both] = [fight("pump", 4, upTo([12, 9])), fight("pump", 4, upTo([99, 3])), fight("pump", 4, upTo([99, 99]))];
    check("Balloon Pump: the larger balloon wins when the time is up, a burst one loses at once and two that burst together are a draw", larger.duel.winner === 0 && larger.took > 4500 && burst.duel.winner === 1 && burst.duel.told[0] === Object.values(burst.duel.clicks[0]).length && burst.took < 4000 && both.duel.winner === null && both.duel.told[0] === burst.duel.told[0], `burst at ${burst.duel.told[0]}`);

    const [nearer, fell, both2] = [fight("brake", 4, once([2300, 2100])), fight("brake", 4, once([1500, Infinity])), fight("brake", 4, nobody)];
    check("Last Brake: who stops closer to the cliff wins, who falls loses and both falling is a draw", nearer.duel.winner === 0 && fell.duel.winner === 0 && both2.duel.winner === null && both2.sounds.filter((name) => name === "fall").length === 2, `${nearer.took.toFixed(0)}, ${fell.took.toFixed(0)} ms`);

    const idle = Array.from({ length: 150 }, (_, seed) => fight("dice", seed, nobody));
    const [ties, plain] = [idle.filter(({ sounds }) => sounds.includes("slow")), idle.filter(({ sounds }) => !sounds.includes("slow"))];
    check("Dice Duel: dice nobody stops stop by themselves, the higher sum wins and a tie rolls once more", plain.length > 100 && plain.every(({ duel, took }) => duel.winner !== null && took < 3900) && ties.length > 5 && ties.every(({ took }) => took > 7000) && ties.some(({ duel }) => duel.winner !== null), `${ties.length} ties, ${idle.filter(({ duel }) => duel.winner === null).length} draws in ${idle.length}`);
};

const fairChecks = (check: Harness["check"], fakeContext: Harness["fakeContext"]) => {
    const faults: string[] = [];
    const told: string[] = [];
    for (const kind of duelKinds) {
        const played = Array.from({ length: 200 }, (_, seed) => fight(kind, seed + 1, bots));
        const [wins, draws] = [played.filter(({ duel }) => duel.winner === 0).length, played.filter(({ duel }) => duel.winner === null).length];
        const took = played.map((each) => each.took);
        const share = wins / (played.length - draws);
        told.push(`${kind} ${(average(took) / 1000).toFixed(1)} s, left ${(share * 100).toFixed(0)}%, ${draws} draws`);
        if (share < 0.4 || share > 0.6 || draws > 60 || average(took) < 2500 || average(took) > 8000 || Math.max(...took) > 12000) faults.push(kind);
    }
    check("two bots play every kind of duel to its end in 3 to 8 s, neither side ahead", !faults.length, told.join("; "));

    const [ahead, behind] = [[240, 300], [300, 240]].map((waits) => fight("draw", 7, (duel, slot, time) => time >= (duel.told.at(-1) ?? Infinity) + waits[slot] && time < (duel.told.at(-1) ?? Infinity) + waits[slot] + 40, { lags: [120, 0] }));
    const [near, far] = [0, 130].map((lag) => fight("brake", 4, once([2300, 2100]), { lags: [lag, 0] }).duel.clicks[0][0]);
    const last = fight("tug", 3, once([4980, Infinity]), { lags: [140, 0] });
    check("a click counts when its player saw it, not when it came", ahead.duel.winner === 0 && behind.duel.winner === 1 && near === far && last.duel.winner === 0, `${near} and ${far} ms`);

    const left = duelKinds.map((kind) => fight(kind, 6, bots, { gone: [0], from: 700 }));
    const empty = duelKinds.map((kind) => fight(kind, 6, nobody, { gone: [0, 1], from: 700 }));
    const away = duelKinds.map((kind) => fight(kind, 6, (duel, slot, time, now) => slot === 1 && bots(duel, slot, time, now), { away: [0] }));
    check("whoever leaves a duel loses it at once and someone Away is played", left.every(({ duel, took }) => duel.winner === 1 && took < 800) && empty.every(({ duel }) => duel.winner === null) && away.every(({ duel }) => Object.values(duel.clicks[0]).length > 0));

    for (const kind of duelKinds) for (const you of [0, 1, 2]) {
        const duel = newDuel(kind, [0, 1], seeded(3), 1000, []);
        for (let now = 1000; now < 20000; now += 170) {
            for (const slot of [0, 1]) if (botDuel(duel, slot, now)) clickDuel(duel, slot, now);
            tickDuel(duel, [0, 1].map((slot) => ({ slot, away: false, gone: false })), now, []);
            drawDuel(fakeContext(), duel, String, { you, now });
        }
    }
};

const wayOf = (board: Board) => waysFrom(board, hubOf(board), null, 3)[0].path;

const meet = (setUp: (treasure: Treasure, state: CursorPartyState, board: Board) => void = () => {}, rolled = 1) => {
    const met = staged(3, 96, (treasure, board) => (treasure.pawns[1] = wayOf(board)[0]), "frostPeak");
    met.state.players.forEach((player) => (player.score = 5));
    setUp(met.treasure, met.state, met.board);
    const go = met.turn.go!;
    TreasureTrail.input(met.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1500);
    Object.assign(go, { rolled, left: rolled });
    clickOn(met.state, 0, wayOf(met.board)[rolled - 1], go.rolledAt! + tumbleFor);
    TreasureTrail.tick(met.state, go.until, {}, {});
    return { ...met, go, way: wayOf(met.board) };
};

const settle = (met: ReturnType<typeof meet>, plays: (slot: number) => boolean) => {
    const duel = met.turn.duel!;
    let now = duel.at;
    for (; met.go.stage === "duel" && now < 60000; now += frame) {
        for (const slot of duel.slots.filter(plays)) if (botDuel(duel, slot, now)) TreasureTrail.input(met.state, slot, { kind: "click", x: 5, y: 900, lag: 0 }, now);
        TreasureTrail.tick(met.state, now, {}, {});
    }
    TreasureTrail.tick(met.state, now, {}, {});
    return { ...met, duel };
};

const boardChecks = (check: Harness["check"]) => {
    const met = meet((treasure, state) => {
        treasure.chest = { at: boardOf(treasure.board).lair, key: null, holder: 1, since: 0 };
        treasure.duels = ["tug", "plank"];
        state.players[1].score = 2;
    });
    const modes = [0, 1, 2].map((slot) => TreasureTrail.control(TreasureTrail.view(met.state, met.turn.duel!.at), null, slot, met.turn.duel!.at).mode).join();
    const won = settle(met, (slot) => slot === 0);
    check("landing on a rival starts a duel only the two of them play, for up to 3 stars and the chest's key", won.duel.kind === "tug" && won.treasure.duels.join() === "plank" && modes === "point,point,none" && won.duel.winner === 0 && won.state.players[0].score === 7 && won.state.players[1].score === 0 && won.treasure.chest!.holder === 0, JSON.stringify([modes, won.duel.winner, won.state.players.map((player) => player.score)]));

    const passing = meet(undefined, 3);
    const stopped = { at: passing.treasure.pawns[0], left: passing.go.left, stage: passing.go.stage };
    const over = settle(passing, (slot) => slot === 0);
    check("walking over a rival stops there for the duel and goes on afterwards", stopped.at === over.way[0] && stopped.left === 2 && stopped.stage === "duel" && over.go.stage === "walk" && over.go.left === 0 && over.treasure.pawns[0] === over.way[2], JSON.stringify([stopped, over.go]));

    const second = settle(meet((treasure, _, board) => (treasure.pawns[2] = wayOf(board)[1]), 3), () => false);
    const lane = meet((treasure, _, board) => {
        treasure.pawns[0] = board.start;
        treasure.pawns[1] = board.lane[1];
    });
    const [rivalAway, selfAway] = [1, 0].map((slot) => meet((_, state) => (state.players[slot].away = true)));
    check("one duel a round at most, none in the start lane and none with someone Away", second.treasure.pawns[0] === second.way[2] && second.go.rival === null && lane.turn.duel === null && rivalAway.turn.duel === null && selfAway.turn.duel === null, JSON.stringify([second.treasure.pawns[0], lane.turn.duel, rivalAway.turn.duel]));

    const taken = meet();
    TreasureTrail.leave(taken.state, 0, taken.turn.duel!.at + 100);
    TreasureTrail.join(taken.state, { slot: 0, name: "Dan", returning: false });
    TreasureTrail.tick(taken.state, taken.turn.duel?.at ?? 20000, {}, {});
    TreasureTrail.tick(taken.state, 20000 + frame, {}, {});
    check("a duel ends when someone's seat is taken", taken.turn.duel === null && (taken.turn.go as Go | null)?.slot === 1, JSON.stringify([taken.turn.duel, taken.turn.go?.slot]));

    const kinds: string[] = [];
    const many = meet();
    for (let count = 0; count < 60; count++) {
        kinds.push(many.turn.duel!.kind);
        many.turn.duel = null;
        Object.assign(many.go, { stage: "walk", rival: 1, until: 5000 + count });
        TreasureTrail.tick(many.state, 5000 + count, {}, {});
    }
    check("every kind of duel comes up and never the same twice in a row", new Set(kinds).size === duelKinds.length && kinds.every((kind, index) => kind !== kinds[index + 1]), kinds.slice(0, 12).join());

    const secret = duelKinds.map((kind) => {
        const state = meet((treasure) => (treasure.duels = [kind, "plank"]));
        const duel = state.turn.duel!;
        const shown = JSON.stringify(TreasureTrail.view(state.state, duel.at));
        const view = TreasureTrail.view(state.state, duel.at);
        return survivesJson(view) && view.treasure!.turn!.duel!.hidden.length === 0 && duel.hidden.every((number) => !shown.includes(`"hidden":[${number}`));
    });
    const bell = meet((treasure) => (treasure.duels = ["draw", "plank"]));
    const wait = bell.turn.duel!.hidden[0];
    const goAt = goOf(bell.turn.duel!);
    TreasureTrail.tick(bell.state, goAt + wait - lead - 20, {}, {});
    const before = bell.turn.duel!.told.length;
    TreasureTrail.tick(bell.state, goAt + wait - lead + 1, {}, {});
    check("no page is told a duel's secret before its time", secret.every(Boolean) && before === 0 && bell.turn.duel!.told[0] === wait, JSON.stringify([secret, before, bell.turn.duel!.told, wait]));
};

export async function run({ check, fakeContext }: Harness) {
    kindChecks(check);
    fairChecks(check, fakeContext);
    boardChecks(check);
}

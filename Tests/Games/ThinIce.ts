// Thin Ice, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import type { Effect, GameMessage, Lags, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import ThinIce, { type ThinIceGame, banks, breakBetween, breakFor, crackPause, graceFor, holdFor, iceShove, leap, middle, nudge, openAt, roundFor, rounds, showFor, speed, strengthOf, thaw, thawFrom, thawTo, tileAt, tiles } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/ThinIce.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { accept, bumpSpeed, dashMilliseconds, newRunner, pushMilliseconds, runnerRadius, shove, startDash, sweep } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardHeight, hudHeight } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";

const frame = 1000 / 60;
const goAt = 4000;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];
const gameOf = (count: number): ThinIceGame => ThinIce.start([...Array(count).keys()], seeded(count), goAt);

// Steps The Host At 60 Ticks A Second
const play = (game: ThinIceGame, from: number, to: number, positionsAt: (now: number) => Positions, lags: Lags = {}) => {
    const effects: Effect[] = [];
    for (let now = from; now < to; now += frame) ThinIce.tick(game, now, positionsAt(now), lags, effects);
    return effects;
};
const sounds = (effects: readonly Effect[], name: string) => effects.filter((effect) => effect.kind === "sound" && effect.name === name).length;

// The Tile Under The Middle And One Far Off
const centre = tiles[tileAt(middle)];
const far = tiles[0];

// A Tile Worn Through, Its Last Crack At That Moment
const wearOut = (game: ThinIceGame, tile: number, at: number) => {
    game.cracks[tile] = Array.from({ length: game.strength }, (_, crack) => at - game.iceAt - (game.strength - 1 - crack) * crackPause);
};

const lakeChecks = (check: Check) => {
    const wrong = tiles.filter((tile, index) => tileAt(tile) !== index || tileAt({ x: tile.x + 30, y: tile.y - 20 }) !== index);
    const clear = tiles.every((tile) => tile.y - 46 > hudHeight && tile.y + 46 < boardHeight - hudHeight);
    check("a lake of about 200 hexagons between the bars, each found from any point on it", tiles.length > 180 && tiles.length < 220 && !wrong.length && clear, `${tiles.length} tiles, ${wrong.length} not found`);
    // Sweeps From Middle Every Way, Ends Against Banks On Ice
    const escaped = [...Array(720).keys()].filter((way) => {
        const end = sweep(middle, { x: middle.x + Math.cos((way * Math.PI) / 360) * 2000, y: middle.y + Math.sin((way * Math.PI) / 360) * 2000 }, runnerRadius, banks);
        return tileAt(end) < 0;
    });
    check("the snow banks keep every runner on the ice", !escaped.length, `${escaped.length} of 720 ways out`);
    const faults: string[] = [];
    for (let count = 2; count <= 10; count++) {
        const starts = Object.values(gameOf(count).starts);
        if (starts.some((start, index) => tileAt(start) < 0 || starts.slice(index + 1).some((other) => Math.hypot(start.x - other.x, start.y - other.y) < 200))) faults.push(`${count} players`);
    }
    check("starts stand on the ice, 200 px apart at least", !faults.length, faults.join());
};

const crackChecks = (check: Check) => {
    // Standing Still: A Crack Every 0.8 S, Then Through
    const still = gameOf(2);
    const tile = tileAt(centre);
    play(still, goAt, goAt + holdFor - frame, () => ({ 0: centre, 1: far }));
    const held = !still.cracks[tile];
    play(still, goAt + holdFor, goAt + 3600, () => ({ 0: centre, 1: far }));
    const sankAfter = (still.out[0] ?? 0) - goAt;
    const most = holdFor + breakFor * (still.strength + 1) + graceFor + frame * 4;
    check("the ice holds 1 s after Go, then standing still cracks it through and sinks you", held && sankAfter > holdFor && sankAfter <= most, `sank ${sankAfter} ms after Go, ${most.toFixed(0)} at most`);

    // Crossing Leaves One Crack, Return Another, Opens 0.8 S After
    const game = gameOf(2);
    const beside = tiles[tile + 1];
    const from = goAt + holdFor;
    play(game, from, from + 100, () => ({ 0: centre, 1: far }));
    play(game, from + 100, from + 600, () => ({ 0: beside, 1: far }));
    const once = game.cracks[tile]?.length;
    play(game, from + 600, from + 700, () => ({ 0: centre, 1: far }));
    const opensAt = openAt(game, tile);
    check("a tile cracks each time a runner enters it and opens 0.8 s after its last crack", strengthOf(2) === 2 && once === 1 && game.cracks[tile]?.length === 2 && Math.abs(opensAt - (from + 600) - breakFor) <= frame + 1 && game.opened[0] === 1, `opens ${(opensAt - from).toFixed(0)} ms on`);
    // Back And Forth Over A Seam Every Tick
    const wavering = gameOf(2);
    play(wavering, from, from + 300, (now) => ({ 0: Math.round((now - from) / frame) % 2 ? centre : beside, 1: far }));
    check("wavering on a seam cracks each tile once, not through", wavering.cracks[tile]?.length === 1 && wavering.cracks[tile + 1]?.length === 1);
    check("more players get ice that holds more", [2, 4, 5, 7, 8, 10].map(strengthOf).join() === "2,2,3,3,4,4");
};

const sinkChecks = (check: Check) => {
    // Over Open Water For 80 Ms, No Sooner
    const game = gameOf(3);
    const tile = tileAt(centre);
    const from = goAt + 3000;
    wearOut(game, tile, from - breakFor - 200);
    const early = play(game, from, from + graceFor - frame, () => ({ 0: centre, 1: far, 2: tiles[5] }));
    const forgiven = game.out[0] === undefined;
    const effects = play(game, from + graceFor, from + graceFor + frame * 2, () => ({ 0: centre, 1: far, 2: tiles[5] }));
    const view = ThinIce.view(game, from + 200);
    check("a centre over open water for 80 ms is out with a splash where it sank, everyone left scoring", forgiven && !sounds(early, "splash") && game.out[0] !== undefined && sounds(effects, "splash") === 1 && view.sank[0]?.x === Math.round(centre.x) && ThinIce.marks(game, from + 200)[0]?.ghost === true && game.points[0] === 0 && game.points[1] === 1 && game.points[2] === 1, JSON.stringify(game.points));

    // The Same Crossing In The Air
    const leaping = gameOf(2);
    wearOut(leaping, tile, from - breakFor - 200);
    play(leaping, from, from + dashMilliseconds, () => ({ 0: { ...centre, dashing: true }, 1: far }));
    const carried = (speed * leap.factor * dashMilliseconds) / 1000;
    check("a leap sinks nobody and cracks nothing, and carries 200 px, over two open tiles", leaping.out[0] === undefined && Math.abs(carried - 200) < 5 && leaping.cracks[tile]?.length === leaping.strength, `${carried.toFixed(0)} px`);

    // Judged As Old As Slowest Friend, Tiles Open Under Everyone
    const sunkAt = (lags: Lags) => {
        const lagged = gameOf(2);
        wearOut(lagged, tile, from - breakFor);
        play(lagged, from - 50, from + 400, () => ({ 0: centre, 1: far }), lags);
        return (lagged.out[0] ?? Infinity) - from;
    };
    const [level, slow, slowest] = [sunkAt({ 0: 66, 1: 66 }), sunkAt({ 0: 66, 1: 136 }), sunkAt({ 0: 66, 1: 400 })];
    check("water counts from when the slowest friend saw it, 100 ms at most", slow - level > 50 && slow - level < 90 && slowest - level > 80 && slowest - level <= 100 + frame, `${level}, ${slow}, ${slowest} ms`);
};

const bumpChecks = (check: Check) => {
    const game = gameOf(3);
    const pair = { 1: { x: middle.x + 20, y: middle.y }, 2: far };
    const touched = play(game, goAt, goAt + frame, () => ({ 0: middle, ...pair })).filter((effect) => effect.kind === "push");
    check("a plain touch only nudges both apart", touched.length === 2 && touched.every((effect) => Math.abs(Math.hypot(effect.x, effect.y) - bumpSpeed * nudge) < 1e-6));
    const shoved = play(game, goAt + 400, goAt + 400 + frame, () => ({ 0: { ...middle, dashing: true }, ...pair }));
    check("a dash shoves a rival 250 px and stuns them under stars", (iceShove * pushMilliseconds) / 2000 === 250 && shoved.some((effect) => effect.kind === "push" && effect.slot === 1 && Math.abs(effect.x - iceShove) < 1e-6) && shoved.some((effect) => effect.kind === "stun" && effect.slot === 1) && ThinIce.marks(game, goAt + 500)[1]?.knocked === true);
};

const roundChecks = (check: Check) => {
    const rim = thaw.filter((_, index) => banks.some((bank) => Math.hypot(bank.x - tiles[index].x, bank.y - tiles[index].y) < 81));
    check("the rim thaws first and the middle last, all of it before the round ends", Math.min(...thaw) >= thawFrom && thaw[tileAt(middle)] > thawTo - 1000 && Math.max(...rim) < thaw[tileAt(middle)] - 4000 && Math.max(...thaw) + breakFor + graceFor < roundFor, `rim by ${Math.max(...rim)}, middle ${thaw[tileAt(middle)]}`);

    // Two Who Always Leap Outlast Everything But The Clock
    const game = gameOf(2);
    play(game, goAt, goAt + roundFor + frame * 2, () => ({ 0: { ...centre, dashing: true }, 1: { ...far, dashing: true } }));
    const endedAt = game.endedAt ?? 0;
    check("a round ends at 30 s whatever happens, nobody scoring with nobody out", Math.abs(endedAt - goAt - roundFor) <= frame && game.winner === null && game.points[0] === 0);
    wearOut(game, 3, endedAt);
    const next = endedAt + breakBetween;
    const effects = play(game, endedAt + frame, next - 2000, () => ({}));
    const refreezing = game.round === 2 && game.goAt === next && game.iceAt === goAt && effects.filter((effect) => effect.kind === "snap").length === 2;
    play(game, next - 2000, next - 1000, () => ({}));
    const view = ThinIce.view(game, next - 1000);
    check("the next round snaps runners home, the old holes freeze over, then the ice is whole", refreezing && game.iceAt === next && !Object.keys(view.cracks).length && ThinIce.control(view, 0, next - 1).frozen === true && ThinIce.control(view, 0, next).frozen === false);

    const away = gameOf(3);
    away.away = new Set([2]);
    const silent = play(away, goAt, goAt + 200, () => ({ 0: centre, 1: far }));
    const kept = away.out[2] !== undefined && away.endedAt === null && away.points[0] === 0 && !sounds(silent, "splash");
    away.slots = [0];
    play(away, goAt + 200, goAt + 300, () => ({ 0: centre }));
    check("an away player is out at once and earns nobody anything, and a leaver ends a round of two", kept && away.endedAt !== null && away.winner === 0 && ThinIce.standings(away).length === 1);
};

// Every Seat Played By Game Bot Through Host Checks
const wholeGame = (count: number, check: Check, fakeContext: () => FakeContext) => {
    const game = gameOf(count);
    const players = game.slots.map((slot) => ({ slot, name: names[slot] }));
    const sent: { [slot: number]: GameMessage | undefined } = {};
    const bots = game.slots.map((slot) => botOf(slot, count, (message) => (sent[slot] = message)));
    const runners = game.slots.map((slot) => ({ ...newRunner(game.starts[slot]), snap: 0 }));
    const faults: string[] = [];
    const lasted: number[] = [];
    let positions: Positions = {};
    let largest = 0;
    let now = goAt;
    for (let tick = 0; tick < 12000 && !ThinIce.done(game, now); tick++, now += frame) {
        const view = ThinIce.view(game, now);
        const before = positions;
        positions = {};
        for (const slot of game.slots) {
            const control = ThinIce.control(view, slot, now);
            const runner = runners[slot];
            bots[slot].step((page) => ThinIce.bot(view, page), control, before, now);
            const { x, y, dash, snap } = sent[slot] as unknown as Point & { dash: boolean; snap: number };
            if (dash) startDash(runner, now, control.dash.cooldown);
            const pushing = now - runner.pushAt < pushMilliseconds ? (Math.hypot(runner.pushX, runner.pushY) * pushMilliseconds) / 1000 : 0;
            if (snap === runner.snap) Object.assign(runner, accept(runner, { x, y }, frame, { ...control, dashing: now < runner.dashUntil, slack: pushing }));
            positions[slot] = { x: runner.x, y: runner.y, dashing: now < runner.dashUntil, from: before[slot] && { x: before[slot].x, y: before[slot].y } };
        }
        const effects: Effect[] = [];
        const running = game.endedAt === null;
        ThinIce.tick(game, now, positions, {}, effects);
        if (running && game.endedAt !== null) lasted.push(Math.round((now - game.goAt) / 1000));
        for (const effect of effects) {
            if (effect.slot === undefined || effect.kind === "sound") continue;
            const runner = runners[effect.slot];
            if (effect.kind === "snap") Object.assign(runner, { x: effect.x, y: effect.y, snap: runner.snap + 1 });
            else if (effect.kind === "push") shove(runner, effect.x, effect.y, now);
            bots[effect.slot].effect(effect.kind === "snap" ? { ...effect, number: runner.snap } : effect, now);
        }
        if (tick % 10) continue;
        largest = Math.max(largest, JSON.stringify(view).length);
        try {
            if (!isDeepStrictEqual(view, JSON.parse(JSON.stringify(view)))) faults.push(`view at ${now.toFixed(0)}`);
            for (const you of [0, count - 1]) ThinIce.draw(fakeContext(), view, { now, positions, you, players });
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
            break;
        }
    }
    const opened = ThinIce.award(game).entries.reduce((sum, entry) => sum + entry.value, 0);
    check(`bots play a whole game with ${count} players, drawn in every phase`, !faults.length && ThinIce.done(game, now) && lasted.length === rounds && lasted.every((seconds) => seconds >= 2 && seconds <= 30) && opened > 20 && largest < 8000, faults.length ? faults.slice(0, 2).join("; ") : `rounds of ${lasted.join(", ")} s, ${opened} holes, largest view ${largest} bytes`);
};

const viewChecks = (check: Check) => {
    // All Tiles Cracked With Late Times, Most A View Holds
    const game = gameOf(10);
    for (const tile of tiles.keys()) game.cracks[tile] = [28000, 28400, 28800, 29200];
    for (const slot of game.slots) {
        game.out[slot] = goAt + 1000000;
        game.sank[slot] = { x: 1234, y: 567 };
    }
    const bytes = JSON.stringify(ThinIce.view(game, goAt)).length;
    check("the view stays under 8,000 bytes with every tile cracked through", bytes < 8000, `${bytes} bytes`);
    game.points[0] = 7;
    check("ranked by rivals outlasted, done after the last result", ThinIce.resultOf(game, 0) === "7 Outlasted" && ThinIce.scoreOf(ThinIce.view(game, goAt), 0) === "7" && !ThinIce.done({ ...game, round: rounds, endedAt: goAt }, goAt + showFor - 1) && ThinIce.done({ ...game, round: rounds, endedAt: goAt }, goAt + showFor));
};

export async function run({ check, fakeContext }: Harness) {
    lakeChecks(check);
    crackChecks(check);
    sinkChecks(check);
    bumpChecks(check);
    roundChecks(check);
    viewChecks(check);
    wholeGame(2, check, fakeContext);
    wholeGame(10, check, fakeContext);
}

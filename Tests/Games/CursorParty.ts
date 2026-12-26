import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import type { Harness, Check, FakeContext } from "../Shared.ts";
import type { Effect, GameModule, Marks, MiniGameState, Point, Positions, Lags, Likes, Rectangle, Tally } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import CashOut, { ceiling, ceilingFor, crashAfter, growth, lead as crashLead, potAt, resultFor, safeFor } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/CashOut.ts";
import { boards } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Map.ts";
import party, { type CursorPartyState, type CursorPartyView, chooseFor, miniGames, passedFor, podiumFor, readyFor, resultsFor, warmUpFor, winnerFor, boss, goldenFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import { newsFor, rankedBy, scoresOf } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/Scoreboard.ts";
import { snowFlight, snowReach, throwEvery } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/Snowballs.ts";
import { itemTexts } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Items.ts";
import { twistTexts } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/Twists.ts";
import { type Played, awardEvery, awardFirst, awardsFor, awardsShown, awardsShownLong, partyAwards, pickAwards } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/Awards.ts";
import type { CursorTagGame, CursorTagView } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/CursorTag.ts";
import type { CoinRushGame } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/CoinRush.ts";
import type { CashOutGame, CashOutView } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/CashOut.ts";
import type { KingOfTheHillGame } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/KingOfTheHill.ts";
import type { MazeRaceGame } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/MazeRace.ts";
import type { MeteorShowerGame } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/MeteorShower.ts";
import type { PaintGrabGame, PaintGrabView } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/PaintGrab.ts";
import type { Target, TargetKind, TargetRushGame, TargetRushView } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/TargetRush.ts";
import CursorTag, { frozenFor, itFactor, itGrowthCap, itSpeedOf, pillarCounts, pillarGap, pillarRadii } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/CursorTag.ts";
import KingOfTheHill, { breath, hillsAt, largest, meadow, rush, smallest, wanderOf } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/KingOfTheHill.ts";
import MazeRace, { barRect, build, cell, columns as mazeColumns, corridor, doorWidth, fewestOrbs, finishLine, firstFinishLeft, floor, mazeLeft, mostOrbs, orbAt, rows as mazeRows, stunFor, wall } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/MazeRace.ts";
import { cellSize, columns as paintColumns, gridTop, roller, splashReach } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/PaintGrab.ts";
import TargetRush, { kinds, missLock, spawnsPerSecond, targetAt } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/TargetRush.ts";
import { between, seeded, whole } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { trackNames } from "../../LetsPlay.Desktop/Scripts/Sound.ts";
import { pitchOf, songs } from "../../LetsPlay.Desktop/Scripts/Songs.ts";
import { bumpSpeed, runnerRadius, runnerSpeed, shoveSpeed, touchesAny } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { boardHeight, boardWidth, durationText, goFor, hudHeight, named, pillHeight, revealFor } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { average, frame, names, playersOf, survivesJson } from "../Shared.ts";
import { grace, lead } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";

interface GameById {
    targetRush: TargetRushGame;
    cursorTag: CursorTagGame;
    mazeRace: MazeRaceGame;
    kingOfTheHill: KingOfTheHillGame;
    paintGrab: PaintGrabGame;
    cashOut: CashOutGame;
    meteorShower: MeteorShowerGame;
    coinRush: CoinRushGame;
}
type PartyOf<Game extends MiniGameState> = Omit<CursorPartyState, "game"> & { game: Game };
type ViewOf<GameView> = Omit<CursorPartyView, "game"> & { game: GameView };
type LooseEffect = Effect & { name?: string; until?: number; x?: number; y?: number; at?: number; now?: number };
const partyModule: GameModule<CursorPartyState, CursorPartyView, unknown> = party;

const pickedIn = (id: string, count: number, seed: number) => {
    const state = party.start(playersOf(count), { seed, now: 0 });
    state.offer = [id, miniGames.find((miniGame) => miniGame.id !== id)!.id];
    party.input(state, state.chooser!, { kind: "pick", game: id }, 0);
    return state;
};

const partyIn = <Id extends string>(id: Id, count: number, seed = 1) => {
    const state = pickedIn(id, count, seed);
    readyAll(state, 0);
    party.tick(state, warmUpFor, {}, {});
    state.effects.length = 0;
    return state as PartyOf<Id extends keyof GameById ? GameById[Id] : MiniGameState>;
};

const clickAll = (state: CursorPartyState, now: number) => {
    for (const player of state.players) click(state, player.slot, 960, 540, now);
};

const readyAll = (state: CursorPartyState, now: number) => {
    clickAll(state, now);
    party.tick(state, now, {}, {});
};

const simulate = (state: CursorPartyState, from: number, to: number, positionsAt: (now: number) => Positions = () => ({}), lags: Lags = {}) => {
    const effects: LooseEffect[] = [];
    for (let index = 0; from + index * frame < to; index++) {
        const now = from + index * frame;
        party.tick(state, now, positionsAt(now), lags);
        effects.push(...state.effects.map((effect) => ({ ...effect, now })));
        state.effects.length = 0;
    }
    return effects;
};

const recorderOf = (texts: string[] = [], lefts: number[] = []) => {
    const target: { [name: string | symbol]: unknown } = { measureText: (text: unknown) => ({ width: String(text).length * 12 }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), createLinearGradient: () => ({ addColorStop: () => {} }), createRadialGradient: () => ({ addColorStop: () => {} }) };
    return new Proxy(target, { get: (object, name) => (name in object ? object[name] : name === "fillText" ? (text: string, x: number) => [texts.push(text), lefts.push(x)] : () => {}), set: () => true }) as unknown as CanvasRenderingContext2D;
};

const viewOf = <GameView>(state: CursorPartyState, now: number) => party.view(state, now) as ViewOf<GameView>;

const click = (state: CursorPartyState, slot: number, x: number, y: number, now: number, lag = 0) => party.input(state, slot, { kind: "click", x, y, lag }, now);

const place = (game: TargetRushGame, kind: TargetKind, x: number, y: number, born: number) => {
    const target: Target = { id: game.nextId++, kind, x, y, born };
    game.targets.push(target);
    return target;
};

const quietRush = (seed: number, count = 2) => {
    const state = partyIn("targetRush", count, seed);
    state.game.nextSpawnAt = Infinity;
    return state;
};

const targetRushChecks = (check: Check) => {
    const scoring = quietRush(1);
    const game = scoring.game;
    place(game, "big", 300, 300, 6000);
    place(game, "medium", 700, 300, 6000);
    place(game, "small", 1100, 300, 6000);
    place(game, "gold", 300, 700, 6000);
    place(game, "bomb", 700, 700, 6000);
    click(scoring, 0, 300, 300, 6010);
    click(scoring, 0, 700, 300, 6020);
    click(scoring, 0, 1100, 300, 6030);
    click(scoring, 1, 300, 700, 6010);
    simulate(scoring, 6040, 6400);
    click(scoring, 1, 700, 700, 6500);
    simulate(scoring, 6500, 6700);
    check("target rush scores big 1, medium 2, small 3", game.points[0] === 6, `${game.points[0]} points`);
    check("target rush gold scores 5 and a bomb costs 3", game.points[1] === 2 && game.streaks[1] === 0, `${game.points[1]} points`);

    const streaking = quietRush(2);
    const gains: number[] = [];
    for (let hit = 0; hit < 5; hit++) {
        const at = 6000 + hit * 400;
        place(streaking.game, "big", 400 + hit * 200, 500, at);
        click(streaking, 0, 400 + hit * 200, 500, at + 50);
        const before = streaking.game.points[0];
        simulate(streaking, at + 60, at + 400);
        gains.push(streaking.game.points[0] - before);
    }
    check("three hits in a row double the next", gains.join() === "1,1,1,2,1", gains.join());

    const missing = quietRush(3);
    place(missing.game, "big", 400, 500, 6000);
    place(missing.game, "big", 700, 500, 6000);
    click(missing, 0, 400, 500, 6050);
    click(missing, 0, 700, 500, 6100);
    simulate(missing, 6110, 6400);
    const streakBefore = missing.game.streaks[0];
    click(missing, 0, 1500, 900, 6400);
    const streakAfter = missing.game.streaks[0];
    const waiting = place(missing.game, "medium", 1000, 500, 6400);
    const missesBefore = missing.game.misses[0];
    click(missing, 0, 1000, 500, 6400 + missLock - 50);
    const locked = !waiting.claims && missing.game.misses[0] === missesBefore;
    click(missing, 0, 1000, 500, 6400 + missLock + 50);
    simulate(missing, 6720, 7000);
    check("a miss breaks the streak and locks clicks for 250 ms", streakBefore === 2 && streakAfter === 0 && locked && missing.game.points[0] === 4, `streak ${streakBefore} then ${streakAfter}, ${missing.game.points[0]} points`);

    const shrinking = quietRush(4);
    const halfway = place(shrinking.game, "small", 800, 500, 6000);
    click(shrinking, 0, 800 + 40, 500, 7000);
    const halfwayMissed = !halfway.claims && shrinking.game.lockedUntil[0] === 7000 + missLock && targetAt(halfway, 7000).radius < 40;
    const vanished = place(shrinking.game, "big", 1200, 500, 6000);
    click(shrinking, 0, 1200, 500, 6000 + kinds.big.life + 100);
    check("a shrunk target is a miss", halfwayMissed && !vanished.claims && shrinking.game.points[0] === 0);

    const contest = quietRush(5, 3);
    place(contest.game, "medium", 900, 600, 7000);
    click(contest, 0, 900, 600, 7200, 0);
    click(contest, 1, 900, 600, 7250, 120);
    click(contest, 2, 900, 600, 7400, 0);
    simulate(contest, 7401, 7600);
    const points = contest.game.points;
    check("the earliest lag corrected reaction wins a contested target", points[1] === 2 && points[0] === 0 && contest.game.lockedUntil[0] === undefined && contest.game.lockedUntil[2] === 7400 + missLock, JSON.stringify(points));

    const early = partyIn("targetRush", 2, 21);
    const announced = new Map<number, number>();
    for (let now = 5000; now < 15000; now += frame) {
        party.tick(early, now, {}, {});
        for (const target of viewOf<TargetRushView>(early, now).game.targets) if (!announced.has(target.id)) announced.set(target.id, target.born - now);
    }
    check("every target reaches the view 150 ms before it shows", announced.size > 5 && [...announced.values()].every((ahead) => ahead > lead - frame * 2), `${announced.size} targets, least ${Math.min(...announced.values()).toFixed(0)} ms ahead`);

    const far = quietRush(8, 2);
    const raced = place(far.game, "medium", 900, 600, 7000);
    click(far, 0, 900, 600, 7200, 0);
    simulate(far, 7201, 7380);
    far.game.streaks[1] = 2;
    click(far, 1, 900, 600, 7394, 120);
    check("a late click on a target someone just won is neither a hit nor a miss", raced.done === true && far.game.points[0] === 2 && far.game.misses[1] === 0 && far.game.streaks[1] === 2 && far.game.lockedUntil[1] === undefined);

    const spawning = partyIn("targetRush", 4, 6);
    const pointers = { 0: { x: 480, y: 400 }, 1: { x: 1440, y: 400 }, 2: { x: 480, y: 800 }, 3: { x: 1440, y: 800 } };
    const spawned: Target[] = [];
    const watched = spawning.game;
    for (let now = 5000; now < watched.endsAt; now += frame) {
        const known = watched.nextId;
        party.tick(spawning, now, pointers, {});
        spawning.effects.length = 0;
        spawned.push(...watched.targets.filter((target) => target.id >= known));
    }
    const rate = spawned.length / 45 / 4;
    const nearest = (spot: Point) => Math.min(...Object.values(pointers).map((pointer) => Math.hypot(pointer.x - spot.x, pointer.y - spot.y)));
    const random = seeded(99);
    const margin = kinds.medium.radius;
    const baseline = average([...Array(2000)].map(() => nearest({ x: between(random, margin, boardWidth - margin), y: between(random, hudHeight + margin, boardHeight - hudHeight - margin) })));
    const distances = spawned.map(nearest);
    check("target rush spawns about 0.8 a second per player", Math.abs(rate - spawnsPerSecond) < 0.12, `${rate.toFixed(2)} a second per player`);
    check("spawns land away from pointers", average(distances) > baseline * 1.25 && Math.min(...distances) > 80, `mean ${average(distances).toFixed(0)} px against ${baseline.toFixed(0)} px at random, nearest ${Math.min(...distances).toFixed(0)} px`);

    const kindsSeen: TargetKind[] = [];
    for (let seed = 1; seed <= 10; seed++) {
        const alone: TargetRushGame = TargetRush.start([0, 1, 2, 3, 4, 5, 6, 7], seeded(seed), 0);
        for (let now = 0; now < alone.endsAt; now += frame) {
            const known = alone.nextId;
            TargetRush.tick(alone, now, {}, {}, []);
            kindsSeen.push(...alone.targets.filter((target) => target.id >= known).map((target) => target.kind));
        }
    }
    const share = (kind: string) => kindsSeen.filter((seen) => seen === kind).length / kindsSeen.length;
    check("about 10% bombs and 5% gold", Math.abs(share("bomb") - 0.1) < 0.03 && Math.abs(share("gold") - 0.05) < 0.02 && Object.keys(kinds).every((kind) => share(kind) > 0), `bombs ${(share("bomb") * 100).toFixed(1)}%, gold ${(share("gold") * 100).toFixed(1)}%`);
};

const tagChecks = (check: Check) => {
    let cramped = 0;
    const layouts = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
        const fresh = partyIn("cursorTag", 2 + (seed % 7), seed).game;
        layouts.add(JSON.stringify(fresh.pillars));
        const wrong = fresh.pillars.length < pillarCounts[0] || fresh.pillars.length > pillarCounts[1] || fresh.pillars.some((pillar) => pillar.radius < pillarRadii[0] || pillar.radius > pillarRadii[1]);
        const tight = fresh.pillars.some((pillar, index) => fresh.pillars.slice(index + 1).some((other) => Math.hypot(pillar.x - other.x, pillar.y - other.y) < pillar.radius + other.radius + pillarGap));
        const edged = fresh.pillars.some((pillar) => pillar.x - pillar.radius < pillarGap || pillar.x + pillar.radius > boardWidth - pillarGap || pillar.y - pillar.radius < hudHeight + pillarGap || pillar.y + pillar.radius > boardHeight - hudHeight - pillarGap);
        const onStart = Object.values(fresh.starts).some((spot) => fresh.pillars.some((pillar) => Math.hypot(pillar.x - spot.x, pillar.y - spot.y) < pillar.radius + runnerRadius * 3));
        if (wrong || tight || edged || onStart) cramped += 1;
    }
    check("cursor tag places 4 to 7 pillars fresh every game, room to pass and clear of every start", cramped === 0 && layouts.size === 120, `${cramped} bad, ${layouts.size} layouts`);

    const state = partyIn("cursorTag", 3, 7);
    const game = state.game;
    party.tick(state, 5000, { 0: { x: 200, y: 200 }, 1: { x: 1700, y: 200 }, 2: { x: 960, y: 1000 } }, {});
    const first = game.its[0].slot;
    const runner = [0, 1, 2].find((slot) => slot !== first)!;
    const other = [0, 1, 2].find((slot) => slot !== first && slot !== runner)!;
    const touching = { [first]: { x: 600, y: 600 }, [runner]: { x: 620, y: 600 }, [other]: { x: 1700, y: 1000 } };
    party.tick(state, 5500, touching, {});
    const heldWhileFrozen = game.its[0].slot === first;
    party.tick(state, 5000 + frozenFor, touching, {});
    const passed = game.its[0].slot === runner && game.its[0].frozenUntil === 5000 + frozenFor * 2 && state.effects.some((effect) => (effect as LooseEffect).name === "tag");
    check("a new It is frozen for 1 s", heldWhileFrozen);
    check("touching passes It on", passed);
    party.tick(state, 7100, touching, {});
    const noTagBack = game.its[0].slot === runner;
    party.tick(state, 8000, touching, {});
    check("no tag back on your tagger for 2 s", noTagBack && game.its[0].slot === first);
    const view = viewOf<CursorTagView>(state, 8100);
    const itControl = party.control(view, null, first, 8100);
    const runnerControl = party.control(view, null, runner, 8100);
    const itNow = view.game.its.find((entry) => entry.slot === first)!;
    check("It runs 15% faster through control", itControl.speed === itSpeedOf(itNow, 8100) && itSpeedOf(itNow, itNow.since) === runnerSpeed * itFactor && runnerControl.speed === runnerSpeed && itControl.frozen === true && !runnerControl.frozen && view.game.pillars.every((pillar) => itControl.walls?.includes(pillar)));
    check("It gains 5% a 10 s the longer it stays It, up to a cap", Math.abs(itSpeedOf(itNow, itNow.since + 10000) / runnerSpeed - (itFactor + 0.05)) < 1e-9 && itSpeedOf(itNow, itNow.since + 1e6) / runnerSpeed === itFactor + itGrowthCap);

    const apart = { [first]: { x: 300, y: 300 }, [runner]: { x: 1600, y: 300 }, [other]: { x: 960, y: 1000 } };
    simulate(state, 8100, game.endsAt + frame * 2, () => apart);
    const gained = Object.fromEntries(state.players.map((player) => [player.slot, player.gained]));
    check("cursor tag ranks by least time as It", gained[other] === 3 && gained[runner] === 2 && gained[first] === 1, JSON.stringify(gained));

    const itsFor = (count: number) => {
        const crowd = partyIn("cursorTag", count, 8);
        party.tick(crowd, 5000, Object.fromEntries([...Array(count).keys()].map((slot) => [slot, { x: 150 + slot * 250, y: 150 }])), {});
        return crowd.game.its.length;
    };
    check("two Its from 6 players", itsFor(6) === 2 && itsFor(5) === 1 && itsFor(2) === 1);

    const rewound = (lag: number, leftBefore: number) => {
        const chase = partyIn("cursorTag", 2, 9);
        party.tick(chase, 5000, { 0: { x: 300, y: 300 }, 1: { x: 1600, y: 900 } }, {});
        const it = chase.game.its[0];
        const target = 1 - it.slot;
        const unfreeze = it.frozenUntil;
        for (let now = 5000 + frame; now < unfreeze; now += frame) {
            const near = now < unfreeze - leftBefore;
            party.tick(chase, now, { [it.slot]: { x: 600, y: 600 }, [target]: { x: near ? 620 : 900, y: 600 } }, { [it.slot]: lag });
        }
        party.tick(chase, unfreeze, { [it.slot]: { x: 600, y: 600 }, [target]: { x: 900, y: 600 } }, { [it.slot]: lag });
        return chase.game.its[0].slot === target;
    };
    check("contacts rewind It's lag, 100 ms at most", rewound(80, 60) && !rewound(0, 60) && !rewound(300, 150) && rewound(300, 90));
};

const solve = (walls: Rectangle[], from: Point, blocked: Rectangle[] = []) => {
    const step = 6;
    const gridColumns = Math.ceil(boardWidth / step);
    const gridRows = Math.ceil((boardHeight - hudHeight) / step);
    const all = [...walls, ...blocked];
    const nearRow = [...Array(gridRows).keys()].map((row) => {
        const y = hudHeight + row * step + step / 2;
        return all.filter((wall) => y > wall.y - runnerRadius && y < wall.y + wall.height + runnerRadius);
    });
    const known = new Int8Array(gridColumns * gridRows);
    const free = (index: number) => {
        if (!known[index]) {
            const column = index % gridColumns;
            const row = Math.floor(index / gridColumns);
            const point = { x: column * step + step / 2, y: hudHeight + row * step + step / 2 };
            const inside = point.x >= runnerRadius && point.x <= boardWidth - runnerRadius && point.y >= hudHeight + runnerRadius && point.y <= boardHeight - runnerRadius;
            known[index] = inside && !touchesAny(point, runnerRadius, nearRow[row]) ? 1 : 2;
        }
        return known[index] === 1;
    };
    const begin = Math.floor((from.y - hudHeight) / step) * gridColumns + Math.floor(from.x / step);
    const distances = new Int32Array(gridColumns * gridRows).fill(-1);
    distances[begin] = 0;
    const queue = [begin];
    for (let head = 0; head < queue.length; head++) {
        const current = queue[head];
        const column = current % gridColumns;
        if (column * step + step / 2 > finishLine) return distances[current];
        for (const next of [column > 0 ? current - 1 : -1, column < gridColumns - 1 ? current + 1 : -1, current - gridColumns, current + gridColumns]) {
            if (next < 0 || next >= distances.length || distances[next] >= 0 || !free(next)) continue;
            distances[next] = distances[current] + 1;
            queue.push(next);
        }
    }
    return -1;
};

const spanAt = (walls: Rectangle[], x: number, y: number) => {
    let up = 0;
    let down = 0;
    while (up < cell && !touchesAny({ x, y: y - up }, 0.5, walls)) up++;
    while (down < cell && !touchesAny({ x, y: y + down }, 0.5, walls)) down++;
    return up < cell / 2 + 2 && down < cell / 2 + 2 ? up + down : null;
};

const mazeChecks = (check: Check) => {
    const waysIn = new Set<number>();
    const barCounts = new Set<number>();
    const shapes = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
        const built = MazeRace.start([0], seeded(seed), 0);
        waysIn.add(built.checkpoints[0].y);
        barCounts.add(built.bars.length);
        shapes.add(JSON.stringify(built.walls));
    }
    check("every maze is new: the way in moves between rows, 7 to 10 bars sweep", shapes.size === 40 && waysIn.size >= 5 && barCounts.size >= 2 && [...barCounts].every((count) => count >= 7 && count <= 10), `${shapes.size} mazes, ${waysIn.size} ways in, bars ${[...barCounts].sort().join(" ")}`);

    let unsolved = 0;
    let barsShut = 0;
    let barsMissing = 0;
    let underPills = 0;
    const ways: number[] = [];
    for (let seed = 1; seed <= 200; seed++) {
        const view = MazeRace.view(MazeRace.start([0, 1], seeded(seed), 0));
        const way = solve([...view.walls, floor], view.checkpoints[0]);
        if (way < 0) unsolved++;
        ways.push(way * 6);
        if (view.bars.length < 7 || view.bars.some((bar) => bar.x < mazeLeft + mazeColumns * (2 / 3) * cell)) barsMissing++;
        if (view.walls.some((piece) => piece.y + piece.height > boardHeight - (hudHeight + pillHeight) / 2)) underPills++;
        for (const bar of view.bars) {
            let open = 0;
            let longest = 0;
            for (let time = 0; time < bar.period * 2; time += 5) {
                open = barRect(bar, time) ? 0 : open + 5;
                longest = Math.max(longest, open);
            }
            if (longest < 300) barsShut++;
        }
    }
    check("maze race is solvable for the runner's size across 200 seeds", unsolved === 0, `${unsolved} unsolved`);
    ways.sort((first, second) => first - second);
    check("the way is 5,000 px at least in 9 mazes of 10", ways.filter((way) => way >= 5000).length >= 180, `${ways[0]} to ${ways.at(-1)} px, a tenth under ${ways[20]}, median ${ways[100]}`);
    check("no wall under the score pills, the maze ending at y 1008", underPills === 0 && hudHeight + mazeRows * cell === 1008, `${underPills} mazes`);
    const builtAt = performance.now();
    for (let seed = 1; seed <= 50; seed++) build(seeded(seed));
    const buildTime = (performance.now() - builtAt) / 50;
    check("a maze builds in under 20 ms", buildTime < 20, `${buildTime.toFixed(1)} ms a build`);
    check("sweeping bars cross the last third and open fully in time", barsShut === 0 && barsMissing === 0, `${barsShut} shut, ${barsMissing} missing`);

    const view = MazeRace.view(MazeRace.start([0, 1], seeded(3), 0));
    const widths = [0, 1, 2].map((third) => {
        const spans = [];
        for (let column = third * 7; column < third * 7 + 7; column++) {
            for (let row = 0; row < mazeRows; row++) spans.push(spanAt(view.walls, mazeLeft + (column + 0.5) * cell, hudHeight + (row + 0.5) * cell));
        }
        return Math.min(...spans.filter((span) => span !== null));
    });
    check("one 62 px corridor, 16 px walls everywhere", widths.every((width) => width === corridor) && corridor === 62 && corridor > runnerRadius * 2 && view.walls.every((piece) => Math.min(piece.width, piece.height) === wall), widths.join());

    let forksWrong = 0;
    for (let seed = 1; seed <= 25; seed++) {
        const forked = MazeRace.start([0, 1], seeded(seed), 0);
        const shortest = solve([...forked.walls, floor], forked.checkpoints[0]);
        if (forked.doors.length !== 2) forksWrong++;
        for (const door of forked.doors) {
            const around = solve([...forked.walls, floor], forked.checkpoints[0], [door]);
            if (around <= shortest || door.x > mazeLeft + mazeColumns * (2 / 3) * cell || Math.max(door.width, door.height) !== doorWidth) forksWrong++;
        }
    }
    check("maze race has 2 forks, a short narrow door or a long wide way", forksWrong === 0 && doorWidth < corridor, `${forksWrong} wrong`);

    const state = partyIn("mazeRace", 2, 11);
    const game = state.game;
    const [start, second, third] = game.checkpoints;
    check("maze race has 3 checkpoints, the start first", game.checkpoints.length === 3 && start.x < mazeLeft && second.line < third.line);
    simulate(state, 5000, 5400, () => ({ 0: start, 1: start }));
    const pressed = { x: mazeLeft - wall / 2 - runnerRadius, y: hudHeight + cell / 2 };
    const touched = simulate(state, 5400, 5400 + frame, () => ({ 0: pressed, 1: start }));
    const stun = touched.find((effect) => effect.kind === "stun" && effect.slot === 0);
    const held = simulate(state, 5400 + frame, 5400 + stunFor, () => ({ 0: pressed, 1: start }));
    const after = simulate(state, 5400 + stunFor, 5400 + stunFor + 250, () => ({ 0: pressed, 1: start }));
    check("a wall touch stuns 0.5 s in place, never back", stun?.until === 5400 + stunFor && !held.some((effect) => effect.kind === "snap") && !after.some((effect) => effect.kind === "snap" || effect.kind === "stun"));
    simulate(state, 6300, 6400, () => ({ 0: second, 1: start }));
    const [bar] = game.bars;
    const half = bar.period / 2;
    const shutAfter = (time: number) => bar.phase + Math.ceil((time - bar.phase) / half) * half;
    const middle = bar.vertical ? { x: bar.x, y: bar.y + bar.length / 2 } : { x: bar.x + bar.length / 2, y: bar.y };
    const firstShut = shutAfter(6600);
    const barred = simulate(state, firstShut, firstShut + frame, () => ({ 0: middle, 1: start })).some((effect) => effect.kind === "stun");
    const toSecond = simulate(state, firstShut + stunFor, firstShut + stunFor + frame, () => ({ 0: middle, 1: start })).find((effect) => effect.kind === "snap");
    simulate(state, firstShut + 900, firstShut + 1000, () => ({ 0: third, 1: start }));
    const secondShut = shutAfter(firstShut + 1600);
    simulate(state, secondShut, secondShut + frame, () => ({ 0: middle, 1: start }));
    const toThird = simulate(state, secondShut + stunFor, secondShut + stunFor + frame, () => ({ 0: middle, 1: start })).find((effect) => effect.kind === "snap");
    check("a bar sends you back to the last of 3 checkpoints reached", toSecond?.x === second.x && barred && toThird?.x === third.x && toThird?.y === third.y);

    const [orb] = game.orbs;
    const met = secondShut + 3000;
    game.runners[1].checkpoint = 1;
    const struck = simulate(state, met, met + frame, () => ({ 0: third, 1: orbAt(orb, met) })).some((effect) => effect.kind === "stun" && effect.slot === 1);
    const toFirst = simulate(state, met + stunFor, met + stunFor + frame, () => ({ 0: third, 1: second })).find((effect) => effect.kind === "snap" && effect.slot === 1);
    let orbsWrong = 0;
    for (let seed = 1; seed <= 60; seed++) {
        const { orbs, checkpoints } = MazeRace.start([0], seeded(seed), 0);
        if (orbs.length < fewestOrbs || orbs.length > mostOrbs) orbsWrong++;
        for (const each of orbs) {
            const inside = each.way.every((spot) => spot.x > checkpoints[1].line && spot.x < checkpoints[2].line && Math.hypot(spot.x - checkpoints[1].x, spot.y - checkpoints[1].y) >= cell);
            const spots = Array.from({ length: 100 }, (_, share) => orbAt(each, each.phase + (each.period * share) / 100));
            const last = each.way.at(-1)!;
            const free = spots.filter((spot) => Math.hypot(spot.x - last.x, spot.y - last.y) > cell).length * (each.period / 100);
            if (!inside || free < 1000) orbsWrong++;
        }
    }
    check("3 to 5 orbs roll through the dark third, clear of where you land, and a hit sends you back to its first line", struck && toFirst?.x === second.x && toFirst?.y === second.y && orbsWrong === 0, `${orbsWrong} wrong`);

    const race = partyIn("mazeRace", 4, 12);
    const spots = race.game.checkpoints;
    const finish = { x: finishLine + 40, y: 576 };
    simulate(race, 5000, 20000 + firstFinishLeft + frame * 2, (now) => ({ 0: now >= 20000 ? finish : spots[0], 1: now >= 30000 ? finish : spots[0], 2: spots[2], 3: spots[0] }));
    const gained = race.players.map((player) => player.gained).join();
    const speedrunner = race.awards.find((award) => award.title === "Speedrunner");
    check("maze race ranks by finish time, then progress", gained === "4,3,2,1" && speedrunner?.slot === 0 && speedrunner.text === durationText(20000 - warmUpFor), `${gained}, ${JSON.stringify(speedrunner)}`);
    const marks = MazeRace.marks(MazeRace.start([0, 1], seeded(4), 0), 0);
    check("other runners show as ghosts", marks[0].ghost && marks[1].ghost);
};

const hillChecks = (check: Check) => {
    const state = partyIn("kingOfTheHill", 3, 13);
    const game = state.game;
    simulate(state, warmUpFor, warmUpFor + 10000, (now) => {
        const [hill] = hillsAt(game, now);
        return { 0: { x: hill.x - 40, y: hill.y }, 1: { x: hill.x + 40, y: hill.y }, 2: { x: 60, y: 1040 } };
    });
    check("king of the hill splits 3 points a second among runners inside", Math.abs(game.points[0] - 15) < 0.2 && Math.abs(game.points[1] - 15) < 0.2 && game.points[2] === 0, `${game.points[0].toFixed(2)}, ${game.points[1].toFixed(2)}, ${game.points[2]}`);
    const shares = [...Array(451).keys()].map((index) => hillsAt(game, game.goAt + index * 100)[0].radius / (largest - ((largest - smallest) * index) / 450));
    check("the hill shrinks from about 180 to about 90, breathing 12% around that", shares.every((share) => Math.abs(share - 1) <= breath + 0.001) && Math.max(...shares) - Math.min(...shares) > breath, `${Math.min(...shares).toFixed(2)} to ${Math.max(...shares).toFixed(2)}`);

    const bump = partyIn("kingOfTheHill", 2, 14);
    const close = (dashing: boolean) => () => ({ 0: { x: 500, y: 500, dashing }, 1: { x: 520, y: 500, dashing: false } });
    const pushes = simulate(bump, 5000, 5000 + frame, close(false)).filter((effect) => effect.kind === "push");
    const pushed = pushes.find((effect) => effect.slot === 1)?.x === bumpSpeed && pushes.find((effect) => effect.slot === 0)?.x === -bumpSpeed;
    const paused = !simulate(bump, 5000 + frame, 5200, close(false)).some((effect) => effect.kind === "push");
    const hit = simulate(bump, 5400, 5400 + frame, close(true));
    const shoves = hit.filter((effect) => effect.kind === "push");
    const shoved = shoves.find((effect) => effect.slot === 1)?.x === shoveSpeed && shoves.find((effect) => effect.slot === 0)?.x === -bumpSpeed;
    const stuns = hit.filter((effect) => effect.kind === "stun");
    const stunned = stuns.length === 1 && stuns[0].slot === 1 && stuns[0].until >= 6000 && stuns[0].until <= 6000 + frame;
    check("bumps push runners apart", pushed && paused);
    check("a dash shoves hard", shoved && bump.game.pushes[0] === 0);
    check("a dash stuns its rival for 0.6 s under stars, the dasher never", stunned && KingOfTheHill.marks(bump.game, 5400 + frame)[1]?.knocked === true && KingOfTheHill.marks(bump.game, 5400 + frame)[0] === undefined && KingOfTheHill.marks(bump.game, 6100)[1] === undefined, JSON.stringify(stuns));

    const levelLags = { 0: 66, 1: 106 };
    const moving = (now: number) => ({ 0: { x: 400 + (now - 5000) * 0.9, y: 500 }, 1: { x: 400 + (now - 5000) * 0.9, y: 700 } });
    const seenAt: { [id: string]: { now: number; positions: Positions } | undefined } = {};
    const hillTick = KingOfTheHill.tick;
    const tagTick = CursorTag.tick;
    KingOfTheHill.tick = (game, now, positions, lags, effects) => {
        seenAt.kingOfTheHill = { now, positions };
        hillTick(game, now, positions, lags, effects);
    };
    CursorTag.tick = (game, now, positions, lags, effects) => {
        seenAt.cursorTag = { now, positions };
        tagTick(game, now, positions, lags, effects);
    };
    simulate(partyIn("kingOfTheHill", 2, 22), 5000, 5200, moving, levelLags);
    simulate(partyIn("cursorTag", 2, 23), 5000, 5200, moving, levelLags);
    KingOfTheHill.tick = hillTick;
    CursorTag.tick = tagTick;
    const hillSeen = seenAt.kingOfTheHill!;
    const tagSeen = seenAt.cursorTag!;
    const hostBack = (moving(hillSeen.now)[0].x - (hillSeen.positions[0]?.x ?? 0)) / 0.9;
    check("a levelled game sees the host where it stood 40 ms ago and the slower friend where it stands", hostBack >= 40 && hostBack < 40 + frame && hillSeen.positions[1]?.x === moving(hillSeen.now)[1].x && KingOfTheHill.level === true, `host ${hostBack.toFixed(1)} ms back, friend ${((moving(hillSeen.now)[1].x - (hillSeen.positions[1]?.x ?? 0)) / 0.9).toFixed(1)} ms back`);
    check("a game without level sees every runner as it comes", tagSeen.positions[0]?.x === moving(tagSeen.now)[0].x && tagSeen.positions[1]?.x === moving(tagSeen.now)[1].x && !("level" in CursorTag));

    const race = partyIn("coinRush", 2, 24);
    Object.assign(race.game, { coins: [{ id: 999, kind: "silver", x: 960, y: 540, born: 4000, ends: 60000 }], nextAt: Infinity });
    const arrive = 5100;
    const own = (now: number) => ({ 0: { x: 930 - Math.max(0, arrive - now) * 0.9, y: 540 }, 1: { x: 980 + Math.max(0, arrive - now) * 0.9, y: 540 } });
    const asHostSees = (now: number) => ({ 0: own(now)[0], 1: own(now - 40)[1] });
    simulate(race, 5000, 5300, asHostSees, levelLags);
    const coin = race.game.coins.find((each) => each.id === 999);
    check("two runners reaching one coin together on their screens, one 40 ms behind, tie and the nearer takes it", coin?.takenBy === 1 && race.game.held[1] === 1 && race.game.held[0] === 0, `taken by ${coin?.takenBy} at ${coin?.takenAt}`);

    const touching = partyIn("kingOfTheHill", 2, 19);
    simulate(touching, 5000, 5000 + frame, close(false));
    const late = simulate(touching, 5000 + frame, 5000 + frame * 2, close(true));
    check("a dash into a rival already touching still shoves", late.some((effect) => effect.kind === "stun" && effect.slot === 1) && late.some((effect) => effect.kind === "push" && effect.slot === 1 && effect.x === shoveSpeed) && late.filter((effect) => effect.kind === "sound").map((effect) => `${effect.name} ${effect.slot}`).join() === "hit 0,bump 1", JSON.stringify(late.map((effect) => effect.kind)));
    const overlapping = partyIn("kingOfTheHill", 2, 20);
    const held = simulate(overlapping, 5000, 5300, close(true));
    const shovesHeld = held.filter((effect) => effect.kind === "stun" && effect.slot === 1).length;
    check("a dash shoves a rival once, however long they overlap", shovesHeld === 1 && held.filter((effect) => effect.kind === "sound" && effect.name === "hit").length === 1, `${shovesHeld} shoves in 300 ms`);
    const crossing = partyIn("kingOfTheHill", 2, 21);
    const across = (now: number) => ({ 0: { x: now < 5000 + frame / 2 ? 450 : 545, y: 500, dashing: true }, 1: { x: 500, y: 500, dashing: false } });
    const crossed = simulate(crossing, 5000, 5000 + frame * 2, across);
    check("a dash whose path crossed a rival between two ticks shoves", crossed.some((effect) => effect.kind === "stun" && effect.slot === 1 && (effect.now ?? 0) > 5000) && crossed.some((effect) => effect.kind === "push" && effect.slot === 1 && effect.x === shoveSpeed), JSON.stringify(crossed.map((effect) => `${effect.kind} ${effect.slot ?? ""}`)));

    const clear = partyIn("kingOfTheHill", 2, 15);
    const pair = (dasher: Point, victim: Point) => ({ 0: { ...dasher, dashing: true }, 1: { ...victim, dashing: false } });
    const around = (state: PartyOf<KingOfTheHillGame>, dasher: number, victim: number) => (now: number) => {
        const [hill] = hillsAt(state.game, now);
        return pair({ x: hill.x + dasher, y: hill.y }, { x: hill.x + victim, y: hill.y });
    };
    const out = largest * (1 + breath) + 200;
    simulate(clear, 5000, 5000 + frame, around(clear, -14, 5));
    simulate(clear, 5000 + frame, 5300, around(clear, 0, out));
    simulate(clear, 5300, 5300 + frame, around(clear, out - 10, out));
    check("a shove that clears a rival from the hill counts for bulldozer", clear.game.pushes[0] === 1 && clear.game.pushes[1] === 0, JSON.stringify(clear.game.pushes));
    const stays = partyIn("kingOfTheHill", 2, 16);
    simulate(stays, 5000, 5000 + frame, around(stays, -14, 5));
    simulate(stays, 5000 + frame, 5800, around(stays, 0, 30));
    simulate(stays, 5800, 5800 + frame, around(stays, out - 10, out));
    check("a shove that leaves the rival on the hill, or off it, does not count", stays.game.pushes[0] === 0 && stays.game.pushes[1] === 0);
    const wide = partyIn("kingOfTheHill", 2, 17);
    simulate(wide, 5000, 5000 + frame, around(wide, -14, 5));
    simulate(wide, 5000 + frame, 5100, around(wide, -14, out));
    simulate(wide, 5400, 5400 + frame, around(wide, -14, 5));
    simulate(wide, 5400 + frame, 5600, around(wide, -14, out));
    check("at most one shove counts per dash", wide.game.pushes[0] === 1, `${wide.game.pushes[0]} counted`);
    const tied = partyIn("kingOfTheHill", 2, 18);
    tied.game.points[0] = 20.2;
    tied.game.points[1] = 20.9;
    const tiedPlaces = KingOfTheHill.standings(tied.game);
    check("king of the hill ranks by the points shown, so an equal number ties", tiedPlaces[0].score === tiedPlaces[1].score);
    let outside = 0;
    let fastest = 0;
    let slowest = Infinity;
    const reached = { left: boardWidth, right: 0, top: boardHeight, bottom: 0 };
    const places = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
        const wandering = { goAt: 0, hills: 1, wander: wanderOf(seeded(seed)) };
        let last = null;
        for (let time = 0; time <= 45000; time += 50) {
            const [hill] = hillsAt(wandering, time);
            if (hill.x - hill.radius < meadow.left - 0.001 || hill.x + hill.radius > meadow.right + 0.001 || hill.y - hill.radius < meadow.top - 0.001 || hill.y + hill.radius > meadow.bottom + 0.001) outside += 1;
            if (last) {
                const speed = Math.hypot(hill.x - last.x, hill.y - last.y) / 0.05;
                fastest = Math.max(fastest, speed);
                slowest = Math.min(slowest, speed);
            }
            last = hill;
            reached.left = Math.min(reached.left, hill.x - hill.radius);
            reached.right = Math.max(reached.right, hill.x + hill.radius);
            reached.top = Math.min(reached.top, hill.y - hill.radius);
            reached.bottom = Math.max(reached.bottom, hill.y + hill.radius);
        }
        places.add(`${Math.round(hillsAt(wandering, 10000)[0].x)},${Math.round(hillsAt(wandering, 10000)[0].y)}`);
    }
    check("the hill wanders the whole meadow, never over the houses, the herd or the score pills", outside === 0 && reached.left < meadow.left + 40 && reached.right > meadow.right - 40 && reached.top < meadow.top + 30 && reached.bottom > meadow.bottom - 30, `${outside} outside, x ${reached.left.toFixed(0)} to ${reached.right.toFixed(0)}, y ${reached.top.toFixed(0)} to ${reached.bottom.toFixed(0)}`);
    check("the hill rushes and lingers, a runner always catches it, and no two games match", rush > 0 && fastest > runnerSpeed * 0.7 && fastest < runnerSpeed * 0.9 && slowest < 40 && places.size === 40, `${slowest.toFixed(0)} to ${fastest.toFixed(0)} px/s, ${places.size} paths`);

    const crowd = partyIn("kingOfTheHill", 6, 15);
    const apart = [...Array(450).keys()].every((index) => {
        const [first, second] = hillsAt(crowd.game, 5000 + index * 100);
        return Math.hypot(first.x - second.x, first.y - second.y) >= first.radius * 2 - 0.001;
    });
    check("two hills from 6 players", crowd.game.hills === 2 && apart && partyIn("kingOfTheHill", 5, 15).game.hills === 1);
};

const paintChecks = (check: Check) => {
    const state = partyIn("paintGrab", 2, 16);
    const game = state.game;
    const cellAt = (x: number, y: number) => Math.floor((y - gridTop) / cellSize) * paintColumns + Math.floor(x / cellSize);
    const spot = { x: 500, y: 500 };
    simulate(state, 5000, 5000 + frame, () => ({ 0: spot, 1: { x: 1500, y: 900 } }));
    const wetMark = viewOf<PaintGrabView>(state, 5000 + frame).game.grid[cellAt(500, 500)];
    simulate(state, 5100, 6400, () => ({ 0: { x: 200, y: 900 }, 1: spot }));
    const held = game.owners[cellAt(500, 500)] === 0;
    simulate(state, 6600, 6700, () => ({ 0: { x: 200, y: 900 }, 1: spot }));
    const dryMark = viewOf<PaintGrabView>(state, 6700).game.grid[cellAt(1500, 900)];
    check("paint grab paints the cells a runner covers", wetMark === "A" && dryMark === "b" && game.counts[0] > 0);
    check("wet paint holds for 1.5 s", held && game.owners[cellAt(500, 500)] === 1);

    const buckets = partyIn("paintGrab", 2, 17);
    simulate(buckets, 5000, 25000 + frame, (now) => {
        const step = Math.round((now - 5000) / frame);
        return { 0: { x: 40 + ((step * 37) % 520), y: 120 + ((step * 23) % 900) }, 1: { x: 1880, y: 1040 } };
    });
    const leaderCells = buckets.game.owners.flatMap((owner, index) => (owner === 0 ? [index] : []));
    const farthest = Math.min(...buckets.game.buckets.map((bucket) => Math.min(...leaderCells.map((index) => Math.hypot((index % paintColumns) - bucket.column, Math.floor(index / paintColumns) - bucket.row)))));
    check("a bucket drops every 10 s and a roller between two, far from the leader's paint", buckets.game.buckets.map(({ rolls }) => rolls).join() === "false,true,false" && farthest >= 10, `${buckets.game.buckets.length} dropped, ${farthest.toFixed(1)} cells from the leader`);

    const splash = partyIn("paintGrab", 2, 18);
    splash.game.buckets.push({ column: 30, row: 15, rolls: false, x: 30.5 * cellSize, y: gridTop + 15.5 * cellSize });
    simulate(splash, 5000, 5000 + frame, () => ({ 0: { x: 32.5 * cellSize, y: gridTop + 16.5 * cellSize }, 1: { x: 200, y: 1000 } }));
    simulate(splash, 5200, 5200 + frame, () => ({ 0: { x: 1700, y: 300 }, 1: { x: 30.5 * cellSize, y: gridTop + 15.5 * cellSize } }));
    let splashed = 0;
    for (let row = 15 - splashReach; row <= 15 + splashReach; row++) {
        for (let column = 30 - splashReach; column <= 30 + splashReach; column++) splashed += splash.game.owners[row * paintColumns + column] === 1 ? 1 : 0;
    }
    const rolled = partyIn("paintGrab", 2, 19);
    rolled.game.buckets.push({ column: 30, row: 15, rolls: true, x: 1220, y: 660 });
    const paintedIn = (from: number, y: number) => {
        const before = rolled.game.counts[0];
        simulate(rolled, from, from + 1000, (now) => ({ 0: { x: 300 + (now - from) / 2, y } }));
        return rolled.game.counts[0] - before;
    };
    const plain = paintedIn(5000, 300);
    simulate(rolled, 6100, 6100 + frame, () => ({ 0: { x: 1220, y: 660 } }));
    const wide = paintedIn(6200, 900);
    const after = paintedIn(6100 + frame + roller.lasts, 500);
    check("a roller paints wider for 3 s", wide > plain * 1.4 && after === plain && roller.lasts === 3000, `${plain}, ${wide} and ${after} cells in a second`);
    check("touching a bucket splashes 5 by 5, wet cells stay", splashed === 24 && splash.game.owners[16 * paintColumns + 32] === 0 && !splash.game.buckets.length, `${splashed} cells`);
};

const cashOutChecks = (check: Check) => {
    const waits: number[] = [];
    for (let seed = 1; seed <= 4000; seed++) {
        const game = CashOut.start([0, 1], seeded(seed), 0);
        CashOut.tick(game, 0, {}, {}, []);
        waits.push(game.crashAt! - game.roundStart!);
    }
    const below = (amount: number) => waits.filter((wait) => potAt(0, wait) < amount).length / waits.length;
    check("cash out never crashes in the first 2 s", Math.min(...waits) >= safeFor);
    check("most crashes come past 400, few under 300", below(300) > 0.15 && below(300) < 0.27 && below(400) < 0.42 && below(400) > 0.3, `${(below(300) * 100).toFixed(0)}% under 300, ${(below(400) * 100).toFixed(0)}% under 400, ${(below(600) * 100).toFixed(0)}% under 600`);
    const capped = waits.filter((wait) => wait === ceilingFor).length / waits.length;
    check("it crashes at the ceiling at the latest", Math.max(...waits) === ceilingFor && Math.round(potAt(0, ceilingFor)) === ceiling && capped > 0.17 && capped < 0.27, `${(capped * 100).toFixed(1)}% reach ${ceiling}`);

    const eager = partyIn("cashOut", 2, 23);
    party.tick(eager, 5000 + frame, {}, {});
    click(eager, 0, 10, 500, eager.game.roundStart! + 40, 60);
    check("a click made before the round began banks nothing", eager.game.banks.length === 0);

    const state = partyIn("cashOut", 3, 19);
    const game = state.game;
    party.tick(state, 5000 + frame, {}, {});
    const roundStart = game.roundStart!;
    click(state, 0, 10, 500, roundStart + 500);
    click(state, 1, 10, 500, roundStart + 1000);
    simulate(state, roundStart + 1001, game.crashAt! + grace + frame);
    const first = Math.round(potAt(roundStart, roundStart + 500));
    const second = Math.round(potAt(roundStart, roundStart + 1000));
    check("the last banker before the crash gets +50%", game.totals[0] === first && game.totals[1] === second + Math.round(second * 0.5) && game.totals[2] === 0, JSON.stringify(game.totals));

    for (let now = game.nextAt; game.round < 2; now += frame) party.tick(state, now, {}, {});
    const before = { ...game.totals };
    const crash = game.crashAt!;
    party.tick(state, crash - 1, {}, {});
    click(state, 0, 10, 500, crash + 100, 120);
    click(state, 1, 10, 500, crash + 100, 50);
    party.tick(state, crash + grace, {}, {});
    click(state, 2, 10, 500, crash + grace + 10, 150);
    const lagged = Math.round(potAt(game.roundStart!, crash - 20));
    check("banks count with lag taken off and 150 ms of grace", game.totals[0] - before[0] === lagged + Math.round(lagged * 0.5) && game.totals[1] === before[1] && game.totals[2] === before[2], `${game.totals[0] - before[0]} for ${lagged}`);

    const quiet = partyIn("cashOut", 3, 20);
    let leaks = 0;
    let looked = 0;
    let ahead = 0;
    let late = 0;
    for (let now = 5000; quiet.gameId === "cashOut" && now < 200000; now += frame) {
        party.tick(quiet, now, {}, {});
        const sounds = quiet.effects.filter((effect) => effect.kind === "sound" && effect.name === "crash");
        quiet.effects.length = 0;
        const running = quiet.game;
        if (!running || !running.round || running.endedAt !== null) continue;
        const shown = viewOf<CashOutView>(quiet, now).game.crashAt;
        if (sounds.some((sound) => sound.kind !== "sound" || sound.at !== running.crashAt)) late++;
        if (now >= running.crashAt! - crashLead + frame && now < running.crashAt!) shown === running.crashAt ? ahead++ : late++;
        if (now >= running.crashAt! - crashLead) continue;
        looked++;
        const text = JSON.stringify(party.view(quiet, now));
        if (text.includes(String(running.crashAt)) || text.includes(String(Math.round(running.crashAt!))) || shown !== null) leaks++;
        if ([0, 1, 2].some((slot) => partyModule.secret(quiet, slot, now) !== null)) leaks++;
    }
    check("the crash reaches every page 200 ms ahead and never earlier", leaks === 0 && late === 0 && looked > 300 && ahead > 50 && quiet.played.includes("cashOut"), `${leaks} leaks in ${looked} views, ${ahead} ahead, ${late} late`);
};

const botPositions = (state: CursorPartyState, slots: number[]) => {
    const starts = state.game?.starts ?? {};
    return Object.fromEntries(slots.map((slot) => [slot, starts[slot] ?? { x: 300 + slot * 400, y: 300 }]));
};

const botInput = (state: CursorPartyState, now: number) => {
    const game = state.game as CashOutGame;
    if (state.phase === "ready" && now >= state.endsAt - readyFor + 1000) for (const player of state.players) if (!state.ready.includes(player.slot)) click(state, player.slot, 960, 540, now);
    if (state.phase !== "play") return;
    if (state.gameId === "targetRush") {
        const view = viewOf<TargetRushView>(state, now).game;
        const target = view.targets.findLast((candidate) => candidate.kind !== "bomb" && targetAt(candidate, now).radius > 20);
        for (const [slot, every] of [
            [0, 300],
            [1, 450],
        ]) {
            if (target && Math.floor(now / every) !== Math.floor((now - frame) / every)) {
                const spot = targetAt(target, now);
                click(state, slot, spot.x, spot.y, now, slot * 30);
            }
        }
    }
    if (state.gameId === "cashOut" && game.round && game.endedAt === null) {
        if (now - game.roundStart! >= 1000 && !game.banks.some((bank) => bank.slot === 0)) click(state, 0, 10, 500, now);
        if (now - game.roundStart! >= 1500 && !game.banks.some((bank) => bank.slot === 1)) click(state, 1, 10, 500, now);
    }
};

const toChoosing = (state: CursorPartyState, bots: boolean) => {
    for (let tick = 5000; state.phase !== "choosing"; tick += frame) {
        party.tick(state, tick, {}, {});
        if (bots) botInput(state, tick);
        state.effects.length = 0;
    }
};

const partyChecks = (check: Check) => {
    const afk = partyIn("cursorTag", 3, 31);
    party.away(afk, 2, true, 5000);
    simulate(afk, 5000, afk.game.endsAt + frame * 2, () => ({ 0: { x: 300, y: 300 }, 1: { x: 1600, y: 900 }, 2: { x: 960, y: 200 } }));
    const slippery = afk.awards.find((award) => award.title === "Slippery");
    check("a player Away to the end places last and wins no award", afk.results?.rows.find((row) => row.slot === 2)!.place === 3 && afk.players[2].gained === 1 && slippery !== undefined && slippery.slot !== 2, JSON.stringify(afk.results?.rows));
    check("an award keeps its winner's name", slippery?.name === names[slippery?.slot ?? -1]);

    const blip = partyIn("kingOfTheHill", 3, 33);
    const hill = blip.game;
    blip.played = miniGames.map((miniGame) => miniGame.id).filter((id) => id !== "kingOfTheHill").slice(0, blip.total - 1);
    const onTop = (now: number) => ({ 0: hillsAt(hill, now)[0], 1: { x: 60, y: 1040 }, 2: { x: 1860, y: 1040 } });
    simulate(blip, 5000, hill.endsAt - 1000, onTop);
    party.away(blip, 0, true, hill.endsAt - 1000);
    simulate(blip, hill.endsAt - 1000, hill.endsAt + frame * 2, onTop);
    check("a blip Away in the last second costs the leader nothing, on the doubled last game too", blip.results?.doubled === true && blip.results.rows[0].slot === 0 && blip.results.rows[0].place === 1 && blip.players[0].gained === 6, JSON.stringify(blip.results?.rows));

    const half = partyIn("meteorShower", 3, 34);
    const shower = half.game;
    const still = () => ({ 0: { x: 400, y: 500 }, 1: { x: 1500, y: 500 }, 2: { x: 960, y: 800 } });
    party.away(half, 2, true, 5000);
    simulate(half, 5000, 30000, still);
    party.away(half, 2, false, 30000);
    simulate(half, 30000, shower.endsAt - frame, still);
    Object.assign(shower.hits, { 0: 2, 1: 3, 2: 0 });
    simulate(half, shower.endsAt - frame, shower.endsAt + frame * 2, still);
    check("a friend Away half of Meteor Shower and back for the end ranks last, not first with 0 hits", half.results?.rows.at(-1)?.slot === 2 && half.players[2].gained === 1 && half.players[0].gained === 3, JSON.stringify(half.results?.rows));

    const firstChoosers = new Set([...Array(30).keys()].map((seed) => party.start(playersOf(4), { seed: seed + 1, now: 0 }).chooser));
    check("the first pick goes to a random player", firstChoosers.size >= 3, `${firstChoosers.size} different players`);

    const state = party.start(playersOf(3), { seed: 21, now: 0 });
    const chooser = state.chooser!;
    const other = [0, 1, 2].find((slot) => slot !== chooser)!;
    const view = party.view(state, 0);
    const chooserPanel = partyModule.panel(view, partyModule.secret(state, chooser, 0), chooser, 0)!;
    const otherPanel = partyModule.panel(view, partyModule.secret(state, other, 0), other, 0)!;
    check("everyone sees the two offered games, only the chooser can pick", chooserPanel.items!.length === 2 && chooserPanel.items!.every((item) => item.message?.kind === "pick") && otherPanel.items!.length === 2 && otherPanel.items!.every((item, place) => !item.message && item.picture === state.offer[place] && item.label === miniGames.find((miniGame) => miniGame.id === state.offer[place])!.title && item.detail) && otherPanel.title === `${named(chooser, names[chooser])} is Choosing` && chooserPanel.title === "You Pick the Next Game" && chooserPanel.mine === true && !otherPanel.mine && otherPanel.slot === chooser);
    const hudRule = (() => {
        const texts: string[] = [];
        const recorder = recorderOf(texts);
        party.draw(recorder, view, null, { now: 0, positions: {}, you: 0 });
        return texts;
    })();
    check("the HUD rule and the panel title never say the same thing", !hudRule.includes(otherPanel.lines![0]) && !hudRule.includes(chooserPanel.title) && !hudRule.includes(otherPanel.title));
    const notOffered = miniGames.find((miniGame) => !state.offer.includes(miniGame.id))!.id;
    const picked = state.offer[1];
    party.input(state, other, { kind: "pick", game: state.offer[0] }, 100);
    party.input(state, chooser, { kind: "pick", game: notOffered }, 100);
    const stillChoosing = state.phase === "choosing";
    party.input(state, chooser, { kind: "pick", game: state.offer[1] }, 200);
    check("only the chooser picks, and only what was offered", stillChoosing && state.phase === "ready" && state.gameId === picked);

    const timed = party.start(playersOf(3), { seed: 22, now: 0 });
    const offered = [...timed.offer];
    party.tick(timed, chooseFor - 1, {}, {});
    const waited = timed.phase === "choosing";
    party.tick(timed, chooseFor, {}, {});
    check("8 s unanswered picks the first offered", waited && timed.phase === "ready" && timed.gameId === offered[0]);

    const warm = party.start(playersOf(2), { seed: 23, now: 0 });
    warm.offer = ["paintGrab", "targetRush"];
    party.input(warm, warm.chooser!, { kind: "pick", game: "paintGrab" }, 0);
    for (const player of warm.players) click(warm, player.slot, 960, 540, 0);
    warm.effects.length = 0;
    party.tick(warm, 0, {}, {});
    const snapped = warm.effects.filter((effect) => effect.kind === "snap").length;
    const beeps = (warm.effects as LooseEffect[]).filter((effect) => effect.kind === "sound").map((effect) => `${effect.name} ${effect.at}`).join();
    simulate(warm, 0, warmUpFor - 1, () => ({ 0: { x: 500, y: 500 }, 1: { x: 900, y: 500 } }));
    const warmView = party.view(warm, 1000);
    const texts: string[] = [];
    const recorder = recorderOf(texts);
    party.draw(recorder, warmView, null, { now: 1500, positions: {}, you: 0 });
    const counted = texts.includes("3") && texts.includes(miniGames.find((miniGame) => miniGame.id === "paintGrab")!.rules.join(" · "));
    party.tick(warm, warmUpFor, {}, {});
    texts.length = 0;
    party.draw(recorder, party.view(warm, warmUpFor + 100), null, { now: warmUpFor + 100, positions: {}, you: 0 });
    const went = texts.includes("Go");
    texts.length = 0;
    party.draw(recorder, party.view(warm, warmUpFor + goFor), null, { now: warmUpFor + goFor, positions: {}, you: 0 });
    check("a 4 s countdown: runners snapped and frozen, nothing counts", warm.phase === "play" && snapped === 2 && party.control(warmView, null, 0, 1000).frozen === true && !party.control(party.view(warm, warmUpFor), null, 0, warmUpFor).frozen && Object.values((warm.game as PaintGrabGame).counts).every((count) => count === 0));
    check("3 2 1 counts down in the middle with beeps, then Go", counted && went && !texts.includes("Go") && beeps === "count 1000,count 2000,count 3000,go 4000", beeps);
    const pointing = partyIn("targetRush", 2, 24);
    check("warm up clicks never count", pointing.game.misses[0] + pointing.game.hits[0] === 0 && party.control(party.view(pointing, 5000), null, 0, 5000).mode === "point");

    const firstEight = miniGames.slice(0, 8).map((miniGame) => miniGame.id);
    const whole = party.start(playersOf(3), { seed: 25, now: 0, skip: [boss] });
    const phases = new Set<string>();
    const gainedPerGame: number[][] = [];
    const choosers: number[] = [whole.chooser!];
    let awardsAt = 0;
    let awardSounds: LooseEffect[] = [];
    let now = 0;
    for (; now < 1500000 && !party.over(whole); now += frame) {
        const phase = whole.phase;
        if (whole.phase === "choosing") whole.offer = firstEight.filter((id) => !whole.played.includes(id)).slice(0, 2);
        party.tick(whole, now, botPositions(whole, [0, 1, 2]), { 0: 0, 1: 30, 2: 60 });
        if (phase === "podium" && whole.phase === "awards") [awardsAt, awardSounds] = [now, (whole.effects as LooseEffect[]).filter((effect) => effect.kind === "sound" && effect.name === "award")];
        whole.effects.length = 0;
        botInput(whole, now);
        phases.add(whole.phase);
        if (phase === "play" && whole.phase !== "play") gainedPerGame.push(whole.players.map((player) => player.gained));
        if (phase === "results" && whole.phase === "choosing") choosers.push(whole.chooser!);
    }
    const playedOnce = whole.played.join() === firstEight.join();
    const doubled = gainedPerGame.length === 8 && gainedPerGame[7].every((gained) => gained >= 2 && gained <= 7) && whole.results === null && whole.history.length === 8 && gainedPerGame.slice(0, 7).every((gains) => gains.every((gained) => gained >= 1 && gained <= 4));
    check("a short party plays eight mini games once", playedOnce && whole.total === 8 && ["choosing", "ready", "warmUp", "play", "results", "podium", "awards"].every((phase) => phases.has(phase)), whole.played.join());
    check("everyone picks in turn, the same order round after round", choosers.length === 8 && new Set(choosers.slice(0, 3)).size === 3 && choosers.every((slot, index) => slot === choosers[index % 3]), choosers.join());
    check("the eighth mini game counts double", doubled, JSON.stringify(gainedPerGame));
    const titles = whole.awards.map((award) => award.title).join();
    check("awards go one each in play order, unearned ones left out", titles === "Sharpshooter,Slippery,Daredevil,Untouchable,Trailblazer" && whole.awards.find((award) => award.title === "Daredevil")!.slot === 1 && whole.awards.find((award) => award.title === "Sharpshooter")!.slot !== 2, JSON.stringify(whole.awards));
    check("the party ends after a 10 s podium and the awards, 4 s plus 1.2 s an award, each heard as it shows", party.over(whole) && podiumFor === 10000 && Math.abs(now - frame - awardsAt - awardsFor(whole.reveal.length)) < frame + 1 && whole.reveal.length > 0 && awardSounds.map((sound) => sound.at).join() === whole.reveal.map((award) => award.at).join(), `${whole.reveal.length} awards over ${((now - frame - awardsAt) / 1000).toFixed(1)}s`);

    const long = party.start(playersOf(3), { seed: 25, now: 0, length: "16" });
    const gainedLong: number[][] = [];
    let offersRight = true;
    let ninth = "";
    for (let tick = 0; tick < 3000000 && !party.over(long); tick += frame) {
        const phase = long.phase;
        party.tick(long, tick, botPositions(long, [0, 1, 2]), { 0: 0, 1: 30, 2: 60 });
        long.effects.length = 0;
        botInput(long, tick);
        if (phase === "play" && long.phase !== "play") gainedLong.push(long.players.map((player) => player.gained));
        if (phase !== "choosing" && long.phase === "choosing") offersRight &&= long.offer.length === 2 && long.offer[0] !== long.offer[1] && long.offer.every((id) => !long.played.includes(id) && miniGames.some((miniGame) => miniGame.id === id));
        if (long.phase === "choosing" && long.played.length === 9 && !ninth) ninth = partyModule.panel(party.view(long, tick), null, 0, tick)!.lines?.[0] ?? "";
    }
    check("there are 76 mini games, a long party plays 16 of them once, the boss right in the middle and never picked", miniGames.length === 76 && long.played[8] === boss && new Set(miniGames.map((miniGame) => miniGame.id)).size === 76 && long.played.length === 16 && new Set(long.played).size === 16 && ninth === "Mini Game 10 of 16" && party.over(long), `${long.played.join()} ${ninth}`);
    check("every choice offers two mini games not played yet", offersRight);

    const choosable = miniGames.map((miniGame) => miniGame.id).filter((id) => id !== boss);
    const comeUp = (parties: number, likes: Likes, skip: string[] = []) => {
        let tally: Tally = {};
        const offeredTimes = Object.fromEntries(choosable.map((id) => [id, 0]));
        const pickedTimes = { ...offeredTimes };
        let mixed = 0;
        for (let seed = 1; seed <= parties; seed++) {
            const again = party.start(playersOf(3), { seed, now: 0, tally, likes, skip });
            for (let choice = 0; choice < 8; choice++) {
                for (const id of again.offer) offeredTimes[id]++;
                if (new Set(again.offer.map((id) => miniGames.find((miniGame) => miniGame.id === id)!.mouse)).size === 2) mixed++;
                const taken = again.offer[(seed + choice) % 2] ?? boss;
                if (taken !== boss) pickedTimes[taken]++;
                again.played.push(taken);
                party.input(again, again.chooser!, { kind: "pick", game: taken }, 0);
                again.phase = "results";
                party.tick(again, again.endsAt, {}, {});
            }
            tally = again.effects.flatMap((effect) => (effect.kind === "tally" ? [effect.tally] : [])).at(-1) ?? tally;
        }
        return { offeredTimes, pickedTimes, mixed };
    };
    const { offeredTimes, pickedTimes, mixed } = comeUp(24, {}, [boss]);
    const spreadOf = (times: { [id: string]: number }) => Math.max(...Object.values(times)) - Math.min(...Object.values(times));
    check("every mini game comes up about equally often over parties, a runner beside a pointer game most times", spreadOf(offeredTimes) <= 4 && Math.min(...Object.values(pickedTimes)) >= 1 && mixed > 120, `offered ${Math.min(...Object.values(offeredTimes))} to ${Math.max(...Object.values(offeredTimes))} times, picked ${Math.min(...Object.values(pickedTimes))} at least, ${mixed} of 192 mixed`);
    const votes: [likes: number, dislikes: number][] = [[1, 0], [20, 0], [0, 1], [0, 20]];
    const likes: Likes = Object.fromEntries(choosable.slice(0, 24).map((id, index) => [id, votes[index % 4]]));
    const voted = comeUp(40, likes).offeredTimes;
    const timesOf = (vote?: [number, number]) => choosable.filter((id) => likes[id] === vote).map((id) => voted[id]);
    const usual = average(timesOf());
    const counts = votes.map((vote) => average(timesOf(vote)));
    const wanted = votes.map(([liked, disliked]) => usual * 4 ** ((liked - disliked) / (liked + disliked + 2)));
    check("over forty parties a liked game comes up more and a disliked one less, as often as the votes say, the others evenly and none never", counts.every((count, index) => Math.abs(count - wanted[index]) < 1 + wanted[index] / 10) && Math.max(...timesOf()) - Math.min(...timesOf()) <= 6 && Math.min(...Object.values(voted)) >= 1, `${counts.map((count, index) => `${votes[index].join(" to ")}: ${count.toFixed(1)} of ${wanted[index].toFixed(1)}`).join(", ")}, without votes ${Math.min(...timesOf())} to ${Math.max(...timesOf())}, least ${Math.min(...Object.values(voted))}`);
    check("a long party's sixteenth counts double", gainedLong.length === 16 && gainedLong[15].every((gained) => gained % 2 === 0 && gained >= 2) && gainedLong.slice(0, 15).every((gains) => gains.every((gained) => gained >= 1 && gained <= 4)), JSON.stringify(gainedLong));
    check("a long party keeps one award of each kind", new Set(long.awards.map((award) => award.title)).size === long.awards.length, JSON.stringify(long.awards));

    const longest = party.start(playersOf(3), { seed: 26, now: 0, length: "50" });
    let lastOffer: string[] = [];
    let lastGains: number[] = [];
    let longestNow = 0;
    for (; longestNow < 9000000 && !party.over(longest); longestNow += frame) {
        const phase = longest.phase;
        if (longest.phase === "choosing") lastOffer = [...longest.offer];
        party.tick(longest, longestNow, botPositions(longest, [0, 1, 2]), { 0: 0, 1: 30, 2: 60 });
        longest.effects.length = 0;
        botInput(longest, longestNow);
        if (phase === "play" && longest.phase !== "play") lastGains = longest.players.map((player) => player.gained);
    }
    const everyOnce = longest.total === 50 && longest.played.length === 50 && new Set(longest.played).size === 50;
    check("the longest party plays 50 mini games once each, the last counting double, then shows twelve awards at most", everyOnce && lastOffer.length === 2 && lastGains.every((gained) => gained % 2 === 0 && gained >= 2) && party.over(longest) && longest.reveal.length <= 12, `${longest.played.length} played in ${(longestNow / 60000).toFixed(1)} minutes, ${longest.reveal.length} awards`);

    const spots: number[] = [];
    const crowded: CursorPartyView = { ...party.view(whole, now), phase: "awards", awards: [...Array(awardsShownLong).keys()].map((place) => ({ title: "Closest Call", slot: place % 3, name: names[place % 3], text: "350ms", line: "Made it with nothing to spare", at: 0 })) };
    party.draw(recorderOf([], spots), crowded, null, { now, positions: {}, you: 0 });
    check("eight awards draw in two columns inside the board", spots.length >= 32 && spots.every((x) => x >= 40 && x <= boardWidth - 40) && new Set(spots).size >= 6, JSON.stringify(spots));

    const late = partyIn("cashOut", 2, 26);
    partyModule.join(late, { slot: 2, name: "Robin" }, 5100);
    const lateView = party.view(late, 5100);
    click(late, 2, 10, 500, 5200);
    const watching = lateView.players[2].watching && party.control(lateView, null, 2, 5100).mode === "none" && !late.game.slots.includes(2) && !late.game.banks.some((bank) => bank.slot === 2);
    toChoosing(late, true);
    const lowest = Math.min(late.players[0].score, late.players[1].score);
    party.input(late, late.chooser!, { kind: "pick", game: late.offer[0] }, late.endsAt - 5000);
    readyAll(late, late.endsAt - readyFor);
    check("a late joiner watches, then starts at the lowest score", watching && late.players[2].score === lowest && !late.players[2].watching && late.game.slots.includes(2));

    const back = partyIn("cashOut", 3, 28);
    toChoosing(back, true);
    const had = back.players[0].score;
    partyModule.leave(back, 0, back.endsAt - 9000);
    partyModule.join(back, { slot: 0, name: "Sam", returning: true }, back.endsAt - 8000);
    partyModule.leave(back, 1, back.endsAt - 9000);
    partyModule.join(back, { slot: 1, name: "Kim" }, back.endsAt - 8000);
    party.input(back, back.chooser!, { kind: "pick", game: back.offer[0] }, back.endsAt - 5000);
    readyAll(back, back.endsAt - readyFor);
    check("a returning player keeps their score, someone new in a seat starts at the lowest", had > 0 && back.players[0].score === had && back.players[1].score === back.players[2].score && back.game.slots.includes(0), `${had} then ${back.players.map((player) => player.score).join()}`);

    const away = partyIn("cashOut", 3, 27);
    party.away(away, 2, true, 5000);
    toChoosing(away, false);
    const skipped = away.chooser !== 2 && away.chooser !== null;
    check("away players are skipped for choosing", skipped, `chooser ${away.chooser}`);

    const leaving = partyIn("targetRush", 3, 28);
    leaving.players[2].score = 7;
    party.leave(leaving, 2, 6000);
    check("a player who left keeps their score and plays no more", !leaving.game.slots.includes(2) && leaving.players[2].score === 7 && party.control(party.view(leaving, 6000), null, 2, 6000).mode === "none");
};

const exercise = (id: string, seed: number, fakeContext: () => FakeContext) => {
    const faults: string[] = [];
    let largestView = 0;
    const state = party.start(playersOf(9), { seed, now: 0 });
    state.offer = [id, miniGames.find((miniGame) => miniGame.id !== id)!.id];
    party.input(state, state.chooser!, { kind: "pick", game: id }, 0);
    partyModule.join(state, { slot: 9, name: "Zoe" }, 100);
    const random = seeded(seed);
    const positions = Object.fromEntries([...Array(9).keys()].map((slot) => [slot, { x: 240 + slot * 180, y: 500, dashing: false }]));
    const point = ["targetRush", "cashOut"].includes(id);
    for (let index = 0; state.gameId === id && index < 60 * 320; index++) {
        const now = index * frame;
        for (const slot of Object.keys(positions)) {
            const position = positions[slot];
            positions[slot] = { x: Math.min(boardWidth - 20, Math.max(20, position.x + between(random, -24, 24))), y: Math.min(boardHeight - 20, Math.max(hudHeight + 20, position.y + between(random, -24, 24))), dashing: random() < 0.03 };
            if (point && random() < 0.04) click(state, Number(slot), positions[slot].x, positions[slot].y, now, whole(random, 0, 150));
        }
        try {
            party.tick(state, now, positions, { 1: 40, 2: 150 });
            if (!state.effects.every(survivesJson)) faults.push("effect");
            state.effects.length = 0;
            if (index % 20) continue;
            const view = party.view(state, now);
            largestView = Math.max(largestView, JSON.stringify(view).length);
            if (!survivesJson(view)) faults.push(`view at ${now.toFixed(0)}`);
            for (const slot of [0, 3, 9]) {
                const secret = partyModule.secret(state, slot, now);
                party.draw(fakeContext(), view, secret, { now, positions, you: slot });
                partyModule.panel(view, secret, slot, now);
                const control = party.control(view, secret, slot, now);
                if (!["none", "point", "run"].includes(control.mode) || (control.mode === "run" && !control.at)) faults.push(`control ${control.mode}`);
                if (slot === 9 && control.mode !== "none") faults.push("watcher plays");
            }
        } catch (error) {
            faults.push((error as Error).stack!.split("\n").slice(0, 2).join(" "));
            break;
        }
    }
    return { faults: [...new Set(faults)], largestView, finished: state.played.includes(id) };
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    for (const miniGame of miniGames) {
        const { faults, largestView, finished } = exercise(miniGame.id, 31, fakeContext);
        check(`${miniGame.title} draws, panels, controls and views hold in every phase`, !faults.length && finished && largestView < (miniGame.id === "lightTrails" ? 16000 : miniGame.id === "mazeRace" ? 9000 : 8000), faults.length ? faults.slice(0, 3).join("; ") : `view ${largestView} bytes`);
    }
    const state = party.start(playersOf(10), { seed: 32, now: 0 });
    const faults: string[] = [];
    for (let now = 0; now < 2000000 && !party.over(state); now += frame) {
        party.tick(state, now, botPositions(state, [...Array(10).keys()]), {});
        state.effects.length = 0;
        botInput(state, now);
        if (Math.round(now / frame) % 120 || state.phase === "play") continue;
        const view = party.view(state, now);
        if (!survivesJson(view) || JSON.stringify(view).length >= 8000) faults.push(`view in ${state.phase}`);
        try {
            for (const slot of [0, 9]) {
                party.draw(fakeContext(), view, partyModule.secret(state, slot, now), { now, positions: {}, you: slot });
                partyModule.panel(view, partyModule.secret(state, slot, now), slot, now);
                party.control(view, partyModule.secret(state, slot, now), slot, now);
            }
        } catch (error) {
            faults.push(`${state.phase}: ${(error as Error).message}`);
        }
    }
    check("choosing, podium and awards draw for 10 players", !faults.length && party.over(state), [...new Set(faults)].join("; "));
};

const changeChecks = (check: Check) => {
    const passing = partyIn("cursorTag", 3, 40);
    const passingGame = passing.game;
    simulate(passing, 5000, 5100, () => ({ 0: { x: 500, y: 500 }, 1: { x: 520, y: 500 }, 2: { x: 1500, y: 500 } }));
    const wasIt = passingGame.its[0].slot;
    const places: { [slot: number]: Point } = { 0: { x: 500, y: 500 }, 1: { x: 520, y: 500 }, 2: { x: 1500, y: 500 } };
    const nearOf = (slot: number) => [0, 1, 2].filter((other) => other !== slot).sort((first, second) => Math.hypot(places[first].x - places[slot].x, places[first].y - places[slot].y) - Math.hypot(places[second].x - places[slot].x, places[second].y - places[slot].y))[0];
    party.away(passing, wasIt, true, 5100);
    simulate(passing, 5100, 5200, () => places);
    check("an It who goes Away passes It to the nearest present runner", passingGame.its.length === 1 && passingGame.its[0].slot === nearOf(wasIt) && passingGame.its[0].slot !== wasIt, `was ${wasIt}, now ${passingGame.its[0]?.slot}`);
    const hidden = partyIn("blendIn", 3, 53);
    party.away(hidden, 1, true, 5000);
    const hiddenMarks: Marks = party.view(hidden, 5000).marks;
    check("an Away player in a game that hides everyone stays hidden, faded on top", hiddenMarks[1]?.hidden === true && hiddenMarks[1]?.ghost === true && hiddenMarks[0]?.hidden === true, JSON.stringify(hiddenMarks));
    const outGames = ["caveFlight", "colorCall", "lightTrails", "memoryLights", "sumoRing", "thinIce", "spinJump", "wallBall", "towerStack", "musicalChairs", "quickDraw", "wordTrap", "shortFuse", "balloonBash", "hotPotato"];
    const telling = miniGames.filter((miniGame) => "outs" in miniGame && miniGame.outs).map((miniGame) => miniGame.id);
    const outParty = partyIn("sumoRing", 3, 53);
    Object.assign(outParty.game, { out: { 1: 5000, 2: 5000 } });
    party.away(outParty, 2, true, 5000);
    const outMarks: Marks = party.view(outParty, 5000).marks;
    check("someone out is crossed in every game that puts players out, someone Away never", outGames.sort().join() === telling.sort().join() && outMarks[1]?.out === true && !outMarks[0]?.out && !outMarks[2]?.out && outMarks[2]?.ghost === true, `${telling.join()} ${JSON.stringify(outMarks)}`);
    const sitting = partyIn("paintGrab", 2, 52);
    party.away(sitting, 1, true, 5000);
    simulate(sitting, 5000, 5400, () => ({ 0: { x: 400, y: 600 }, 1: { x: 1400, y: 600 } }));
    check("an Away player takes no part in the running mini game", sitting.game.counts[0] > 0 && sitting.game.counts[1] === 0);
    const quitting = partyIn("cashOut", 3, 51);
    party.away(quitting, 2, true, 5000);
    simulate(quitting, 5000, 5100, () => ({}));
    const opened = quitting.game.roundStart!;
    simulate(quitting, 5100, opened + 100, () => ({}));
    click(quitting, 0, 10, 500, opened + 100);
    click(quitting, 1, 10, 500, opened + 110);
    simulate(quitting, opened + 110, opened + 300, () => ({}));
    check("cash out ends a round early once every present player banked", quitting.game.endedAt !== null && !quitting.game.shown && quitting.game.banks.length === 2);

    const reach = partyIn("cursorTag", 3, 41);
    simulate(reach, 5000, 6200, () => ({ 0: { x: 200, y: 200 }, 1: { x: 1700, y: 900 }, 2: { x: 960, y: 1000 } }));
    const chaser = reach.game.its[0].slot;
    const [farther, nearer] = [0, 1, 2].filter((slot) => slot !== chaser);
    simulate(reach, 6200, 6200 + frame, () => ({ [chaser]: { x: 960, y: 600 }, [farther]: { x: 988, y: 600 }, [nearer]: { x: 970, y: 600 } }));
    check("cursor tag tags the nearest runner in reach, not the lowest slot", reach.game.its[0].slot === nearer, `tagged ${reach.game.its[0].slot}, nearer ${nearer}`);

    const racing = partyIn("mazeRace", 3, 11);
    const racingGame = racing.game;
    const finishAt = { x: finishLine + 30, y: racingGame.checkpoints[0].y };
    simulate(racing, 5000, 8000, () => ({ 0: racingGame.checkpoints[0], 1: racingGame.checkpoints[0], 2: racingGame.checkpoints[0] }));
    const before = racingGame.endsAt;
    simulate(racing, 8000, 8000 + frame, () => ({ 0: finishAt, 1: racingGame.checkpoints[0], 2: racingGame.checkpoints[0] }));
    check("the first finish cuts the maze time left to 20 s", racingGame.runners[0].finished !== null && racingGame.endsAt <= 8000 + frame + firstFinishLeft && racingGame.endsAt < before && racing.phase === "play");
    simulate(racing, 8100, 8100 + frame, () => ({ 0: finishAt, 1: finishAt, 2: racingGame.checkpoints[0] }));
    party.away(racing, 2, true, 8200);
    simulate(racing, 8200, 8200 + frame, () => ({ 0: finishAt, 1: finishAt }));
    check("the maze still ends when everyone present finished", racing.phase === "results");
    const slow = partyIn("mazeRace", 2, 12);
    const slowSpot = slow.game.checkpoints[0];
    simulate(slow, 5000, 5000 + 90000 + 2000, () => ({ 0: slowSpot, 1: slowSpot }));
    check("the maze still ends at 90 s with no finisher", slow.phase !== "play" && slow.phase !== "warmUp");

    for (const how of ["leave", "away"]) {
        const choosing = party.start(playersOf(4), { seed: 60, now: 0 });
        const gone = choosing.chooser!;
        if (how === "leave") party.leave(choosing, gone, 1000);
        else party.away(choosing, gone, true, 1000);
        const view = party.view(choosing, 1000);
        const next = choosing.chooser;
        const panel = partyModule.panel(view, partyModule.secret(choosing, next!, 1000), next!, 1000)!;
        check(`the chooser ${how === "leave" ? "leaving" : "going Away"} passes the choice on at once`, next !== gone && next !== null && choosing.endsAt >= 1000 + passedFor && panel.items!.every((item) => item.message?.kind === "pick"), `next ${next}`);
    }

    const worth = (amount: number) => {
        const chances = Array.from({ length: 4000 }, (_, place) => crashAfter((place + 0.5) / 4000));
        return (amount * chances.filter((wait) => potAt(0, wait) > amount).length) / chances.length;
    };
    const tries = [165, 300, 500, 700, 950].map(worth);
    check("banking around 500 pays best on average, sooner or later less", Math.max(...tries) === tries[2] && tries[0] > 150 && tries[4] > 150 && growth > 1 && resultFor === revealFor, tries.map((value) => value.toFixed(0)).join(", "));

    check("every mini game counts down 4 s", partyIn("cashOut", 2, 62).game.goAt === warmUpFor && partyIn("cursorTag", 2, 63).game.goAt === warmUpFor && warmUpFor === 4000);

    const counting = pickedIn("mazeRace", 2, 64);
    readyAll(counting, 0);
    const countingView = party.view(counting, 100);
    check("every page unfreezes at go by its own clock, before the view says play", countingView.phase === "warmUp" && party.control(countingView, null, 1, countingView.endsAt - 1).frozen === true && !party.control(countingView, null, 1, countingView.endsAt).frozen);
    const texts: string[] = [];
    const recorder = recorderOf(texts);
    const last = party.start(playersOf(3), { seed: 64, now: 0 });
    last.played = miniGames.slice(0, last.total - 1).map((miniGame) => miniGame.id);
    last.offer = [miniGames[last.total - 1].id];
    party.input(last, last.chooser!, { kind: "pick", game: miniGames[last.total - 1].id }, 0);
    readyAll(last, 0);
    const firstWarm = party.start(playersOf(3), { seed: 65, now: 0 });
    party.input(firstWarm, firstWarm.chooser!, { kind: "pick", game: firstWarm.offer[0] }, 0);
    readyAll(firstWarm, 0);
    party.draw(recorder, party.view(firstWarm, 100), null, { now: 100, positions: {}, you: 0 });
    const firstTexts = texts.splice(0, texts.length);
    party.draw(recorder, party.view(last, 100), null, { now: 100, positions: {}, you: 0 });
    check("the last game's countdown says it counts double", !firstTexts.includes("This one counts double") && texts.includes("This one counts double"));
    const told = miniGames.map((miniGame) => {
        const ready = pickedIn(miniGame.id, 3, 66);
        texts.length = 0;
        party.draw(recorder, party.view(ready, 100), null, { now: 100, positions: {}, you: 0 });
        return { id: miniGame.id, steers: texts.includes("Your mouse steers your runner") === (miniGame.mouse === "run"), rules: miniGame.rules.every((rule) => texts.includes(rule)), dash: miniGame.mouse === "run" || !texts.some((text) => /right click/i.test(text)) };
    });
    const untrue = told.filter((each) => !each.steers || !each.rules || !each.dash).map(({ id }) => id);
    check("the ready screen lists every rule, and how the mouse steers only where it does", !untrue.length, untrue.join(", "));
    const lines = [...miniGames.flatMap(({ rules, blurb }) => [...rules, blurb]), ...Object.values(twistTexts).map(({ about }) => about), ...Object.values(itemTexts).flatMap(({ short, about }) => [short, about].flat())];
    const wordy = lines.filter((line) => line.length > 56 || /, |[.!]$/.test(line));
    const long = miniGames.filter(({ rules, blurb }) => rules.join(" · ").length > 78 || blurb.length > 35).map(({ id }) => id);
    check("every rule, item and surprise is one short sentence without commas or a dot, the rules together fit the top bar", !wordy.length && !long.length, [...wordy, ...long].join(" | "));

    const results = partyIn("cashOut", 3, 50);
    let resultsAt = 0;
    let resultsTill = 0;
    let resultView: CursorPartyView | null = null;
    let now = 5000;
    for (; results.phase !== "choosing" && now < 400000; now += frame) {
        const was = results.phase;
        party.tick(results, now, {}, {});
        results.effects.length = 0;
        botInput(results, now);
        if (was !== "play" || results.phase !== "results") continue;
        resultsAt = now;
        resultsTill = results.endsAt;
        resultView = structuredClone(party.view(results, resultsTill - resultsFor));
    }
    const first = resultsTill - resultsFor;
    const resultPanel = partyModule.panel(resultView!, null, 0, first + winnerFor)!;
    check("the winner stands alone before the table", partyModule.panel(resultView!, null, 0, first + winnerFor - 1) === null && winnerFor === 2000);
    check("a results table shows 5 s, the winner before it, after every mini game: place and player, what they did, stars won and the total", Math.abs(now - resultsAt - resultsFor) < 2 * frame && resultsFor === 5000 + winnerFor && resultPanel.items!.length === 3 && resultPanel.title === "Cash Out" && resultPanel.columns?.join() === "Result,Stars,Total" && resultPanel.endsAt === resultsTill && resultPanel.items![0]!.state === "win" && resultPanel.items!.every((item) => item.cells?.length === 3 && /^[0-9]+ Banked$/.test(item.cells[0]) && /^[+][0-9]+$/.test(item.cells[1]) && /^[0-9]+$/.test(item.cells[2]) && /^[0-9]+(st|nd|rd|th)$/.test(item.place ?? "") && item.label), JSON.stringify(resultPanel.items!.map((item) => [item.place, item.label, ...(item.cells ?? [])])));
    const bossView: CursorPartyView = { ...resultView!, results: { ...resultView!.results!, game: boss } };
    check("the results ask for a vote on the mini game just played, never on the boss, which nobody chooses", resultPanel.likes === "cashOut" && partyModule.panel(bossView, null, 0, first + winnerFor)!.likes === undefined);
    check("the results panel and the next choice draw and keep their words short", [0, 1, 2].every((slot) => party.draw(recorderOf(), resultView!, null, { now: 6000, positions: {}, you: slot }) === undefined));
    check("the winner's moment draws on every page", [0, 1, 2].every((slot) => party.draw(recorderOf(), resultView!, null, { now: first + 900, positions: {}, you: slot }) === undefined));

    const sounds = quietRush(66);
    place(sounds.game, "big", 400, 500, 6000);
    click(sounds, 1, 400, 500, 6050);
    const hitEffects = simulate(sounds, 6060, 6400);
    click(sounds, 0, 1500, 900, 6500);
    const missed = sounds.effects.filter((effect) => effect.kind === "sound");
    check("a click's hit and miss sounds carry that player's slot", hitEffects.find((effect) => effect.name === "hit")?.slot === 1 && missed[0]?.name === "miss" && missed[0].slot === 0 && sounds.game.pops.at(-1)!.slot === 0 && sounds.game.pops.find((pop) => pop.text?.startsWith("+"))!.slot === 1);
    const maze = partyIn("mazeRace", 2, 11);
    simulate(maze, 5000, 5400, () => ({ 0: maze.game.checkpoints[0], 1: maze.game.checkpoints[0] }));
    const stunned = simulate(maze, 5400, 5400 + frame, () => ({ 0: { x: mazeLeft - wall / 2 - runnerRadius, y: hudHeight + cell / 2 }, 1: maze.game.checkpoints[0] }));
    const shared = partyIn("cursorTag", 2, 67);
    simulate(shared, 5000, 5100, () => ({ 0: { x: 500, y: 500 }, 1: { x: 520, y: 500 } }));
    const tagged = simulate(shared, 6100, 6100 + frame, () => ({ 0: { x: 500, y: 500 }, 1: { x: 520, y: 500 } }));
    check("a stun sound is personal, a tag sound is shared", stunned.find((effect) => effect.name === "miss")?.slot === 0 && tagged.find((effect) => effect.name === "tag") !== undefined && tagged.find((effect) => effect.name === "tag")!.slot === undefined);

    const spawning: TargetRushGame = TargetRush.start([0, 1, 2, 3], seeded(7), 0);
    const seen = new Map<number, Target>();
    for (let time = 0; time < 45000; time += 100) {
        TargetRush.tick(spawning, time, {}, {}, []);
        for (const target of spawning.targets) seen.set(target.id, target);
    }
    const lowest = Math.max(...[...seen.values()].flatMap((target) => [...Array(21).keys()].map((step) => targetAt(target, target.born + (step / 20) * kinds[target.kind].life.valueOf()).y + kinds[target.kind].radius)));
    check("target rush never spawns or drifts under the score pills", seen.size > 100 && lowest <= boardHeight - hudHeight + 0.5 && [...seen.values()].every((target) => target.y >= hudHeight + kinds[target.kind].radius), `lowest edge ${lowest.toFixed(0)}`);

    const shooting = partyIn("targetRush", 3, 68);
    Object.assign(shooting.game, { hits: { 0: 20, 1: 5, 2: 3 }, misses: { 0: 0, 1: 0, 2: 1 }, clicks: { 0: 20, 1: 5, 2: 40 } });
    const entries = TargetRush.award(shooting.game).entries;
    simulate(shooting, 5000, 5000 + 46000, () => ({}));
    check("sharpshooter counts resolved clicks and ties go to more clicks", entries.length === 2 && !entries.some((entry) => entry.slot === 2) && shooting.awards.find((award) => award.title === "Sharpshooter")?.slot === 0, JSON.stringify(shooting.awards));
};

const guideChecks = (check: Check) => {
    const desktop = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "LetsPlay.Desktop");
    const source = readFileSync(path.join(desktop, "Components", "Shared", "Dialogs", "GuideDialog.razor.cs"), "utf8");
    const listed = [...source.matchAll(/new\(\s*"(\w+)",\s*"([^"]+)"/g)].map((match) => `${match[1]} ${match[2]}`);
    const games = [{ id: party.id, title: party.title }, ...miniGames, { id: "treasureTrail", title: "Treasure Trail" }];
    const missing = games.filter((game) => !existsSync(path.join(desktop, "wwwroot", "Guide", `${game.id}.webp`))).map((game) => game.id);
    check("the guide lists every game in lineup order, each with its picture", listed.join() === games.map((game) => `${game.id} ${game.title}`).join() && !missing.length, missing.length ? `no picture for ${missing.join(", ")}` : `${listed.length} games`);
};

const musicChecks = (check: Check) => {
    const unknown = miniGames.filter((miniGame) => !trackNames.includes(miniGame.track)).map((miniGame) => miniGame.id);
    const used = new Set([...miniGames.map((miniGame) => miniGame.track), ...boards.map(({ spec }) => spec.song), "podium"]);
    check("every mini game and map names a loop the sound has, and every loop is heard somewhere", !unknown.length && trackNames.length === 24 && trackNames.every((name) => used.has(name)), [...unknown, ...trackNames.filter((name) => !used.has(name))].join(", "));
    const letter = (note: string) => note.slice(0, -1);
    const wrong = Object.entries(songs).flatMap(([name, song]) =>
        (song!.tune ?? []).flatMap((bar, place) => {
            const notes = bar.split(" ");
            const first = notes.find((note) => note !== "." && note !== "-")!;
            const fits = song!.chords[place].split(" ").some((note) => letter(note) === letter(first)) || notes[0] === ".";
            return notes.length === song!.pattern.length && song!.tune!.length === song!.chords.length && fits ? [] : [`${name} bar ${place + 1}`];
        }),
    );
    check("every tune fills its bars and starts each on a note of its chord", !wrong.length && pitchOf("A4") === 440 && Math.abs(pitchOf("C4") - 261.63) < 0.01 && Math.abs(pitchOf("Bb3") - 233.08) < 0.01, wrong.join(", "));
    const playingLoop = party.view(partyIn("cursorTag", 2, 70), 5000).music;
    const choosingLoop = party.view(party.start(playersOf(2), { seed: 71, now: 0 }), 0).music;
    const quiet = pickedIn("memoryLights", 2, 71);
    const readyLoop = party.view(quiet, 50).music;
    readyAll(quiet, 0);
    const countdownLoop = party.view(quiet, 100).music;
    party.tick(quiet, warmUpFor, {}, {});
    const restingLoop = party.view(quiet, warmUpFor + 100).music;
    const ending = partyIn("cashOut", 2, 72);
    const endedLoops = (["results", "podium", "awards"] as const).map((phase) => party.view({ ...ending, phase }, 0).music);
    check("the party plays a mini game's loop only while it plays, none while one rests, the podium's after the last", playingLoop === "chase" && choosingLoop === null && readyLoop === null && countdownLoop === null && restingLoop === null && endedLoops.join() === ",podium,podium", JSON.stringify([playingLoop, choosingLoop, countdownLoop, restingLoop, ...endedLoops]));
};

const readyChecks = (check: Check) => {
    const waiting = pickedIn("cursorTag", 3, 80);
    click(waiting, 0, 960, 540, 100);
    click(waiting, 1, 960, 540, 200);
    party.tick(waiting, 1000, {}, {});
    const held = waiting.phase === "ready" && !waiting.game;
    const heard = (waiting.effects as LooseEffect[]).filter((effect) => effect.kind === "sound" && effect.name === "ready").map((effect) => effect.slot).join();
    click(waiting, 1, 960, 540, 1100);
    click(waiting, 2, 960, 540, 1200);
    party.tick(waiting, 1300, {}, {});
    check("the countdown waits for every player's click, each click heard once by that player", held && heard === "0,1" && waiting.phase === "warmUp" && waiting.endsAt === 1300 + warmUpFor && waiting.ready.join() === "0,1,2", `${heard}, ${waiting.phase}`);

    const sleepy = pickedIn("cursorTag", 3, 81);
    party.away(sleepy, 2, true, 50);
    click(sleepy, 0, 960, 540, 100);
    click(sleepy, 1, 960, 540, 100);
    party.tick(sleepy, 200, {}, {});
    check("an Away player is never waited for, and still plays", sleepy.phase === "warmUp" && sleepy.game!.slots.includes(2));

    const idle = pickedIn("cursorTag", 3, 82);
    party.tick(idle, readyFor - 1, {}, {});
    const stillReady = idle.phase === "ready";
    party.tick(idle, readyFor, {}, {});
    check("12 s unanswered starts anyway", stillReady && idle.phase === "warmUp" && readyFor === 12000);

    const pointing = pickedIn("targetRush", 2, 84);
    const readyControl = party.control(party.view(pointing, 100), null, 0, 100);
    party.tick(pointing, readyFor, {}, {});
    const warmControl = party.control(party.view(pointing, readyFor), null, 0, readyFor);
    check("ready and every game capture the mouse, pointer games too, every pointer shows", readyControl.mode === "point" && readyControl.capture === true && warmControl.mode === "point" && warmControl.capture === true);

    const late = partyIn("cashOut", 2, 85);
    partyModule.join(late, { slot: 2, name: "Robin" }, 5100);
    toChoosing(late, true);
    party.input(late, late.chooser!, { kind: "pick", game: late.offer[0] }, late.endsAt - 5000);
    const at = late.endsAt - readyFor;
    click(late, 0, 960, 540, at);
    click(late, 1, 960, 540, at);
    party.tick(late, at + 100, {}, {});
    const waitedForRobin = late.phase === "ready" && party.control(party.view(late, at + 100), null, 2, at + 100).mode === "point";
    click(late, 2, 960, 540, at + 200);
    party.tick(late, at + 300, {}, {});
    check("a late joiner readies with the rest", waitedForRobin && late.phase === "warmUp" && late.game!.slots.includes(2));

    const texts: string[] = [];
    const shown = pickedIn("cursorTag", 3, 86);
    click(shown, 1, 960, 540, 100);
    party.draw(recorderOf(texts), party.view(shown, 500), null, { now: 500, positions: {}, you: 1 });
    const tag = miniGames.find((miniGame) => miniGame.id === "cursorTag")!;
    check("the ready screen shows the name, the rule and the mouse, a card a player, your own click waiting for the others", [tag.title, ...tag.rules, "Your mouse steers your runner", "Ready", "Waiting", "Waiting for the others"].every((text) => texts.includes(text)) && !texts.includes("Click when you are ready"), texts.join(" | "));
};

const awardChecks = (check: Check) => {
    const historyOf = (...games: number[][]): Played[] => games.map((places, index) => ({ game: `game${index}`, rows: places.map((place, slot) => ({ slot, place, gained: places.length - place + 1 })) }));
    const contenders = (scores: number[]) => scores.map((score, slot) => ({ slot, name: names[slot], score }));
    const awardOf = (title: string, history: Played[], scores = [10, 10, 10, 10], away = {}) => partyAwards(seeded(91), history, contenders(scores), away).find((award) => award.title === title);
    const swings = historyOf([1, 2, 3, 4], [4, 1, 2, 3], [1, 2, 3, 4]);
    const stays = historyOf([1, 2, 3, 4], [2, 3, 1, 4], [3, 1, 2, 4]);
    const streak = historyOf([1, 2, 3, 4], [1, 2, 3, 4], [2, 1, 3, 4]);
    const turns = historyOf([1, 2, 3, 4], [1, 2, 3, 4], [4, 3, 2, 1], [4, 3, 2, 1]);
    const won = [awardOf("Rollercoaster", swings), awardOf("Steady", stays), awardOf("Bridesmaid", swings), awardOf("On a Roll", streak), awardOf("Comeback", turns)];
    check("rollercoaster, steady, bridesmaid, on a roll and comeback go to the right player on a made up history", won.map((award) => `${award?.slot} ${award?.text}`).join() === "0 1st to 4th,3 Always 4th,1 2 Times 2nd,0 2 Wins Running,3 4th to 1st" && won.every((award) => award!.line.length > 0), JSON.stringify(won.map((award) => [award?.slot, award?.text])));
    const short = historyOf([1, 2, 3, 4], [2, 1, 3, 4]);
    check("an award needs its least: 3 games for rollercoaster and steady, 2 seconds, 2 wins running", !awardOf("Rollercoaster", short) && !awardOf("Steady", short) && !awardOf("Bridesmaid", short) && !awardOf("On a Roll", short));
    const spoon = awardOf("Wooden Spoon", swings, [12, 11, 9, 4]);
    const tiedSpoon = awardOf("Wooden Spoon", swings, [12, 11, 4, 4]);
    const pair = partyAwards(seeded(91), swings, contenders([12, 11]), {});
    const photo = awardOf("Photo Finish", swings, [12, 11, 9, 4]);
    const dreamer = awardOf("Daydreamer", swings, undefined, { 1: 700, 2: 500 });
    check("wooden spoon, photo finish and daydreamer follow their rules, a tie for last going to one of them", spoon?.slot === 3 && spoon.text === "4 Stars" && [2, 3].includes(tiedSpoon?.slot ?? -1) && !pair.some((award) => award.title === "Wooden Spoon") && photo?.slot === 0 && photo.text === "Won by 1" && !awardOf("Photo Finish", swings, [12, 10, 9, 4]) && !awardOf("Photo Finish", swings, [12, 12, 9, 4]) && dreamer?.slot === 1 && dreamer.text === "Away 11.7s", JSON.stringify([spoon, tiedSpoon, photo, dreamer].map((award) => [award?.slot, award?.text])));

    const earned = [...Array(10).keys()].map((index) => ({ title: `Award ${index}`, slot: index % 4, name: names[index % 4], text: "1", line: "A line", at: 0 }));
    const six = pickAwards(seeded(92), earned, awardsShown, 100000);
    const eight = pickAwards(seeded(92), earned, awardsShownLong, 100000);
    check("six awards show of more, eight in a long party, every winner once before anyone twice, each 1.2 s after the last", six.length === 6 && eight.length === 8 && new Set(six.slice(0, 4).map((award) => award.slot)).size === 4 && new Set(eight.slice(0, 4).map((award) => award.slot)).size === 4 && six.every((award, place) => award.at === 100000 + awardFirst + place * awardEvery) && awardsFor(6) === 4000 + 6 * awardEvery, six.map((award) => award.slot).join());
};

const inGame = (count: number, game: string, setUp: (state: CursorPartyState) => void = () => {}) => {
    const state = party.start(playersOf(count), { seed: 12, now: 0, length: "10" });
    state.offer = [game];
    state.played = ["wallBall"];
    party.input(state, state.chooser!, { kind: "pick", game }, 0);
    setUp(state);
    clickAll(state, 10);
    party.tick(state, 20, {}, {});
    party.tick(state, state.endsAt, {}, {});
    state.effects.length = 0;
    return state;
};

const endWith = (state: CursorPartyState, scores: number[]) => {
    const { game } = state;
    Object.assign(game!, { points: Object.fromEntries(scores.map((score, slot) => [slot, score])), endsAt: state.endsAt + 1 });
    party.tick(state, state.endsAt + 2, {}, {});
    return state;
};

const rewardChecks = (check: Check) => {
    const first = endWith(inGame(3, "kingOfTheHill"), [5, 9, 1]);
    const worn = first.crown === 1 && party.view(first, first.endsAt).crown === 1;
    const next = (scores: number[]) => endWith(inGame(3, "kingOfTheHill", (state) => (state.crown = 1)), scores);
    const beaten = next([9, 5, 1]);
    const kept = next([5, 9, 1]);
    const shared = next([9, 9, 1]);
    check("the winner of the last mini game wears the crown, whoever finishes above them gets a star more", worn && beaten.players.map((player) => player.gained).join() === "4,2,1" && beaten.crown === 0 && beaten.results!.notes.join() === `Crown Beaten: 1 Star for ${named(0, "Sam")}` && kept.players.map((player) => player.gained).join() === "2,3,1" && !kept.results!.notes.length && shared.crown === null, JSON.stringify(beaten.results));

    const golden = inGame(2, "coinRush");
    const held = (golden.game as unknown as { held: { [slot: number]: number }; coins: object[] });
    const grab = (at: number) => {
        held.coins = [{ id: 1, kind: "gold", x: 400, y: 400, from: at - 5000, ends: at + 5000 }];
        const before = held.held[0];
        party.tick(golden, at, { 0: { x: 400, y: 400 } }, {});
        return held.held[0] - before;
    };
    const ends = golden.goldenAt! + goldenFor;
    const plain = grab(ends - goldenFor - 100);
    const rich = grab(ends - goldenFor + 100);
    check("in the last 8 s of a timed point game every point counts double", goldenFor === 8000 && plain > 0 && rich === plain * 2 && miniGames.filter((miniGame) => "golden" in miniGame).every((miniGame) => ["points", "held"].includes(String((miniGame as { golden?: string }).golden))), `${plain} then ${rich}`);

    const snow = inGame(3, "sumoRing");
    const out = (snow.game as unknown as { out: { [slot: number]: number } }).out;
    const now = snow.endsAt + 1000;
    party.tick(snow, now, {}, {});
    const barred = party.control(party.view(snow, now), null, 2, now).mode;
    out[2] = now;
    const throwing = party.control(party.view(snow, now), null, 2, now).mode;
    const throwAt = (at: number) => party.input(snow, 2, { kind: "click", x: 900, y: 560, lag: 0 }, at);
    throwAt(now);
    throwAt(now + throwEvery - 1);
    const one = snow.snow.length;
    snow.effects.length = 0;
    party.tick(snow, now + snowFlight, { 0: { x: 940, y: 560 }, 1: { x: 900 - snowReach - 1, y: 560 } }, {});
    const pushes = snow.effects.filter((effect) => effect.kind === "push");
    party.tick(snow, now + throwEvery, { 0: { x: 940, y: 560 } }, {});
    throwAt(now + throwEvery);
    check("whoever is out throws a snowball every 2.5 s, which lands 0.6 s later and pushes whoever it hits a little", barred === "run" && throwing === "point" && one === 1 && pushes.length === 1 && pushes[0].slot === 0 && pushes[0].kind === "push" && pushes[0].x > 0 && pushes[0].x < 300 && snow.snow.length === 1, JSON.stringify([barred, throwing, one, pushes, snow.snow, snow.phase]));

    const teams = (scores: number[]) =>
        endWith(inGame(4, "kingOfTheHill", (state) => {
            state.twist = "teams";
            state.squads.teams = [[0, 1], [2, 3]];
        }), scores);
    const blue = teams([9, 1, 4, 3]);
    const even = teams([9, 1, 9, 1]);
    const amber = teams([9, 1, 10, 5]);
    const ring = party.view(inGame(4, "kingOfTheHill", (state) => Object.assign(state, { twist: "teams", squads: { ...state.squads, teams: [[0, 1], [2, 3]] } })), 5000).marks as { [slot: number]: { ring?: string } };
    check("in a Team Battle the better team on average wins, the front runner's when level, and teammates rank by their own result", blue.results!.notes[0] === "Blue beat Amber" && blue.results!.rows.map((row) => row.slot).join() === "0,1,2,3" && blue.players.map((player) => player.gained).join() === "4,3,2,1" && even.results!.notes[0] === "Blue and Amber drew" && even.results!.rows.filter((row) => row.place === 1).map((row) => row.slot).join() === "0,2" && amber.results!.rows.map((row) => row.slot).join() === "2,3,0,1" && amber.results!.notes[0] === "Amber beat Blue" && amber.players.map((player) => player.gained).join() === "2,1,4,3" && ring[0]!.ring === ring[1]!.ring && ring[0]!.ring !== ring[2]!.ring, JSON.stringify([blue.results!.notes, amber.results]));

    const golem = party.start(playersOf(3), { seed: 12, now: 0, length: "5" });
    const early = golem.gameId === null;
    Object.assign(golem, { phase: "results", played: ["hoops", "jaywalk"], endsAt: 100 });
    party.tick(golem, 100, {}, {});
    const due = golem.phase === "ready" && golem.gameId === boss && golem.chooser === null && golem.twist === null;
    clickAll(golem, 200);
    party.tick(golem, 300, {}, {});
    party.tick(golem, golem.endsAt, {}, {});
    Object.assign(golem.game!, { fell: { slot: 0, at: golem.endsAt }, points: { 0: 5, 1: 3, 2: 1 }, endsAt: golem.endsAt });
    party.tick(golem, golem.endsAt + 1, {}, {});
    check("the boss comes by itself in the middle, and beating it pays everyone a star more", early && due && golem.players.map((player) => player.gained).join() === "4,3,2" && golem.results!.notes[0] === "Golem Beaten: 1 Star for everyone", JSON.stringify(golem.results));
};

const seatNewsChecks = (check: Check, fakeContext: () => FakeContext) => {
    const said = (state: CursorPartyState, now: number, you: number) => {
        const texts: string[] = [];
        partyModule.drawOver!(recorderOf(texts), party.view(state, now), { now, you });
        return texts.filter((text) => text !== "Tab").join("");
    };
    const state = party.start(playersOf(3), { seed: 9, now: 0 });
    state.players[2].score = 7;
    party.away(state, 1, true, 1000, true);
    party.tick(state, 1100, {}, {});
    const lost = said(state, 1500, 0) === "Alex lost connection" && said(state, 1500, 1) === "";
    const gone = said(state, 1000 + newsFor + 1, 0) === "";
    party.away(state, 1, false, 6000, false);
    const back = said(state, 6200, 0) === "Alex is back";
    party.away(state, 1, true, 12000);
    const quiet = said(state, 12100, 0) === "";
    party.leave(state, 2, 20000);
    const left = said(state, 20200, 0) === "Robin left the party";
    const view = party.view(state, 20200);
    const pills = scoresOf(rankedBy(view.players, (player) => player.score), (player) => String(player.score));
    const shown = pills.map((pill) => `${pill.name} ${pill.value} ${pill.note ?? ""}`).join("|") === "Sam 0 |Alex 0 Away|Robin 7 Left";
    party.join(state, { slot: 2, name: "Robin", returning: true }, 30000);
    const returned = said(state, 30200, 0) === "Robin is back" && state.players[2].score === 7;
    party.draw(fakeContext(), view, null, { now: 20200, positions: {}, you: 0, scores: { x: 960, y: 400 } });
    check("everyone but them sees for a moment who lost connection, left or is back, and a leaver stays in the scores, greyed and last", lost && gone && back && quiet && left && shown && returned, JSON.stringify([lost, gone, back, quiet, left, shown, returned]));
};

const keepChecks = (check: Check) => {
    const state = party.start(playersOf(3), { seed: 61, now: 0, length: "5", surprises: true });
    const safe = new Map<string, object | null | undefined>();
    let picked = false;
    let now = 0;
    for (; now < 900000 && !(state.phase === "results" && state.played.length === 1); now += frame) {
        safe.set(state.phase, party.keep!(state));
        if (state.phase === "choosing" && !state.played.length && now > 1000 && !picked) {
            const [game, over] = state.offer;
            party.input(state, state.chooser!, { kind: "pick", game }, now);
            picked = isDeepStrictEqual(party.view(state, now).picked, { game, over });
        }
        botInput(state, now);
        party.tick(state, now, botPositions(state, [0, 1, 2]), { 0: 0, 1: 30, 2: 60 });
        state.effects.length = 0;
    }
    safe.set(state.phase, party.keep!(state));
    const late = party.start(playersOf(2), { seed: 61, now: 0 });
    party.tick(late, chooseFor, {}, {});
    check("the picked and the passed over game are in the view, a choice that ran out is nobody's pick", picked && late.phase === "ready" && late.picked === null, JSON.stringify(state.picked));
    check("standings are safe between mini games only", ["ready", "warmUp", "play"].every((phase) => safe.has(phase) && safe.get(phase) === undefined) && Boolean(safe.get("choosing")) && Boolean(safe.get("results")));
    const kept: unknown = JSON.parse(JSON.stringify(party.keep!(state)));
    const seats = [{ slot: 1, name: "Alex" }, { slot: 2, name: "Robin", away: true }, { slot: 3, name: "Kim" }];
    const next = party.start(seats, { seed: 62, now: 50, kept });
    const same = next.players.slice(0, 3).every((player, index) => player.score === state.players[index].score);
    const who = next.players.map((player) => `${player.slot}${player.gone ? " gone" : ""}${player.away ? " away" : ""}${player.watching ? " watching" : ""}`).join();
    check("the next host goes on from them: stars, rounds and awards kept, who is missing gone, someone new watching", same && next.played.join() === state.played.join() && next.total === 5 && next.awards.length === state.awards.length && next.surprises !== null && next.results === null && next.phase === "choosing" && next.endsAt > 50 && who === "0 gone,1,2 away,3 watching", `${who} ${next.phase}`);
    for (; now < 1800000 && !party.over(next); now += frame) {
        botInput(next, now);
        party.tick(next, now, botPositions(next, [1, 2, 3]), { 1: 30, 2: 60, 3: 40 });
        next.effects.length = 0;
    }
    check("a party handed over plays to its podium, where nothing is left to hand over", party.over(next) && next.played.length === 5 && party.keep!({ ...next, phase: "podium" }) === null, next.played.join());
    const odd = [null, 7, {}, { players: 3 }].every((kept) => party.start(playersOf(2), { seed: 3, now: 0, kept }).played.length === 0);
    check("standings that make no sense start a fresh party", odd);
};

const extraChecks = (check: Check) => {
    const skip = miniGames.slice(0, -8).map((miniGame) => miniGame.id);
    const few = party.start(playersOf(3), { seed: 4, now: 0, length: "50", skip });
    let offered = 0;
    let bad = 0;
    for (let now = 0; !party.over(few) && now < 3600000; now += 100) {
        if (few.phase === "choosing") {
            offered++;
            bad += few.offer.filter((id) => skip.includes(id)).length;
        }
        clickAll(few, now);
        party.tick(few, now, {}, {});
        few.effects.length = 0;
    }
    check("a switched off game is never offered, and a party is as long as what is left", offered > 0 && bad === 0 && few.total === 8 && few.played.length === 8, `${bad} bad, ${few.played.length} played`);
    const all = party.start(playersOf(2), { seed: 4, now: 0, length: "50", skip: miniGames.slice(0, -3).map((miniGame) => miniGame.id) });
    check("switching off all but 3 plays every game instead", all.total === 50 && !all.skip.length);

    const practice = party.start(playersOf(4), { seed: 4, now: 0, only: "cashOut" });
    const straight = practice.phase === "ready" && practice.gameId === "cashOut" && practice.effects.every((effect) => effect.kind !== "tally");
    let at = 0;
    for (; !party.over(practice) && at < 300000; at += 50) {
        clickAll(practice, at);
        party.tick(practice, at, {}, {});
    }
    check("practice starts its one game at once, counts no double and ends after its results", straight && party.over(practice) && practice.played.join() === "cashOut" && !practice.history.some((played) => played.rows.some((row) => row.gained > 4)), `${at} ms`);

    const seen = new Map<string, number>();
    let rounds = 0;
    let wrong = 0;
    for (let seed = 1; seed <= 60; seed++) {
        const state = party.start(playersOf(4), { seed, now: 0, length: "10", surprises: true });
        let before: string | null = null;
        for (let round = 0; round < 10; round++) {
            state.phase = "choosing";
            state.chooser = 0;
            state.offer = [miniGames[(seed * 7 + round) % (miniGames.length - 1)].id];
            party.input(state, 0, { kind: "pick", game: state.offer[0] }, 0);
            rounds++;
            if (state.twist && (round === 0 || round === 9 || before)) wrong++;
            if (state.twist) seen.set(state.twist, (seen.get(state.twist) ?? 0) + 1);
            before = state.twist;
            state.played.push(state.offer[0]);
        }
    }
    const total = [...seen.values()].reduce((sum, count) => sum + count, 0);
    check("about 1 round in 4 has a twist, every kind comes up, never first, last or twice in a row", wrong === 0 && seen.size === Object.keys(twistTexts).length && total / rounds > 0.18 && total / rounds < 0.32, `${total} of ${rounds}, ${JSON.stringify([...seen])}`);

    const twisted = partyIn("coinRush", 3, 5);
    const controlOf = () => partyModule.control(party.view(twisted, 6000), null, 0, 6000);
    twisted.twist = "speed";
    const fast = controlOf().speed;
    twisted.twist = "dash";
    const quick = controlOf().dash;
    twisted.twist = "tiny";
    const small = (party.view(twisted, 6000) as CursorPartyView).marks[0]?.tiny;
    check("turbo runs 60% faster, a dash frenzy is ready in 0.9 s and tiny players are drawn small", fast === runnerSpeed * 1.6 && quick?.cooldown === 900 && small === true, JSON.stringify([fast, quick, small]));
    twisted.twist = "dark";
    check("lights out draws on every page, a watcher's too", [0, 1, undefined].every((you) => party.draw(recorderOf(), party.view(twisted, 6000), null, { now: 6000, positions: { 0: { x: 500, y: 500 }, 1: { x: 900, y: 500 } }, you }) === undefined));

    const react = party.start(playersOf(2), { seed: 4, now: 0 });
    party.input(react, 1, { kind: "emote", emote: 2 }, 1000);
    party.input(react, 1, { kind: "emote", emote: 3 }, 1100);
    for (const emote of [-1, 6, 1.5, "2", null]) party.input(react, 0, { kind: "emote", emote }, 1000);
    const shown = party.view(react, 1500).emotes;
    check("a reaction shows on every page for 2.4 s, one each 0.6 s, anything else is ignored", shown[1]?.emote === 2 && !shown[0] && !party.view(react, 3400).emotes[1], JSON.stringify(shown));
};

const seatChecks = (check: Check) => {
    const still = miniGames.filter(({ id }) => {
        const starts = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => (party.start(playersOf(6), { seed, now: 0, only: id }).coming!.view as { starts?: { [slot: number]: Point } }).starts?.[0]);
        return starts[0] && new Set(starts.map((start) => `${start!.x} ${start!.y}`)).size < 3;
    });
    check("nobody starts a mini game at the same place every time", !still.length, still.map(({ id }) => id).join(", "));
};

export async function run({ check, fakeContext }: Harness) {
    guideChecks(check);
    musicChecks(check);
    readyChecks(check);
    awardChecks(check);
    changeChecks(check);
    targetRushChecks(check);
    tagChecks(check);
    mazeChecks(check);
    hillChecks(check);
    paintChecks(check);
    cashOutChecks(check);
    partyChecks(check);
    drawChecks(check, fakeContext);
    keepChecks(check);
    extraChecks(check);
    rewardChecks(check);
    seatNewsChecks(check, fakeContext);
    seatChecks(check);
}

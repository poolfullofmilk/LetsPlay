import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../Shared.ts";
import type { Effect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { oneTower as TowerStack,
    type Lane,
    type TowerStackGame,
    armFor,
    baseOf,
    blockAt,
    fallenFor,
    keptBlocks,
    laneMost,
    laneOf,
    length,
    narrowest,
    nextAfter,
    sweepFor,
} from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/TowerStack.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardWidth, edge } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { frame, goAt, slotsOf, survivesJson } from "../Shared.ts";
import { grace } from "../../LetsPlay.Desktop/Scripts/Games/Rounds.ts";

const gameOf = (count: number, swings = false): TowerStackGame => TowerStack.start(slotsOf(count), () => (swings ? 0.4 : 0.5), goAt);
const laneFor = (game: TowerStackGame, slot: number) => laneOf(game.order.length, game.order.indexOf(slot));

const clickAt = (game: TowerStackGame, slot: number, now: number, lag = 0) => {
    const effects: Effect[] = [];
    TowerStack.click(game, slot, { kind: "click", x: 960, y: 540, lag }, now, effects);
    return effects;
};

const timeFor = (game: TowerStackGame, slot: number, target: number) => {
    const slide = game.towers[slot].slide!;
    const lane = laneFor(game, slot);
    const low = lane.left + slide.width / 2;
    const share = (target - low) / (lane.width - slide.width);
    return slide.spawnAt + (slide.height % 2 === 0 ? share : 1 - share) * sweepFor(slide.height);
};

const laneChecks = (check: Check) => {
    const faults: string[] = [];
    for (const count of [2, 8, 10]) {
        const lanes = slotsOf(count).map((index) => laneOf(count, index));
        const fit = lanes.every((lane) => lane.width <= laneMost && lane.left >= edge - 0.01 && lane.left + lane.width <= boardWidth - edge + 0.01);
        const apart = lanes.slice(1).every((lane, index) => lane.left >= lanes[index].left + lanes[index].width + 15.99);
        const centred = Math.abs(lanes[0].left - (boardWidth - lanes.at(-1)!.left - lanes.at(-1)!.width)) < 0.01;
        if (!fit || !apart || !centred) faults.push(`${count}: ${JSON.stringify(lanes)}`);
    }
    check("lanes for 2, 8 and 10 players fit the board, centred, and never overlap", !faults.length && laneOf(2, 0).width === laneMost && laneOf(10, 0).width === 168, faults.join("; "));
};

const blockChecks = (check: Check) => {
    const lane: Lane = { left: 652, width: 300 };
    const faults: string[] = [];
    for (const swings of [false, true]) for (const height of [0, 1, 7, 20, 31]) {
        const width = 135 - height * 3;
        const [slide, site, pace] = [{ spawnAt: 0, height, width }, { share: 0.45, swings }, swings ? 1.4 : 1];
        let last = blockAt(slide, lane, site, 0);
        for (let now = 1; now <= 6000; now++) {
            const centre = blockAt(slide, lane, site, now);
            if (centre - width / 2 < lane.left - 1e-9 || centre + width / 2 > lane.left + lane.width + 1e-9) faults.push(`outside at ${height}`);
            if (Math.abs(centre - last) > ((lane.width - width) / sweepFor(height) / pace) * (swings ? Math.PI / 2 : 1) + 1e-9) faults.push(`jump at ${height}`);
            last = centre;
        }
        const low = lane.left + width / 2;
        const high = lane.left + lane.width - width / 2;
        const sweep = sweepFor(height) * pace;
        const [starts, across, back] = [0, sweep, sweep * 2].map((now) => blockAt(slide, lane, site, now));
        const [first, second] = height % 2 === 0 ? [low, high] : [high, low];
        if (Math.abs(starts - first) > 1e-9 || Math.abs(across - second) > 1e-9 || Math.abs(back - first) > 1e-9) faults.push(`sides at ${height}`);
    }
    const sweeps = [0, 10, 20, 21, 40].map(sweepFor).join();
    const sites = new Set(Array.from({ length: 200 }, (_, seed) => JSON.stringify(TowerStack.view(TowerStack.start(slotsOf(2), seeded(seed), goAt)).site)));
    check("a round draws one of five widths for every tower and a crane that glides or swings, on every page alike", sites.size === 10, [...sites].join(" "));
    check("a block slides or swings wholly inside its lane, smoothly, a sweep of 900 ms less 24 a block, 420 at least, 1.4 times that for a swing, from alternating sides", !faults.length && sweeps === "900,660,420,420,420", faults.slice(0, 3).join("; ") || sweeps);
};

const arithmeticChecks = (check: Check) => {
    const perfect = gameOf(2);
    const perfectAt = timeFor(perfect, 0, 805);
    const perfectSound = clickAt(perfect, 0, perfectAt);
    const landed = perfect.towers[0];
    check(
        "a centre within 5 px of the one under it is perfect: full width on top of it, coin to you alone",
        isDeepStrictEqual(baseOf(laneFor(perfect, 0), perfect.site), [802, 135]) && isDeepStrictEqual(landed.blocks, [[802, 135]]) && landed.drop?.kind === "perfect" && perfect.perfects[0] === 1 && isDeepStrictEqual(perfectSound, [{ kind: "sound", name: "perfect", slot: 0 }]),
        JSON.stringify(landed),
    );

    const cut = gameOf(2);
    const cutSound = clickAt(cut, 0, timeFor(cut, 0, 830));
    const drop = cut.towers[0].drop;
    check(
        "otherwise the overhang is cut off: 28 px over leaves 107 at 816, the 28 px piece at 883.5 falls, tick to you alone",
        isDeepStrictEqual(cut.towers[0].blocks, [[816, 107]]) && drop?.kind === "cut" && isDeepStrictEqual(drop.cut, { centre: 883.5, width: 28 }) && cut.towers[0].height === 1 && cut.perfects[0] === 0 && isDeepStrictEqual(cutSound, [{ kind: "sound", name: "stack", slot: 0 }]),
        JSON.stringify(drop),
    );
    const respawn = cut.towers[0].slide!;
    check("after a landing the next block spawns 250 ms later, as wide as the new top", respawn.spawnAt === Math.round(drop!.at) + nextAfter && respawn.width === 107 && respawn.height === 1 && nextAfter === 250);

    const narrowOf = () => {
        const game = gameOf(2);
        Object.assign(game.towers[0], { blocks: [[802, 20]], height: 1, slide: { spawnAt: goAt, width: 20, height: 1 } });
        return game;
    };
    const missed = narrowOf();
    const missAt = timeFor(missed, 0, 760);
    const missSound = clickAt(missed, 0, missAt);
    const ignored = clickAt(missed, 0, missAt + 900);
    check(
        "no overlap is a miss: the tower keeps its height and is over, miss to you, later clicks nothing",
        missed.towers[0].drop?.kind === "miss" && missed.towers[0].drop.centre === 760 && missed.towers[0].slide === null && !ignored.length && missed.towers[0].height === 1 && isDeepStrictEqual(missSound, [{ kind: "sound", name: "miss", slot: 0 }]),
    );
    const fellOf = (heights: (number | null)[]) => {
        const game = gameOf(heights.length);
        heights.forEach((height, slot) => Object.assign(game.towers[slot], height === null ? { height: 3, blocks: [[802, 20]] } : { height, slide: null, drop: { kind: "miss", centre: 760, width: 20, at: goAt + 5000 } }));
        return game;
    };
    const overAt = (heights: (number | null)[], now: number) => TowerStack.done(fellOf(heights), goAt + now);
    check("the game ends 1.2 s after everyone fell, or once the last one standing is tallest, never while a rival is as tall", overAt([1, 2], 5000 + fallenFor) && !overAt([1, 2], 5000 + fallenFor - 1) && overAt([2, null], 5000 + fallenFor) && !overAt([3, null], 20000) && !overAt([1, null, null], 20000) && fallenFor === 1200);
    const thin = narrowOf();
    clickAt(thin, 0, timeFor(thin, 0, 817));
    const floor = narrowOf();
    clickAt(floor, 0, timeFor(floor, 0, 816));
    check("nothing narrower than 6 px: a 5 px overlap is a miss, 6 px lands", narrowest === 6 && thin.towers[0].drop?.kind === "miss" && isDeepStrictEqual(floor.towers[0].blocks.at(-1), [809, 6]), JSON.stringify(floor.towers[0].blocks));
};

const timingChecks = (check: Check) => {
    const far = gameOf(2);
    const at = timeFor(far, 0, 830);
    clickAt(far, 0, at + 120, 120);
    const near = gameOf(2);
    clickAt(near, 0, at + 120);
    check("a drop counts where the block was when that player clicked, a far friend's 120 ms of lag taken off", isDeepStrictEqual(far.towers[0].blocks, [[816, 107]]) && !isDeepStrictEqual(near.towers[0].blocks, far.towers[0].blocks), JSON.stringify(near.towers[0].blocks));

    const early = gameOf(2);
    const tooSoon = clickAt(early, 0, goAt + armFor - 1);
    const lateLag = clickAt(early, 0, goAt + armFor + 40, 60);
    const counted = clickAt(early, 0, goAt + armFor);
    check("a click sooner than 150 ms after the spawn is nothing, lag included", tooSoon.length === 0 && lateLag.length === 0 && counted.length === 1 && early.towers[0].height === 1);

    const away = gameOf(3);
    away.away = new Set([1]);
    const sitting = clickAt(away, 1, goAt + 600);
    const gone = gameOf(3);
    gone.slots = [0, 2];
    check("an Away player or one who left drops nothing", sitting.length === 0 && away.towers[1].height === 0 && clickAt(gone, 1, goAt + 600).length === 0);

    const ending = gameOf(2);
    const endsAt = goAt + length;
    ending.towers[0].slide!.spawnAt = endsAt - 1000;
    ending.towers[1].slide!.spawnAt = endsAt - 1000;
    const inFlight = clickAt(ending, 0, endsAt + 100, 120);
    const after = clickAt(ending, 1, endsAt + 100, 60);
    const doneAt = [endsAt + grace - 1, endsAt + grace].map((now) => TowerStack.done(ending, now));
    check("a click seen before the end counts, one seen after does nothing, done 150 ms after the 35 s", inFlight.length === 1 && after.length === 0 && isDeepStrictEqual(doneAt, [false, true]));
};

const keptChecks = (check: Check) => {
    const game = gameOf(2);
    for (let block = 0; block < 25; block++) {
        const centre = (game.towers[0].blocks.at(-1) ?? baseOf(laneFor(game, 0), game.site))[0];
        clickAt(game, 0, timeFor(game, 0, centre));
    }
    const view = TowerStack.view(game);
    check("the view per lane holds the last 16 blocks at most, the height counts them all", game.towers[0].height === 25 && view.towers[0].blocks.length === keptBlocks && game.perfects[0] === 25, `${game.towers[0].height} high, ${view.towers[0].blocks.length} kept`);
};

const rankChecks = (check: Check) => {
    const game = gameOf(3);
    Object.assign(game.towers[0], { height: 12 });
    Object.assign(game.towers[1], { height: 1 });
    Object.assign(game.towers[2], { height: 12 });
    Object.assign(game.perfects, { 0: 3, 1: 0, 2: 1 });
    const standings = TowerStack.standings(game).map((standing) => standing.score).join();
    const award = TowerStack.award(game);
    const view = TowerStack.view(game);
    const texts = [TowerStack.resultOf(game, 0), TowerStack.resultOf(game, 1), TowerStack.scoreOf(view, 0)].join();
    const architect = award.title === "Architect" && !award.lowest && isDeepStrictEqual(award.entries, [
        { slot: 0, value: 3, text: "3 Perfect" },
        { slot: 2, value: 1, text: "1 Perfect" },
    ]);
    check("ranked by height, ties shared, the score pill the height, Architect to the most perfects", standings === "12,1,12" && texts === "12 Blocks,1 Block,12" && architect, texts);
};

const botsOf = (game: TowerStackGame, seed: number) => {
    const random = seeded(seed);
    const errors = new Map<string, number>();
    return (now: number) => {
        for (const slot of game.slots) {
            const tower = game.towers[slot];
            const slide = tower.slide;
            const lag = slot * 15;
            const seen = now - lag;
            if (!slide || game.away?.has(slot) || seen < slide.spawnAt + armFor + 120 || seen > game.endsAt) continue;
            const lane = laneFor(game, slot);
            const key = `${slot} ${slide.spawnAt}`;
            if (!errors.has(key)) errors.set(key, (random() - 0.5) * 24);
            const under = tower.blocks.at(-1) ?? baseOf(lane, game.site);
            const target = Math.min(Math.max(under[0] + errors.get(key)!, lane.left + slide.width / 2), lane.left + lane.width - slide.width / 2);
            const step = ((lane.width - slide.width) * frame) / sweepFor(slide.height);
            if (Math.abs(blockAt(slide, lane, game.site, seen) - target) <= step / 2 + 0.5) clickAt(game, slot, now, lag);
        }
    };
};

const wholeGame = (check: Check, fakeContext: () => FakeContext, count: number) => {
    const game = gameOf(count, count > 2);
    const bots = botsOf(game, count);
    const kinds = new Set<string>();
    const faults: string[] = [];
    let largest = 0;
    let calls = 0;
    let now = goAt - 1500;
    for (; !TowerStack.done(game, now); now += frame) {
        game.away = new Set(count > 2 && now > goAt + 10000 && now < goAt + 16000 ? [count - 1] : []);
        if (now >= goAt) bots(now);
        for (const slot of game.slots) if (game.towers[slot].drop) kinds.add(game.towers[slot].drop!.kind);
        if (Math.round(now / frame) % 6) continue;
        const view = TowerStack.view(game);
        largest = Math.max(largest, JSON.stringify(view).length);
        if (!survivesJson(view)) faults.push("view");
        for (const you of [0, count - 1, 9]) {
            try {
                const context = fakeContext();
                TowerStack.draw(context, view, { now, you, clickedAt: now - 40, players: slotsOf(count).map((slot) => ({ slot, name: `Player ${slot}` })) });
                calls += context.calls.count;
                if (TowerStack.control().mode !== "point") faults.push("control");
                TowerStack.scoreOf(view, you);
            } catch (error) {
                faults.push(error instanceof Error ? (error.stack ?? error.message).split("\n").slice(0, 2).join(" ") : String(error));
            }
        }
    }
    const heights = game.slots.map((slot) => game.towers[slot].height);
    const ended = now <= goAt + length + grace + frame;
    const ranked = TowerStack.standings(game).length === count && TowerStack.award(game).entries.length > 0;
    check(
        `a whole game with ${count} players runs, views and draws on every page, perfect, cut and miss all seen, over by 40.15 s at most`,
        !faults.length && ended && ranked && kinds.size === 3 && largest < 8000 && calls > 1000 && Math.max(...heights) > 16,
        faults.length ? [...new Set(faults)].join("; ") : `heights ${heights.join(", ")}, view ${largest} bytes, ${[...kinds].join(", ")}`,
    );
};

export async function run({ check, fakeContext }: Harness) {
    laneChecks(check);
    blockChecks(check);
    arithmeticChecks(check);
    timingChecks(check);
    keptChecks(check);
    rankChecks(check);
    wholeGame(check, fakeContext, 2);
    wholeGame(check, fakeContext, 10);
}

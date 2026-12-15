// Sheepdog, Every Rule On A Simulated Host Clock
import { isDeepStrictEqual } from "node:util";
import type { Harness, Check, FakeContext } from "../games.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { BotPage, Effect, GameMessage, Point, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import Sheepdog, { along, apart, bark, blackAfter, blackFirst, flockEvery, flockFor, kinds, length, nextAfter, onceWithin, outBy, paddock, penRadius, pensAt, type Sheep, type SheepdogGame, type SheepdogView, type SheepKind, strollSpeed } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/Sheepdog.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

const frame = 1000 / 60;
const goAt = 4000;
const middle = { x: 960, y: 540 };
const far = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.y - other.y);
const speedOf = (sheep: Sheep) => Math.hypot(sheep.velocityX, sheep.velocityY);
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;


const gameOf = (count: number, seed = 1): SheepdogGame => {
    const slots = [...Array(count).keys()];
    return Sheepdog.start(slots, seeded(seed), goAt);
};

// Only The Sheep A Check Places, No Black One Coming
const quietGame = (count = 2) => {
    const game = gameOf(count);
    game.flock = [];
    game.blackAt = Infinity;
    return game;
};

const place = (game: SheepdogGame, { x, y }: Point, kind: SheepKind = "white") => {
    const sheep: Sheep = { id: game.nextId++, kind, x, y, velocityX: 0, velocityY: 0, path: [x, y, x, y] };
    game.flock.push(sheep);
    return sheep;
};

// Steps The Module 60 Times A Second, Keeping Effects
const simulate = (game: SheepdogGame, from: number, to: number, positionsAt: (now: number) => Positions) => {
    const effects: Effect[] = [];
    for (let now = from; now < to - 1; now += frame) Sheepdog.tick(game, now, positionsAt(now), {}, effects);
    return effects;
};

const sounds = (effects: Effect[]) => effects.flatMap((effect) => (effect.kind === "sound" ? [`${effect.name} ${effect.slot ?? "all"}`] : [])).join();

const fleeChecks = (check: Check) => {
    // Nobody About: They Graze And Stroll, Never Home By Themselves
    const calm = [2, 10].map((count) => {
        const game = gameOf(count, 3);
        game.blackAt = Infinity;
        let quickest = 0;
        let before = new Map(game.flock.map((sheep) => [sheep.id, { x: sheep.x, y: sheep.y }]));
        simulate(game, goAt, game.endsAt, () => {
            for (const sheep of game.flock) quickest = Math.max(quickest, (far(sheep, before.get(sheep.id)!) / frame) * 1000);
            before = new Map(game.flock.map((sheep) => [sheep.id, { x: sheep.x, y: sheep.y }]));
            return {};
        });
        return { quickest, home: Object.values(game.pens).join("").length, flock: game.flock.length };
    });
    check("sheep nobody minds stroll at about 30 px/s and never go home by themselves", calm.every(({ quickest, home }) => Math.abs(quickest - strollSpeed) < 10 && !home) && calm.map(({ flock }) => flock).join() === `${flockFor(2)},${flockFor(10)}`, calm.map(({ quickest }) => quickest.toFixed(1)).join(", "));

    // Where A Sheep Got To After This Long
    const fled = (dogs: Point[], kind: SheepKind = "white", milliseconds = 300) => {
        const game = quietGame(4);
        const sheep = place(game, middle, kind);
        simulate(game, 5000, 5000 + milliseconds, () => Object.fromEntries(dogs.map((dog, slot) => [slot, dog])));
        return { x: sheep.x - middle.x, y: sheep.y - middle.y, speed: speedOf(sheep) };
    };
    const dogAt = (distance: number, angle = Math.PI): Point => ({ x: middle.x + Math.cos(angle) * distance, y: middle.y + Math.sin(angle) * distance });
    const [inReach, outOfReach, blackInReach, blackOutOfReach] = [fled([dogAt(149)]), fled([dogAt(151)]), fled([dogAt(199)], "black"), fled([dogAt(201)], "black")];
    check("a dog within 150 px sends a sheep straight away from it, a black one within 200", inReach.x > 5 && Math.abs(inReach.y) < 0.01 && !outOfReach.x && blackInReach.x > 5 && !blackOutOfReach.x && kinds.white.notices === 150 && kinds.black.notices === 200, `${inReach.x.toFixed(0)} px in 0.3 s`);

    // Two Dogs Add Up, The Nearer Counting More
    const [even, uneven] = [fled([dogAt(90), dogAt(90, -Math.PI / 2)]), fled([dogAt(50), dogAt(120, -Math.PI / 2)])];
    check("several dogs add up, the nearer counting more", Math.abs(Math.atan2(even.y, even.x) - Math.PI / 4) < 0.01 && uneven.x > uneven.y * 2 && uneven.y > 0, `${((Math.atan2(uneven.y, uneven.x) * 180) / Math.PI).toFixed(0)} degrees`);

    // A Dog Right Behind It All The Way
    const chased = (kind: SheepKind) => {
        const game = quietGame();
        const sheep = place(game, { x: 400, y: 540 }, kind);
        const speeds: number[] = [];
        simulate(game, 5000, 6500, () => {
            speeds.push(speedOf(sheep));
            return { 0: { x: sheep.x - 20, y: sheep.y } };
        });
        return speeds;
    };
    const [white, black] = [chased("white"), chased("black")];
    check("flight eases in and tops out below 430 px/s, 520 for a black sheep", white[1] < 60 && Math.max(...white) > 350 && Math.max(...white) <= 430 && Math.max(...black) > 430 && Math.max(...black) <= 520, `${white[1].toFixed(0)} px/s after a tick, ${Math.max(...white).toFixed(0)} and ${Math.max(...black).toFixed(0)} flat out`);

    // Driven Into One Bunch, Nobody Stands On Another
    const bunch = quietGame();
    for (let sheep = 0; sheep < 9; sheep++) place(bunch, { x: 880 + (sheep % 3) * 22, y: 500 + Math.floor(sheep / 3) * 22 });
    simulate(bunch, 5000, 6500, (now) => ({ 0: { x: 700 + (now - 5000) * 0.1, y: 520 } }));
    const gaps = bunch.flock.flatMap((sheep) => bunch.flock.filter((other) => other !== sheep).map((other) => far(sheep, other)));
    check("a driven bunch runs together about 40 px apart", Math.min(...gaps) > apart * 0.6 && Math.max(...gaps) < 320 && bunch.flock.every((sheep) => sheep.x > 960), `${Math.min(...gaps).toFixed(0)} to ${Math.max(...gaps).toFixed(0)} px`);

    // Held Against Every Stretch Of Rail From Every Side
    let held = 0;
    let caught = Infinity;
    for (let spot = 0; spot < 32; spot++) {
        const angle = (spot * Math.PI) / 16;
        const out = { x: 960 + Math.cos(angle) * 3000, y: 540 + Math.sin(angle) * 3000 };
        const off = { x: out.x - Math.min(Math.max(out.x, paddock.left), paddock.right), y: out.y - Math.min(Math.max(out.y, paddock.top), paddock.bottom) };
        const share = paddock.reach / Math.hypot(off.x, off.y);
        const rail = { x: out.x - off.x * (1 - share), y: out.y - off.y * (1 - share) };
        for (let side = 0; side < 8; side++) {
            const game = quietGame(1);
            game.starts = { 0: { x: 960, y: -2000 } };
            const sheep = place(game, rail);
            const dog = { x: rail.x + Math.cos((side * Math.PI) / 4) * 60, y: rail.y + Math.sin((side * Math.PI) / 4) * 60 };
            simulate(game, 5000, 6500, () => ({ 0: dog }));
            caught = Math.min(caught, far(sheep, dog));
            if (outBy(sheep) > paddock.reach + 0.5) held++;
        }
    }
    check("no rail or corner ever holds a sheep, and none gets out", caught > 110 && !held, `${caught.toFixed(0)} px away at least after 1.5 s`);
};

const barkChecks = (check: Check) => {
    const game = quietGame();
    const dog = { x: 480, y: 540 };
    const [near, beyond] = [place(game, { x: dog.x + bark.reach - 1, y: dog.y }), place(game, { x: dog.x, y: dog.y - bark.reach - 1 })];
    const speeds: number[] = [];
    // A Right Click Shows For 300 Ms
    const effects = simulate(game, 5000, 5000 + bark.lasts, (now) => {
        speeds.push(speedOf(near));
        return { 0: { ...dog, dashing: now < 5300 || undefined } };
    });
    const bolted = near.x - dog.x - bark.reach;
    check("a bark sends every sheep within 270 px straight away at 680 px/s for 0.6 s, once a click", Math.abs(near.y - dog.y) < 1 && Math.max(...speeds) > 600 && Math.max(...speeds) <= bark.speed && bolted > 250 && beyond.y === dog.y - bark.reach - 1 && sounds(effects) === "bump all", `${bolted.toFixed(0)} px, ${Math.max(...speeds).toFixed(0)} px/s, ${sounds(effects)}`);

    simulate(game, 5000 + bark.lasts, 6400, () => ({ 0: dog }));
    const settled = speedOf(near);
    const again = simulate(game, 8000, 8300, () => ({ 0: { ...dog, dashing: true } }));
    const control = Sheepdog.control(Sheepdog.view(game), 0);
    check("the bolt passes, and the next bark comes 3 s later without any dash", settled < 60 && sounds(again) === "bump all" && control.mode === "run" && control.dash?.cooldown === 3000 && control.dash.factor === 1 && isDeepStrictEqual(control.at, game.starts[0]));
};

const homeChecks = (check: Check) => {
    // Its Middle Decides, To The Pixel
    const game = quietGame();
    const pen = game.starts[0];
    const [inside, outside] = [place(game, { x: pen.x + penRadius - 1, y: pen.y }), place(game, { x: pen.x, y: pen.y - penRadius - 1 })];
    const effects = simulate(game, 5000, 5000 + frame, () => ({}));
    check("a sheep is home once its middle enters a pen, for 1 point", game.pens[0] === "w" && !game.flock.includes(inside) && game.flock.includes(outside) && sounds(effects) === "coin 0" && Sheepdog.scoreOf(Sheepdog.view(game), 0) === "1");

    simulate(game, 5000 + frame, 5000 + nextAfter - 1, () => ({}));
    const waiting = game.flock.length;
    simulate(game, 5000 + nextAfter, 5000 + nextAfter + frame * 2, () => ({}));
    const newcomer = game.flock.at(-1)!;
    const from = { x: newcomer.x, y: newcomer.y };
    // Dogs At The Rail Never Keep One Out
    simulate(game, 5000 + nextAfter + frame * 2, 9500, () => ({ 0: from }));
    check("another trots in over the rail 1.2 s later, whatever dog stands there", waiting === 1 && game.flock.length === 2 && outBy(from) > paddock.reach && outBy(newcomer) <= paddock.reach, `${outBy(from).toFixed(0)} px out, then ${outBy(newcomer).toFixed(0)}`);

    // Every Newcomer Comes Between Two Neighbours, Each Pair In Turn
    const uneven = [2, 3, 6, 10].map((count) => {
        const started = [...Array(20).keys()].map((seed) => gameOf(count, seed));
        const pens = Object.values(started[0].starts);
        const nearer = started.flatMap(({ flock }) => flock.map((sheep, index) => far(sheep, pens[index % count]) - far(sheep, pens[(index + 1) % count])));
        const least = Math.min(...started.flatMap(({ flock }) => flock.flatMap((sheep) => pens.map((spot) => far(sheep, spot)))));
        return least > penRadius + 60 ? Math.abs(average(nearer)) : Infinity;
    });
    const everyPen = [2, 3, 4, 5, 6, 7, 8, 9, 10].every((count) => {
        const pens = Object.values(gameOf(count).starts);
        return pens.every((spot, index) => spot.y - penRadius >= 88 && spot.y + penRadius <= 1000 && spot.x - penRadius >= 48 && spot.x + penRadius <= 1872 && pens.every((other, place) => place === index || far(spot, other) > penRadius * 2 + 100));
    });
    /// The Pens' Ring Walked In Small Steps
    const ring = Array.from({ length: 3600 }, (_, step) => {
        const angle = Math.PI * (1 + step / 1800);
        const out = (reach: number) => ({ x: middle.x + Math.cos(angle) * reach, y: middle.y + Math.sin(angle) * reach });
        let [low, high] = [0, 2000];
        for (let halving = 0; halving < 30; halving++) if (outBy(out((low + high) / 2)) < pensAt) low = (low + high) / 2;
        else high = (low + high) / 2;
        return out(low);
    });
    const walked = ring.reduce<number[]>((sum, spot, step) => [...sum, step ? sum[step - 1] + far(spot, ring[step - 1]) : 0], []);
    const stepsTo = (slots: number[]) => Object.values(Sheepdog.start(slots, seeded(1), goAt).starts).map((pen) => walked[ring.reduce((best, spot, step) => (far(spot, pen) < far(ring[best], pen) ? step : best), 0)]);
    const offs = [[0, 1], [0, 1, 2], [0, 1, 2, 3, 4], [0, 2, 3, 5, 1], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]].flatMap((slots) => stepsTo(slots).map((steps, place) => Math.abs(steps - (walked[3599] * place) / slots.length)));
    check("pens stand evenly round the rail in the order of their seats, a late joiner's too", Math.max(...offs) < 4, `${Math.max(...offs).toFixed(1)} px off at most`);
    check("each gap between two pens gets sheep in turn, as far to both, and every pen has room", uneven.every((difference) => difference < 30) && everyPen, `${uneven.map((difference) => difference.toFixed(0)).join(", ")} px nearer to one on average`);

    // One Black Sheep At A Time, Worth 3
    const blackGame = quietGame();
    blackGame.blackAt = goAt + blackFirst;
    const announced = simulate(blackGame, goAt, goAt + blackFirst + frame * 2, () => ({}));
    const black = blackGame.flock.find((sheep) => sheep.kind === "black")!;
    const shown = Sheepdog.view(blackGame).black === black.id;
    Object.assign(black, { x: blackGame.starts[1].x, y: blackGame.starts[1].y });
    const taken = simulate(blackGame, 13000, 13000 + frame, () => ({}));
    simulate(blackGame, 13000 + frame, 13000 + blackAfter - 1, () => ({}));
    const none = blackGame.flock.length;
    simulate(blackGame, 13000 + blackAfter, 13000 + blackAfter + frame * 2, () => ({}));
    check("a black sheep comes after 8 s, worth 3, the next 4 s after it is home", sounds(announced) === "signal all" && shown && sounds(taken) === "gem 1" && Sheepdog.scoreOf(Sheepdog.view(blackGame), 1) === "3" && !none && blackGame.flock.length === 1 && blackGame.flock[0].kind === "black");
};

const leaveChecks = (check: Check) => {
    // Slot 0 Drives A Sheep At Slot 1's Pen
    const drive = (gone: Partial<SheepdogGame>) => {
        const game = Object.assign(quietGame(3), gone);
        const pen = game.starts[1];
        const inside = place(game, { x: pen.x + 40, y: pen.y });
        const grazing = place(game, middle);
        simulate(game, 5000, 5400, () => ({ 1: middle }));
        const driven = place(game, { x: pen.x - 220, y: pen.y });
        simulate(game, 5400, 7000, () => ({ 0: { x: driven.x - 60, y: driven.y } }));
        return { home: game.pens[1].length, shut: Sheepdog.view(game).shut.join(), aside: Math.min(far(inside, pen), far(driven, pen)) > penRadius - 0.01, calm: far(grazing, middle) < 1 };
    };
    const [present, away, left] = [drive({}), drive({ away: new Set([1]) }), drive({ slots: [0, 2] })];
    check("an away player's pen is shut and turns sheep aside, a leaver's too", present.home === 2 && !present.shut && !present.calm && [away, left].every(({ home, shut, aside, calm }) => !home && shut === "1" && aside && calm), JSON.stringify([present, away, left]));
};

const roundChecks = (check: Check) => {
    const ranked = quietGame(4);
    Object.assign(ranked.pens, { 0: "wwb", 1: "wwwww", 2: "w" });
    check("ranked by points, a black sheep counting 3, ties shared", Sheepdog.standings(ranked).map((standing) => standing.score).join() === "5,5,1,0" && Sheepdog.resultOf(ranked, 0) === "5 Points" && Sheepdog.resultOf(ranked, 2) === "1 Point");

    // Three Home Within 2 S, A Fourth Just Too Late
    const game = quietGame(3);
    for (const [slot, time] of [[0, 5000], [0, 6000], [0, 5000 + onceWithin], [0, 8500], [1, 5000], [2, 5000], [2, 5000 + onceWithin + 100]]) place(game, { x: 960, y: 540 }).bolt = { x: 0, y: 0, until: slot * 100000 + time };
    const planned = game.flock.map((sheep) => ({ sheep, slot: Math.floor(sheep.bolt!.until / 100000), time: sheep.bolt!.until % 100000 })).sort((one, other) => one.time - other.time);
    for (const { sheep, slot, time } of planned) {
        game.flock = [Object.assign(sheep, { x: game.starts[slot].x, y: game.starts[slot].y, bolt: undefined })];
        game.due = [];
        simulate(game, time, time + frame, () => ({}));
    }
    const award = Sheepdog.award(game);
    check("Good Dog to the most sheep home within 2 s of each other, 2 at least", award.title === "Good Dog" && !award.lowest && award.entries.map((entry) => `${entry.slot} ${entry.value} ${entry.text}`).join() === "0 3 3 at Once", award.entries.map((entry) => `${entry.slot} ${entry.text}`).join());
    check("the game lasts 50 s", length === 50000 && !Sheepdog.done(game, game.endsAt - 1) && Sheepdog.done(game, game.endsAt));
};

const viewChecks = (check: Check) => {
    const game = gameOf(6, 8);
    let sends = 0;
    let before = "";
    let broken = 0;
    let furthest = 0;
    let last: SheepdogView | null = null;
    simulate(game, goAt, goAt + 10000, (now) => {
        const view = structuredClone(Sheepdog.view(game));
        const text = JSON.stringify(view.flock);
        if (text !== before) sends++;
        before = text;
        for (const [id, path] of Object.entries(view.flock)) {
            if (!path.every(Number.isInteger)) broken++;
            // Each Step Starts Where The Last One Ended
            const earlier = last?.flock[id];
            if (earlier && view.flockAt !== last!.flockAt) furthest = Math.max(furthest, far(along(earlier, view.flockAt - last!.flockAt), along(path, 0)));
        }
        last = view;
        return { 0: { x: 960 + Math.cos(now / 700) * 300, y: 540 + Math.sin(now / 700) * 200 } };
    });
    check("the flock is sent 15 times a second in whole pixels, each step from where the last ended", sends <= 152 && sends > 130 && !broken && furthest < 4 && Math.abs(flockEvery - 1000 / 15) < 1e-9, `${sends} in 10 s, ${furthest.toFixed(1)} px apart at most`);
};

// A Whole Game Of Bots, Seat 0 By A Person
const playOut = (count: number, seed: number, each?: (game: SheepdogGame, now: number, positions: Positions) => void, person = false) => {
    const game = gameOf(count, seed);
    const sent: { [slot: number]: GameMessage } = {};
    const barkUntil: { [slot: number]: number } = {};
    const bots = game.slots.map((slot) => botOf(slot, seed, (message) => (sent[slot] = message)));
    const steady = (page: BotPage, view: SheepdogView) => {
        const move = Sheepdog.bot(view, { ...page, luck: () => 0.5 });
        return move && { ...move, x: page.at.x + (move.x! - page.at.x) * 1.8, y: page.at.y + (move.y! - page.at.y) * 1.8 };
    };
    let positions: Positions = {};
    for (let now = goAt; !Sheepdog.done(game, now); now += frame) {
        const view = Sheepdog.view(game);
        for (const slot of game.slots) bots[slot].step((page) => (person && !slot ? steady(page, view) : Sheepdog.bot(view, page)), Sheepdog.control(view, slot), positions, now);
        positions = Object.fromEntries(
            game.slots.map((slot) => {
                if (sent[slot].dash) barkUntil[slot] = now + 300;
                return [slot, { x: Number(sent[slot].x), y: Number(sent[slot].y), dashing: now < (barkUntil[slot] ?? 0) || undefined }];
            }),
        );
        Sheepdog.tick(game, now, positions, {}, []);
        each?.(game, now, positions);
    }
    return Sheepdog.standings(game).map((standing) => standing.score);
};

const botChecks = (check: Check) => {
    const seeds = [...Array(20).keys()];
    const scores = seeds.flatMap((seed) => playOut(2, seed));
    check("bots herd: 5 to 20 points over 20 games, never nothing", Math.min(...scores) >= 3 && Math.max(...scores) <= 22 && average(scores) > 7 && average(scores) < 13, `${Math.min(...scores)} to ${Math.max(...scores)}, ${average(scores).toFixed(1)} on average`);

    const wins = seeds.map((seed) => playOut(2, seed, undefined, true)).filter(([person, bot]) => person > bot).length;
    check("somebody quick and steady beats the bot", wins >= 15, `${wins} of 20`);
};

const drawChecks = (check: Check, fakeContext: () => FakeContext) => {
    for (const count of [2, 10]) {
        const faults: string[] = [];
        let largest = 0;
        let calls = 0;
        let index = 0;
        const drawAt = (game: SheepdogGame, now: number, positions: Positions) => {
            const view = Sheepdog.view(game);
            largest = Math.max(largest, JSON.stringify(view).length);
            if (!isDeepStrictEqual(view, JSON.parse(JSON.stringify(view)))) faults.push(`view at ${now.toFixed(0)}`);
            for (const you of [0, count - 1, undefined]) {
                const context = fakeContext();
                Sheepdog.draw(context, view, { now, positions, you });
                calls += context.calls.count;
            }
        };
        let scores: number[] = [];
        try {
            drawAt(gameOf(count, 12), goAt - 2000, {});
            scores = playOut(count, 12, (game, now, positions) => {
                if (index++ % 30 === 0 || now + frame >= game.endsAt) drawAt(game, now, positions);
            });
        } catch (error) {
            faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
        }
        check(`a whole game with ${count} players survives JSON, stays small and draws on every page`, !faults.length && largest < 4000 && calls > 0 && scores.every((score) => score > 0), faults.length ? faults.slice(0, 3).join("; ") : `view ${largest} bytes, points ${scores.join(" ")}`);
    }
};

export async function run({ check, fakeContext }: Harness) {
    fleeChecks(check);
    barkChecks(check);
    homeChecks(check);
    leaveChecks(check);
    roundChecks(check);
    viewChecks(check);
    botChecks(check);
    drawChecks(check, fakeContext);
}

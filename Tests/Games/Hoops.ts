import { isDeepStrictEqual } from "node:util";
import type { Check, FakeContext, Harness } from "../games.ts";
import { botOf } from "../../LetsPlay.Desktop/Scripts/Bot.ts";
import type { Effect, GameMessage, Point, SoundEffect } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import Hoops, { type HoopsGame, apart, armFor, ballRadius, board, flightMost, flightOf, furthest, goldsOf, gravity, handsY, hoop, leastFor, mostTries, nearest, pageAhead, playFor, pull, quickest, ringAt, shotOf, slideBy, slideFor, spotsOf, standing, threeFrom, yourThrow } from "../../LetsPlay.Desktop/Scripts/Games/MiniGames/Hoops.ts";
import { between, seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";

const frame = 1000 / 60;
const stepFor = 1000 / 120;
const goAt = 4000;
const endsAt = goAt + playFor;
const names = ["Sam", "Alex", "Robin", "Kim", "Jo", "Lee", "Max", "Ari", "Noa", "Eli"];

const gameOf = (count: number, seed = count): HoopsGame => Hoops.start([...Array(count).keys()], seeded(seed), goAt);
const clickAt = ({ x, y }: Point, lag = 0): GameMessage => ({ kind: "click", x, y, lag });

const goodAim = (x: number, over = 260): Point => {
    const speedY = -Math.sqrt(2 * gravity * (handsY - hoop.y + over));
    const seconds = -speedY / gravity + Math.sqrt((2 * over) / gravity);
    return { x: x + (hoop.x - x) / seconds / pull, y: handsY + speedY / pull };
};
const missAim = (x: number): Point => ({ x: x + 40, y: 560 });

const sureAim = (x: number, at: number): Point => Array.from({ length: 60 }, (_, count) => goodAim(x, 60 + count * 4)).find((aim) => flightOf(x, shotOf(0, 1, x, aim, at), endsAt).in !== null)!;

const throwAt = (game: HoopsGame, slot: number, aim: Point, now: number, lag = 0) => {
    const effects: Effect[] = [];
    Hoops.click(game, slot, clickAt(aim, lag), now, effects);
    return effects.filter((effect): effect is SoundEffect => effect.kind === "sound");
};
const tickAt = (game: HoopsGame, now: number) => {
    const effects: Effect[] = [];
    Hoops.tick(game, now, {}, {}, effects);
    return effects;
};
const pointsOf = (game: HoopsGame, slot = 0) => game.shooters[slot].points;

const spotChecks = (check: Check) => {
    const lists = Array.from({ length: 200 }, (_, seed) => spotsOf(seeded(seed + 1)));
    const kept = lists.every((spots) => spots.every((x, index) => x >= furthest && x <= nearest && (!index || Math.abs(x - spots[index - 1]) >= apart)));
    const far = lists.flat().filter((x) => x < threeFrom).length / lists.flat().length;
    check("spots lie on the court, each far from the one before, the same for the same seed", kept && isDeepStrictEqual(spotsOf(seeded(7)), spotsOf(seeded(7))) && far > 0.35 && far < 0.6, `${Math.round(far * 100)}% count 3`);

    const golden = lists.map((spots, seed) => goldsOf(seeded(seed + 1), spots));
    const lone = golden.every((golds, list) => golds.every((spot, index) => lists[list][spot] >= threeFrom && spot - 1 !== golds[index - 1]));
    const share = golden.flat().length / lists.flat().length;
    check("about one spot in five is golden, only where a basket counts 2, never two in a row", lone && Math.abs(share - 0.2) < 0.02 && isDeepStrictEqual(gameOf(3, 5).golds, gameOf(8, 5).golds), `${Math.round(share * 100)}%`);

    const heights = Array.from({ length: Math.round(playFor / frame) }, (_, tick) => ringAt(endsAt, goAt + tick * frame));
    const still = heights.slice(0, Math.floor((playFor - slideFor) / frame)).every((height) => height === hoop.y);
    const fastest = Math.max(...heights.slice(1).map((height, index) => Math.abs(height - heights[index])));
    const [highest, lowest] = [Math.min(...heights), Math.max(...heights)];
    check("the hoop hangs still, then slides 90 px each way without a jump", still && Math.abs(highest - hoop.y + slideBy) < 1 && Math.abs(lowest - hoop.y - slideBy) < 1 && fastest < 5, `${highest.toFixed(0)} to ${lowest.toFixed(0)}, ${fastest.toFixed(1)} px a frame at most`);

    const told = gameOf(2);
    const early = tickAt(told, endsAt - slideFor - 200);
    const signals = [tickAt(told, endsAt - slideFor - 150), tickAt(told, endsAt - slideFor)].flat();
    check("the slide is announced once, 150 ms ahead", !early.length && signals.length === 1 && signals[0].kind === "sound" && signals[0].at === endsAt - slideFor);
};

const flightChecks = (check: Check) => {
    const near = shotOf(0, 1, 600, { x: 700, y: handsY - 200 }, goAt);
    const most = shotOf(0, 1, 600, { x: 1800, y: 90 }, goAt);
    const none = shotOf(0, 1, 600, { x: 600, y: handsY }, goAt);
    check("a ball leaves toward the pointer, quicker the further it is, up to the most", near.speedX === Math.round(100 * pull) && near.speedY === Math.round(-200 * pull) && Math.abs(Math.hypot(most.speedX, most.speedY) - quickest) < 1 && Object.is(none.speedX, 0) && Object.is(none.speedY, 0));

    const random = seeded(11);
    const faults: string[] = [];
    let [baskets, deepest, longest, rattles] = [0, 0, 0, 0];
    for (let count = 0; count < 6000; count++) {
        const [x, at] = [between(random, furthest, nearest), Math.round(between(random, goAt, endsAt))];
        const good = goodAim(x, between(random, 60, 300));
        const aim = count % 3 ? { x: good.x + between(random, -40, 40), y: good.y + between(random, -40, 40) } : { x: random() * 1920, y: random() * 1080 };
        const { in: into, ready, hits, path } = flightOf(x, shotOf(0, 1, x, aim, at), endsAt);
        if (!path.every((spot) => Number.isFinite(spot.x) && Number.isFinite(spot.y))) faults.push("lost");
        if (ready < at + leastFor || ready > at + flightMost + 1) faults.push(`ready after ${ready - at} ms`);
        [longest, rattles] = [Math.max(longest, ready - at), Math.max(rattles, hits.length)];
        const downAt = hits.find((hit) => hit.on === "floor")?.at ?? Infinity;
        for (const [step, { x: ballX, y: ballY }] of path.entries()) {
            const time = at + step * stepFor;
            if (time > Math.min(into ?? Infinity, downAt) - 1) break;
            const ring = ringAt(endsAt, time);
            const aside = [-1, 1].map((side) => ballRadius + hoop.rim - Math.hypot(ballX - hoop.x - side * hoop.half, ballY - ring));
            const fromBoard = Math.hypot(ballX - Math.min(Math.max(ballX, board.x), board.x + board.width), ballY - Math.min(Math.max(ballY, ring - board.up), ring + board.down));
            deepest = Math.max(deepest, ballRadius - fromBoard, ...aside);
        }
        if (into === null) continue;
        baskets++;
        const step = Math.round((into - at) / stepFor);
        if (path[step].y < path[step - 1].y || Math.abs(path[step].x - hoop.x) > hoop.half - ballRadius) faults.push("not through from above");
    }
    check("6000 throws all come down, none through ring or board, each basket from above", !faults.length && deepest < 3 && baskets > 1500 && rattles < 10, faults.length ? faults.slice(0, 3).join("; ") : `${baskets} baskets, longest ${(longest / 1000).toFixed(1)}s, ${rattles} hits at most, ${deepest.toFixed(1)} px deep`);

    const within = (spot: Point) => Math.abs(spot.x - hoop.x) < hoop.half - ballRadius;
    const fan = Array.from({ length: 900 }, (_, count) => flightOf(1250, shotOf(0, 1, 1250, { x: 1600 + (count % 30) * 10, y: 60 + Math.floor(count / 30) * 8 }, goAt), endsAt).path);
    const through = fan.filter((path) => path.some((spot, step) => step > 0 && within(spot) && spot.y < hoop.y - 1 && path[step - 1].y > hoop.y));
    const turned = fan.filter((path) => path.some((spot, step) => step > 0 && within(spot) && spot.y === hoop.y && path[step - 1].y > hoop.y));
    const banked = Array.from({ length: 60 }, (_, off) => flightOf(900, shotOf(0, 1, 900, { x: goodAim(900).x + off, y: goodAim(900).y }, goAt), endsAt)).filter((flight) => flight.in !== null && flight.hits[0]?.on === "board");
    check("no ball goes up through the net, one off the board may drop in", !through.length && turned.length > 0 && banked.length > 0, `${turned.length} turned back, ${through.length} through, ${banked.length} off the board`);
};

const scoreChecks = (check: Check) => {
    const game = gameOf(2);
    game.spots = [900, 300, 1100, 500];
    game.golds = [2];
    const sounds = throwAt(game, 0, goodAim(900), goAt + 100);
    const dropsAt = sounds.find((sound) => sound.name === "swish")?.at ?? 0;
    tickAt(game, dropsAt - 1);
    const before = pointsOf(game);
    tickAt(game, dropsAt);
    check("a basket pays 2 as it drops through, and its shooter moves on", before === 0 && pointsOf(game) === 2 && standing(game, game.shooters[0].shot, dropsAt - 1).spot === 0 && standing(game, game.shooters[0].shot, dropsAt).spot === 1 && game.swishes[0] === 1, `after ${dropsAt - goAt - 100} ms`);

    const tooSoon = throwAt(game, 0, goodAim(300), dropsAt + armFor - pageAhead - 1);
    const far = throwAt(game, 0, goodAim(300), dropsAt + armFor);
    const during = throwAt(game, 0, goodAim(300), dropsAt + armFor + 300);
    tickAt(game, dropsAt + 4000);
    check("from behind the line it counts 3, one ball at a time", !tooSoon.length && far.some((sound) => sound.name === "gem") && !during.length && pointsOf(game) === 5);

    const gold = throwAt(game, 0, goodAim(1100), dropsAt + 4000).some((sound) => sound.name === "gem");
    const said = Hoops.view(game).golds;
    tickAt(game, dropsAt + 7000);
    check("a golden ball counts 3 from a near spot, and the page is told ahead", gold && pointsOf(game) === 8 && isDeepStrictEqual(said, [2]) && isDeepStrictEqual(Hoops.view({ ...game, golds: [2, 5, 9] }).golds, [2]));

    const misses = gameOf(2);
    const spotsSeen: number[] = [];
    let now = goAt;
    for (let count = 0; count < mostTries + 1; count++) {
        spotsSeen.push(standing(misses, misses.shooters[0].shot, now).spot);
        throwAt(misses, 0, missAim(misses.spots[spotsSeen.at(-1)!]), now);
        now = misses.readyAt[0];
        tickAt(misses, now);
    }
    check("three misses from one spot send you on, without a point", isDeepStrictEqual(spotsSeen, [0, 0, 0, 1]) && pointsOf(misses) === 0);

    const spam = gameOf(1);
    for (let time = goAt; time < endsAt; time += frame) throwAt(spam, 0, { x: 600, y: 1080 }, time);
    check("balls thrown at the floor still take their time, the spots never run out", Hoops.view(spam).spots.every(Number.isFinite) && standing(spam, spam.shooters[0].shot, endsAt + 2000).spot < 40, `spot ${standing(spam, spam.shooters[0].shot, endsAt + 2000).spot}`);

    const strange = gameOf(2);
    for (const message of [{}, { kind: "click" }, { kind: "click", x: "5", y: 3, lag: 0 }, { kind: "dash", x: 5, y: 5, lag: 0 }]) Hoops.click(strange, 0, message, goAt + 50, []);
    Hoops.click(strange, 7, clickAt(goodAim(900)), goAt + 50, []);
    check("anything but a click of someone playing is left alone", Object.values(strange.shooters).every((shooter) => !shooter.shot) && Object.keys(strange.shooters).length === 2);
};

const timeChecks = (check: Check) => {
    const [quick, slow] = [0, 150].map((lag) => {
        const game = gameOf(2);
        throwAt(game, 0, goodAim(game.spots[0]), goAt + 500 + lag, lag);
        return game.shooters[0].shot;
    });
    check("a throw counts from the moment it was seen, whatever the lag", isDeepStrictEqual(quick, slow) && quick?.at === goAt + 500);

    const early = gameOf(2);
    throwAt(early, 0, goodAim(early.spots[0]), goAt + 59, 100);
    const ahead = gameOf(2);
    throwAt(ahead, 0, goodAim(ahead.spots[0]), goAt + 90, 100);
    const late = gameOf(2);
    throwAt(late, 0, sureAim(late.spots[0], endsAt - 1), endsAt + 149, 150);
    const over = gameOf(2);
    throwAt(over, 0, goodAim(over.spots[0]), endsAt + 150, 150);
    check("a click before Go or at 45s counts for nothing, a page 10 ms ahead throws at Go", !early.shooters[0].shot && ahead.shooters[0].shot?.at === goAt && late.shooters[0].shot?.at === endsAt - 1 && !over.shooters[0].shot);

    const downAt = late.readyAt[0];
    let endedAt = endsAt;
    for (; !Hoops.done(late, endedAt); endedAt += frame) tickAt(late, endedAt);
    check("the last ball comes down and counts before the game ends", endedAt > downAt && endedAt < downAt + 800 && pointsOf(late) >= 2 && !Hoops.done(over, endsAt + 149) && Hoops.done(over, endsAt + 700), `ends ${((endedAt - endsAt) / 1000).toFixed(1)}s after the time`);

    const left = gameOf(3);
    throwAt(left, 1, goodAim(left.spots[0]), endsAt - 10);
    left.slots = [0, 2];
    left.away = new Set([2]);
    check("nobody waits for someone who left or is Away", Hoops.done(left, endsAt + 700) && !Hoops.view(left).shooters[1] && Hoops.standings(left).length === 2);

    const ranked = gameOf(4);
    [5, 8, 5, 0].forEach((points, slot) => (ranked.shooters[slot].points = points));
    Object.assign(ranked.swishes, { 0: 2, 1: 4, 2: 1 });
    const { entries } = Hoops.award(ranked);
    check("ranked by points, equal ones together, the award from 2 swishes", isDeepStrictEqual(Hoops.standings(ranked).map(({ score }) => score), [5, 8, 5, 0]) && Hoops.resultOf(ranked, 1) === "8 Points" && isDeepStrictEqual(entries, [{ slot: 0, value: 2, text: "2 Swishes" }, { slot: 1, value: 4, text: "4 Swishes" }]));
};

const pageChecks = (check: Check) => {
    const results = [[90, 14], [150, -25], [0, 0]].map(([late, off]) => {
        const game = gameOf(2);
        const [aim, clickedAt] = [goodAim(game.spots[0]), goAt + 1000];
        let [view, leap, shownAfter] = [Hoops.view(game), 0, -1];
        let last: Point | null = null;
        for (let now = clickedAt; now < clickedAt + 1400; now += frame) {
            if (now >= clickedAt + late && !game.shooters[0].shot) {
                throwAt(game, 0, aim, clickedAt + off);
                view = JSON.parse(JSON.stringify(Hoops.view(game)));
            }
            const { shot, early } = yourThrow(view, { now, you: 0, clickedAt, pointer: aim });
            if (!shot) continue;
            if (shownAfter < 0) shownAfter = now - clickedAt;
            const ball = standing(view, shot, now).flight!.path[Math.floor((now + early - shot.at) / stepFor)];
            if (last) leap = Math.max(leap, Math.hypot(ball.x - last.x, ball.y - last.y));
            last = ball;
        }
        return { leap, shownAfter };
    });
    check("your own ball leaves at your click and flies on smoothly once the host has answered", results.every(({ leap, shownAfter }) => leap < 45 && shownAfter === 0), results.map(({ leap }) => `${leap.toFixed(0)} px`).join(", "));

    const game = gameOf(2);
    const [aim, clickedAt] = [goodAim(game.spots[0]), goAt + 9000];
    const view = Hoops.view(game);
    const asked = [0, 400, 600].map((after) => yourThrow(view, { now: clickedAt + after, you: 0, clickedAt, pointer: aim }).shot !== null);
    check("a throw the host never took is taken back", isDeepStrictEqual(asked, [true, true, false]));
};

const wholeGame = (count: number, seed: number, fakeContext?: () => FakeContext) => {
    const game = gameOf(count, seed);
    const faults: string[] = [];
    let [now, size] = [goAt, 0];
    const aims: { [slot: number]: { pointer: Point; clickedAt?: number } } = {};
    const bots = game.slots.map((slot) =>
        botOf(slot, seed, (message) => {
            const pointer = { x: Number(message.x), y: Number(message.y) };
            aims[slot] = { pointer, clickedAt: message.kind === "click" ? now : aims[slot]?.clickedAt };
            if (message.kind === "click") Hoops.click(game, slot, { ...message, lag: 0 }, now, []);
        }),
    );
    const players = game.slots.map((slot) => ({ slot, name: names[slot] }));
    const drawAt = (time: number) => {
        const view = Hoops.view(game);
        size = Math.max(size, JSON.stringify(view).length);
        if (!isDeepStrictEqual(view, JSON.parse(JSON.stringify(view)))) faults.push(`view at ${time.toFixed(0)}`);
        for (const you of [0, count - 1, undefined]) Hoops.draw(fakeContext!(), view, { now: time, positions: {}, you, players, ...aims[you ?? -1] });
    };
    try {
        if (fakeContext) drawAt(goAt - 3000);
        for (let tick = 0; tick < 6000 && !Hoops.done(game, now); tick++, now = goAt + tick * frame) {
            const view = Hoops.view(game);
            for (const bot of bots.values()) bot.step((page) => Hoops.bot(view, page), Hoops.control(), {}, now);
            tickAt(game, now);
            if (fakeContext && tick % 8 === 0) drawAt(now);
        }
        if (fakeContext) drawAt(now + 2000);
    } catch (error) {
        faults.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
    return { faults, size, seconds: (now - goAt) / 1000, points: game.slots.map((slot) => pointsOf(game, slot)) };
};

const botChecks = (check: Check, fakeContext: () => FakeContext) => {
    for (const count of [2, 10]) {
        const { faults, size, seconds } = wholeGame(count, 3, fakeContext);
        check(`a whole game with ${count} players draws on every page and ends soon after 45s`, !faults.length && seconds >= 45.1 && seconds < 50 && size < 1500, faults.length ? faults.slice(0, 2).join("; ") : `${seconds.toFixed(1)}s, largest view ${size} bytes`);
    }
    const points = Array.from({ length: 20 }, (_, seed) => wholeGame(6, seed + 1).points).flat();
    const average = points.reduce((sum, value) => sum + value, 0) / points.length;
    check("20 games of 6 bots: good but beatable, spread out, nobody at 0", average > 11 && average < 21 && Math.min(...points) > 0 && Math.max(...points) < 42 && new Set(points).size >= 10, `${Math.min(...points)} to ${Math.max(...points)} points, ${average.toFixed(1)} on average`);
};

export async function run({ check, fakeContext }: Harness) {
    spotChecks(check);
    flightChecks(check);
    scoreChecks(check);
    timeChecks(check);
    pageChecks(check);
    botChecks(check, fakeContext);
}

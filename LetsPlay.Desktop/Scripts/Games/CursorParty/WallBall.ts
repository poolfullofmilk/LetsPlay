import type { Control, Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { drawMarker, drawMarkers, lookOf } from "../Players.ts";
import { between, pick } from "../Random.ts";
import { alpha, alphas, boardWidth, colours, countText, depths, drawShadowOf, durationText, ease, fadeFor, markers, strokes } from "../Theme.ts";

// One Straight Flight: Where And When It Starts, In Px/s
export interface Leg extends Point {
    speedX: number;
    speedY: number;
    at: number;
}

// What Every Page Draws A Ball From
export interface BallView {
    legs: Leg[];

    // When It Reaches A Guarded Side And Waits There
    holdAt: number | null;

    // When A Goal Takes It
    goneAt: number | null;
}

// The Host Also Knows Which Side The Last Leg Meets
export interface Ball extends BallView {
    id: number;
    speed: number;
    side: number;
    until: number;
}

// A Side From Its First Corner: Clockwise, And Inward
export interface Side extends Point {
    alongX: number;
    alongY: number;
    inX: number;
    inY: number;
    length: number;
}

// A Number For Each Slot Or Side, Or Absent
type BySlot = { [slot: number]: number };
type Sometimes = { [key: number]: number | undefined };

export interface WallBallGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    arena: Point[];
    sides: Side[];
    centre: Point;

    // Who Guards Each Side, Null For A Plain Wall
    owners: (number | null)[];
    balls: Ball[];
    nextId: number;

    // Scheduled Launches Made, And Balls Due Back After A Goal
    launched: number;
    relaunches: { at: number; avoid: number }[];
    lives: BySlot;

    // When Each Went Out, On The Host's Clock
    out: Sometimes;
    saves: BySlot;

    // When Each Side's Last Goal Shows
    goals: Sometimes;
}

export interface WallBallView {
    endsAt: number;
    goAt: number;

    // The Corners, Clockwise From The Top Left, Sent Once
    arena: Point[];
    owners: (number | null)[];

    // Keyed By Id, So A Patch Carries New Ones
    balls: { [id: string]: BallView };
    lives: BySlot;
    out: Sometimes;
    goals: Sometimes;
    away: number[];
}

export const length = 60000;
export const startLives = 3;
export const ballRadius = 14;
export const launchSpeed = 430;
export const mostSpeed = 820;
export const quicken = 1.05;

// When Balls Launch After Go, Needing Enough Players In
export const launchAfter = [1000, 10000, 20000, 30000];
export const launchNeeds = [0, 0, 4, 7];
export const relaunchAfter = 1000;

// Launches Announced Ahead, So Pages Show Them With The Host
export const lead = 150;

// A Ball Waits On A Guarded Side, Same Everywhere
export const catchFor = 200;

// The Longest A Defender's Lag Holds Back Their Judging
export const judgeMost = 150;

// A Paddle Reaches This Share Of Its Side Each Way
export const paddleShare = 0.17;
export const leastPaddle = 44;

// Paddles Shrink After A Delay, To A Small Size
export const smallestShare = 0.09;
export const shrinkFrom = 15000;
export const shrinkTo = 50000;
export const shareAt = (goAt: number, time: number): number => paddleShare - (paddleShare - smallestShare) * Math.min(1, Math.max(0, (time - goAt - shrinkFrom) / (shrinkTo - shrinkFrom)));

// A Save Turns The Ball Toward The Paddle's Hit End
export const mostTurn = 0.6;

// Never Flatter Than This To The Side It Leaves
export const leastRise = 0.26;

// A Launch Points This Clear Of Every Corner
export const cornerClear = 0.3;
export const mostLegs = 8;
export const endRest = 1000;

// The Arena Stands Between The Top Bar And Score Pills
const top = 105;
const bottom = 985;
const pointer: Control = { mode: "point" };

// What The Board Shows Beside The Rules
const paddleWidth = 12;
const flashFor = 600;
const swellBy = 0.2;
const tailSteps = [30, 60, 90];
const tailAlphas = [alphas.faded, alphas.tint, alphas.tint / 2];
const tagOut = 30;
const tagSize = 8;
const tagReach = 24;
const pipRadius = 4;
const pipGap = 14;

// Hundredths, Short On The Wire
const round = (value: number) => Math.round(value * 100) / 100;

// Flat On Top: Flat Below When Even, Corner When Odd
const shapeOf = (count: number) => {
    const inner = count % 2 ? (bottom - top) / (1 + 1 / Math.cos(Math.PI / count)) : (bottom - top) / 2;
    return { outer: inner / Math.cos(Math.PI / count), centre: { x: boardWidth / 2, y: top + inner } };
};

// A Side A Player, A Square For Two
const sidesFor = (players: number) => (players > 2 ? players : 4);

// The Corners, Clockwise From The Top Left
export const arenaOf = (players: number): Point[] => {
    const count = sidesFor(players);
    const { outer, centre } = shapeOf(count);
    return [...Array(count).keys()].map((corner) => {
        const angle = ((corner - 0.5) * Math.PI * 2) / count - Math.PI / 2;
        return { x: round(centre.x + Math.cos(angle) * outer), y: round(centre.y + Math.sin(angle) * outer) };
    });
};

export const sidesOf = (arena: readonly Point[]): Side[] =>
    arena.map((from, index) => {
        const to = arena[(index + 1) % arena.length];
        const length = Math.hypot(to.x - from.x, to.y - from.y);
        const alongX = (to.x - from.x) / length;
        const alongY = (to.y - from.y) / length;
        return { x: from.x, y: from.y, alongX, alongY, inX: -alongY, inY: alongX, length };
    });

// How Far Along Its Side A Spot Lies
const alongOf = (side: Side, spot: Point) => (spot.x - side.x) * side.alongX + (spot.y - side.y) * side.alongY;

// Half A Paddle, Its Middle Under The Pointer
export const paddleOf = (side: Side, pointer: Point | undefined, share = paddleShare) => {
    const half = Math.max(leastPaddle, side.length * share);
    return { half, middle: Math.min(Math.max(pointer ? alongOf(side, pointer) : side.length / 2, half), side.length - half) };
};

const spotOn = (leg: Leg, time: number): Point => {
    const seconds = Math.max(0, time - leg.at) / 1000;
    return { x: leg.x + leg.speedX * seconds, y: leg.y + leg.speedY * seconds };
};

// The Newest Leg Begun And Its Moment, Held From holdAt
const flightAt = (ball: Pick<BallView, "legs" | "holdAt">, now: number) => {
    const time = ball.holdAt === null ? now : Math.min(now, ball.holdAt);
    return { time, leg: ball.legs.findLast((leg) => leg.at <= time) ?? ball.legs[0] };
};

// Where A Ball Is, Same On Host And Every Page
export const ballAt = (ball: Pick<BallView, "legs" | "holdAt">, now: number): Point => {
    const { time, leg } = flightAt(ball, now);
    return spotOn(leg, time);
};

// The First Side A Leg Comes Within The Radius Of
const meet = (sides: readonly Side[], leg: Leg) => {
    let side = 0;
    let seconds = Infinity;
    sides.forEach((each, index) => {
        const closing = -(leg.speedX * each.inX + leg.speedY * each.inY);
        if (closing <= 1e-9) return;
        const room = (leg.x - each.x) * each.inX + (leg.y - each.y) * each.inY - ballRadius;
        const within = Math.max(0, room / closing);
        if (within >= seconds) return;
        side = index;
        seconds = within;
    });
    // Whole Milliseconds, Never Past The Wall
    return { side, until: Math.floor(leg.at + seconds * 1000) };
};

// A New Leg From A Spot At The Ball's Speed
const fly = (game: WallBallGame, ball: Ball, from: Point, towardX: number, towardY: number, at: number) => {
    const reach = Math.hypot(towardX, towardY);
    const leg = { x: round(from.x), y: round(from.y), speedX: round((towardX / reach) * ball.speed), speedY: round((towardY / reach) * ball.speed), at };
    ball.legs.push(leg);
    Object.assign(ball, meet(game.sides, leg));
};

// A Side Is Guarded While Its Player Is Here
const guards = (game: WallBallGame, side: number) => {
    const owner = game.owners[side];
    return owner !== null && game.out[owner] === undefined && !game.away?.has(owner);
};

const playing = (game: WallBallGame) => game.slots.filter((slot) => game.out[slot] === undefined && !game.away?.has(slot));

// Plain Walls Mirror Ahead, Up To The Next Guarded Side
// Ponytail: A Side Chained Past Stays Plain Though Player Returns
const chain = (game: WallBallGame, ball: Ball, now: number) => {
    while (!guards(game, ball.side)) {
        // Legs Already Flown Make Room
        while (ball.legs.length > 1 && ball.legs[1].at <= now) ball.legs.shift();
        if (ball.legs.length >= mostLegs) break;
        const last = ball.legs.at(-1)!;
        const side = game.sides[ball.side];
        const into = last.speedX * side.inX + last.speedY * side.inY;
        fly(game, ball, spotOn(last, ball.until), last.speedX - 2 * into * side.inX, last.speedY - 2 * into * side.inY, ball.until);
    }
    ball.holdAt = guards(game, ball.side) ? ball.until : null;
};

// A Ball In Play From A Spot, Along An Angle
export const serve = (game: WallBallGame, from: Point, angle: number, at: number): Ball => {
    const ball: Ball = { id: game.nextId++, speed: launchSpeed, legs: [], holdAt: null, goneAt: null, side: 0, until: at };
    fly(game, ball, from, Math.cos(angle), Math.sin(angle), at);
    game.balls.push(ball);
    return ball;
};

// From The Middle At A Guarded Side, Clear Of Corners
const launch = (game: WallBallGame, at: number, avoid: number | null) => {
    const all = [...game.sides.keys()];
    const guarded = all.filter((side) => guards(game, side));
    const open = guarded.filter((side) => side !== avoid);
    const side = pick(game.random, open.length ? open : guarded.length ? guarded : all);
    const spread = Math.PI / all.length - cornerClear;
    serve(game, game.centre, (side * Math.PI * 2) / all.length - Math.PI / 2 + between(game.random, -spread, spread), at);
};

const delayOf = (lags: Lags, slot: number) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), judgeMost);

// Saved Under The Paddle, Else A Goal: Life, New Ball
const judge = (game: WallBallGame, ball: Ball, owner: number, positions: Positions, effects: Effect[]) => {
    const side = game.sides[ball.side];
    const last = ball.legs.at(-1)!;
    const spot = spotOn(last, ball.until);
    const paddle = paddleOf(side, positions[owner], shareAt(game.goAt, ball.until));
    const reach = paddle.half + ballRadius;
    const off = alongOf(side, spot) - paddle.middle;
    const leaves = ball.until + catchFor;
    if (Math.abs(off) > reach) {
        ball.goneAt = leaves;
        game.goals[ball.side] = leaves;
        game.lives[owner] -= 1;
        game.relaunches.push({ at: leaves + relaunchAfter, avoid: ball.side });
        effects.push({ kind: "sound", name: "boom", slot: owner, at: leaves });
        if (game.lives[owner] > 0) return;
        game.out[owner] = leaves;
        effects.push({ kind: "sound", name: "out", at: leaves });
        return;
    }
    game.saves[owner] += 1;
    ball.speed = Math.min(mostSpeed, ball.speed * quicken);
    // The Mirror Way, Turned Toward The End It Hit
    const steepest = Math.PI / 2 - leastRise;
    const mirrored = Math.atan2(last.speedX * side.alongX + last.speedY * side.alongY, -(last.speedX * side.inX + last.speedY * side.inY));
    const angle = Math.min(Math.max(mirrored + (mostTurn * off) / reach, -steepest), steepest);
    // It Rests On The Paddle, Then Leaves
    ball.legs = [{ x: round(spot.x), y: round(spot.y), speedX: 0, speedY: 0, at: ball.until }];
    fly(game, ball, spot, side.inX * Math.cos(angle) + side.alongX * Math.sin(angle), side.inY * Math.cos(angle) + side.alongY * Math.sin(angle), leaves);
    effects.push({ kind: "sound", name: "hit", slot: owner, at: leaves });
};

// A Goal Shows As Its Ball Sinks, Then Life Goes
const livesAt = (view: WallBallView, slot: number, now: number) => (view.lives[slot] ?? 0) + (now < (view.goals[view.owners.indexOf(slot)] ?? -Infinity) ? 1 : 0);
const outAt = (view: WallBallView, slot: number, now: number) => now >= (view.out[slot] ?? Infinity);

const traceAlong = (context: CanvasRenderingContext2D, side: Side, from: number, to: number) => {
    context.moveTo(side.x + side.alongX * from, side.y + side.alongY * from);
    context.lineTo(side.x + side.alongX * to, side.y + side.alongY * to);
};

// Whose Side It Is: Their Marker And A Pip
const drawTag = (context: CanvasRenderingContext2D, side: Side, slot: number, lives: number) => {
    // The Marker First, Reading Left To Right Or Downward
    const way = side.alongX < -0.001 || (Math.abs(side.alongX) <= 0.001 && side.alongY < 0) ? -1 : 1;
    const spotAt = (offset: number): Point => ({ x: side.x + side.alongX * (side.length / 2 + way * offset) - side.inX * tagOut, y: side.y + side.alongY * (side.length / 2 + way * offset) - side.inY * tagOut });
    const marker = spotAt(-tagReach);
    drawMarker(context, slot, marker.x, marker.y, tagSize);
    for (let pip = 0; pip < startLives; pip++) {
        const spot = spotAt(tagReach - (startLives - 1 - pip) * pipGap);
        context.beginPath();
        context.arc(spot.x, spot.y, pipRadius, 0, Math.PI * 2);
        context.fillStyle = pip < lives ? lookOf(slot).colour : colours.lineStrong;
        context.fill();
    }
};

// Tails First, One Shadow Under All, Then The Discs
const drawBalls = (context: CanvasRenderingContext2D, balls: readonly BallView[], now: number) => {
    const shown = balls.flatMap((ball) => {
        const sunk = ease((now - (ball.goneAt ?? Infinity)) / fadeFor);
        const strength = ease((now - ball.legs[0].at + lead) / fadeFor) * (1 - sunk);
        if (strength <= 0) return [];
        const { time, leg } = flightAt(ball, now);
        // Resting On A Paddle It Swells Once, Late
        const swell = leg.speedX === 0 && leg.speedY === 0 ? Math.sin(Math.PI * Math.min(1, Math.max(0, ((now - leg.at) * 2) / catchFor - 1))) : 0;
        return [{ ...spotOn(leg, time), time, leg, strength, radius: ballRadius * (1 + swellBy * swell) * (1 - sunk) }];
    });
    context.fillStyle = colours.text;
    for (const ball of shown) {
        if (ball.time < now) continue;
        tailSteps.forEach((back, index) => {
            if (ball.time - back < ball.leg.at) return;
            const spot = spotOn(ball.leg, ball.time - back);
            context.globalAlpha = ball.strength * tailAlphas[index];
            context.beginPath();
            context.arc(spot.x, spot.y, ball.radius, 0, Math.PI * 2);
            context.fill();
        });
    }
    context.globalAlpha = 1;
    const solid = shown.filter((ball) => ball.strength >= 1);
    if (solid.length) {
        drawShadowOf(context, depths.slight, () => {
            for (const ball of solid) {
                context.moveTo(ball.x + ball.radius, ball.y);
                context.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
            }
        });
    }
    context.fillStyle = colours.text;
    for (const ball of shown) {
        context.globalAlpha = ball.strength;
        context.beginPath();
        context.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        context.fill();
    }
    context.globalAlpha = 1;
};

export default {
    id: "wallBall",
    title: "Wall Ball",
    rule: "Guard your wall with your paddle, three goals and you are out",
    blurb: "Keep the ball out of your wall",
    track: "chase",
    mouse: "point",

    start: (slots, random, goAt) => {
        const arena = arenaOf(slots.length);
        return {
            random,
            slots,
            goAt,
            endsAt: goAt + length,
            arena,
            sides: sidesOf(arena),
            centre: shapeOf(arena.length).centre,
            // Left And Right For Two, Else Clockwise From The Top
            owners: slots.length > 2 ? [...slots] : [null, slots[1] ?? null, null, slots[0] ?? null],
            balls: [],
            nextId: 0,
            launched: 0,
            relaunches: [],
            lives: Object.fromEntries(slots.map((slot) => [slot, startLives])),
            out: {},
            saves: Object.fromEntries(slots.map((slot) => [slot, 0])),
            goals: {},
        };
    },

    tick: (game, now, positions, lags, effects) => {
        // A Player Who Left Guards Nothing
        game.owners.forEach((owner, side) => {
            if (owner !== null && !game.slots.includes(owner)) game.owners[side] = null;
        });
        game.balls = game.balls.filter((ball) => ball.goneAt === null || now < ball.goneAt + fadeFor);
        // Each Launch Reaches The View 150 Ms Ahead
        while (game.launched < launchAfter.length && now >= game.goAt + launchAfter[game.launched] - lead) {
            if (playing(game).length >= launchNeeds[game.launched]) launch(game, Math.round(game.goAt + launchAfter[game.launched]), null);
            game.launched += 1;
        }
        for (const due of game.relaunches.filter((relaunch) => now >= relaunch.at - lead)) launch(game, due.at, due.avoid);
        game.relaunches = game.relaunches.filter((relaunch) => now < relaunch.at - lead);
        for (const ball of game.balls) {
            if (ball.goneAt !== null) continue;
            chain(game, ball, now);
            const owner = game.owners[ball.side];
            // Judged When The Defender's Own Moment Has Arrived
            if (ball.holdAt === null || owner === null || ball.holdAt > game.endsAt || now < ball.holdAt + delayOf(lags, owner)) continue;
            judge(game, ball, owner, positions, effects);
            if (ball.goneAt === null) chain(game, ball, now);
        }
        // One Left, Or Nobody, Ends It After A Moment
        if (playing(game).length <= 1) game.endsAt = Math.min(game.endsAt, Math.round(now) + endRest);
    },

    // A Ball Shows Only From Its Announcement, 150 Ms Ahead
    view: (game) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        arena: game.arena,
        owners: game.owners,
        balls: Object.fromEntries(game.balls.map(({ id, legs, holdAt, goneAt }) => [id, { legs, holdAt, goneAt }])),
        lives: game.lives,
        out: game.out,
        goals: game.goals,
        away: game.slots.filter((slot) => game.away?.has(slot)),
    }),

    // Every Page Draws The Paddles, No Pointer Shows
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    draw: (context, view, page) => {
        const now = page.now;
        const you = page.you;
        const sides = sidesOf(view.arena);
        const guarded = view.owners.map((owner) => owner !== null && !outAt(view, owner, now) && !view.away.includes(owner));
        // The Floor, A Shade Lighter Than The Board
        context.beginPath();
        for (const corner of view.arena) context.lineTo(corner.x, corner.y);
        context.closePath();
        context.globalAlpha = alphas.soft;
        context.fillStyle = colours.line;
        context.fill();
        context.globalAlpha = 1;
        // Plain Walls Bold And Grey
        context.lineCap = "round";
        context.beginPath();
        sides.forEach((side, index) => {
            if (!guarded[index]) traceAlong(context, side, 0, side.length);
        });
        context.lineWidth = strokes.bold;
        context.strokeStyle = colours.textFaint;
        context.stroke();
        sides.forEach((side, index) => {
            const owner = view.owners[index];
            if (owner === null || outAt(view, owner, now)) return;
            // A Guarded Side Thin In Its Player's Colour
            if (guarded[index]) {
                context.beginPath();
                traceAlong(context, side, 0, side.length);
                context.lineWidth = strokes.thin;
                context.strokeStyle = alpha(lookOf(owner).colour, alphas.soft);
                context.stroke();
            }
            context.globalAlpha = !guarded[index] ? alphas.faded : owner === you ? 1 : alphas.others;
            drawTag(context, side, owner, livesAt(view, owner, now));
            context.globalAlpha = 1;
        });
        // A Goal Flashes Its Side Red, Fading Out
        sides.forEach((side, index) => {
            const age = now - (view.goals[index] ?? Infinity);
            if (age < 0 || age >= flashFor) return;
            context.globalAlpha = 1 - ease(age / flashFor);
            context.beginPath();
            traceAlong(context, side, 0, side.length);
            context.lineWidth = strokes.bold;
            context.strokeStyle = colours.danger;
            context.stroke();
        });
        // Paddles Under Each Pointer, Fading As Their Player Goes Out
        sides.forEach((side, index) => {
            const owner = view.owners[index];
            if (owner === null || view.away.includes(owner)) return;
            const left = 1 - ease((now - (view.out[owner] ?? Infinity)) / fadeFor);
            if (left <= 0) return;
            const paddle = paddleOf(side, page.positions?.[owner], shareAt(view.goAt, now));
            context.globalAlpha = left * (owner === you ? 1 : alphas.others);
            context.beginPath();
            traceAlong(context, side, paddle.middle - paddle.half + paddleWidth / 2, paddle.middle + paddle.half - paddleWidth / 2);
            context.lineWidth = paddleWidth;
            context.strokeStyle = lookOf(owner).colour;
            context.stroke();
        });
        context.globalAlpha = 1;
        drawBalls(context, Object.values(view.balls), now);
        // Every Pointer Hidden, Yours Drawn Here
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: markers.small }]);
    },

    scoreOf: (view, slot, now) => (outAt(view, slot, now) ? "Out" : countText(livesAt(view, slot, now), "Life", "Lives")),

    // The Last Moments Still On Their Way Get Judged
    done: (game, now) => now >= game.endsAt + judgeMost,

    // In By Lives, Then Out By How Long They Lasted
    standings: (game) => game.slots.map((slot) => ({ slot, score: game.out[slot] === undefined ? 1000000 + game.lives[slot] : Math.round(game.out[slot] - game.goAt) })),

    resultOf: (game, slot) => (game.out[slot] === undefined ? `${countText(game.lives[slot], "Life", "Lives")} Left` : `Out After ${durationText(Math.round((game.out[slot] - game.goAt) / 1000) * 1000)}`),

    award: (game) => ({
        title: "Brick Wall",
        lines: ["Nothing got past", "The ball gave up"],
        lowest: false,
        entries: game.slots.filter((slot) => game.saves[slot] > 0).map((slot) => ({ slot, value: game.saves[slot], text: countText(game.saves[slot], "Save") })),
    }),
} satisfies MiniGame<WallBallGame, WallBallView>;

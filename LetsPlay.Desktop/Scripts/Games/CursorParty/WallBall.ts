import type { Control, Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { drawMarker, drawMarkers, lookOf } from "../Players.ts";
import { between, pick } from "../Random.ts";
import { type Paint, block, disc, glint, line, stands, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, durationText, ease, fadeFor, markers, strokes, terrain } from "../Theme.ts";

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
const sparkFor = 420;
const swellBy = 0.2;
const tailSteps = 14;
const tailEvery = 16;
const tagOut = 32;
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
    const last = spotAt(tagReach);
    line(context, colours.chrome, tagSize * 4, [[marker.x, marker.y], [last.x, last.y]]);
    drawMarker(context, slot, marker.x, marker.y, tagSize);
    for (let pip = 0; pip < startLives; pip++) {
        const spot = spotAt(tagReach - (startLives - 1 - pip) * pipGap);
        context.beginPath();
        context.arc(spot.x, spot.y, pipRadius, 0, Math.PI * 2);
        context.fillStyle = pip < lives ? lookOf(slot).colour : colours.lineStrong;
        context.fill();
    }
};

const traceArena = (context: Paint, arena: readonly Point[], centre: Point, size: number) => {
    context.beginPath();
    for (const corner of arena) context.lineTo(centre.x + (corner.x - centre.x) * size, centre.y + (corner.y - centre.y) * size);
    context.closePath();
};

// The Hall: Dim Stands, Neon Lines On A Dark Floor
const paintHall = (context: Paint, arena: readonly Point[]) => {
    const { centre, outer } = shapeOf(arena.length);
    const slice = (Math.PI * 2) / arena.length;
    const inner = outer * Math.cos(slice / 2);
    const radiusAt = (angle: number) => inner / Math.cos(((((angle + Math.PI / 2 + slice / 2) % slice) + slice) % slice) - slice / 2);
    context.fillStyle = colours.chrome;
    context.fillRect(0, 0, boardWidth, boardHeight);
    stands(context, 71, centre.x, centre.y, (angle) => radiusAt(angle) + 62, 16, 17);
    // Stairs Between The Blocks, A Dark Band Round The Court
    for (const corner of arena) {
        const [awayX, awayY] = [(corner.x - centre.x) / outer, (corner.y - centre.y) / outer];
        line(context, alpha(colours.chrome, alphas.others), 34, [[corner.x + awayX * 66, corner.y + awayY * 66], [corner.x + awayX * 900, corner.y + awayY * 900]], "butt");
        for (let stair = 5; stair < 60; stair++) line(context, alpha(terrain.drift, 0.1), 2, [[corner.x + awayX * stair * 15 - awayY * 15, corner.y + awayY * stair * 15 + awayX * 15], [corner.x + awayX * stair * 15 + awayY * 15, corner.y + awayY * stair * 15 - awayX * 15]], "butt");
    }
    traceArena(context, arena, centre, (inner + 62) / inner);
    context.fillStyle = terrain.snow;
    context.fill();
    traceArena(context, arena, centre, (inner + 54) / inner);
    context.fillStyle = colours.chrome;
    context.fill();
    // The Floor Glows From Its Middle
    traceArena(context, arena, centre, 1);
    context.fillStyle = terrain.shade;
    context.fill();
    context.save();
    context.clip();
    const light = context.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, outer);
    light.addColorStop(0, alpha(colours.accentBlue, 0.34));
    light.addColorStop(0.6, alpha(colours.accentBlue, 0.1));
    light.addColorStop(1, alpha(colours.chrome, 0.5));
    context.fillStyle = light;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Boards Laid Round The Middle, One Set A Side
    context.lineWidth = strokes.hair;
    for (let ring = 1; ring < 12; ring++) {
        traceArena(context, arena, centre, ring / 12);
        context.strokeStyle = alpha(colours.chrome, 0.22);
        context.stroke();
    }
    for (const corner of arena) line(context, alpha(colours.chrome, 0.3), strokes.thin, [[centre.x, centre.y], [corner.x, corner.y]]);
    // Neon Lines, Each A Glow Under A Thin Core
    const neon = (trace: () => void) => {
        trace();
        for (const [width, strength] of [[16, 0.06], [9, 0.1], [strokes.thin, 0.5]]) {
            context.lineWidth = width;
            context.strokeStyle = alpha(colours.accent, strength);
            context.stroke();
        }
    };
    neon(() => traceArena(context, arena, centre, 0.62));
    neon(() => {
        context.beginPath();
        context.arc(centre.x, centre.y, 78, 0, Math.PI * 2);
    });
    disc(context, colours.chrome, centre.x, centre.y, 30);
    disc(context, terrain.snow, centre.x, centre.y, 25);
    disc(context, alpha(colours.accent, alphas.soft), centre.x, centre.y, 9);
    context.restore();
    // Floodlights Over The Four Corners Of The Hall
    for (const [x, y] of [[110, 150], [1810, 150], [110, 940], [1810, 940]]) {
        drawGlow(context, x, y, 300, terrain.capShade);
        block(context, colours.chrome, x - 54, y - 26, 108, 52, 8);
        for (let bulb = 0; bulb < 8; bulb++) {
            const [bulbX, bulbY] = [x - 39 + (bulb % 4) * 26, y - 11 + Math.floor(bulb / 4) * 22];
            disc(context, terrain.cap, bulbX, bulbY, 8);
            disc(context, colours.accent, bulbX, bulbY, 5);
        }
    }
    vignette(context, 0.35);
};

// Cameras Flash In The Crowd
const drawFlashes = (context: Paint, centre: Point, now: number) => {
    for (let camera = 0; camera < 7; camera++) {
        const turn = now / 1100 + camera * 0.37;
        const share = turn % 1;
        if (share > 0.16) continue;
        const angle = Math.floor(turn) * 2.4 + camera * 1.7;
        const far = 620 + ((Math.floor(turn) * 137 + camera * 71) % 280);
        context.globalAlpha = 1 - share / 0.16;
        glint(context, terrain.cap, centre.x + Math.cos(angle) * far, centre.y + Math.sin(angle) * far * 0.62, 13);
    }
    context.globalAlpha = 1;
};

// A Wall Of Light, A Pulse Running Along It
const drawEnergy = (context: Paint, side: Side, colour: string, now: number, strength: number) => {
    context.lineCap = "round";
    for (const [width, share] of [[30, 0.08], [18, 0.14], [9, 0.28], [strokes.thin, 1]]) {
        context.beginPath();
        traceAlong(context, side, 0, side.length);
        context.lineWidth = width;
        context.strokeStyle = alpha(colour, share * strength);
        context.stroke();
    }
    const at = ((now / 1700 + side.x / 900) % 1) * side.length;
    context.beginPath();
    traceAlong(context, side, Math.max(0, at - 46), Math.min(side.length, at + 46));
    context.lineWidth = strokes.thin;
    context.strokeStyle = alpha(terrain.cap, alphas.soft * strength);
    context.stroke();
};

// Walls Light Up And Spark Where A Ball Left Them
const drawBounces = (context: Paint, balls: readonly BallView[], sides: readonly Side[], colourOf: (side: number) => string, now: number) => {
    for (const leg of balls.flatMap((ball) => ball.legs)) {
        const share = (now - leg.at) / sparkFor;
        if (share < 0 || share >= 1 || (leg.speedX === 0 && leg.speedY === 0)) continue;
        const index = sides.findIndex((side) => Math.abs((leg.x - side.x) * side.inX + (leg.y - side.y) * side.inY - ballRadius) < 2);
        const gone = ease(share);
        context.globalAlpha = 1 - share;
        if (index < 0) {
            context.beginPath();
            context.arc(leg.x, leg.y, 26 + gone * 70, 0, Math.PI * 2);
            context.lineWidth = strokes.ring * (1 - share) + 1;
            context.strokeStyle = colours.accent;
            context.stroke();
            continue;
        }
        const side = sides[index];
        const along = alongOf(side, leg);
        for (const [width, strength] of [[22, 0.3], [strokes.bold, 1]]) {
            context.beginPath();
            traceAlong(context, side, Math.max(0, along - 40 - gone * 90), Math.min(side.length, along + 40 + gone * 90));
            context.lineWidth = width;
            context.strokeStyle = alpha(colourOf(index), strength);
            context.stroke();
        }
        for (let spark = 0; spark < 7; spark++) {
            const [aside, out] = [(spark - 3) * 13 * (0.4 + gone), (10 + (spark % 3) * 14) * (0.5 + gone * 1.6)];
            disc(context, terrain.cap, side.x + side.alongX * (along + aside) + side.inX * out, side.y + side.alongY * (along + aside) + side.inY * out, 3.5 * (1 - share));
        }
    }
    context.globalAlpha = 1;
};

// Light Trails First, Then Every Ball In Its Glow
const drawBalls = (context: CanvasRenderingContext2D, balls: readonly BallView[], now: number) => {
    const shown = balls.flatMap((ball) => {
        const sunk = ease((now - (ball.goneAt ?? Infinity)) / fadeFor);
        const strength = ease((now - ball.legs[0].at + lead) / fadeFor) * (1 - sunk);
        if (strength <= 0) return [];
        const { time, leg } = flightAt(ball, now);
        // Resting On A Paddle It Swells Once, Late
        const swell = leg.speedX === 0 && leg.speedY === 0 ? Math.sin(Math.PI * Math.min(1, Math.max(0, ((now - leg.at) * 2) / catchFor - 1))) : 0;
        return [{ ...spotOn(leg, time), ball, strength, radius: ballRadius * (1 + swellBy * swell) * (1 - sunk) }];
    });
    for (const { ball, strength, radius } of shown) {
        for (let step = tailSteps; step > 0; step--) {
            const time = now - step * tailEvery;
            if (time < ball.legs[0].at) continue;
            const spot = ballAt(ball, time);
            const left = 1 - step / (tailSteps + 1);
            disc(context, alpha(colours.accent, strength * left * 0.34), spot.x, spot.y, radius * (0.25 + 0.75 * left));
        }
    }
    for (const { x, y, strength, radius } of shown) {
        if (radius <= 0) continue;
        context.globalAlpha = strength;
        drawGlow(context, x, y, radius * 3.4, colours.accent);
        disc(context, colours.accent, x, y, radius);
        disc(context, terrain.cap, x, y, radius * 0.86);
        disc(context, "#ffffff", x - radius * 0.2, y - radius * 0.25, radius * 0.55);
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

    // Slides To Where The Soonest Ball Lands, A Little Off
    bot: (view, page) => {
        const index = view.owners.indexOf(page.slot);
        if (index < 0) return null;
        const side = sidesOf(view.arena)[index];
        const arrivals = Object.entries(view.balls).flatMap(([key, ball]) =>
            ball.goneAt !== null || page.now >= (ball.holdAt ?? Infinity) ? [] : ball.legs.flatMap((leg, place) => {
                const closing = -(leg.speedX * side.inX + leg.speedY * side.inY);
                const seconds = Math.max(0, ((leg.x - side.x) * side.inX + (leg.y - side.y) * side.inY - ballRadius) / closing);
                const arrives = leg.at + seconds * 1000;
                const late = page.now < leg.at + 250 + page.luck(`react ${key} ${leg.at}`) * 450;
                return closing <= 1e-9 || late || arrives < page.now || arrives >= (ball.legs[place + 1]?.at ?? Infinity) ? [] : [{ key, arrives, along: alongOf(side, spotOn(leg, arrives)) }];
            }),
        );
        const soonest = arrivals.sort((first, second) => first.arrives - second.arrives)[0];
        if (!soonest) return null;
        const { half } = paddleOf(side, undefined, shareAt(view.goAt, soonest.arrives));
        const along = soonest.along + (page.luck(`aim ${soonest.key} ${Math.round(soonest.arrives)}`) - 0.5) * half * 1.8;
        return { x: side.x + side.alongX * along, y: side.y + side.alongY * along };
    },

    draw: (context, view, page) => {
        const now = page.now;
        const you = page.you;
        const sides = sidesOf(view.arena);
        const guarded = view.owners.map((owner) => owner !== null && !outAt(view, owner, now) && !view.away.includes(owner));
        drawLayer(context, "wallBall", String(view.arena.length), (layer) => paintHall(layer, view.arena));
        drawFlashes(context, shapeOf(view.arena.length).centre, now);
        // Plain Walls Of Steel
        context.lineCap = "round";
        for (const [width, colour, lift] of [[strokes.bold * 2, terrain.cliff, 0], [strokes.thin, terrain.drift, 2]] as const) {
            context.beginPath();
            sides.forEach((side, index) => {
                if (!guarded[index]) traceAlong(context, { ...side, x: side.x - side.inX * (strokes.thin - lift), y: side.y - side.inY * (strokes.thin - lift) }, 0, side.length);
            });
            context.lineWidth = width;
            context.strokeStyle = colour;
            context.stroke();
        }        sides.forEach((side, index) => {
            const owner = view.owners[index];
            if (owner === null || outAt(view, owner, now)) return;
            if (guarded[index]) drawEnergy(context, side, lookOf(owner).colour, now, owner === you ? 1 : alphas.others);
            context.globalAlpha = !guarded[index] ? alphas.faded : owner === you ? 1 : alphas.others;
            drawTag(context, side, owner, livesAt(view, owner, now));
            context.globalAlpha = 1;
        });
        // A Goal Flashes Its Side Red, Fading Out
        sides.forEach((side, index) => {
            const age = now - (view.goals[index] ?? Infinity);
            if (age < 0 || age >= flashFor) return;
            context.globalAlpha = 1 - ease(age / flashFor);
            for (const [width, strength] of [[70, 0.16], [34, 0.3], [strokes.bold, 1]]) {
                context.beginPath();
                traceAlong(context, side, 0, side.length);
                context.lineWidth = width;
                context.strokeStyle = alpha(colours.danger, strength);
                context.stroke();
            }
        });
        context.globalAlpha = 1;
        drawBounces(context, Object.values(view.balls), sides, (index) => (guarded[index] ? lookOf(view.owners[index]!).colour : terrain.cap), now);
        // A Post At Every Corner Holds The Walls Up
        for (const corner of view.arena) {
            disc(context, terrain.shadow, corner.x + 2, corner.y + 4, 15);
            disc(context, terrain.cliff, corner.x, corner.y, 13);
            disc(context, terrain.drift, corner.x - 1, corner.y - 2, 9);
            disc(context, colours.accent, corner.x - 1, corner.y - 2, 4);
        }
        // Paddles Under Each Pointer, Fading As Their Player Goes Out
        sides.forEach((side, index) => {
            const owner = view.owners[index];
            if (owner === null || view.away.includes(owner)) return;
            const left = 1 - ease((now - (view.out[owner] ?? Infinity)) / fadeFor);
            if (left <= 0) return;
            const paddle = paddleOf(side, page.positions?.[owner], shareAt(view.goAt, now));
            context.globalAlpha = left * (owner === you ? 1 : alphas.others);
            for (const [width, colour] of [[paddleWidth * 2.6, alpha(lookOf(owner).colour, alphas.tint)], [paddleWidth, lookOf(owner).colour], [strokes.thin, alpha("#ffffff", alphas.soft)]] as const) {
                context.beginPath();
                traceAlong(context, side, paddle.middle - paddle.half + paddleWidth / 2, paddle.middle + paddle.half - paddleWidth / 2);
                context.lineWidth = width;
                context.strokeStyle = colour;
                context.stroke();
            }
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

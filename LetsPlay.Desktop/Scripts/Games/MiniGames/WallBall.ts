import type { DrawPage, Effect, MiniGame, MiniGameState, Point, Random, BySlot, SomeSlots } from "../Contract.ts";
import { behindHost } from "../Lag.ts";
import { apart, clamp } from "../Geometry.ts";
import { traceSoft } from "../Outline.ts";
import { drawMarker, drawMarkers, lookOf } from "../Players.ts";
import { between, pick, shuffle } from "../Random.ts";
import { type Paint, aloft, block, disc, glint, line, stands, vignette, flood, ring } from "../Scenery.ts";
import { alpha, alphas, boardWidth, colours, countText, drawCross, drawGlow, drawLayer, drawProgressRing, durationText, ease, fadeFor, pointerSize, strokes, terrain, strokeGlow, toldAhead } from "../Theme.ts";
import { closed, drawArena, layArena, noon, postToy } from "../Toy/Places/WallBall.ts";
import { drawToyLayer, hasToys } from "../Toy/Toys.ts";
import { pointing } from "../Contract.ts";
import { stillIn, zeros, allHidden } from "../Rounds.ts";

export interface Leg extends Point {
    speedX: number;
    speedY: number;
    at: number;
}

interface BallView {
    legs: Leg[];
    holdAt: number | null;
    goneAt: number | null;
}

export interface Ball extends BallView {
    id: number;
    speed: number;
    side: number;
    until: number;
}

export interface Side extends Point {
    alongX: number;
    alongY: number;
    inX: number;
    inY: number;
    length: number;
}

export interface WallBallGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    arena: Point[];
    sides: Side[];
    centre: Point;
    owners: (number | null)[];
    balls: Ball[];
    nextId: number;
    launched: number;
    lives: BySlot;
    out: SomeSlots;
    saves: BySlot;
    goals: { [side: number]: number | undefined };
    swept: { [slot: number]: Sweep | undefined };
}

type Sweep = (Point & { at: number })[];

interface WallBallView {
    endsAt: number;
    goAt: number;
    arena: Point[];
    owners: (number | null)[];
    balls: { [id: string]: BallView };
    lives: BySlot;
    out: SomeSlots;
    goals: { [side: number]: number | undefined };
    away: number[];
}

export const length = 60000;
export const startLives = 3;
export const ballRadius = 14;
export const launchSpeed = 430;
export const mostSpeed = 820;
export const quicken = 1.05;

export const launchAfter = [1000, 10000, 20000, 30000];
export const launchNeeds = [0, 0, 4, 7];
export const relaunchAfter = toldAhead;

export const sinkFor = 500;

export const judgeMost = 150;

export const paddleShare = 0.17;
export const leastPaddle = 44;

const smallestShare = 0.09;
const shrinkFrom = 15000;
const shrinkTo = 50000;
export const shareAt = (goAt: number, time: number): number => paddleShare - (paddleShare - smallestShare) * clamp((time - goAt - shrinkFrom) / (shrinkTo - shrinkFrom), 0, 1);

const sweepFor = 100;

export const mostTurn = 0.6;

export const leastRise = 0.26;

export const cornerClear = 0.3;
export const mostLegs = 8;
export const endRest = 1000;

const top = 105;
const bottom = 985;
const paddleWidth = 16;
const netDepth = 44;
const kickFor = 150;
const flashFor = 600;
const sparkFor = 420;
const squashFor = 130;
const pullBack = 18;
const tailSteps = 14;
const tailEvery = 16;
const tagOut = 34;
const tagSize = 8;
const tagReach = 24;
const pipRadius = 4;
const pipGap = 14;

const round = (value: number) => Math.round(value * 100) / 100;

const shapeOf = (count: number) => {
    const inner = count % 2 ? (bottom - top) / (1 + 1 / Math.cos(Math.PI / count)) : (bottom - top) / 2;
    return { outer: inner / Math.cos(Math.PI / count), centre: { x: boardWidth / 2, y: top + inner } };
};

const sidesFor = (players: number) => (players > 2 ? players : 4);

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
        const length = apart(to, from);
        const alongX = (to.x - from.x) / length;
        const alongY = (to.y - from.y) / length;
        return { x: from.x, y: from.y, alongX, alongY, inX: -alongY, inY: alongX, length };
    });

const alongOf = (side: Side, spot: Point) => (spot.x - side.x) * side.alongX + (spot.y - side.y) * side.alongY;
const roomOf = (side: Side, spot: Point) => (spot.x - side.x) * side.inX + (spot.y - side.y) * side.inY - ballRadius;
const isOn = (side: Side, spot: Point) => Math.abs(roomOf(side, spot)) < 2;

export const paddleOf = (side: Side, pointer: Point | undefined, share = paddleShare) => {
    const half = Math.max(leastPaddle, side.length * share);
    return { half, middle: clamp(pointer ? alongOf(side, pointer) : side.length / 2, half, side.length - half) };
};

const sweepOf = (sweep: Sweep | undefined, pointer: Point | undefined, at: number): Sweep => [...(sweep ?? []).filter((spot) => at - spot.at <= sweepFor), ...(pointer ? [{ x: pointer.x, y: pointer.y, at }] : [])];

const sweptPaddle = (side: Side, sweep: Sweep | undefined, share: number, spot: Point) => {
    const paddles = sweep?.length ? sweep.map((pointer) => paddleOf(side, pointer, share)) : [paddleOf(side, undefined, share)];
    const middles = paddles.map((paddle) => paddle.middle);
    return { half: paddles[0].half, middle: clamp(alongOf(side, spot), Math.min(...middles), Math.max(...middles)) };
};

const spotOn = (leg: Leg, time: number): Point => {
    const seconds = Math.max(0, time - leg.at) / 1000;
    return { x: leg.x + leg.speedX * seconds, y: leg.y + leg.speedY * seconds };
};

const flightAt = (ball: Pick<BallView, "legs" | "holdAt">, now: number) => {
    const time = ball.holdAt === null ? now : Math.min(now, ball.holdAt);
    return { time, leg: ball.legs.findLast((leg) => leg.at <= time) ?? ball.legs[0] };
};

export const ballAt = (ball: Pick<BallView, "legs" | "holdAt">, now: number): Point => {
    const { time, leg } = flightAt(ball, now);
    return spotOn(leg, time);
};

const meet = (sides: readonly Side[], leg: Leg) => {
    let side = 0;
    let seconds = Infinity;
    sides.forEach((each, index) => {
        const closing = -(leg.speedX * each.inX + leg.speedY * each.inY);
        if (closing <= 1e-9) return;
        const within = Math.max(0, roomOf(each, leg) / closing);
        if (within >= seconds) return;
        side = index;
        seconds = within;
    });
    return { side, until: Math.floor(leg.at + seconds * 1000) };
};

const fly = (game: WallBallGame, ball: Ball, from: Point, towardX: number, towardY: number, at: number) => {
    const reach = Math.hypot(towardX, towardY);
    const leg = { x: round(from.x), y: round(from.y), speedX: round((towardX / reach) * ball.speed), speedY: round((towardY / reach) * ball.speed), at };
    ball.legs.push(leg);
    Object.assign(ball, meet(game.sides, leg));
};

const guards = (game: WallBallGame, side: number) => {
    const owner = game.owners[side];
    return owner !== null && game.out[owner] === undefined && !game.away?.has(owner);
};

const chain = (game: WallBallGame, ball: Ball, now: number) => {
    while (!guards(game, ball.side)) {
        while (ball.legs.length > 1 && ball.legs[1].at <= now) ball.legs.shift();
        if (ball.legs.length >= mostLegs) break;
        const last = ball.legs.at(-1)!;
        const side = game.sides[ball.side];
        const into = last.speedX * side.inX + last.speedY * side.inY;
        fly(game, ball, spotOn(last, ball.until), last.speedX - 2 * into * side.inX, last.speedY - 2 * into * side.inY, ball.until);
    }
    ball.holdAt = guards(game, ball.side) ? ball.until : null;
};

export const serve = (game: WallBallGame, from: Point, angle: number, at: number): Ball => {
    const ball: Ball = { id: game.nextId++, speed: launchSpeed, legs: [], holdAt: null, goneAt: null, side: 0, until: at };
    fly(game, ball, from, Math.cos(angle), Math.sin(angle), at);
    game.balls.push(ball);
    return ball;
};

const launch = (game: WallBallGame, at: number, avoid: number | null) => {
    const all = [...game.sides.keys()];
    const guarded = all.filter((side) => guards(game, side));
    const open = guarded.filter((side) => side !== avoid);
    const side = pick(game.random, open.length ? open : guarded.length ? guarded : all);
    const spread = Math.PI / all.length - cornerClear;
    serve(game, game.centre, (side * Math.PI * 2) / all.length - Math.PI / 2 + between(game.random, -spread, spread), at);
};

const bounceOf = (side: Side, last: Leg, spot: Point, paddle: { half: number; middle: number }, slack = 0): Point | null => {
    const reach = paddle.half + ballRadius;
    const off = alongOf(side, spot) - paddle.middle;
    if (Math.abs(off) > reach * (1 + slack)) return null;
    const steepest = Math.PI / 2 - leastRise;
    const mirrored = Math.atan2(last.speedX * side.alongX + last.speedY * side.alongY, -(last.speedX * side.inX + last.speedY * side.inY));
    const angle = clamp(mirrored + mostTurn * clamp(off / reach, -1, 1), -steepest, steepest);
    return { x: side.inX * Math.cos(angle) + side.alongX * Math.sin(angle), y: side.inY * Math.cos(angle) + side.alongY * Math.sin(angle) };
};

const judge = (game: WallBallGame, ball: Ball, owner: number, effects: Effect[]) => {
    const side = game.sides[ball.side];
    const last = ball.legs.at(-1)!;
    const spot = spotOn(last, ball.until);
    const touched = ball.until;
    const toward = bounceOf(side, last, spot, sweptPaddle(side, game.swept[owner], shareAt(game.goAt, touched), spot));
    if (!toward) {
        ball.goneAt = touched;
        game.goals[ball.side] = touched;
        game.lives[owner] -= 1;
        effects.push({ kind: "sound", name: "boom", slot: owner, at: touched });
        if (game.lives[owner] <= 0) {
            game.out[owner] = touched;
            effects.push({ kind: "sound", name: "out", at: touched });
        }
        if (stillIn(game).length > 1) launch(game, touched + relaunchAfter, ball.side);
        return;
    }
    game.saves[owner] += 1;
    ball.speed = Math.min(mostSpeed, ball.speed * quicken);
    ball.legs = [last];
    fly(game, ball, spot, toward.x, toward.y, touched);
    effects.push({ kind: "sound", name: "hit", slot: owner, at: touched });
};

interface Sight {
    holdAt: number | null;
    toward: Point | null;
    guessed: boolean;
    seen: BallView;
    off: Point;
    at: number;
    side: number;
    sweep: Sweep;
}
const sights = new Map<string, Sight>();
const rivalSlack = 0.5;
const glideHalf = 40;

export const seeBall = (view: WallBallView, id: string, ball: BallView, sides: readonly Side[], page: DrawPage): BallView & { off: Point } => {
    const key = `${view.goAt} ${id}`;
    const before = sights.get(key);
    const sight: Sight = before ?? { holdAt: null, toward: null, guessed: false, seen: ball, off: { x: 0, y: 0 }, at: page.now, side: -1, sweep: [] };
    const last = ball.legs.at(-1)!;
    const index = meet(sides, last).side;
    const owner = view.owners[index];
    Object.assign(sight, { side: index, sweep: sweepOf(sight.side === index ? sight.sweep : [], page.positions?.[owner ?? -1], page.now) });
    const guessing = ball.holdAt !== null && ball.goneAt === null && page.now >= ball.holdAt;
    let seen = ball;
    if (ball.holdAt !== null && guessing) {
        const spot = spotOn(last, ball.holdAt);
        if (sight.holdAt !== ball.holdAt) {
            const paddle = sweptPaddle(sides[index], sight.sweep, shareAt(view.goAt, ball.holdAt), spot);
            Object.assign(sight, { holdAt: ball.holdAt, toward: bounceOf(sides[index], last, spot, paddle, owner === page.you ? 0 : rivalSlack) });
        }
        const speed = Math.min(mostSpeed, Math.hypot(last.speedX, last.speedY) * quicken);
        const leg = sight.toward && { ...spot, speedX: sight.toward.x * speed, speedY: sight.toward.y * speed, at: ball.holdAt };
        seen = leg ? { legs: [...ball.legs, leg], holdAt: meet(sides, leg).until, goneAt: null } : { ...ball, goneAt: ball.holdAt };
    }
    const from = ballAt(sight.seen, page.now);
    const to = ballAt(seen, page.now);
    const fade = 0.5 ** (Math.max(0, page.now - sight.at) / glideHalf);
    const jumped = sight.guessed && !guessing ? { x: from.x - to.x, y: from.y - to.y } : { x: 0, y: 0 };
    sight.off = { x: sight.off.x * fade + jumped.x, y: sight.off.y * fade + jumped.y };
    Object.assign(sight, { guessed: guessing, seen, at: page.now });
    sights.set(key, sight);
    return { ...seen, off: sight.off };
};

const seeBalls = (view: WallBallView, sides: readonly Side[], page: DrawPage) => {
    for (const key of sights.keys()) if (!view.balls[key.split(" ")[1]] || !key.startsWith(`${view.goAt} `)) sights.delete(key);
    return Object.entries(view.balls).map(([id, ball]) => seeBall(view, id, ball, sides, page));
};

interface Touch {
    index: number;
    along: number;
    age: number;
    leg: Leg;
}
const touchesOf = (balls: readonly BallView[], sides: readonly Side[], now: number): Touch[] =>
    balls.flatMap((ball) =>
        ball.legs.flatMap((leg) => {
            const age = now - leg.at;
            if (age < 0 || age >= sparkFor) return [];
            const index = sides.findIndex((side) => isOn(side, leg));
            return [{ index, along: index < 0 ? 0 : alongOf(sides[index], leg), age, leg }];
        }),
    );

const livesAt = (view: WallBallView, slot: number, now: number) => (view.lives[slot] ?? 0) + (now < (view.goals[view.owners.indexOf(slot)] ?? -Infinity) ? 1 : 0);
const outAt = (view: WallBallView, slot: number, now: number) => now >= (view.out[slot] ?? Infinity);

const traceAlong = (context: CanvasRenderingContext2D, side: Side, from: number, to: number) => {
    context.moveTo(side.x + side.alongX * from, side.y + side.alongY * from);
    context.lineTo(side.x + side.alongX * to, side.y + side.alongY * to);
};

const drawTag = (context: CanvasRenderingContext2D, side: Side, slot: number, lives: number) => {
    const way = side.alongX < -0.001 || (Math.abs(side.alongX) <= 0.001 && side.alongY < 0) ? -1 : 1;
    const spotAt = (offset: number): Point => ({ x: side.x + side.alongX * (side.length / 2 + way * offset) - side.inX * tagOut, y: side.y + side.alongY * (side.length / 2 + way * offset) - side.inY * tagOut });
    const marker = spotAt(-tagReach);
    const last = spotAt(tagReach);
    line(context, colours.chrome, tagSize * 4, [[marker.x, marker.y], [last.x, last.y]]);
    drawMarker(context, slot, marker.x, marker.y, tagSize);
    if (lives <= 0) drawCross(context, marker.x, marker.y, tagSize * 1.2);
    for (let pip = 0; pip < startLives; pip++) {
        const spot = spotAt(tagReach - (startLives - 1 - pip) * pipGap);
        disc(context, pip < lives ? lookOf(slot).colour : colours.lineStrong, spot.x, spot.y, pipRadius);
    }
};

const traceArena = (context: Paint, arena: readonly Point[], centre: Point, size: number) => {
    context.beginPath();
    traceSoft(context, arena.map((corner) => [centre.x + (corner.x - centre.x) * size, centre.y + (corner.y - centre.y) * size]), 22);
};

const paintHall = (context: Paint, arena: readonly Point[]) => {
    const { centre, outer } = shapeOf(arena.length);
    const slice = (Math.PI * 2) / arena.length;
    const inner = outer * Math.cos(slice / 2);
    const radiusAt = (angle: number) => inner / Math.cos(((((angle + Math.PI / 2 + slice / 2) % slice) + slice) % slice) - slice / 2);
    flood(context, colours.chrome);
    stands(context, 71, centre.x, centre.y, (angle) => radiusAt(angle) + 62, 16, 17);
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
    traceArena(context, arena, centre, 1);
    context.fillStyle = terrain.shade;
    context.fill();
    context.save();
    context.clip();
    const light = context.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, outer);
    light.addColorStop(0, alpha(colours.accentBlue, 0.34));
    light.addColorStop(0.6, alpha(colours.accentBlue, 0.1));
    light.addColorStop(1, alpha(colours.chrome, 0.5));
    flood(context, light);
    context.lineWidth = strokes.hair;
    for (let ring = 1; ring < 12; ring++) {
        traceArena(context, arena, centre, ring / 12);
        context.strokeStyle = alpha(colours.chrome, 0.22);
        context.stroke();
    }
    for (const corner of arena) line(context, alpha(colours.chrome, 0.3), strokes.thin, [[centre.x, centre.y], [corner.x, corner.y]]);
    const neon = (trace: () => void) => {
        trace();
        strokeGlow(context, colours.accent, [[16, 0.06], [9, 0.1], [strokes.thin, 0.5]]);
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

const drawNet = (context: Paint, side: Side, goals: readonly { along: number; push: number }[]) => {
    const inset = 16;
    const columns = Math.max(4, Math.round((side.length - inset * 2) / 18));
    const at = (column: number, row: number): [number, number] => {
        const along = inset + ((side.length - inset * 2) * column) / columns;
        const pushed = goals.reduce((sum, goal) => sum + goal.push * Math.exp(-(((along - goal.along) / 34) ** 2)), 0);
        const deep = (netDepth * row) / 3 + (pushed * row) / 3;
        return [side.x + side.alongX * along - side.inX * deep, side.y + side.alongY * along - side.inY * deep];
    };
    const row = (index: number) => [...Array(columns + 1).keys()].map((column) => at(column, index));
    for (let index = 1; index <= 3; index++) line(context, alpha(terrain.cap, index === 3 ? 0.5 : 0.22), index === 3 ? strokes.thin : 1.5, row(index));
    for (let column = 0; column <= columns; column++) line(context, alpha(terrain.cap, 0.22), 1.5, [0, 1, 2, 3].map((index) => at(column, index)));
};

const drawLine = (context: Paint, side: Side, colour: string, strength: number, widths = [[18, 0.14], [strokes.ring, 1]]) => {
    context.lineCap = "round";
    for (const [width, share] of widths) {
        context.beginPath();
        traceAlong(context, side, 0, side.length);
        context.lineWidth = width;
        context.strokeStyle = alpha(colour, share * strength);
        context.stroke();
    }
};

const drawTouches = (context: Paint, touches: readonly Touch[], sides: readonly Side[]) => {
    for (const { index, along, age, leg } of touches) {
        const share = age / sparkFor;
        const gone = ease(share);
        context.globalAlpha = 1 - share;
        if (index < 0) {
            ring(context, colours.accent, strokes.ring * (1 - share) + 1, leg.x, leg.y, 26 + gone * 70);
            continue;
        }
        const side = sides[index];
        for (let spark = 0; spark < 7; spark++) {
            const [aside, out] = [(spark - 3) * 13 * (0.4 + gone), (10 + (spark % 3) * 14) * (0.5 + gone * 1.6)];
            const [x, y] = [side.x + side.alongX * (along + aside) + side.inX * out, side.y + side.alongY * (along + aside) + side.inY * out];
            if (hasToys()) drawGlow(context, x, y, 15 * (1 - share), "#ffe2a4");
            disc(context, hasToys() ? "#fff3d2" : terrain.cap, x, y, (hasToys() ? 2.4 : 3.5) * (1 - share));
        }
    }
    context.globalAlpha = 1;
};

const sunkAt = (ball: BallView, now: number) => (ball.goneAt === null ? 0 : clamp((now - ball.goneAt) / sinkFor, 0, 1));

const drawBalls = (context: CanvasRenderingContext2D, balls: readonly (BallView & { off: Point })[], sides: readonly Side[], now: number) => {
    const shown = balls.flatMap((ball) => {
        const sunk = sunkAt(ball, now);
        const wait = ball.legs[0].at - now;
        const strength = ease((toldAhead - wait) / fadeFor) * (1 - ease((sunk - 0.7) / 0.3));
        if (strength <= 0) return [];
        const { time, leg } = flightAt(ball, now);
        const spot = spotOn(leg, time);
        const speed = Math.hypot(leg.speedX, leg.speedY);
        const deep = sunk > 0 ? (netDepth + 6) * ease(sunk * 2) : wait > 0 ? -pullBack * ease(1 - wait / toldAhead) * Math.min(1, wait / 80) : 0;
        return [{ ball, leg, speed, strength, wait, x: spot.x + ball.off.x + (leg.speedX / speed) * deep, y: spot.y + ball.off.y + (leg.speedY / speed) * deep }];
    });
    for (const { ball, strength } of shown) {
        if (ball.goneAt !== null && now >= ball.goneAt) continue;
        for (let step = tailSteps; step > 0; step -= 2) {
            const time = now - step * tailEvery;
            if (time < ball.legs[0].at) continue;
            const spot = ballAt(ball, time);
            const left = 1 - step / (tailSteps + 1);
            context.globalAlpha = strength * left * 0.8;
            drawGlow(context, spot.x + ball.off.x * left, spot.y + ball.off.y * left, ballRadius * (0.3 + 1.1 * left), terrain.cap);
        }
    }
    context.globalAlpha = 1;
    const shade = context.createRadialGradient(-ballRadius * 0.4, -ballRadius * 0.5, ballRadius * 0.2, 0, 0, ballRadius);
    shade.addColorStop(0, alpha("#ffffff", 0.5));
    shade.addColorStop(0.5, alpha("#ffffff", 0));
    shade.addColorStop(1, alpha(colours.chrome, 0.5));
    for (const { leg, speed, strength, wait, x, y } of shown) {
        if (wait > 0) drawProgressRing(context, leg.x, leg.y, ballRadius + pullBack, wait / toldAhead, colours.warning);
        const age = now - leg.at;
        const side = age >= 0 && age < squashFor ? sides.find((each) => isOn(each, leg)) : undefined;
        const press = side ? (1 - age / squashFor) ** 2 * 0.34 : 0;
        const heading = Math.atan2(leg.speedY, leg.speedX);
        context.save();
        context.globalAlpha = strength;
        aloft(context, x, y, ballRadius * 1.2, 8, 0.6);
        context.translate(x, y);
        if (side) {
            const angle = Math.atan2(side.inY, side.inX);
            context.translate(-side.inX * ballRadius * press, -side.inY * ballRadius * press);
            context.rotate(angle);
            context.scale(1 - press, 1 + press * 0.6);
            context.rotate(-angle);
        }
        disc(context, terrain.cap, 0, 0, ballRadius);
        context.save();
        context.clip();
        const roll = (speed * now) / 1000 / ballRadius / 2;
        for (let patch = 0; patch < 6; patch++) {
            const turn = roll + ((patch % 3) * Math.PI * 2) / 3 + (patch > 2 ? Math.PI / 3 : 0);
            if (Math.cos(turn) <= 0) continue;
            const [along, aside] = [Math.sin(turn) * ballRadius, (patch > 2 ? 0.5 : -0.5) * ballRadius];
            disc(context, colours.lifted, Math.cos(heading) * along - Math.sin(heading) * aside, Math.sin(heading) * along + Math.cos(heading) * aside, ballRadius * 0.34 * Math.cos(turn));
        }
        context.fillStyle = shade;
        context.fillRect(-ballRadius, -ballRadius, ballRadius * 2, ballRadius * 2);
        context.restore();
        context.restore();
    }
    context.globalAlpha = 1;
};

const drawPaddle = (context: CanvasRenderingContext2D, side: Side, paddle: { half: number; middle: number }, colour: string, kick: number) => {
    const back = paddleWidth / 2 + kick * 6;
    const placed = { ...side, x: side.x - side.inX * back, y: side.y - side.inY * back };
    const [from, to] = [paddle.middle - paddle.half + paddleWidth / 2, paddle.middle + paddle.half - paddleWidth / 2];
    context.lineCap = "round";
    for (const [width, ink, aside] of [[paddleWidth + 16, "rgba(0, 0, 0, 0.1)", 0], [paddleWidth + 8, "rgba(0, 0, 0, 0.14)", 0], [paddleWidth, colour, 0], [strokes.ring, alpha(colours.chrome, 0.28), -paddleWidth / 4], [strokes.thin, alpha("#ffffff", 0.75), paddleWidth / 4]] as const) {
        context.beginPath();
        traceAlong(context, { ...placed, x: placed.x + side.inX * aside, y: placed.y + side.inY * aside }, from, to);
        context.lineWidth = width;
        context.strokeStyle = ink;
        context.stroke();
    }
};

export default {
    id: "wallBall",
    title: "Wall Ball",
    rules: ["Guard your goal with your paddle", "Let three in and you are out"],
    blurb: "Keep the ball out of your goal",
    track: "arcade",
    mouse: "point",
    air: "paper",

    start: (slots, random, goAt) => {
        const [arena, seats] = [arenaOf(slots.length), shuffle(random, slots)];
        return {
            random,
            slots,
            goAt,
            endsAt: goAt + length,
            arena,
            sides: sidesOf(arena),
            centre: shapeOf(arena.length).centre,
            owners: seats.length > 2 ? seats : [null, seats[1] ?? null, null, seats[0] ?? null],
            balls: [],
            nextId: 0,
            launched: 0,
            lives: Object.fromEntries(slots.map((slot) => [slot, startLives])),
            out: {},
            saves: zeros(slots),
            goals: {},
            swept: {},
        };
    },

    tick: (game, now, positions, lags, effects) => {
        game.owners.forEach((owner, side) => {
            if (owner !== null && !game.slots.includes(owner)) game.owners[side] = null;
        });
        for (const slot of game.slots) game.swept[slot] = sweepOf(game.swept[slot], positions[slot], now);
        game.balls = game.balls.filter((ball) => ball.goneAt === null || now < ball.goneAt + sinkFor);
        while (game.launched < launchAfter.length && now >= game.goAt + launchAfter[game.launched] - toldAhead) {
            if (stillIn(game).length >= launchNeeds[game.launched]) {
                launch(game, Math.round(game.goAt + launchAfter[game.launched]), null);
                if (game.launched) effects.push({ kind: "sound", name: "whistle" });
            }
            game.launched += 1;
        }
        for (const ball of game.balls) {
            if (ball.goneAt !== null) continue;
            chain(game, ball, now);
            const owner = game.owners[ball.side];
            if (ball.holdAt === null || owner === null || ball.holdAt > game.endsAt || now < ball.holdAt + behindHost(lags, owner, judgeMost)) continue;
            judge(game, ball, owner, effects);
            if (ball.goneAt === null) chain(game, ball, now);
        }
        if (stillIn(game).length <= 1) game.endsAt = Math.min(game.endsAt, Math.round(now) + endRest);
    },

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

    marks: allHidden,

    control: () => pointing,

    bot: (view, page) => {
        const index = view.owners.indexOf(page.slot);
        if (index < 0) return null;
        const side = sidesOf(view.arena)[index];
        const arrivals = Object.entries(view.balls).flatMap(([key, ball]) =>
            ball.goneAt !== null || page.now >= (ball.holdAt ?? Infinity) ? [] : ball.legs.flatMap((leg, place) => {
                const closing = -(leg.speedX * side.inX + leg.speedY * side.inY);
                const seconds = Math.max(0, roomOf(side, leg) / closing);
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
        const { outer, centre } = shapeOf(view.arena.length);
        const arena = { sides: view.arena.length, inner: outer * Math.cos(Math.PI / view.arena.length), outer, ...centre };
        const isLaid = drawToyLayer(context, "wallBall", `arena ${arena.sides}`, (toys) => layArena(toys, arena), noon);
        if (isLaid) drawArena(context, now, arena, sides.map((_, side) => view.goals[side]));
        else {
            drawLayer(context, "wallBall", String(arena.sides), (layer) => paintHall(layer, view.arena), 2.5);
            drawFlashes(context, centre, now);
        }
        const balls = seeBalls(view, sides, page);
        const touches = touchesOf(balls, sides, now);
        context.lineCap = "round";
        const [stone, edge] = isLaid ? closed : [terrain.cliff, terrain.drift];
        for (const [width, colour, lift] of [[strokes.bold * 2, stone, 0], [strokes.thin, edge, 2]] as const) {
            context.beginPath();
            sides.forEach((side, index) => {
                if (!guarded[index]) traceAlong(context, { ...side, x: side.x - side.inX * (strokes.thin - lift), y: side.y - side.inY * (strokes.thin - lift) }, 0, side.length);
            });
            context.lineWidth = width;
            context.strokeStyle = colour;
            context.stroke();
        }
        sides.forEach((side, index) => {
            const owner = view.owners[index];
            if (owner === null) return;
            if (guarded[index]) {
                const goals = balls.flatMap((ball) => {
                    const sunk = sunkAt(ball, now);
                    const spot = ballAt(ball, now);
                    return sunk > 0 && isOn(side, spot) ? [{ along: alongOf(side, spot), push: 18 * Math.sin(Math.PI * sunk) }] : [];
                });
                drawNet(context, side, goals);
                drawLine(context, side, lookOf(owner).colour, owner === you ? 1 : alphas.others);
            }
            context.globalAlpha = view.away.includes(owner) ? alphas.faded : owner === you ? 1 : alphas.others;
            drawTag(context, side, owner, livesAt(view, owner, now));
            context.globalAlpha = 1;
        });
        sides.forEach((side, index) => {
            const age = now - (view.goals[index] ?? Infinity);
            if (age < 0 || age >= flashFor) return;
            context.globalAlpha = 1 - ease(age / flashFor);
            drawLine(context, side, colours.danger, 1, [[70, 0.16], [34, 0.3], [strokes.bold, 1]]);
        });
        context.globalAlpha = 1;
        drawTouches(context, touches, sides);
        const isIn = (ball: BallView) => ball.goneAt !== null && now >= ball.goneAt;
        drawBalls(context, balls.filter(isIn), sides, now);
        for (const corner of view.arena) {
            if (postToy(context, corner.x, corner.y)) continue;
            disc(context, terrain.shadow, corner.x + 2, corner.y + 4, 15);
            disc(context, terrain.cliff, corner.x, corner.y, 13);
            disc(context, terrain.drift, corner.x - 1, corner.y - 2, 9);
            disc(context, colours.accent, corner.x - 1, corner.y - 2, 4);
        }
        sides.forEach((side, index) => {
            const owner = view.owners[index];
            if (owner === null || view.away.includes(owner)) return;
            const left = 1 - ease((now - (view.out[owner] ?? Infinity)) / fadeFor);
            if (left <= 0) return;
            const paddle = paddleOf(side, page.positions?.[owner], shareAt(view.goAt, now));
            context.globalAlpha = left * (owner === you ? 1 : alphas.others);
            const kick = Math.max(0, ...touches.filter((touch) => touch.index === index && touch.age < kickFor).map((touch) => Math.sin((Math.PI * touch.age) / kickFor)));
            drawPaddle(context, side, paddle, lookOf(owner).colour, kick);
        });
        context.globalAlpha = 1;
        drawBalls(context, balls.filter((ball) => !isIn(ball)), sides, now);
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    outs: (view, now) => view.owners.filter((owner): owner is number => owner !== null && outAt(view, owner, now)),

    scoreOf: (view, slot, now) => (outAt(view, slot, now) ? "Out" : countText(livesAt(view, slot, now), "Life", "Lives")),

    done: (game, now) => now >= game.endsAt + judgeMost,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.out[slot] === undefined ? 1000000 + game.lives[slot] : Math.round(game.out[slot] - game.goAt) })),

    resultOf: (game, slot) => (game.out[slot] === undefined ? `${countText(game.lives[slot], "Life", "Lives")} Left` : `Out After ${durationText(game.out[slot] - game.goAt)}`),

    award: (game) => ({
        title: "Brick Wall",
        lines: ["Nothing got past", "The ball gave up"],
        lowest: false,
        entries: game.slots.filter((slot) => game.saves[slot] > 0).map((slot) => ({ slot, value: game.saves[slot], text: countText(game.saves[slot], "Save") })),
    }),
} satisfies MiniGame<WallBallGame, WallBallView>;

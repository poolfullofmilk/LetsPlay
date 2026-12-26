import type { Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random, BySlot } from "../Contract.ts";
import { behindHost } from "../Lag.ts";
import { apart, clamp } from "../Geometry.ts";
import { drawMarker, drawMarkers, lookOf, yoursLast } from "../Players.ts";
import { between, seeded, shuffle } from "../Random.ts";
import { type Paint, block, disc, line, shape, stands, vignette, flood, ring } from "../Scenery.ts";
import { alpha, alphas, belowRound, cardsTop, colours, countText, depths, drawGlow, drawLayer, drawResultCards, drawRound, drawShadowOf, ease, fadeFor, markers, pillHeight, pointerSize, radii, roundTop, sizes, strokes, terrain, tileGap, drawShadows, drawPlate } from "../Theme.ts";
import { pointsOf } from "./QuickDraw.ts";
import { pointing } from "../Contract.ts";
import { firstAfter, lead, zeros, allHidden } from "../Rounds.ts";
import { drawBench, drawRings, drawSign } from "../Toy/Places/SlideShot.ts";

interface Shot {
    speedX: number;
    speedY: number;
}

export type Places = { [slot: number]: Point };
export type Shots = { [slot: number]: Shot };

export interface End {
    at: number;
    lockAt: number;
    launchAt: number;
    target: Point;
    starts: Places;
}

export interface SlideShotGame extends MiniGameState {
    random: Random;
    round: number;
    end: End | null;
    aims: { [slot: number]: Point | null };
    shots: Shots | null;
    settled: { rest: Places; at: number } | null;
    rest: Places | null;
    gains: BySlot | null;
    restAt: number | null;
    nextAt: number;
    points: BySlot;
    bullseyes: BySlot;
    ways: BySlot;
}

interface SlideShotView {
    endsAt: null;
    round: number;
    end: End | null;
    shots: Shots | null;
    rest: Places | null;
    gains: BySlot | null;
    restAt: number | null;
    points: BySlot;
}

export const ends = 8;
export const rink = { x: 960, y: 545, radius: 440 };
export const puckRadius = 26;

export const rings = [50, 120, 200];
export const targetReach = 230;
export const startReach = 390;
export const startGap = 90;
export const houseGap = rings[2] + puckRadius + 14;
export const aimFor = 4000;
export const lockFor = 300;

export const slowdown = 520;
export const mostAim = 900;
export const leastAim = 10;
export const stepsPerSecond = 120;
export const slideMost = 4000;

export const puckKept = 0.92;
export const wallKept = 0.6;
export const resultFor = 1800;

export const lockMost = 150;
const slack = 0.001;
const touching = puckRadius * 2;
const room = rink.radius - puckRadius;
const stepSeconds = 1 / stepsPerSecond;
const mostSteps = (slideMost * stepsPerSecond) / 1000;

const plateWidth = 240;
const pulseBy = 0.12;
const trailFor = 130;
const dots = [0, 14];
const cardsHigh = belowRound + pillHeight + tileGap;

const round = (value: number) => Math.round(value * 100) / 100;

interface Sliding {
    slots: number[];
    x: number[];
    y: number[];
    speedX: number[];
    speedY: number[];
}

const slidingOf = (starts: Places, shots: Shots): Sliding => {
    const slots = Object.keys(starts).map(Number);
    return { slots, x: slots.map((slot) => starts[slot].x), y: slots.map((slot) => starts[slot].y), speedX: slots.map((slot) => shots[slot]?.speedX ?? 0), speedY: slots.map((slot) => shots[slot]?.speedY ?? 0) };
};

const placesOf = (pucks: Sliding, x: readonly number[], y: readonly number[]): Places => Object.fromEntries(pucks.slots.map((slot, index) => [slot, { x: x[index], y: y[index] }]));

const step = (pucks: Sliding): boolean => {
    const { x, y, speedX, speedY } = pucks;
    const count = pucks.slots.length;
    let moved = false;
    for (let index = 0; index < count; index++) {
        const speed = Math.sqrt(speedX[index] * speedX[index] + speedY[index] * speedY[index]);
        if (speed === 0) continue;
        moved = true;
        const slowing = speed > slowdown * stepSeconds;
        const kept = slowing ? (speed - slowdown * stepSeconds) / speed : 0;
        const seconds = slowing ? stepSeconds : speed / slowdown;
        x[index] += (speedX[index] * (1 + kept) * seconds) / 2;
        y[index] += (speedY[index] * (1 + kept) * seconds) / 2;
        speedX[index] *= kept;
        speedY[index] *= kept;
    }
    for (let first = 0; first < count; first++) {
        for (let second = first + 1; second < count; second++) {
            const acrossX = x[second] - x[first];
            const acrossY = y[second] - y[first];
            const squared = acrossX * acrossX + acrossY * acrossY;
            if (squared >= (touching - slack) * (touching - slack)) continue;
            moved = true;
            const apart = Math.sqrt(squared);
            const lineX = apart > 0 ? acrossX / apart : 1;
            const lineY = apart > 0 ? acrossY / apart : 0;
            const push = (touching - apart) / 2;
            x[first] -= lineX * push;
            y[first] -= lineY * push;
            x[second] += lineX * push;
            y[second] += lineY * push;
            const firstAlong = speedX[first] * lineX + speedY[first] * lineY;
            const secondAlong = speedX[second] * lineX + speedY[second] * lineY;
            if (firstAlong <= secondAlong) continue;
            speedX[first] += (secondAlong * puckKept - firstAlong) * lineX;
            speedY[first] += (secondAlong * puckKept - firstAlong) * lineY;
            speedX[second] += (firstAlong * puckKept - secondAlong) * lineX;
            speedY[second] += (firstAlong * puckKept - secondAlong) * lineY;
        }
    }
    for (let index = 0; index < count; index++) {
        const outX = x[index] - rink.x;
        const outY = y[index] - rink.y;
        const squared = outX * outX + outY * outY;
        if (squared <= (room + slack) * (room + slack)) continue;
        moved = true;
        const far = Math.sqrt(squared);
        x[index] = rink.x + (outX / far) * room;
        y[index] = rink.y + (outY / far) * room;
        const outward = (speedX[index] * outX + speedY[index] * outY) / far;
        if (outward <= 0) continue;
        speedX[index] -= (outward * (1 + wallKept) * outX) / far;
        speedY[index] -= (outward * (1 + wallKept) * outY) / far;
    }
    return moved;
};

export const slide = (starts: Places, shots: Shots, milliseconds: number): Places => {
    const pucks = slidingOf(starts, shots);
    const steps = (clamp(milliseconds, 0, slideMost) * stepsPerSecond) / 1000;
    let moving = true;
    for (let ran = 1; moving && ran <= steps; ran++) moving = step(pucks);
    const part = steps - Math.floor(steps);
    const x = [...pucks.x];
    const y = [...pucks.y];
    if (moving && part > 0) step(pucks);
    return placesOf(
        pucks,
        x.map((from, index) => from + (pucks.x[index] - from) * part),
        y.map((from, index) => from + (pucks.y[index] - from) * part),
    );
};

export const restOf = (starts: Places, shots: Shots): { rest: Places; after: number } => {
    const pucks = slidingOf(starts, shots);
    let ran = 0;
    while (ran < mostSteps && step(pucks)) ran++;
    return { rest: placesOf(pucks, pucks.x, pucks.y), after: Math.ceil((ran * 1000) / stepsPerSecond) };
};

export const shotOf = (from: Point, aim: Point): Shot | null => {
    const distance = apart(aim, from);
    if (distance < leastAim) return null;
    const speed = Math.sqrt(2 * slowdown * Math.min(distance, mostAim));
    return { speedX: round(((aim.x - from.x) / distance) * speed), speedY: round(((aim.y - from.y) / distance) * speed) };
};

export const stopOf = (from: Point, shot: Shot): Point => {
    const speed = Math.hypot(shot.speedX, shot.speedY);
    return { x: from.x + (shot.speedX * speed) / (2 * slowdown), y: from.y + (shot.speedY * speed) / (2 * slowdown) };
};

export const farFrom = (target: Point, spot: Point) => Math.round(apart(spot, target));

export const gainsOf = (target: Point, rest: Places): BySlot => {
    const slots = Object.keys(rest).map(Number);
    const housed: BySlot = Object.fromEntries(slots.filter((slot) => farFrom(target, rest[slot]) <= rings[2]).map((slot) => [slot, farFrom(target, rest[slot])]));
    return Object.fromEntries(slots.map((slot) => [slot, slot in housed ? pointsOf(housed, slot) : 0]));
};

const onIce = (random: Random, reach: number): Point => {
    const [far, turn] = [Math.sqrt(random()) * reach, random() * Math.PI * 2];
    return { x: Math.round(rink.x + Math.cos(turn) * far), y: Math.round(rink.y + Math.sin(turn) * far) };
};

const startsOf = ({ random, slots, ways }: SlideShotGame, target: Point): Places => {
    const spots: Point[] = [];
    while (spots.length < slots.length) {
        const spot = onIce(random, startReach);
        if (apart(spot, target) >= houseGap && spots.every((other) => apart(spot, other) >= startGap)) spots.push(spot);
    }
    const farthest = spots.sort((one, other) => apart(other, target) - apart(one, target));
    const leastFirst = shuffle(random, slots).sort((one, other) => ways[one] - ways[other]);
    for (const [place, slot] of leastFirst.entries()) ways[slot] += apart(farthest[place], target);
    return Object.fromEntries(leastFirst.map((slot, place) => [slot, farthest[place]]));
};

const startEnd = (game: SlideShotGame, effects: Effect[]) => {
    const at = Math.round(game.nextAt);
    const target = onIce(game.random, targetReach);
    game.round += 1;
    game.end = { at, lockAt: at + aimFor, launchAt: at + aimFor + lockFor, target, starts: startsOf(game, target) };
    Object.assign(game, { aims: {}, shots: null, settled: null, rest: null, gains: null, restAt: null });
    effects.push({ kind: "note", text: `Started Round ${game.round} Of ${ends}` }, { kind: "sound", name: "tick", at: game.end.lockAt }, { kind: "sound", name: "glide", at: game.end.launchAt });
};

const lock = (game: SlideShotGame, end: End, now: number, positions: Positions, lags: Lags) => {
    const aiming = game.slots.filter((slot) => slot in end.starts);
    for (const slot of aiming) {
        const away = game.away?.has(slot);
        if (slot in game.aims || now < end.lockAt + (away ? 0 : behindHost(lags, slot, lockMost))) continue;
        const spot = away ? undefined : positions[slot];
        game.aims[slot] = spot ? { x: spot.x, y: spot.y } : null;
    }
    if (now < end.lockAt || aiming.some((slot) => !(slot in game.aims))) return;
    const shots: Shots = {};
    for (const slot of aiming) {
        const aim = game.aims[slot];
        const shot = aim && shotOf(end.starts[slot], aim);
        if (shot) shots[slot] = shot;
    }
    const { rest, after } = restOf(end.starts, shots);
    game.shots = shots;
    game.settled = { rest: Object.fromEntries(Object.entries(rest).map(([slot, spot]) => [slot, { x: round(spot.x), y: round(spot.y) }])), at: end.launchAt + after };
};

const score = (game: SlideShotGame, end: End, settled: { rest: Places; at: number }, effects: Effect[]) => {
    const here = game.slots.filter((slot) => slot in settled.rest);
    const gains = gainsOf(end.target, Object.fromEntries(here.map((slot) => [slot, settled.rest[slot]])));
    for (const slot of here) {
        game.points[slot] += gains[slot];
        if (farFrom(end.target, settled.rest[slot]) <= rings[0]) game.bullseyes[slot] += 1;
        if (gains[slot] > 0 || (game.shots && slot in game.shots)) effects.push({ kind: "sound", name: gains[slot] > 0 ? "coin" : "miss", slot });
    }
    Object.assign(game, { rest: settled.rest, gains, restAt: settled.at, nextAt: settled.at + resultFor });
    const closest = Math.min(...here.map((slot) => farFrom(end.target, settled.rest[slot])));
    effects.push({ kind: "note", text: `Finished Round ${game.round} Of ${ends}, ${closest <= rings[2] ? `Closest ${closest} Px` : "Nobody In The House"}` });
};

const traceDiscs = (context: CanvasRenderingContext2D, spots: readonly Point[], radius: number) => {
    for (const spot of spots) {
        context.moveTo(spot.x + radius, spot.y);
        context.arc(spot.x, spot.y, radius, 0, Math.PI * 2);
    }
};

const boards = 24;

const paintHall = (context: Paint) => {
    const random = seeded(83);
    stands(context, 89, rink.x, rink.y, () => rink.radius + 84, 15, 18);
    flood(context, alpha(terrain.timber, alphas.faded));
    for (const turn of [-0.42, 0.42, Math.PI - 0.42, Math.PI + 0.42]) {
        const [awayX, awayY] = [Math.cos(turn), Math.sin(turn)];
        line(context, terrain.shade, 40, [[rink.x + awayX * 520, rink.y + awayY * 520], [rink.x + awayX * 1300, rink.y + awayY * 1300]], "butt");
        for (let stair = 0; stair < 44; stair++) line(context, alpha(terrain.drift, alphas.tint), 3, [[rink.x + awayX * (530 + stair * 17) - awayY * 18, rink.y + awayY * (530 + stair * 17) + awayX * 18], [rink.x + awayX * (530 + stair * 17) + awayY * 18, rink.y + awayY * (530 + stair * 17) - awayX * 18]], "butt");
    }
    disc(context, terrain.shadow, rink.x, rink.y + 6, rink.radius + 92);
    disc(context, terrain.snow, rink.x, rink.y, rink.radius + 84);
    disc(context, terrain.shade, rink.x, rink.y, rink.radius + 78);
    for (let pennant = 0; pennant < 84; pennant++) {
        const turn = (pennant * Math.PI) / 42;
        const at = (away: number, aside: number) => [rink.x + Math.cos(turn) * away - Math.sin(turn) * aside, rink.y + Math.sin(turn) * away + Math.cos(turn) * aside] as const;
        shape(context, alpha([terrain.tile, terrain.sail, terrain.slate, terrain.gold][pennant % 4], alphas.others), [at(rink.radius + 70, -13), at(rink.radius + 70, 13), at(rink.radius + 44, 0)]);
    }
    ring(context, terrain.capShade, strokes.hair, rink.x, rink.y, rink.radius + 70);
    for (let length = 0; length < 24; length++) {
        context.strokeStyle = length % 3 === 1 ? terrain.slate : length % 6 === 0 ? terrain.tile : terrain.sail;
        context.lineWidth = boards;
        context.lineCap = "butt";
        context.beginPath();
        context.arc(rink.x, rink.y, rink.radius + boards / 2, (length * Math.PI) / 12, ((length + 1.01) * Math.PI) / 12);
        context.stroke();
    }
    for (const [reach, width, colour] of [[boards - 2, 5, terrain.cap], [3, strokes.bold, terrain.cliff]] as const) ring(context, colour, width, rink.x, rink.y, rink.radius + reach);
    disc(context, terrain.pack, rink.x, rink.y, rink.radius);
    disc(context, alpha(colours.accent, 0.24), rink.x, rink.y, rink.radius);
    context.save();
    context.clip();
    for (const [x, y, wide] of [[700, 360, 250], [1210, 470, 290], [820, 760, 270]]) for (const size of [1, 0.75, 0.5]) disc(context, alpha(terrain.cap, 0.05), x, y, wide * size, wide * 0.3 * size, -0.35);
    for (let pebble = 0; pebble < 3600; pebble++) disc(context, alpha(random() < 0.6 ? terrain.cap : terrain.water, between(random, 0.1, 0.3)), rink.x + between(random, -440, 440), rink.y + between(random, -440, 440), between(random, 1, 2.2));
    context.strokeStyle = alpha(terrain.cap, 0.14);
    context.lineWidth = strokes.ring;
    context.beginPath();
    for (let track = 0; track < 16; track++) {
        const [x, y, radius, from] = [rink.x + between(random, -420, 420), rink.y + between(random, -420, 420), between(random, 380, 900), random() * Math.PI * 2];
        context.moveTo(x + Math.cos(from) * radius, y + Math.sin(from) * radius);
        context.arc(x, y, radius, from, from + between(random, 0.2, 0.6));
    }
    context.stroke();
    context.restore();
    for (const [inside, strength] of [[5, 0.2], [13, 0.12], [24, 0.06]]) ring(context, alpha(colours.chrome, strength), inside * 2, rink.x, rink.y, rink.radius - inside);
    vignette(context, 0.45);
};

const drawBoard = (context: Paint) => {
    for (const side of [-90, 90]) line(context, colours.chrome, strokes.thin, [[rink.x + side, 0], [rink.x + side, roundTop]]);
    drawShadows(context, [{ x: rink.x - plateWidth / 2 - 6, y: roundTop - 30, width: plateWidth + 12, height: 58, radius: radii.inner }]);
    block(context, terrain.cliff, rink.x - plateWidth / 2 - 6, roundTop - 30, plateWidth + 12, 58, radii.inner);
    block(context, colours.chrome, rink.x - plateWidth / 2, roundTop - 24, plateWidth, 46, radii.small);
};

const drawAiming = (context: CanvasRenderingContext2D, aiming: number) => {
    if (aiming <= 0) return;
    const glow = context.createRadialGradient(rink.x, rink.y, rink.radius - 60, rink.x, rink.y, rink.radius);
    for (const [at, strength] of [[0, 0], [0.5, 0.12], [0.85, 0.4], [1, 0.8]]) glow.addColorStop(at, alpha(colours.accent, strength * aiming));
    context.fillStyle = glow;
    context.beginPath();
    context.arc(rink.x, rink.y, rink.radius, 0, Math.PI * 2);
    context.fill();
};

const drawHouse = (context: CanvasRenderingContext2D, target: Point, isToy: boolean) => {
    const base = context.globalAlpha;
    context.globalAlpha = base * alphas.others;
    if (isToy) drawRings(context, target.x, target.y, rings);
    else for (const [colour, radius] of [[terrain.slate, rings[2]], [terrain.water, rings[2] - 5], [terrain.slate, rings[2] - 8], [terrain.drift, rings[1]], [terrain.capShade, rings[1] - 4], [terrain.tile, rings[0]], [terrain.capShade, 15]] as const) disc(context, colour, target.x, target.y, radius);
    context.strokeStyle = alpha(colours.chrome, alphas.faded);
    context.lineWidth = strokes.thin;
    context.beginPath();
    const [wide, high] = [Math.sqrt(rink.radius ** 2 - (target.y - rink.y) ** 2), Math.sqrt(rink.radius ** 2 - (target.x - rink.x) ** 2)];
    context.moveTo(rink.x - wide, target.y);
    context.lineTo(rink.x + wide, target.y);
    context.moveTo(target.x, rink.y - high);
    context.lineTo(target.x, rink.y + high);
    context.stroke();
    disc(context, colours.warning, target.x, target.y, strokes.bold);
    context.globalAlpha = base;
};

const drawStone = (context: Paint, slot: number, spot: Point, size: number, turn: number, strength: number) => {
    const { colour } = lookOf(slot);
    const at = (reach: number, angle = turn) => [spot.x + Math.cos(angle) * reach * size, spot.y + Math.sin(angle) * reach * size] as const;
    disc(context, terrain.cliff, spot.x, spot.y, puckRadius * size);
    disc(context, terrain.rock, spot.x, spot.y, (puckRadius - 2) * size);
    for (let fleck = 0; fleck < 7; fleck++) disc(context, fleck % 2 ? terrain.capShade : terrain.cliff, ...at(22, turn + fleck * 0.9), 1.5);
    const base = context.globalAlpha;
    context.globalAlpha = base * strength;
    disc(context, colour, spot.x, spot.y, 20 * size);
    line(context, colour, 9 * size, [at(16), at(22)]);
    context.globalAlpha = base;
    disc(context, colours.chrome, spot.x, spot.y, 17 * size);
    drawMarker(context, slot, spot.x, spot.y, (markers.card - 3) * size, strength);
};

const drawTrail = (context: CanvasRenderingContext2D, from: Point, to: Point) => {
    if (apart(from, to) < 2) return;
    const fades = context.createLinearGradient(from.x, from.y, to.x, to.y);
    for (const [at, strength] of [[0, 0], [1, 0.42]]) fades.addColorStop(at, alpha(terrain.cap, strength));
    context.strokeStyle = fades;
    context.lineWidth = puckRadius * 1.5;
    context.lineCap = "butt";
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
};

const plateSides = [[0, 1], [0, -1], [1.2, 0], [-1.2, 0]];
const platesOf = (spots: readonly Point[], scored: readonly number[]): Point[] => {
    const away = puckRadius + sizes.label;
    const taken = [...spots];
    return scored.map((index) => {
        const { x, y } = spots[index];
        const roomAt = (spot: Point) => Math.min(away, ...taken.filter((other) => other !== spots[index]).map((other) => apart(other, spot)));
        const free = plateSides.map(([across, down]) => ({ x: x + across * away, y: y + down * away })).reduce((best, other) => (roomAt(other) > roomAt(best) + 1 ? other : best));
        taken.push(free);
        return free;
    });
};

const drawAim = (context: CanvasRenderingContext2D, from: Point, stop: Point, colour: string, strength: number) => {
    const distance = apart(stop, from);
    const base = context.globalAlpha;
    context.strokeStyle = colour;
    context.lineCap = "round";
    if (distance > touching) {
        context.globalAlpha = base * strength;
        context.setLineDash(dots);
        context.lineWidth = strokes.ring;
        context.beginPath();
        context.moveTo(from.x + ((stop.x - from.x) * puckRadius) / distance, from.y + ((stop.y - from.y) * puckRadius) / distance);
        context.lineTo(stop.x - ((stop.x - from.x) * puckRadius) / distance, stop.y - ((stop.y - from.y) * puckRadius) / distance);
        context.stroke();
        context.setLineDash([]);
    }
    context.globalAlpha = base * strength * alphas.others;
    context.lineWidth = strokes.thin;
    context.beginPath();
    context.arc(stop.x, stop.y, puckRadius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = base;
};

export default {
    id: "slideShot",
    title: "Slide Shot",
    rules: ["Aim where your puck should stop", "The closest to the target score"],
    blurb: "Slide your puck onto the target",
    track: "frost",
    mouse: "point",
    air: "glitter",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        round: 0,
        end: null,
        aims: {},
        shots: null,
        settled: null,
        rest: null,
        gains: null,
        restAt: null,
        nextAt: goAt + firstAfter,
        points: zeros(slots),
        bullseyes: zeros(slots),
        ways: zeros(slots),
    }),

    tick: (game, now, positions, lags, effects) => {
        const end = game.end;
        if (!end || game.restAt !== null) {
            if (game.round < ends && now >= game.nextAt - lead) startEnd(game, effects);
            return;
        }
        if (!game.settled) lock(game, end, now, positions, lags);
        else if (now >= game.settled.at) score(game, end, game.settled, effects);
    },

    view: (game) => ({ endsAt: null, round: game.round, end: game.end, shots: game.shots, rest: game.rest, gains: game.gains, restAt: game.restAt, points: game.points }),

    marks: allHidden,

    control: () => pointing,

    bot: (view, { now, luck }) => {
        const end = view.end;
        if (!end || now >= end.launchAt) return null;
        const turn = luck(`turn ${view.round}`) * Math.PI * 2;
        const off = luck(`off ${view.round}`) ** 1.5 * 160 + Math.max(0, end.lockAt - now) / 40;
        return { x: end.target.x + Math.cos(turn) * off, y: end.target.y + Math.sin(turn) * off };
    },

    draw: (context, view, page) => {
        const now = page.now;
        const you = page.you;
        const { end, gains, restAt } = view;
        const spot = you === undefined ? undefined : page.positions?.[you];
        const isToy = drawBench(context, now, view.round + (end ? ease((now - end.at) / 2600) : 0));
        if (!isToy) drawLayer(context, "slideShot", "hall", paintHall);
        drawAiming(context, end ? Math.min(ease((now - end.at) / fadeFor), 1 - ease((now - end.lockAt) / fadeFor)) : 0);
        const fade = !end ? 0 : Math.min(ease((now - end.at) / fadeFor), restAt === null || view.round === ends ? 1 : ease((restAt + resultFor - lead - now) / fadeFor));
        context.globalAlpha = fade;
        if (end && fade > 0) drawHouse(context, end.target, isToy);
        context.globalAlpha = 1;
        if (isToy) drawSign(context);
        else drawBoard(context);
        drawRound(context, Math.max(view.round, 1), ends, true);
        if (end && fade > 0) {
            context.globalAlpha = fade;
            const places = view.rest ?? (view.shots && now > end.launchAt ? slide(end.starts, view.shots, now - end.launchAt) : end.starts);
            const slots = yoursLast(places, you).map(([slot]) => Number(slot));
            const spots = slots.map((slot) => places[slot]);
            const pulse = now >= end.lockAt && now < end.launchAt ? Math.sin((Math.PI * (now - end.lockAt)) / lockFor) : 0;
            const size = 1 + pulseBy * pulse;
            if (!view.rest && view.shots && now > end.launchAt) {
                const earlier = slide(end.starts, view.shots, now - end.launchAt - trailFor);
                slots.forEach((slot, index) => drawTrail(context, earlier[slot], spots[index]));
            }
            if (gains && restAt !== null) {
                context.globalAlpha = fade * ease((now - restAt) / fadeFor);
                slots.forEach((slot, index) => {
                    if (gains[slot] > 0) drawGlow(context, spots[index].x, spots[index].y, puckRadius * 2.2, colours.good);
                });
                context.globalAlpha = fade;
            }
            drawShadowOf(context, depths.slight, () => traceDiscs(context, spots, puckRadius * size));
            slots.forEach((slot, index) => {
                const from = end.starts[slot];
                drawStone(context, slot, spots[index], size, Math.atan2(rink.y - from.y, rink.x - from.x) + apart(spots[index], from) / 90, slot === you ? 1 : alphas.others);
            });
            const mine = you === undefined ? undefined : end.starts[you];
            const shot = !mine || you === undefined ? null : view.shots ? view.shots[you] : spot ? shotOf(mine, spot) : null;
            const aimed = view.rest ? 0 : 1 - ease((now - end.launchAt) / fadeFor);
            if (mine && shot && you !== undefined && aimed > 0) drawAim(context, mine, stopOf(mine, shot), lookOf(you).colour, aimed);
            if (gains && restAt !== null) {
                context.globalAlpha = fade * ease((now - restAt) / fadeFor);
                const scored = slots.flatMap((slot, index) => (gains[slot] > 0 ? [index] : []));
                for (const [place, { x, y }] of platesOf(spots, scored).entries()) drawPlate(context, `+${gains[slots[scored[place]]]}`, x, y, sizes.label, colours.goodTonal);
                context.globalAlpha = fade;
                const cards = slots
                    .filter((slot) => slot in gains)
                    .sort((first, second) => farFrom(end.target, places[first]) - farFrom(end.target, places[second]))
                    .map((slot) => ({ slot, value: `+${gains[slot]}`, scored: gains[slot] > 0, since: restAt }));
                context.save();
                context.translate(0, (end.target.y > rink.y ? cardsHigh : cardsTop) - cardsTop);
                drawResultCards(context, cards, page);
                context.restore();
            }
            context.globalAlpha = 1;
        }
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === ends && game.restAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Bullseye",
        lines: ["Stopped it on a coin", "Ice in their veins"],
        lowest: false,
        entries: game.slots.filter((slot) => game.bullseyes[slot] > 0).map((slot) => ({ slot, value: game.bullseyes[slot], text: countText(game.bullseyes[slot], "Bullseye") })),
    }),
} satisfies MiniGame<SlideShotGame, SlideShotView>;

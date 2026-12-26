import type { DrawPage, Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random, Wall, BySlot } from "../Contract.ts";
import { endRound, lead, zeros, roundBreak } from "../Rounds.ts";
import { apart, clamp, smooth } from "../Geometry.ts";
import { hostLag, mostBehind } from "../Lag.ts";
import { traceSoft } from "../Outline.ts";
import { between, pick, seeded } from "../Random.ts";
import { bump, dashFactor, runnerRadius, shoveStun } from "../Runner.ts";
import { aloft, beam, block, bulbs, disc, dust, house, lamp, line, nightfall, oak, type Paint, shadow, shape, tuft, vignette, flood } from "../Scenery.ts";
import { both, drawTeamBanner, drawTeams, squads, type Team } from "../Teams.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countFrom, countText, cueTop, drawCountdown, drawGlow, drawLayer, drawPop, drawProgressRing, drawShadows, drawSoon, drawText, ease, fadeFor, gap, isWatching, middle, named, noticeLog, phaseOf, revealFor, sizes, strokes, terrain, textWidth, toldAhead } from "../Theme.ts";
import { drawHarbour, goalToy, harbourMood, layHarbour, scoreToy } from "../Toy/Places/GoldenGoal.ts";
import { drawToyLayer, hasToys } from "../Toy/Toys.ts";

export type Mouths = readonly [blue: number, amber: number];

export interface Leg extends Point {
    speedX: number;
    speedY: number;
    at: number;
    into?: Team;
}

export interface Goal {
    team: Team;
    by: number | null;
    golden: boolean;
    at: number;
    y: number;
}

interface Ball {
    leg: Leg;
    goal: Goal | null;
}

interface JudgedBall extends Ball {
    touched: [blue: number | null, amber: number | null];
    judgedTo: number;
    kickedAt: number;
}

interface GoldenGoalView {
    endsAt: number;
    round: number;
    goAt: number;
    endedAt: number | null;
    teams: [blue: number[], amber: number[]];
    mouths: Mouths;
    score: [blue: number, amber: number];
    balls: Ball[];
    goal: Goal | null;
    starts: { [slot: number]: Point };
    points: BySlot;
    seen: Lags;
}

export interface GoldenGoalGame extends MiniGameState, Omit<GoldenGoalView, "endsAt"> {
    random: Random;
    starts: { [slot: number]: Point };
    balls: JudgedBall[];
    trails: { [slot: number]: Trail | undefined };
    knocked: { [slot: number]: number | undefined };
    pauses: { [pair: string]: number | undefined };
    scored: BySlot;
    told: boolean;
    outnumbered: BySlot;
    together: { [pair: string]: number | undefined };
}

export const rounds = 6;
export const roundFor = 14000;
export const goldenFor = 5000;

export const dropAfter = 1500;
export const twoFrom = 8;
export const secondAfter = 3000;

export const pitch = { left: 162, right: 1758, top: 168, bottom: 912 };
export const mouth = 300;

export const cut = 140;
export const ballRadius = 24;

const discRadius = 28;
export const touchReach = discRadius + ballRadius;
export const speed = 760;
export const ballMost = 1750;
export const shoveWith = 1400;

const friction = 1;
const sideKeeps = 0.8;

const quicker = 0.2;
const springs = 0.3;

const keepsAside = 0.3;
const dragsAside = 0.8;

interface Side extends Point {
    inX: number;
    inY: number;
    goal?: Team;
}
const slant = Math.SQRT1_2;
const sides: Side[] = [
    { x: pitch.left, y: middle.y, inX: 1, inY: 0, goal: 0 },
    { x: pitch.right, y: middle.y, inX: -1, inY: 0, goal: 1 },
    { x: middle.x, y: pitch.top, inX: 0, inY: 1 },
    { x: middle.x, y: pitch.bottom, inX: 0, inY: -1 },
    { x: pitch.left, y: pitch.top + cut, inX: slant, inY: slant },
    { x: pitch.left, y: pitch.bottom - cut, inX: slant, inY: -slant },
    { x: pitch.right, y: pitch.top + cut, inX: -slant, inY: slant },
    { x: pitch.right, y: pitch.bottom - cut, inX: -slant, inY: -slant },
];

const insideBy = (side: Side, spot: Point) => (spot.x - side.x) * side.inX + (spot.y - side.y) * side.inY - ballRadius;
const inMouth = (side: Side, y: number, mouths: Mouths) => side.goal !== undefined && Math.abs(y - middle.y) < mouths[side.goal] / 2;

const posts = [[0, -1], [0, 1], [1, -1], [1, 1]] as const;
const toPost = (spot: Point, mouths: Mouths, [team, way]: (typeof posts)[number]): Point => ({ x: (team ? pitch.right : pitch.left) - spot.x, y: middle.y + (way * mouths[team]) / 2 - spot.y });

const rolled = (leg: Leg, time: number): Leg => {
    const left = Math.exp((-friction * Math.max(0, time - leg.at)) / 1000);
    return { x: leg.x + (leg.speedX * (1 - left)) / friction, y: leg.y + (leg.speedY * (1 - left)) / friction, speedX: leg.speedX * left, speedY: leg.speedY * left, at: time };
};

const nextOf = (leg: Leg, mouths: Mouths): Leg | null => {
    const pace = Math.hypot(leg.speedX, leg.speedY);
    if (pace < 1) return null;
    const [alongX, alongY] = [leg.speedX / pace, leg.speedY / pace];
    let far = pace / friction;
    let met: { inX: number; inY: number; into?: Team } | null = null;
    for (const side of sides) {
        const closing = -(alongX * side.inX + alongY * side.inY);
        if (closing < 1e-9) continue;
        const reach = Math.max(0, insideBy(side, leg) / closing);
        if (!inMouth(side, leg.y + alongY * reach, mouths)) {
            if (reach < far) [far, met] = [reach, side];
            continue;
        }
        const through = Math.max(0, (insideBy(side, leg) + ballRadius * 2) / closing);
        if (through < far) [far, met] = [through, { inX: 0, inY: 0, into: side.goal }];
    }
    for (const post of posts) {
        const to = toPost(leg, mouths, post);
        const along = to.x * alongX + to.y * alongY;
        const aside = to.x ** 2 + to.y ** 2 - along ** 2;
        if (along <= 0 || aside >= ballRadius ** 2) continue;
        const reach = Math.max(0, along - Math.sqrt(ballRadius ** 2 - aside));
        if (reach < far) [far, met] = [reach, { inX: (alongX * reach - to.x) / ballRadius, inY: (alongY * reach - to.y) / ballRadius }];
    }
    if (!met) return null;
    const left = 1 - (far * friction) / pace;
    if (left <= 0) return null;
    const [speedX, speedY] = [leg.speedX * left, leg.speedY * left];
    const back = (1 + sideKeeps) * (speedX * met.inX + speedY * met.inY);
    return { x: leg.x + alongX * far, y: leg.y + alongY * far, speedX: speedX - back * met.inX, speedY: speedY - back * met.inY, at: leg.at - (Math.log(left) * 1000) / friction, into: met.into };
};

export const ballAt = (leg: Leg, mouths: Mouths, time: number): Leg => {
    let last = leg;
    while (last.into === undefined) {
        const next = nextOf(last, mouths);
        if (!next || next.at > time) return rolled(last, time);
        last = next;
    }
    return last;
};

const inLines = (spot: Point, mouths: Mouths): Point => {
    let { x, y } = spot;
    for (let pass = 0; pass < 2; pass++) {
        for (const side of sides) {
            const out = -insideBy(side, { x, y });
            if (out <= 0 || inMouth(side, y, mouths)) continue;
            x += side.inX * out;
            y += side.inY * out;
        }
        for (const post of posts) {
            const to = toPost({ x, y }, mouths, post);
            const apart = Math.hypot(to.x, to.y);
            if (apart >= ballRadius || apart === 0) continue;
            x -= to.x * (ballRadius / apart - 1);
            y -= to.y * (ballRadius / apart - 1);
        }
    }
    return { x, y };
};

interface Mover extends Point {
    speedX: number;
    speedY: number;
}

export const kicked = (ball: Leg, movers: readonly Mover[], mouths: Mouths): Leg => {
    const touching = movers.filter((mover) => apart(ball, mover) < touchReach);
    if (!touching.length) return ball;
    const sent = touching.map((mover) => {
        const off = apart(ball, mover);
        const pace = Math.hypot(mover.speedX, mover.speedY);
        const [awayX, awayY] = off > 0.5 ? [(ball.x - mover.x) / off, (ball.y - mover.y) / off] : pace > 0 ? [mover.speedX / pace, mover.speedY / pace] : [0, -1];
        const own = mover.speedX * awayX + mover.speedY * awayY;
        const closing = own - ball.speedX * awayX - ball.speedY * awayY;
        const out = { x: awayX * (touchReach - off), y: awayY * (touchReach - off), pace };
        if (closing <= 0) return { ...out, speedX: ball.speedX, speedY: ball.speedY };
        const along = own + Math.max(own * quicker, closing * springs);
        const aside = (ball.speedY * awayX - ball.speedX * awayY) * keepsAside + (mover.speedY * awayX - mover.speedX * awayY) * dragsAside;
        return { ...out, speedX: awayX * along - awayY * aside, speedY: awayY * along + awayX * aside };
    });
    const sum = (valueOf: (each: (typeof sent)[number]) => number) => sent.reduce((total, each) => total + valueOf(each), 0);
    let { x, y } = inLines({ x: ball.x + sum((each) => each.x), y: ball.y + sum((each) => each.y) }, mouths);
    let [speedX, speedY] = [sum((each) => each.speedX) / sent.length, sum((each) => each.speedY) / sent.length];
    const clear = (spot: Point, slack: number) => movers.every((mover) => apart(spot, mover) >= touchReach - slack);
    if (!clear({ x, y }, 3)) {
        const round = Array.from({ length: 72 }, (_, step) => (step * Math.PI) / 36);
        const free = touching.flatMap((mover) => round.map((angle) => ({ x: mover.x + Math.cos(angle) * touchReach, y: mover.y + Math.sin(angle) * touchReach }))).filter((spot) => {
            const kept = inLines(spot, mouths);
            return clear(spot, 0.01) && apart(kept, spot) < 0.01;
        });
        const farFrom = (spot: Point) => apart(spot, ball);
        const out = free.reduce<Point | null>((nearest, spot) => (!nearest || farFrom(spot) < farFrom(nearest) ? spot : nearest), null);
        if (out) {
            const [far, pace] = [farFrom(out) || 1, Math.max(...sent.map((each) => each.pace)) * 0.8];
            ({ x, y } = out);
            speedX = ((x - ball.x) / far) * pace + speedX * 0.3;
            speedY = ((y - ball.y) / far) * pace + speedY * 0.3;
        }
    }
    const held = Math.min(1, ballMost / (Math.hypot(speedX, speedY) || 1));
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, speedX: Math.round(speedX * held) + 0, speedY: Math.round(speedY * held) + 0, at: ball.at };
};

type Trail = (Point & { at: number })[];
const paceWindow = 40;
const runMost = 80;
const trailTo = (trail: Trail, spot: Point, at: number): Trail => {
    const last = trail.at(-1);
    const kept = last && apart(spot, last) > runMost ? [] : trail;
    return [...kept, { x: spot.x, y: spot.y, at }].filter((_, place, all) => place >= all.length - 2 || all[place + 1].at > at - paceWindow);
};

const moverOf = (trail: Trail, dashing = false): Mover => {
    const [first, last] = [trail[0], trail.at(-1)!];
    const seconds = (last.at - first.at) / 1000;
    const [speedX, speedY] = seconds > 0 ? [(last.x - first.x) / seconds, (last.y - first.y) / seconds] : [0, 0];
    const pace = Math.hypot(speedX, speedY);
    const factor = dashing && pace > 0 ? (speed * dashFactor) / pace : 1;
    return { x: last.x, y: last.y, speedX: speedX * factor, speedY: speedY * factor };
};

interface Player {
    slot: number;
    trail: Trail;
    dashing?: boolean;
}
const rollOn = (leg: Leg, mouths: Mouths, from: number, until: number, players: readonly Player[], touched: (slots: readonly number[], before: Leg, after: Leg) => void = () => {}): Leg => {
    const runs = players.map(({ slot, trail, dashing }) => ({ slot, before: trail.at(-2) ?? trail[0], mover: moverOf(trail, dashing) }));
    const steps = Math.ceil((until - from) / 4);
    for (let step = 1; step <= steps; step++) {
        const [share, time] = [step / steps, from + ((until - from) * step) / steps];
        const ball = ballAt(leg, mouths, time);
        if (ball.into !== undefined) return leg;
        const near = runs.map(({ slot, before, mover }) => ({ ...mover, slot, x: before.x + (mover.x - before.x) * share, y: before.y + (mover.y - before.y) * share }));
        const by = near.filter((mover) => apart(ball, mover) < touchReach).map((mover) => mover.slot);
        if (!by.length) continue;
        leg = { ...kicked(ball, near, mouths), at: Math.round(time) };
        touched(by, ball, leg);
    }
    return leg;
};

const apron = discRadius + runnerRadius;
const yard = { left: pitch.left - apron, right: pitch.right + apron, top: pitch.top - apron, bottom: pitch.bottom + apron };
const netDeep = 66;

const bedRadius = (cut + apron * 2) * slant - apron;
const beds = [yard.left, yard.right].flatMap((x) => [yard.top, yard.bottom].map((y) => ({ x, y, radius: bedRadius })));
const wallsOf = (mouths: Mouths): Wall[] => [
    { x: 0, y: 0, width: boardWidth, height: yard.top },
    { x: 0, y: yard.bottom, width: boardWidth, height: boardHeight },
    ...beds,
    ...both.flatMap((team) => {
        const [side, back, net] = team ? [yard.right, pitch.right + netDeep, pitch.right] : [0, 0, pitch.left - netDeep];
        const [top, bottom] = [middle.y - mouths[team] / 2, middle.y + mouths[team] / 2];
        return [
            { x: side, y: 0, width: yard.left, height: top },
            { x: side, y: bottom, width: yard.left, height: boardHeight },
            { x: back, y: 0, width: pitch.left - netDeep, height: boardHeight },
            { x: net, y: top - 6, width: netDeep, height: 6 },
            { x: net, y: bottom, width: netDeep, height: 6 },
        ];
    }),
];

const startFar = 400;
const startsOf = (slots: readonly number[], teams: GoldenGoalView["teams"]) =>
    Object.fromEntries([
        ...slots.map((slot, place) => [slot, { x: middle.x + (place - slots.length / 2) * 60, y: pitch.top - runnerRadius }]),
        ...both.flatMap((team) =>
            teams[team].map((slot, place) => {
                const angle = (place - (teams[team].length - 1) / 2) * 0.56;
                return [slot, { x: Math.round(middle.x + (team ? 1 : -1) * Math.cos(angle) * startFar), y: Math.round(middle.y + Math.sin(angle) * startFar) }];
            }),
        ),
    ]) as { [slot: number]: Point };

const newTeams = (game: GoldenGoalGame) => {
    drawTeams(game);
    const narrowed = (team: Team) => (game.teams[team].length ? Math.min(1, game.teams[team].length / game.teams[1 - team].length) : 1);
    game.mouths = [Math.round(mouth * narrowed(0)), Math.round(mouth * narrowed(1))];
    game.starts = startsOf(game.slots, game.teams);
};

const resting = (at: number): Leg => ({ ...middle, speedX: 0, speedY: 0, at });
export const newBall = (at: number, goal: Goal | null = null): JudgedBall => ({ leg: resting(at), goal, touched: [null, null], judgedTo: at, kickedAt: 0 });

const nextRound = (game: GoldenGoalGame, effects: Effect[]) => {
    const goAt = game.endedAt! + roundBreak;
    Object.assign(game, { round: game.round + 1, goAt, endedAt: null, score: [0, 0], balls: [newBall(goAt)], goal: null, knocked: {}, told: false });
    newTeams(game);
    for (const slot of game.slots) effects.push({ slot, kind: "snap", ...game.starts[slot] });
    effects.push({ kind: "note", text: `Started Round ${game.round}` });
};

const dead = ({ leg, goal }: Ball) => goal !== null && goal.at >= leg.at;

const scoreGoal = (game: GoldenGoalGame, ball: JudgedBall, leg: Leg, effects: Effect[]) => {
    const team: Team = leg.into ? 0 : 1;
    const golden = leg.at >= game.goAt + roundFor - goldenFor;
    const worth = golden ? 2 : 1;
    const here = game.teams[team].filter((slot) => game.slots.includes(slot) && !game.away?.has(slot));
    const by = here.find((slot) => slot === ball.touched[team]) ?? null;
    for (const slot of here) game.points[slot] += slot === by ? worth * 2 : worth;
    if (by !== null) game.scored[by] += 1;
    game.score[team] += worth;
    game.goal = ball.goal = { team, by, golden, at: Math.round(leg.at), y: Math.round(leg.y) };
    effects.push({ kind: "sound", name: "goal" });
};

const judgeMost = 100;
const lateOf = (positions: Positions, lags: Lags) => mostBehind(lags, Object.keys(positions).map(Number), judgeMost);

const judge = (game: GoldenGoalGame, ball: JudgedBall, positions: Positions, until: number, effects: Effect[]) => {
    if (until <= ball.judgedTo) return;
    const players = game.teams.flat().flatMap((slot) => (positions[slot] ? [{ slot, trail: game.trails[slot]!, dashing: positions[slot].dashing }] : []));
    ball.leg = rollOn(ball.leg, game.mouths, ball.judgedTo, until, players, (slots, before, after) => {
        for (const team of both) ball.touched[team] = slots.findLast((slot) => game.teams[team].includes(slot)) ?? ball.touched[team];
        if (Math.hypot(after.speedX - before.speedX, after.speedY - before.speedY) < 250 || after.at < ball.kickedAt + 120) return;
        ball.kickedAt = after.at;
        effects.push({ kind: "sound", name: "kick" });
    });
    ball.judgedTo = until;
    const leg = ballAt(ball.leg, game.mouths, until);
    if (leg.into !== undefined) scoreGoal(game, ball, leg, effects);
};

const traceLines = (context: Paint, out: number) => {
    const [left, right, top, bottom, off] = [pitch.left - out, pitch.right + out, pitch.top - out, pitch.bottom + out, cut + out * (2 - Math.SQRT2)];
    context.beginPath();
    traceSoft(context, [[left + off, top], [right - off, top], [right, top + off], [right, bottom - off], [right - off, bottom], [left + off, bottom], [left, bottom - off], [left, top + off]], 24);
};

const fans = (() => {
    const random = seeded(53);
    const rows = [
        ...[92, 110].map((y) => ({ from: [140, y], to: [1780, y] })),
        ...[978, 998, 1018].map((y) => ({ from: [140, y], to: [1780, y] })),
        ...[24, 50].flatMap((x) => [x, boardWidth - x].map((across) => ({ from: [across, 330], to: [across, 770] }))),
    ];
    return rows
        .flatMap(({ from, to }, row) => {
            const count = Math.floor(Math.hypot(to[0] - from[0], to[1] - from[1]) / 27);
            return Array.from({ length: count }, (_, place) => {
                const share = (place + (row % 2) / 2) / count;
                return { x: from[0] + (to[0] - from[0]) * share + between(random, -5, 5), y: from[1] + (to[1] - from[1]) * share + between(random, -3, 3), chance: random(), here: random() < 0.86 };
            });
        })
        .filter(({ x, y, here }) => here && (y > 500 || Math.abs(x - middle.x) > 350))
        .sort((one, other) => one.y - other.y);
})();

const coats = [terrain.slate, terrain.tile, terrain.cliff, terrain.moss, terrain.timber, terrain.ruin, terrain.trunk];
const hairs = [terrain.timber, terrain.trunk, colours.chrome, terrain.thatch];
const paintFan = (context: Paint, x: number, y: number, chance: number) => {
    disc(context, terrain.shadow, x + 2, y + 9, 11, 6);
    disc(context, coats[Math.floor(chance * 97) % coats.length], x, y + 4, 9.5, 8.5);
    disc(context, terrain.thatch, x, y - 6, 5.6);
    disc(context, hairs[Math.floor(chance * 61) % hairs.length], x, y - 8, 5.8, 4.4);
};

const paintDugout = (context: Paint, x: number, colour: string) => {
    block(context, terrain.shade, x - 84, 78, 168, 42, 8);
    block(context, terrain.plank, x - 74, 108, 148, 6, 2);
    for (let seat = 0; seat < 5; seat++) paintFan(context, x - 58 + seat * 29, 102, (seat * 0.37 + x / 900) % 1);
    block(context, alpha(terrain.drift, 0.28), x - 84, 78, 168, 14, 6);
    block(context, alpha(colour, 0.7), x - 84, 76, 168, 4, 2);
};

const paintMast = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 14);
    shape(context, terrain.crag, [[x - 5, y], [x - 2.5, y - 112], [x + 2.5, y - 112], [x + 5, y]]);
    beam(context, terrain.cap, 0.16, [x, y - 124], [x + (middle.x - x) * 0.62, y - 124 + (middle.y - y + 124) * 0.62], 50, 620);
    drawGlow(context, x, y - 124, 58, terrain.cap);
    block(context, colours.chrome, x - 30, y - 140, 60, 32, 5);
    for (const across of [-18, 0, 18]) for (const up of [131, 117]) disc(context, terrain.cap, x + across, y - up, 5.5);
};

const paintVillage = (context: Paint) => {
    const random = seeded(61);
    flood(context, terrain.canopy);
    for (let patch = 0; patch < 60; patch++) disc(context, alpha(pick(random, [terrain.grass, terrain.thicket, terrain.moss]), 0.4), random() * boardWidth, random() * boardHeight, between(random, 50, 150), between(random, 20, 50));
    block(context, terrain.floor, -20, 72, boardWidth + 40, boardHeight, 0);
    for (let pebble = 0; pebble < 900; pebble++) disc(context, alpha(random() < 0.5 ? terrain.slab : terrain.timber, 0.3), random() * boardWidth, between(random, 76, boardHeight), between(random, 1, 3));
    for (const [x, size, wall, roof] of [[60, 1.5, terrain.plaster, terrain.tile], [178, 1.2, terrain.ruin, terrain.slate], [300, 1.5, terrain.sail, terrain.trunk], [420, 1.3, terrain.plaster, terrain.slate], [548, 1.5, terrain.ruin, terrain.tile], [1372, 1.5, terrain.plaster, terrain.trunk], [1500, 1.25, terrain.sail, terrain.tile], [1622, 1.5, terrain.ruin, terrain.slate], [1746, 1.3, terrain.plaster, terrain.tile], [1868, 1.5, terrain.sail, terrain.slate]] as const) house(context, x, 78, size, wall, roof, true);
    for (const [x, y, size] of [[118, 80, 1.1], [240, 82, 0.9], [484, 80, 1], [1436, 80, 1], [1560, 82, 0.9], [1684, 80, 1.1]]) oak(context, x, y, size);
    for (const x of [44, boardWidth - 44]) {
        oak(context, x + 18, 200, 1.4);
        house(context, x, 262, 1.5, terrain.plaster, x < 100 ? terrain.slate : terrain.tile, true);
        oak(context, x - 16, 306, 1.1);
        house(context, x, 850, 1.5, terrain.sail, x < 100 ? terrain.tile : terrain.trunk, true);
        oak(context, x + 20, 924, 1.4);
        oak(context, x - 18, 1000, 1.5);
    }
    for (const fan of fans) paintFan(context, fan.x, fan.y, fan.chance);
    nightfall(context, 0.22, 0.18);
    for (const x of [44, boardWidth - 44]) {
        for (const y of [238, 826]) drawGlow(context, x, y, 96, colours.warning);
        for (const y of [372, 752]) lamp(context, x < 100 ? 12 : boardWidth - 12, y, 46);
    }
    for (const [from, to] of [[130, 560], [1360, 1790]]) for (let span = 0; span < 3; span++) bulbs(context, [from + (span * (to - from)) / 3, 74], [from + ((span + 1) * (to - from)) / 3, 74], 12, 8);
    for (const x of [640, 1280]) paintDugout(context, x, x < middle.x ? colours.accent : colours.warning);
    block(context, terrain.thicket, yard.left, yard.top, yard.right - yard.left, yard.bottom - yard.top, 0);
    for (let blade = 0; blade < 420; blade++) tuft(context, alpha(terrain.crown, 0.9), between(random, yard.left, yard.right), random() < 0.5 ? between(random, yard.top + 12, pitch.top + 6) : between(random, pitch.bottom + 6, yard.bottom + 2), between(random, 0.4, 0.7));
    context.save();
    traceLines(context, 0);
    context.clip();
    const stripes = 14;
    const wide = (pitch.right - pitch.left) / stripes;
    for (let stripe = 0; stripe < stripes; stripe++) block(context, stripe % 2 ? terrain.grass : terrain.crown, pitch.left + stripe * wide, pitch.top, wide + 1, pitch.bottom - pitch.top, 0);
    for (let mark = 0; mark < 1500; mark++) {
        const [x, y] = [between(random, pitch.left, pitch.right), between(random, pitch.top, pitch.bottom)];
        line(context, alpha(random() < 0.5 ? terrain.thicket : terrain.meadow, 0.4), 1.5, [[x, y], [x + between(random, -2, 2), y - between(random, 5, 11)]]);
    }
    for (const [x, reach] of [[pitch.left + 10, 1], [pitch.right - 10, 1], [middle.x, 0.6]]) for (let patch = 0; patch < 26; patch++) disc(context, alpha(terrain.lane, 0.1), x + between(random, -70, 70) * reach, middle.y + between(random, -130, 130) * reach, between(random, 14, 44), between(random, 10, 30));
    for (const x of [pitch.left + 120, pitch.right - 120]) for (const y of [pitch.top + 60, pitch.bottom - 60]) {
        const pool = context.createRadialGradient(x, y, 40, x, y, 900);
        pool.addColorStop(0, alpha(terrain.leaf, 0.3));
        pool.addColorStop(1, alpha(terrain.leaf, 0));
        context.fillStyle = pool;
        context.fillRect(pitch.left, pitch.top, pitch.right - pitch.left, pitch.bottom - pitch.top);
    }
    context.fillStyle = alpha(colours.chrome, 0.2);
    context.fillRect(pitch.left, pitch.top, pitch.right - pitch.left, pitch.bottom - pitch.top);
    context.strokeStyle = alpha(terrain.cap, 0.42);
    context.lineWidth = strokes.ring;
    context.beginPath();
    context.moveTo(middle.x, pitch.top);
    context.lineTo(middle.x, pitch.bottom);
    context.moveTo(middle.x + 118, middle.y);
    context.arc(middle.x, middle.y, 118, 0, Math.PI * 2);
    for (const way of [1, -1]) {
        const goalLine = middle.x - way * (middle.x - pitch.left);
        context.roundRect(Math.min(goalLine, goalLine + way * 236), middle.y - 262, 236, 524, 16);
        context.roundRect(Math.min(goalLine, goalLine + way * 96), middle.y - 196, 96, 392, 12);
        context.moveTo(goalLine + way * 236, middle.y - 74);
        context.quadraticCurveTo(goalLine + way * 292, middle.y, goalLine + way * 236, middle.y + 74);
    }
    context.stroke();
    disc(context, alpha(terrain.cap, 0.6), middle.x, middle.y, 8);
    context.restore();
    context.lineJoin = "round";
    for (const [drop, colour, width] of [[6, terrain.shadow, 10], [3, terrain.rock, 8], [0, terrain.cap, 7]] as const) {
        context.save();
        context.translate(0, drop);
        traceLines(context, 3.5);
        context.strokeStyle = colour;
        context.lineWidth = width;
        context.stroke();
        context.restore();
    }
    for (const bed of beds) {
        context.save();
        context.beginPath();
        context.rect(yard.left, yard.top, yard.right - yard.left, yard.bottom - yard.top);
        context.clip();
        disc(context, terrain.shadow, bed.x + 4, bed.y + 6, bed.radius + 2);
        disc(context, terrain.crag, bed.x, bed.y, bed.radius);
        disc(context, terrain.timber, bed.x, bed.y, bed.radius - 9);
        for (let leaf = 0; leaf < 90; leaf++) {
            const [angle, far] = [random() * Math.PI * 2, Math.sqrt(random()) * (bed.radius - 18)];
            const [x, y] = [bed.x + Math.cos(angle) * far, bed.y + Math.sin(angle) * far];
            disc(context, pick(random, [terrain.crown, terrain.frond, terrain.moss]), x, y, between(random, 6, 12), between(random, 4, 8));
            if (random() < 0.4) disc(context, pick(random, [terrain.bloom, terrain.sail, terrain.gold]), x, y - 3, between(random, 2, 3.4));
        }
        for (let cobble = 0; cobble < 40; cobble++) disc(context, pick(random, [terrain.rock, terrain.slab]), bed.x + Math.cos((cobble * Math.PI) / 20) * (bed.radius - 5), bed.y + Math.sin((cobble * Math.PI) / 20) * (bed.radius - 5), 7.5, 4.6, (cobble * Math.PI) / 20 + Math.PI / 2);
        context.restore();
    }
    for (const y of [yard.top - 4, yard.bottom + 4]) {
        line(context, terrain.shadow, 6, [[yard.left, y + 5], [yard.right, y + 5]], "butt");
        line(context, terrain.plank, 5, [[yard.left - 4, y], [yard.right + 4, y]], "butt");
        for (let post = yard.left; post <= yard.right; post += 52.625) block(context, terrain.thatch, post - 3, y - 9, 6, 16, 2);
    }
    for (const x of [yard.left - 4, yard.right + 4]) for (const [from, to] of [[yard.top, middle.y - 170], [middle.y + 170, yard.bottom]]) {
        line(context, terrain.plank, 5, [[x, from - 4], [x, to]], "butt");
        for (let post = from; post <= to; post += (to - from) / 5) block(context, terrain.thatch, x - 3, post - 8, 6, 14, 2);
    }
    for (const x of [yard.left - 18, yard.right + 18]) for (const y of [yard.top + 92, yard.bottom + 6]) paintMast(context, x, y);
    vignette(context, 0.22);
};

const joyOf = (view: GoldenGoalView, team: Team, now: number): number => {
    const age = view.goal?.team === team ? now - view.goal.at : -1;
    return age >= 0 && age < 2400 ? Math.sin((Math.PI * age) / 2400) : 0;
};

const drawScarves = (context: Paint, view: GoldenGoalView, now: number) => {
    for (const team of both) {
        const joy = joyOf(view, team, now);
        const waved = phaseOf(`scarves ${team}`, 1 / (330 - joy * 190), now);
        for (const [colour, width] of [[alpha(colours.chrome, 0.5), 6], [alpha(squads[team].colour, 0.62), 4]] as const) {
            context.beginPath();
            for (const { x, y, chance } of fans) {
                if ((x < middle.x ? 0 : 1) !== team || chance > 0.42 + joy * 0.4) continue;
                const swing = Math.sin(waved + chance * 40) * (3 + joy * 4);
                const up = y - 15 - joy * 5;
                context.moveTo(x - 12 + swing, up + swing * 0.4);
                context.quadraticCurveTo(x + swing * 1.4, up + 5, x + 12 + swing, up - swing * 0.4);
            }
            context.lineCap = "round";
            context.lineWidth = width;
            context.strokeStyle = colour;
            context.stroke();
        }
    }
};

const drawFlags = (context: Paint, now: number) => {
    for (const bed of beds) {
        const { colour } = squads[bed.x < middle.x ? 0 : 1];
        const [x, y] = [bed.x + (bed.x < middle.x ? 40 : -40), bed.y + (bed.y < middle.y ? 62 : -22)];
        const wave = (along: number) => Math.sin(now / 210 + bed.y - along * 2.4) * 4 * along;
        shadow(context, x, y, 6);
        line(context, terrain.thatch, 4, [[x, y], [x, y - 58]]);
        shape(context, colour, [[x, y - 58], [x + 18, y - 54 + wave(0.5)], [x + 38, y - 45 + wave(1)], [x + 18, y - 37 + wave(0.5)], [x, y - 34]]);
    }
};

const drawScoreboard = (context: Paint, view: GoldenGoalView, golden: boolean, now: number) => {
    const [left, top, width, high] = [middle.x - 146, 74, 292, 48];
    if (!scoreToy(context, golden, now)) {
        for (const post of [left + 30, left + width - 42]) block(context, terrain.timber, post, top - 20, 12, high + 26);
        drawShadows(context, [{ x: left - 5, y: top - 5, width: width + 10, height: high + 10, radius: 10 }]);
        block(context, golden ? colours.warning : terrain.timber, left - 5, top - 5, width + 10, high + 10, 10);
        block(context, colours.chrome, left, top, width, high, 7);
    }
    for (const team of both) {
        const x = team ? left + width - 62 : left + 6;
        const age = view.goal?.team === team ? now - view.goal.at : Infinity;
        block(context, squads[team].tint, x, top + 6, 56, high - 12, 5);
        if (age >= 0 && age < 900) block(context, alpha(squads[team].colour, 0.8 * (1 - age / 900)), x, top + 6, 56, high - 12, 5);
        drawText(context, String(view.score[team]), x + 28, top + high / 2, { size: sizes.heading, weight: 700, colour: squads[team].colour, align: "center" });
    }
    drawText(context, golden ? "Golden" : `Round ${view.round} of ${rounds}`, middle.x, top + high / 2, { size: sizes.label, weight: 700, colour: golden ? colours.text : colours.textSoft, align: "center" });
    noticeLog.lit.push({ x: left - 5, y: top - 5, width: width + 10, height: high + 10, radius: 10, share: 1 });
};

const drawGoal = (context: Paint, view: GoldenGoalView, team: Team, glow: number, now: number) => {
    const { colour } = squads[team];
    const way = team ? 1 : -1;
    const goalLine = team ? pitch.right : pitch.left;
    const half = view.mouths[team] / 2;
    if (glow) {
        context.globalAlpha = glow * (0.75 + 0.25 * Math.sin(now / 160));
        for (const radius of [330, 190]) drawGlow(context, goalLine + way * 20, middle.y, radius, colours.warning);
        context.globalAlpha = 1;
    }
    if (goalToy(context, team, colour, goalLine, half, netDeep, mouth)) return;
    block(context, alpha(colours.chrome, 0.45), Math.min(goalLine, goalLine + way * netDeep), middle.y - half, netDeep, half * 2, 0);
    block(context, alpha(colour, 0.2), Math.min(goalLine, goalLine + way * netDeep), middle.y - half, netDeep, half * 2, 0);
    block(context, terrain.thicket, team ? goalLine - 1 : goalLine - 8, middle.y - half, 9, half * 2, 0);
    block(context, alpha(terrain.cap, 0.5), team ? goalLine : goalLine - 4, middle.y - half, 4, half * 2, 0);
    for (const side of [-1, 1]) {
        const y = middle.y + side * (half + 3);
        block(context, colour, Math.min(goalLine, goalLine + way * netDeep), y - 3, netDeep, 6, 3);
        disc(context, terrain.shadow, goalLine + way * 4 + 2, y + side * 3 + 4, 10);
        disc(context, terrain.cap, goalLine + way * 4, y + side * 3, 9);
        disc(context, colour, goalLine + way * 4, y + side * 3, 5);
    }
};

const drawNet = (context: Paint, view: GoldenGoalView, team: Team, now: number) => {
    const way = team ? 1 : -1;
    const goalLine = team ? pitch.right : pitch.left;
    const half = view.mouths[team] / 2;
    const hit = view.goal && view.goal.team !== team ? now - view.goal.at - 60 : -1;
    const push = hit >= 0 && hit < 900 ? 20 * Math.sin(Math.min(1, hit / 110) * (Math.PI / 2)) * Math.exp(-hit / 260) * Math.cos(Math.max(0, hit - 110) / 90) : 0;
    const netAt = (deep: number, y: number): [number, number] => [goalLine + way * (deep + push * (deep / netDeep) * Math.exp(-(((y - (view.goal?.y ?? 0)) / 44) ** 2))), y];
    context.beginPath();
    for (let deep = 11; deep <= netDeep; deep += 11) for (let step = 0; step <= 24; step++) {
        const [x, y] = netAt(deep, middle.y - half + (step * half) / 12);
        if (step) context.lineTo(x, y);
        else context.moveTo(x, y);
    }
    const threads = Math.round((half * 2) / 13);
    for (let thread = 1; thread < threads; thread++) for (const deep of [0, netDeep / 2, netDeep]) {
        const [x, y] = netAt(deep, middle.y - half + (thread * half * 2) / threads);
        if (deep) context.lineTo(x, y);
        else context.moveTo(x, y);
    }
    context.lineWidth = 1.5;
    context.strokeStyle = alpha(terrain.cap, 0.45);
    context.stroke();
};

interface Sight {
    key: string;
    at: number;
    word: Leg;
    legs: Leg[];
    late: number;
    off: Point;
    trail: Trail;
    patches: number[][];
    last: Point;
}

const tall = (1 + Math.sqrt(5)) / 2;
const evenly = [-1, 1].flatMap((short) => [-tall, tall].flatMap((long) => [[0, short, long], [short, long, 0], [long, 0, short]])).map((corner) => corner.map((each) => each / Math.hypot(1, tall)));
const sights: Sight[] = [];
const glideHalf = 40;

const guessFor = 350;

const fallsBack = 0.3;
const catchesUp = 1;

export const seeBall = (view: GoldenGoalView, page: DrawPage, place: number): Leg & { leg: Leg; patches: Sight["patches"] } => {
    const key = `${view.goAt} ${page.you}`;
    const now = Math.min(page.now, view.goAt + roundFor);
    const told = view.balls[place].leg;
    if (sights[place]?.key !== key) sights[place] = { key, at: now, word: told, legs: [told], late: 0, off: { x: 0, y: 0 }, trail: [], patches: evenly, last: told };
    const sight = sights[place];
    const { word, at } = sight;
    const passed = Math.max(0, now - at);
    const own = page.you !== undefined && view.teams.flat().includes(page.you) ? page.positions?.[page.you] : undefined;
    const legAt = (legs: Leg[], time: number) => legs.findLast((leg) => leg.at <= time) ?? legs[0];
    const ballOf = (legs: Leg[], time: number) => ballAt(legAt(legs, time), view.mouths, time);
    const farFrom = (spot: Point | null | undefined) => (spot ? apart(spot, sight.last) : Infinity);
    const other = view.teams.flat().filter((slot) => slot !== page.you).reduce<number | null>((nearest, slot) => (farFrom(page.positions?.[slot]) < (nearest === null ? farFrom(own) : farFrom(page.positions?.[nearest])) ? slot : nearest), null);
    const late = other === null ? 0 : (view.seen[page.you ?? 0] ?? 0) + (view.seen[other] ?? 0) - hostLag(view.seen);
    sight.late += Math.max(-catchesUp * passed, Math.min(fallsBack * passed, late - sight.late));
    const shownAt = now - sight.late;
    const said = word.at !== told.at || word.x !== told.x || word.speedX !== told.speedX || word.speedY !== told.speedY;
    const kept = said ? [...sight.legs.filter((leg) => leg.at < told.at), told].slice(-12) : sight.legs.at(-1)!.at > now - guessFor ? sight.legs : sight.legs.filter((leg) => leg.at <= word.at);
    const [from, to] = [ballOf(sight.legs, shownAt), ballOf(kept, shownAt)];
    const fade = told.at > now ? 0 : 0.5 ** (passed / glideHalf);
    const off = { x: (sight.off.x + from.x - to.x) * fade, y: (sight.off.y + from.y - to.y) * fade };
    const trail = own ? trailTo(sight.trail, own, now) : [];
    const known = kept.at(-1)!;
    const since = Math.max(at, known.at);
    const leg = own && now > since ? rollOn(known, view.mouths, since, now, [{ slot: 0, trail, dashing: own.dashing }]) : known;
    const legs = leg === known ? kept : [...kept, leg];
    const ball = ballOf(legs, shownAt);
    const shown = { x: ball.x + off.x, y: ball.y + off.y };
    for (const spot of [other === null ? null : page.positions?.[other], own]) {
        const near = spot && ball.into === undefined ? apart(shown, spot) : Infinity;
        if (!spot || near === 0 || near >= touchReach) continue;
        shown.x = spot.x + ((shown.x - spot.x) / near) * touchReach;
        shown.y = spot.y + ((shown.y - spot.y) / near) * touchReach;
        Object.assign(off, { x: shown.x - ball.x, y: shown.y - ball.y });
    }
    const [movedX, movedY] = [shown.x - sight.last.x, shown.y - sight.last.y];
    const moved = Math.hypot(movedX, movedY);
    if (moved > 0.01 && moved < 200) {
        const [axisX, axisY, turn] = [-movedY / moved, movedX / moved, moved / ballRadius];
        const [cosine, sine] = [Math.cos(turn), Math.sin(turn)];
        sight.patches = sight.patches.map(([x, y, z]) => {
            const along = (axisX * x + axisY * y) * (1 - cosine);
            return [x * cosine + axisY * z * sine + axisX * along, y * cosine - axisX * z * sine + axisY * along, z * cosine + (axisX * y - axisY * x) * sine];
        });
    }
    Object.assign(sight, { at: now, word: told, legs, off, trail, last: shown });
    return { ...ball, ...shown, leg: legAt(legs, shownAt), patches: sight.patches };
};

const drawBallAt = (context: Paint, x: number, y: number, high: number, gold: boolean, patches: Sight["patches"]) => {
    const size = 1 + high / 260;
    const reach = ballRadius * size;
    context.save();
    aloft(context, x, y - high * 0.4, ballRadius * 1.2, 7 + high * 0.4, 0.6);
    context.translate(x, y - high * 0.4);
    context.beginPath();
    context.arc(0, 0, reach, 0, Math.PI * 2);
    context.fillStyle = gold ? colours.warning : terrain.cap;
    context.fill();
    context.clip();
    for (const [patchX, patchY, patchZ] of patches) if (patchZ > 0.02) disc(context, gold ? terrain.timber : colours.lifted, patchX * reach, patchY * reach, reach * 0.33 * patchZ, reach * 0.33, Math.atan2(patchY, patchX));
    const light = context.createRadialGradient(-reach * 0.4, -reach * 0.5, reach * 0.1, 0, 0, reach);
    light.addColorStop(0, alpha("#ffffff", 0.6));
    light.addColorStop(0.5, alpha("#ffffff", 0));
    light.addColorStop(1, alpha(colours.chrome, 0.55));
    context.fillStyle = light;
    context.fillRect(-reach, -reach, reach * 2, reach * 2);
    context.restore();
};

const inNet = (team: Team, y: number, age: number): Point => ({ x: (team ? pitch.right : pitch.left) + (team ? 1 : -1) * (ballRadius + (netDeep - ballRadius * 2) * ease(age / 260)), y });

const drawFalling = (context: Paint, left: number) => {
    if (left > 0 && left < toldAhead) drawProgressRing(context, middle.x, middle.y, ballRadius + 10, left / toldAhead, colours.warning);
};

const drawBall = (context: Paint, view: GoldenGoalView, page: DrawPage, golden: boolean, place: number) => {
    const now = Math.min(page.now, view.goAt + roundFor);
    const ball = seeBall(view, page, place);
    const { leg, goal } = view.balls[place];
    const left = leg.at - now;
    const kept = goal ? goal.at + dropAfter + lead - now : 0;
    if (goal && goal.at < leg.at && kept > 0) {
        const rest = inNet(goal.team ? 0 : 1, goal.y, now - goal.at);
        context.globalAlpha = Math.min(1, kept / lead);
        drawBallAt(context, rest.x, rest.y, 0, goal.golden, ball.patches);
        context.globalAlpha = 1;
    }
    if (ball.into !== undefined) {
        const rest = inNet(ball.into, ball.y, now - ball.at);
        if (ball.at + dropAfter < view.goAt + roundFor) drawFalling(context, ball.at + dropAfter - now);
        return drawBallAt(context, rest.x, rest.y, 0, golden || goal?.golden === true, ball.patches);
    }
    if (left > 0 && leg.at > view.goAt) {
        drawFalling(context, left);
        context.globalAlpha = ease((lead - left) / lead);
        drawBallAt(context, ball.x, ball.y, 190 * Math.min(1, left / lead) ** 2, golden, ball.patches);
        context.globalAlpha = 1;
        return;
    }
    const pace = Math.hypot(ball.speedX, ball.speedY);
    if (ball.leg.speedX || ball.leg.speedY) dust(context, hasToys() ? "#dbe5b4" : terrain.tuft, ball.leg.x, ball.leg.y, 26, (now - ball.leg.at) / 420);
    for (let back = 6; back > 0; back--) {
        const share = 1 - back / 7;
        context.globalAlpha = Math.min(1, pace / 1440) * share * 0.6;
        drawGlow(context, ball.x - ball.speedX * back * 0.011, ball.y - ball.speedY * back * 0.011, ballRadius * (0.5 + 0.9 * share), golden ? colours.warning : terrain.cap);
    }
    context.globalAlpha = 1;
    if (golden) drawGlow(context, ball.x, ball.y, 70, colours.warning);
    drawBallAt(context, ball.x, ball.y, 0, golden, ball.patches);
};

const drawDiscs = (context: Paint, view: GoldenGoalView, page: DrawPage) => {
    for (const team of both) {
        for (const slot of view.teams[team]) {
            const spot = page.positions?.[slot];
            if (!spot) continue;
            const yours = slot === page.you;
            disc(context, alpha(colours.chrome, 0.34), spot.x, spot.y + 3, discRadius + 2);
            disc(context, alpha(squads[team].colour, yours ? 0.42 : 0.28), spot.x, spot.y, discRadius);
            context.lineWidth = yours ? strokes.ring : strokes.thin;
            context.strokeStyle = alpha(squads[team].colour, yours ? 1 : alphas.others);
            context.lineCap = "butt";
            if (team) context.setLineDash([13, 8.67]);
            context.beginPath();
            context.arc(spot.x, spot.y, discRadius - context.lineWidth / 2, 0, Math.PI * 2);
            context.stroke();
            context.setLineDash([]);
        }
    }
};

const noticeTop = 160;
const bannerTop = 264;
const drawWay = (context: Paint, team: Team, now: number, strength: number) => {
    const way = team ? -1 : 1;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = 12;
    context.strokeStyle = squads[team].colour;
    for (let arrow = 0; arrow < 5; arrow++) {
        const x = middle.x + way * (210 + arrow * 92);
        context.globalAlpha = strength * (0.1 + 0.4 * Math.max(0, Math.sin(now / 170 - arrow * 0.9)));
        context.beginPath();
        context.moveTo(x - way * 20, middle.y - 42);
        context.lineTo(x + way * 20, middle.y);
        context.lineTo(x - way * 20, middle.y + 42);
        context.stroke();
    }
    context.globalAlpha = 1;
};

const drawWords = (context: Paint, view: GoldenGoalView, page: DrawPage) => {
    const { now } = page;
    const you = page.you ?? -1;
    const team = both.find((each) => view.teams[each].includes(you));
    const nameOf = (slot: number) => page.players?.find((player) => player.slot === slot)?.name;
    const end = view.goAt + roundFor;
    if (view.endedAt !== null) {
        const [blue, amber] = view.score;
        const winner = blue === amber ? null : blue > amber ? 0 : 1;
        drawTeamBanner(context, winner === null ? (blue ? `The round ends ${blue} all` : "The round ends without a goal") : `${squads[winner].name} wins the round ${Math.max(blue, amber)} to ${Math.min(blue, amber)}`, winner, bannerTop, (now - end) / fadeFor);
    }
    const played = now - view.goAt;
    if (played < 1200 && view.points[you] !== undefined && !isWatching(page) && (team !== undefined || view.round < rounds)) {
        const share = Math.min((now - view.goAt + countFrom * 1000) / fadeFor + (view.round === 1 ? 99 : 0), (1200 - played) / fadeFor);
        if (team !== undefined) drawWay(context, team, now, ease(share));
        drawTeamBanner(context, team === undefined ? "You play in the next round" : `You are ${squads[team].name} and score on the ${team ? "left" : "right"}`, team ?? null, bannerTop, share);
    }
    const { goal } = view;
    if (!goal) return;
    const age = now - goal.at;
    if (age >= 0 && age < dropAfter && now < end + fadeFor) {
        const size = 1 + 0.6 * (1 - ease(age / 220));
        context.save();
        context.globalAlpha = Math.min(1, age / fadeFor, (dropAfter - age) / fadeFor, (end + fadeFor - now) / fadeFor);
        context.translate(middle.x, middle.y - 130);
        context.scale(size, size);
        const words = goal.golden ? "Golden Goal" : "Goal";
        const wide = textWidth(context, words, sizes.huge, 700) + sizes.huge;
        noticeLog.lit.push({ x: middle.x - wide / 2, y: middle.y - 130 - sizes.huge * 0.7, width: wide, height: sizes.huge * 1.4, radius: sizes.huge * 0.7, share: context.globalAlpha });
        for (const [drop, colour] of [[5, colours.chrome], [0, goal.golden ? colours.warning : squads[goal.team].colour]] as const) drawText(context, words, 0, drop, { size: sizes.huge, weight: 700, colour, align: "center" });
        context.restore();
        const name = goal.by === null ? null : goal.by === you ? named(you, "You") : nameOf(goal.by);
        if (view.endedAt === null) drawTeamBanner(context, name ? `${name} ${goal.by === you ? "score" : "scores"} for ${squads[goal.team].name}` : `A goal for ${squads[goal.team].name}`, goal.team, bannerTop, Math.min(age, dropAfter - age) / fadeFor);
    }
    const worth = goal.golden ? 2 : 1;
    for (const slot of view.teams[goal.team]) {
        const spot = page.positions?.[slot];
        if (spot) drawPop(context, `+${slot === goal.by ? worth * 2 : worth}`, spot.x, spot.y - discRadius - gap, age / 1.6, slot === goal.by ? colours.good : squads[goal.team].colour);
    }
};

export default {
    id: "goldenGoal",
    title: "Golden Goal",
    rules: ["Score with your team", "Goals in the last 5s count double"],
    blurb: "Two teams with one net each",
    track: "stadium",
    mouse: "run",
    teamed: true,
    air: "paper",
    twists: "all",
    level: true,
    noticeTop,
    luckySpots: () => [[400, 330], [1520, 330], [400, 780], [680, 800], [960, 820], [1240, 800], [1520, 780]].map(([x, y]) => ({ x, y })),

    start: (slots, random, goAt, spots?, away?) => {
        const game: GoldenGoalGame = { slots, random, round: 1, goAt, endedAt: null, teams: [[], []], mouths: [mouth, mouth], score: [0, 0], balls: [newBall(goAt)], goal: null, starts: {}, trails: {}, knocked: {}, pauses: {}, told: false, points: zeros(slots), scored: zeros(slots), outnumbered: {}, together: {}, seen: {}, away };
        newTeams(game);
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        const tens = (milliseconds: number) => Math.round(milliseconds / 10) * 10;
        game.seen = { ...Object.fromEntries(game.slots.map((slot) => [slot, tens(lags[slot] ?? 0)])), host: tens(hostLag(lags)) };
        if (game.endedAt !== null) {
            if (game.round < rounds && now >= game.endedAt + revealFor) nextRound(game, effects);
            return;
        }
        if (now < game.goAt) return;
        for (const slot of game.teams.flat()) game.trails[slot] = positions[slot] && trailTo(game.trails[slot] ?? [], positions[slot], now);
        for (const blue of game.teams[0]) for (const amber of game.teams[1]) for (const { victim } of bump([blue, amber], positions, game.pauses, now, effects, shoveWith)) game.knocked[victim] = now + shoveStun;
        const end = game.goAt + roundFor;
        const toldAt = end - goldenFor - toldAhead;
        if (!game.told && now >= toldAt - lead) {
            game.told = true;
            effects.push({ kind: "sound", name: "whistle", at: toldAt });
        }
        const time = now - lateOf(positions, lags);
        const drop = (place: number, at: number) => {
            if (now < at - lead || at >= end) return;
            game.balls[place] = newBall(at, game.balls[place]?.goal);
            effects.push({ kind: "sound", name: "drop", at });
        };
        for (const [place, ball] of game.balls.entries()) {
            if (dead(ball)) drop(place, ball.goal!.at + dropAfter);
            else judge(game, ball, positions, Math.min(time, end), effects);
        }
        if (game.balls.length === 1 && game.teams.flat().length >= twoFrom) drop(1, game.goAt + secondAfter);
        if (time < end) return;
        endRound(game, rounds, roundBreak, end, effects);
        effects.push({ kind: "note", text: `Finished Round ${game.round}, Blue ${game.score[0]}, Amber ${game.score[1]}` });
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.round < rounds ? roundBreak : revealFor) : now < game.goAt ? game.goAt : game.goAt + roundFor,
        round: game.round,
        goAt: game.goAt,
        endedAt: game.endedAt,
        teams: game.teams,
        mouths: game.mouths,
        score: game.score,
        balls: game.balls.map(({ leg, goal }) => ({ leg, goal })),
        goal: game.goal,
        starts: game.starts,
        points: game.points,
        seen: game.seen,
    }),

    marks: (game, now) => {
        const unnamed = now >= game.goAt && game.endedAt === null && !game.balls.every(dead);
        return Object.fromEntries(game.slots.map((slot) => [slot, { unnamed, ghost: !game.teams.flat().includes(slot), knocked: now < (game.knocked[slot] ?? 0) }]));
    },

    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], speed, walls: wallsOf(view.mouths), frozen: now < view.goAt || now >= view.goAt + roundFor }),

    bot: (view, { slot, now, at, positions, luck }) => {
        const team = both.find((each) => view.teams[each].includes(slot));
        if (team === undefined || now < view.goAt + 100 + luck(`start ${view.round}`) * 250 || now >= view.goAt + roundFor) return null;
        const way = team ? -1 : 1;
        const own = { x: team ? pitch.right : pitch.left, y: middle.y };
        const farOff = ({ leg }: Ball) => apart(ballAt(leg, view.mouths, now), at);
        const chased = view.balls.filter((each) => !dead(each)).sort((one, other) => farOff(one) - farOff(other))[0];
        const ballIn = (milliseconds: number) => (chased ? ballAt(chased.leg, view.mouths, now + milliseconds) : resting(now));
        const here = ballIn(0);
        const away = (spot: Point) => apart(spot, here);
        let ball = here;
        for (let guess = 0; guess < 4; guess++) ball = ballIn(Math.min(1500, (Math.max(0, apart(ball, at) - touchReach) / speed) * 1000));
        const mates = view.teams[team].filter((mate) => positions[mate]).sort((one, other) => Math.floor(away(positions[one]!) / 90) - Math.floor(away(positions[other]!) / 90) || one - other);
        const place = mates.indexOf(slot);
        const keeper = mates.slice(mates.length > 2 ? 1 : 2).reduce<number | null>((last, mate) => (last === null || Math.abs(positions[mate]!.x - own.x) < Math.abs(positions[last]!.x - own.x) ? mate : last), null);
        if (slot === keeper) {
            const seen = ballIn(-300);
            return { x: own.x + (seen.x - own.x) * 0.2, y: own.y + (seen.y - own.y) * 0.4 };
        }
        const side = place % 2 ? 1 : -1;
        const aim = { x: team ? pitch.left - netDeep : pitch.right + netDeep, y: middle.y + side * luck(`aim ${Math.floor(now / 1200)}`) * 120 };
        const far = apart(aim, ball) || 1;
        const [toX, toY] = [(aim.x - ball.x) / far, (aim.y - ball.y) / far];
        if (!chased) return { x: middle.x - way * (90 + place * 70), y: middle.y + side * place * 90 };
        if (place > 1) return { x: ball.x + (aim.x - ball.x) * 0.5, y: middle.y + side * (110 + luck(`wing ${view.round}`) * 120) };
        const along = (ball.x - at.x) * toX + (ball.y - at.y) * toY;
        const aside = (ball.y - at.y) * toX - (ball.x - at.x) * toY;
        if (along > 15 && Math.abs(aside) < along * 0.7) return { x: ball.x + toX * 150, y: ball.y + toY * 150, dash: away(at) < touchReach + 70 && Math.abs(aside) < 18 && luck(`dash ${Math.floor(now / 400)}`) < 0.6 };
        const clear = touchReach + 34;
        const round = along < touchReach ? (aside > 0 ? -1 : 1) * clear : 0;
        return { x: clamp(ball.x - toX * clear - toY * round, pitch.left, pitch.right), y: ball.y - toY * clear + toX * round };
    },

    draw: (context, view, page) => {
        const now = Math.min(page.now, view.goAt + roundFor);
        const goldenAt = view.goAt + roundFor - goldenFor;
        const golden = now >= goldenAt && view.endedAt === null;
        const glow = smooth(clamp((page.now - goldenAt) / 600, 0, 1)) * (1 - ease((page.now - view.goAt - roundFor) / fadeFor));
        if (drawToyLayer(context, "goldenGoal", "harbour", (toys) => layHarbour(toys, { pitch, yard, cut, bite: beds[0].radius, mouth }), harbourMood)) drawHarbour(context, page.now, [joyOf(view, 0, page.now), joyOf(view, 1, page.now)]);
        else {
            drawLayer(context, "goldenGoal", "village", paintVillage);
            drawScarves(context, view, page.now);
            drawFlags(context, page.now);
        }
        drawScoreboard(context, view, golden, page.now);
        drawDiscs(context, view, page);
        if (view.balls.length === 1 && view.teams.flat().length >= twoFrom && view.endedAt === null) drawFalling(context, view.goAt + secondAfter - now);
        for (const team of both) drawGoal(context, view, team, glow, page.now);
        for (const place of view.balls.keys()) drawBall(context, view, page, golden, place);
        for (const team of both) drawNet(context, view, team, page.now);
        drawWords(context, view, page);
        if (view.endedAt === null) {
            context.save();
            context.translate(0, noticeTop - cueTop);
            drawSoon(context, "Goals Count Double", goldenAt - now);
            context.restore();
        }
        if (view.round > 1) drawCountdown(context, view.goAt - page.now);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + revealFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Golden Boot",
        lines: ["Right place at the right time", "The net knows them by name"],
        lowest: false,
        entries: game.slots.filter((slot) => game.scored[slot] > 0).map((slot) => ({ slot, value: game.scored[slot], text: countText(game.scored[slot], "Goal") })),
    }),
} satisfies MiniGame<GoldenGoalGame, GoldenGoalView>;

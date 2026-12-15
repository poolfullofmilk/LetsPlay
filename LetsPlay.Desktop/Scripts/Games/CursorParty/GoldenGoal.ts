import type { DrawPage, Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random, Wall } from "../Contract.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { bump, dashFactor, runnerRadius, shoveStun } from "../Runner.ts";
import { beam, block, bulbs, disc, dust, house, lamp, line, nightfall, oak, type Paint, shadow, shape, tuft, vignette } from "../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, countFrom, countText, drawBoxes, drawCount, drawGlow, drawLayer, drawPop, drawText, ease, fadeFor, goFor, isWatching, padding, pillHeight, radii, revealFor, sizes, strokes, terrain, textWidth } from "../Theme.ts";

// Blue Guards The Left Goal, Amber The Right
export type Team = 0 | 1;
const both = [0, 1] as const;

// How Wide Each Team's Own Goal Is
export type Mouths = readonly [blue: number, amber: number];

// One Roll Of The Ball From A Spot, In Px/s
export interface Leg extends Point {
    speedX: number;
    speedY: number;
    at: number;

    // Whose Goal It Rolled Into
    into?: Team;
}

// The Last Goal, Who Scored It And Where It Crossed
export interface Goal {
    team: Team;
    by: number | null;
    golden: boolean;
    at: number;
    y: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface GoldenGoalView {
    endsAt: number;
    half: number;
    goAt: number;
    endedAt: number | null;
    teams: [blue: number[], amber: number[]];
    mouths: Mouths;
    score: [blue: number, amber: number];
    ball: Leg;
    goal: Goal | null;
    starts: { [slot: number]: Point };
    points: BySlot;

    // How Late Each Runner Is Seen, To 10 Ms
    seen: BySlot;
}

export interface GoldenGoalGame extends MiniGameState, Omit<GoldenGoalView, "endsAt"> {
    random: Random;
    starts: { [slot: number]: Point };

    // The Last Of Each Team To Touch This Ball
    touched: [blue: number | null, amber: number | null];

    // Each Runner's Last Spots, So How Fast It Goes
    trails: { [slot: number]: Trail | undefined };

    // The Ball's Own Clock, As Late As The Runners Are
    judgedTo: number;
    kickedAt: number;
    knocked: { [slot: number]: number | undefined };
    pauses: { [pair: string]: number | undefined };
    scored: BySlot;

    // The Golden Seconds Of This Half, Announced Already
    told: boolean;

    // Times In The Smaller Team, And Beside Each Other
    outnumbered: BySlot;
    together: { [pair: string]: number | undefined };
}

export const halves = 3;
export const halfFor = 16000;
export const goldenFor = 5000;
export const showFor = revealFor;
export const breakFor = showFor + countFrom * 1000;

// A New Ball Drops This Long After A Goal, Announced
export const dropAfter = 1500;
const lead = 150;

export const pitch = { left: 162, right: 1758, top: 168, bottom: 912 };
export const middle: Point = { x: boardWidth / 2, y: boardHeight / 2 };
export const mouth = 300;

// Corners Cut Off This Far, So The Ball Never Sticks
export const cut = 140;
export const ballRadius = 24;

// The Disc In A Team's Colour Is What Kicks
const discRadius = 28;
export const touchReach = discRadius + ballRadius;
export const speed = 760;
export const ballMost = 1750;
export const shoveWith = 1400;

// Speed Lost A Second, And Kept Off A Side
const friction = 1;
const sideKeeps = 0.8;

// How Much A Kick Adds To The Runner's Speed
const quicker = 0.2;
const springs = 0.3;

// Sideways Speed The Ball Keeps, And The Runner Adds
const keepsAside = 0.3;
const dragsAside = 0.8;

// Lines The Ball Bounces Off, Each With Its Way In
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

// How Far Inside A Line The Ball's Edge Is
const insideBy = (side: Side, spot: Point) => (spot.x - side.x) * side.inX + (spot.y - side.y) * side.inY - ballRadius;
const inMouth = (side: Side, y: number, mouths: Mouths) => side.goal !== undefined && Math.abs(y - middle.y) < mouths[side.goal] / 2;

// Both Goals' Posts Lie This Far From The Ball
const posts = [[0, -1], [0, 1], [1, -1], [1, 1]] as const;
const toPost = (spot: Point, mouths: Mouths, [team, way]: (typeof posts)[number]): Point => ({ x: (team ? pitch.right : pitch.left) - spot.x, y: middle.y + (way * mouths[team]) / 2 - spot.y });

const rolled = (leg: Leg, time: number): Leg => {
    const left = Math.exp((-friction * Math.max(0, time - leg.at)) / 1000);
    return { x: leg.x + (leg.speedX * (1 - left)) / friction, y: leg.y + (leg.speedY * (1 - left)) / friction, speedX: leg.speedX * left, speedY: leg.speedY * left, at: time };
};

// The Side, Post Or Net It Meets Before It Stops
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
        // All Of It Over The Line Is A Goal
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

// The Ball At A Moment, Alike On Every Page
export const ballAt = (leg: Leg, mouths: Mouths, time: number): Leg => {
    let last = leg;
    while (last.into === undefined) {
        const next = nextOf(last, mouths);
        if (!next || next.at > time) return rolled(last, time);
        last = next;
    }
    return last;
};

// Back Inside The Lines The Shortest Way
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

// A Runner As The Ball Meets It
export interface Mover extends Point {
    speedX: number;
    speedY: number;
}

// All Who Touch It Kick At Once, Away From Themselves
export const kicked = (ball: Leg, movers: readonly Mover[], mouths: Mouths): Leg => {
    const touching = movers.filter((mover) => Math.hypot(ball.x - mover.x, ball.y - mover.y) < touchReach);
    if (!touching.length) return ball;
    const sent = touching.map((mover) => {
        const apart = Math.hypot(ball.x - mover.x, ball.y - mover.y);
        const pace = Math.hypot(mover.speedX, mover.speedY);
        // Dead Centre It Goes The Way The Runner Does
        const [awayX, awayY] = apart > 0.5 ? [(ball.x - mover.x) / apart, (ball.y - mover.y) / apart] : pace > 0 ? [mover.speedX / pace, mover.speedY / pace] : [0, -1];
        const own = mover.speedX * awayX + mover.speedY * awayY;
        const closing = own - ball.speedX * awayX - ball.speedY * awayY;
        const out = { x: awayX * (touchReach - apart), y: awayY * (touchReach - apart), pace };
        if (closing <= 0) return { ...out, speedX: ball.speedX, speedY: ball.speedY };
        const along = own + Math.max(own * quicker, closing * springs);
        const aside = (ball.speedY * awayX - ball.speedX * awayY) * keepsAside + (mover.speedY * awayX - mover.speedX * awayY) * dragsAside;
        return { ...out, speedX: awayX * along - awayY * aside, speedY: awayY * along + awayX * aside };
    });
    const sum = (valueOf: (each: (typeof sent)[number]) => number) => sent.reduce((total, each) => total + valueOf(each), 0);
    let { x, y } = inLines({ x: ball.x + sum((each) => each.x), y: ball.y + sum((each) => each.y) }, mouths);
    let [speedX, speedY] = [sum((each) => each.speedX) / sent.length, sum((each) => each.speedY) / sent.length];
    const clear = (spot: Point, slack: number) => movers.every((mover) => Math.hypot(spot.x - mover.x, spot.y - mover.y) >= touchReach - slack);
    if (!clear({ x, y }, 3)) {
        // Squeezed, It Pops Out By The Nearest Free Way
        const round = Array.from({ length: 72 }, (_, step) => (step * Math.PI) / 36);
        const free = touching.flatMap((mover) => round.map((angle) => ({ x: mover.x + Math.cos(angle) * touchReach, y: mover.y + Math.sin(angle) * touchReach }))).filter((spot) => {
            const kept = inLines(spot, mouths);
            return clear(spot, 0.01) && Math.hypot(kept.x - spot.x, kept.y - spot.y) < 0.01;
        });
        const farFrom = (spot: Point) => Math.hypot(spot.x - ball.x, spot.y - ball.y);
        const out = free.reduce<Point | null>((nearest, spot) => (!nearest || farFrom(spot) < farFrom(nearest) ? spot : nearest), null);
        if (out) {
            const [far, pace] = [farFrom(out) || 1, Math.max(...sent.map((each) => each.pace)) * 0.8];
            ({ x, y } = out);
            speedX = ((x - ball.x) / far) * pace + speedX * 0.3;
            speedY = ((y - ball.y) / far) * pace + speedY * 0.3;
        }
    }
    const held = Math.min(1, ballMost / (Math.hypot(speedX, speedY) || 1));
    // Never Minus Zero, Which JSON Loses
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, speedX: Math.round(speedX * held) + 0, speedY: Math.round(speedY * held) + 0, at: ball.at };
};

// Last Spots Tell A Runner's Speed, A Snap Starts Afresh
type Trail = (Point & { at: number })[];
const paceWindow = 70;
const runMost = 80;
const trailTo = (trail: Trail, spot: Point, at: number): Trail => {
    const last = trail.at(-1);
    const kept = last && Math.hypot(spot.x - last.x, spot.y - last.y) > runMost ? [] : trail;
    return [...kept, { x: spot.x, y: spot.y, at }].filter((_, place, all) => place >= all.length - 2 || all[place + 1].at > at - paceWindow);
};

// A Dash Counts In Full At Once
const moverOf = (trail: Trail, dashing = false): Mover => {
    const [first, last] = [trail[0], trail.at(-1)!];
    const seconds = (last.at - first.at) / 1000;
    const [speedX, speedY] = seconds > 0 ? [(last.x - first.x) / seconds, (last.y - first.y) / seconds] : [0, 0];
    const pace = Math.hypot(speedX, speedY);
    const factor = dashing && pace > 0 ? (speed * dashFactor) / pace : 1;
    return { x: last.x, y: last.y, speedX: speedX * factor, speedY: speedY * factor };
};

// Rolls The Ball On, Every 4 Ms Against Every Runner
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
        const by = near.filter((mover) => Math.hypot(ball.x - mover.x, ball.y - mover.y) < touchReach).map((mover) => mover.slot);
        if (!by.length) continue;
        leg = { ...kicked(ball, near, mouths), at: Math.round(time) };
        touched(by, ball, leg);
    }
    return leg;
};

// Over The Lines This Far, So Runners Get Behind It
const apron = discRadius + runnerRadius;
const yard = { left: pitch.left - apron, right: pitch.right + apron, top: pitch.top - apron, bottom: pitch.bottom + apron };
const netDeep = 66;

// Solid Round Beds, An Apron Away From Each Cut Corner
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

// All Start Equally Far From The Ball
const startFar = 400;
const startsOf = (slots: readonly number[], teams: GoldenGoalView["teams"]) =>
    Object.fromEntries([
        // Whoever Plays In Neither Team Waits By The Dugouts
        ...slots.map((slot, place) => [slot, { x: middle.x + (place - slots.length / 2) * 60, y: pitch.top - runnerRadius }]),
        ...both.flatMap((team) =>
            teams[team].map((slot, place) => {
                const angle = (place - (teams[team].length - 1) / 2) * 0.56;
                return [slot, { x: Math.round(middle.x + (team ? 1 : -1) * Math.cos(angle) * startFar), y: Math.round(middle.y + Math.sin(angle) * startFar) }];
            }),
        ),
    ]) as { [slot: number]: Point };

const pairOf = (one: number, other: number) => `${Math.min(one, other)}:${Math.max(one, other)}`;

// The Fairest Two Teams: Outnumbered Least, Then Beside New Faces
const drawTeams = (game: GoldenGoalGame) => {
    const present = shuffle(game.random, game.slots.filter((slot) => !game.away?.has(slot)));
    const few = Math.floor(present.length / 2);
    const odd = present.length % 2;
    let best: number[] = [];
    let least = Infinity;
    for (let chosen = 0; chosen < 2 ** present.length; chosen++) {
        const small = present.filter((_, place) => chosen & (1 << place));
        if (small.length !== few) continue;
        const large = present.filter((slot) => !small.includes(slot));
        const pairs = [small, large].flatMap((team) => team.flatMap((one, place) => team.slice(place + 1).map((other) => pairOf(one, other))));
        const cost = pairs.reduce((sum, pair) => sum + (game.together[pair] ?? 0) ** 2, 0) + odd * small.reduce((sum, slot) => sum + (game.outnumbered[slot] ?? 0) * 100, 0);
        if (cost >= least) continue;
        least = cost;
        best = small;
    }
    const rest = present.filter((slot) => !best.includes(slot));
    for (const team of [best, rest]) for (const [place, one] of team.entries()) for (const other of team.slice(place + 1)) game.together[pairOf(one, other)] = (game.together[pairOf(one, other)] ?? 0) + 1;
    if (odd) for (const slot of best) game.outnumbered[slot] = (game.outnumbered[slot] ?? 0) + 1;
    // The Smaller Team's Side By Luck, Its Own Goal Narrower
    const small: Team = game.random() < 0.5 ? 0 : 1;
    const narrow = best.length ? Math.round((mouth * best.length) / rest.length) : mouth;
    game.teams = small ? [rest, best] : [best, rest];
    game.mouths = small ? [mouth, narrow] : [narrow, mouth];
    game.starts = startsOf(game.slots, game.teams);
};

// On The Spot, Still
const newBall = (at: number): Leg => ({ ...middle, speedX: 0, speedY: 0, at });

const nextHalf = (game: GoldenGoalGame, effects: Effect[]) => {
    const goAt = game.endedAt! + breakFor;
    Object.assign(game, { half: game.half + 1, goAt, endedAt: null, score: [0, 0], ball: newBall(goAt), goal: null, touched: [null, null], judgedTo: goAt, knocked: {}, told: false });
    drawTeams(game);
    for (const slot of game.slots) effects.push({ slot, kind: "snap", ...game.starts[slot] });
    effects.push({ kind: "note", text: `Started Half ${game.half}` });
};

const endHalf = (game: GoldenGoalGame, effects: Effect[]) => {
    game.endedAt = game.goAt + halfFor;
    effects.push({ kind: "sound", name: "finish" }, { kind: "note", text: `Finished Half ${game.half}, Blue ${game.score[0]}, Amber ${game.score[1]}` });
    if (game.half === halves) return;
    // The Next Count, Heard Together On Every Page
    const next = game.endedAt + breakFor;
    for (let count = countFrom; count > 0; count--) effects.push({ kind: "sound", name: "count", at: next - count * 1000 });
    effects.push({ kind: "sound", name: "go", at: next });
};

// In A Net Until The Next Ball Drops
const dead = (game: Pick<GoldenGoalView, "goal" | "ball">) => game.goal !== null && game.goal.at >= game.ball.at;

const scoreGoal = (game: GoldenGoalGame, ball: Leg, effects: Effect[]) => {
    const team: Team = ball.into ? 0 : 1;
    const golden = ball.at >= game.goAt + halfFor - goldenFor;
    const worth = golden ? 2 : 1;
    const here = game.teams[team].filter((slot) => game.slots.includes(slot) && !game.away?.has(slot));
    const by = here.find((slot) => slot === game.touched[team]) ?? null;
    for (const slot of here) game.points[slot] += slot === by ? worth * 2 : worth;
    if (by !== null) game.scored[by] += 1;
    game.score[team] += worth;
    game.goal = { team, by, golden, at: Math.round(ball.at), y: Math.round(ball.y) };
    effects.push({ kind: "sound", name: "win" });
};

// As Late As Levelled Runners, So Ball And Runners Agree
const judgeMost = 100;
const lateOf = (positions: Positions, lags: Lags) => Math.max(0, ...Object.keys(positions).map((slot) => Math.min((lags[Number(slot)] ?? 0) - (lags[0] ?? 0), judgeMost)));

const judge = (game: GoldenGoalGame, positions: Positions, until: number, effects: Effect[]) => {
    if (until <= game.judgedTo) return;
    const players = game.teams.flat().flatMap((slot) => (positions[slot] ? [{ slot, trail: game.trails[slot]!, dashing: positions[slot].dashing }] : []));
    game.ball = rollOn(game.ball, game.mouths, game.judgedTo, until, players, (slots, before, after) => {
        for (const team of both) game.touched[team] = slots.findLast((slot) => game.teams[team].includes(slot)) ?? game.touched[team];
        // One Thud For A Scramble
        if (Math.hypot(after.speedX - before.speedX, after.speedY - before.speedY) < 250 || after.at < game.kickedAt + 120) return;
        game.kickedAt = after.at;
        effects.push({ kind: "sound", name: "kick" });
    });
    game.judgedTo = until;
    const ball = ballAt(game.ball, game.mouths, until);
    if (ball.into !== undefined) scoreGoal(game, ball, effects);
};

// The Teams In Words And Colours
const squads = [
    { name: "Blue", colour: colours.accent, tint: colours.tonal, way: "right" },
    { name: "Amber", colour: colours.warning, tint: colours.warningTonal, way: "left" },
];

// The Lines, So Many Px Further Out
const traceLines = (context: Paint, out: number) => {
    const [left, right, top, bottom, off] = [pitch.left - out, pitch.right + out, pitch.top - out, pitch.bottom + out, cut + out * (2 - Math.SQRT2)];
    context.beginPath();
    for (const [x, y] of [[left + off, top], [right - off, top], [right, top + off], [right, bottom - off], [right - off, bottom], [left + off, bottom], [left, bottom - off], [left, top + off]]) context.lineTo(x, y);
    context.closePath();
};

// Villagers Behind The Fence, Each Half For Its Own Team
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

// A Shelter With Its Bench, The Substitutes Sitting
const paintDugout = (context: Paint, x: number, colour: string) => {
    block(context, terrain.shadow, x - 84, 84, 172, 42, 10);
    block(context, terrain.shade, x - 84, 78, 168, 42, 8);
    block(context, terrain.plank, x - 74, 108, 148, 6, 2);
    for (let seat = 0; seat < 5; seat++) paintFan(context, x - 58 + seat * 29, 102, (seat * 0.37 + x / 900) % 1);
    block(context, alpha(terrain.drift, 0.28), x - 84, 78, 168, 14, 6);
    block(context, alpha(colour, 0.7), x - 84, 76, 168, 4, 2);
};

// A Tall Mast, Its Lamps Turned To The Grass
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
    context.fillStyle = terrain.canopy;
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (let patch = 0; patch < 60; patch++) disc(context, alpha(pick(random, [terrain.grass, terrain.thicket, terrain.moss]), 0.4), random() * boardWidth, random() * boardHeight, between(random, 50, 150), between(random, 20, 50));
    // A Gravel Walk Round The Field For Everyone Watching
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
    // Warm Windows, Street Lamps And Bulbs Between The Roofs
    for (const x of [44, boardWidth - 44]) {
        for (const y of [238, 826]) drawGlow(context, x, y, 96, colours.warning);
        for (const y of [372, 752]) lamp(context, x < 100 ? 12 : boardWidth - 12, y, 46);
    }
    for (const [from, to] of [[130, 560], [1360, 1790]]) for (let span = 0; span < 3; span++) bulbs(context, [from + (span * (to - from)) / 3, 74], [from + ((span + 1) * (to - from)) / 3, 74], 12, 8);
    for (const x of [640, 1280]) paintDugout(context, x, x < middle.x ? colours.accent : colours.warning);
    // Rough Grass Outside The Lines, Mown Stripes Inside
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
    // Worn Where Keepers Stand And Where Every Half Begins
    for (const [x, reach] of [[pitch.left + 10, 1], [pitch.right - 10, 1], [middle.x, 0.6]]) for (let patch = 0; patch < 26; patch++) disc(context, alpha(terrain.lane, 0.1), x + between(random, -70, 70) * reach, middle.y + between(random, -130, 130) * reach, between(random, 14, 44), between(random, 10, 30));
    // Four Floodlights' Pools Overlap
    for (const x of [pitch.left + 120, pitch.right - 120]) for (const y of [pitch.top + 60, pitch.bottom - 60]) {
        const pool = context.createRadialGradient(x, y, 40, x, y, 900);
        pool.addColorStop(0, alpha(terrain.leaf, 0.3));
        pool.addColorStop(1, alpha(terrain.leaf, 0));
        context.fillStyle = pool;
        context.fillRect(pitch.left, pitch.top, pitch.right - pitch.left, pitch.bottom - pitch.top);
    }
    context.fillStyle = alpha(colours.chrome, 0.2);
    context.fillRect(pitch.left, pitch.top, pitch.right - pitch.left, pitch.bottom - pitch.top);
    // The Markings, Then The Lines The Ball Bounces Off
    context.strokeStyle = alpha(terrain.cap, 0.42);
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(middle.x, pitch.top);
    context.lineTo(middle.x, pitch.bottom);
    context.moveTo(middle.x + 118, middle.y);
    context.arc(middle.x, middle.y, 118, 0, Math.PI * 2);
    for (const way of [1, -1]) {
        const goalLine = middle.x - way * (middle.x - pitch.left);
        context.rect(Math.min(goalLine, goalLine + way * 236), middle.y - 262, 236, 524);
        context.rect(Math.min(goalLine, goalLine + way * 96), middle.y - 196, 96, 392);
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
    // A Stone Edged Flower Bed In Every Corner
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
    // A Low Fence, Its Gate Where Each Net Stands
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

// Scarves Held Up And Swung, Higher After A Goal
const drawScarves = (context: Paint, view: GoldenGoalView, now: number) => {
    const age = view.goal ? now - view.goal.at : Infinity;
    for (const team of both) {
        const joy = view.goal?.team === team && age >= 0 && age < 2400 ? Math.sin((Math.PI * age) / 2400) : 0;
        for (const [colour, width] of [[alpha(colours.chrome, 0.5), 6], [alpha(squads[team].colour, 0.62), 4]] as const) {
            context.beginPath();
            for (const { x, y, chance } of fans) {
                if ((x < middle.x ? 0 : 1) !== team || chance > 0.42 + joy * 0.4) continue;
                const swing = Math.sin(now / (330 - joy * 190) + chance * 40) * (3 + joy * 4);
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

// A Flag In The Team's Colour Flies Over Every Bed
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

// The Half's Score Between The Dugouts, Gold At The End
const drawScoreboard = (context: Paint, view: GoldenGoalView, golden: boolean, now: number) => {
    const [left, top, width, high] = [middle.x - 146, 74, 292, 48];
    for (const post of [left + 30, left + width - 42]) block(context, terrain.timber, post, top - 20, 12, high + 26);
    block(context, terrain.shadow, left - 4, top + 2, width + 14, high + 8, 10);
    block(context, golden ? colours.warning : terrain.timber, left - 5, top - 5, width + 10, high + 10, 10);
    block(context, colours.chrome, left, top, width, high, 7);
    for (const team of both) {
        const x = team ? left + width - 74 : left + 6;
        const age = view.goal?.team === team ? now - view.goal.at : Infinity;
        block(context, squads[team].tint, x, top + 6, 68, high - 12, 5);
        if (age >= 0 && age < 900) block(context, alpha(squads[team].colour, 0.8 * (1 - age / 900)), x, top + 6, 68, high - 12, 5);
        drawText(context, String(view.score[team]), x + 34, top + high / 2 + 2, { size: sizes.heading, weight: 700, colour: squads[team].colour, align: "center" });
    }
    drawText(context, golden ? "Golden" : `Half ${view.half} of ${halves}`, middle.x, top + high / 2 + 2, { size: sizes.label, weight: 700, colour: golden ? colours.warning : colours.textSoft, align: "center" });
};

// A Goal From Above, Its Net Bulging Where It's Hit
const drawGoal = (context: Paint, view: GoldenGoalView, team: Team, golden: boolean, now: number) => {
    const { colour } = squads[team];
    const way = team ? 1 : -1;
    const goalLine = team ? pitch.right : pitch.left;
    const half = view.mouths[team] / 2;
    const hit = view.goal && view.goal.team !== team ? now - view.goal.at - 60 : -1;
    const push = hit >= 0 && hit < 900 ? 20 * Math.sin(Math.min(1, hit / 110) * (Math.PI / 2)) * Math.exp(-hit / 260) * Math.cos(Math.max(0, hit - 110) / 90) : 0;
    const netAt = (deep: number, y: number): [number, number] => [goalLine + way * (deep + push * (deep / netDeep) * Math.exp(-(((y - (view.goal?.y ?? 0)) / 44) ** 2))), y];
    if (golden) {
        const beat = 0.75 + 0.25 * Math.sin(now / 160);
        context.globalAlpha = beat;
        for (const radius of [330, 190]) drawGlow(context, goalLine + way * 20, middle.y, radius, colours.warning);
        context.globalAlpha = 1;
    }
    // Its Mouth Open, The Grass In The Team's Colour
    block(context, alpha(colours.chrome, 0.45), Math.min(goalLine, goalLine + way * netDeep), middle.y - half, netDeep, half * 2, 0);
    block(context, alpha(colour, 0.2), Math.min(goalLine, goalLine + way * netDeep), middle.y - half, netDeep, half * 2, 0);
    block(context, terrain.thicket, team ? goalLine - 1 : goalLine - 8, middle.y - half, 9, half * 2, 0);
    block(context, alpha(terrain.cap, 0.5), team ? goalLine : goalLine - 4, middle.y - half, 4, half * 2, 0);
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
    for (const side of [-1, 1]) {
        const y = middle.y + side * (half + 3);
        block(context, terrain.shadow, Math.min(goalLine, goalLine + way * netDeep), y - 1, netDeep, 8, 3);
        block(context, colour, Math.min(goalLine, goalLine + way * netDeep), y - 3, netDeep, 6, 3);
        disc(context, terrain.shadow, goalLine + way * 4 + 2, y + side * 3 + 4, 10);
        disc(context, terrain.cap, goalLine + way * 4, y + side * 3, 9);
        disc(context, colour, goalLine + way * 4, y + side * 3, 5);
    }
};

// What This Page Last Drew, And Knows Of The Ball
interface Sight {
    key: string;
    at: number;

    // The Host's Last Word, And Legs Up To Your Kick
    word: Leg;
    legs: Leg[];

    // Others Are Drawn Late, So The Ball Beside Them Too
    late: number;

    // The Way Still To Glide After A Wrong Guess
    off: Point;
    trail: Trail;

    // The Ball's Dark Patches, Turned As It Rolls
    patches: number[][];
    last: Point;
}

// Twelve Patches Spread Evenly, As The Corners Of An Icosahedron
const tall = (1 + Math.sqrt(5)) / 2;
const evenly = [-1, 1].flatMap((short) => [-tall, tall].flatMap((long) => [[0, short, long], [short, long, 0], [long, 0, short]])).map((corner) => corner.map((each) => each / Math.hypot(1, tall)));
let sight: Sight | null = null;
const glideHalf = 40;

// Longer Than The Host's Word Ever Takes
const guessFor = 350;

// Lateness Changes This Slowly, So The Ball Never Leaps
const catchesUp = 0.3;

export const seeBall = (view: GoldenGoalView, page: DrawPage): Leg & { leg: Leg; patches: Sight["patches"] } => {
    const key = `${view.goAt} ${page.you}`;
    const now = Math.min(page.now, view.goAt + halfFor);
    if (sight?.key !== key) sight = { key, at: now, word: view.ball, legs: [view.ball], late: 0, off: { x: 0, y: 0 }, trail: [], patches: evenly, last: view.ball };
    const { word, at } = sight;
    const passed = Math.max(0, now - at);
    const own = page.you !== undefined && view.teams.flat().includes(page.you) ? page.positions?.[page.you] : undefined;
    const legAt = (legs: Leg[], time: number) => legs.findLast((leg) => leg.at <= time) ?? legs[0];
    const ballOf = (legs: Leg[], time: number) => ballAt(legAt(legs, time), view.mouths, time);
    const farFrom = (spot: Point | null | undefined) => (spot ? Math.hypot(spot.x - sight!.last.x, spot.y - sight!.last.y) : Infinity);
    const other = view.teams.flat().filter((slot) => slot !== page.you).reduce<number | null>((nearest, slot) => (farFrom(page.positions?.[slot]) < (nearest === null ? farFrom(own) : farFrom(page.positions?.[nearest])) ? slot : nearest), null);
    const late = other === null ? 0 : (view.seen[page.you ?? 0] ?? 0) + (view.seen[other] ?? 0) - (view.seen[0] ?? 0);
    sight.late += Math.max(-catchesUp * passed, Math.min(catchesUp * passed, late - sight.late));
    const shownAt = now - sight.late;
    // The Host's Word Or Silence Ends Your Guess
    const said = word.at !== view.ball.at || word.x !== view.ball.x || word.speedX !== view.ball.speedX || word.speedY !== view.ball.speedY;
    const kept = said ? [...sight.legs.filter((leg) => leg.at < view.ball.at), view.ball].slice(-12) : sight.legs.at(-1)!.at > now - guessFor ? sight.legs : sight.legs.filter((leg) => leg.at <= word.at);
    const [from, to] = [ballOf(sight.legs, shownAt), ballOf(kept, shownAt)];
    const fade = view.ball.at > now ? 0 : 0.5 ** (passed / glideHalf);
    const off = { x: (sight.off.x + from.x - to.x) * fade, y: (sight.off.y + from.y - to.y) * fade };
    // Your Own Touch Kicks At Once, As The Host Will
    const trail = own ? trailTo(sight.trail, own, now) : [];
    const known = kept.at(-1)!;
    const since = Math.max(at, known.at);
    const leg = own && now > since ? rollOn(known, view.mouths, since, now, [{ slot: 0, trail, dashing: own.dashing }]) : known;
    const legs = leg === known ? kept : [...kept, leg];
    const ball = ballOf(legs, shownAt);
    const shown = { x: ball.x + off.x, y: ball.y + off.y };
    // Round The Nearest Runner And Yours, Never Through
    for (const spot of [other === null ? null : page.positions?.[other], own]) {
        const apart = spot && ball.into === undefined ? Math.hypot(shown.x - spot.x, shown.y - spot.y) : Infinity;
        if (!spot || apart === 0 || apart >= touchReach) continue;
        shown.x = spot.x + ((shown.x - spot.x) / apart) * touchReach;
        shown.y = spot.y + ((shown.y - spot.y) / apart) * touchReach;
        Object.assign(off, { x: shown.x - ball.x, y: shown.y - ball.y });
    }
    // Turned About The Axis Across Its Way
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
    Object.assign(sight, { at: now, word: view.ball, legs, off, trail, last: shown });
    return { ...ball, ...shown, leg: legAt(legs, shownAt), patches: sight.patches };
};

// A Leather Ball, Some Px Up In The Air
const drawBallAt = (context: Paint, x: number, y: number, high: number, gold: boolean, patches: Sight["patches"]) => {
    const size = 1 + high / 260;
    const reach = ballRadius * size;
    context.save();
    disc(context, alpha(colours.chrome, 0.4 / size), x + 5 + high * 0.3, y + 8 + high * 0.5, ballRadius * 1.02, ballRadius * 0.9);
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

// Where The Net Stops A Ball That Went In
const inNet = (team: Team, y: number, age: number): Point => ({ x: (team ? pitch.right : pitch.left) + (team ? 1 : -1) * (ballRadius + (netDeep - ballRadius * 2 + 6) * ease(age / 260)), y });

const drawBall = (context: Paint, view: GoldenGoalView, page: DrawPage, golden: boolean) => {
    const now = Math.min(page.now, view.goAt + halfFor);
    const ball = seeBall(view, page);
    const left = view.goal ? view.goal.at + dropAfter - now : 0;
    // The Old Ball Fades From The Net As One Falls
    if (view.goal && view.goal.at < view.ball.at && left > -lead) {
        const rest = inNet(view.goal.team ? 0 : 1, view.goal.y, now - view.goal.at);
        context.globalAlpha = Math.min(1, (left + lead) / lead);
        drawBallAt(context, rest.x, rest.y, 0, view.goal.golden, ball.patches);
        context.globalAlpha = 1;
    }
    if (ball.into !== undefined) {
        const rest = inNet(ball.into, ball.y, now - ball.at);
        return drawBallAt(context, rest.x, rest.y, 0, golden || view.goal?.golden === true, ball.patches);
    }
    // Until The New One Drops, The Old Still Rolls In
    if (left > 0 && view.ball.at > view.goal!.at) {
        context.globalAlpha = ease((lead - left) / lead);
        drawBallAt(context, ball.x, ball.y, 190 * Math.min(1, left / lead) ** 2, golden, ball.patches);
        context.globalAlpha = 1;
        return;
    }
    // Earth Kicked Up, And A Streak Behind A Fast Ball
    const pace = Math.hypot(ball.speedX, ball.speedY);
    if (ball.leg.speedX || ball.leg.speedY) dust(context, terrain.tuft, ball.leg.x, ball.leg.y, 26, (now - ball.leg.at) / 420);
    for (let back = 6; back > 0; back--) {
        const share = 1 - back / 7;
        disc(context, alpha(golden ? colours.warning : terrain.cap, Math.min(0.16, pace / 9000) * share), ball.x - ball.speedX * back * 0.011, ball.y - ball.speedY * back * 0.011, ballRadius * (0.35 + 0.55 * share));
    }
    if (golden) drawGlow(context, ball.x, ball.y, 70, colours.warning);
    drawBallAt(context, ball.x, ball.y, 0, golden, ball.patches);
};

// Team Discs, Amber's Edge Broken, So Colour Is Never All
const drawDiscs = (context: Paint, view: GoldenGoalView, page: DrawPage) => {
    for (const team of both) {
        for (const slot of view.teams[team]) {
            const spot = page.positions?.[slot];
            if (!spot) continue;
            const yours = slot === page.you;
            disc(context, alpha(colours.chrome, 0.34), spot.x, spot.y + 3, discRadius + 2);
            disc(context, alpha(squads[team].colour, yours ? 0.42 : 0.28), spot.x, spot.y, discRadius);
            context.lineWidth = yours ? strokes.ring : strokes.thin;
            context.strokeStyle = alpha(squads[team].colour, yours ? 1 : 0.8);
            context.lineCap = "butt";
            if (team) context.setLineDash([13, 8.67]);
            context.beginPath();
            context.arc(spot.x, spot.y, discRadius - context.lineWidth / 2, 0, Math.PI * 2);
            context.stroke();
            context.setLineDash([]);
        }
    }
};

// One Line Over The Field In A Team's Colour
const bannerTop = 232;
const drawBanner = (context: Paint, text: string, team: Team | null, share: number) => {
    const width = textWidth(context, text, sizes.title, 700) + padding * 2 + 16;
    context.globalAlpha = ease(share);
    drawBoxes(context, [{ x: middle.x - width / 2, y: bannerTop, width, height: pillHeight, radius: radii.pill, tint: team === null ? null : squads[team].tint }], { fill: colours.popover });
    drawText(context, text, middle.x, bannerTop + pillHeight / 2, { size: sizes.title, weight: 700, colour: team === null ? colours.text : squads[team].colour, align: "center" });
    context.globalAlpha = 1;
};

// Arrows Run Over The Grass Toward The Goal You Attack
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
    const end = view.goAt + halfFor;
    if (view.endedAt !== null) {
        const [blue, amber] = view.score;
        const winner = blue === amber ? null : blue > amber ? 0 : 1;
        return drawBanner(context, winner === null ? (blue ? `The half ends ${blue} all` : "The half ends without a goal") : `${squads[winner].name} wins the half ${Math.max(blue, amber)} to ${Math.min(blue, amber)}`, winner, (now - end) / fadeFor);
    }
    // Which Way You Play, Until Play Is Under Way
    const played = now - view.goAt;
    if (played < 1200 && view.points[you] !== undefined && !isWatching(page) && (team !== undefined || view.half < halves)) {
        const share = Math.min((now - view.goAt + countFrom * 1000) / fadeFor + (view.half === 1 ? 99 : 0), (1200 - played) / fadeFor);
        if (team !== undefined) drawWay(context, team, now, ease(share));
        drawBanner(context, team === undefined ? "You play in the next half" : `You are ${squads[team].name}, score on the ${squads[team].way}`, team ?? null, share);
    }
    const { goal } = view;
    if (!goal) return;
    const age = now - goal.at;
    if (age >= 0 && age < dropAfter) {
        const size = 1 + 0.6 * (1 - ease(age / 220));
        context.save();
        context.globalAlpha = Math.min(1, age / 120, (dropAfter - age) / 300);
        context.translate(middle.x, middle.y - 130);
        context.scale(size, size);
        for (const [drop, colour] of [[5, colours.chrome], [0, goal.golden ? colours.warning : squads[goal.team].colour]] as const) drawText(context, goal.golden ? "Golden Goal" : "Goal", 0, drop, { size: sizes.huge, weight: 700, colour, align: "center" });
        context.restore();
        const name = goal.by === null ? null : goal.by === you ? "You" : nameOf(goal.by);
        drawBanner(context, name ? `${name} ${goal.by === you ? "score" : "scores"} for ${squads[goal.team].name}` : `A goal for ${squads[goal.team].name}`, goal.team, Math.min(age, dropAfter - age) / fadeFor);
    }
    // What It Paid, Over Everyone Who Won Something
    const worth = goal.golden ? 2 : 1;
    for (const slot of view.teams[goal.team]) {
        const spot = page.positions?.[slot];
        if (spot) drawPop(context, `+${slot === goal.by ? worth * 2 : worth}`, spot.x, spot.y - 44, age / 1.6, slot === goal.by ? colours.good : squads[goal.team].colour);
    }
};

export default {
    id: "goldenGoal",
    title: "Golden Goal",
    rule: "Score with your team, golden goals in the last 5s count double",
    blurb: "Two teams, one ball",
    track: "race",
    mouse: "run",
    level: true,
    noticeTop: 160,

    start: (slots, random, goAt, spots?, away?) => {
        const none = () => Object.fromEntries(slots.map((slot) => [slot, 0]));
        const game: GoldenGoalGame = { slots, random, half: 1, goAt, endedAt: null, teams: [[], []], mouths: [mouth, mouth], score: [0, 0], ball: newBall(goAt), goal: null, starts: {}, touched: [null, null], trails: {}, judgedTo: goAt, kickedAt: 0, knocked: {}, pauses: {}, told: false, points: none(), scored: none(), outnumbered: {}, together: {}, seen: {}, away };
        drawTeams(game);
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        game.seen = Object.fromEntries(game.slots.map((slot) => [slot, Math.round((lags[slot] ?? 0) / 10) * 10]));
        if (game.endedAt !== null) {
            if (game.half < halves && now >= game.endedAt + showFor) nextHalf(game, effects);
            return;
        }
        if (now < game.goAt) return;
        for (const slot of game.teams.flat()) game.trails[slot] = positions[slot] && trailTo(game.trails[slot] ?? [], positions[slot], now);
        // Only Rivals Bump, A Dash Shoves Them Off The Ball
        for (const blue of game.teams[0]) for (const amber of game.teams[1]) for (const { victim } of bump([blue, amber], positions, game.pauses, now, effects, shoveWith)) game.knocked[victim] = now + shoveStun;
        const end = game.goAt + halfFor;
        if (!game.told && now >= end - goldenFor - lead) {
            game.told = true;
            effects.push({ kind: "sound", name: "signal", at: end - goldenFor });
        }
        const time = now - lateOf(positions, lags);
        if (dead(game)) {
            const dropAt = game.goal!.at + dropAfter;
            if (now >= dropAt - lead && dropAt < end) {
                Object.assign(game, { ball: newBall(dropAt), touched: [null, null], judgedTo: dropAt });
                effects.push({ kind: "sound", name: "drop", at: dropAt });
            }
        } else judge(game, positions, Math.min(time, end), effects);
        if (time >= end) endHalf(game, effects);
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.half < halves ? breakFor : showFor) : now < game.goAt ? game.goAt : game.goAt + halfFor,
        half: game.half,
        goAt: game.goAt,
        endedAt: game.endedAt,
        teams: game.teams,
        mouths: game.mouths,
        score: game.score,
        ball: game.ball,
        goal: game.goal,
        starts: game.starts,
        points: game.points,
        seen: game.seen,
    }),

    // Names Hide The Ball, So None While It Rolls
    marks: (game, now) => {
        const unnamed = now >= game.goAt && game.endedAt === null && !dead(game);
        return Object.fromEntries(game.slots.map((slot) => [slot, { unnamed, ghost: !game.teams.flat().includes(slot), knocked: now < (game.knocked[slot] ?? 0) }]));
    },

    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], speed, walls: wallsOf(view.mouths), frozen: now < view.goAt || now >= view.goAt + halfFor }),

    // Two Chase It, One Keeps Goal, The Rest Wait Ahead
    bot: (view, { slot, now, at, positions, luck }) => {
        const team = both.find((each) => view.teams[each].includes(slot));
        if (team === undefined || now < view.goAt + 100 + luck(`start ${view.half}`) * 250 || now >= view.goAt + halfFor) return null;
        const way = team ? -1 : 1;
        const own = { x: team ? pitch.right : pitch.left, y: middle.y };
        // Back To The Middle While It Lies In A Net
        const ballIn = (milliseconds: number) => (dead(view) ? newBall(now) : ballAt(view.ball, view.mouths, now + milliseconds));
        const here = ballIn(0);
        const away = (spot: Point) => Math.hypot(spot.x - here.x, spot.y - here.y);
        // Where It Can Be Met, Guessed Closer Each Time
        let ball = here;
        for (let guess = 0; guess < 4; guess++) ball = ballIn(Math.min(1500, (Math.max(0, Math.hypot(ball.x - at.x, ball.y - at.y) - touchReach) / speed) * 1000));
        const mates = view.teams[team].filter((mate) => positions[mate]).sort((one, other) => Math.floor(away(positions[one]!) / 90) - Math.floor(away(positions[other]!) / 90) || one - other);
        const place = mates.indexOf(slot);
        const keeper = mates.slice(mates.length > 2 ? 1 : 2).reduce<number | null>((last, mate) => (last === null || Math.abs(positions[mate]!.x - own.x) < Math.abs(positions[last]!.x - own.x) ? mate : last), null);
        if (slot === keeper) {
            // A Moment Late, So A Quick Shot Beats Them
            const seen = ballIn(-300);
            return { x: own.x + (seen.x - own.x) * 0.2, y: own.y + (seen.y - own.y) * 0.4 };
        }
        const side = place % 2 ? 1 : -1;
        const aim = { x: team ? pitch.left - netDeep : pitch.right + netDeep, y: middle.y + side * luck(`aim ${Math.floor(now / 1200)}`) * 120 };
        const far = Math.hypot(aim.x - ball.x, aim.y - ball.y) || 1;
        const [toX, toY] = [(aim.x - ball.x) / far, (aim.y - ball.y) / far];
        if (dead(view)) return { x: middle.x - way * (90 + place * 70), y: middle.y + side * place * 90 };
        if (place > 1) return { x: ball.x + (aim.x - ball.x) * 0.5, y: middle.y + side * (110 + luck(`wing ${view.half}`) * 120) };
        const along = (ball.x - at.x) * toX + (ball.y - at.y) * toY;
        const aside = (ball.y - at.y) * toX - (ball.x - at.x) * toY;
        // Behind It Already, Straight Through, Dashing When Lined Up
        if (along > 15 && Math.abs(aside) < along * 0.7) return { x: ball.x + toX * 150, y: ball.y + toY * 150, dash: away(at) < touchReach + 70 && Math.abs(aside) < 18 && luck(`dash ${Math.floor(now / 400)}`) < 0.6 };
        // Round It First, Never Into A Net
        const clear = touchReach + 34;
        const round = along < touchReach ? (aside > 0 ? -1 : 1) * clear : 0;
        return { x: Math.max(pitch.left, Math.min(pitch.right, ball.x - toX * clear - toY * round)), y: ball.y - toY * clear + toX * round };
    },

    draw: (context, view, page) => {
        const now = Math.min(page.now, view.goAt + halfFor);
        const golden = now >= view.goAt + halfFor - goldenFor && view.endedAt === null;
        drawLayer(context, "goldenGoal", "village", paintVillage);
        drawScarves(context, view, page.now);
        drawFlags(context, page.now);
        drawScoreboard(context, view, golden, page.now);
        drawDiscs(context, view, page);
        drawBall(context, view, page, golden);
        for (const team of both) drawGoal(context, view, team, golden, page.now);
        drawWords(context, view, page);
        // The Party Counts In The First Half, This The Others
        const left = view.goAt - page.now;
        if (view.half > 1 && left > 0 && left <= countFrom * 1000) drawCount(context, String(Math.ceil(left / 1000)), Math.ceil(left / 1000) * 1000 - left);
        else if (view.half > 1 && left <= 0 && -left < goFor) drawCount(context, "Go", -left);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.half === halves && game.endedAt !== null && now >= game.endedAt + showFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Golden Boot",
        lines: ["Right place, right time", "The net knows them by name"],
        lowest: false,
        entries: game.slots.filter((slot) => game.scored[slot] > 0).map((slot) => ({ slot, value: game.scored[slot], text: countText(game.scored[slot], "Goal") })),
    }),
} satisfies MiniGame<GoldenGoalGame, GoldenGoalView>;

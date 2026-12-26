import { type BySlot, type DrawPage, type Effect, type MiniGame, type MiniGameState, type Point, type Random, isClick, pointing } from "../Contract.ts";
import { apart, clamp, nearestOn } from "../Geometry.ts";
import { drawMarker, drawMarkers, lookOf } from "../Players.ts";
import { between, newSeed, pick, seeded, shuffle, whole } from "../Random.ts";
import { type Paint, type Spot, block, disc, flood, line, ring, shade, shape, stars, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardWidth, colours, countText, domed, drawFinds, drawGlow, drawLayer, drawNotice, drawPop, drawRound, drawStill, drawText, ease, fadeFor, pillHeight, pointerSize, sizes, terrain, phaseOf } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { answerFor, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { drawArcade, drawHopping, drawLit, drawPegs, drawSpinners, drawVelvet, stirArcade } from "../Toy/Places/Plinko.ts";
import { layAhead } from "../Toy/Toys.ts";
import { type Rotor, armRadius, armsAt, drawRotor, hubRadius, spinSpeed } from "./MiniGolf.ts";

interface Drop {
    seed: number;
    kind: Kind;
    round: number;
    at: number;
    until: number;
}

type Starts = { [slot: number]: Point };

interface Fall {
    starts: Starts;
    at: number;
}

export interface PlinkoGame extends MiniGameState {
    random: Random;
    order: Kind[];
    drop: Drop;
    next: Drop | null;
    picks: Map<number, number>;
    fall: Fall | null;
    paid: Set<number>;
    nextAt: number;
    points: BySlot;
    jackpots: BySlot;
}

interface PlinkoView {
    endsAt: number;
    drop: Drop;
    next: Drop | null;
    picked: number[];
    fall: Fall | null;
    points: BySlot;
}

export const rounds = 8;
export const pickFor = 5000;
export const dropAfter = 300;
export const showFor = 2000;
export const hopEvery = 1000;

export const slotCount = 9;
const slotWide = 116;
export const field = { left: 438, right: 438 + slotCount * slotWide, top: 190, sills: 826, floor: 948 };
export const ballRadius = 17;
export const dropY = 228;
const landsAt = field.sills + 46;

export const values = [0, 1, 1, 2, 3, 4, 5, 7, 10];
export const jackpot = 10;

const gravity = 900;
const keeps = { peg: 0.5, bumper: 0.72, rail: 0.35, slider: 0.75, ball: 0.6 };
const stepFor = 1000 / 120;
const stepSeconds = 1 / 120;
export const fallMost = 9000;
const patience = 6500;
const stuckSteps = 70;

const pegGap = 87;
const pegRadius = 9;
const railRadius = 7;
const slider = { half: 46, radius: 12, turn: 7000 };

interface Rail {
    from: Point;
    to: Point;
}

export interface BoardLook {
    back: readonly string[];
    rail: string;
    rays: string;
}

const looks: readonly BoardLook[] = [
    { back: ["#16263f", "#1f2a52", "#2a2250"], rail: "#5d86c9", rays: "#7f8fe0" },
    { back: ["#10343a", "#17454a", "#1c3a52"], rail: "#4f9c95", rays: "#6fd0c8" },
    { back: ["#341b3e", "#462250", "#2f2050"], rail: "#a366b5", rays: "#c98ae0" },
    { back: ["#401d2c", "#54263a", "#3a1f45"], rail: "#b85c6c", rays: "#e08a9a" },
    { back: ["#143626", "#1c4a34", "#17404a"], rail: "#5c9a5e", rays: "#8ad08c" },
    { back: ["#3d2a16", "#53381c", "#4a2a2a"], rail: "#b5823f", rays: "#e0b36f" },
];

interface Peg extends Point {
    radius: number;
    kept: number;
}

export interface Board {
    pegs: Peg[];
    rails: Rail[];
    wheels: Rotor[];
    sliders: number[];
    hops: boolean;
    values: number[];
    look: number;
}

type Raw = readonly [x: number, y: number, radius?: number];
type Ends = readonly [fromX: number, fromY: number, toX: number, toY: number];
interface Plan {
    pegs: Raw[];
    rails?: Ends[];
    wheels?: Raw[];
    sliders?: number[];
    hops?: boolean;
}

const wide = field.right - field.left;
const acrossAt = (share: number): number => field.left + share * wide;
const rowsAt = (from: number, count: number, every = 64): number[] => Array.from({ length: count }, (_, row) => from + row * every);
const ringOf = (x: number, y: number, reach: number, count: number, turn: number): Raw[] => Array.from({ length: count }, (_, part): Raw => [x + Math.cos(turn + (part * Math.PI * 2) / count) * reach, y + Math.sin(turn + (part * Math.PI * 2) / count) * reach]);

const pegRows = (random: Random, rows: readonly number[], gone = 0.1, big = 0.07): Raw[] =>
    rows.flatMap((y, row) =>
        Array.from({ length: 12 }, (_, column): Raw => [field.left + (column + (row % 2 ? 1 : 0.5)) * pegGap, y])
            .filter(([x]) => x < field.right && random() >= gone)
            .map(([x, spot]): Raw => (random() < big ? [x, spot, 22] : [x + between(random, -7, 7), spot + between(random, -7, 7)])),
    );

const staggered = (tops: readonly number[], wider: number): Raw[] => tops.flatMap((y, row) => Array.from({ length: row % 2 ? wider - 1 : wider }, (_, column): Raw => [acrossAt((column + (row % 2 ? 1 : 0.5)) / wider), y]));

const kinds = {
    rows: (random) => ({ pegs: pegRows(random, rowsAt(306, 8)) }),
    diamonds: (random) => {
        const [high, odd] = [between(random, 66, 72), whole(random, 0, 7)];
        return { pegs: staggered([372, 545, 718], 3).flatMap(([x, y], index): Raw[] => (index === odd ? [[x, y, 34]] : [[0, -1], [0.5, -0.5], [1, 0], [0.5, 0.5], [0, 1], [-0.5, 0.5], [-1, 0], [-0.5, -0.5], [0, 0]].map(([across, down]): Raw => [x + across * 90, y + down * high]))) };
    },
    waves: (random) => {
        const [high, long, late] = [between(random, 30, 44), between(random, 80, 130), random() * 6];
        return { pegs: rowsAt(340, 5, 98).flatMap((y, row) => Array.from({ length: 16 }, (_, column): Raw => [field.left + (column + (row % 2 ? 1 : 0.5)) * 65, y + Math.sin((column * 65) / long + late) * high])) };
    },
    flowers: (random) => ({ pegs: staggered([382, 556, 730], pick(random, [3, 4])).flatMap(([x, y], index): Raw[] => [[x, y, index % 2 ? 22 : 26], ...ringOf(x, y, 76, 6, random() * 2)]) }),
    leaves: (random) => {
        const lean = between(random, 14, 20);
        return { pegs: pegRows(random, [756], 0.05, 0), rails: rowsAt(310, 5, 90).flatMap((y, row) => Array.from({ length: row % 2 ? 7 : 8 }, (_, column): Ends => { const [x, side] = [acrossAt((column + (row % 2 ? 1 : 0.5)) / 8), (row + (row % 2 ? column : 0)) % 2 ? 1 : -1]; return [x - 22, y - side * lean, x + 22, y + side * lean]; })) };
    },
    domes: (random) => ({
        pegs: staggered([424, 594, 764], 4).map(([x, y]): Raw => [x, y]),
        rails: staggered([340, 510, 680], pick(random, [4, 5])).flatMap(([x, y]) => Array.from({ length: 6 }, (_, part): Ends => { const [from, to] = [part, part + 1].map((step) => Math.PI * (1.08 + step * 0.14)); return [x + Math.cos(from) * 58, y + Math.sin(from) * 52 + 24, x + Math.cos(to) * 58, y + Math.sin(to) * 52 + 24]; })),
    }),
    funnels: (random) => {
        const steep = between(random, 66, 88);
        return {
            rails: [[0.25, 310], [0.75, 310], [0.5, 462], [0.02, 462], [0.98, 462], [0.25, 614], [0.75, 614]].flatMap(([share, y]) => [-1, 1].filter((side) => share > 0.1 && share < 0.9 || (share < 0.5 ? side > 0 : side < 0)).map((side): Ends => [acrossAt(share) + side * 168, y, acrossAt(share) + side * 44, y + steep])),
            pegs: [...[[0.25, 430], [0.75, 430], [0.5, 582], [0.25, 734], [0.75, 734]].map(([share, y]): Raw => [acrossAt(share), y, 14]), ...pegRows(random, [760], 0.15, 0)],
        };
    },
    rings: (random) => {
        const [x, y] = [acrossAt(between(random, 0.36, 0.64)), 545];
        return { pegs: [[x, y, 40], ...[[118, 9], [202, 15], [286, 21], [370, 27], [454, 33], [538, 39], [622, 45]].flatMap(([reach, count], index) => ringOf(x, y, reach, count, index * 0.3))].filter((spot) => spot[1]! > 285 && spot[1]! < 785) as Raw[] };
    },
    wheels: (random) => ({ wheels: staggered([372, 540, 708], pick(random, [3, 4])).filter((_, index) => index !== 1 || random() < 0.7), pegs: pegRows(random, rowsAt(306, 8), 0, 0) }),
    sliders: (random) => ({ sliders: [434, 562, 690], pegs: pegRows(random, [306, 370, 498, 626, 754], 0.08, 0.05) }),
    hops: (random) => ({ hops: true, pegs: pegRows(random, rowsAt(310, 6, 88), 0.06, 0.12) }),
    zigzag: (random) => {
        const [count, lean] = [pick(random, [4, 5]), between(random, 46, 56)];
        const half = wide / count / 2 - 46;
        return { pegs: [], rails: rowsAt(346, 4, 124).flatMap((y, row) => Array.from({ length: count + 1 }, (_, column): Ends => { const [x, side] = [acrossAt((column + (row % 2 ? 0.5 : 0)) / count), row % 2 ? -1 : 1]; return [x - half, y - side * lean, x + half, y + side * lean]; }).filter(([from, , to]) => (row % 2 ? from > field.left + 40 : from > field.left - 120) && (row % 2 ? to < field.right + 120 : to < field.right - 40))) };
    },
    bowls: (random) => {
        const [left, middle, right] = [between(random, 0.2, 0.3), between(random, 0.46, 0.54), between(random, 0.7, 0.8)].map(acrossAt);
        const low = between(random, 440, 480);
        return { rails: [[field.left - 4, 326, left - 62, low], [middle, 326, left + 62, low], [middle, 326, right - 62, low], [field.right + 4, 326, right + 62, low]], pegs: pegRows(random, rowsAt(548, 4, 70), 0.04, 0.05) };
    },
    bumpers: (random) => {
        const spots: Raw[] = [];
        for (let tries = 0; tries < 260 && spots.length < 14; tries++) {
            const [x, y, radius] = [between(random, field.left + 80, field.right - 80), between(random, 330, 740), between(random, 28, 46)];
            if (spots.every(([otherX, otherY, other = 0]) => apart({ x, y }, { x: otherX, y: otherY }) > radius + other + 58)) spots.push([x, y, radius]);
        }
        return { pegs: spots };
    },
    channels: (random) => {
        const walls = [0.24, 0.5, 0.76].map((share) => acrossAt(share) + between(random, -18, 18));
        const lanes = shuffle(random, [0, 1, 2, 3]);
        const inside = (lane: number, share: number) => { const [from, to] = [[field.left, ...walls][lane], [...walls, field.right][lane]]; return from + (to - from) * share; };
        return {
            rails: [...walls.map((x): Ends => [x, 316, x, 640]), ...rowsAt(372, 4, 84).map((y, row): Ends => (row % 2 ? [inside(lanes[0], 0.48), y + 26, inside(lanes[0], 1), y - 26] : [inside(lanes[0], 0), y - 26, inside(lanes[0], 0.52), y + 26]))],
            pegs: [...rowsAt(380, 4, 78).flatMap((y, row) => (row % 2 ? [0.26, 0.74] : [0.5]).map((share): Raw => [inside(lanes[1], share), y])), ...[400, 560].map((y, row): Raw => [inside(lanes[2], row ? 0.38 : 0.62), y, 36]), ...pegRows(random, [704, 768], 0.05, 0)],
        };
    },
    pines: (random) => ({
        rails: shuffle(random, [0.17, 0.5, 0.83]).flatMap((share, index) => [0, 1, 2].flatMap((tier) => [-1, 1].map((side): Ends => { const [x, y, half] = [acrossAt(share), 316 + index * 34 + tier * 118, 50 + tier * 24]; return [x, y, x + side * half, y + half * 0.8]; }))),
        pegs: [...[0.335, 0.665, 0.03, 0.97].flatMap((share) => rowsAt(330, 5, 88).map((y, row): Raw => [acrossAt(share) + (row % 2 ? 22 : -22), y])), ...pegRows(random, [768], 0.05, 0)],
    }),
} satisfies { [kind: string]: (random: Random) => Plan };

type Kind = keyof typeof kinds;
export const calm: Kind[] = ["rows", "diamonds", "waves", "flowers", "leaves", "domes", "funnels", "rings"];
export const lively: Kind[] = ["wheels", "sliders", "hops", "zigzag", "bowls", "bumpers", "channels", "pines"];

export const roomFor = ballRadius * 2 + 2;
const gapTo = (board: Pick<Board, "pegs" | "rails" | "wheels" | "sliders">, peg: Peg): number =>
    Math.min(
        ...board.pegs.map((other) => apart(other, peg) - other.radius),
        ...board.rails.map(({ from, to }) => apart(nearestOn(from, to, peg), peg) - railRadius),
        ...board.wheels.map((wheel) => apart(wheel, peg) - wheel.reach),
        ...board.sliders.map((y) => Math.abs(peg.y - y) - slider.radius),
    ) - peg.radius;

const boards = new Map<string, Board>();
export const boardOf = ({ seed, round, kind }: Pick<Drop, "seed" | "round" | "kind">): Board => {
    const key = `${seed} ${round} ${kind}`;
    const known = boards.get(key);
    if (known) return known;
    const random = seeded(seed);
    const { pegs, rails = [], wheels = [], sliders = [], hops = false }: Plan = kinds[kind](random);
    const mirrored = random() < 0.5;
    const flip = (x: number): number => Math.round(mirrored ? boardWidth - x : x);
    const board: Board = {
        pegs: [],
        rails: rails.map(([fromX, fromY, toX, toY]) => ({ from: { x: flip(fromX), y: Math.round(fromY) }, to: { x: flip(toX), y: Math.round(toY) } })),
        wheels: wheels.map(([x, y], index) => ({ x: flip(x), y, reach: 66, turn: index % 2 ? 1 : -1 })),
        sliders,
        hops,
        values: shuffle(random, values).map((value) => (round === rounds ? value * 2 : value)),
        look: whole(random, 0, looks.length - 1),
    };
    for (const y of rowsAt(306, 4, 128)) for (const x of [field.left, field.right]) {
        const peg = { x, y, radius: 30, kept: keeps.peg };
        if (gapTo(board, peg) >= roomFor) board.pegs.push(peg);
    }
    for (const [x, y, radius = pegRadius] of pegs) {
        const peg = { x: flip(x), y: Math.round(y), radius: Math.round(radius), kept: radius > 24 ? keeps.bumper : keeps.peg };
        if (Math.min(peg.x - field.left, field.right - peg.x) - radius >= roomFor && gapTo(board, peg) >= roomFor) board.pegs.push(peg);
    }
    if (boards.size > 20) boards.clear();
    boards.set(key, board);
    return board;
};

export const slidersAt = ({ sliders }: Pick<Board, "sliders">, since: number): Point[] =>
    sliders.map((y, index) => {
        const turns = since / slider.turn + 1 + index * 0.37;
        const part = (turns % 0.5) * 2;
        const most = wide / 2 - slider.half - slider.radius - ballRadius * 2 - 8;
        return { x: boardWidth / 2 + (turns % 1 < 0.5 ? 1 : -1) * 4 * part * (1 - part) * most, y };
    });

const slotAt = (x: number): number => clamp(Math.floor((x - field.left) / slotWide), 0, slotCount - 1);
export const slotX = (slot: number): number => field.left + (slot + 0.5) * slotWide;

const hopsAt = (drop: Drop, now: number): number => (boardOf(drop).hops ? Math.max(0, Math.floor((now - drop.at) / hopEvery)) : 0);
export const worthAt = (drop: Drop, slot: number, at: number): number => boardOf(drop).values[(((slot - hopsAt(drop, at)) % slotCount) + slotCount) % slotCount];

interface Landing {
    slot: number;
    at: number;
    place: number;
}

interface Fallen {
    paths: { [slot: number]: Point[] };
    landings: { [slot: number]: Landing };
    hits: (Point & { slot: number; at: number })[];
    endsAt: number;
}

export const fallOf = (drop: Drop, { starts, at }: Fall, most = fallMost): Fallen => {
    const board = boardOf(drop);
    const { pegs, rails, wheels } = board;
    const slots = Object.keys(starts).map(Number);
    const balls = slots.map((slot, index) => ({ slot, index, x: starts[slot].x, y: starts[slot].y, speedX: 0, speedY: 0, lowest: starts[slot].y, since: 0, landed: false }));
    const fallen: Fallen = { paths: Object.fromEntries(balls.map(({ slot, x, y }) => [slot, [{ x, y }]])), landings: {}, hits: [], endsAt: at };
    const heaped = Array.from({ length: slotCount }, () => 0);
    const steps = (most * 120) / 1000;
    const bounce = (ball: (typeof balls)[number], x: number, y: number, radius: number, kept: number, time: number, slideX = 0, slideY = 0) => {
        const [offX, offY, reach] = [ball.x - x, ball.y - y, radius + ballRadius];
        const squared = offX * offX + offY * offY;
        if (squared >= reach * reach || squared === 0 || (y < field.sills && time > at + patience)) return;
        const away = Math.sqrt(squared);
        ball.x = x + (offX / away) * reach;
        ball.y = y + (offY / away) * reach;
        const into = ((ball.speedX - slideX) * offX + (ball.speedY - slideY) * offY) / away;
        if (into >= 0) return;
        ball.speedX -= (into * (1 + kept) * offX) / away;
        ball.speedY -= (into * (1 + kept) * offY) / away;
        if (into < -90) fallen.hits.push({ slot: ball.slot, at: time, x: Math.round(x), y: Math.round(y) });
    };
    const bump = (one: (typeof balls)[number], other: (typeof balls)[number]) => {
        const [offX, offY] = [other.x - one.x, other.y - one.y];
        const squared = offX * offX + offY * offY;
        if (squared >= 4 * ballRadius * ballRadius) return;
        const away = Math.sqrt(squared);
        const [lineX, lineY] = away > 0 ? [offX / away, offY / away] : [1, 0];
        const push = ballRadius - away / 2;
        one.x -= lineX * push;
        one.y -= lineY * push;
        other.x += lineX * push;
        other.y += lineY * push;
        const into = (other.speedX - one.speedX) * lineX + (other.speedY - one.speedY) * lineY;
        if (into >= 0) return;
        const give = (into * (1 + keeps.ball)) / 2;
        one.speedX += give * lineX;
        one.speedY += give * lineY;
        other.speedX -= give * lineX;
        other.speedY -= give * lineY;
    };
    for (let step = 1; step <= steps && balls.some((ball) => !ball.landed); step++) {
        const time = Math.round(at + step * stepFor);
        const [was, now] = [slidersAt(board, time - stepFor - drop.at), slidersAt(board, time - drop.at)];
        const free = balls.filter((ball) => !ball.landed);
        for (const ball of free) {
            const stuck = Math.floor((step - ball.since) / stuckSteps);
            if (stuck) ball.speedX += ((ball.index + stuck) % 2 ? 1 : -1) * 8;
            ball.speedY += gravity * stepSeconds;
            ball.x += ball.speedX * stepSeconds;
            ball.y += ball.speedY * stepSeconds;
            for (const peg of pegs) if (ball.y > peg.y - 64 && ball.y < peg.y + 64) bounce(ball, peg.x, peg.y, peg.radius, peg.kept, time);
            for (const { from, to } of rails) {
                if (ball.y < Math.min(from.y, to.y) - 26 || ball.y > Math.max(from.y, to.y) + 26) continue;
                const { x, y } = nearestOn(from, to, ball);
                bounce(ball, x, y, railRadius, keeps.rail, time);
            }
            for (const wheel of wheels) {
                if (Math.abs(ball.x - wheel.x) > wheel.reach + 40 || Math.abs(ball.y - wheel.y) > wheel.reach + 40) continue;
                bounce(ball, wheel.x, wheel.y, hubRadius, keeps.peg, time);
                for (const { from, to } of armsAt(wheel, time - drop.at)) {
                    const { x, y } = nearestOn(from, to, ball);
                    bounce(ball, x, y, armRadius, keeps.peg, time, -wheel.turn * spinSpeed * (y - wheel.y), wheel.turn * spinSpeed * (x - wheel.x));
                }
            }
            for (const [index, { x, y }] of now.entries()) if (ball.y > y - 50 && ball.y < y + 50) bounce(ball, clamp(ball.x, x - slider.half, x + slider.half), y, slider.radius, keeps.slider, time, (x - was[index].x) / stepSeconds);
            if (ball.y > field.sills - ballRadius - 5) for (let sill = 1; sill < slotCount; sill++) bounce(ball, field.left + sill * slotWide, Math.max(ball.y, field.sills), 5, keeps.peg, time);
            if (ball.x >= field.left + ballRadius && ball.x <= field.right - ballRadius) continue;
            ball.speedX = (ball.x < boardWidth / 2 ? 1 : -1) * Math.abs(ball.speedX) * keeps.peg;
            ball.x = clamp(ball.x, field.left + ballRadius, field.right - ballRadius);
        }
        const bumping = free.filter((ball) => step - ball.since < stuckSteps);
        for (let first = 0; first < bumping.length; first++) for (let second = first + 1; second < bumping.length; second++) bump(bumping[first], bumping[second]);
        for (const ball of free) {
            ball.x = clamp(ball.x, field.left + ballRadius, field.right - ballRadius);
            if (ball.y > ball.lowest + 8) [ball.lowest, ball.since] = [ball.y, step];
            fallen.paths[ball.slot].push({ x: ball.x, y: ball.y });
            if (ball.y < landsAt) continue;
            const slot = slotAt(ball.x);
            ball.landed = true;
            fallen.landings[ball.slot] = { slot, at: time, place: heaped[slot]++ };
            fallen.endsAt = time;
        }
    }
    return fallen;
};

export const startsOf = (picks: ReadonlyMap<number, number>): Starts => {
    const starts: Starts = {};
    for (const [slot, x] of picks) {
        let y = dropY;
        while (Object.values(starts).some((other) => Math.abs(other.x - x) < ballRadius * 2 && Math.abs(other.y - y) < ballRadius * 2)) y -= ballRadius * 2 + 4;
        starts[slot] = { x, y };
    }
    return starts;
};

const spotFrom = ({ x }: Point): number | null => (x < field.left - 40 || x > field.right + 40 ? null : Math.round(clamp(x, field.left + ballRadius, field.right - ballRadius)));

const falls = new WeakMap<Fall, Fallen>();
const fallenOf = (drop: Drop, fall: Fall): Fallen => {
    const fallen = falls.get(fall) ?? fallOf(drop, fall);
    falls.set(fall, fallen);
    return fallen;
};

const orderOf = (random: Random): Kind[] => {
    const [still, moving] = [shuffle(random, calm), shuffle(random, lively)];
    return [still[0], still[1], moving[0], still[2], moving[1], still[3], moving[2], moving[3]];
};

const dropOf = (random: Random, order: readonly Kind[], round: number, at: number): Drop => ({ seed: newSeed(random), kind: order[round - 1], round, at, until: at + pickFor });

const startDrop = (game: PlinkoGame, next: Drop, effects: Effect[]) => {
    Object.assign(game, { drop: next, next: null, picks: new Map(), fall: null, paid: new Set() });
    effects.push({ kind: "note", text: `Started Round ${game.drop.round} Of ${rounds}` });
};

const lock = (game: PlinkoGame, effects: Effect[]) => {
    const { drop } = game;
    game.fall = { starts: startsOf(new Map([...game.picks].filter(([slot]) => game.slots.includes(slot)))), at: drop.until + dropAfter };
    const { hits, landings, endsAt } = fallenOf(drop, game.fall);
    game.nextAt = endsAt + showFor;
    game.next = drop.round < rounds ? dropOf(game.random, game.order, drop.round + 1, game.nextAt) : null;
    effects.push({ kind: "sound", name: "glide", at: game.fall.at });
    for (const { slot, at } of hits) effects.push({ kind: "sound", name: "tick", slot, at });
    for (const [slot, landing] of Object.entries(landings)) {
        const value = worthAt(drop, landing.slot, landing.at);
        effects.push({ kind: "sound", name: value >= jackpot ? "perfect" : value ? "coin" : "miss", slot: Number(slot), at: landing.at });
    }
};

const isJackpot = (drop: Drop, { slot, at }: Landing) => worthAt(drop, slot, at) === Math.max(...boardOf(drop).values);

const pay = (game: PlinkoGame, fall: Fall, now: number) => {
    for (const [key, landing] of Object.entries(fallenOf(game.drop, fall).landings)) {
        const slot = Number(key);
        if (now < landing.at || game.paid.has(slot) || !game.slots.includes(slot)) continue;
        game.paid.add(slot);
        game.points[slot] += worthAt(game.drop, landing.slot, landing.at);
        if (isJackpot(game.drop, landing)) game.jackpots[slot] += 1;
    }
};

let chosen: { clickedAt: number; x: number | null } = { clickedAt: 0, x: null };
export const yourSpot = ({ drop }: Pick<PlinkoView, "drop">, { now, secret, clickedAt, pointer }: Pick<DrawPage, "now" | "secret" | "clickedAt" | "pointer">): number | null => {
    if (clickedAt !== undefined && pointer && clickedAt !== chosen.clickedAt) chosen = { clickedAt, x: clickedAt >= drop.at && clickedAt < drop.until ? spotFrom(pointer) : null };
    return chosen.x !== null && chosen.clickedAt >= drop.at && now < chosen.clickedAt + answerFor ? chosen.x : typeof secret === "number" ? secret : null;
};

const windowPane = (context: Paint, x: number, y: number, width: number, height: number, paint: () => void) => {
    block(context, terrain.timber, x - 20, y - 20, width + 40, height + 40, 34);
    block(context, terrain.trunk, x - 13, y - 13, width + 26, height + 26, 28);
    context.save();
    context.beginPath();
    context.roundRect(x, y, width, height, 20);
    context.clip();
    wash(context, [terrain.water, terrain.slate, "#8d5d74", terrain.tile, terrain.lava], x, y, width, height * 0.66);
    paint();
    context.restore();
    block(context, terrain.trunk, x + width / 2 - 6, y, 12, height, 0);
    block(context, terrain.trunk, x, y + height * 0.36, width, 10, 0);
    block(context, terrain.trunk, x - 28, y + height + 12, width + 56, 18, 8);
};

const paintSea = (context: Paint, random: Random, x: number, y: number, width: number, height: number, sunAt: number) => {
    wash(context, [terrain.shoal, terrain.water, "#16303f"], x, y, width, height);
    for (let glitter = 0; glitter < 34; glitter++) {
        const down = random();
        block(context, alpha(terrain.lava, 0.8 - down * 0.5), sunAt - 20 - down * 40 + between(random, -14, 14), y + 4 + down * (height - 10), between(random, 24, 70), 3, 2);
    }
};

const wheel = { x: 210, y: 306, radius: 88, cabins: 10 };
const glass = { left: 72, top: 566, width: 276, height: 232 };

const plush = (context: Paint, x: number, y: number, size: number, fur: string, belly: string, long: boolean) => {
    for (const side of [-1, 1]) disc(context, fur, x + side * (long ? 8 : 15) * size, y - (long ? 34 : 24) * size, (long ? 6 : 9) * size, (long ? 19 : 9) * size, side * 0.2);
    disc(context, fur, x, y + 14 * size, 21 * size, 19 * size);
    disc(context, belly, x, y + 18 * size, 12 * size, 12 * size);
    disc(context, fur, x, y - 8 * size, 19 * size, 17 * size);
    for (const side of [-1, 1]) disc(context, colours.chrome, x + side * 7 * size, y - 10 * size, 2.6 * size);
    disc(context, belly, x, y - 3 * size, 7 * size, 5 * size);
    disc(context, colours.chrome, x, y - 5 * size, 2.6 * size, 2 * size);
};

const paintClaw = (context: Paint, random: Random) => {
    const { left, top, width, height } = glass;
    shade(context, left + width / 2, 990, 190, 26);
    block(context, terrain.slate, left - 26, top - 62, width + 52, 470, 26);
    block(context, terrain.cliff, left - 14, top - 50, width + 28, 44, 14);
    for (let light = 0; light < 7; light++) disc(context, colours.warning, left + 12 + light * 42, top - 28, 8);
    block(context, "#22344f", left, top, width, height, 14);
    wash(context, [alpha("#7ab7e8", 0.5), alpha("#7ab7e8", 0.08)], left, top, width, height, 14);
    const furs = [[terrain.bloom, terrain.sail], [terrain.plank, terrain.sail], [terrain.capShade, terrain.cap], [terrain.leaf, terrain.sail], [terrain.macaw, terrain.cap]];
    for (const [row, count, foot] of [[0, 5, 742], [1, 6, 772]] as const) for (let toy = 0; toy < count; toy++) {
        const [fur, belly] = furs[(toy * 2 + row * 3) % furs.length];
        plush(context, left + (width * (toy + 0.5)) / count + between(random, -6, 6), foot + between(random, -6, 6), between(random, 0.9, 1.15), fur, belly, (toy + row) % 3 === 0);
    }
    block(context, terrain.cliff, left - 26, top + height, width + 52, 24, 8);
    block(context, terrain.shade, left - 12, top + height + 36, width + 24, 112, 12);
    block(context, terrain.drift, left + 26, top + height + 52, 110, 14, 7);
    line(context, terrain.drift, 7, [[left + 56, top + height + 52], [left + 60, top + height + 24]]);
    disc(context, domed(context, terrain.lava, left + 60, top + height + 18, 12), left + 60, top + height + 18, 12);
    for (const [button, colour] of [[0, terrain.leaf], [1, terrain.gold]] as const) disc(context, domed(context, colour, left + 104 + button * 34, top + height + 56, 11), left + 104 + button * 34, top + height + 56, 11);
    block(context, colours.chrome, left + 168, top + height + 48, 92, 84, 12);
    block(context, terrain.cliff, left + 176, top + height + 56, 76, 30, 8);
};

const screens = [{ x: 1564, hull: terrain.tile, glow: "#63c7e8" }, { x: 1726, hull: terrain.pool, glow: "#f0a35c" }];
const paintCabinets = (context: Paint) => {
    for (const { x, hull } of screens) {
        shade(context, x + 72, 988, 100, 22);
        shape(context, hull, [[x, 980], [x, 560], [x + 12, 520], [x + 132, 520], [x + 144, 560], [x + 144, 980]], 20);
        block(context, colours.chrome, x + 14, 534, 116, 40, 10);
        for (let light = 0; light < 4; light++) disc(context, [colours.warning, terrain.sail][light % 2], x + 34 + light * 25, 554, 7);
        block(context, terrain.shade, x + 12, 588, 120, 128, 14);
        block(context, "#101c2c", x + 20, 596, 104, 112, 12);
        shape(context, terrain.cliff, [[x + 2, 730], [x + 142, 730], [x + 152, 776], [x - 8, 776]], 10);
        line(context, terrain.drift, 6, [[x + 40, 756], [x + 36, 730]]);
        disc(context, domed(context, terrain.lava, x + 36, 726, 10), x + 36, 726, 10);
        for (let button = 0; button < 3; button++) disc(context, [terrain.gold, terrain.leaf, terrain.macaw][button], x + 78 + button * 20, 752, 7);
        block(context, terrain.shadow, x + 26, 800, 92, 150, 12);
        block(context, colours.chrome, x + 52, 826, 40, 54, 8);
        for (const side of [60, 78]) block(context, terrain.gold, x + side, 838, 5, 18, 2);
    }
};

const cabinet = { left: 386, right: 1534, top: 62, foot: 1000 };

const paintArcade = (context: Paint) => {
    const random = seeded(61);
    flood(context, terrain.timber);
    for (let plank = 0; plank < 40; plank++) block(context, alpha(random() < 0.5 ? terrain.trunk : colours.chrome, between(random, 0.08, 0.2)), plank * 48 + 1, 0, 46, 900, 2);
    wash(context, [alpha(colours.chrome, 0.5), alpha(colours.chrome, 0.1), alpha(colours.chrome, 0.35)], 0, 0, boardWidth, 900);
    block(context, terrain.trunk, 0, 500, boardWidth, 14, 0);
    windowPane(context, 48, 148, 324, 316, () => {
        stars(context, 5, 48, 148, 324, 110, 26);
        paintSea(context, random, 48, 356, 324, 120, 330);
        block(context, "#2b2233", 48, 392, 250, 9, 2);
        for (let pile = 0; pile < 6; pile++) block(context, "#2b2233", 66 + pile * 42, 396, 8, 70, 2);
        for (const side of [-1, 1]) line(context, "#3a3048", 8, [[wheel.x, wheel.y], [wheel.x + side * 44, 394]]);
    });
    windowPane(context, 1548, 148, 324, 316, () => {
        drawGlow(context, 1690, 348, 190, terrain.lava);
        disc(context, "#ffcf87", 1690, 344, 44);
        paintSea(context, random, 1548, 356, 324, 120, 1690);
        for (const [x, y, size] of [[1600, 250, 1], [1640, 226, 0.7], [1800, 214, 0.9]]) line(context, "#2b2233", 4 * size, [[x - 20 * size, y - 8 * size], [x - 7 * size, y - 11 * size], [x, y], [x + 7 * size, y - 11 * size], [x + 20 * size, y - 8 * size]]);
        shape(context, "#2b2233", [[1780, 384], [1850, 384], [1838, 402], [1794, 402]], 6);
        shape(context, terrain.sail, [[1812, 378], [1812, 308], [1852, 378]], 6);
    });
    wash(context, ["#4a2436", "#351b2b", "#241320"], 0, 900, boardWidth, 180);
    for (let row = 0; row < 4; row++) for (let x = (row % 2) * 48 - 20; x < boardWidth; x += 96) {
        shape(context, alpha(terrain.gold, 0.3), [[x, 922 + row * 42], [x + 20, 934 + row * 42], [x, 946 + row * 42], [x - 20, 934 + row * 42]], 8);
        disc(context, alpha(terrain.tile, 0.5), x + 48, 934 + row * 42, 6, 4);
    }
    block(context, terrain.trunk, 0, 892, boardWidth, 14, 0);
    paintClaw(context, random);
    paintCabinets(context);
    const { left, right, top, foot } = cabinet;
    shade(context, boardWidth / 2, foot + 8, 640, 34);
    block(context, "#5a2f2a", left, top, right - left, foot - top, 46);
    block(context, terrain.tile, left + 8, top + 8, right - left - 16, foot - top - 16, 40);
    block(context, terrain.gold, left + 34, top + 18, right - left - 68, foot - top - 32, 30);
    block(context, "#3d2030", left + 40, top + 24, right - left - 80, foot - top - 44, 26);
    vignette(context, 0.4);
};

const still = { best: "#c98a1e", tones: ["#2c4a78", "#4a3a78", "#2a5f70"] };
const live = { best: "#ffab12", tones: ["#2b61b8", "#6443b4", "#21808f"] };
const cellsOf = (worth: readonly number[], hopped: number) => {
    const [whole, share] = [Math.floor(hopped), hopped % 1];
    return Array.from({ length: slotCount + (share ? 1 : 0) }, (_, place) => {
        const slot = place - (share ? 1 : 0);
        const index = (((slot - whole) % slotCount) + slotCount) % slotCount;
        return { x: field.left + (slot + share) * slotWide, index, value: worth[index] };
    });
};
const drawWorth = (context: Paint, cells: ReturnType<typeof cellsOf>) => {
    for (const { x, value } of cells) if (x > field.left - slotWide / 2 && x < field.right - slotWide / 2) drawText(context, String(value), x + slotWide / 2, field.sills + 44, { size: sizes.heading, weight: 700, align: "center" });
};
const drawTray = (context: Paint, worth: readonly number[], hopped: number, { best: gold, tones }: typeof still) => {
    const { left, right, sills, floor } = field;
    const best = Math.max(...worth);
    const cells = cellsOf(worth, hopped);
    for (const { x, index, value } of cells) {
        const [from, to] = [Math.max(left, x), Math.min(right, x + slotWide)];
        block(context, value === best ? gold : tones[index % tones.length], from, sills + 4, to - from, floor - sills - 4, 0);
    }
    drawWorth(context, cells);
    for (let sill = 1; sill < slotCount; sill++) {
        line(context, "#8a6420", 10, [[left + sill * slotWide, sills], [left + sill * slotWide, floor - 5]]);
        line(context, "#f0cb78", 5, [[left + sill * slotWide - 1, sills], [left + sill * slotWide - 1, floor - 6]]);
    }
};

const paintBoard = (context: Paint, drop: Drop) => {
    const board = boardOf(drop);
    const { left, right, top, sills, floor } = field;
    const { back, rail, rays } = looks[board.look];
    const jackpotX = slotX(board.values.indexOf(Math.max(...board.values)));
    wash(context, back, left, top, wide, floor - top, 18);
    context.save();
    context.beginPath();
    context.roundRect(left, top, wide, floor - top, 18);
    context.clip();
    for (let ray = 0; ray < 16 && !board.hops; ray++) {
        const [from, to] = [Math.PI + (ray * Math.PI) / 16, Math.PI + ((ray + 0.5) * Math.PI) / 16];
        shape(context, alpha(rays, 0.07), [[jackpotX, sills + 40], [jackpotX + Math.cos(from) * 1300, sills + 40 + Math.sin(from) * 1300], [jackpotX + Math.cos(to) * 1300, sills + 40 + Math.sin(to) * 1300]]);
    }
    stars(context, drop.seed % 1000, left, top, wide, sills - top, 90);
    if (!board.hops) drawTray(context, board.values, 0, still);
    for (const y of board.sliders) {
        line(context, alpha(colours.chrome, 0.55), 10, [[left + 22, y], [right - 22, y]]);
        line(context, alpha(rays, 0.3), 3, [[left + 22, y + 4], [right - 22, y + 4]]);
    }
    for (const { x, y, reach } of board.wheels) disc(context, alpha(colours.chrome, 0.2), x, y, reach + 6);
    for (const [colour, width, up] of [[alpha(colours.chrome, 0.35), railRadius * 2 + 10, 0], [rail, railRadius * 2, 0], [alpha("#ffffff", 0.35), 4, 3]] as const) for (const { from, to } of board.rails) line(context, colour, width, [[from.x, from.y - up], [to.x, to.y - up]]);
    for (const { x, y, radius } of board.pegs) {
        shade(context, x, y + 2, radius * 1.5);
        const colour = radius === pegRadius ? "#c2943c" : x === left || x === right ? "#5f6fc4" : "#c95a86";
        disc(context, domed(context, colour, x, y, radius), x, y, radius);
        if (radius > pegRadius) disc(context, alpha("#ffffff", 0.25), x, y, radius * 0.45);
    }
    context.restore();
    block(context, "#8a6420", left - 4, top - 6, wide + 8, 12, 6);
    block(context, "#f0cb78", left - 2, top - 5, wide + 4, 5, 3);
};

const bulbsRound = (() => {
    const { left, right, top, foot } = cabinet;
    const [wide, high] = [right - left - 42, foot - top - 42];
    const count = 72;
    return Array.from({ length: count }, (_, bulb): Spot => {
        const along = (bulb / count) * 2 * (wide + high);
        if (along < wide) return [left + 21 + along, top + 21 - 8];
        if (along < wide + high) return [right - 21, top + 21 + along - wide];
        if (along < wide * 2 + high) return [right - 21 - (along - wide - high), foot - 21 + 10];
        return [left + 21, foot - 21 - (along - wide * 2 - high)];
    });
})();

const drawBulbs = (context: Paint, now: number, lively: boolean, isBuilt: boolean) => {
    const step = phaseOf("plinko bulbs", 1 / (lively ? 70 : 190), now);
    for (const [bulb, [x, y]] of bulbsRound.entries()) {
        const lit = clamp(1.6 - ((((bulb - step) % 6) + 6) % 6) * 0.6, 0, 1);
        if (isBuilt) {
            if (lit > 0) drawLit(context, x, y, lit);
            continue;
        }
        if (lit > 0) disc(context, alpha("#ffdf8a", 0.3 * lit), x, y, 19);
        disc(context, lit > 0.3 ? "#fff3c9" : "#c9995a", x, y, 8);
    }
};

const drawWheel = (context: Paint, now: number) => {
    const { x, y, radius, cabins } = wheel;
    const at = (cabin: number): Spot => [x + Math.cos(now / 7000 + (cabin * Math.PI * 2) / cabins) * radius, y + Math.sin(now / 7000 + (cabin * Math.PI * 2) / cabins) * radius];
    context.strokeStyle = "#ffd9a0";
    context.lineWidth = 3;
    context.beginPath();
    for (let cabin = 0; cabin < cabins; cabin++) {
        context.moveTo(x, y);
        context.lineTo(...at(cabin));
    }
    for (const reach of [radius, radius - 14]) {
        context.moveTo(x + reach, y);
        context.arc(x, y, reach, 0, Math.PI * 2);
    }
    context.stroke();
    for (let cabin = 0; cabin < cabins; cabin++) {
        const [left, top] = at(cabin);
        block(context, ["#f29b7f", "#8ecbe8", "#f5d27a"][cabin % 3], left - 9, top - 2, 18, 16, 6);
        block(context, "#fff4d6", left - 5, top + 2, 10, 6, 2);
    }
    disc(context, "#fff4d6", x, y, 8);
};

const drawMachines = (context: Paint, now: number) => {
    const { left, top, width } = glass;
    const x = left + width / 2 + Math.sin(now / 2300) * 84;
    const down = 46 + 26 * Math.sin(now / 1500);
    block(context, "#b8c6d8", left + 8, top + 10, width - 16, 8, 4);
    line(context, "#b8c6d8", 4, [[x, top + 16], [x, top + down]]);
    block(context, "#dbe5f0", x - 13, top + down - 4, 26, 14, 6);
    for (const side of [-1, 1]) line(context, "#dbe5f0", 5, [[x + side * 8, top + down + 8], [x + side * 21, top + down + 22], [x + side * 9, top + down + 38]]);
    block(context, alpha("#ffffff", 0.13), left + 18, top + 22, 22, 190, 11);
    for (const [index, { x: hull, glow }] of screens.entries()) {
        const [middle, screen] = [hull + 72, 652];
        for (const reach of [1, 0.6]) disc(context, alpha(glow, 0.12), middle, screen, 130 * reach, 120 * reach);
        if (index === 0) {
            const [ballX, ballY] = [Math.abs(((now / 900) % 2) - 1), Math.abs(((now / 640) % 2) - 1)];
            for (const [side, reach] of [[-42, ballY], [38, 1 - ballY * 0.5]]) block(context, "#d8f3ff", middle + side, screen - 34 + reach * 44, 5, 24, 2);
            disc(context, "#ffffff", middle - 32 + ballX * 64, screen - 40 + ballY * 80, 5);
        } else
            for (let alien = 0; alien < 6; alien++) {
                const [alienX, alienY] = [middle - 28 + (alien % 3) * 28 + Math.round(Math.sin(now / 700) * 3) * 3, screen - 28 + Math.floor(alien / 3) * 26];
                block(context, "#ffd9a0", alienX - 9, alienY - 6, 18, 12, 5);
                for (const side of [-5, 5]) block(context, "#ffd9a0", alienX + side - 2, alienY + (Math.floor(now / 400) % 2 ? 5 : 3), 4, 7, 2);
            }
    }
};

const drawSlider = (context: Paint, { x, y }: Point) => {
    const ends: Spot[] = [[x - slider.half, y], [x + slider.half, y]];
    line(context, alpha(colours.chrome, 0.24), slider.radius * 2 + 6, ends.map(([endX, endY]): Spot => [endX + 7, endY + 11]));
    line(context, alpha(colours.chrome, 0.4), slider.radius * 2 + 10, ends);
    line(context, "#d9574a", slider.radius * 2, ends);
    line(context, "#f79a86", 7, [[x - slider.half, y - 5], [x + slider.half, y - 5]]);
    for (const bolt of [-30, 0, 30]) disc(context, "#ffe9c9", x + bolt, y + 1, 4);
};

const drawToken = (context: Paint, slot: number, { x, y }: Point, yours: boolean, strength = 1) => {
    const base = context.globalAlpha;
    context.globalAlpha = base * strength;
    drawStill(context, "shadow plinko ball", [x + 10, y + 15, 56, 56], (still) => shade(still, 0, 0, ballRadius * 1.1, ballRadius, 0, 0.6));
    disc(context, yours ? colours.text : alpha(colours.chrome, 0.35), x, y, ballRadius + 3);
    disc(context, domed(context, lookOf(slot).colour, x, y, ballRadius), x, y, ballRadius);
    disc(context, colours.page, x, y, 12);
    drawMarker(context, slot, x, y, 8.5);
    context.globalAlpha = base;
};

const restingAt = ({ slot, place }: Landing): Point => ({ x: slotX(slot) + [0, -36, 36][place % 3], y: field.floor - 21 - Math.floor(place / 3) * 35 });

const drawFall = (context: Paint, view: PlinkoView, fall: Fall, now: number, you: number | undefined) => {
    const { paths, landings } = fallenOf(view.drop, fall);
    const steps = Math.max(0, (now - fall.at) / stepFor);
    const slots = Object.keys(paths).map(Number).sort((one, other) => Number(one === you) - Number(other === you));
    for (const slot of slots) {
        const path = paths[slot];
        const at = Math.min(steps, path.length - 1);
        const [before, after] = [path[Math.floor(at)], path[Math.ceil(at)]];
        const spot = { x: before.x + (after.x - before.x) * (at % 1), y: before.y + (after.y - before.y) * (at % 1) };
        const landing = landings[slot];
        const rested = landing ? ease((now - landing.at) / 260) : 0;
        const rest = landing ? restingAt(landing) : spot;
        drawToken(context, slot, { x: spot.x + (rest.x - spot.x) * rested, y: spot.y + (rest.y - spot.y) * rested }, slot === you);
    }
};

const hitFor = 260;
const drawHits = (context: Paint, { hits }: Fallen, now: number) => {
    for (const { x, y, at } of hits) if (now >= at && now < at + hitFor) ring(context, alpha("#fff3c9", 0.8 * (1 - (now - at) / hitFor)), 5, x, y, 15 + ((now - at) / hitFor) * 20);
};

const drawWins = (context: Paint, view: PlinkoView, landings: Fallen["landings"], now: number, you: number | undefined) => {
    const wins = Object.entries(landings).map(([key, landing]) => ({ slot: Number(key), value: worthAt(view.drop, landing.slot, landing.at), age: now - landing.at, big: isJackpot(view.drop, landing), x: slotX(landing.slot), place: landing.place })).filter(({ value, age }) => value && age >= 0);
    for (const { slot, age, big, x } of wins) drawBurst(context, x, field.sills + 30, big ? 210 : 90, big ? colours.warning : lookOf(slot).colour, age / 900, big ? 22 : 10);
    for (const { slot, value, age, big, x, place } of wins) drawPop(context, big ? `Jackpot +${value}` : `+${value}`, x, field.sills - 106 + (place % 3) * 44, age / 2.2, slot === you || big ? colours.warning : `color-mix(in srgb, ${lookOf(slot).colour} 60%, white)`);
};

const previewFor = 1000;
const drawPreview = (context: Paint, drop: Drop, slot: number, x: number, now: number, picked: boolean) => {
    const path = fallOf(drop, { starts: { [slot]: { x, y: dropY } }, at: drop.until + dropAfter }, previewFor).paths[slot];
    for (let dot = 1; dot * 11 < path.length; dot++) disc(context, alpha("#ffffff", 0.9 - dot * 0.06), path[dot * 11].x, path[dot * 11].y, 6 - dot * 0.28);
    drawToken(context, slot, { x, y: dropY + (picked ? 0 : Math.sin(now / 200) * 3) }, true, picked ? 1 : alphas.soft);
};

const curtainFor = 320;
const drawCurtain = (context: Paint, shut: number, isBuilt: boolean) => {
    if (shut <= 0) return;
    if (isBuilt) return drawVelvet(context, shut);
    const { left, right, top, floor } = field;
    const half = ((right - left) / 2) * shut;
    for (const side of [0, 1])
        for (let fold = 0; fold < 7; fold++) {
            const from = side ? right - (half * (fold + 1)) / 7 : left + (half * fold) / 7;
            block(context, fold % 2 ? "#8c2f3a" : "#a83c46", from - 1, top, half / 7 + 2, floor - top, 0);
        }
    for (const x of [left + half, right - half]) line(context, "#f0cb78", 8, [[x, top + 4], [x, floor - 4]]);
};

const toldFor = 2400;
const hopFor = 240;

export default {
    id: "plinko",
    title: "Plinko",
    rules: ["Click where your ball drops", "The last round pays double"],
    blurb: "Drop a ball and go for the jackpot",
    track: "arcade",
    mouse: "point",
    air: "glitter",
    noticeTop: belowRound + pillHeight,
    luckySpots: () => [[175, 240], [318, 440], [318, 230], [1640, 270], [1850, 240]].map(([x, y]) => ({ x, y })),

    start: (slots, random, goAt) => {
        const order = orderOf(random);
        return { slots, random, order, drop: dropOf(random, order, 1, Math.round(goAt)), next: null, picks: new Map(), fall: null, paid: new Set(), nextAt: 0, points: zeros(slots), jackpots: zeros(slots) };
    },

    tick: (game, now, _positions, _lags, effects) => {
        if (!game.fall) {
            if (now >= game.drop.until + grace) lock(game, effects);
            return;
        }
        pay(game, game.fall, now);
        if (game.next && now >= game.nextAt - lead) startDrop(game, game.next, effects);
    },

    click: (game, slot, message, now, effects) => {
        if (game.fall || !isClick(message) || !game.slots.includes(slot)) return;
        const seen = now - message.lag;
        const x = spotFrom(message);
        if (x === null || seen < game.drop.at || seen >= game.drop.until) return;
        game.picks.delete(slot);
        game.picks.set(slot, x);
        effects.push({ kind: "sound", name: "tick", slot });
    },

    view: (game) => ({
        endsAt: game.fall ? game.nextAt : game.drop.until,
        drop: game.drop,
        next: game.next,
        picked: game.slots.filter((slot) => game.picks.has(slot)),
        fall: game.fall,
        points: game.points,
    }),

    secret: (game, slot) => game.picks.get(slot) ?? null,

    marks: allHidden,

    control: () => pointing,

    bot: ({ drop, fall, picked }, { slot, now, luck }) => {
        const key = drop.round;
        if (fall || picked.includes(slot) || now < drop.at + 900 + 3000 * luck(`think ${key}`)) return null;
        const wanted = [...boardOf(drop).values.entries()].sort(([, one], [, other]) => other - one)[luck(`want ${key}`) < 0.65 ? 0 : luck(`else ${key}`) < 0.6 ? 1 : 2][0];
        return { x: clamp(slotX(wanted) + (luck(`aside ${key}`) - 0.5) * 220, field.left + 20, field.right - 20), y: 300 + 300 * luck(`high ${key}`), click: true };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const { drop, fall } = view;
        const isBuilt = drawArcade(context, bulbsRound);
        if (isBuilt) stirArcade(context, now);
        else {
            drawLayer(context, "plinko", "arcade", paintArcade);
            drawWheel(context, now);
            drawMachines(context, now);
        }
        const drawBoard = (shown: Drop) => drawPegs(context, shown.round % 2, `${shown.seed} ${shown.round}`, boardOf(shown), looks[boardOf(shown).look]);
        if (!isBuilt || !drawBoard(drop)) drawLayer(context, "plinkoBoard", `${drop.seed} ${drop.round}`, (layer) => paintBoard(layer, drop), 1.35);
        const { next } = view;
        if (next) layAhead(`plinko ${next.round} ${next.seed}`, () => drawBoard(next));
        const playing = you !== undefined && view.points[you] !== undefined;
        const pointer = playing ? (page.pointer ?? page.positions?.[you]) : undefined;
        const board = boardOf(drop);
        const hopping = board.hops && now > drop.at ? hopsAt(drop, now) - 1 + ease((((now - drop.at) % hopEvery) + 1) / hopFor) : 0;
        const cells = cellsOf(board.values, Math.max(0, hopping));
        if (isBuilt) {
            if (board.hops) drawHopping(context, cells);
            drawWorth(context, cells);
        } else if (board.hops) drawTray(context, board.values, Math.max(0, hopping), live);
        const best = field.left + (((board.values.indexOf(Math.max(...board.values)) + Math.max(0, hopping)) % slotCount) + 0.5) * slotWide;
        block(context, alpha(colours.warning, 0.16 + 0.12 * Math.sin(now / 260)), best - slotWide / 2 + 6, field.sills + 4, slotWide - 12, field.floor - field.sills - 8, 10);
        const landings = fall ? fallenOf(drop, fall).landings : {};
        drawBulbs(context, now, Object.values(landings).some((landing) => now >= landing.at && isJackpot(drop, landing)), isBuilt);
        drawRound(context, drop.round, rounds);
        context.save();
        context.beginPath();
        context.roundRect(field.left, field.top, field.right - field.left, field.floor - field.top, 18);
        context.clip();
        for (const spot of slidersAt(board, now - drop.at)) drawSlider(context, spot);
        if (isBuilt) drawSpinners(context, board.wheels.map((wheel) => { const [{ from, to }] = armsAt(wheel, now - drop.at); return [[wheel.x, wheel.y], Math.atan2(to.y - from.y, to.x - from.x)]; }));
        else for (const wheel of board.wheels) drawRotor(context, wheel, now - drop.at);
        if (fall) drawHits(context, fallenOf(drop, fall), now);
        if (fall) drawFall(context, view, fall, now, you);
        else if (playing) {
            const mine = yourSpot(view, page);
            const over = now < drop.until && pointer ? spotFrom(pointer) : null;
            if (over !== null && over !== mine) drawPreview(context, drop, you, over, now, false);
            if (mine !== null) (over !== null && over !== mine ? drawToken(context, you, { x: mine, y: dropY }, true) : drawPreview(context, drop, you, mine, now, true));
        }
        drawCurtain(context, Math.max(drop.round > 1 ? 1 - ease((now - drop.at + lead) / curtainFor) : 0, fall && drop.round < rounds ? ease((now - view.endsAt + lead + curtainFor) / curtainFor) : 0), isBuilt);
        context.restore();
        drawWins(context, view, landings, now, you);
        const since = now - drop.at;
        if (since >= 0 && since < toldFor && (board.hops || drop.round === rounds)) {
            context.globalAlpha = ease(Math.min(since, toldFor - since) / fadeFor);
            drawNotice(context, { text: drop.round === rounds ? "This Round Pays Double" : "The Prizes Move", top: belowRound - 6 });
            context.globalAlpha = 1;
        } else if (!fall || now < fall.at) {
            context.globalAlpha = fall ? ease((fall.at - now) / fadeFor) : 1;
            drawFinds(context, view.picked.map((slot) => ({ slot })), boardWidth / 2, belowRound + 4);
            context.globalAlpha = 1;
        }
        if (pointer && you !== undefined) drawMarkers(context, [{ slot: you, x: pointer.x, y: pointer.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.drop.round === rounds && game.fall !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "High Roller",
        lines: ["The machine knows them by name", "Walked off with the whole till"],
        lowest: false,
        entries: game.slots.filter((slot) => game.jackpots[slot] > 0).map((slot) => ({ slot, value: game.jackpots[slot], text: countText(game.jackpots[slot], "Jackpot") })),
    }),
} satisfies MiniGame<PlinkoGame, PlinkoView>;

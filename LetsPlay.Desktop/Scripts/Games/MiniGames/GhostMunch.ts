import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point, Position, Positions, Random, SomeSlots, Wall } from "../Contract.ts";
import { apart, clamp, fenceOf, tilesOf } from "../Geometry.ts";
import { mostBehind } from "../Lag.ts";
import { type Corner, outlinesOf, traceSoft } from "../Outline.ts";
import { lookOf, yoursLast } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { endRound, lead, startRound, zeros } from "../Rounds.ts";
import { nearestTo, runnerRadius } from "../Runner.ts";
import { block, disc, fadeDown, flood, line, moon, type Paint, ring, shade, shadow, shape, type Spot, stars, tuft, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, castShadows, colours, countFrom, countText, domed, drawBetweenRounds, drawGlow, drawLayer, drawPop, drawProgressRing, drawShield, ease, fadeFor, glideOf, popFor, pressFor, revealFor, ringGap, strokes, terrain } from "../Theme.ts";
import { glintAt } from "../Toon.ts";
import { drawManor, layGarden } from "../Toy/Places/GhostMunch.ts";
import { keepSpooks, showEyes, showLantern, showPearls, showSnore, showSpook } from "../Toy/Spooks.ts";
import { layAhead } from "../Toy/Toys.ts";

interface Step {
    cell: number;
    at: number;
}

interface Hit extends Point {
    at: number;
    lost: number;
}

interface Meal extends Point {
    slot: number;
    at: number;
    worth: number;
    ghost?: true;
}

type Dots = { [row: number]: string };

export const tempers = ["hunter", "sly", "giddy", "dozer", "keeper", "fader"] as const;
type Temper = (typeof tempers)[number];

export interface GhostMunchView {
    round: number;
    goAt: number;
    endedAt: number | null;
    endsAt: number;
    starts: { [slot: number]: Point };
    look: number;
    hedges: string;
    dots: Dots;
    growsAt: number | null;
    grownAt: number;
    lanterns: { [cell: number]: number };
    tempers: Temper[];
    ghosts: { [ghost: number]: Step[] };
    glows: SomeSlots;
    hits: { [slot: number]: Hit | undefined };
    meals: Meal[];
    points: BySlot;
    next: Pick<GhostMunchView, "look" | "hedges" | "tempers"> | null;
}

export interface GhostMunchGame extends MiniGameState, Omit<GhostMunchView, "endsAt" | "next"> {
    next: ReturnType<typeof freshMaze> | null;
    starts: { [slot: number]: Point };
    random: Random;
    spots: { [slot: number]: Point };
    plans: PlanName[];
    looks: number[];
    moods: Temper[];
    most: number;
    ghostsEaten: BySlot;
}

export const mazes = 2;
export const mazeFor = 40000;
export const showFor = revealFor;
export const breakFor = showFor + countFrom * 1000;
export const luckyFor = 6500;
export const speed = 430;
export const [columns, rows, cellSize] = [25, 11, 70];
const [left, top] = [(boardWidth - columns * cellSize) / 2, 196];
const [right, bottom] = [boardWidth - left, top + rows * cellSize];
const { tileAt, centreOf } = tilesOf(left, top, cellSize, columns, rows);
export { centreOf, tileAt };
export const crypt = 5 * columns + 12;

export const dotReach = runnerRadius + 10;
export const growShare = 0.25;
export const lanternReach = runnerRadius + 20;
export const lanternFirst = [5000, 11000];
export const lanternAgain = 14000;
export const glowFor = 6000;
export const ghostReach = runnerRadius + 22;
export const ghostPaces = [[280, 350], [310, 390]];
export const temperPaces: { [temper in Temper]: number } = { hunter: 1, sly: 1, giddy: 1.2, dozer: 1.08, keeper: 1, fader: 0.92 };
export const napFor = 1700;
export const scaredPace = 190;
export const scaredWithin = 270;
export const ghostBack = 2200;
export const ghostWorth = 4;
export const cost = 3;
export const stunFor = 800;
export const safeFor = 2000;
export const judgeMost = 100;
export const ghostsFor = (count: number, round = 1): number => (count < 5 ? 2 : count < 8 ? 3 : 4) + round;

const ways = [-columns, 1, columns, -1];
const besideOf = (cell: number, way: number, far: number): number => {
    const next = cell + ways[way] * far;
    return next < 0 || next >= rows * columns || (way % 2 && Math.floor(next / columns) !== Math.floor(cell / columns)) ? -1 : next;
};
export const isNode = (cell: number): boolean => (cell % columns) % 2 === 0 && Math.floor(cell / columns) % 2 === 0;

export const nextTo = (hedges: string, cell: number): number[] => ways.map((_, way) => besideOf(cell, way, 1)).filter((next) => next >= 0 && hedges[next] === ".");
export const nodesBy = (hedges: string, cell: number): number[] =>
    ways.flatMap((_, way) => {
        const door = besideOf(cell, way, 1);
        return door < 0 || hedges[door] !== "." ? [] : [door, besideOf(cell, way, 2)].filter(isNode).slice(0, 1);
    });

const twinOf = (cell: number) => Math.floor(cell / columns) * columns + columns - 1 - (cell % columns);

const isJoined = (open: ReadonlySet<number>) => {
    const [first] = open;
    const seen = new Set([first]);
    for (const cell of seen) for (let way = 0; way < 4; way++) if (open.has(besideOf(cell, way, 1))) seen.add(besideOf(cell, way, 1));
    return seen.size === open.size;
};

interface Plan {
    share: number;
    lanes?: "across" | "down";
    squares?: number;
    fits?: (aside: number, row: number, down: number) => boolean;
}

export const plans = {
    garden: { share: 0.79 },
    park: { share: 0.96, squares: 0.8 },
    halls: { share: 0.82, lanes: "across" },
    avenues: { share: 0.83, lanes: "down" },
    round: { share: 0.86, fits: (aside, _, down) => (aside / 12.6) ** 2 + (down / 5.7) ** 2 <= 1 },
    diamond: { share: 0.9, squares: 0.4, fits: (aside, _, down) => aside / 13 + down / 7.2 <= 1.05 },
    hourglass: { share: 0.85, fits: (aside, _, down) => down <= 1 + aside * 0.42 },
    gates: { share: 0.95, squares: 0.6, fits: (aside, _, down) => aside !== 5 || down === 5 || down === 1 },
    keep: { share: 0.92, fits: (aside, _, down) => !(aside === 5 && down <= 4 && down !== 1) && !(down === 4 && aside <= 5 && aside !== 2) },
    towers: { share: 0.96, squares: 0.3, fits: (aside, _, down) => aside < 5 || aside > 9 || down < 2 || down > 4 },
    face: { share: 0.97, squares: 0.85, fits: (aside, row) => !(aside >= 3 && aside <= 5 && row >= 1 && row <= 3) && !(aside <= 5 && row >= 7 && row <= 9) && !(aside >= 5 && aside <= 7 && row >= 5 && row <= 7) },
} as const satisfies { [name: string]: Plan };
type PlanName = keyof typeof plans;

export const mazeOf = (random: Random, name: PlanName): string => {
    const { share, lanes, squares = 0, fits = () => true }: Plan = plans[name];
    const cells = Array.from({ length: rows * columns }, (_, cell) => cell);
    const rowOf = (cell: number) => Math.floor(cell / columns);
    const open = new Set(cells.filter((cell) => ((cell % columns) % 2 === 0 || rowOf(cell) % 2 === 0) && fits(Math.abs((cell % columns) - 12), rowOf(cell), Math.abs(rowOf(cell) - 5))));
    const exits = (cell: number) => ways.filter((_, way) => open.has(besideOf(cell, way, 1))).length;
    let dead: number[];
    do {
        dead = [...open].filter((cell) => exits(cell) < 2);
        for (const cell of dead) open.delete(cell);
    } while (dead.length);
    const doors = cells.filter((cell) => open.has(cell) && !isNode(cell) && cell % columns <= columns / 2 && cell !== crypt);
    const least = open.size * share;
    const rank = (door: number) => Number((rowOf(door) % 2 === 1) !== (lanes === "across"));
    for (const door of lanes ? shuffle(random, doors).sort((one, other) => rank(one) - rank(other)) : shuffle(random, doors)) {
        const pair = [door, twinOf(door)];
        for (const cell of pair) open.delete(cell);
        const nodes = pair.flatMap((cell) => ways.map((_, way) => besideOf(cell, way, 1))).filter((cell) => cell >= 0 && isNode(cell));
        if (nodes.some((node) => exits(node) < 2) || !isJoined(open)) for (const cell of pair) open.add(cell);
        if (open.size <= least) break;
    }
    for (const cell of cells) if (cell % columns < 12 && cell % columns % 2 && rowOf(cell) % 2 && ways.every((_, way) => open.has(besideOf(cell, way, 1))) && random() < squares) for (const each of [cell, twinOf(cell)]) open.add(each);
    return cells.map((cell) => (open.has(cell) ? "." : "#")).join("");
};

const homesOf = (hedges: string, spots: { [slot: number]: Point }): { [slot: number]: Point } => {
    const free = [...hedges].flatMap((kind, cell) => (kind === "." ? [cell] : [])).filter((cell) => isNode(cell) && apart(centreOf(cell), centreOf(crypt)) > cellSize * 5);
    return Object.fromEntries(
        Object.entries(spots).map(([slot, spot]) => {
            const home = free.reduce((best, cell) => (apart(centreOf(cell), spot) < apart(centreOf(best), spot) ? cell : best));
            free.splice(free.indexOf(home), 1);
            return [slot, centreOf(home)];
        }),
    );
};

const lanternsOf = (random: Random, hedges: string, homes: readonly Point[], goAt: number): { [cell: number]: number } => {
    const nodes = [...hedges].flatMap((kind, cell) => (kind === "." && isNode(cell) && cell % columns < 11 && apart(centreOf(cell), centreOf(crypt)) > cellSize * 3 ? [cell] : []));
    const room = (cell: number) => Math.min(...[cell, twinOf(cell)].flatMap((each) => homes.map((home) => apart(home, centreOf(each)))));
    const spots = [nodes.filter((cell) => cell < crypt - 12), nodes.filter((cell) => cell > crypt + 12)].map((half) => pick(random, half.sort((one, other) => room(other) - room(one)).slice(0, 5)));
    const waits = shuffle(random, lanternFirst);
    return Object.fromEntries(spots.flatMap((cell, pair) => [cell, twinOf(cell)].map((each) => [each, goAt + waits[pair]])));
};

const fieldOf = (hedges: string, lanterns: { [cell: number]: number }): Dots => {
    const field = [...hedges].map((kind, cell) => (kind === "." && cell !== crypt && !(cell in lanterns) ? "." : " ")).join("");
    return Object.fromEntries(Array.from({ length: rows }, (_, row) => [row, field.slice(row * columns, (row + 1) * columns)]));
};

export const dotsIn = (dots: Dots): number[] => Object.entries(dots).flatMap(([row, line]) => [...line].flatMap((dot, column) => (dot === "." ? [Number(row) * columns + column] : [])));

export const dotsAt = (view: GhostMunchView, now: number): Dots => (view.growsAt !== null && now >= view.growsAt ? fieldOf(view.hedges, view.lanterns) : view.dots);

export const ghostAt = (steps: readonly Step[], time: number): Point => {
    const place = Math.max(0, steps.findLastIndex((step) => time >= step.at));
    const [step, next] = [steps[place], steps[place + 1]];
    const from = centreOf(step.cell);
    if (!next || time < step.at) return from;
    const [to, share] = [centreOf(next.cell), (time - step.at) / (next.at - step.at)];
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
};

export const isScared = (glows: SomeSlots, ghost: Point, positions: Positions, time: number): boolean =>
    Object.entries(positions).some(([slot, spot]) => spot && time < (glows[Number(slot)] ?? -Infinity) && apart(spot, ghost) < scaredWithin);

const isStunned = (hit: Hit | undefined, now: number) => hit !== undefined && now < hit.at + stunFor;
const isSafe = (hit: Hit | undefined, now: number) => hit !== undefined && now < hit.at + safeFor;

const aheadOf = ({ x, y, from }: Position): Point => {
    const gone = from ? apart(from, { x, y }) : 0;
    return from && gone > 1 ? { x: x + ((x - from.x) / gone) * cellSize * 4, y: y + ((y - from.y) / gone) * cellSize * 4 } : { x, y };
};

const choose = (game: GhostMunchGame, ghost: number, now: number, present: readonly number[], positions: Positions): Step => {
    const temper = game.tempers[ghost];
    const steps = game.ghosts[ghost];
    const [last, before] = [steps.at(-1)!, steps.at(-2)];
    const here = centreOf(last.cell);
    const scared = isScared(game.glows, here, positions, now);
    if (temper === "dozer" && !scared && before && before.cell !== last.cell && game.random() < 0.2) return { cell: last.cell, at: last.at + napFor };
    const open = nodesBy(game.hedges, last.cell);
    const onward = open.filter((cell) => cell !== before?.cell);
    const near = (targets: readonly Point[], spot: Point) => Math.min(Infinity, ...targets.map((target) => apart(target, spot)));
    const taken = Object.entries(game.ghosts).flatMap(([other, path]) => (Number(other) === ghost ? [] : [path.at(-1)!.cell]));
    const lit = temper === "keeper" ? Object.keys(game.lanterns).map(Number).filter((cell) => now >= game.lanterns[cell]).map(centreOf) : [];
    const prey = lit.length ? lit : present.filter((slot) => !isSafe(game.hits[slot], now) && now >= (game.glows[slot] ?? -Infinity)).map((slot) => (temper === "sly" ? aheadOf(positions[slot]!) : positions[slot]!));
    const hunters = present.filter((slot) => now < (game.glows[slot] ?? -Infinity)).map((slot) => positions[slot]!);
    const worthOf = (cell: number) => (scared ? near(hunters, centreOf(cell)) : -near(prey, centreOf(cell)) - (taken.includes(cell) ? cellSize * 3 : 0));
    const choices = scared ? open : onward.length ? onward : open;
    const cell = !scared && (!prey.length || game.random() < (temper === "giddy" ? 0.65 : 0.22)) ? pick(game.random, choices) : choices.reduce((best, each) => (worthOf(each) > worthOf(best) ? each : best));
    const [from, to] = ghostPaces[game.round - 1];
    const pace = scared ? scaredPace : (from + (to - from) * clamp((now - game.goAt) / mazeFor, 0, 1)) * temperPaces[temper];
    return { cell, at: Math.round(last.at + (apart(here, centreOf(cell)) / pace) * 1000) };
};

const hurt = (game: GhostMunchGame, slot: number, spot: Point, now: number, effects: Effect[]): number => {
    const lost = Math.min(cost, game.points[slot]);
    game.points[slot] -= lost;
    game.hits[slot] = { x: Math.round(spot.x), y: Math.round(spot.y), at: Math.round(now), lost };
    effects.push({ kind: "stun", slot, until: now + stunFor }, { kind: "sound", name: "crash", slot });
    return lost;
};

const feed = (game: GhostMunchGame, slot: number, { x, y }: Point, worth: number, now: number, ghost?: true) => {
    game.points[slot] += worth;
    if (worth > 1) game.meals.push({ slot, x: Math.round(x), y: Math.round(y), at: Math.round(now), worth, ...(ghost && { ghost }) });
};

export const freshMaze = (random: Random, slots: readonly number[], { plans: named, looks: painted, moods, spots }: Pick<GhostMunchGame, "plans" | "looks" | "moods" | "spots">, round: number, goAt: number) => {
    const hedges = mazeOf(random, named[round - 1]);
    const half = Math.floor(slots.length / 2) * (round - 1);
    const starts = homesOf(hedges, Object.fromEntries(slots.map((slot, place) => [slot, spots[slots[(place + half) % slots.length]]])));
    const lanterns = lanternsOf(random, hedges, Object.values(starts), goAt);
    const dots = fieldOf(hedges, lanterns);
    const count = ghostsFor(slots.length, round);
    return {
        round,
        goAt,
        endedAt: null,
        starts,
        look: painted[round - 1],
        hedges,
        dots,
        most: dotsIn(dots).length,
        growsAt: null,
        grownAt: goAt - 3000,
        lanterns,
        tempers: Array.from({ length: count }, (_, ghost) => moods[(ghost + (round - 1) * ghostsFor(slots.length)) % moods.length]),
        ghosts: Object.fromEntries(Array.from({ length: count }, (_, ghost) => [ghost, [{ cell: crypt, at: goAt + ghost * 700 }]])),
        glows: {},
        hits: {},
        meals: [],
    };
};

const eatDots = (game: GhostMunchGame, present: readonly number[], positions: Positions, now: number, effects: Effect[]) => {
    const before = game.dots;
    for (const cell of new Set(present.map((slot) => tileAt(positions[slot]!)))) {
        const [row, column] = [Math.floor(cell / columns), cell % columns];
        const slot = game.dots[row]?.[column] === "." ? nearestTo(centreOf(cell), present, positions, dotReach) : null;
        if (slot === null) continue;
        game.dots = { ...game.dots, [row]: `${game.dots[row].slice(0, column)} ${game.dots[row].slice(column + 1)}` };
        feed(game, slot, centreOf(cell), 1, now);
        effects.push({ kind: "sound", name: "flap", slot });
    }
    if (game.growsAt !== null || game.dots === before || dotsIn(game.dots).length > game.most * growShare) return;
    game.growsAt = Math.round(now) + lead;
    effects.push({ kind: "sound", name: "again", at: game.growsAt });
};

const built = new Map<string, Wall[]>();
const wallsOf = (hedges: string): Wall[] => {
    const known = built.get(hedges);
    if (known) return known;
    const walls: Wall[] = fenceOf(top, bottom, left, right);
    for (let row = 0; row < rows; row++) {
        for (const run of hedges.slice(row * columns, (row + 1) * columns).matchAll(/#+/g)) walls.push({ x: left + run.index * cellSize, y: top + row * cellSize, width: run[0].length * cellSize, height: cellSize });
    }
    built.clear();
    built.set(hedges, walls);
    return walls;
};

const paintManor = (context: Paint) => {
    const random = seeded(13);
    context.fillStyle = fadeDown(context, 0, top, terrain.water, terrain.slate, terrain.snow);
    context.fillRect(0, 0, boardWidth, top);
    stars(context, 5, 0, 0, boardWidth, 150, 130);
    moon(context, 1480, 92, 34);
    for (const [x, wide, high] of [[160, 320, 70], [520, 300, 54], [1330, 330, 62], [1760, 360, 74]]) disc(context, terrain.jungle, x, 190, wide, high);
    for (const [x, size] of [[70, 1.1], [300, 0.8], [440, 1], [1300, 0.9], [1610, 1.1], [1850, 0.9]]) {
        line(context, terrain.shade, 9 * size, [[x, 196], [x + 6, 140], [x - 4, 80]]);
        for (const [up, side, far] of [[0.4, -1, 46], [0.55, 1, 52], [0.75, -1, 34], [0.85, 1, 30]]) line(context, terrain.shade, 5 * size, [[x + 2, 196 - up * 110], [x + side * far * 0.6 * size, 186 - up * 130], [x + side * far * size, 160 - up * 140]]);
    }
    const wall = terrain.cliff;
    const roof = (x: number, half: number, y: number, high: number) => shape(context, terrain.tile, [[x - half, y], [x - half * 0.5, y - high * 0.55], [x, y - high], [x + half * 0.5, y - high * 0.55], [x + half, y]], 10);
    const lit = (x: number, y: number, wide: number, high: number) => {
        block(context, terrain.shade, x - wide / 2 - 4, y - 4, wide + 8, high + 8, [wide, wide, 5, 5]);
        block(context, random() < 0.78 ? colours.warning : terrain.water, x - wide / 2, y, wide, high, [wide, wide, 3, 3]);
        block(context, terrain.shade, x - 1.5, y, 3, high, 0);
        block(context, terrain.shade, x - wide / 2, y + high * 0.48, wide, 3, 0);
    };
    block(context, wall, 660, 84, 600, 112, 6);
    for (const [x, half, from] of [[690, 48, 60], [1230, 48, 60], [840, 38, 74], [1080, 38, 74]]) {
        block(context, terrain.bank, x - half, from, half * 2, 196 - from, 6);
        roof(x, half + 14, from + 8, 72);
        lit(x, from + 26, 26, 38);
        if (half > 40) lit(x, from + 80, 26, 36);
    }
    block(context, terrain.bank, 900, 62, 120, 134, 6);
    shape(context, terrain.tile, [[880, 70], [960, -6], [1040, 70]], 14);
    disc(context, terrain.shade, 960, 54, 16);
    disc(context, colours.warning, 960, 54, 12);
    for (const x of [778, 1142]) for (const y of [104, 150]) lit(x, y, 24, 30);
    for (const x of [922, 998]) lit(x, 92, 22, 34);
    block(context, terrain.timber, 932, 140, 56, 58, [28, 28, 4, 4]);
    for (const leaf of [938, 962]) block(context, terrain.trunk, leaf, 148, 20, 48, [14, 14, 3, 3]);
    for (const knob of [955, 965]) disc(context, terrain.gold, knob, 174, 2.5);
    for (const [step, wide] of [[188, 84], [193, 100]]) block(context, terrain.drift, 960 - wide / 2, step, wide, 7, 3);
};

const tombstone = (context: Paint, x: number, y: number, size: number, lean: number) => {
    shadow(context, x, y, 26 * size);
    context.save();
    context.translate(x, y);
    context.rotate(lean);
    block(context, terrain.crag, -19 * size, -50 * size, 38 * size, 52 * size, [19 * size, 19 * size, 5, 5]);
    block(context, terrain.rock, -19 * size, -50 * size, 33 * size, 50 * size, [17 * size, 17 * size, 5, 5]);
    line(context, terrain.crag, strokes.thin, [[-3 * size, -38 * size], [-3 * size, -22 * size]]);
    line(context, terrain.crag, strokes.thin, [[-9 * size, -32 * size], [3 * size, -32 * size]]);
    context.restore();
    tuft(context, terrain.frond, x - 18 * size, y + 4, 0.8);
    tuft(context, terrain.leaf, x + 17 * size, y + 5, 0.7);
};

const statue = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 30);
    block(context, terrain.crag, x - 25, y - 34, 50, 36, 6);
    block(context, terrain.slab, x - 25, y - 34, 42, 34, 6);
    for (const [down, half] of [[-40, 29], [-4, 29]]) block(context, terrain.drift, x - half, y + down, half * 2, 9, 4);
    shape(context, terrain.drift, [[x - 17, y - 40], [x - 13, y - 84], [x + 13, y - 84], [x + 17, y - 40]], 12);
    for (const side of [-1, 1]) shape(context, terrain.capShade, [[x + side * 8, y - 80], [x + side * 34, y - 104], [x + side * 32, y - 70], [x + side * 12, y - 52]], 12);
    disc(context, terrain.drift, x, y - 94, 12, 13);
    disc(context, terrain.capShade, x - 2, y - 97, 8, 8);
};

const lampPost = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 16);
    line(context, colours.chrome, 8, [[x, y], [x, y - 74]]);
    block(context, colours.chrome, x - 11, y - 5, 22, 8, 4);
    block(context, terrain.gold, x - 12, y - 104, 24, 30, 8);
    block(context, colours.warning, x - 8, y - 100, 16, 22, 6);
    shape(context, colours.chrome, [[x - 18, y - 101], [x, y - 120], [x + 18, y - 101]], 8);
};

const pumpkin = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 20 * size);
    for (const [along, wide] of [[-11, 10], [11, 10], [0, 12]]) disc(context, terrain.lava, x + along * size, y - 14 * size, wide * size, 15 * size);
    line(context, terrain.frond, 5 * size, [[x, y - 28 * size], [x + 3 * size, y - 36 * size]]);
    for (const side of [-1, 1]) shape(context, colours.warning, [[x + (side * 9 - 5) * size, y - 14 * size], [x + side * 9 * size, y - 22 * size], [x + (side * 9 + 5) * size, y - 14 * size]], 3);
    line(context, colours.warning, 4 * size, [[x - 10 * size, y - 9 * size], [x, y - 4 * size], [x + 10 * size, y - 9 * size]]);
};

const cornersOf = (cell: number): Corner[] => {
    const [x, y] = [left + (cell % columns) * cellSize, top + Math.floor(cell / columns) * cellSize];
    return [[x, y], [x + cellSize, y], [x + cellSize, y + cellSize], [x, y + cellSize]];
};

interface Look {
    land: readonly string[];
    base: string;
    top: string;
    leaves: readonly string[];
    edge: string;
    rose: string;
    ground: string;
}

const looks: readonly Look[] = [
    { land: [terrain.thicket, terrain.canopy, terrain.jungle], base: terrain.jungle, top: terrain.crown, leaves: [terrain.frond, terrain.leaf, terrain.canopy, terrain.canopy], edge: terrain.leaf, rose: terrain.tile, ground: terrain.cliff },
    { land: [terrain.wall, terrain.floor, terrain.timber], base: terrain.timber, top: terrain.trunk, leaves: [terrain.lava, terrain.tile, terrain.gold, terrain.tile], edge: terrain.gold, rose: terrain.timber, ground: terrain.bank },
    { land: [terrain.snow, terrain.slate, terrain.cliff], base: terrain.snow, top: terrain.slate, leaves: [terrain.powder, terrain.slate, terrain.slate, terrain.cascade], edge: terrain.capShade, rose: terrain.macaw, ground: terrain.ice },
    { land: [terrain.reed, terrain.moss, terrain.thicket], base: terrain.reed, top: terrain.moss, leaves: [terrain.bloom, terrain.tile, terrain.bloom, terrain.moss], edge: terrain.bloom, rose: terrain.sail, ground: terrain.ruin },
];

const paintLeaves = (context: Paint, { leaves }: Look, random: Random, count: number, inside: () => Spot) => {
    for (let leaf = 0; leaf < count; leaf++) {
        const [x, y] = inside();
        disc(context, alpha(pick(random, leaves), between(random, 0.3, 0.75)), x, y, between(random, 5, 11), between(random, 4, 8), random() * 3);
    }
};

const paintHedges = (context: Paint, hedges: string, look: Look) => {
    const random = seeded(29);
    const cells = [...hedges].flatMap((kind, cell) => (kind === "#" ? [cell] : []));
    const outlines = outlinesOf(cells.map(cornersOf));
    const trace = (up: number) => {
        context.beginPath();
        for (const outline of outlines) traceSoft(context, outline.map(([x, y]): Corner => [x, y - up]), 24);
    };
    trace(0);
    context.fillStyle = look.base;
    context.fill();
    castShadows(context, 0);
    context.save();
    context.clip();
    trace(11);
    context.fillStyle = look.top;
    context.fill();
    context.save();
    context.clip();
    for (const cell of cells) {
        const { x, y } = centreOf(cell);
        paintLeaves(context, look, random, 30, () => [x + between(random, -38, 38), y - 11 + between(random, -38, 38)]);
        if (random() < 0.28) {
            const [roseX, roseY] = [x + between(random, -18, 18), y - 10 + between(random, -16, 16)];
            for (const petal of [0, 2.1, 4.2]) disc(context, look.rose, roseX + Math.cos(petal) * 5, roseY + Math.sin(petal) * 5, 5.5);
            disc(context, terrain.timber, roseX, roseY, 3);
        }
    }
    for (const cell of cells) {
        const [column, row] = [cell % columns, Math.floor(cell / columns)];
        if (!column || column === columns - 1 || !row || row === rows - 1 || (column + row) % 2 || [-1, 0, 1].some((down) => hedges.slice(cell + down * columns - 1, cell + down * columns + 2) !== "###")) continue;
        const { x, y } = centreOf(cell);
        shade(context, x, y - 2, 42, 40, 0, 0.5);
        for (const [tone, up, reach] of [[look.base, 10, 36], [look.top, 15, 32]] as const) disc(context, tone, x, y - up, reach, reach * 0.92);
        for (const [count, up, reach] of [[40, 17, 26], [22, 23, 15]]) paintLeaves(context, look, random, count, () => {
            const [turn, far] = [random() * 7, Math.sqrt(random()) * reach];
            return [x + Math.cos(turn) * far, y - up + Math.sin(turn) * far * 0.9];
        });
    }
    trace(11);
    context.lineWidth = 7;
    context.strokeStyle = alpha(look.edge, 0.55);
    context.stroke();
    context.restore();
    context.restore();
    castShadows(context);
};

const border = 30;
const paintGarden = (context: Paint, hedges: string, look: Look) => {
    const random = seeded(17);
    flood(context, look.land[0]);
    castShadows(context, 0);
    for (let patch = 0; patch < 90; patch++) disc(context, alpha(random() < 0.5 ? look.land[1] : look.land[2], 0.4), random() * boardWidth, between(random, top, boardHeight), between(random, 30, 110), between(random, 16, 44));
    castShadows(context);
    paintManor(context);
    block(context, look.base, left - border, top - 16, right - left + border * 2, bottom - top + 16 + border, 30);
    castShadows(context, 0);
    context.save();
    context.beginPath();
    context.roundRect(left - border, top - 22, right - left + border * 2, bottom - top + 12 + border, 30);
    context.clip();
    block(context, look.top, left - border, top - 22, right - left + border * 2, bottom - top + border + 12, 30);
    paintLeaves(context, look, random, 2600, () => (random() < 0.66 ? [between(random, left - border, right + border), random() < 0.4 ? between(random, top - 22, top) : between(random, bottom, bottom + border)] : [random() < 0.5 ? between(random, left - border, left) : between(random, right, right + border), between(random, top, bottom)]));
    context.restore();
    block(context, terrain.shade, left, top, right - left, bottom - top, 20);
    block(context, alpha(look.ground, 0.4), left, top, right - left, bottom - top, 20);
    for (let pebble = 0; pebble < 2400; pebble++) disc(context, alpha(random() < 0.5 ? terrain.drift : terrain.shade, between(random, 0.2, 0.5)), between(random, left + 4, right - 4), between(random, top + 4, bottom - 4), between(random, 1.2, 3.6));
    for (let leaf = 0; leaf < 70; leaf++) disc(context, alpha(pick(random, [terrain.lane, terrain.thatch, terrain.moss]), alphas.soft), between(random, left, right), between(random, top, bottom), 6, 3, random() * 3);
    castShadows(context);
    const { x, y } = centreOf(crypt);
    disc(context, terrain.crag, x, y, 33);
    disc(context, terrain.slate, x, y, 27);
    ring(context, terrain.drift, strokes.hair, x, y, 22);
    for (let mark = 0; mark < 8; mark++) disc(context, terrain.drift, x + Math.cos((mark * Math.PI) / 4) * 15, y + Math.sin((mark * Math.PI) / 4) * 15, 2);
    paintHedges(context, hedges, look);
    flood(context, "rgba(16, 20, 52, 0.26)");
    for (const x of [27, boardWidth - 27]) for (const down of [330, 620, 900]) lampPost(context, x, down);
    statue(context, 30, 480);
    statue(context, boardWidth - 30, 480);
    for (const [x, down, size, lean] of [[24, 745, 0.9, -0.08], [1892, 760, 0.95, 0.1]]) tombstone(context, x, down, size, lean);
    for (const [x, down, size] of [[22, 985, 1], [1898, 985, 1], [24, 628, 0.7], [1897, 632, 0.75]]) pumpkin(context, x, down, size);
    for (let grass = 0; grass < 70; grass++) tuft(context, grass % 3 ? look.top : look.leaves[0], between(random, 10, boardWidth - 10), between(random, bottom + 62, boardHeight), between(random, 0.7, 1.2));
    for (const [x, down] of [[27, 240], [1893, 240], [27, 530], [1893, 530], [27, 810], [1893, 810]]) drawGlow(context, x, down, 120, colours.warning);
    drawGlow(context, 960, 130, 330, colours.warning);
    vignette(context, 0.4);
};

const bats = [[0, 130, 9200], [0.4, 96, 11800], [0.75, 160, 10400]];
const drawBats = (context: Paint, now: number) => {
    context.fillStyle = colours.chrome;
    for (const [share, height, turn] of bats) {
        const along = (now / turn + share) % 1;
        const [x, y, flap] = [boardWidth * (along * 1.2 - 0.1), height + Math.sin(along * 20) * 26, Math.sin(now / 70 + share * 9)];
        context.beginPath();
        context.moveTo(x, y - 5);
        for (const side of [1, -1]) {
            context.quadraticCurveTo(x + side * 12, y - 13 - flap * 7, x + side * 25, y - 4 - flap * 13);
            context.quadraticCurveTo(x + side * 17, y + 1 - flap * 4, x + side * 12, y + 5 - flap * 4);
            context.quadraticCurveTo(x + side * 6, y + 2, x, y + 8);
        }
        context.fill();
    }
};

const drawFog = (context: Paint, now: number) => {
    context.globalAlpha = 0.3;
    for (let bank = 0; bank < 6; bank++) {
        const x = ((now * (0.012 + bank * 0.002) + bank * 420) % (boardWidth + 700)) - 350;
        context.save();
        context.translate(x, 250 + ((bank * 331) % 720));
        context.scale(1, 0.34);
        drawGlow(context, 0, 0, 330, terrain.capShade);
        context.restore();
    }
    context.globalAlpha = 1;
};

const lastThere = new Map<number, number>();
const drawDots = (context: Paint, view: GhostMunchView, own: Point | undefined, now: number) => {
    const maze = view.round * columns * rows;
    for (const cell of dotsIn(dotsAt(view, now))) if (!own || apart(own, centreOf(cell)) >= dotReach) lastThere.set(maze + cell, now);
    const spots = [...lastThere].flatMap(([key, last]) => {
        const [cell, left] = [key - maze, 1 - (now - last) / pressFor];
        if (left <= 0 || left > 1 || cell < 0 || cell >= columns * rows) {
            lastThere.delete(key);
            return [];
        }
        const { x, y } = centreOf(cell);
        const age = now - Math.max(view.grownAt, view.growsAt !== null && now >= view.growsAt ? view.growsAt : -Infinity) - apart({ x, y }, centreOf(crypt)) * 0.35;
        const grown = ease(age / 220) * left;
        return grown <= 0 ? [] : [{ x, y, size: grown * (7 + Math.sin(now / 300 + cell) * 0.6) }];
    });
    if (showPearls(context, spots.map(({ x, y, size }) => ({ x, y, size: size / 7 })))) return;
    for (const [colour, aside, share] of [[alpha(colours.warning, alphas.faded), 0, 1.9], [colours.coin, 0.8, 1], [`color-mix(in srgb, ${colours.warning} 55%, white)`, 0, 0.92], ["#ffffff", -2, 0.36]] as const) {
        context.fillStyle = colour;
        context.beginPath();
        for (const { x, y, size } of spots) {
            context.moveTo(x + aside + size * share, y + aside);
            context.arc(x + aside, y + aside, size * share, 0, Math.PI * 2);
        }
        context.fill();
    }
};

const drawLantern = (context: Paint, x: number, y: number, since: number, goAt: number, now: number, isToy: boolean) => {
    const taken = since - lanternAgain;
    const lit = now >= since ? ease((now - since) / 300) : taken < goAt ? 0 : 1 - ease((now - taken) / 300);
    const sway = Math.sin(now / 480 + x) * 0.12;
    shade(context, x, y + 24, 26, 11);
    context.globalAlpha = lit;
    if (lit > 0) drawGlow(context, x, y, 84 + Math.sin(now / 210) * 6, colours.warning);
    context.globalAlpha = alphas.faded + (1 - alphas.faded) * lit;
    context.save();
    context.translate(x, y - 28);
    context.rotate(sway);
    if (isToy) {
        context.globalAlpha = 1;
        if (lit < 1) showLantern(context, false);
        context.globalAlpha = lit;
        if (lit > 0) showLantern(context, true);
        context.restore();
        context.globalAlpha = 1;
        return;
    }
    context.scale(1.35, 1.35);
    context.strokeStyle = terrain.drift;
    context.lineWidth = strokes.thin;
    context.beginPath();
    context.arc(0, 2, 9, Math.PI, 0);
    context.stroke();
    block(context, terrain.gold, -13, 4, 26, 7, 4);
    context.fillStyle = domed(context, lit > 0 ? colours.warning : terrain.slate, 0, 22, 17);
    context.beginPath();
    context.roundRect(-14, 9, 28, 26, 10);
    context.fill();
    if (lit > 0) disc(context, "#ffffff", 0, 23, 5 + Math.sin(now / 80) * 0.8, 8 + Math.sin(now / 95));
    for (const bar of [-9, 9]) line(context, terrain.gold, strokes.thin, [[bar, 10], [bar, 34]]);
    block(context, terrain.gold, -15, 33, 30, 7, 4);
    context.restore();
    context.globalAlpha = 1;
};

const traceSheet = (context: Paint, size: number, now: number) => {
    context.beginPath();
    context.moveTo(-size, size * 0.85);
    context.bezierCurveTo(-size * 1.06, -size * 0.2, -size * 0.8, -size * 1.16, 0, -size * 1.16);
    context.bezierCurveTo(size * 0.8, -size * 1.16, size * 1.06, -size * 0.2, size, size * 0.85);
    for (let fold = 0; fold < 4; fold++) {
        const from = size - (fold * size) / 2;
        const down = size * (0.98 + 0.12 * Math.sin(now / 130 + fold * 1.7));
        context.quadraticCurveTo(from - size * 0.08, down + size * 0.14, from - size * 0.25, down);
        context.quadraticCurveTo(from - size * 0.4, size * 0.74, from - size / 2, size * 0.85);
    }
};

const sheets: { [temper in Temper]: string } = { hunter: terrain.cap, sly: terrain.bloom, giddy: terrain.leaf, dozer: terrain.gold, keeper: terrain.capShade, fader: terrain.cap };

const drawHat = (context: Paint, temper: Temper, size: number, now: number) => {
    const up = -size * 1.06;
    if (temper === "hunter") for (const side of [-1, 1]) line(context, colours.chrome, 4, [[side * size * 0.6, -size * 0.8], [side * size * 0.16, -size * 0.58]]);
    if (temper === "sly") {
        block(context, colours.chrome, -size * 0.66, up - 1, size * 1.32, 7, 4);
        block(context, colours.chrome, -size * 0.42, up - 20, size * 0.84, 23, [6, 6, 2, 2]);
        block(context, terrain.tile, -size * 0.42, up - 6, size * 0.84, 5, 1);
    }
    if (temper === "giddy") {
        context.fillStyle = domed(context, terrain.lava, 0, up + 4, size * 0.6);
        context.beginPath();
        context.ellipse(0, up + 7, size * 0.62, size * 0.5, 0, Math.PI, 0);
        context.fill();
        line(context, colours.chrome, 3, [[0, up - 5], [0, up - 13]]);
        const turn = Math.cos(now / 45);
        line(context, colours.warning, 6, [[-turn * size * 0.6, up - 14], [turn * size * 0.6, up - 14]]);
    }
    if (temper === "dozer") {
        const droop = Math.sin(now / 500) * 3;
        shape(context, terrain.macaw, [[-size * 0.62, up + 11], [-size * 0.2, up - 12], [size * 0.5, up - 18 + droop], [size * 1.05, up + 6 + droop], [size * 0.55, up - 2], [size * 0.62, up + 11]], 9);
        block(context, terrain.cap, -size * 0.7, up + 6, size * 1.4, 8, 4);
        disc(context, terrain.cap, size * 1.06, up + 9 + droop, 6);
    }
    if (temper === "keeper") {
        context.fillStyle = domed(context, terrain.slate, 0, up + 8, size);
        context.beginPath();
        context.ellipse(0, up + 16, size * 0.84, size * 0.8, 0, Math.PI, 0);
        context.fill();
        block(context, terrain.capShade, -size * 0.9, up + 12, size * 1.8, 6, 3);
        shape(context, terrain.tile, [[-3, up - 4], [4, up - 22], [18, up - 20], [12, up - 8], [4, up - 2]], 8);
    }
};

const paintGhost = (context: Paint, temper: Temper, sheet: string, [lookX, lookY]: Spot, size: number, scared: boolean, naps: boolean, now: number) => {
    for (const side of [-1, 1]) disc(context, sheet, side * size * 0.98, size * (scared ? -0.5 : 0.12), size * 0.3, size * 0.22, side * (scared ? -0.9 : 0.5));
    traceSheet(context, size, now);
    context.fillStyle = domed(context, sheet, 0, -size * 0.2, size * 1.1);
    context.fill();
    for (const side of [-1, 1]) {
        disc(context, colours.chrome, side * size * 0.34 + lookX, -size * 0.36 + lookY, size * 0.17, size * (naps ? 0.05 : scared ? 0.17 : 0.25));
        if (!naps) disc(context, "#ffffff", side * size * 0.34 + lookX - 1.5, -size * 0.44 + lookY, size * 0.06);
        disc(context, alpha(terrain.bloom, alphas.soft), side * size * 0.58 + lookX / 2, size * 0.02 + lookY / 2, size * 0.14, size * 0.09);
    }
    if (scared) line(context, colours.chrome, strokes.thin, [-0.3, -0.15, 0, 0.15, 0.3].map((along, place): Spot => [along * size + lookX, size * (place % 2 ? 0.1 : 0.22) + lookY]));
    else disc(context, colours.chrome, lookX, size * 0.1 + lookY, size * 0.12, size * 0.16);
    drawHat(context, temper, size, now);
};

const drawGhost = (context: Paint, temper: Temper, spot: Point, way: Point, fear: number, risen: number, now: number, isToy: boolean) => {
    const naps = temper === "dozer" && !way.x && !way.y;
    const bob = Math.sin(now / 260 + spot.x * 0.01) * 3;
    const off = Math.hypot(way.x, way.y) || 1;
    const look: Spot = [(way.x / off) * 4, (way.y / off) * 4];
    const size = risen * (1 + 0.16 * Math.sin(fear * Math.PI));
    const seen = temper === "fader" ? fear + (1 - fear) * clamp(0.6 + 0.9 * Math.sin(now / 520), 0.14, 1) : 1;
    context.globalAlpha = seen;
    shade(context, spot.x + 13, spot.y + 34, 28 * size, 14 * size, 0, 0.5);
    for (const [mien, share] of [[naps ? "asleep" : "awake", 2 - 2 * fear], ["scared", 2 * fear]] as const) {
        if (share <= 0) continue;
        const isBlue = mien === "scared";
        const sheet = isBlue ? colours.accent : sheets[temper];
        context.save();
        context.translate(spot.x, spot.y - 3 + bob);
        context.globalAlpha = seen * (isBlue ? fear : 1 - fear);
        drawGlow(context, 0, 0, 66 * size, sheet);
        context.globalAlpha = seen * Math.min(1, share);
        if (isToy) showSpook(context, temper, mien, look, size, now);
        else paintGhost(context, temper, sheet, look, 27 * size, isBlue, naps, now);
        context.restore();
    }
    for (let letter = 0; naps && isToy && letter < 2; letter++) {
        const rise = (now / 1400 + letter / 2) % 1;
        context.globalAlpha = Math.sin(rise * Math.PI) * (1 - fear);
        showSnore(context, spot.x + 26 + rise * 18, spot.y - 34 - rise * 32, 0.7 + rise * 0.6, 0.2 * Math.sin(now / 400 + letter * 3));
    }
    context.globalAlpha = 1;
};

const drawGhosts = (context: Paint, view: GhostMunchView, { positions = {}, now }: DrawPage, isToy: boolean) => {
    const home = centreOf(crypt);
    for (const { x, y, at } of view.meals.filter((meal) => meal.ghost)) {
        const [age, share] = [now - at, ease((now - at - 200) / (ghostBack - 700))];
        if (age < 0 || age > ghostBack - 500) continue;
        const [middle, up] = [x + (home.x - x) * share, y + (home.y - y) * share + Math.sin(now / 90) * 2];
        if (isToy) {
            if (age < fadeFor) {
                context.save();
                context.translate(x, y - 3);
                context.globalAlpha = 1 - age / fadeFor;
                showSpook(context, "scared", "scared", [0, 0], 1 + (0.5 * age) / fadeFor, now);
                context.restore();
            }
            context.globalAlpha = Math.min(1, age / fadeFor, (ghostBack - 500 - age) / fadeFor);
            showEyes(context, middle, up);
            context.globalAlpha = 1;
            continue;
        }
        for (const side of [-1, 1]) {
            disc(context, "#ffffff", middle + side * 9, up, 7, 9);
            disc(context, colours.chrome, middle + side * 9, up, 3.5, 5);
        }
    }
    for (const [ghost, steps] of Object.entries(view.ghosts)) {
        const risen = ease((now - steps[0].at + 450) / 450);
        if (risen <= 0) continue;
        const [spot, ahead] = [ghostAt(steps, now), ghostAt(steps, now + 120)];
        drawGhost(context, view.tempers[Number(ghost)], spot, { x: ahead.x - spot.x, y: ahead.y - spot.y }, glideOf(`spook ${ghost}`, isScared(view.glows, spot, positions, now), now), risen, now, isToy);
    }
};

const wayTo = (hedges: string, here: number, blocked: (cell: number) => boolean, most: number, fits: (cell: number) => boolean): number | null => {
    const seen = new Set([here]);
    let edge = [{ cell: here, first: here }];
    for (let far = 0; edge.length && far <= most; far++) {
        const found = edge.find(({ cell }) => fits(cell));
        if (found) return found.first;
        edge = edge.flatMap(({ cell, first }) =>
            nextTo(hedges, cell).flatMap((next) => {
                if (seen.has(next) || blocked(next)) return [];
                seen.add(next);
                return [{ cell: next, first: far ? first : next }];
            }),
        );
    }
    return null;
};

export default {
    id: "ghostMunch",
    title: "Ghost Munch",
    rules: ["Eat dots and dodge the ghosts", "A lantern lets you eat ghosts"],
    blurb: "Eat dots in a maze full of ghosts",
    track: "arcade",
    mouse: "run",
    air: "fireflies",
    level: true,

    start: (slots, random, goAt, spots): GhostMunchGame => {
        const order = {
            spots,
            plans: shuffle(random, Object.keys(plans) as PlanName[]).slice(0, mazes),
            looks: shuffle(random, [...looks.keys()]).slice(0, mazes),
            moods: shuffle(random, tempers),
        };
        return { random, slots, ...order, ...freshMaze(random, slots, order, 1, goAt), next: null, points: zeros(slots), ghostsEaten: zeros(slots) };
    },

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            if (!game.next || now < game.endedAt + showFor) return;
            Object.assign(game, game.next, { next: null });
            startRound(game.slots, game.starts, `Maze ${game.round}`, effects);
            return;
        }
        if (now < game.goAt) return;
        if (now >= game.goAt + mazeFor) {
            endRound(game, mazes, breakFor, now, effects);
            game.next = game.round < mazes ? freshMaze(game.random, game.slots, game, game.round + 1, now + breakFor) : null;
            return;
        }
        const here = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot));
        const present = here.filter((slot) => !isStunned(game.hits[slot], now));
        const standing = Object.fromEntries(here.map((slot) => [slot, positions[slot]]));
        const seenAt = now - mostBehind(lags, here, judgeMost);
        if (game.growsAt !== null && now >= game.growsAt) Object.assign(game, { dots: fieldOf(game.hedges, game.lanterns), grownAt: game.growsAt, growsAt: null });
        for (const ghost of Object.keys(game.ghosts).map(Number)) {
            const steps = game.ghosts[ghost];
            if (now >= steps.at(-1)!.at - lead) game.ghosts[ghost] = [...steps.filter((_, place) => (steps[place + 1]?.at ?? Infinity) > now - 250), choose(game, ghost, now, here, standing)];
        }
        eatDots(game, present, positions, now, effects);
        for (const [key, litAt] of Object.entries(game.lanterns)) {
            const slot = now >= litAt ? nearestTo(centreOf(Number(key)), present, positions, lanternReach) : null;
            if (slot === null) continue;
            game.lanterns[Number(key)] = Math.round(now) + lanternAgain;
            game.glows[slot] = Math.round(now) + glowFor;
            effects.push({ kind: "sound", name: "turbo" });
        }
        for (const slot of present) {
            const spot = positions[slot]!;
            const glowing = now < (game.glows[slot] ?? -Infinity);
            for (const [ghost, steps] of Object.entries(game.ghosts)) {
                const at = ghostAt(steps, seenAt);
                if (seenAt < steps[0].at || apart(at, spot) >= ghostReach) continue;
                if (glowing) {
                    feed(game, slot, at, ghostWorth, now, true);
                    game.ghostsEaten[slot] += 1;
                    game.ghosts[Number(ghost)] = [{ cell: crypt, at: Math.round(now) + ghostBack }];
                    effects.push({ kind: "sound", name: "gem", slot });
                } else if (!isSafe(game.hits[slot], now) && !isScared(game.glows, at, standing, now)) {
                    hurt(game, slot, spot, now, effects);
                    effects.push({ kind: "sound", name: "ghost", slot });
                }
            }
            if (!glowing) continue;
            for (const rival of present) {
                if (rival === slot || now < (game.glows[rival] ?? -Infinity) || isSafe(game.hits[rival], now) || apart(positions[rival]!, spot) >= runnerRadius * 2 + 4) continue;
                feed(game, slot, spot, hurt(game, rival, positions[rival]!, now, effects), now);
                effects.push({ kind: "sound", name: "steal", slot });
            }
        }
        if (game.meals.length) game.meals = game.meals.filter((meal) => now < meal.at + ghostBack);
    },

    view: ({ round, goAt, endedAt, starts, look, hedges, dots, growsAt, grownAt, lanterns, tempers: moods, ghosts, glows, hits, meals, points, next }, now) => ({
        round,
        goAt,
        endedAt,
        endsAt: endedAt !== null ? endedAt + breakFor : now < goAt ? goAt : goAt + mazeFor,
        starts,
        look,
        hedges,
        dots,
        growsAt,
        grownAt,
        lanterns,
        tempers: moods,
        ghosts,
        glows,
        hits,
        meals,
        points,
        next: next && { look: next.look, hedges: next.hedges, tempers: next.tempers },
    }),

    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => isStunned(game.hits[slot], now)).map((slot) => [slot, { stunned: true }])),

    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], speed, walls: wallsOf(view.hedges), frozen: view.round > 1 && now < view.goAt || view.endedAt !== null }),

    bot: (view, page) => {
        if (page.now < view.goAt || view.endedAt !== null) return null;
        const here = tileAt(page.at);
        const beat = Math.floor(page.now / 900);
        const glowing = page.now < (view.glows[page.slot] ?? -Infinity) - 600;
        const spots = Object.entries(page.positions).flatMap(([slot, spot]) => (spot && Number(slot) !== page.slot ? [{ slot: Number(slot), spot }] : []));
        const heedless = page.luck(`heedless ${beat}`) < 0.14;
        const ghosts = Object.values(view.ghosts).filter((steps) => page.now > steps[0].at - 300);
        const feared = heedless || glowing ? [] : ghosts.filter((steps) => !isScared(view.glows, ghostAt(steps, page.now), page.positions, page.now)).flatMap((steps) => [0, 200, 450].map((ahead) => ghostAt(steps, page.now + ahead)));
        if (!heedless && !glowing) feared.push(...spots.filter(({ slot }) => page.now < (view.glows[slot] ?? -Infinity)).map(({ spot }) => spot));
        const room = (cell: number) => Math.min(Infinity, ...feared.map((ghost) => apart(ghost, centreOf(cell))));
        const blocked = (cell: number) => room(cell) < cellSize * 1.5;
        const go = (cell: number) => ({ ...centreOf(cell), dash: room(here) < cellSize * 1.6 && page.luck(`dash ${beat}`) < 0.5 });
        if (room(here) < cellSize * 1.9) return go(nextTo(view.hedges, here).reduce((best, cell) => (room(cell) > room(best) ? cell : best), here));
        if (glowing) {
            const prey = new Set([...ghosts.map((steps) => tileAt(ghostAt(steps, page.now + 200))), ...spots.filter(({ slot }) => page.now >= (view.hits[slot]?.at ?? -Infinity) + safeFor && page.now >= (view.glows[slot] ?? -Infinity)).map(({ spot }) => tileAt(spot))]);
            const hunt = page.luck(`hunt ${beat}`) < 0.75 ? wayTo(view.hedges, here, () => false, 7, (cell) => prey.has(cell)) : null;
            if (hunt !== null) return go(hunt);
        }
        const lantern = page.luck(`lantern ${beat}`) < 0.7 ? wayTo(view.hedges, here, blocked, 6, (cell) => cell !== here && page.now > (view.lanterns[cell] ?? Infinity) + 300) : null;
        const dots = dotsAt(view, page.now);
        const dot = lantern ?? wayTo(view.hedges, here, blocked, 40, (cell) => cell !== here && dots[Math.floor(cell / columns)][cell % columns] === "." && page.luck(`taste ${beat} ${cell}`) < 0.8);
        return go(dot ?? here);
    },

    draw: (context, view, page) => {
        const { now, positions = {}, you = -1 } = page;
        const { next } = view;
        if (next) layAhead(`ghostMunch ${view.goAt}`, () => layGarden(context, { ...next, round: view.round + 1 }) && keepSpooks(context, next.tempers));
        if (!drawManor(context, view, now)) {
            drawLayer(context, "ghostMunch", `${view.look} ${view.hedges}`, (layer) => paintGarden(layer, view.hedges, looks[view.look]), 2);
            drawBats(context, now);
        }
        drawFog(context, now);
        const isToy = keepSpooks(context, view.tempers);
        drawDots(context, view, positions[you], now);
        for (const [cell, since] of Object.entries(view.lanterns)) drawLantern(context, centreOf(Number(cell)).x, centreOf(Number(cell)).y, since, view.goAt, now, isToy);
        for (const [key, spot] of yoursLast(positions, you)) {
            const [glows, hit] = [(view.glows[Number(key)] ?? -Infinity) - now, view.hits[Number(key)]];
            if (!spot) continue;
            if (glows > 0) {
                context.globalAlpha = clamp(Math.min(glows, glowFor - glows) / fadeFor, 0, 1);
                drawGlow(context, spot.x, spot.y, 120 + Math.sin(now / 130) * 10, colours.warning);
                drawProgressRing(context, spot.x, spot.y, runnerRadius + ringGap, glows / glowFor, colours.warning);
                for (const [turn, far] of [[0, 34], [2.1, 40], [4.2, 36]]) glintAt(context, "#fef9c3", 4, spot.x + Math.cos(now / 500 + turn) * far, spot.y + Math.sin(now / 500 + turn) * far, 0.5);
                context.globalAlpha = 1;
            }
            drawShield(context, key, glows > 0 || !hit ? 0 : hit.at + safeFor, now, spot.x, spot.y, runnerRadius + ringGap);
            if (hit) drawPop(context, hit.lost ? `-${hit.lost}` : "Caught", hit.x, hit.y - 34, now - hit.at, colours.danger);
        }
        drawGhosts(context, view, page, isToy);
        for (const { slot, x, y, at, worth } of view.meals) {
            const share = (now - at) / popFor;
            for (let spark = 0; spark < 9 && share >= 0 && share < 1; spark++) glintAt(context, spark % 2 ? colours.accent : "#fef9c3", 4, x + Math.cos(spark * 0.7) * 60 * ease(share), y + Math.sin(spark * 0.7) * 60 * ease(share), 0.9 * (1 - share));
            drawPop(context, `+${worth}`, x, y - 34, now - at, lookOf(slot).colour);
        }
        drawBetweenRounds(context, { ...view, winner: null, out: {} }, page, mazes);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === mazes && now >= game.goAt + mazeFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Ghost Eater",
        lines: ["Boo right back", "They taste like cold air"],
        lowest: false,
        entries: game.slots.filter((slot) => game.ghostsEaten[slot] > 0).map((slot) => ({ slot, value: game.ghostsEaten[slot], text: countText(game.ghostsEaten[slot], "Ghost") })),
    }),

    luckySpots: ({ hedges, lanterns, round, goAt }, now) => (round < mazes && now > goAt + mazeFor - luckyFor ? [] : [...hedges]).flatMap((kind, cell) => (kind === "." && cell !== crypt && !(cell in lanterns) ? [centreOf(cell)] : [])),
} satisfies MiniGame<GhostMunchGame, GhostMunchView>;

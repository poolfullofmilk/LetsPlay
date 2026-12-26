import type { Choice, Point, Random } from "../Contract.ts";
import { apart, clamp } from "../Geometry.ts";
import { pick, seeded, shuffle } from "../Random.ts";
import { boardHeight, boardWidth } from "../Theme.ts";
import { bandWidth, landWidth } from "./Boards/Board.ts";
import type { BoardSpec, SpaceKind } from "./Boards/Board.ts";
import type { Spot } from "../Scenery.ts";
import type { TrickState } from "./Boards/Tricks.ts";
import cloudCastle from "./Boards/CloudCastle.ts";
import frostPeak from "./Boards/FrostPeak.ts";
import lavaLagoon from "./Boards/LavaLagoon.ts";
import lostTemple from "./Boards/LostTemple.ts";
import neonHarbor from "./Boards/NeonHarbor.ts";
import pirateCove from "./Boards/PirateCove.ts";

export type { SpaceKind };
export type Kinds = { [space: number]: SpaceKind | undefined };

type Link = [one: number, other: number];

interface Trail {
    points: Point[];
    spaces: number[];
    bridge: boolean;
}

interface Prop extends Point {
    kind: number;
    size: number;
}

export interface Board extends Choice {
    spec: BoardSpec;
    spaces: Point[];
    links: Link[];
    ways: number[][];
    far: number[][];
    trails: Trail[];
    tricky: number[][];
    ride: [number, number] | null;
    start: number;
    lane: number[];
    lair: number;
    portals: [number, number][];
    die: Point;
    islets: number[];
    fills: Point[][];
    scraps: Point[][];
    props: Prop[];
    specks: Point[];
    tufts: Point[];
    patches: Point[];
}

export interface Step {
    end: number;
    path: number[];
}

export const gemClear = 3;
const gemTries = 6;

export const kindClear = 2;
const healClear = 4;

const spacing = 100;

const suits: { [id: string]: [fewest: number, most: number] } = { cloudCastle: [2, 3], lavaLagoon: [4, 5], lostTemple: [6, 7], frostPeak: [7, 8], pirateCove: [8, 9], neonHarbor: [9, 10] };
const roomFor: { [id: string]: number } = { cloudCastle: 6 };

const beside = { near: 42, far: landWidth / 2 - 6, open: bandWidth / 2 + 30 };

export const offLine = (point: Point, points: readonly Point[]): number => {
    let least = Infinity;
    for (let index = 1; index < points.length; index++) {
        const [from, to] = [points[index - 1], points[index]];
        const length = (to.x - from.x) ** 2 + (to.y - from.y) ** 2;
        const share = length > 0 ? clamp(((point.x - from.x) * (to.x - from.x) + (point.y - from.y) * (to.y - from.y)) / length, 0, 1) : 0;
        least = Math.min(least, (point.x - from.x - (to.x - from.x) * share) ** 2 + (point.y - from.y - (to.y - from.y) * share) ** 2);
    }
    return Math.sqrt(least);
};

const stepsOver = (ways: readonly number[][], space: number): number[] => {
    const steps = ways.map(() => Infinity);
    steps[space] = 0;
    const queue = [space];
    for (let head = 0; head < queue.length; head++) {
        for (const next of ways[queue[head]]) {
            if (steps[next] !== Infinity) continue;
            steps[next] = steps[queue[head]] + 1;
            queue.push(next);
        }
    }
    return steps;
};

export const within = (spot: Point, ring: readonly Point[]): boolean => {
    let inside = false;
    for (let index = 0, before = ring.length - 1; index < ring.length; before = index++) {
        const [one, other] = [ring[index], ring[before]];
        if (one.y > spot.y !== other.y > spot.y && spot.x < one.x + ((other.x - one.x) * (spot.y - one.y)) / (other.y - one.y)) inside = !inside;
    }
    return inside;
};

const scatter = (spaces: readonly Point[], trails: readonly Trail[], fills: readonly Point[][], { grow, bare, landmarks }: BoardSpec, seed: number) => {
    const random = seeded(seed);
    const clear = [...bare, ...landmarks.map(({ x, y, room }) => [x, y - room * 0.2, room] as const)];
    const props: Prop[] = [];
    const specks: Point[] = [];
    const tufts: Point[] = [];
    const patches: Point[] = [];
    for (let attempt = 0; attempt < 3600; attempt++) {
        const spot = { x: Math.round(20 + random() * (boardWidth - 40)), y: Math.round(100 + random() * (boardHeight - 170)) };
        const kind = random() < 0.72 ? 0 : 1;
        const size = 0.8 + random() * 0.4;
        const offs = trails.map((trail) => offLine(spot, trail.points));
        const offLand = Math.min(...offs.filter((_, index) => !trails[index].bridge));
        const offAny = Math.min(...offs);
        const offSpace = Math.min(...spaces.map((space) => apart(space, spot)));
        const filled = fills.some((fill) => within(spot, fill));
        if (offLand > beside.open && !filled && offAny > 60 && specks.length < 70 && specks.every((speck) => apart(speck, spot) > 70)) specks.push(spot);
        if ((offLand < beside.far || filled) && offSpace > 40 && tufts.length < 200 && tufts.every((tuft) => apart(tuft, spot) > 30)) tufts.push(spot);
        if ((offLand < 24 || filled) && patches.length < 60 && patches.every((patch) => apart(patch, spot) > 80)) patches.push(spot);
        const woods = grow.woods?.(spot) && offAny > beside.open;
        if (offLand < beside.near || (offLand > beside.far && !filled && !woods) || offAny < beside.near || props.length >= grow.most) continue;
        if (offSpace < 54 || props.some((prop) => apart(prop, spot) < 44) || clear.some(([x, y, radius]) => apart({ x, y }, spot) < radius)) continue;
        props.push({ ...spot, kind, size });
    }
    return { props: props.sort((first, second) => first.y - second.y), specks, tufts, patches };
};

const smoothed = (points: Point[]): Point[] => {
    let line = points;
    for (let pass = 0; pass < 2 && line.length > 2; pass++) {
        const next = [line[0]];
        for (let index = 1; index < line.length; index++) {
            const [from, to] = [line[index - 1], line[index]];
            next.push({ x: from.x * 0.75 + to.x * 0.25, y: from.y * 0.75 + to.y * 0.25 }, { x: from.x * 0.25 + to.x * 0.75, y: from.y * 0.25 + to.y * 0.75 });
        }
        next.push(line.at(-1)!);
        line = next;
    }
    return line;
};

const nearest = (spaces: readonly Point[], [x, y]: Spot) => spaces.reduce((best, spot, space) => (apart(spot, { x, y }) < apart(spaces[best], { x, y }) ? space : best), 0);

const built = (listed: BoardSpec): Board => {
    const spec = { ...listed, trails: [...listed.trails, listed.lane] };
    const spaces: Point[] = [];
    const named = new Map<string, number>();
    const junction = (name: string) => {
        if (!named.has(name)) named.set(name, spaces.push({ x: spec.junctions[name][0], y: spec.junctions[name][1] }) - 1);
        return named.get(name)!;
    };
    const links: Link[] = [];
    const trails = spec.trails.map((trail): Trail => {
        const [first, last] = [junction(trail.from), junction(trail.to)];
        const points = smoothed([spaces[first], ...(trail.bends ?? []).map(([x, y]) => ({ x, y })), spaces[last]]);
        const legs = points.slice(1).map((point, index) => apart(point, points[index]));
        const total = legs.reduce((sum, leg) => sum + leg, 0);
        const count = Math.max(1, Math.round(total / (spec.spacing ?? spacing)));
        const along = [first];
        for (let step = 1; step < count; step++) {
            let left = (total * step) / count;
            let leg = 0;
            while (leg < legs.length - 1 && left > legs[leg]) left -= legs[leg++];
            const share = left / legs[leg];
            along.push(spaces.push({ x: Math.round(points[leg].x + (points[leg + 1].x - points[leg].x) * share), y: Math.round(points[leg].y + (points[leg + 1].y - points[leg].y) * share) }) - 1);
        }
        along.push(last);
        for (let index = 1; index < along.length; index++) links.push([along[index - 1], along[index]]);
        return { points, spaces: along, bridge: Boolean(trail.bridge) };
    });
    const ways = spaces.map((_, space) => links.flatMap(([one, other]) => (one === space ? [other] : other === space ? [one] : [])).sort((first, second) => first - second));
    const fills = (spec.fills ?? []).map((ring) => ring.map((corner) => (typeof corner === "string" ? spaces[junction(corner)] : { x: corner[0], y: corner[1] })));
    const scraps = (spec.scraps ?? []).map((ring) => ring.map(([x, y]) => ({ x, y })));
    return {
        id: spec.id,
        title: spec.title,
        about: `Suits ${suits[spec.id].join(" to ")} Players`,
        spec,
        spaces,
        links,
        ways,
        far: spaces.map((_, space) => stepsOver(ways, space)),
        trails,
        tricky: spec.trick.trails.map(([from, to]) => trails[spec.trails.findIndex((trail) => trail.from === from && trail.to === to)].spaces),
        ride: spec.trick.ride ? [junction(spec.trick.ride.from), junction(spec.trick.ride.to)] : null,
        start: junction(spec.start),
        lane: trails.at(-1)!.spaces.slice(0, -1),
        lair: junction(spec.lair),
        portals: spec.portals.map(([one, other]) => [nearest(spaces, one), nearest(spaces, other)]),
        die: { x: spec.die[0], y: spec.die[1] },
        islets: [...named.values()].filter((space) => trails.filter((trail) => trail.spaces[0] === space || trail.spaces.at(-1) === space).every((trail) => trail.bridge)),
        fills,
        scraps,
        ...scatter(spaces, trails, [...fills, ...scraps], spec, spaces.length * 977 + spec.id.length),
    };
};

export const boards: Board[] = [pirateCove, frostPeak, lostTemple, lavaLagoon, neonHarbor, cloudCastle].map(built);

export const mapChoices: Choice[] = boards.toSorted((one, other) => one.spaces.length - other.spaces.length).map(({ id, title, about }) => ({ id, title, about, most: roomFor[id] }));

export const mapFor = (players: number, picked: string | null): string => (mapChoices.find(({ id, most = players }) => id === picked && players <= most) ?? mapChoices.find(({ id }) => players <= suits[id][1])!).id;

export const boardOf = (id: string | undefined): Board => boards.find((each) => each.id === id) ?? boards[0];

export const roadsOf = (board: Board, state: TrickState, stars: number): Board => {
    const ways = board.ways.map((each) => [...each]);
    const { shut, ride } = board.spec.trick;
    board.tricky.forEach((spaces, trail) => {
        if (!shut?.(state, trail)) return;
        for (const [outside, inside] of [spaces, spaces.toReversed()]) if (!board.islets.includes(outside)) ways[outside] = ways[outside].filter((space) => space !== inside);
    });
    if (ride && stars >= ride.stars) for (const back of [false, true]) if (ride.open(state, back)) ways[board.ride![Number(back)]].push(board.ride![Number(!back)]);
    return { ...board, ways };
};

export const gemsFor = (players: number, board: Board): number => Math.min(players + 2, Math.floor(board.spaces.length / 6), 10);

const kindEvery: { [kind in SpaceKind]: number } = { shop: 21, gift: 8, lucky: 24, again: 12, heal: 24 };
export const kindCount = (board: Board, kind: SpaceKind): number => Math.round(board.spaces.length / kindEvery[kind]);

export const twinOf = (board: Board, space: number): number | null => {
    const pair = board.portals.find((portal) => portal.includes(space));
    return pair ? (pair[0] === space ? pair[1] : pair[0]) : null;
};

const kindOrder = ["gift", "lucky", "again", "heal"] as const;

export const kindsOf = (board: Board, random: Random): Kinds => {
    const apartFrom = (others: readonly number[]) => (space: number) => others.every((other) => board.far[other][space] >= kindClear);
    const homes = Object.fromEntries(kindOrder.map((kind) => [kind, shuffle(random, board.spec.homes[kind])])) as BoardSpec["homes"];
    const kinds: Kinds = {};
    let free = board.spaces.map((_, space) => space).filter((space) => board.ways[space].length === 2 && apartFrom([...board.lane, board.lair, ...board.portals.flat()])(space));
    const place = (kind: SpaceKind, space: number) => {
        kinds[space] = kind;
        free = free.filter(apartFrom([space]));
    };
    for (let count = 0; count < kindCount(board, "shop"); count++) {
        const shops = Object.keys(kinds).map(Number);
        const clearOf = new Map(free.map((space) => [space, Math.min(...shops.map((shop) => board.far[shop][space]), board.spaces.length) + random() * 2 - free.filter((other) => board.far[other][space] < kindClear).length * 2]));
        place("shop", free.reduce((best, each) => (clearOf.get(each)! > clearOf.get(best)! ? each : best)));
    }
    for (let index = 0; index < kindCount(board, "gift"); index++) {
        for (const kind of kindOrder.filter((each) => index < kindCount(board, each))) {
            const [x, y] = homes[kind][index % homes[kind].length];
            const open = kind === "heal" ? free.filter((space) => board.far[board.lair][space] >= healClear) : free;
            const offs = new Map(open.map((space) => [space, apart(board.spaces[space], { x, y }) + random() * 110 + free.filter((other) => board.far[other][space] < kindClear).length * 150]));
            const space = open.reduce((best, each) => (offs.get(each)! < offs.get(best)! ? each : best));
            place(kind, space);
        }
    }
    return kinds;
};

export const dropGem = (board: Board, random: Random, taken: readonly number[], pawns: readonly number[], gems: readonly number[], leaderAt: number | null): number => {
    const open = board.spaces.map((_, space) => space).filter((space) => board.ways[space].length === 2 && ![...board.lane, board.lair, ...board.portals.flat(), ...gems].includes(space));
    const clear = open.filter((space) => !pawns.includes(space) && !taken.includes(space));
    const free = clear.length ? clear : open;
    const clearOf = (space: number) => Math.min(Infinity, ...[...pawns, ...gems].map((other) => board.far[other][space]));
    const most = Math.max(...free.map(clearOf));
    const pool = free.filter((space) => clearOf(space) >= Math.min(gemClear, most));
    const tries = [...Array(gemTries).keys()].map(() => pick(random, pool));
    if (leaderAt === null) return tries[0];
    return tries.reduce((best, space) => (board.far[leaderAt][space] > board.far[leaderAt][best] ? space : best));
};

const exits = (board: Board, at: number, before: number | null): number[] => {
    const ways = board.ways[at].filter((space) => !board.lane.includes(space) || (board.lane.includes(at) && board.lane.indexOf(space) > board.lane.indexOf(at)));
    const on = ways.filter((space) => space !== before);
    return on.length ? on : ways;
};

export const waysFrom = (board: Board, at: number, before: number | null, steps: number): Step[] =>
    exits(board, at, before).map((first) => {
        const path = [first];
        while (path.length < steps) {
            const on = exits(board, path.at(-1)!, path.at(-2) ?? at);
            if (on.length !== 1) break;
            path.push(on[0]);
        }
        return { end: path.at(-1)!, path };
    });

export const endsOf = (board: Board, at: number, first: number, steps: number): number[] => {
    let frontier = new Map([[`${first} ${at}`, [first, at]]]);
    for (let step = 1; step < steps; step++) {
        const onward = [...frontier.values()].flatMap(([space, before]) => {
            const on = exits(board, space, before);
            return on.length ? on.map((next) => [next, space]) : [[space, before]];
        });
        frontier = new Map(onward.map(([space, before]) => [`${space} ${before}`, [space, before]]));
    }
    return [...new Set([...frontier.values()].map(([space]) => space))];
};

const lookAhead = 12;

export const bestWay = (board: Board, at: number, before: number | null, steps: number, gems: readonly number[], risky: (space: number) => boolean): { first: number; score: number } => {
    const scoreOf = (space: number, from: number, left: number, open: readonly number[]): number => {
        const rest = open.filter((gem) => gem !== space);
        const taken = rest.length < open.length ? 100 : 0;
        const on = left > 0 ? exits(board, space, from) : [];
        if (on.length) return taken + Math.max(...on.map((next) => scoreOf(next, space, left - 1, rest)));
        return taken - (risky(space) ? 50 : 0) - Math.min(40, ...rest.map((gem) => board.far[gem][space]));
    };
    return exits(board, at, before)
        .map((first) => ({ first, score: scoreOf(first, at, Math.min(steps, lookAhead) - 1, gems) }))
        .reduce((best, way) => (way.score > best.score ? way : best));
};

export const toward = (board: Board, from: number, target: number, steps: number): number[] => {
    const path: number[] = [];
    let at = from;
    for (let step = 0; step < steps && at !== target; step++) {
        at = board.ways[at].reduce((best, next) => (board.far[target][next] < board.far[target][best] ? next : best));
        path.push(at);
    }
    return path;
};

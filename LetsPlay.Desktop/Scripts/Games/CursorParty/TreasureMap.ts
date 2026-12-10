// Treasure Trail's Boards, Trail Maps, Seeded Specials, Simultaneous Turns
import type { Choice, DrawPage, Effect, Point, Random } from "../Contract.ts";
import { drawMarkers, drawShape, lookOf } from "../Players.ts";
import { pick, seeded, shuffle, whole } from "../Random.ts";
import { alphas, boardHeight, boardWidth, colours, countText, depths, drawBoxes, drawGem, drawGlow, drawHud, drawPop, drawShadowOf, drawText, ease, edge, fadeFor, markers, pointerSize, pressFor, radii, shownFor, sizes, strokes, tagHeight, textWidth } from "../Theme.ts";
import type { CursorPartyPlayer, CursorPartyView } from "./CursorParty.ts";
import { beside, clearings, drawScenery } from "./TreasureScenery.ts";

export type Look = "cove" | "peak" | "temple";

// Lucky Space Pays Stars, Snare Costs Next Move
export type SpaceKind = "lucky" | "snare";

// A Trail Between Junctions, Its Spaces In Order
export interface Trail {
    points: Point[];
    spaces: number[];
    bridge: boolean;
}

// A Tree, A Rock Or A Pillar Beside A Trail
export interface Prop extends Point {
    kind: number;
    size: number;
}

export interface Board extends Choice {
    look: Look;
    spaces: Point[];
    links: [number, number][];

    // Neighbours Of Each Space And Steps Between Any Two
    ways: number[][];
    far: number[][];
    trails: Trail[];
    start: number;
    lair: number;
    portals: [number, number][];

    // Junctions Only Bridges Reach, Each Its Own Islet
    islets: number[];

    // Ground Between Roads That Is Land All Over
    fills: Point[][];
    props: Prop[];
    specks: Point[];
    tufts: Point[];
}

// Where A Pawn Can End, And Its Walk
export interface Step {
    end: number;
    path: number[];
}

// One Pawn's Move, Walk From at, Gem Swap, Landing
export interface Move {
    slot: number;
    from: number;
    path: number[];
    at: number;
    took: number | null;
    drop: number | null;
    found: SpaceKind | null;
    warp: number | null;
}

// The Ghost's Walk, Who It Caught, Where Treasure Fell
export interface Haunt {
    at: number;
    from: number;
    path: number[];
    caught: number | null;
    drop: number | null;
}

// Everyone Rolls And Picks, Then Pawns Move In Order
export interface Turn {
    order: number[];
    skipped: number[];
    dice: { [slot: number]: number | undefined };
    opensAt: number;
    plansUntil: number;

    // Each Player's Own Pick, Secret Until The Pawns Move
    picks: { [slot: number]: Step | undefined };
    picked: number[];
    moves: Move[] | null;
    haunt: Haunt | null;
    endsAt: number | null;
}

export interface Treasure {
    board: string;
    kinds: { [space: number]: SpaceKind | undefined };
    pawns: { [slot: number]: number | undefined };
    gems: number[];
    held: { [slot: number]: number | undefined };

    // Who Misses Their Next Move
    snared: number[];
    ghost: { at: number; restsUntil: number };
    round: number;
    turn: Turn | null;
}

// View Holds All But Picks, Pages Know Their Boards
export type TreasureView = Omit<Treasure, "turn"> & { turn: Omit<Turn, "picks"> | null };

type Spot = [x: number, y: number];

interface TrailSpec {
    from: string;
    to: string;
    bends?: Spot[];
    bridge?: boolean;
}

interface BoardSpec {
    id: string;
    title: string;
    look: Look;
    junctions: { [name: string]: Spot };
    trails: TrailSpec[];

    // Each A Ring Of Junctions Or Bends
    fills?: (string | Spot)[][];
    start: string;
    lair: string;
    portals: [Spot, Spot][];
}

// Dice, Pick, Step, Ghost And Rest Timings
export const tumbleFor = 500;
export const planFor = 7000;

// A Click Seen In Time May Arrive This Late
export const pickGrace = 150;
export const stepFor = 180;
export const firstMove = 300;
export const betweenMoves = 200;
export const warpFor = 400;
export const ghostStepFor = 260;
export const ghostSteps = 3;
export const boardRest = 1500;

// A Lucky Space Pays 3 Stars
export const luckyStars = 3;

// A Gem Lands Far From Pawns, Gems And The Leader
export const gemClear = 3;
const gemTries = 6;

// Special Spaces Keep 2 Steps Apart And From The Start
export const kindClear = 2;

// Drawn Space Spacing, Disc Size And Click Reach
const spacing = 100;
export const spaceRadius = 28;
const pickReach = 18;
const fanned = 22;
const hop = 16;
const dieFlip = 80;
const pawnSize = 18;
const gemReach = 18;
const ghostSize = 24;
const ghostFade = 600;

const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);

// How Far A Point Lies From A Line Of Points
const offLine = (point: Point, points: readonly Point[]) => {
    let least = Infinity;
    for (let index = 1; index < points.length; index++) {
        const [from, to] = [points[index - 1], points[index]];
        const length = (to.x - from.x) ** 2 + (to.y - from.y) ** 2;
        const share = length > 0 ? Math.min(1, Math.max(0, ((point.x - from.x) * (to.x - from.x) + (point.y - from.y) * (to.y - from.y)) / length)) : 0;
        least = Math.min(least, Math.hypot(point.x - from.x - (to.x - from.x) * share, point.y - from.y - (to.y - from.y) * share));
    }
    return least;
};

// Steps To Every Space, Breadth First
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

// Whether A Spot Lies Inside A Ring Of Points
const within = (spot: Point, ring: readonly Point[]) => {
    let inside = false;
    for (let index = 0, before = ring.length - 1; index < ring.length; before = index++) {
        const [one, other] = [ring[index], ring[before]];
        if (one.y > spot.y !== other.y > spot.y && spot.x < one.x + ((other.x - one.x) * (spot.y - one.y)) / (other.y - one.y)) inside = !inside;
    }
    return inside;
};

// Seeded Trees, Rocks, Tufts And Specks Clear Of Landmarks
const scatter = (spaces: readonly Point[], trails: readonly Trail[], fills: readonly Point[][], look: Look, seed: number) => {
    const random = seeded(seed);
    const land = trails.filter((trail) => !trail.bridge);
    const props: Prop[] = [];
    const specks: Point[] = [];
    const tufts: Point[] = [];
    for (let attempt = 0; attempt < 2600; attempt++) {
        const spot = { x: Math.round(60 + random() * (boardWidth - 120)), y: Math.round(100 + random() * (boardHeight - 210)) };
        const kind = random() < 0.72 ? 0 : 1;
        const size = 0.8 + random() * 0.4;
        const offLand = Math.min(...land.map((trail) => offLine(spot, trail.points)));
        const offAny = Math.min(...trails.map((trail) => offLine(spot, trail.points)));
        const offSpace = Math.min(...spaces.map((space) => apart(space, spot)));
        const filled = fills.some((fill) => within(spot, fill));
        if (offLand > beside.open && !filled && offAny > 60 && specks.length < 70 && specks.every((speck) => apart(speck, spot) > 70)) specks.push(spot);
        if ((offLand < beside.far || filled) && offSpace > 40 && tufts.length < 200 && tufts.every((tuft) => apart(tuft, spot) > 30)) tufts.push(spot);
        if (offLand < beside.near || (offLand > beside.far && !filled) || offAny < beside.near || props.length >= 96) continue;
        if (offSpace < 54 || props.some((prop) => apart(prop, spot) < 44) || clearings[look].some(([x, y, radius]) => apart({ x, y }, spot) < radius)) continue;
        props.push({ ...spot, kind, size });
    }
    // Painted Back To Front
    return { props: props.sort((first, second) => first.y - second.y), specks, tufts };
};

// Corners Cut Twice, So Coasts And Trails Curve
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

// Spaces Dropped Evenly Along Each Trail, Junctions Shared
const built = (spec: BoardSpec): Board => {
    const spaces: Point[] = [];
    const named = new Map<string, number>();
    const junction = (name: string) => {
        if (!named.has(name)) named.set(name, spaces.push({ x: spec.junctions[name][0], y: spec.junctions[name][1] }) - 1);
        return named.get(name)!;
    };
    const links: [number, number][] = [];
    const trails = spec.trails.map((trail): Trail => {
        const [first, last] = [junction(trail.from), junction(trail.to)];
        const points = smoothed([spaces[first], ...(trail.bends ?? []).map(([x, y]) => ({ x, y })), spaces[last]]);
        const legs = points.slice(1).map((point, index) => apart(point, points[index]));
        const total = legs.reduce((sum, leg) => sum + leg, 0);
        const count = Math.max(1, Math.round(total / spacing));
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
    const ways = spaces.map((spot, space) => links.flatMap(([one, other]) => (one === space ? [other] : other === space ? [one] : [])).sort((first, second) => first - second));
    const fills = (spec.fills ?? []).map((ring) => ring.map((corner) => (typeof corner === "string" ? spaces[junction(corner)] : { x: corner[0], y: corner[1] })));
    const nearest = ([x, y]: Spot) => spaces.reduce((best, spot, space) => (apart(spot, { x, y }) < apart(spaces[best], { x, y }) ? space : best), 0);
    return {
        id: spec.id,
        title: spec.title,
        about: `${spaces.length} Spaces`,
        look: spec.look,
        spaces,
        links,
        ways,
        far: spaces.map((spot, space) => stepsOver(ways, space)),
        trails,
        start: junction(spec.start),
        lair: junction(spec.lair),
        portals: spec.portals.map(([one, other]) => [nearest(one), nearest(other)]),
        islets: [...named.values()].filter((space) => trails.filter((trail) => trail.spaces[0] === space || trail.spaces.at(-1) === space).every((trail) => trail.bridge)),
        fills,
        ...scatter(spaces, trails, fills, spec.look, spaces.length * 977 + spec.id.length),
    };
};

// Pirate Cove, Islands, Roads, Rope Bridges And Islets
const pirateCove: BoardSpec = {
    id: "pirateCove",
    title: "Pirate Cove",
    look: "cove",
    junctions: {
        dock: [700, 915],
        harbour: [435, 902],
        southWest: [222, 760],
        westPoint: [145, 555],
        jungle: [480, 205],
        northBay: [750, 165],
        skull: [975, 200],
        northEast: [1240, 160],
        neck: [1490, 225],
        lighthouse: [1750, 320],
        eastPoint: [1800, 540],
        southEast: [1680, 760],
        southCape: [1490, 885],
        reef: [1265, 932],
        southBay: [975, 945],
        westInner: [470, 480],
        westLake: [445, 705],
        sandbar: [698, 520],
        chest: [925, 560],
        wreck: [1210, 540],
        capeInner: [1470, 510],
        shoal: [825, 760],
        cay: [1180, 750],
    },
    trails: [
        { from: "dock", to: "harbour" },
        { from: "harbour", to: "southWest" },
        { from: "southWest", to: "westPoint" },
        { from: "westPoint", to: "jungle", bends: [[225, 300]] },
        { from: "jungle", to: "northBay" },
        { from: "northBay", to: "skull", bridge: true },
        { from: "skull", to: "northEast", bridge: true },
        { from: "northEast", to: "neck" },
        { from: "neck", to: "lighthouse" },
        { from: "lighthouse", to: "eastPoint" },
        { from: "eastPoint", to: "southEast" },
        { from: "southEast", to: "southCape" },
        { from: "southCape", to: "reef" },
        { from: "reef", to: "southBay" },
        { from: "southBay", to: "dock" },
        { from: "jungle", to: "westInner" },
        { from: "westInner", to: "westLake" },
        { from: "westLake", to: "harbour" },
        { from: "westLake", to: "southWest" },
        { from: "westPoint", to: "westInner" },
        { from: "westInner", to: "sandbar", bridge: true },
        { from: "sandbar", to: "chest", bridge: true },
        { from: "sandbar", to: "northBay", bridge: true },
        { from: "chest", to: "wreck", bridge: true },
        { from: "chest", to: "skull", bridge: true },
        { from: "chest", to: "shoal", bridge: true },
        { from: "shoal", to: "dock", bridge: true },
        { from: "shoal", to: "cay", bridge: true },
        { from: "cay", to: "wreck", bridge: true },
        { from: "cay", to: "reef", bridge: true },
        { from: "wreck", to: "capeInner", bridge: true },
        { from: "wreck", to: "northEast", bridge: true },
        { from: "capeInner", to: "neck" },
        { from: "capeInner", to: "eastPoint" },
        { from: "capeInner", to: "southEast" },
    ],
    fills: [
        ["westPoint", [225, 300], "jungle", "westInner"],
        ["westPoint", "westInner", "westLake", "southWest"],
        ["southWest", "westLake", "harbour"],
        ["neck", "lighthouse", "eastPoint", "capeInner"],
        ["capeInner", "eastPoint", "southEast"],
    ],
    start: "dock",
    lair: "skull",
    portals: [[[184, 658], [1775, 430]]],
};

// Frost Peak, Three Trails, Climbs And Two Frozen Lakes
const frostPeak: BoardSpec = {
    id: "frostPeak",
    title: "Frost Peak",
    look: "peak",
    junctions: {
        westRidge: [210, 330],
        westCrag: [470, 220],
        westSpur: [720, 265],
        summit: [960, 165],
        eastSpur: [1200, 265],
        eastCrag: [1450, 220],
        eastRidge: [1710, 330],
        westTip: [135, 600],
        westShore: [410, 560],
        westFork: [700, 600],
        pass: [960, 555],
        eastFork: [1220, 600],
        eastShore: [1510, 560],
        eastTip: [1785, 600],
        westVale: [250, 860],
        westHollow: [520, 930],
        westFord: [740, 875],
        camp: [960, 950],
        eastFord: [1180, 875],
        eastHollow: [1400, 930],
        eastVale: [1670, 860],
    },
    trails: [
        { from: "westRidge", to: "westCrag" },
        { from: "westCrag", to: "westSpur" },
        { from: "westSpur", to: "summit" },
        { from: "summit", to: "eastSpur" },
        { from: "eastSpur", to: "eastCrag" },
        { from: "eastCrag", to: "eastRidge" },
        { from: "westTip", to: "westShore" },
        { from: "westShore", to: "westFork" },
        { from: "westFork", to: "pass" },
        { from: "pass", to: "eastFork" },
        { from: "eastFork", to: "eastShore" },
        { from: "eastShore", to: "eastTip" },
        { from: "westVale", to: "westHollow" },
        { from: "westHollow", to: "westFord" },
        { from: "westFord", to: "camp" },
        { from: "camp", to: "eastFord" },
        { from: "eastFord", to: "eastHollow" },
        { from: "eastHollow", to: "eastVale" },
        { from: "westRidge", to: "westTip" },
        { from: "westTip", to: "westVale" },
        { from: "eastRidge", to: "eastTip" },
        { from: "eastTip", to: "eastVale" },
        { from: "westCrag", to: "westShore", bridge: true },
        { from: "westSpur", to: "westFork" },
        { from: "summit", to: "pass" },
        { from: "eastCrag", to: "eastShore" },
        { from: "westShore", to: "westHollow" },
        { from: "pass", to: "camp" },
        { from: "eastFork", to: "eastFord" },
        { from: "eastShore", to: "eastHollow", bridge: true },
    ],
    fills: [
        ["westRidge", "westCrag", "westSpur", "westFork", "westShore", "westTip"],
        ["eastFork", "eastShore", "eastTip", "eastVale", "eastHollow", "eastFord"],
        ["westSpur", "summit", "pass", "westFork"],
        ["summit", "eastSpur", "eastCrag", "eastShore", "eastFork", "pass"],
        ["eastCrag", "eastRidge", "eastTip", "eastShore"],
        ["westTip", "westShore", "westHollow", "westVale"],
        ["westShore", "westFork", "pass", "camp", "westFord", "westHollow"],
        ["pass", "eastFork", "eastFord", "camp"],
    ],
    start: "camp",
    lair: "summit",
    portals: [[[160, 510], [1760, 510]]],
};

// Lost Temple, Wall Walk, Halls, Court And Plank Ways
const lostTemple: BoardSpec = {
    id: "lostTemple",
    title: "Lost Temple",
    look: "temple",
    junctions: {
        gate: [960, 885],
        northDoor: [960, 215],
        westDoor: [150, 550],
        eastDoor: [1770, 550],
        northWest: [220, 330],
        northEast: [1700, 330],
        southWest: [220, 770],
        southEast: [1700, 770],
        northWestPool: [360, 215],
        northWestHall: [660, 215],
        northEastHall: [1260, 215],
        northEastPool: [1560, 215],
        southWestPool: [360, 885],
        southWestHall: [660, 885],
        southEastHall: [1260, 885],
        southEastPool: [1560, 885],
        westPool: [360, 550],
        eastPool: [1560, 550],
        altarWest: [660, 550],
        altarEast: [1260, 550],
        altarNorth: [960, 415],
        altarSouth: [960, 685],
    },
    trails: [
        { from: "northWest", to: "northWestPool" },
        { from: "northWestPool", to: "northWestHall" },
        { from: "northWestHall", to: "northDoor" },
        { from: "northDoor", to: "northEastHall" },
        { from: "northEastHall", to: "northEastPool" },
        { from: "northEastPool", to: "northEast" },
        { from: "southWest", to: "southWestPool" },
        { from: "southWestPool", to: "southWestHall" },
        { from: "southWestHall", to: "gate" },
        { from: "gate", to: "southEastHall" },
        { from: "southEastHall", to: "southEastPool" },
        { from: "southEastPool", to: "southEast" },
        { from: "northWest", to: "westDoor" },
        { from: "westDoor", to: "southWest" },
        { from: "northEast", to: "eastDoor" },
        { from: "eastDoor", to: "southEast" },
        { from: "westDoor", to: "westPool" },
        { from: "eastPool", to: "eastDoor" },
        { from: "northWestPool", to: "westPool", bridge: true },
        { from: "westPool", to: "southWestPool", bridge: true },
        { from: "northEastPool", to: "eastPool", bridge: true },
        { from: "eastPool", to: "southEastPool", bridge: true },
        { from: "northWestHall", to: "altarWest" },
        { from: "altarWest", to: "southWestHall" },
        { from: "northEastHall", to: "altarEast" },
        { from: "altarEast", to: "southEastHall" },
        { from: "altarWest", to: "altarNorth" },
        { from: "altarNorth", to: "altarEast" },
        { from: "altarEast", to: "altarSouth" },
        { from: "altarSouth", to: "altarWest" },
        { from: "northDoor", to: "altarNorth" },
        { from: "altarSouth", to: "gate" },
    ],
    fills: [["altarWest", "altarNorth", "altarEast", "altarSouth"]],
    start: "gate",
    lair: "altarNorth",
    portals: [
        [[220, 330], [1700, 770]],
        [[1700, 330], [220, 770]],
    ],
};

export const boards: Board[] = [pirateCove, frostPeak, lostTemple].map(built);

// What The Lobby Lists, The First The Default
export const mapChoices: Choice[] = boards.map(({ id, title, about }) => ({ id, title, about }));

export const boardOf = (id: string | undefined): Board => boards.find((board) => board.id === id) ?? boards[0];

// Two More Gems Than Players, Ten At Most
export const gemsFor = (players: number): number => Math.min(players + 2, 10);

// The Ghost Wakes Once Someone Holds This Many Treasures
export const ghostWakes = 2;

// One Lucky Space Per 9 Spaces, One Snare Per 10
export const luckyFor = (board: Board): number => Math.round(board.spaces.length / 9);
export const snaresFor = (board: Board): number => Math.round(board.spaces.length / 10);

const twinOf = (board: Board, space: number): number | null => {
    const pair = board.portals.find((portal) => portal.includes(space));
    return pair ? (pair[0] === space ? pair[1] : pair[0]) : null;
};

// Specials On Plain Stretches, Apart From Each Other And Landmarks
export const kindsOf = (board: Board, random: Random): { [space: number]: SpaceKind } => {
    const taken = [board.start, board.lair, ...board.portals.flat()];
    const plain = shuffle(
        random,
        board.spaces.map((spot, space) => space).filter((space) => board.ways[space].length === 2 && taken.every((other) => board.far[other][space] >= kindClear)),
    );
    const kinds: { [space: number]: SpaceKind } = {};
    const placed: number[] = [];
    // Dealt In Turn, So Both Kinds Spread Over The Map
    const wanted: SpaceKind[] = [];
    for (let index = 0; index < Math.max(luckyFor(board), snaresFor(board)); index++) {
        if (index < luckyFor(board)) wanted.push("lucky");
        if (index < snaresFor(board)) wanted.push("snare");
    }
    for (const kind of wanted) {
        const space = plain.find((candidate) => placed.every((other) => board.far[other][candidate] >= kindClear));
        if (space === undefined) break;
        kinds[space] = kind;
        placed.push(space);
    }
    return kinds;
};

// A Free Plain Space Far From Pawns And Gems
export const dropGem = (board: Board, random: Random, kinds: Treasure["kinds"], pawns: readonly number[], gems: readonly number[], leaderAt: number | null): number => {
    const blocked = new Set([board.start, board.lair, ...board.portals.flat(), ...gems, ...pawns, ...Object.keys(kinds).map(Number)]);
    const free = board.spaces.map((spot, space) => space).filter((space) => !blocked.has(space));
    const clearOf = (space: number) => Math.min(Infinity, ...[...pawns, ...gems].map((other) => board.far[other][space]));
    const most = Math.max(...free.map(clearOf));
    const pool = free.filter((space) => clearOf(space) >= Math.min(gemClear, most));
    const tries = [...Array(gemTries).keys()].map(() => pick(random, pool));
    if (leaderAt === null) return tries[0];
    return tries.reduce((best, space) => (board.far[leaderAt][space] > board.far[leaderAt][best] ? space : best));
};

// Every Space A Pawn Can End On, Gems Stop Sooner
export const reach = (board: Board, from: number, steps: number, gems: readonly number[]): Step[] => {
    const ends = new Map<number, number[]>();
    let frontier = [{ at: from, before: -1, path: [] as number[] }];
    for (let step = 1; step <= steps; step++) {
        const next: typeof frontier = [];
        const seen = new Set<string>();
        for (const state of frontier) {
            for (const space of board.ways[state.at]) {
                if (space === state.before) continue;
                const path = [...state.path, space];
                if (step === steps || gems.includes(space)) {
                    if (!ends.has(space)) ends.set(space, path);
                } else if (!seen.has(`${space} ${state.at}`)) {
                    seen.add(`${space} ${state.at}`);
                    next.push({ at: space, before: state.at, path });
                }
            }
        }
        frontier = next;
    }
    return [...ends].map(([end, path]) => ({ end, path })).sort((first, second) => first.end - second.end);
};

// Pick For Away Or Timed Out, Gem Else Nearest End
export const autoPick = (board: Board, options: readonly Step[], gems: readonly number[], kinds: Treasure["kinds"]): Step => {
    const safe = options.filter((option) => kinds[option.end] !== "snare");
    const scoreOf = (option: Step) => (gems.includes(option.end) ? -1 : Math.min(Infinity, ...gems.map((gem) => board.far[gem][option.end])));
    return (safe.length ? safe : options).reduce((best, option) => (scoreOf(option) < scoreOf(best) ? option : best));
};

// Steps Toward A Space, Nearest Neighbour, Lower Number On Tie
export const toward = (board: Board, from: number, target: number, steps: number): number[] => {
    const path: number[] = [];
    let at = from;
    for (let step = 0; step < steps && at !== target; step++) {
        at = board.ways[at].reduce((best, next) => (board.far[target][next] < board.far[target][best] ? next : best));
        path.push(at);
    }
    return path;
};

// Pawns On Start, Ghost In Lair, Gems Far Away
export const newTreasure = (id: string | undefined, random: Random, slots: readonly number[]): Treasure => {
    const board = boardOf(id);
    const treasure: Treasure = { board: board.id, kinds: kindsOf(board, random), pawns: Object.fromEntries(slots.map((slot) => [slot, board.start])), gems: [], held: {}, snared: [], ghost: { at: board.lair, restsUntil: 0 }, round: 0, turn: null };
    for (let count = gemsFor(slots.length); count > 0; count--) treasure.gems.push(dropGem(board, random, treasure.kinds, [board.start], treasure.gems, null));
    return treasure;
};

// A New Turn, Snared Sit Out And Are Freed
export const openTurn = (treasure: Treasure, random: Random, order: readonly number[], now: number, effects: Effect[]): void => {
    const skipped = order.filter((slot) => treasure.snared.includes(slot));
    const rolling = order.filter((slot) => !skipped.includes(slot));
    treasure.snared = treasure.snared.filter((slot) => !skipped.includes(slot));
    treasure.round += 1;
    const opensAt = Math.round(now);
    treasure.turn = { order: rolling, skipped, dice: Object.fromEntries(rolling.map((slot) => [slot, whole(random, 1, 6)])), opensAt, plansUntil: opensAt + tumbleFor + planFor, picks: {}, picked: [], moves: null, haunt: null, endsAt: rolling.length ? null : opensAt + boardRest };
    if (rolling.length) effects.push({ kind: "sound", name: "roll" });
    else treasure.turn.moves = [];
};

// The End Under A Spot, Picked And Drawn Alike
const endAt = (board: Board, options: readonly Step[], spot: Point): Step | undefined => {
    const nearest = options.reduce<Step | null>((best, option) => (!best || apart(board.spaces[option.end], spot) < apart(board.spaces[best.end], spot) ? option : best), null);
    return nearest && apart(board.spaces[nearest.end], spot) <= spaceRadius + pickReach ? nearest : undefined;
};

// Your Own End Clicked In Time Is Picked
export const pickAt = (treasure: Treasure, slot: number, spot: Point & { lag: number }, now: number): boolean => {
    const turn = treasure.turn;
    const rolled = turn?.dice[slot];
    if (!turn || turn.moves || rolled === undefined || now < turn.opensAt + tumbleFor || now - spot.lag >= turn.plansUntil || turn.picks[slot]) return false;
    const board = boardOf(treasure.board);
    const nearest = endAt(board, reach(board, treasure.pawns[slot] ?? board.start, rolled, treasure.gems), spot);
    if (!nearest) return false;
    turn.picks[slot] = nearest;
    turn.picked.push(slot);
    return true;
};

// Only That Player Sees Their Own Pick
export const secretOf = (treasure: Treasure | null, slot: number): { pick: number | null } | null => {
    const turn = treasure?.turn;
    return turn && !turn.moves && turn.dice[slot] !== undefined ? { pick: turn.picks[slot]?.end ?? null } : null;
};

export const viewOf = (treasure: Treasure): TreasureView => {
    const turn = treasure.turn;
    return { ...treasure, turn: turn && { order: turn.order, skipped: turn.skipped, dice: turn.dice, opensAt: turn.opensAt, plansUntil: turn.plansUntil, picked: turn.picked, moves: turn.moves, haunt: turn.haunt, endsAt: turn.endsAt } };
};

// When A Move's Pawn Lands Or Steps Through
export const landingOf = (move: Move): number => move.at + move.path.length * stepFor;
const settledOf = (move: Move): number => landingOf(move) + (move.warp === null ? 0 : warpFor);
const caughtAt = (haunt: Haunt): number => haunt.at + haunt.path.length * ghostStepFor;

const standingOf = (treasure: Pick<Treasure, "held">, player: CursorPartyPlayer) => (treasure.held[player.slot] ?? 0) * 1000 + player.score;
const playing = (treasure: Pick<Treasure, "pawns">, players: readonly CursorPartyPlayer[]) => players.filter((player) => !player.gone && !player.watching && treasure.pawns[player.slot] !== undefined);

// Whom The Ghost Hunts, The Leader, Nearest On Tie
export const preyOf = (treasure: Pick<Treasure, "board" | "pawns" | "held" | "ghost">, players: readonly CursorPartyPlayer[]): CursorPartyPlayer | null => {
    const board = boardOf(treasure.board);
    const nearness = (player: CursorPartyPlayer) => board.far[treasure.ghost.at][treasure.pawns[player.slot]!];
    return playing(treasure, players)
        .filter((player) => (treasure.held[player.slot] ?? 0) >= ghostWakes)
        .reduce<CursorPartyPlayer | null>((best, player) => (!best || standingOf(treasure, player) > standingOf(treasure, best) || (standingOf(treasure, player) === standingOf(treasure, best) && nearness(player) < nearness(best)) ? player : best), null);
};

// Pawns Move In Placed Order, Then The Ghost
const resolve = (treasure: Treasure, board: Board, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const turn = treasure.turn!;
    const nameOf = (slot: number) => players.find((player) => player.slot === slot)?.name ?? "Someone";
    const pawns = () => playing(treasure, players).map((player) => treasure.pawns[player.slot]!);
    const leaderAt = () => {
        const leader = playing(treasure, players).reduce<CursorPartyPlayer | null>((best, player) => (!best || standingOf(treasure, player) > standingOf(treasure, best) ? player : best), null);
        return leader ? treasure.pawns[leader.slot]! : null;
    };
    const moves: Move[] = [];
    let at = Math.round(now) + firstMove;
    for (const slot of turn.order) {
        // A Leaver's Pawn Stays, A Newcomer's Waits For The Start
        if (players.find((player) => player.slot === slot)?.gone !== false || treasure.pawns[slot] === undefined) continue;
        const from = treasure.pawns[slot]!;
        const planned = turn.picks[slot]!.path;
        // A Gem On The Way Stops The Pawn
        const stop = planned.findIndex((space) => treasure.gems.includes(space));
        const path = stop < 0 ? planned : planned.slice(0, stop + 1);
        const end = path.at(-1) ?? from;
        const move: Move = { slot, from, path, at, took: null, drop: null, found: null, warp: null };
        const lands = landingOf(move);
        treasure.pawns[slot] = end;
        if (treasure.gems.includes(end)) {
            move.took = end;
            treasure.held[slot] = (treasure.held[slot] ?? 0) + 1;
            treasure.gems = treasure.gems.filter((gem) => gem !== end);
            // A Fallen Treasure Taken Leaves The Board At Its Count
            if (treasure.gems.length < gemsFor(playing(treasure, players).length)) {
                move.drop = dropGem(board, random, treasure.kinds, pawns(), treasure.gems, leaderAt());
                treasure.gems.push(move.drop);
            }
            effects.push({ kind: "sound", name: "gem", at: lands });
        } else if (treasure.kinds[end] === "lucky") {
            move.found = "lucky";
            const player = players.find((each) => each.slot === slot);
            if (player) player.score += luckyStars;
            effects.push({ kind: "sound", name: "coin", at: lands });
        } else if (treasure.kinds[end] === "snare") {
            move.found = "snare";
            treasure.snared.push(slot);
            effects.push({ kind: "sound", name: "miss", at: lands });
        } else if (twinOf(board, end) !== null) {
            move.warp = twinOf(board, end);
            treasure.pawns[slot] = move.warp!;
            effects.push({ kind: "sound", name: "dash", at: lands });
        }
        const what = move.took !== null ? " And Took A Gem" : move.found === "lucky" ? " Onto A Lucky Space" : move.found === "snare" ? " Into A Snare" : move.warp !== null ? " Through A Portal" : "";
        effects.push({ kind: "note", text: `${nameOf(slot)} Rolled ${turn.dice[slot]}${what}` });
        moves.push(move);
        at = settledOf(move) + betweenMoves;
    }
    turn.moves = moves;
    turn.endsAt = at + boardRest;
    // Ghost Sleeps After A Catch, Else Only Walks Home
    const ghost = treasure.ghost;
    if (treasure.round <= ghost.restsUntil) return;
    const prey = preyOf(treasure, players);
    const target = prey ? treasure.pawns[prey.slot]! : board.lair;
    const haunt: Haunt = { at, from: ghost.at, path: toward(board, ghost.at, target, ghostSteps), caught: null, drop: null };
    if (!prey && !haunt.path.length) return;
    ghost.at = haunt.path.at(-1) ?? ghost.at;
    if (prey && ghost.at === target) {
        // Caught, Treasure Falls Far Away, Ghost Goes Home
        haunt.caught = prey.slot;
        treasure.held[prey.slot] = (treasure.held[prey.slot] ?? 0) - 1;
        haunt.drop = dropGem(board, random, treasure.kinds, pawns(), treasure.gems, target);
        treasure.gems.push(haunt.drop);
        ghost.at = board.lair;
        ghost.restsUntil = treasure.round + 1;
        effects.push({ kind: "sound", name: "boom", at: caughtAt(haunt) }, { kind: "note", text: `The Ghost Caught ${prey.name}` });
    }
    turn.haunt = haunt;
    turn.endsAt = caughtAt(haunt) + (haunt.caught === null ? 0 : ghostFade) + boardRest;
};

// The Turn's Clock, True Once It Is Over
export const turnTick = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]): boolean => {
    const turn = treasure.turn!;
    if (turn.moves) return now >= turn.endsAt!;
    if (now < turn.opensAt + tumbleFor) return false;
    const board = boardOf(treasure.board);
    const choose = (slot: number) => {
        turn.picks[slot] = autoPick(board, reach(board, treasure.pawns[slot] ?? board.start, turn.dice[slot]!, treasure.gems), treasure.gems, treasure.kinds);
        turn.picked.push(slot);
    };
    for (const slot of turn.order) {
        const player = players.find((each) => each.slot === slot);
        if (!turn.picks[slot] && (!player || player.gone || player.away || player.watching)) choose(slot);
    }
    // Clicks Seen In Time, Still On Their Way, Count
    if (turn.order.some((slot) => !turn.picks[slot]) && now < turn.plansUntil + pickGrace) return false;
    for (const slot of turn.order) if (!turn.picks[slot]) choose(slot);
    resolve(treasure, board, random, players, now, effects);
    return false;
};

const disc = (context: CanvasRenderingContext2D, x: number, y: number, radiusX: number, radiusY = radiusX) => {
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
};

// Every Space A Glass Disc, Specials Tinted With Signs
const drawSpaces = (context: CanvasRenderingContext2D, board: Board, kinds: Treasure["kinds"]) => {
    const tintOf = (space: number) => (kinds[space] === "lucky" ? colours.goodTonal : kinds[space] === "snare" ? colours.dangerTonal : twinOf(board, space) !== null ? colours.tonal : null);
    drawBoxes(
        context,
        board.spaces.map((spot, space) => ({ x: spot.x - spaceRadius, y: spot.y - spaceRadius, width: spaceRadius * 2, height: spaceRadius * 2, radius: spaceRadius, tint: tintOf(space) })),
        { fill: colours.surface },
    );
    // A Rim Round Every Stone For Any Ground
    context.strokeStyle = colours.textFaint;
    context.lineWidth = strokes.thin;
    context.beginPath();
    for (const spot of board.spaces) {
        context.moveTo(spot.x + spaceRadius, spot.y);
        context.arc(spot.x, spot.y, spaceRadius, 0, Math.PI * 2);
    }
    context.stroke();
    context.lineCap = "round";
    board.spaces.forEach((spot, space) => {
        if (kinds[space] === "lucky") drawShape(context, "star", spot.x, spot.y, 11, colours.good);
        else if (kinds[space] === "snare") {
            context.strokeStyle = colours.danger;
            context.lineWidth = strokes.ring;
            context.beginPath();
            for (const side of [-1, 1]) {
                context.moveTo(spot.x - 9, spot.y - 9 * side);
                context.lineTo(spot.x + 9, spot.y + 9 * side);
            }
            context.stroke();
        } else if (twinOf(board, space) !== null) {
            context.strokeStyle = colours.accent;
            context.lineWidth = strokes.thin;
            context.beginPath();
            context.arc(spot.x, spot.y, 13, 0.3, Math.PI * 1.5);
            context.moveTo(spot.x + 6, spot.y);
            context.arc(spot.x, spot.y, 6, 0, Math.PI * 1.2, true);
            context.stroke();
        } else if (space === board.start) {
            // The Start Flies A Small Flag
            context.strokeStyle = colours.text;
            context.lineWidth = strokes.thin;
            context.beginPath();
            context.moveTo(spot.x - 6, spot.y + 12);
            context.lineTo(spot.x - 6, spot.y - 12);
            context.stroke();
            context.fillStyle = colours.text;
            context.beginPath();
            context.moveTo(spot.x - 6, spot.y - 13);
            context.lineTo(spot.x + 11, spot.y - 6);
            context.lineTo(spot.x - 6, spot.y + 1);
            context.closePath();
            context.fill();
        } else if (space === board.lair) {
            context.fillStyle = colours.chrome;
            disc(context, spot.x, spot.y, spaceRadius - 7);
            context.fill();
        }
    });
};

// The Ghost: A Round Head, A Wavy Hem, Two Eyes
const drawGhost = (context: CanvasRenderingContext2D, x: number, y: number, size: number) => {
    const outline = () => {
        context.moveTo(x - size, y + size);
        context.lineTo(x - size, y - size * 0.2);
        context.arc(x, y - size * 0.2, size, Math.PI, 0);
        context.lineTo(x + size, y + size);
        for (let wave = 0; wave < 3; wave++) context.quadraticCurveTo(x + size - (wave + 0.5) * ((size * 2) / 3), y + size * 0.55, x + size - (wave + 1) * ((size * 2) / 3), y + size);
        context.closePath();
    };
    drawShadowOf(context, depths.slight, outline);
    context.beginPath();
    outline();
    context.fillStyle = colours.text;
    context.fill();
    context.fillStyle = colours.chrome;
    for (const side of [-1, 1]) {
        disc(context, x + side * size * 0.36, y - size * 0.2, size * 0.16, size * 0.22);
        context.fill();
    }
};

// Where A Pawn Shows, Waiting, Hopping, Portal Or Standing
const pawnAt = (board: Board, move: Move | undefined, standing: number, now: number): { point: Point; space: number | null; alpha: number } => {
    if (!move) return { point: board.spaces[standing], space: standing, alpha: 1 };
    if (now < move.at) return { point: board.spaces[move.from], space: move.from, alpha: 1 };
    const walked = (now - move.at) / stepFor;
    if (walked < move.path.length) {
        const step = Math.floor(walked);
        const share = walked - step;
        const from = board.spaces[step === 0 ? move.from : move.path[step - 1]];
        const to = board.spaces[move.path[step]];
        return { point: { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share - Math.sin(share * Math.PI) * hop }, space: null, alpha: 1 };
    }
    const end = move.path.at(-1) ?? move.from;
    if (move.warp === null) return { point: board.spaces[end], space: end, alpha: 1 };
    // Fades Out On The Portal And In On Its Twin
    const share = (now - landingOf(move)) / warpFor;
    return share < 0.5 ? { point: board.spaces[end], space: end, alpha: 1 - ease(share * 2) } : { point: board.spaces[move.warp], space: move.warp, alpha: ease(share * 2 - 1) };
};

// Where The Ghost Shows, Drifting, Fading Out And In
const ghostAt = (board: Board, haunt: Haunt | null, standing: number, now: number): { point: Point; alpha: number } => {
    if (!haunt || now < haunt.at) return { point: board.spaces[haunt ? haunt.from : standing], alpha: 1 };
    const walked = (now - haunt.at) / ghostStepFor;
    if (walked < haunt.path.length) {
        const step = Math.floor(walked);
        const share = walked - step;
        const from = board.spaces[step === 0 ? haunt.from : haunt.path[step - 1]];
        const to = board.spaces[haunt.path[step]];
        return { point: { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }, alpha: 1 };
    }
    const end = haunt.path.at(-1) ?? haunt.from;
    if (haunt.caught === null) return { point: board.spaces[end], alpha: 1 };
    const share = (now - caughtAt(haunt)) / ghostFade;
    return share < 0.5 ? { point: board.spaces[end], alpha: 1 - ease(share * 2) } : { point: board.spaces[board.lair], alpha: ease(share * 2 - 1) };
};

// Small Tag Over A Pawn, Owner Then Die Or Snared
interface Tag {
    slot: number;
    text: string;
    colour: string;
    tint: string | null;
    space: number | null;
    x: number;
    y: number;
}

const tagGap = 6;
const tagWidthOf = (context: CanvasRenderingContext2D, tag: Tag) => 20 + markers.small * 2 + 8 + textWidth(context, tag.text, sizes.label, 700);

// Tags Of Shared Spaces Sit In One Row
const drawTags = (context: CanvasRenderingContext2D, board: Board, tags: readonly Tag[]) => {
    const boxes = tags.map((tag) => {
        const sharing = tag.space === null ? [tag] : tags.filter((other) => other.space === tag.space);
        const widths = sharing.map((other) => tagWidthOf(context, other));
        const total = widths.reduce((sum, width) => sum + width + tagGap, -tagGap);
        const centre = tag.space === null ? tag : board.spaces[tag.space];
        const left = Math.min(Math.max(centre.x - total / 2, edge), boardWidth - edge - total) + widths.slice(0, sharing.indexOf(tag)).reduce((sum, width) => sum + width + tagGap, 0);
        const top = (sharing.length > 1 ? centre.y - fanned : tag.y) - pawnSize - 14 - tagHeight;
        return { x: left, y: top, width: tagWidthOf(context, tag), height: tagHeight, radius: radii.inner, tint: tag.tint };
    });
    drawBoxes(context, boxes, { fill: colours.popover });
    tags.forEach((tag, index) => {
        const box = boxes[index];
        drawMarkers(context, [{ slot: tag.slot, x: box.x + 10 + markers.small, y: box.y + tagHeight / 2, size: markers.small }]);
        drawText(context, tag.text, box.x + 10 + markers.small * 2 + 8, box.y + tagHeight / 2 + 1, { size: sizes.label, weight: 700, colour: tag.colour });
    });
};

const isPick = (secret: unknown): secret is { pick: number | null } => typeof secret === "object" && secret !== null && "pick" in secret;

// A Map Alone, For The Lobby's Preview
export const drawPreview = (context: CanvasRenderingContext2D, id: string): void => {
    const board = boardOf(id);
    drawScenery(context, board, 0);
    drawSpaces(context, board, {});
    const lair = board.spaces[board.lair];
    drawGhost(context, lair.x, lair.y - 4, ghostSize);
};

// The Board Between Mini Games, Map, Pieces, Your Ways
export const drawTrail = (context: CanvasRenderingContext2D, view: CursorPartyView, secret: unknown, page: DrawPage, title: string): void => {
    const treasure = view.treasure;
    if (!treasure) return;
    const board = boardOf(treasure.board);
    const turn = treasure.turn;
    const now = page.now;
    const you = page.you ?? page.slot;
    const moves = turn?.moves ?? [];
    const haunt = turn?.haunt ?? null;
    const planning = Boolean(turn && !turn.moves);
    drawScenery(context, board, now);
    drawSpaces(context, board, treasure.kinds);
    // A Gem Taken Shows Until Its Pawn Lands
    const pending = moves.filter((move) => now < landingOf(move));
    const unseen = [...pending.flatMap((move) => (move.drop === null ? [] : [move.drop])), ...(haunt && haunt.drop !== null && now < caughtAt(haunt) ? [haunt.drop] : [])];
    const gems = [...treasure.gems.filter((gem) => !unseen.includes(gem)), ...pending.flatMap((move) => (move.took === null || unseen.includes(move.took) ? [] : [move.took]))];
    for (const gem of gems) drawGlow(context, board.spaces[gem].x, board.spaces[gem].y, spaceRadius * 1.7, colours.warning);
    for (const gem of gems) drawGem(context, board.spaces[gem].x, board.spaces[gem].y + 3, gemReach);
    // Your Ways, Ends Ringed, Hovered Or Picked With Path
    const players = view.players.filter((player) => !player.gone && !player.watching && treasure.pawns[player.slot] !== undefined);
    const rolled = you === undefined ? undefined : turn?.dice[you];
    const pointer = you === undefined ? undefined : page.positions?.[you];
    const picked = isPick(secret) ? secret.pick : null;
    if (planning && you !== undefined && rolled !== undefined && now >= turn!.opensAt + tumbleFor) {
        const options = reach(board, treasure.pawns[you] ?? board.start, rolled, treasure.gems);
        const under = picked === null && pointer ? endAt(board, options, pointer) : undefined;
        const shown = options.find((option) => option.end === picked) ?? under;
        const strength = picked !== null ? ease(shownFor("trailPick", picked, now) / fadeFor) : ease(shownFor("trailHover", under ? under.end : null, now) / pressFor);
        if (shown) {
            context.globalAlpha = strength;
            context.strokeStyle = colours.accent;
            context.lineWidth = strokes.bold;
            context.lineCap = "round";
            context.lineJoin = "round";
            context.beginPath();
            const from = board.spaces[treasure.pawns[you] ?? board.start];
            context.moveTo(from.x, from.y);
            for (const space of shown.path) context.lineTo(board.spaces[space].x, board.spaces[space].y);
            context.stroke();
            context.globalAlpha = 1;
        }
        context.lineWidth = strokes.ring;
        for (const option of picked === null ? options : options.filter((each) => each.end === picked)) {
            const spot = board.spaces[option.end];
            context.strokeStyle = colours.accent;
            context.globalAlpha = option === shown ? 1 : alphas.soft + (1 - alphas.soft) * (0.5 + 0.5 * Math.sin(now / 260));
            context.beginPath();
            context.arc(spot.x, spot.y, spaceRadius + 7, 0, Math.PI * 2);
            context.stroke();
        }
        context.globalAlpha = 1;
    }
    // The Ghost, Faint Asleep, Red Ring On Its Target
    // Hunting Until The Catch Lands, Asleep After
    const caught = haunt && now < caughtAt(haunt) ? haunt.caught : null;
    const resting = caught === null && treasure.round <= treasure.ghost.restsUntil;
    const prey = caught !== null ? (view.players.find((player) => player.slot === caught) ?? null) : preyOf(treasure, view.players);
    const ghost = ghostAt(board, haunt, treasure.ghost.at, now);
    // Pawns Of Everyone Playing, Several On One Space Fanned Round It
    const moveOf = (slot: number) => moves.find((move) => move.slot === slot);
    const shown = players.map((player) => ({ slot: player.slot, ...pawnAt(board, moveOf(player.slot), treasure.pawns[player.slot]!, now) }));
    const pawns = shown.map((pawn) => {
        const sharing = pawn.space === null ? [] : shown.filter((other) => other.space === pawn.space);
        if (sharing.length < 2) return { slot: pawn.slot, x: pawn.point.x, y: pawn.point.y, size: pawnSize, alpha: pawn.alpha };
        const angle = (sharing.indexOf(pawn) * Math.PI * 2) / sharing.length - Math.PI / 2;
        return { slot: pawn.slot, x: pawn.point.x + Math.cos(angle) * fanned, y: pawn.point.y + Math.sin(angle) * fanned, size: pawnSize, alpha: pawn.alpha };
    });
    const hunted = prey && !resting ? pawns.find((pawn) => pawn.slot === prey.slot) : undefined;
    if (hunted) {
        context.strokeStyle = colours.danger;
        context.lineWidth = strokes.thin;
        context.setLineDash([6, 8]);
        context.beginPath();
        context.arc(hunted.x, hunted.y, pawnSize + 12, 0, Math.PI * 2);
        context.stroke();
        context.setLineDash([]);
    }
    drawMarkers(context, pawns);
    context.globalAlpha = ghost.alpha * (resting || (!prey && !haunt) ? alphas.soft : 1);
    drawGhost(context, ghost.point.x, ghost.point.y - 4 + Math.sin(now / 420) * 3, ghostSize);
    context.globalAlpha = 1;
    // Over Each Pawn, Die, Tumbling, Green Picked, Snared
    const tags = pawns.flatMap((pawn, index): Tag[] => {
        const value = turn?.dice[pawn.slot];
        const move = moveOf(pawn.slot);
        const place = { slot: pawn.slot, space: shown[index].space, x: pawn.x, y: pawn.y };
        if (turn?.skipped.includes(pawn.slot) && now < (turn.endsAt ?? Infinity) - boardRest) return [{ ...place, text: "Snared", colour: colours.danger, tint: colours.dangerTonal }];
        if (value === undefined || !turn || (move && now >= move.at)) return [];
        const tumbling = now < turn.opensAt + tumbleFor;
        const locked = turn.picked.includes(pawn.slot);
        return [{ ...place, text: tumbling ? String(1 + ((Math.floor(now / dieFlip) * 5 + pawn.slot) % 6)) : String(value), colour: tumbling ? colours.textSoft : locked ? colours.good : colours.text, tint: pawn.slot === you ? colours.tonal : locked ? colours.goodTonal : null }];
    });
    drawTags(context, board, tags);
    // What Each Pawn Found, Rising As It Lands
    for (const move of moves) {
        const spot = board.spaces[move.path.at(-1) ?? move.from];
        const text = move.took !== null ? "+1" : move.found === "lucky" ? `+${countText(luckyStars, "Star")}` : move.found === "snare" ? "Snared" : null;
        if (text) drawPop(context, text, spot.x, spot.y - spaceRadius - 12, now - landingOf(move), move.found === "snare" ? colours.danger : lookOf(move.slot).colour);
    }
    if (haunt && haunt.caught !== null) {
        const spot = board.spaces[haunt.path.at(-1) ?? haunt.from];
        drawPop(context, "-1", spot.x, spot.y - spaceRadius - 12, now - caughtAt(haunt), colours.danger);
    }
    // Every Pointer Is Hidden While Everyone Plans, Yours Drawn Here
    if (planning && you !== undefined && pointer) drawMarkers(context, [{ slot: you, x: pointer.x, y: pointer.y, size: pointerSize }]);
    // Treasures On The Pills, Changing As They Happen
    const heldNow = (slot: number) => (treasure.held[slot] ?? 0) - pending.filter((move) => move.slot === slot && move.took !== null).length + (haunt && haunt.caught === slot && now < caughtAt(haunt) ? 1 : 0);
    const scores = view.players
        .filter((player) => !player.gone && !player.watching)
        .sort((first, second) => heldNow(second.slot) - heldNow(first.slot) || second.score - first.score || first.slot - second.slot)
        .map((player) => ({ slot: player.slot, name: player.name, value: String(heldNow(player.slot)), away: player.away }));
    const mine = you !== undefined && rolled !== undefined;
    const notice = !turn || !planning ? null : you !== undefined && turn.skipped.includes(you) ? { text: "Snared, you miss this move", soft: true } : !mine ? null : picked !== null ? { text: "Waiting for the others", soft: true } : now < turn.opensAt + tumbleFor ? null : { text: `You rolled ${rolled}, click where to go` };
    drawHud(context, { title, rule: planning ? "Everyone picks at once, better places move first" : "Walk onto a gem to take it, the ghost hunts the leader", endsAt: turn ? (planning ? turn.plansUntil : turn.endsAt) : null, now, scores, you, notice });
};

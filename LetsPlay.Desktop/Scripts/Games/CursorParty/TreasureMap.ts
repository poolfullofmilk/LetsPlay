// Treasure Trail Boards: Maps, Seeded Specials And Paths
import type { Choice, Point, Random } from "../Contract.ts";
import { pick, seeded, shuffle } from "../Random.ts";
import { boardHeight, boardWidth } from "../Theme.ts";
import { beside, clearings } from "./TreasureScenery.ts";

export type Look = "cove" | "peak" | "temple";

// Stars, One More Go, An Item Or Hearts
export type SpaceKind = "lucky" | "again" | "gift" | "heal";
export type Kinds = { [space: number]: SpaceKind | undefined };

export type Link = [one: number, other: number];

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
    links: Link[];

    // Neighbours Of Each Space And Steps Between Any Two
    ways: number[][];
    far: number[][];
    trails: Trail[];
    start: number;

    // The Way Out From The Start, Never Walked Back Into
    lane: number[];
    lair: number;
    portals: [number, number][];

    // Open Ground Where The Die Rolls
    die: Point;

    // Junctions Only Bridges Reach, Each Its Own Islet
    islets: number[];

    // Ground Between Roads That Is Land All Over
    fills: Point[][];

    // Land For Looks Alone, No Trail On It
    scraps: Point[][];
    props: Prop[];
    specks: Point[];
    tufts: Point[];

    // Lighter Ground, Well Inside The Land
    patches: Point[];
}

// A Walk And Where It Ends
export interface Step {
    end: number;
    path: number[];
}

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

    // Land For Looks Alone, Some Running Off The Map
    scraps?: Spot[][];
    start: string;
    lane: TrailSpec;
    lair: string;
    portals: [Spot, Spot][];

    // Open Ground Where The Die Rolls
    die: Spot;
}

// A Gem Lands Far From Pawns, Gems And The Leader
export const gemClear = 3;
const gemTries = 6;

// Special Spaces Keep 2 Steps Apart And From The Start
export const kindClear = 2;

// Drawn Space Spacing
const spacing = 100;

export const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);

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

const propsMost: { [look in Look]: number } = { cove: 110, peak: 190, temple: 80 };

// Seeded Trees, Rocks, Tufts And Specks Clear Of Landmarks
const scatter = (spaces: readonly Point[], trails: readonly Trail[], fills: readonly Point[][], look: Look, seed: number) => {
    const random = seeded(seed);
    const land = trails.filter((trail) => !trail.bridge);
    const clear = clearings(look);
    const props: Prop[] = [];
    const specks: Point[] = [];
    const tufts: Point[] = [];
    const patches: Point[] = [];
    for (let attempt = 0; attempt < 3600; attempt++) {
        const spot = { x: Math.round(20 + random() * (boardWidth - 40)), y: Math.round(100 + random() * (boardHeight - 170)) };
        const kind = random() < 0.72 ? 0 : 1;
        const size = 0.8 + random() * 0.4;
        const offLand = Math.min(...land.map((trail) => offLine(spot, trail.points)));
        const offAny = Math.min(...trails.map((trail) => offLine(spot, trail.points)));
        const offSpace = Math.min(...spaces.map((space) => apart(space, spot)));
        const filled = fills.some((fill) => within(spot, fill));
        if (offLand > beside.open && !filled && offAny > 60 && specks.length < 70 && specks.every((speck) => apart(speck, spot) > 70)) specks.push(spot);
        if ((offLand < beside.far || filled) && offSpace > 40 && tufts.length < 200 && tufts.every((tuft) => apart(tuft, spot) > 30)) tufts.push(spot);
        if ((offLand < 24 || filled) && patches.length < 60 && patches.every((patch) => apart(patch, spot) > 80)) patches.push(spot);
        // Pines Cover The Open Snow Too, In Thick Woods
        const woods = look === "peak" && offAny > beside.open && Math.sin(spot.x / 150) + Math.cos(spot.y / 110) > -0.3;
        if (offLand < beside.near || (offLand > beside.far && !filled && !woods) || offAny < beside.near || props.length >= propsMost[look]) continue;
        if (offSpace < 54 || props.some((prop) => apart(prop, spot) < 44) || clear.some(([x, y, radius]) => apart({ x, y }, spot) < radius)) continue;
        props.push({ ...spot, kind, size });
    }
    // Painted Back To Front
    return { props: props.sort((first, second) => first.y - second.y), specks, tufts, patches };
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
const built = (listed: BoardSpec): Board => {
    // The Lane Last, So It Ends On The Net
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
    const scraps = (spec.scraps ?? []).map((ring) => ring.map(([x, y]) => ({ x, y })));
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
        lane: trails.at(-1)!.spaces.slice(0, -1),
        lair: junction(spec.lair),
        portals: spec.portals.map(([one, other]) => [nearest(one), nearest(other)]),
        die: { x: spec.die[0], y: spec.die[1] },
        islets: [...named.values()].filter((space) => trails.filter((trail) => trail.spaces[0] === space || trail.spaces.at(-1) === space).every((trail) => trail.bridge)),
        fills,
        scraps,
        ...scatter(spaces, trails, [...fills, ...scraps], spec.look, spaces.length * 977 + spec.id.length),
    };
};

// Pirate Cove, Town West, Cape East, Beach Or Islets Between
const pirateCove: BoardSpec = {
    id: "pirateCove",
    title: "Pirate Cove",
    look: "cove",
    junctions: {
        fort: [185, 235],
        market: [430, 175],
        chapel: [635, 287],
        well: [390, 385],
        mill: [145, 520],
        crossing: [415, 600],
        farm: [205, 785],
        beach: [470, 890],
        dock: [655, 705],
        headland: [840, 900],
        wreck: [1425, 830],
        point: [1735, 885],
        eastBeach: [1790, 625],
        reef: [1515, 575],
        skull: [1140, 440],
        sandbar: [905, 570],
        cay: [1320, 295],
        atoll: [1640, 325],
        camp: [300, 972],
    },
    trails: [
        { from: "market", to: "fort" },
        { from: "market", to: "chapel" },
        { from: "market", to: "well" },
        { from: "well", to: "chapel" },
        { from: "fort", to: "mill", bends: [[110, 380]] },
        { from: "mill", to: "well" },
        { from: "well", to: "crossing" },
        { from: "mill", to: "farm", bends: [[130, 660]] },
        { from: "crossing", to: "farm" },
        { from: "crossing", to: "dock" },
        { from: "chapel", to: "dock", bends: [[690, 480]] },
        { from: "farm", to: "beach" },
        { from: "beach", to: "dock" },
        { from: "beach", to: "headland", bends: [[650, 960]] },
        { from: "headland", to: "wreck", bends: [[1010, 960], [1230, 930]] },
        { from: "wreck", to: "point", bends: [[1590, 930]] },
        { from: "point", to: "eastBeach", bends: [[1835, 770]] },
        { from: "wreck", to: "reef" },
        { from: "reef", to: "eastBeach" },
        { from: "dock", to: "sandbar", bridge: true },
        { from: "sandbar", to: "headland", bridge: true },
        { from: "sandbar", to: "skull", bridge: true },
        { from: "skull", to: "reef", bridge: true },
        { from: "skull", to: "cay", bridge: true },
        { from: "cay", to: "atoll", bridge: true },
        { from: "atoll", to: "eastBeach", bridge: true },
        { from: "atoll", to: "reef", bridge: true },
    ],
    fills: [
        ["fort", "market", "well", "mill", [110, 380]],
        ["market", "chapel", "well"],
        ["mill", "well", "crossing", "farm", [130, 660]],
        ["well", "chapel", [690, 480], "dock", "crossing"],
        ["crossing", "dock", "beach", "farm"],
        ["wreck", "reef", "eastBeach", [1835, 770], "point", [1590, 930]],
    ],
    scraps: [
        [[-200, -200], [420, -200], [330, 0], [250, 170], [130, 420], [120, 720], [280, 880], [375, 1010], [420, 1250], [-200, 1250]],
        [[1850, 442], [1866, 442], [1858, 450]],
    ],
    start: "camp",
    lane: { from: "camp", to: "farm", bends: [[190, 985], [125, 880]] },
    lair: "skull",
    portals: [[[125, 660], [1840, 760]]],
    die: [935, 300],
};

// Frost Peak, A Ring Round A Lake, A Village East
const frostPeak: BoardSpec = {
    id: "frostPeak",
    title: "Frost Peak",
    look: "peak",
    junctions: {
        camp: [340, 925],
        lodge: [135, 760],
        sawmill: [450, 670],
        ford: [640, 870],
        bend: [862, 942],
        cliff: [190, 480],
        lake: [500, 250],
        pass: [800, 400],
        summit: [1090, 180],
        saddle: [1010, 620],
        chalet: [1190, 835],
        square: [1430, 720],
        church: [1400, 930],
        station: [1680, 915],
        terrace: [1830, 740],
        rink: [1640, 620],
        quarry: [1400, 440],
        hut: [1690, 440],
        trailhead: [92, 872],
    },
    trails: [
        { from: "camp", to: "lodge" },
        { from: "camp", to: "sawmill" },
        { from: "camp", to: "ford" },
        { from: "lodge", to: "cliff" },
        { from: "cliff", to: "sawmill" },
        { from: "cliff", to: "lake", bends: [[250, 300]] },
        { from: "lake", to: "pass", bends: [[640, 340]] },
        { from: "lake", to: "summit", bends: [[630, 125], [850, 125]] },
        { from: "sawmill", to: "pass", bridge: true },
        { from: "pass", to: "saddle" },
        { from: "pass", to: "summit" },
        { from: "ford", to: "bend" },
        { from: "bend", to: "saddle" },
        { from: "bend", to: "chalet" },
        { from: "saddle", to: "chalet" },
        { from: "chalet", to: "square" },
        { from: "chalet", to: "church" },
        { from: "square", to: "church" },
        { from: "church", to: "station" },
        { from: "station", to: "terrace" },
        { from: "square", to: "rink" },
        { from: "rink", to: "terrace" },
        { from: "square", to: "quarry" },
        { from: "quarry", to: "summit" },
        { from: "quarry", to: "hut" },
        { from: "hut", to: "terrace", bends: [[1800, 560]] },
    ],
    fills: [
        ["camp", "lodge", "cliff", "sawmill"],
        ["chalet", "square", "church"],
        ["square", "rink", "terrace", "station", "church"],
        ["square", "quarry", "hut", [1800, 560], "terrace", "rink"],
        ["bend", "saddle", "chalet"],
        ["summit", "pass", "lake", [630, 125], [850, 125]],
    ],
    start: "trailhead",
    lane: { from: "trailhead", to: "camp", bends: [[120, 985], [250, 985]] },
    lair: "summit",
    portals: [[[140, 620], [1800, 560]]],
    die: [690, 655],
};

// Lost Temple, Ruins East, A Swamp Trail West
const lostTemple: BoardSpec = {
    id: "lostTemple",
    title: "Lost Temple",
    look: "temple",
    junctions: {
        gate: [1000, 930],
        steps: [760, 840],
        pond: [490, 920],
        idol: [215, 850],
        falls: [160, 590],
        vines: [430, 650],
        canopy: [300, 320],
        arch: [600, 400],
        hall: [880, 560],
        colonnade: [850, 235],
        altar: [1220, 340],
        crypt: [1210, 600],
        terrace: [1272, 828],
        library: [1485, 238],
        tower: [1700, 195],
        wall: [1755, 405],
        court: [1530, 470],
        landing: [1300, 962],
    },
    trails: [
        { from: "steps", to: "gate" },
        { from: "gate", to: "terrace" },
        { from: "steps", to: "pond" },
        { from: "pond", to: "idol" },
        { from: "idol", to: "falls", bends: [[110, 720]] },
        { from: "falls", to: "vines", bridge: true },
        { from: "vines", to: "pond", bridge: true },
        { from: "falls", to: "canopy", bends: [[150, 430]] },
        { from: "canopy", to: "arch", bends: [[450, 300]] },
        { from: "arch", to: "vines", bridge: true },
        { from: "arch", to: "hall" },
        { from: "arch", to: "colonnade" },
        { from: "hall", to: "steps" },
        { from: "hall", to: "crypt" },
        { from: "colonnade", to: "hall" },
        { from: "colonnade", to: "altar" },
        { from: "altar", to: "crypt" },
        { from: "altar", to: "library" },
        { from: "crypt", to: "terrace" },
        { from: "crypt", to: "court" },
        { from: "library", to: "tower" },
        { from: "tower", to: "wall" },
        { from: "wall", to: "court" },
        { from: "library", to: "court" },
        { from: "court", to: "terrace", bends: [[1650, 605], [1520, 795]] },
    ],
    fills: [
        ["colonnade", "altar", "crypt", "hall"],
        ["arch", "colonnade", "hall"],
        ["altar", "library", "court", "crypt"],
        ["library", "tower", "wall", "court"],
        ["steps", "hall", "crypt", "terrace", "gate"],
    ],
    start: "landing",
    lane: { from: "landing", to: "gate", bends: [[1200, 980], [1090, 980]] },
    lair: "altar",
    portals: [
        [[120, 720], [1740, 300]],
    ],
    die: [668, 655],
};

export const boards: Board[] = [pirateCove, frostPeak, lostTemple].map(built);

// What The Lobby Lists, The First The Default
export const mapChoices: Choice[] = boards.map(({ id, title, about }) => ({ id, title, about }));

export const boardOf = (id: string | undefined): Board => boards.find((each) => each.id === id) ?? boards[0];

// Two More Gems Than Players, Ten At Most
export const gemsFor = (players: number): number => Math.min(players + 2, 10);

// One Space For Every So Many Of The Board's
export const kindEvery: { [kind in SpaceKind]: number } = { gift: 8, lucky: 12, again: 12, heal: 24 };
export const kindCount = (board: Board, kind: SpaceKind): number => Math.round(board.spaces.length / kindEvery[kind]);

export const twinOf = (board: Board, space: number): number | null => {
    const pair = board.portals.find((portal) => portal.includes(space));
    return pair ? (pair[0] === space ? pair[1] : pair[0]) : null;
};

// Specials On Plain Stretches, Apart From Each Other And Landmarks
export const kindsOf = (board: Board, random: Random): Kinds => {
    const taken = [...board.lane, board.lair, ...board.portals.flat()];
    const plain = shuffle(
        random,
        board.spaces.map((spot, space) => space).filter((space) => board.ways[space].length === 2 && taken.every((other) => board.far[other][space] >= kindClear)),
    );
    const kinds: Kinds = {};
    const placed: number[] = [];
    // Dealt In Turn, So Every Kind Spreads Over The Map
    const wanted: SpaceKind[] = [];
    for (let index = 0; index < kindCount(board, "gift"); index++) for (const kind of ["gift", "lucky", "again", "heal"] as const) if (index < kindCount(board, kind)) wanted.push(kind);
    for (const kind of wanted) {
        const space = plain.find((candidate) => placed.every((other) => board.far[other][candidate] >= kindClear));
        if (space === undefined) break;
        kinds[space] = kind;
        placed.push(space);
    }
    return kinds;
};

// A Free Plain Space Far From Pawns And Gems
export const dropGem = (board: Board, random: Random, taken: readonly number[], pawns: readonly number[], gems: readonly number[], leaderAt: number | null): number => {
    const blocked = new Set([...board.lane, board.lair, ...board.portals.flat(), ...gems, ...pawns, ...taken]);
    // Never On A Fork, Where A Pawn Stops To Pick
    const free = board.spaces.map((spot, space) => space).filter((space) => !blocked.has(space) && board.ways[space].length === 2);
    const clearOf = (space: number) => Math.min(Infinity, ...[...pawns, ...gems].map((other) => board.far[other][space]));
    const most = Math.max(...free.map(clearOf));
    const pool = free.filter((space) => clearOf(space) >= Math.min(gemClear, most));
    const tries = [...Array(gemTries).keys()].map(() => pick(random, pool));
    if (leaderAt === null) return tries[0];
    return tries.reduce((best, space) => (board.far[leaderAt][space] > board.far[leaderAt][best] ? space : best));
};

// Ways On From A Space, Back Only When Stuck
const exits = (board: Board, at: number, before: number | null): number[] => {
    // Out Of The Lane Only, Never Back Into It
    const ways = board.ways[at].filter((space) => !board.lane.includes(space) || (board.lane.includes(at) && board.lane.indexOf(space) > board.lane.indexOf(at)));
    const on = ways.filter((space) => space !== before);
    return on.length ? on : ways;
};

// Every Direction, Walked To The Next Fork Or Last Step
export const waysFrom = (board: Board, at: number, before: number | null, steps: number): Step[] =>
    exits(board, at, before).map((first) => {
        const path = [first];
        while (path.length < steps) {
            const on = exits(board, path.at(-1)!, path.at(-2) ?? at);
            if (on.length > 1) break;
            path.push(on[0]);
        }
        return { end: path.at(-1)!, path };
    });

// Where The Steps Left Can End, Going One Direction
export const endsOf = (board: Board, at: number, first: number, steps: number): number[] => {
    let frontier = new Map([[`${first} ${at}`, [first, at]]]);
    for (let step = 1; step < steps; step++) frontier = new Map([...frontier.values()].flatMap(([space, before]) => exits(board, space, before).map((next) => [`${next} ${space}`, [next, space]] as const)));
    return [...new Set([...frontier.values()].map(([space]) => space))];
};

// Looks This Far Ahead, More Has Too Many Ways
const lookAhead = 12;

// For Away Or Bot: Most Gems, Safe End, Nearest Gem
export const bestWay = (board: Board, at: number, before: number | null, steps: number, gems: readonly number[], risky: (space: number) => boolean): { first: number; score: number } => {
    const scoreOf = (space: number, from: number, left: number, open: readonly number[]): number => {
        const rest = open.filter((gem) => gem !== space);
        const taken = rest.length < open.length ? 100 : 0;
        if (left > 0) return taken + Math.max(...exits(board, space, from).map((next) => scoreOf(next, space, left - 1, rest)));
        return taken - (risky(space) ? 50 : 0) - Math.min(40, ...rest.map((gem) => board.far[gem][space]));
    };
    return exits(board, at, before)
        .map((first) => ({ first, score: scoreOf(first, at, Math.min(steps, lookAhead) - 1, gems) }))
        .reduce((best, way) => (way.score > best.score ? way : best));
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

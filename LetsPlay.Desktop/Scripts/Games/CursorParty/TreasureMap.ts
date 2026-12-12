// Treasure Trail's Boards: Maps, Seeded Specials, One Go After Another
import type { Choice, DrawPage, Effect, Point, Random } from "../Contract.ts";
import { drawMarkers, drawShape, lookOf } from "../Players.ts";
import { pick, seeded, shuffle, whole } from "../Random.ts";
import { alphas, boardHeight, boardWidth, colours, countText, depths, drawBoxes, drawGem, drawGlow, drawHud, drawLayer, drawPop, drawShadowOf, drawText, ease, edge, fitText, gap, hudHeight, markers, padding, pillHeight, pressFor, radii, shownFor, sizes, strokes, tagHeight, textWidth } from "../Theme.ts";
import type { CursorPartyPlayer, CursorPartyView } from "./CursorParty.ts";
import { drawDie, poseOf } from "./TreasureDie.ts";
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

// One Player's Go: A Roll, A Pick, A Walk
export interface Go {
    slot: number;
    stage: "roll" | "pick" | "walk";

    // When This Stage Ends, A Click Ends It Sooner
    until: number;
    rolled: number | null;
    rolledAt: number | null;
}

// Everyone Goes Once, One After Another, Then The Ghost
export interface Turn {
    go: Go | null;

    // Who Goes After, Better Placed First
    next: number[];
    skipped: number[];
    moves: Move[];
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
    lair: string;
    portals: [Spot, Spot][];

    // Open Ground Where The Die Rolls
    die: Spot;
}

// Roll, Pick, Tumble, Read, Step, Ghost And Rest Timings
export const rollFor = 4000;
export const planFor = 6000;
export const tumbleFor = 900;
export const readFor = 500;

// A Click Seen In Time May Arrive This Late
export const pickGrace = 150;
export const firstMove = 200;
export const stepFor = 180;
export const betweenMoves = 500;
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
// A Crowd On One Space Stands Wider
const fannedFor = (count: number) => Math.min(46, Math.max(22, count * 5));
const hop = 16;
const dieSize = 112;
const barDie = 36;
const dieGlide = 300;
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
    start: "dock",
    lair: "skull",
    portals: [[[125, 660], [1840, 760]]],
    die: [935, 255],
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
    start: "camp",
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
    start: "gate",
    lair: "altar",
    portals: [
        [[120, 720], [1740, 300]],
    ],
    die: [668, 655],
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
export const openTurn = (treasure: Treasure, order: readonly number[]): void => {
    const skipped = order.filter((slot) => treasure.snared.includes(slot));
    treasure.snared = treasure.snared.filter((slot) => !skipped.includes(slot));
    treasure.round += 1;
    treasure.turn = { go: null, next: order.filter((slot) => !skipped.includes(slot)), skipped, moves: [], haunt: null, endsAt: null };
};

// The End Under A Spot, Picked And Drawn Alike
const endAt = (board: Board, options: readonly Step[], spot: Point): Step | undefined => {
    const nearest = options.reduce<Step | null>((best, option) => (!best || apart(board.spaces[option.end], spot) < apart(board.spaces[best.end], spot) ? option : best), null);
    return nearest && apart(board.spaces[nearest.end], spot) <= spaceRadius + pickReach ? nearest : undefined;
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

// Only The Host Rolls, From The Party's Seed
const roll = (go: Go, random: Random, now: number, effects: Effect[]) => {
    const rolledAt = Math.round(now);
    Object.assign(go, { stage: "pick", rolled: whole(random, 1, 6), rolledAt, until: rolledAt + tumbleFor + planFor } satisfies Partial<Go>);
    effects.push({ kind: "sound", name: "roll" });
};

const pawnsOf = (treasure: Treasure, players: readonly CursorPartyPlayer[]) => playing(treasure, players).map((player) => treasure.pawns[player.slot]!);

// The Pawn Walks, And Whatever It Lands On Happens
const walk = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], { path }: Step, now: number, effects: Effect[]) => {
    const turn = treasure.turn!;
    const go = turn.go!;
    const board = boardOf(treasure.board);
    const player = players.find((each) => each.slot === go.slot)!;
    const end = path.at(-1)!;
    const move: Move = { slot: go.slot, from: treasure.pawns[go.slot]!, path, at: Math.round(now) + firstMove, took: null, drop: null, found: null, warp: null };
    const lands = landingOf(move);
    treasure.pawns[go.slot] = end;
    if (treasure.gems.includes(end)) {
        move.took = end;
        treasure.held[go.slot] = (treasure.held[go.slot] ?? 0) + 1;
        treasure.gems = treasure.gems.filter((gem) => gem !== end);
        // A Fallen Treasure Taken Leaves The Board At Its Count
        if (treasure.gems.length < gemsFor(playing(treasure, players).length)) {
            const leader = playing(treasure, players).reduce<CursorPartyPlayer | null>((best, each) => (!best || standingOf(treasure, each) > standingOf(treasure, best) ? each : best), null);
            move.drop = dropGem(board, random, treasure.kinds, pawnsOf(treasure, players), treasure.gems, leader && treasure.pawns[leader.slot]!);
            treasure.gems.push(move.drop);
        }
        effects.push({ kind: "sound", name: "gem", at: lands });
    } else if (treasure.kinds[end] === "lucky") {
        move.found = "lucky";
        player.score += luckyStars;
        effects.push({ kind: "sound", name: "coin", at: lands });
    } else if (treasure.kinds[end] === "snare") {
        move.found = "snare";
        treasure.snared.push(go.slot);
        effects.push({ kind: "sound", name: "miss", at: lands });
    } else if (twinOf(board, end) !== null) {
        move.warp = twinOf(board, end);
        treasure.pawns[go.slot] = move.warp!;
        effects.push({ kind: "sound", name: "dash", at: lands });
    }
    const what = move.took !== null ? " And Took A Gem" : move.found === "lucky" ? " Onto A Lucky Space" : move.found === "snare" ? " Into A Snare" : move.warp !== null ? " Through A Portal" : "";
    effects.push({ kind: "note", text: `${player.name} Rolled ${go.rolled}${what}` });
    turn.moves.push(move);
    Object.assign(go, { stage: "walk", until: settledOf(move) + betweenMoves } satisfies Partial<Go>);
};

// The Ghost Moves Last, Then The Board Rests
const haunting = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]) => {
    const turn = treasure.turn!;
    const board = boardOf(treasure.board);
    const ghost = treasure.ghost;
    const at = Math.round(now);
    turn.go = null;
    turn.endsAt = at + boardRest;
    // Asleep After A Catch, With No Prey Walks Home
    if (treasure.round <= ghost.restsUntil || !turn.moves.length) return;
    const prey = preyOf(treasure, players);
    const target = prey ? treasure.pawns[prey.slot]! : board.lair;
    const haunt: Haunt = { at, from: ghost.at, path: toward(board, ghost.at, target, ghostSteps), caught: null, drop: null };
    if (!prey && !haunt.path.length) return;
    ghost.at = haunt.path.at(-1) ?? ghost.at;
    if (prey && ghost.at === target) {
        // Caught, Treasure Falls Far Away, Ghost Goes Home
        haunt.caught = prey.slot;
        treasure.held[prey.slot] = (treasure.held[prey.slot] ?? 0) - 1;
        haunt.drop = dropGem(board, random, treasure.kinds, pawnsOf(treasure, players), treasure.gems, target);
        treasure.gems.push(haunt.drop);
        ghost.at = board.lair;
        ghost.restsUntil = treasure.round + 1;
        effects.push({ kind: "sound", name: "boom", at: caughtAt(haunt) }, { kind: "note", text: `The Ghost Caught ${prey.name}` });
    }
    turn.haunt = haunt;
    turn.endsAt = caughtAt(haunt) + (haunt.caught === null ? 0 : ghostFade) + boardRest;
};

const optionsOf = (treasure: Pick<Treasure, "board" | "pawns" | "gems">, go: Go): Step[] => reach(boardOf(treasure.board), treasure.pawns[go.slot]!, go.rolled!, treasure.gems);

// Only Whose Go It Is, By When They Saw It
export const clickBoard = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], slot: number, click: Point & { lag: number }, now: number, effects: Effect[]): void => {
    const go = treasure.turn?.go;
    if (!go || go.slot !== slot || treasure.pawns[slot] === undefined || now - click.lag >= go.until) return;
    if (go.stage === "roll") return roll(go, random, now, effects);
    if (go.stage !== "pick" || now < go.rolledAt! + tumbleFor) return;
    const picked = endAt(boardOf(treasure.board), optionsOf(treasure, go), click);
    if (!picked) return;
    effects.push({ kind: "sound", name: "tick", slot });
    walk(treasure, random, players, picked, now, effects);
};

// The Turn's Clock, True Once It Is Over
export const turnTick = (treasure: Treasure, random: Random, players: readonly CursorPartyPlayer[], now: number, effects: Effect[]): boolean => {
    const turn = treasure.turn!;
    if (turn.endsAt !== null) return now >= turn.endsAt;
    // A Leaver's Pawn Stays, A Newcomer's Waits For The Start
    const here = (slot: number) => players.some((player) => player.slot === slot && !player.gone) && treasure.pawns[slot] !== undefined;
    const go = turn.go;
    if (!go || (go.stage === "walk" ? now >= go.until : !here(go.slot))) {
        const slot = turn.next.find(here);
        if (slot === undefined) haunting(treasure, random, players, now, effects);
        else {
            turn.next = turn.next.slice(turn.next.indexOf(slot) + 1);
            turn.go = { slot, stage: "roll", until: Math.round(now) + rollFor, rolled: null, rolledAt: null };
            effects.push({ kind: "sound", name: "ready", slot });
        }
        return false;
    }
    if (go.stage === "walk") return false;
    // Someone Away Or Watching Never Holds Others Up
    const idle = players.some((player) => player.slot === go.slot && (player.away || player.watching));
    // Clicks Seen In Time, Still On Their Way, Count
    const late = now >= go.until + pickGrace;
    if (go.stage === "roll") {
        if (idle || late) roll(go, random, now, effects);
    } else if (late || (idle && now >= go.rolledAt! + tumbleFor + readFor)) {
        walk(treasure, random, players, autoPick(boardOf(treasure.board), optionsOf(treasure, go), treasure.gems, treasure.kinds), now, effects);
    }
    return false;
};

// What The Board Waits For Next
export const waitsUntil = (treasure: Treasure, now: number): number => treasure.turn?.endsAt ?? treasure.turn?.go?.until ?? now;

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

// Small Tag Over A Pawn, Steps Left Or Snared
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
        return { x: left, y: tag.y - pawnSize - 14 - tagHeight, width: tagWidthOf(context, tag), height: tagHeight, radius: radii.inner, tint: tag.tint };
    });
    drawBoxes(context, boxes, { fill: colours.popover });
    tags.forEach((tag, index) => {
        const box = boxes[index];
        drawMarkers(context, [{ slot: tag.slot, x: box.x + 10 + markers.small, y: box.y + tagHeight / 2, size: markers.small }]);
        drawText(context, tag.text, box.x + 10 + markers.small * 2 + 8, box.y + tagHeight / 2 + 1, { size: sizes.label, weight: 700, colour: tag.colour });
    });
};

// A Map Alone, For The Lobby's Preview
export const drawPreview = (context: CanvasRenderingContext2D, id: string): void => {
    const board = boardOf(id);
    drawScenery(context, board, 0);
    drawSpaces(context, board, {});
    const lair = board.spaces[board.lair];
    drawGhost(context, lair.x, lair.y - 4, ghostSize);
};

// What The Board Waits For Or Just Happened
const sayingOf = (view: CursorPartyView, treasure: Treasure, you: number | undefined, now: number): { slot: number | null; text: string } => {
    const turn = treasure.turn!;
    const nameOf = (slot: number) => view.players.find((player) => player.slot === slot)?.name ?? "Someone";
    const go = turn.go;
    if (!go) {
        const haunt = turn.haunt;
        if (haunt?.caught != null && now >= caughtAt(haunt)) return { slot: haunt.caught, text: `The ghost caught ${haunt.caught === you ? "you" : nameOf(haunt.caught)}` };
        const prey = haunt?.caught ?? preyOf(treasure, view.players)?.slot;
        return haunt ? { slot: prey ?? null, text: prey === undefined ? "The ghost goes home" : `The ghost hunts ${prey === you ? "you" : nameOf(prey)}` } : { slot: null, text: "Everyone has moved" };
    }
    const mine = go.slot === you;
    const who = mine ? "You" : nameOf(go.slot);
    const said = (text: string) => ({ slot: go.slot, text });
    if (go.stage === "roll") return said(mine ? "Your turn, click to roll" : `${who} is about to roll`);
    if (now < go.rolledAt! + tumbleFor) return said(`${who} ${mine ? "are" : "is"} rolling`);
    if (go.stage === "pick") return said(mine ? `You rolled ${go.rolled}, click where to go` : `${who} rolled ${go.rolled}, choosing where to go`);
    const move = turn.moves.at(-1);
    if (!move || now < landingOf(move)) return said(`${who} rolled ${go.rolled}`);
    return said(move.took !== null ? `${who} took a gem` : move.found === "lucky" ? `${who} found ${countText(luckyStars, "star")}` : move.found === "snare" ? `${who} stepped in a snare` : move.warp !== null ? `${who} took a portal` : `${who} rolled ${go.rolled}`);
};

// Whose Go, The Die Once Read, Who Comes Next
const drawTurn = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, you: number | undefined, now: number): Point => {
    const turn = treasure.turn!;
    const { slot, text } = sayingOf(view, treasure, you, now);
    // Only Those Still Here Come Next
    const next = turn.next.filter((other) => treasure.pawns[other] !== undefined && view.players.some((player) => player.slot === other && !player.gone));
    const name = next.length ? fitText(context, next[0] === you ? "You" : (view.players.find((player) => player.slot === next[0])?.name ?? ""), 170, sizes.label, 700) : "";
    const dieRoom = turn.go ? barDie + gap : 0;
    const markerRoom = slot === null ? 0 : markers.card * 2 + 12;
    const wide = textWidth(context, text, sizes.body, 700);
    const nextWide = next.length ? gap * 2 + textWidth(context, "Next", sizes.label) + 12 + textWidth(context, name, sizes.label, 700) + 12 + next.length * (markers.small * 2 + 8) - 8 : 0;
    const width = padding * 2 + markerRoom + wide + (dieRoom ? gap : 0) + (dieRoom ? barDie : 0) + nextWide;
    const box = { x: (boardWidth - width) / 2, y: (hudHeight - pillHeight) / 2, width, height: pillHeight, radius: radii.pill, tint: turn.go?.slot === you && turn.go?.stage !== "walk" ? colours.tonal : null };
    drawBoxes(context, [box]);
    const middle = box.y + pillHeight / 2;
    let x = box.x + padding;
    if (slot !== null) drawMarkers(context, [{ slot, x: x + markers.card, y: middle, size: markers.card }]);
    x += markerRoom;
    drawText(context, text, x, middle, { size: sizes.body, weight: 700, colour: box.tint ? colours.accent : colours.text });
    x += wide + (dieRoom ? gap : 0);
    const rest = { x: x + barDie / 2, y: middle };
    x += dieRoom ? barDie : 0;
    if (!next.length) return rest;
    x += gap * 2;
    context.fillStyle = colours.lineStrong;
    context.fillRect(x - gap - 1, box.y + 14, 2, pillHeight - 28);
    drawText(context, "Next", x, middle, { size: sizes.label, colour: colours.textSoft });
    x += textWidth(context, "Next", sizes.label) + 12;
    drawText(context, name, x, middle, { size: sizes.label, weight: 700 });
    x += textWidth(context, name, sizes.label, 700) + 12;
    drawMarkers(
        context,
        next.map((other, place) => ({ slot: other, x: x + markers.small + place * (markers.small * 2 + 8), y: middle, size: markers.small })),
    );
    return rest;
};

// The Die Tumbles On Open Ground, Then Glides Up
const drawRoll = (context: CanvasRenderingContext2D, board: Board, go: Go, mine: boolean, rest: Point, now: number) => {
    const read = go.rolledAt === null ? 0 : ease((now - go.rolledAt - tumbleFor - readFor) / dieGlide);
    if (go.stage === "roll" && mine) {
        context.strokeStyle = colours.accent;
        context.lineWidth = strokes.ring;
        context.globalAlpha = alphas.soft + (1 - alphas.soft) * (0.5 + 0.5 * Math.sin(now / 260));
        context.beginPath();
        context.arc(board.die.x, board.die.y, dieSize * 0.95, 0, Math.PI * 2);
        context.stroke();
        context.globalAlpha = 1;
    }
    const pose = poseOf(board.die, dieSize, now, go.rolledAt, tumbleFor);
    const glide = (from: number, to: number) => from + (to - from) * read;
    drawDie(context, go.rolled ?? 6, { ...pose, x: glide(pose.x, rest.x), y: glide(pose.y, rest.y), size: glide(dieSize, barDie), tilt: 1 - read });
};

// The Board Between Mini Games: Map, Pieces, Go
export const drawTrail = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, title: string): void => {
    const treasure = view.treasure;
    if (!treasure) return;
    const board = boardOf(treasure.board);
    const turn = treasure.turn;
    const go = turn?.go ?? null;
    const now = page.now;
    const you = page.you ?? page.slot;
    const moves = turn?.moves ?? [];
    const haunt = turn?.haunt ?? null;
    drawScenery(context, board, now);
    drawLayer(context, "spaces", `${board.id} ${JSON.stringify(treasure.kinds)}`, (layer) => drawSpaces(layer, board, treasure.kinds));
    // A Gem Taken Shows Until Its Pawn Lands
    const pending = moves.filter((move) => now < landingOf(move));
    const unseen = [...pending.flatMap((move) => (move.drop === null ? [] : [move.drop])), ...(haunt && haunt.drop !== null && now < caughtAt(haunt) ? [haunt.drop] : [])];
    const gems = [...treasure.gems.filter((gem) => !unseen.includes(gem)), ...pending.flatMap((move) => (move.took === null || unseen.includes(move.took) ? [] : [move.took]))];
    for (const gem of gems) drawGlow(context, board.spaces[gem].x, board.spaces[gem].y, spaceRadius * 1.7, colours.warning);
    for (const gem of gems) drawGem(context, board.spaces[gem].x, board.spaces[gem].y + 3, gemReach);
    // Ends Ringed, The Hovered Or Walked Way Drawn
    const players = view.players.filter((player) => !player.gone && treasure.pawns[player.slot] !== undefined);
    const ringed = go?.slot === you ? colours.accent : colours.text;
    const choosing = go?.stage === "pick" && now >= go.rolledAt! + tumbleFor && treasure.pawns[go.slot] !== undefined;
    const options = choosing ? optionsOf(treasure, go) : [];
    const pointer = go ? page.positions?.[go.slot] : undefined;
    const under = pointer ? endAt(board, options, pointer) : undefined;
    const walked = moves.find((move) => move.slot === go?.slot && now < landingOf(move));
    const shown = walked ? { end: walked.path.at(-1)!, path: walked.path, from: walked.from } : under && { ...under, from: treasure.pawns[go!.slot]! };
    const strength = ease(shownFor("trailWay", shown ? shown.end : null, now) / pressFor);
    if (shown) {
        context.globalAlpha = strength;
        context.strokeStyle = ringed;
        context.lineWidth = strokes.bold;
        context.lineCap = "round";
        context.lineJoin = "round";
        context.beginPath();
        context.moveTo(board.spaces[shown.from].x, board.spaces[shown.from].y);
        for (const space of shown.path) context.lineTo(board.spaces[space].x, board.spaces[space].y);
        context.stroke();
    }
    context.strokeStyle = ringed;
    context.lineWidth = strokes.ring;
    for (const end of shown && walked ? [shown.end] : options.map((option) => option.end)) {
        context.globalAlpha = end === shown?.end ? 1 : alphas.soft + (1 - alphas.soft) * (0.5 + 0.5 * Math.sin(now / 260));
        context.beginPath();
        context.arc(board.spaces[end].x, board.spaces[end].y, spaceRadius + 7, 0, Math.PI * 2);
        context.stroke();
    }
    context.globalAlpha = 1;
    // Hunting Until The Catch Lands, Asleep After
    const caught = haunt && now < caughtAt(haunt) ? haunt.caught : null;
    const resting = caught === null && treasure.round <= treasure.ghost.restsUntil;
    const prey = caught !== null ? (view.players.find((player) => player.slot === caught) ?? null) : preyOf(treasure, view.players);
    const ghost = ghostAt(board, haunt, treasure.ghost.at, now);
    // Pawns Fan Round A Shared Space, Whose Go On Top
    const moveOf = (slot: number) => moves.find((move) => move.slot === slot);
    const standing = players.map((player) => ({ slot: player.slot, away: player.away, ...pawnAt(board, moveOf(player.slot), treasure.pawns[player.slot]!, now) }));
    const first = (slot: number) => Number(slot === go?.slot);
    const pawns = standing
        .map((pawn) => {
            const sharing = pawn.space === null ? [] : standing.filter((other) => other.space === pawn.space).sort((one, other) => first(other.slot) - first(one.slot));
            const look = { slot: pawn.slot, space: pawn.space, size: pawnSize, alpha: pawn.alpha * (pawn.away ? alphas.soft : 1), top: pawn.point.y - (sharing.length < 2 ? 0 : fannedFor(sharing.length)) };
            if (sharing.length < 2) return { ...look, x: pawn.point.x, y: pawn.point.y };
            const angle = (sharing.indexOf(pawn) * Math.PI * 2) / sharing.length - Math.PI / 2;
            return { ...look, x: pawn.point.x + Math.cos(angle) * fannedFor(sharing.length), y: pawn.point.y + Math.sin(angle) * fannedFor(sharing.length) };
        })
        .sort((one, other) => first(one.slot) - first(other.slot));
    const ring = (slot: number | undefined, colour: string, reach: number, dash: number[]) => {
        const pawn = pawns.find((each) => each.slot === slot);
        if (!pawn) return;
        context.strokeStyle = colour;
        context.lineWidth = strokes.thin;
        context.setLineDash(dash);
        context.beginPath();
        context.arc(pawn.x, pawn.y, pawnSize + reach, 0, Math.PI * 2);
        context.stroke();
        context.setLineDash([]);
    };
    if (prey && !resting) ring(prey.slot, colours.danger, 12, [6, 8]);
    drawMarkers(context, pawns);
    ring(go?.slot, ringed, 6 + Math.sin(now / 260) * 2, []);
    context.globalAlpha = ghost.alpha * (resting || (!prey && !haunt) ? alphas.soft : 1);
    drawGhost(context, ghost.point.x, ghost.point.y - 4 + Math.sin(now / 420) * 3, ghostSize);
    context.globalAlpha = 1;
    // Over A Pawn, The Steps It Has Left, Or Snared
    const tags = pawns.flatMap((pawn): Tag[] => {
        const place = { slot: pawn.slot, space: pawn.space, x: pawn.x, y: pawn.top };
        if (turn?.skipped.includes(pawn.slot)) return [{ ...place, text: "Snared", colour: colours.danger, tint: colours.dangerTonal }];
        if (pawn.slot !== go?.slot || go.rolled === null || now < go.rolledAt! + tumbleFor) return [];
        const left = walked ? walked.path.length - Math.max(0, Math.floor((now - walked.at) / stepFor)) : go.stage === "pick" ? go.rolled : 0;
        return left > 0 ? [{ ...place, text: String(left), colour: colours.text, tint: pawn.slot === you ? colours.tonal : null }] : [];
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
    // Treasures On The Pills, Changing As They Happen
    const heldNow = (slot: number) => (treasure.held[slot] ?? 0) - pending.filter((move) => move.slot === slot && move.took !== null).length + (haunt && haunt.caught === slot && now < caughtAt(haunt) ? 1 : 0);
    const scores = view.players
        .filter((player) => !player.gone && !player.watching)
        .sort((first, second) => heldNow(second.slot) - heldNow(first.slot) || second.score - first.score || first.slot - second.slot)
        .map((player) => ({ slot: player.slot, name: player.name, value: String(heldNow(player.slot)), away: player.away }));
    drawHud(context, { title, endsAt: waitsUntil(treasure, now), now, scores, you });
    if (!turn) return;
    const rest = drawTurn(context, view, treasure, you, now);
    if (go) drawRoll(context, board, go, go.slot === you, rest, now);
};

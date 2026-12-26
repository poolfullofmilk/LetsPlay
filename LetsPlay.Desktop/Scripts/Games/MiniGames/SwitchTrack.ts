import type { BySlot, DrawPage, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { apart, clamp } from "../Geometry.ts";
import { drawMarkers } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { answerFor, answerSlack, firstAfter, lead, zeros, allHidden } from "../Rounds.ts";
import { type Paint, type Spot, beam, block, church, disc, drawMirrored, dust, flood, house, jungleTree, lamp, line, luckAt, oak, palm, pine, pool, ring, shade, shadow, shape, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, depths, domed, drawFinds, drawGlow, drawLayer, drawPop, drawRound, drawShadowOf, ease, fadeFor, glideOf, pointerSize, popFor, pressFor, shownFor, strokes, terrain } from "../Theme.ts";
import { bounceIn, drawBurst } from "../Toon.ts";
import { rise } from "../Toy/Stage.ts";
import type { Box, Wanted } from "../Toy/Toys.ts";
import { drawToy, drawToyLayer, hasToys, keepToys, layAhead } from "../Toy/Toys.ts";
import { arrow as arrowToy, bulb as bulbToy, dial as dialToy, dialHigh, engine as engineToy, signBoard as signToy, track as rails, wagon as wagonToy } from "../Toy/Trains.ts";
import type { Layout } from "../Toy/TrainTable.ts";
import { layTrainTable } from "../Toy/TrainTable.ts";
import { drawPuff, steam } from "../Toy/Smoke.ts";

interface Way {
    to: number;
    length: number;
    spots: Point[];
}

interface Track {
    nodes: Point[];
    first: Way;
    ways: [up: Way, down: Way][];
}

interface Train {
    at: number;
    speed: number;
    sign: number;
}

interface Flip {
    node: number;
    at: number;
}

interface Bench {
    slot: number;
    base: number[];
    flips: Flip[];
    heard: number;
    row: number;
}

interface Table {
    plan: number;
    turned: boolean;
    land: number;
    signs: number[];
}

export interface SwitchTrackGame extends MiniGameState, Table {
    random: Random;
    endsAt: number;
    laidAt: number;
    round: number;
    order: Pick<Table, "plan" | "land">[];
    next: Table | null;
    trains: Train[];
    benches: { [slot: number]: Bench };
    arrived: { [slot: number]: Set<number> };
    points: BySlot;
    longest: BySlot;
}

interface SwitchTrackView extends Table {
    endsAt: number;
    round: number;
    next: Table | null;
    trains: { [train: number]: Train };
    points: BySlot;
}

export const stations = [3, 4, 5];
export const rounds = stations.length;
export const tableFor = 30000;
export const length = rounds * tableFor;
export const switchReach = 74;
const dial = 50;
export const bonusEvery = 5;
export const bonus = 2;
export const shownAhead = 1600;
const laidBefore = 8000;
const livesFor = 2000;
const holdsBefore = 44;
const holdsAfter = 130;
const carsBack = [58, 106];

const mouth = 250;
const trackEnd = 1640;
export const rowY = (row: number, count: number): number => 542 + (row - (count - 1) / 2) * (775 / count);

type Node = [x: number, y: number, up: number, down: number];
type Tree = number | [up: Tree, down: Tree];
const station = (row: number) => 4 + row;

const treesOf = (from: number, to: number): Tree[] => (from === to ? [from] : Array.from({ length: to - from }, (_, cut) => from + cut).flatMap((cut) => treesOf(from, cut).flatMap((up) => treesOf(cut + 1, to).map((down): Tree => [up, down]))));

const layOut = (tree: Tree, count: number): Node[] => {
    const nodes: Node[] = [];
    const lay = (part: Tree, depth: number): { target: number; y: number; below: number } => {
        if (typeof part === "number") return { target: station(part), y: rowY(part, count), below: 0 };
        const target = nodes.push([0, 0, 0, 0]) - 1;
        const [up, down] = [lay(part[0], depth + 1), lay(part[1], depth + 1)];
        const below = Math.max(up.below, down.below);
        nodes[target] = [480 + (820 * depth) / Math.max(1, depth + below), (up.y + down.y) / 2, up.target, down.target];
        return { target, y: nodes[target][1], below: below + 1 };
    };
    lay(tree, 0);
    return nodes;
};

export const plans: readonly Node[][] = stations.flatMap((count) => treesOf(0, count - 1).map((tree) => layOut(tree, count)));
export const stationsOf = (plan: number): number => plans[plan].length + 1;

const steps = 30;
const wayOf = (from: Point, to: Point, target: number): Way => {
    const bend = (to.x - from.x) * 0.5;
    const spots = Array.from({ length: steps + 1 }, (_, step): Point => {
        const share = step / steps;
        const rest = 1 - share;
        return { x: from.x + 3 * rest * rest * share * bend + 3 * rest * share * share * (to.x - from.x - bend) + share ** 3 * (to.x - from.x), y: from.y + (3 * rest * share * share + share ** 3) * (to.y - from.y) };
    });
    return { to: target, spots, length: spots.slice(1).reduce((sum, spot, index) => sum + apart(spot, spots[index]), 0) };
};

const turnedX = (x: number, turned: boolean) => (turned ? boardWidth - x : x);

const tracks: Track[] = [];
export const trackOf = ({ plan, turned }: Pick<Table, "plan" | "turned">): Track => {
    const key = plan * 2 + Number(turned);
    const known = tracks[key];
    if (known) return known;
    const nodes = plans[plan].map(([x, y]) => ({ x, y }));
    const turn = ({ x, y }: Point) => ({ x: turnedX(x, turned), y });
    const laid = (from: Point, to: number): Way => {
        const way = wayOf(from, nodes[to] ?? { x: trackEnd, y: rowY(to - 4, stationsOf(plan)) }, to);
        return { ...way, spots: way.spots.map(turn) };
    };
    return (tracks[key] = {
        nodes: nodes.map(turn),
        first: laid({ x: mouth, y: nodes[0].y }, 0),
        ways: plans[plan].map(([, , up, down], node) => [laid(nodes[node], up), laid(nodes[node], down)]),
    });
};

const spotOn = (way: Way, far: number): Point & { turn: number } => {
    let left = clamp(far, 0, way.length);
    for (let step = 1; step < way.spots.length; step++) {
        const [from, to] = [way.spots[step - 1], way.spots[step]];
        const span = apart(from, to);
        if (left <= span || step === way.spots.length - 1) return { x: from.x + ((to.x - from.x) * left) / span, y: from.y + ((to.y - from.y) * left) / span, turn: Math.atan2(to.y - from.y, to.x - from.x) };
        left -= span;
    }
    return { ...way.spots[0], turn: 0 };
};

export const turnAt = (bench: Bench, node: number, at: number): number => (bench.base[node] + bench.flips.filter((flip) => flip.node === node && flip.at <= at).length) % 2;

export const routeOf = (track: Track, bench: Bench, train: Train, now: number) => {
    const legs = [track.first];
    const passes: { node: number; at: number }[] = [];
    let far = track.first.length;
    for (;;) {
        const at = train.at + (far / train.speed) * 1000;
        const node = legs[legs.length - 1].to;
        if (node >= 4) return { legs, passes, at, row: node - 4 };
        passes.push({ node, at });
        if (now < at) return { legs, passes, at, row: null };
        const way = track.ways[node][turnAt(bench, node, at)];
        legs.push(way);
        far += way.length;
    }
};

const isHeld = (track: Track, trains: readonly Train[], bench: Bench, node: number, at: number): boolean =>
    trains.some((train) => at >= train.at && routeOf(track, bench, train, at).passes.some((pass) => pass.node === node && at >= pass.at - (holdsBefore / train.speed) * 1000 && at <= pass.at + (holdsAfter / train.speed) * 1000));

const flipped = (track: Track, trains: readonly Train[], bench: Bench, node: number, at: number): Bench => (isHeld(track, trains, bench, node, at) ? bench : { ...bench, heard: at, flips: [...bench.flips, { node, at }] });

export const switchAt = (track: Track, spot: Point): number => track.nodes.findIndex((node) => apart(node, spot) <= switchReach);

const trainsOf = (random: Random, track: Track, signs: readonly number[], startAt: number, round: number): Train[] => {
    const farthest = (way: Way): number => way.length + (way.to >= 4 ? 0 : Math.max(...track.ways[way.to].map(farthest)));
    const longest = farthest(track.first);
    const trains: Train[] = [];
    for (let at = startAt + firstAfter + shownAhead; ; ) {
        const share = (round - 1 + (at - startAt) / tableFor) / rounds;
        const speed = Math.round(230 + 90 * share);
        if (at + (longest / speed) * 1000 > startAt + tableFor - 500) return trains;
        const last = trains.slice(-2).map((train) => train.sign);
        let sign = pick(random, signs);
        while (last.length === 2 && last.every((other) => other === sign)) sign = pick(random, signs);
        trains.push({ at: Math.round(at), speed, sign });
        at += 3000 - 800 * share;
    }
};

const tableOf = (random: Random, { plan, land }: Pick<Table, "plan" | "land">): Table => ({ plan, land, turned: random() < 0.5, signs: shuffle(random, [...tones.keys()]).slice(0, stationsOf(plan)) });

const baseOf = (signs: readonly number[]) => signs.slice(1).map((sign) => sign % 2);

const layTable = (game: SwitchTrackGame, round: number, startAt: number) => {
    const { random } = game;
    Object.assign(game, game.next, { round, laidAt: startAt });
    game.trains = trainsOf(random, trackOf(game), game.signs, startAt, round);
    const base = baseOf(game.signs);
    for (const slot of game.slots) {
        game.benches[slot] = { slot, base: [...base], flips: [], heard: 0, row: game.benches[slot]?.row ?? 0 };
        game.arrived[slot] = new Set();
    }
    game.next = round < rounds ? tableOf(random, game.order[round]) : null;
};

const liveIn = (game: SwitchTrackGame, now: number) => Object.fromEntries([...game.trains.entries()].filter(([, train]) => now >= train.at - shownAhead - lead && now < train.at + (livesFor / train.speed) * 1000));

const isBench = (value: unknown): value is Bench => typeof value === "object" && value !== null && "base" in value && Array.isArray(value.base) && "flips" in value && Array.isArray(value.flips) && "heard" in value && typeof value.heard === "number";

let taps: { key: string; last: number; list: Flip[] } = { key: "", last: 0, list: [] };
export const benchOn = (view: SwitchTrackView, page: DrawPage): Bench | null => {
    const { you, secret, clickedAt, now } = page;
    if (!isBench(secret)) return null;
    const key = `${you} ${view.endsAt} ${view.round}`;
    if (taps.key !== key) taps = { key, last: 0, list: [] };
    const spot = you === undefined ? undefined : page.positions?.[you];
    const track = trackOf(view);
    if (spot && secret.slot === you && clickedAt !== undefined && clickedAt !== taps.last) {
        taps.last = clickedAt;
        const node = switchAt(track, spot);
        if (node >= 0 && clickedAt < view.endsAt) taps.list.push({ node, at: Math.round(clickedAt) });
    }
    taps.list = taps.list.filter((tap) => tap.at > secret.heard + answerSlack && now - tap.at < answerFor);
    return taps.list.reduce((bench, tap) => flipped(track, Object.values(view.trains), bench, tap.node, tap.at), secret);
};

const tones = ["#e8604f", "#4f9fdb", "#57ab58", "#efb53a", "#a27bdc"];
const roofs = [terrain.tile, terrain.macaw, terrain.frond, terrain.gold, "#7d608f"];
const trimmings: ((context: Paint, tone: string) => void)[] = [
    (context, tone) => {
        line(context, "#7a5638", 3.4, [[0, -8], [2, -17]]);
        disc(context, "#63b35f", 8, -15, 7, 3.6, -0.5);
        for (const side of [-6, 6]) disc(context, tone, side, 3, 11.5, 13.5);
        disc(context, alpha("#ffffff", alphas.soft), -8, -2, 3.2, 4.6, 0.4);
    },
    (context, tone) => {
        shape(context, tone, [[8, 0], [20, -11], [17, 0], [20, 11]], 4);
        disc(context, tone, -3, 0, 16, 10.5);
        disc(context, "#ffffff", -10, -3, 4);
        disc(context, colours.chrome, -11, -3, 2);
        line(context, alpha("#ffffff", alphas.soft), 2.4, [[2, -6], [5, 0], [2, 6]]);
    },
    (context, tone) => {
        block(context, "#7a5638", -3, 10, 6, 10, 2);
        shape(context, tone, [[0, -8], [15, 13], [-15, 13]], 5);
        shape(context, tone, [[0, -21], [11, -1], [-11, -1]], 5);
        line(context, alpha("#ffffff", alphas.faded), 2.6, [[-3, -11], [-6, -5]]);
    },
    (context, tone) => {
        disc(context, "#9a6a1c", 0, 15, 4.6);
        shape(context, tone, [[-6, -14], [6, -14], [11, 4], [16, 12], [-16, 12], [-11, 4]], 7);
        disc(context, tone, 0, -15, 4);
        line(context, alpha("#ffffff", alphas.soft), 3, [[-5, -8], [-7, 4]]);
    },
    (context, tone) => {
        line(context, "#7a5638", 3.4, [[0, -10], [1, -19]]);
        disc(context, "#63b35f", 8, -15, 7.5, 4.2, -0.4);
        for (const [x, y] of [[-10, -6], [0, -7], [10, -6], [-5, 3], [5, 3], [0, 12]]) {
            disc(context, tone, x, y, 6.6);
            disc(context, alpha("#ffffff", alphas.faded), x - 2, y - 2, 2);
        }
    },
];

const drawSign = (context: Paint, sign: number, x: number, y: number, radius: number, size = 1) => {
    if (drawToy(context, `sign ${sign} ${radius}`, x, y, [radius * 2 + 24, radius * 2 + 24], signToy(sign, tones[sign], radius), { floats: true, finer: 1.25, size })) return;
    radius *= size;
    drawShadowOf(context, depths.slight, () => context.arc(x, y, radius, 0, Math.PI * 2));
    disc(context, "#ffffff", x, y, radius);
    ring(context, tones[sign], radius * 0.13, x, y, radius * 0.93);
    context.save();
    context.translate(x, y);
    context.scale(radius / 27, radius / 27);
    trimmings[sign](context, tones[sign]);
    context.restore();
};

const strokeWay = (context: Paint, { spots }: Way, colour: string, width: number) => {
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.lineJoin = "round";
    context.beginPath();
    for (const { x, y } of spots) context.lineTo(x, y);
    context.stroke();
};

const railApart = 11;
const drawRails = (context: Paint, way: Way, colour: string) => {
    context.strokeStyle = colour;
    context.lineWidth = 4.5;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    for (const side of [-railApart, railApart])
        way.spots.forEach((spot, index) => {
            const [before, after] = [way.spots[Math.max(0, index - 1)], way.spots[Math.min(steps, index + 1)]];
            const turn = Math.atan2(after.y - before.y, after.x - before.x);
            const [x, y] = [spot.x - Math.sin(turn) * side, spot.y + Math.cos(turn) * side];
            if (index) context.lineTo(x, y);
            else context.moveTo(x, y);
        });
    context.stroke();
};

const sleepersOf = (way: Way): (Point & { turn: number })[] => Array.from({ length: Math.floor(way.length / 22) }, (_, each) => spotOn(way, each * 22 + 11));

const table = { x: 24, y: 152, width: boardWidth - 48, height: 840 };

const paintAttic = (context: Paint, random: Random) => {
    flood(context, "#4d3b30");
    for (let x = -10; x < boardWidth; x += 58) {
        block(context, alpha(terrain.trunk, between(random, 0.25, 0.6)), x, 0, 55, 180, 0);
        disc(context, alpha(colours.chrome, alphas.tint), x + between(random, 14, 42), between(random, 80, 150), 4, 7);
    }
    disc(context, terrain.timber, 1404, 92, 84);
    disc(context, terrain.drift, 1404, 92, 70);
    disc(context, terrain.cap, 1380, 110, 34, 12);
    for (const [from, to] of [[[1334, 92], [1474, 92]], [[1404, 22], [1404, 162]]] as const) line(context, terrain.timber, 9, [from, to]);
    for (const [from, to] of [[[-20, 190], [250, -20]], [[1940, 190], [1670, -20]]] as const) {
        line(context, terrain.timber, 54, [from, to]);
        line(context, alpha(terrain.plank, alphas.faded), 10, [[from[0], from[1] - 14], [to[0], to[1] - 14]]);
    }
    for (const [x, wide, high, tone] of [[330, 120, 74, terrain.sand], [430, 92, 52, terrain.lane], [1560, 110, 64, terrain.sand]] as const) {
        block(context, tone, x, 170 - high, wide, high, 5);
        block(context, alpha(terrain.sail, alphas.soft), x + wide / 2 - 9, 170 - high, 18, high, 0);
    }
    for (const [x, y, size] of [[566, 112, 26], [566, 150, 34]]) disc(context, terrain.lane, x, y, size);
    for (const side of [-19, 19]) disc(context, terrain.lane, 566 + side, 92, 11);
    for (const side of [-9, 9]) disc(context, colours.chrome, 566 + side, 108, 3.4);
    disc(context, terrain.sand, 566, 118, 10, 8);
    disc(context, colours.chrome, 566, 114, 4, 3);
    line(context, terrain.gold, 7, [[1150, 168], [1150, 148]]);
    ring(context, terrain.gold, 5, 1150, 108, 46);
    disc(context, terrain.shallows, 1150, 108, 38);
    for (const [x, y, wide, high] of [[1136, 96, 17, 13], [1164, 112, 12, 17], [1142, 130, 12, 7]]) disc(context, terrain.leaf, x, y, wide, high, 0.4);
    for (const [place, tone] of [terrain.tile, terrain.macaw, terrain.leaf, terrain.gold, "#7d608f"].entries()) block(context, tone, 690 + place * 23, 168 - 62 - (place % 3) * 9, 21, 80, 3);
};

const scatter = (context: Paint, colour: string, strength: number, random: Random, count: number, small: number, large: number, flat = 1) => {
    for (let each = 0; each < count; each++) {
        const size = between(random, small, large);
        disc(context, alpha(colour, strength), random() * boardWidth, between(random, table.y, 990), size, size * flat);
    }
};

const leafTree = (trunk: string, ...leaves: readonly string[]) => (context: Paint, x: number, y: number, size: number) => {
    const tone = leaves[Math.floor(luckAt(x, y)() * leaves.length)];
    shadow(context, x, y, 17 * size);
    block(context, trunk, x - 3 * size, y - 20 * size, 6 * size, 20 * size, 2);
    for (const [side, up, wide] of [[-10, 24, 12], [10, 25, 12], [0, 35, 14]]) disc(context, tone, x + side * size, y - up * size, wide * size, wide * 0.9 * size);
    disc(context, alpha("#ffffff", alphas.tint), x - 4 * size, y - 39 * size, 7 * size, 5 * size);
};

const cactus = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 13 * size);
    for (const corners of [[[0, 0], [0, -38]], [[0, -14], [-12, -16], [-12, -28]], [[0, -20], [11, -22], [11, -33]]] as const) line(context, "#4d7d4b", 9 * size, corners.map(([along, up]): Spot => [x + along * size, y + up * size]));
    disc(context, terrain.bloom, x, y - 43 * size, 4 * size, 3 * size);
};

const lolly = (context: Paint, x: number, y: number, size: number) => {
    const tone = ["#c0587a", "#4f9a94", "#b98a3c", "#7f63a8"][Math.floor(luckAt(x, y)() * 4)];
    shadow(context, x, y, 13 * size);
    line(context, terrain.sail, 4 * size, [[x, y], [x, y - 30 * size]]);
    disc(context, tone, x, y - 36 * size, 15 * size);
    ring(context, alpha("#ffffff", alphas.soft), 3 * size, x, y - 36 * size, 8 * size);
};

const lantern = (context: Paint, x: number, y: number, size: number) => {
    if (luckAt(x, y)() < 0.35) return lamp(context, x, y, 42);
    pine(context, x, y, size);
};

const boulder = (context: Paint, x: number, y: number, size: number) => {
    const wide = 17 * size;
    disc(context, "#33343f", x, y - 8, wide, wide * 0.6);
    disc(context, "#5f6172", x, y - 5, wide * 0.8, wide * 0.42);
};

const dome = (context: Paint, x: number, y: number, wide: number, wall: string, glow: string) => {
    shade(context, x, y, wide * 1.2, wide * 0.4, 0, 0.35);
    context.fillStyle = wall;
    context.beginPath();
    context.ellipse(x, y, wide, wide * 0.92, 0, Math.PI, Math.PI * 2);
    context.fill();
    block(context, wall, x - wide, y - 2, wide * 2, 8, 3);
    context.fillStyle = glow;
    context.beginPath();
    context.ellipse(x, y + 4, wide * 0.3, wide * 0.44, 0, Math.PI, Math.PI * 2);
    context.fill();
    line(context, alpha("#ffffff", alphas.faded), 5, [[x - wide * 0.6, y - wide * 0.34], [x - wide * 0.34, y - wide * 0.64]]);
};

const pyramid = (context: Paint, x: number, y: number, light: string, dark: string) => {
    shade(context, x + 16, y, 92, 24, 0, 0.35);
    shape(context, light, [[x, y - 96], [x + 14, y + 6], [x - 84, y]], 2);
    shape(context, dark, [[x, y - 96], [x + 80, y - 4], [x + 14, y + 6]], 2);
    for (const step of [0.35, 0.6, 0.82]) line(context, alpha(colours.chrome, alphas.tint), 3, [[x - 84 * step, y - 96 + 96 * step], [x + 14 * step, y - 96 + 102 * step], [x + 80 * step, y - 96 + 92 * step]]);
};

const lighthouse = (context: Paint, x: number, y: number) => {
    pool(context, terrain.sand, [[x - 62, y], [x - 30, y - 24], [x + 34, y - 22], [x + 62, y + 2], [x + 30, y + 22], [x - 34, y + 22]]);
    shape(context, terrain.plaster, [[x - 22, y], [x - 14, y - 100], [x + 14, y - 100], [x + 22, y]], 3);
    for (const [up, wide] of [[14, 42], [50, 37], [84, 32]]) block(context, terrain.tile, x - wide / 2, y - up - 12, wide, 17, 2);
    drawGlow(context, x, y - 112, 60, terrain.gold);
    block(context, terrain.gold, x - 11, y - 122, 22, 22, 4);
    shape(context, terrain.tile, [[x - 18, y - 120], [x, y - 140], [x + 18, y - 120]], 4);
};

const barn = (context: Paint, x: number, y: number) => {
    shade(context, x, y, 84, 26, 0, 0.35);
    block(context, terrain.tile, x - 56, y - 58, 112, 60, 3);
    shape(context, terrain.slate, [[x - 66, y - 54], [x - 44, y - 84], [x, y - 102], [x + 44, y - 84], [x + 66, y - 54]], 5);
    block(context, terrain.plaster, x - 22, y - 40, 44, 42, 3);
    for (const corners of [[[-18, -36], [18, -2]], [[18, -36], [-18, -2]]] as const) line(context, terrain.tile, 5, corners.map(([along, up]): Spot => [x + along, y + up]));
};

interface Land {
    ground: string;
    patches: readonly string[];
    flecks: readonly string[];
    water: readonly [bank: string, edge: string, middle: string] | null;
    hill: readonly string[];
    rock: readonly [string, string, string];
    walls: readonly string[];
    roofs: readonly string[];
    windows?: boolean;
    mark: (context: Paint, x: number, y: number) => void;
    tree: (context: Paint, x: number, y: number, size: number) => void;
}

const snowTones = ["#75859a", "#8595a6", "#97a6b5", "#aab7c3"];
export const lands: readonly Land[] = [
    { ground: "#35583c", patches: [terrain.leaf, terrain.grass], flecks: [terrain.tuft, terrain.crop], water: [terrain.sand, terrain.shoal, terrain.surf], hill: [terrain.frond, terrain.tuft, terrain.leaf, terrain.sand], rock: [terrain.crag, terrain.rock, terrain.moss], walls: [terrain.plaster, terrain.sail, terrain.sand], roofs: [terrain.tile, terrain.slate, terrain.thatch], mark: (context, x, y) => church(context, x, y + 34, 0.9, terrain.plaster, terrain.slate), tree: (context, x, y, size) => (luckAt(x, y)() < 0.55 ? oak : pine)(context, x, y, size) },
    { ground: "#68788b", patches: snowTones, flecks: ["#b4c1cd", "#6d7d90"], water: ["#95a5b5", "#6f9bb5", "#86b4c8"], hill: snowTones, rock: ["#5a6675", "#75828f", "#a9b6c2"], walls: ["#80583c", "#6f4c35"], roofs: ["#aebcc9", "#b9c5d0"], windows: true, mark: (context, x, y) => dome(context, x, y + 26, 52, "#b4c2ce", "#4a6076"), tree: (context, x, y, size) => pine(context, x, y, size, true) },
    { ground: "#786747", patches: ["#86734f", "#6c5c3f"], flecks: ["#97835c", "#5f5036"], water: ["#57794a", terrain.shoal, terrain.surf], hill: ["#6c5b3d", "#7d6a48", "#8d7954", "#9d8962"], rock: ["#7a5a36", "#94704a", "#a98556"], walls: ["#b39a70", "#a68a60"], roofs: ["#8f6f48", "#a3623e"], mark: (context, x, y) => pyramid(context, x, y + 42, "#b3935a", "#80623a"), tree: cactus },
    { ground: "#575629", patches: ["#6f5a2a", "#4b5a2e"], flecks: ["#a8622c", "#b08a34"], water: ["#6b5a36", terrain.shoal, terrain.surf], hill: ["#5f5228", "#7a5e2c", "#946a30", "#a87f3e"], rock: ["#4f4640", "#6a5d52", "#7d6a3c"], walls: [terrain.plaster, "#a58a68"], roofs: ["#7a3f30", "#5d4a40"], mark: barn, tree: leafTree("#5a4030", "#b0582c", "#b5852e", "#9c3f30") },
    { ground: "#285467", patches: ["#306275", "#234a5b"], flecks: ["#4f8796", "#2d6a80"], water: null, hill: [terrain.shoal, terrain.sand, "#5c8a52", "#6c9c5c"], rock: [terrain.crag, terrain.rock, terrain.moss], walls: [terrain.plaster, terrain.sail], roofs: [terrain.macaw, terrain.tile], mark: lighthouse, tree: (context, x, y, size) => { disc(context, terrain.sand, x, y, 24, 12); palm(context, x, y, size * 0.8); } },
    { ground: "#4b4d5d", patches: ["#555768", "#424452"], flecks: ["#6b6d7e", "#383a47"], water: null, hill: ["#3a3c49", "#595b6c", "#4b4d5c", "#3d3f4d"], rock: ["#3b3d4a", "#555767", "#6a6c7d"], walls: ["#8d97a8", "#a3acba"], roofs: ["#6f7a8e", "#b0763a"], windows: true, mark: (context, x, y) => dome(context, x, y + 24, 56, "#7f9ab0", "#c99a4a"), tree: boulder },
    { ground: "#28344c", patches: ["#2f3e58", "#222d43"], flecks: ["#465878", "#1d2739"], water: ["#34435c", "#2d5674", "#3d6f8e"], hill: ["#243149", "#2c3b56", "#354664", "#405372"], rock: ["#2c3547", "#3d475b", "#48556b"], walls: ["#65708a", "#7d758a"], roofs: ["#6a4658", "#46587c"], windows: true, mark: (context, x, y) => church(context, x, y + 34, 0.9, "#7a849c", "#46506e", true), tree: lantern },
    { ground: "#234a36", patches: ["#2b5c3c", "#1d4030"], flecks: ["#4b8a4c", "#8a5a8f"], water: ["#4e5a36", "#2d6a68", "#3f8a80"], hill: ["#1f4632", "#2d5f3d", "#3c7848", "#4f9054"], rock: ["#4a4f44", "#666b5a", "#3f6a42"], walls: ["#8a7350", "#77633f"], roofs: [terrain.thatch, "#6f6a3a"], mark: (context, x, y) => pyramid(context, x, y + 42, "#7d8468", "#565d48"), tree: (context, x, y, size) => jungleTree(context, x, y, size * 1.5) },
    { ground: "#6f5366", patches: ["#7c5e73", "#63495b"], flecks: ["#a98a9c", "#7a9c99"], water: ["#b09078", "#7a4a36", "#8f5a40"], hill: ["#82607a", "#94708a", "#a6829a", "#b898aa"], rock: ["#6a4232", "#845440", "#b88a9c"], walls: ["#9a6a44", "#8a5a3c"], roofs: ["#c9b0bc", "#6fa09c"], mark: (context, x, y) => dome(context, x, y + 24, 54, "#c48aa4", "#6a4232"), tree: lolly },
    { ground: "#4d6a35", patches: ["#59783b", "#446030"], flecks: ["#b0647c", "#b09a48"], water: ["#6a6a3c", terrain.shoal, terrain.surf], hill: ["#8a8a3c", "#5d8040", "#9a5a74", "#6c8f48"], rock: [terrain.crag, terrain.rock, terrain.moss], walls: [terrain.plaster, terrain.sail], roofs: [terrain.tile, "#6b7a58"], mark: barn, tree: leafTree("#6b4c38", "#b87590", "#c48ba2", "#a96680") },
];

const paintTable = (context: Paint, laid: Table) => {
    const track = trackOf(laid);
    const land = lands[laid.land];
    const random = seeded(laid.plan * 20 + laid.land * 2 + Number(laid.turned));
    paintAttic(context, random);
    const { x: left, y: top, width, height } = table;
    block(context, terrain.trunk, left - 12, top - 12, width + 24, height + 24, 46);
    block(context, terrain.plank, left - 6, top - 8, width + 12, height + 12, 42);
    block(context, land.ground, left + 6, top + 4, width - 12, height - 12, 34);
    context.save();
    context.beginPath();
    context.roundRect(left + 6, top + 4, width - 12, height - 12, 34);
    context.clip();
    context.shadowColor = "transparent";
    for (const tone of land.patches) scatter(context, tone, 0.2, random, 80 / land.patches.length, 40, 150, 0.32);
    for (const tone of land.flecks) scatter(context, tone, alphas.faded, random, 350, 1.5, 3.4);

    const ways = [track.first, ...track.ways.flat()];
    const rails = ways.flatMap((way) => way.spots);
    const taken: (Point & { size: number })[] = [];
    const isFree = (x: number, y: number, size: number) => turnedX(x, laid.turned) > 300 + size && turnedX(x, laid.turned) < 1480 - size && y > top + 40 + size * 0.8 && y < 975 - size * 0.6 && rails.every((spot) => Math.hypot(spot.x - x, (spot.y - y) * 1.15) > size + 34) && track.nodes.every((node) => apart(node, { x, y }) > size + 78) && taken.every((other) => apart(other, { x, y }) > size + other.size);
    const place = (size: number, tries: number, paint: (x: number, y: number) => void) => {
        for (let attempt = 0; attempt < tries; attempt++) {
            const [x, y] = [turnedX(between(random, 320, 1540), laid.turned), between(random, top + 40, 960)];
            if (!isFree(x, y, size)) continue;
            taken.push({ x, y, size });
            return paint(x, y);
        }
    };
    const { water } = land;
    if (water) place(104, 400, (x, y) => {
        pool(context, water[0], [[x - 130, y - 8], [x - 70, y - 66], [x + 60, y - 62], [x + 132, y - 4], [x + 64, y + 62], [x - 76, y + 60]]);
        pool(context, water[1], [[x - 116, y - 6], [x - 64, y - 56], [x + 54, y - 52], [x + 118, y - 2], [x + 58, y + 52], [x - 68, y + 50]]);
        pool(context, water[2], [[x - 88, y - 10], [x - 46, y - 40], [x + 44, y - 36], [x + 84, y - 4], [x + 38, y + 30], [x - 52, y + 30]]);
        for (const shine of [-40, -8]) line(context, alpha("#ffffff", alphas.faded), 7, [[x + shine - 14, y + 22], [x + shine + 26, y - 26]]);
    });
    for (let hill = 0; hill < 3; hill++) place(86, 260, (x, y) => {
        shade(context, x, y + 16, 108, 58, 0, 0.3);
        for (const [step, [drop, wide]] of [[14, 100], [0, 82], [-14, 58], [-28, 32]].entries()) pool(context, land.hill[step], [[x - wide, y + drop], [x - wide * 0.5, y + drop - wide * 0.5], [x + wide * 0.4, y + drop - wide * 0.56], [x + wide, y + drop], [x + wide * 0.5, y + drop + wide * 0.42], [x - wide * 0.6, y + drop + wide * 0.4]]);
    });
    place(70, 300, (x, y) => land.mark(context, x, y));
    for (let home = 0; home < 8; home++) place(46, 160, (x, y) => house(context, x, y + 24, 1.25, land.walls[home % land.walls.length], land.roofs[home % land.roofs.length], land.windows));
    const woods: Spot[] = [];
    for (let tree = 0; tree < 46; tree++) place(24, 60, (x, y) => void woods.push([x, y + 18]));
    for (const [x, y] of woods.sort((first, second) => first[1] - second[1])) land.tree(context, x, y, between(random, 0.75, 1));

    for (const way of ways) strokeWay(context, way, alpha(colours.chrome, alphas.tint), 62);
    for (const way of ways) strokeWay(context, way, terrain.lane, 50);
    for (const way of ways) for (let stone = 0; stone < way.length / 5; stone++) {
        const spot = spotOn(way, random() * way.length);
        const side = between(random, -22, 22);
        disc(context, alpha(random() < 0.5 ? terrain.sand : terrain.trunk, alphas.soft), spot.x - Math.sin(spot.turn) * side, spot.y + Math.cos(spot.turn) * side, between(random, 1.6, 3.2));
    }
    for (const way of ways) for (const { x, y, turn } of sleepersOf(way)) line(context, terrain.timber, 8, [[x + Math.sin(turn) * 18, y - Math.cos(turn) * 18], [x - Math.sin(turn) * 18, y + Math.cos(turn) * 18]]);
    for (const way of ways) drawRails(context, way, terrain.timber);

    drawMirrored(context, laid.turned, () => {
        for (const [row, sign] of laid.signs.entries()) {
            const y = rowY(row, laid.signs.length);
            block(context, terrain.rock, 1496, y + 30, 366, 17, 6);
            block(context, alpha(terrain.cap, alphas.soft), 1500, y + 30, 358, 5, 2);
            shade(context, 1780, y + 24, 104, 30, 0, 0.3);
            block(context, terrain.plaster, 1706, y - 34, 150, 66, 6);
            for (const along of [1722, 1822]) {
                block(context, terrain.sail, along - 3, y - 19, 26, 29, 5);
                block(context, terrain.water, along, y - 16, 20, 23, 3);
            }
            block(context, terrain.timber, 1764, y - 16, 34, 48, [14, 14, 0, 0]);
            shape(context, roofs[sign], [[1690, y - 28], [1716, y - 66], [1846, y - 66], [1872, y - 28]], 9);
            block(context, terrain.shadow, 1694, y - 36, 174, 8, 4);
            for (const post of [trackEnd + 10, trackEnd + 24]) block(context, terrain.tile, post, y - 18, 9, 36, 4);
            block(context, terrain.sail, trackEnd + 16, y - 24, 8, 48, 4);
        }

        const tunnel = track.nodes[0].y;
        shade(context, 130, tunnel + 10, 170, 150, 0, 0.3);
        for (const [grow, tone] of [[1, land.rock[0]], [0.84, land.rock[1]], [0.62, land.rock[2]]] as const) {
            const [x, y] = [(grow - 1) * 70, tunnel + (grow - 1) * 90];
            pool(context, tone, [[x - 60, y - 190 * grow], [x + 70, y - 196 * grow], [x + 190 * grow, y - 136 * grow], [x + 264 * grow, y - 60 * grow], [x + 262 * grow, y + 60 * grow], [x + 186 * grow, y + 140 * grow], [x + 70, y + 190 * grow], [x - 60, y + 190 * grow]]);
        }
        for (const [x, y, size] of [[186, tunnel - 92, 20], [148, tunnel + 112, 24], [60, tunnel + 158, 16], [206, tunnel + 78, 13]]) {
            disc(context, land.rock[0], x + 3, y + 4, size, size * 0.7);
            disc(context, land.rock[1], x, y, size * 0.86, size * 0.56, -0.2);
        }
        for (const [x, y, size] of [[54, tunnel - 92, 0.85], [112, tunnel - 112, 0.7], [92, tunnel + 138, 0.75]]) land.tree(context, x, y, size);
        block(context, terrain.slab, mouth - 44, tunnel - 62, 46, 124, 16);
        for (const stone of [-46, -23, 0, 23, 46]) line(context, terrain.shadow, 3, [[mouth - 44, tunnel + stone], [mouth + 2, tunnel + stone]]);
        block(context, "#120e0c", mouth - 30, tunnel - 32, 34, 64, 10);
    });
    context.restore();
    beam(context, terrain.cap, alphas.tint, [1404, 130], [900, 1000], 110, 620);
    vignette(context, 0.4);
};

const layoutOf = (laid: Table, track: Track): Layout => ({ turned: laid.turned, land: laid.land, signs: laid.signs, nodes: track.nodes, ways: [track.first, ...track.ways.flat()], rows: laid.signs.map((_, row) => rowY(row, laid.signs.length)) });

const drawTable = (context: Paint, view: SwitchTrackView, track: Track): boolean => {
    const luck = seeded(view.plan * 20 + view.land * 2 + Number(view.turned));
    if (!drawToyLayer(context, `switchTrack ${view.round % 2}`, `${view.plan} ${view.turned} ${view.land} ${view.signs.join("")}`, (toys) => layTrainTable(toys, layoutOf(view, track), tones, luck), { window: [900, 570, 580, 300], pool: [0, 0, 1, 0] })) return false;
    keepToys(context, carsOf(track, view.signs), carFiner);
    return true;
};

const drawToyRails = (context: Paint, laid: Table, track: Track, way: Way, strength: number) => {
    const [from, to] = [way.spots[0], way.spots[steps]];
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    context.globalAlpha = strength;
    drawToy(context, `rails ${laid.plan} ${laid.turned} ${track.ways.flat().indexOf(way)}`, middle.x, middle.y, [Math.abs(to.x - from.x) + 52, Math.abs(to.y - from.y) + 70], rails(way === track.first ? [{ x: from.x - 24 * Math.sign(to.x - from.x), y: from.y }, ...way.spots] : way.spots, middle), { floats: true });
    context.globalAlpha = 1;
};

const drawActive = (context: Paint, laid: Table, track: Track, bench: Bench, now: number) => {
    const on = [track.first];
    for (let node = 0; node < 4; node = on[on.length - 1].to) on.push(track.ways[node][turnAt(bench, node, now)]);
    if (hasToys()) {
        const strengthOf = (role: string, isOn: boolean) => glideOf(`rails ${laid.plan} ${laid.turned} ${role}`, isOn, now, pressFor);
        const lines = track.ways.flatMap((ways, node) => ways.map((way, side) => ({ way, strength: Math.max(strengthOf(`on ${node} ${side}`, on.includes(way)), alphas.faded * strengthOf(`set ${node} ${side}`, turnAt(bench, node, now) === side)) })));
        for (const { way, strength } of lines.sort((one, other) => one.strength - other.strength)) if (strength) drawToyRails(context, laid, track, way, strength);
        drawToyRails(context, laid, track, track.first, 1);
        return;
    }
    for (const [node, ways] of track.ways.entries()) drawRails(context, ways[turnAt(bench, node, now)], "#b9c4d0");
    for (const way of on) drawRails(context, way, "#ffffff");
};

const drawDial = (context: Paint, x: number, y: number, held: boolean, size: number) => drawToy(context, `dial ${held}`, x, y, [150, 140], dialToy(held), { size });
const [trainSign, tunnelSign] = [25, 34];

const leans = 0.62;
const drawSwitches = (context: Paint, track: Track, turned: boolean, trains: readonly Train[], bench: Bench, hovered: number, hover: number, now: number) => {
    for (const [node, { x, y }] of track.nodes.entries()) {
        const turn = turnAt(bench, node, now);
        const last = bench.flips.findLast((flip) => flip.node === node && flip.at <= now);
        const share = last ? ease((now - last.at) / pressFor) : 1;
        const aim = (turn ? 1 : -1) * leans * (2 * share - 1);
        const held = isHeld(track, trains, bench, node, now);
        const size = 1 + (node === hovered ? 0.06 * hover : 0) - 0.08 * (1 - share);
        if (hasToys()) {
            const [ahead, half] = [turned ? Math.PI : 0, turned ? -1 : 1];
            const near = ahead + (aim < 0 ? -leans : leans) * half;
            const red = glideOf(`switch ${bench.slot} ${node}`, held, now, pressFor);
            if (red < 1) drawDial(context, x, y + dialHigh * rise, false, size);
            context.globalAlpha = red;
            if (red) drawDial(context, x, y + dialHigh * rise, true, size);
            context.globalAlpha = 1;
            context.save();
            context.translate(x, y + dialHigh * rise);
            context.rotate(ahead + aim * half - near);
            drawToy(context, `arrow ${near.toFixed(2)}`, 0, 0, [104, 104], arrowToy(near), { size, floats: true, finer: 1.5 });
            context.restore();
            continue;
        }
        context.save();
        context.translate(x, y);
        context.scale(turned ? -size : size, size);
        drawShadowOf(context, depths.slight, () => context.arc(0, 0, dial, 0, Math.PI * 2));
        disc(context, domed(context, "#3d4b5c", 0, 0, dial), 0, 0, dial);
        ring(context, held ? colours.danger : "#f3d27a", strokes.ring, 0, 0, dial - 5);
        context.rotate(aim);
        line(context, "#ffffff", 12, [[-24, 0], [14, 0]]);
        shape(context, "#ffffff", [[8, -19], [33, 0], [8, 19]], 6);
        context.restore();
    }
};

const lit = (context: Paint, tone: string, x: number, y: number, width: number, height: number, radius: number) => {
    context.fillStyle = domed(context, tone, x + width / 2, y + height / 2, width * 0.6);
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
};

const carFiner = 1.25;
const facings = 60;
const facing = (Math.PI * 2) / facings;
const carBox: Box = [136, 110, 9, 16];
const carOf = (sign: number, engine: boolean, step: number): Wanted => ({ key: `${engine ? "engine" : "wagon"} ${sign} ${((step % facings) + facings) % facings}`, box: carBox, build: engine ? engineToy(tones[sign], step * facing) : wagonToy(sign, tones[sign], step * facing) });
const carsOf = (track: Track, signs: readonly number[]): Wanted[] => {
    const ways = [track.first, ...track.ways.flat()];
    const turns = new Set(ways.flatMap((way) => Array.from({ length: steps * 2 + 1 }, (_, place) => spotOn(way, (place / (steps * 2)) * way.length).turn / facing).flatMap((turn) => [Math.floor(turn), Math.ceil(turn)])));
    return signs.flatMap((sign) => [true, false].flatMap((engine) => [...turns].map((step) => carOf(sign, engine, step))));
};

const drawWagon = (context: Paint, { x, y, turn }: Point & { turn: number }, sign: number, engine: boolean) => {
    const tone = tones[sign];
    if (hasToys()) {
        const strength = context.globalAlpha;
        const under = Math.floor(turn / facing);
        const over = turn / facing - under;
        for (const [step, share] of [[under, 1], [under + 1, over]]) {
            if (share < 0.01) continue;
            const { key, box, build } = carOf(sign, engine, step);
            context.save();
            context.globalAlpha = strength * share;
            context.translate(x, y);
            context.rotate(turn - step * facing);
            drawToy(context, key, 0, 0, box, build, { finer: carFiner });
            context.restore();
        }
        return;
    }
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    if (engine) {
        block(context, "#2f3742", -32, -17, 62, 34, 9);
        lit(context, tone, -8, -13, 42, 26, 13);
        lit(context, tone, -32, -18, 26, 36, 8);
        block(context, alpha("#ffffff", alphas.soft), -27, -12, 8, 24, 4);
        disc(context, "#2f3742", 20, 0, 7);
        disc(context, "#12161c", 20, 0, 4);
        disc(context, "#ffe9a8", 35, -8, 3.6);
        disc(context, "#ffe9a8", 35, 8, 3.6);
    } else {
        block(context, "#2f3742", -22, -16, 44, 32, 8);
        lit(context, tone, -20, -14, 40, 28, 7);
        block(context, alpha("#22180f", 0.75), -15, -10, 30, 20, 5);
        for (const [along, side] of [[-9, -4], [0, 4], [9, -4], [-5, 5], [5, -3], [10, 5]]) disc(context, tone, along, side, 5);
    }
    context.restore();
};

const spotAlong = (legs: readonly Way[], far: number) => {
    let left = far;
    for (const way of legs) {
        if (left <= way.length) return spotOn(way, left);
        left -= way.length;
    }
    return spotOn(legs[legs.length - 1], Infinity);
};

const drawTrains = (context: Paint, track: Track, turned: boolean, trains: readonly Train[], bench: Bench, now: number) => {
    const running = trains.filter((train) => now >= train.at).map((train) => ({ train, ...routeOf(track, bench, train, now) }));
    const fade = (at: number, row: number | null) => (row === null ? 1 : 1 - ease((now - at - 250) / 400));
    const farOf = (train: Train, at: number) => ((Math.min(now, at) - train.at) / 1000) * train.speed;
    const { y: gate } = track.nodes[0];
    const clip = () => {
        context.beginPath();
        if (hasToys()) for (const [x, y] of [[mouth - 19, boardHeight], [mouth - 19, gate - 14], [mouth + 21, gate - 48], [mouth + 21, 0], [boardWidth, 0], [boardWidth, boardHeight]]) context.lineTo(turnedX(x, turned), y);
        else context.rect(turned ? 0 : mouth, 0, boardWidth - mouth, boardHeight);
        context.clip();
    };
    context.save();
    clip();
    for (const { train, legs, at, row } of running) {
        context.globalAlpha = fade(at, row);
        if (context.globalAlpha <= 0) continue;
        const far = farOf(train, row === null ? Infinity : at);
        if (!hasToys()) line(context, "#2f3742", 6, [0, ...carsBack].map((back): Spot => {
            const spot = spotAlong(legs, Math.max(0, far - 26 - back));
            return [spot.x, spot.y];
        }));
        for (const back of [...carsBack].reverse()) if (far - 26 - back > -20) drawWagon(context, spotAlong(legs, Math.max(0, far - 26 - back)), train.sign, false);
        drawWagon(context, spotAlong(legs, Math.max(0, far - 26)), train.sign, true);
    }
    if (hasToys()) {
        context.restore();
        const middle = turnedX(mouth - 6, turned);
        const gloom = context.createRadialGradient(middle, gate - 10, 14, middle, gate - 10, 62);
        gloom.addColorStop(0, "rgba(14, 10, 8, 0.75)");
        gloom.addColorStop(1, "rgba(14, 10, 8, 0)");
        context.fillStyle = gloom;
        context.beginPath();
        context.arc(middle, gate - 10, 62, 0, Math.PI * 2);
        context.fill();
        context.save();
        clip();
    }
    for (const { train, legs, at, row } of running) {
        context.globalAlpha = fade(at, row);
        if (context.globalAlpha <= 0) continue;
        const far = farOf(train, row === null ? Infinity : at);
        const puffEvery = 190;
        for (let puff = 0; puff < 5; puff++) {
            const age = (now % puffEvery) + puff * puffEvery;
            if (now - age < train.at || (row !== null && now - age > at)) continue;
            const { x, y } = spotAlong(legs, Math.max(0, farOf(train, now - age) - 8));
            if (hasToys()) {
                const strength = context.globalAlpha;
                context.globalAlpha = strength * 0.9 * Math.min(1, age / 90) * (1 - age / (5 * puffEvery));
                drawPuff(context, steam, Math.floor((now - age) / puffEvery), x + age * 0.02, y - 34 - age * 0.05, 12 + age * 0.036, (now - age) % 3);
                context.globalAlpha = strength;
                continue;
            }
            disc(context, alpha("#ffffff", 0.5 * (1 - age / (5 * puffEvery))), x + age * 0.01, y - age * 0.045, 6 + age * 0.014);
        }
        const { x, y } = spotAlong(legs, Math.max(0, far - 30));
        drawSign(context, train.sign, x, y - 50, trainSign);
    }
    context.restore();
    context.globalAlpha = 1;
};

const arrivalFor = 900;
const signAt = 1700;
const drawStations = (context: Paint, view: SwitchTrackView, track: Track, trains: readonly Train[], bench: Bench, now: number) => {
    const [signX, endX] = [turnedX(signAt, view.turned), turnedX(trackEnd, view.turned)];
    const told = (text: string, y: number, age: number, colour: string) => drawPop(context, text, turnedX(signAt + 24, view.turned), y - 62, (age / arrivalFor) * popFor, colour);
    for (const [row, sign] of view.signs.entries()) {
        const y = rowY(row, view.signs.length);
        const came = trains.map((train) => ({ train, ...routeOf(track, bench, train, now) })).filter((each) => each.row === row && now >= each.at && now < each.at + arrivalFor);
        const last = came.at(-1);
        const age = last ? now - last.at : Infinity;
        const right = last?.train.sign === sign;
        const hop = last && right ? Math.sin(Math.min(1, age / 420) * Math.PI) * 12 : 0;
        const shake = last && !right && age < 360 ? Math.sin(age / 22) * 6 * (1 - age / 360) : 0;
        if (!drawToy(context, `station ${sign}`, signX + shake, y + 30 - hop, [150, 150, 20], signToy(sign, tones[sign], 38, 40), { size: 1 + hop / 80 })) drawSign(context, sign, signX + shake, y - hop, 38 * (1 + hop / 80));
        if (!last) continue;
        if (right) {
            drawBurst(context, signX, y, 130, tones[sign], age / 800);
            const paid = bench.row > 0 && bench.row % bonusEvery === 0 && age > 160 ? 1 + bonus : 1;
            told(`+${paid}`, y, age, colours.warning);
        } else {
            dust(context, "#8b837b", endX, y, 46, age / 700);
            told("Wrong Station", y, age, colours.danger);
        }
    }
};

const drawTunnel = (context: Paint, view: SwitchTrackView, track: Track, bench: Bench, now: number) => {
    const { y } = track.nodes[0];
    const next = Object.values(view.trains).filter((train) => now >= train.at - shownAhead && now < train.at + 250).at(-1);
    const [signX, lampX] = [turnedX(hasToys() ? 91 : 106, view.turned), turnedX(hasToys() ? 145 : 160, view.turned)];
    if (!hasToys()) block(context, "#2f3742", turnedX(118, view.turned) - 58, y - 66, 116, 132, 26);
    for (let lamp = 0; lamp < bonusEvery; lamp++) {
        const lit = lamp < (bench.row % bonusEvery || (bench.row ? bonusEvery : 0));
        const lampY = y + (lamp - 2) * 22;
        if (lit) drawGlow(context, lampX, lampY, 20, colours.warning);
        if (drawToy(context, `bulb ${lit}`, lampX, lampY, [24, 24], bulbToy(lit), { floats: true, finer: 1.5 })) continue;
        disc(context, lit ? colours.warning : "#1b2027", lampX, lampY, 6.5);
    }
    if (!hasToys()) ring(context, alpha("#ffffff", alphas.tint), strokes.thin, signX, y, 34);
    if (!next) return;
    const shown = next.at - shownAhead;
    const size = bounceIn((now - shown) / 260) * (1 - ease((now - next.at) / 250));
    if (size > 0.02) drawSign(context, next.sign, signX, y, tunnelSign, size);
};

const drawAhead = (context: Paint, view: SwitchTrackView, now: number) => {
    const track = trackOf(view);
    drawTable(context, view, track);
    for (const way of [track.first, ...track.ways.flat()]) drawToyRails(context, view, track, way, 1);
    for (const turn of [0, 1]) {
        const bench: Bench = { slot: -1, base: [turn, turn, turn, turn], flips: [], heard: 0, row: turn * bonusEvery };
        drawSwitches(context, track, view.turned, [], bench, -1, 0, now);
        drawTunnel(context, view, track, bench, now);
        drawStations(context, view, track, [], bench, now);
    }
    drawDial(context, 0, 0, true, 1);
    for (const sign of view.signs) for (const radius of [trainSign, tunnelSign]) drawSign(context, sign, 0, 0, radius);
};

export default {
    id: "switchTrack",
    title: "Switch Track",
    rules: ["Click a switch to turn it", "Send each train to its own station"],
    blurb: "Send every train to its own station",
    track: "clockwork",
    mouse: "point",
    air: "glitter",
    luckySpots: () => [[620, 165], [1300, 165], [620, 935], [960, 935], [1300, 935]].map(([x, y]) => ({ x, y })),

    start: (slots, random, goAt): SwitchTrackGame => {
        const places = shuffle(random, [...lands.keys()]);
        const tables = stations.map((count, round) => ({ plan: pick(random, [...plans.keys()].filter((plan) => stationsOf(plan) === count)), land: places[round] }));
        const game: SwitchTrackGame = { slots, random, endsAt: goAt + length, laidAt: goAt, round: 1, order: tables, ...tables[0], turned: false, signs: [], next: tableOf(random, tables[0]), trains: [], benches: {}, arrived: {}, points: zeros(slots), longest: zeros(slots) };
        layTable(game, 1, goAt);
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        if (game.round < rounds && now >= game.laidAt + tableFor) {
            layTable(game, game.round + 1, game.laidAt + tableFor);
            effects.push({ kind: "sound", name: "spawn" });
        }
        const track = trackOf(game);
        for (const slot of game.slots) {
            const [bench, arrived] = [game.benches[slot], game.arrived[slot]];
            if (!bench) continue;
            for (const [index, train] of game.trains.entries()) {
                if (now < train.at || arrived.has(index)) continue;
                const { row, at } = routeOf(track, bench, train, now);
                if (row === null || now < at) continue;
                arrived.add(index);
                if (game.away?.has(slot)) continue;
                const right = game.signs[row] === train.sign;
                bench.row = right ? bench.row + 1 : 0;
                const paid = right ? 1 + (bench.row % bonusEvery ? 0 : bonus) : 0;
                game.points[slot] = (game.points[slot] ?? 0) + paid;
                game.longest[slot] = Math.max(game.longest[slot] ?? 0, bench.row);
                effects.push({ kind: "sound", name: !right ? "miss" : paid > 1 ? "perfect" : "ding", slot });
            }
            const oldest = Math.min(now, ...game.trains.filter((_, index) => !arrived.has(index)).map((train) => train.at)) - 1000;
            while (bench.flips.length && bench.flips[0].at < oldest) bench.base[bench.flips.shift()!.node] ^= 1;
        }
    },

    click: (game, slot, message, now, effects) => {
        const bench = game.benches[slot];
        if (!bench || !isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
        const seen = Math.round(now - message.lag);
        const track = trackOf(game);
        const node = switchAt(track, message);
        if (node < 0 || seen < game.laidAt || seen >= game.endsAt) return;
        game.benches[slot] = flipped(track, Object.values(liveIn(game, seen)), bench, node, seen);
        effects.push({ kind: "sound", name: game.benches[slot] === bench ? "bump" : "flip", slot });
    },

    view: (game, now) => ({ endsAt: game.endsAt, round: game.round, plan: game.plan, turned: game.turned, land: game.land, signs: game.signs, next: now >= game.laidAt + tableFor - laidBefore ? game.next : null, trains: liveIn(game, now), points: game.points }),

    secret: (game, slot) => {
        const [leader] = [...game.slots].sort((first, second) => (game.points[second] ?? 0) - (game.points[first] ?? 0));
        return (game.slots.includes(slot) ? game.benches[slot] : game.benches[leader]) ?? null;
    },

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, luck, secret }) => {
        if (!isBench(secret) || now >= view.endsAt) return null;
        const track = trackOf(view);
        const leadsTo = (way: Way, row: number): boolean => (way.to >= 4 ? way.to - 4 === row : track.ways[way.to].some((next) => leadsTo(next, row)));
        const coming = Object.entries(view.trains)
            .filter(([, train]) => now >= train.at - 500)
            .flatMap(([key, train]) => {
                const { passes, row, at } = routeOf(track, secret, train, now);
                return row === null ? [{ key, train, at, node: passes[passes.length - 1].node }] : [];
            })
            .sort((first, second) => first.at - second.at);
        for (const [place, { key, train, at, node }] of coming.entries()) {
            const sees = at - 900 - 900 * luck(`sees ${key} ${node}`) - 300 * luck("eyes");
            if (now < Math.max(sees, train.at + 250) || now < secret.heard + 200 || luck(`misses ${key} ${node}`) < 0.05 + 0.05 * luck("care")) continue;
            if (coming.slice(0, place).some((other) => other.node === node) || isHeld(track, Object.values(view.trains), secret, node, now)) continue;
            const want = track.ways[node].findIndex((way) => leadsTo(way, view.signs.indexOf(train.sign)));
            if (want < 0 || want === turnAt(secret, node, now)) continue;
            return { x: track.nodes[node].x + (luck(`x ${key} ${slot}`) - 0.5) * 50, y: track.nodes[node].y + (luck(`y ${key} ${slot}`) - 0.5) * 50, click: true };
        }
        return null;
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const track = trackOf(view);
        const playing = you !== undefined && view.points[you] !== undefined;
        const bench = benchOn(view, page) ?? { slot: -1, base: baseOf(view.signs), flips: [], heard: 0, row: 0 };
        const trains = Object.values(view.trains);
        const spot = playing ? page.positions?.[you] : undefined;
        const coming = view.next ? { ...view, ...view.next, round: view.round + 1 } : now < view.endsAt - length ? view : null;
        if (coming) layAhead(`switchTrack ${coming.round} ${view.endsAt}`, () => drawAhead(context, coming, now));
        if (!drawTable(context, view, track)) drawLayer(context, "switchTrack", `${view.plan} ${view.turned} ${view.land} ${view.signs.join("")}`, (layer) => paintTable(layer, view), 1.6);
        drawRound(context, view.round, rounds, hasToys());
        drawActive(context, view, track, bench, now);
        const under = spot && now < view.endsAt ? switchAt(track, spot) : -1;
        const hover = ease(shownFor("switchTrackHover", under < 0 ? null : under, now) / fadeFor);
        drawSwitches(context, track, view.turned, trains, bench, under, hover, now);
        drawTrains(context, track, view.turned, trains, bench, now);
        drawTunnel(context, view, track, bench, now);
        drawStations(context, view, track, trains, bench, now);
        if (!playing && bench.slot >= 0) drawFinds(context, [{ slot: bench.slot, text: page.players?.find((player) => player.slot === bench.slot)?.name }], boardWidth / 2, table.y + 24);
        if (spot) drawMarkers(context, [{ slot: you!, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Station Master",
        lines: ["Ran on time all day long", "Never lost a single parcel"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.longest[slot] ?? 0) >= 5).map((slot) => ({ slot, value: game.longest[slot], text: `${game.longest[slot]} in a Row` })),
    }),
} satisfies MiniGame<SwitchTrackGame, SwitchTrackView>;

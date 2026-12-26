import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point, Random, SomeSlots } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { apart, clamp } from "../Geometry.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, seeded, shuffle } from "../Random.ts";
import { answerFor, answerSlack, firstAfter, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { type Paint, type Spot, block, disc, flood, glint, line, pool, ring, shade, shape, smoke, vignette } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardWidth, cardsTop, colours, countText, depths, domed, drawFinds, drawJoined, drawLayer, drawNotice, drawPop, drawResultCards, drawRound, drawShadowOf, drawText, durationText, ease, fadeFor, glideOf, overLayer, pointerSize, pressFor, radii, roundTop, shownFor, sizes, strokes, tagHeight, terrain } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { buttonTones, calm, cottage, drawButton, layMat, layTable, stirSewing } from "../Toy/Places/Untangle.ts";
import { drawCord } from "../Toy/Sewing.ts";
import { drawToyLayer, layAhead } from "../Toy/Toys.ts";
import { places } from "./PipeRush.ts";
import { pointsOf } from "./QuickDraw.ts";

type Place = [x: number, y: number];
type Thread = [from: number, to: number];

export interface Net {
    round: number;
    at: number;
    until: number;
    weave: number;
    cloth: number;
    second: number;
    threads: Thread[];
    spots: Place[];
}

export interface Bench {
    spots: Place[];
    held: number;
    heard: number;
    refused: number;
}

export interface UntangleGame extends MiniGameState {
    random: Random;
    dealt: Dealt[];
    round: number;
    net: Net | null;
    loose: Place[];
    benches: { [slot: number]: Bench };
    times: BySlot;
    knots: BySlot;
    left: BySlot;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    fastest: SomeSlots;
}

type Cloth = Pick<Net, "weave" | "cloth">;

interface UntangleView {
    endsAt: number | null;
    round: number;
    net: Net | null;
    next: Cloth | null;
    loose: Place[] | null;
    times: BySlot;
    knots: BySlot;
    endedAt: number | null;
    points: BySlot;
}

export const plan = [
    { buttons: 5, least: 3, time: 10000 },
    { buttons: 6, least: 4, time: 12000 },
    { buttons: 6, least: 4, time: 14000 },
    { buttons: 7, least: 5, time: 15000 },
    { buttons: 7, least: 5, time: 17000 },
    { buttons: 8, least: 6, time: 18000 },
    { buttons: 8, least: 6, time: 19000 },
    { buttons: 9, least: 7, time: 20000 },
];
export const rounds = plan.length;
export const revealFor = 2800;
export const tailFor = 5000;
const loosenFor = 700;

export const radius = 32;
const reach = 42;
export const buttonGap = 76;
const touching = radius;
const mat = { left: 350, top: 176, right: 1570, bottom: 944 };
const inside = { left: mat.left + 46, top: mat.top + 46, right: mat.right - 46, bottom: mat.bottom - 46 };
const middle = { x: (mat.left + mat.right) / 2, y: (mat.top + mat.bottom) / 2 };
const hoopOf = { wide: 400, high: 300 };
export const cushionReach = 104;
const cushionRest = cushionReach + radius + 4;

interface Fields {
    hoop?: boolean;
    cushion?: boolean;
}

export const onMat = ({ hoop, cushion }: Fields, spot: Point): Place => {
    const [across, down] = [spot.x - middle.x, spot.y - middle.y];
    const far = hoop ? Math.max(1, Math.hypot(across / hoopOf.wide, down / hoopOf.high)) : cushion ? Math.min(1, Math.hypot(across, down) / cushionRest) : 1;
    return [Math.round(clamp(middle.x + (far && across / far), inside.left, inside.right)), Math.round(clamp(middle.y + (far ? down / far : -cushionRest), inside.top, inside.bottom))];
};
const isFree = (spots: readonly Place[], held: number, spot: Place) => spots.every((other, button) => button === held || apart(spotOf(other), spotOf(spot)) >= buttonGap);

const spotOf = ([x, y]: Place): Point => ({ x, y });
const sideOf = (from: Place, to: Place, spot: Place) => Math.sign((to[0] - from[0]) * (spot[1] - from[1]) - (to[1] - from[1]) * (spot[0] - from[0]));
const isOn = (from: Place, to: Place, spot: Place, far: number) => {
    const [across, down] = [to[0] - from[0], to[1] - from[1]];
    const along = clamp(((spot[0] - from[0]) * across + (spot[1] - from[1]) * down) / (across ** 2 + down ** 2), 0, 1);
    return (from[0] + across * along - spot[0]) ** 2 + (from[1] + down * along - spot[1]) ** 2 < far ** 2;
};

export const isTangled = (spots: readonly Place[], one: Thread, other: Thread, far = touching): boolean => {
    const [from, to, start, end] = [spots[one[0]], spots[one[1]], spots[other[0]], spots[other[1]]];
    const [startJoined, endJoined] = [start === from || start === to, end === from || end === to];
    if (!startJoined && !endJoined && sideOf(from, to, start) !== sideOf(from, to, end) && sideOf(start, end, from) !== sideOf(start, end, to)) return true;
    if ((!startJoined && isOn(from, to, start, far)) || (!endJoined && isOn(from, to, end, far))) return true;
    return (from !== start && from !== end && isOn(start, end, from, far)) || (to !== start && to !== end && isOn(start, end, to, far));
};

const isUnder = (spots: readonly Place[], [from, to]: Thread, far = cushionReach) => isOn(spots[from], spots[to], [middle.x, middle.y], far);

export const knotsOf = ({ weave, threads }: Pick<Net, "weave" | "threads">, spots: readonly Place[]): { count: number; tangled: Set<number> } => {
    const tangled = new Set<number>();
    let count = 0;
    for (const [one, thread] of threads.entries()) {
        if (weaves[weave].cushion && isUnder(spots, thread)) {
            count++;
            tangled.add(one);
        }
        for (let other = 0; other < one; other++) {
            if (!isTangled(spots, thread, threads[other])) continue;
            count++;
            tangled.add(one).add(other);
        }
    }
    return { count, tangled };
};

const isWhole = (threads: readonly Thread[], buttons: number, least: number) => {
    const found = new Set([0]);
    for (const button of found) for (const [from, to] of threads) if (from === button || to === button) found.add(from).add(to);
    const ends = threads.flat();
    return found.size === buttons && Array.from({ length: buttons }, (_, button) => ends.filter((end) => end === button).length).every((count) => count >= least);
};

const grown = (random: Random, buttons: number, wanted: number, least = 2, { hoop, cushion }: Fields = {}): Built | null => {
    const loose: Place[] = [];
    for (let tries = 0; tries < 400 && loose.length < buttons; tries++) {
        const spot = onMat({ hoop, cushion }, { x: between(random, inside.left, inside.right), y: between(random, inside.top, inside.bottom) });
        if (loose.every((other) => apart(spotOf(spot), spotOf(other)) > (hoop ? 136 : 168))) loose.push(spot);
    }
    if (loose.length < buttons) return null;
    const pairs = loose.flatMap((_, from) => Array.from({ length: from }, (_, to): Thread => [to, from]));
    const longOf = ([from, to]: Thread) => apart(spotOf(loose[from]), spotOf(loose[to]));
    let threads: Thread[] = [];
    for (const pair of pairs.sort((one, other) => longOf(one) - longOf(other))) if (longOf(pair) < 620 && !(cushion && isUnder(loose, pair, cushionReach + 10)) && threads.every((thread) => !isTangled(loose, pair, thread, radius + 10))) threads.push(pair);
    for (const thread of shuffle(random, threads)) {
        const rest = threads.filter((other) => other !== thread);
        if (threads.length > wanted && isWhole(rest, buttons, least)) threads = rest;
    }
    return threads.length === wanted && isWhole(threads, buttons, least) ? { loose, threads } : null;
};

const roundOf = (count: number, x = middle.x, wide = 470, high = 290): Place[] => Array.from({ length: count }, (_, seat) => [Math.round(x + Math.cos((seat * Math.PI * 2) / count - 1.5) * wide), Math.round(middle.y + Math.sin((seat * Math.PI * 2) / count - 1.5) * high)]);
const rowOf = (count: number, y: number): Place[] => Array.from({ length: count }, (_, seat) => [Math.round(500 + (seat * 920) / (count - 1)), y]);
const chain = (count: number, step = 1, first = 0): Thread[] => Array.from({ length: count - step }, (_, seat) => [first + seat, first + seat + step]);
const loop = (count: number, first = 0): Thread[] => [...chain(count, 1, first), [first, first + count - 1]];

interface Built {
    loose: Place[];
    threads: Thread[];
    second?: number;
}

export const weaves: (Fields & { name: string; sewn?: number; build: (random: Random, buttons: number) => Built | null })[] = [
    { name: "Loose Net", build: (random, buttons) => grown(random, buttons, Math.round(buttons * 1.35)) },
    { name: "Three Sewn Fast", sewn: 3, build: (random, buttons) => grown(random, buttons + 1, Math.round(buttons * 1.35) + 1) },
    {
        name: "Two Nets",
        build: (_, buttons) => {
            const [one, other] = [Math.ceil((buttons + 1) / 2), Math.floor((buttons + 1) / 2)];
            const chords = [...(one > 3 ? [[0, 2]] : []), ...(other > 3 ? [[one, one + 2]] : [])] as Thread[];
            return { loose: [...roundOf(one, 660, 220, 270), ...roundOf(other, 1260, 220, 270)], threads: [...loop(one), ...loop(other, one), ...chords], second: one };
        },
    },
    { name: "One Long Loop", build: (_, buttons) => ({ loose: roundOf(buttons + 2), threads: loop(buttons + 2) }) },
    {
        name: "The Wheel",
        build: (_, buttons) => {
            const rim = Math.min(buttons - 1, 7);
            return { loose: [[middle.x, middle.y], ...roundOf(rim)], threads: [...loop(rim, 1), ...Array.from({ length: rim }, (_, spoke): Thread => [0, spoke + 1])] };
        },
    },
    {
        name: "The Ladder",
        build: (_, buttons) => {
            const side = Math.ceil(buttons / 2);
            return { loose: [...rowOf(side, 400), ...rowOf(side, 720)], threads: [...chain(side), ...chain(side, 1, side), ...Array.from({ length: side }, (_, rung): Thread => [rung, rung + side])] };
        },
    },
    { name: "No Loops", build: (random, buttons) => grown(random, buttons + 2, buttons + 1, 1) },
    { name: "Small Hoop", hoop: true, build: (random, buttons) => grown(random, Math.min(buttons, 9), Math.round(Math.min(buttons, 9) * 1.35), 2, { hoop: true }) },
    {
        name: "The Bridge",
        build: (_, buttons) => {
            const count = Math.min(buttons, 8);
            return { loose: rowOf(count, 0).map(([x], seat) => [x, seat % 2 ? 720 : 400]), threads: [...chain(count), ...chain(count, 2)] };
        },
    },
    {
        name: "The Clover",
        build: (_, buttons) => {
            const petals = [0, 1, 2].map((petal) => Math.max(2, Math.floor((buttons + petal) / 3)));
            const firsts = petals.map((_, petal) => 1 + petals.slice(0, petal).reduce((sum, size) => sum + size, 0));
            return {
                loose: [[middle.x, middle.y], ...petals.flatMap((size, petal) => Array.from({ length: size }, (_, leaf): Place => [Math.round(middle.x + Math.cos(petal * 2.094 - 1.57 + (leaf / (size - 1) - 0.5) * 1.5) * 470), Math.round(middle.y + Math.sin(petal * 2.094 - 1.57 + (leaf / (size - 1) - 0.5) * 1.5) * 290)]))],
                threads: petals.flatMap((size, petal): Thread[] => [[0, firsts[petal]], ...chain(size, 1, firsts[petal]), [0, firsts[petal] + size - 1]]),
            };
        },
    },
    { name: "Round the Cushion", cushion: true, build: (random, buttons) => grown(random, buttons, Math.floor(buttons * 1.25), 2, { cushion: true }) },
    {
        name: "The Sun",
        build: (_, buttons) => {
            const ring = Math.max(3, Math.ceil(buttons / 2));
            const rays = Math.max(3, buttons - ring);
            return { loose: [...roundOf(ring, middle.x, 240, 150), ...roundOf(ring).slice(0, rays)], threads: [...loop(ring), ...Array.from({ length: rays }, (_, ray): Thread => [ray, ring + ray])] };
        },
    },
    {
        name: "The Pyramid",
        build: (_, buttons) => {
            const rows = buttons < 7 ? [1, 2, 3] : buttons < 8 ? [3, 4] : [2, 3, 4];
            const firsts = rows.map((_, row) => rows.slice(0, row).reduce((sum, size) => sum + size, 0));
            return {
                loose: rows.flatMap((size, row) => Array.from({ length: size }, (_, seat): Place => [Math.round(middle.x + (seat - (size - 1) / 2) * 250), Math.round(middle.y + (row - (rows.length - 1) / 2) * 250)])),
                threads: [...rows.slice(1).flatMap((_, row) => Array.from({ length: rows[row] * 2 }, (_, leg): Thread => [firsts[row] + (leg >> 1), firsts[row + 1] + ((leg + 1) >> 1)])), ...chain(rows.at(-1)!, 1, firsts.at(-1))],
            };
        },
    },
    {
        name: "The Web",
        build: (_, buttons) => {
            const inner = Math.max(3, buttons >> 1);
            const outer = Math.max(inner, buttons - inner);
            return { loose: [...roundOf(inner, middle.x, 200, 125), ...roundOf(outer)], threads: [...loop(inner), ...loop(outer, inner), ...Array.from({ length: inner }, (_, spoke): Thread => [spoke, inner + Math.round((spoke * outer) / inner)])] };
        },
    },
];

const share = (seat: number, count: number) => seat / Math.max(1, count - 1);
export const starts: { name: string; seat: (seat: number, count: number) => Spot }[] = [
    { name: "Ring", seat: (seat, count) => [Math.cos((seat * Math.PI * 2) / count), Math.sin((seat * Math.PI * 2) / count)] },
    { name: "Star", seat: (seat, count) => [Math.cos((seat * Math.PI * 2) / count - 1.57) * (seat % 2 ? 0.46 : 1), Math.sin((seat * Math.PI * 2) / count - 1.57) * (seat % 2 ? 0.46 : 1)] },
    {
        name: "Grid",
        seat: (seat, count) => {
            const wide = Math.ceil(Math.sqrt(count * 1.3));
            return [share(seat % wide, wide) * 1.8 - 0.9, share(Math.floor(seat / wide), Math.ceil(count / wide)) * 1.8 - 0.9];
        },
    },
    { name: "Two Rows", seat: (seat, count) => [share(seat >> 1, Math.ceil(count / 2)) * 2 - 1, seat % 2 ? 0.62 : -0.62] },
    { name: "Cross", seat: (seat) => [(seat % 2 ? 1 : -1) * (1 - (seat >> 2) * 0.32), (seat % 4 > 1 ? 1 : -1) * (1 - (seat >> 2) * 0.32)] },
    { name: "Arch", seat: (seat, count) => [-Math.cos(share(seat, count) * Math.PI), 0.85 - Math.sin(share(seat, count) * Math.PI) * 1.7] },
    { name: "Wave", seat: (seat, count) => [share(seat, count) * 2 - 1, Math.sin(share(seat, count) * Math.PI * 3) * 0.85] },
    { name: "Spiral", seat: (seat, count) => [Math.cos(share(seat, count) * 10) * (0.3 + 0.7 * share(seat, count)), Math.sin(share(seat, count) * 10) * (0.3 + 0.7 * share(seat, count))] },
    {
        name: "Triangle",
        seat: (seat, count) => {
            const corners: Spot[] = [[0, -1], [1, 0.95], [-1, 0.95]];
            const side = (seat * 3) / count;
            const [from, to, along] = [corners[Math.floor(side)], corners[(Math.floor(side) + 1) % 3], side % 1];
            return [from[0] + (to[0] - from[0]) * along, from[1] + (to[1] - from[1]) * along];
        },
    },
    {
        name: "Heart",
        seat: (seat, count) => {
            const turn = ((seat + (count % 2)) * Math.PI * 2) / (count + (count % 2));
            return [Math.sin(turn) ** 3, (-13 * Math.cos(turn) + 5 * Math.cos(turn * 2) + 2 * Math.cos(turn * 3) + Math.cos(turn * 4)) / 16];
        },
    },
];

interface Dealt {
    weave: number;
    start: number;
    cloth: number;
}
export const dealOf = (random: Random): Dealt[] => {
    const [weave, start, cloth] = [weaves, starts, cloths].map((list) => shuffle(random, [...list.keys()]));
    return plan.map((_, round) => ({ weave: weave[round], start: start[round], cloth: cloth[round] }));
};

export const netOf = (random: Random, round: number, at: number, { weave, start: first, cloth }: Dealt): { net: Net; loose: Place[] } => {
    const { buttons, least, time } = plan[round - 1];
    const { sewn = 0, hoop, cushion, build } = weaves[weave];
    const [wide, high] = hoop ? [330, 250] : [500, 300];
    for (let deals = 0; ; deals++) {
        const built = build(random, buttons);
        if (!built) continue;
        const start = (first + (deals >> 3)) % starts.length;
        const { loose, threads, second } = built;
        const seats = loose.length - sewn;
        const [flipX, flipY] = [random() < 0.5 ? -1 : 1, start === 1 || start === 2 || start === 3 ? (random() < 0.5 ? -1 : 1) : 1];
        let best: { spots: Place[]; off: number } | null = null;
        for (let tries = 0; tries < 16; tries++) {
            const order = shuffle(random, [...Array(seats).keys()]);
            const spots = loose.map((spot, button): Place => {
                if (button < sewn) return spot;
                const [x, y] = starts[start].seat(order[button - sewn], seats);
                return onMat({ hoop, cushion }, { x: middle.x + x * flipX * wide + between(random, -15, 15), y: middle.y + y * flipY * high + between(random, -15, 15) });
            });
            if (spots.some((spot, button) => !isFree(spots, button, spot))) continue;
            const crossed: number[][] = threads.flatMap((one, place) => [...(cushion && isUnder(spots, one) ? [one] : []), ...threads.slice(0, place).flatMap((other) => (isTangled(spots, one, other) ? [[...one, ...other]] : []))]);
            const off = Math.abs(crossed.length - least * 1.6);
            if (crossed.length < least || (best && off >= best.off) || spots.some((_, button) => crossed.every((ends) => ends.includes(button)))) continue;
            best = { spots, off };
        }
        if (best) return { net: { round, at, until: at + time, weave, cloth, second: second ?? loose.length, threads, spots: best.spots }, loose };
    }
};

export const buttonAt = (spots: readonly Place[], spot: Point): number => {
    const fars = spots.map((place) => apart(spotOf(place), spot));
    const nearest = fars.indexOf(Math.min(...fars));
    return fars[nearest] <= reach ? nearest : -1;
};

export const pressed = (net: Net, bench: Bench, point: Point, at: number): Bench => {
    const { spots, held } = bench;
    const { sewn = 0 } = weaves[net.weave];
    if (held < 0) {
        const button = buttonAt(spots, point);
        return button >= 0 && button < sewn ? { ...bench, heard: at, refused: at } : { ...bench, heard: at, held: button };
    }
    const spot = onMat(weaves[net.weave], point);
    if (!isFree(spots, held, spot)) return { ...bench, heard: at, refused: at };
    return { ...bench, heard: at, held: -1, spots: spots.map((other, button) => (button === held ? spot : other)) };
};

const lastAt = (net: Net, times: BySlot): number => Math.min(net.at + (Object.values(times).sort((first, second) => first - second)[places - 1] ?? Infinity) + tailFor, net.until);
const worthOf = (times: BySlot, slot: number) => (slot in times ? 1 + pointsOf(times, slot) : 0);

const startRound = (game: UntangleGame, effects: Effect[]) => {
    game.round += 1;
    const { net, loose } = netOf(game.random, game.round, game.nextAt, game.dealt[game.round - 1]);
    const { count } = knotsOf(net, net.spots);
    Object.assign(game, { net, loose, benches: {}, times: {}, knots: Object.fromEntries(game.slots.map((slot) => [slot, count])), endedAt: null });
    effects.push({ kind: "note", text: `Started Round ${game.round}, ${weaves[net.weave].name} With ${count} Crossings` });
};

const settle = (game: UntangleGame, now: number, effects: Effect[]) => {
    for (const slot of game.slots) {
        const time = game.times[slot];
        game.left[slot] = (game.left[slot] ?? 0) + (game.knots[slot] ?? 0);
        if (time === undefined) continue;
        game.points[slot] = (game.points[slot] ?? 0) + worthOf(game.times, slot);
        game.fastest[slot] = Math.min(game.fastest[slot] ?? Infinity, time);
    }
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + revealFor;
    effects.push({ kind: "sound", name: "award" }, { kind: "note", text: `Finished Round ${game.round}, ${Object.keys(game.times).length} Untangled` });
};

const isBench = (value: unknown): value is Bench => typeof value === "object" && value !== null && "spots" in value && Array.isArray(value.spots) && "held" in value && typeof value.held === "number" && "heard" in value && typeof value.heard === "number";
const benchOf = (game: UntangleGame, slot: number): Bench => game.benches[slot] ?? { spots: game.net?.spots ?? [], held: -1, heard: 0, refused: 0 };

let taps: { key: string; last: number; list: { point: Point; at: number }[] } = { key: "", last: 0, list: [] };
export const benchOn = (view: UntangleView, net: Net, { you, now, secret, clickedAt, pointer }: Pick<DrawPage, "you" | "now" | "secret" | "clickedAt" | "pointer">): Bench => {
    const said = isBench(secret) && secret.spots.length === net.spots.length ? secret : { spots: net.spots, held: -1, heard: 0, refused: 0 };
    const key = `${you} ${net.at}`;
    if (taps.key !== key) taps = { key, last: 0, list: [] };
    taps.list = taps.list.filter((tap) => tap.at > said.heard + answerSlack && now - tap.at < answerFor);
    const bench = taps.list.reduce((sum, tap) => pressed(net, sum, tap.point, tap.at), said);
    if (!pointer || clickedAt === undefined || clickedAt === taps.last || clickedAt < net.at || clickedAt >= net.until || view.endedAt !== null || (you ?? -1) in view.times) return bench;
    taps.last = clickedAt;
    if (clickedAt <= said.heard + answerSlack) return bench;
    if (bench.held < 0 && !knotsOf(net, bench.spots).count) return bench;
    const tap = { point: { ...pointer }, at: Math.round(clickedAt) };
    taps.list.push(tap);
    return pressed(net, bench, tap.point, tap.at);
};

const table = { plank: "#6b4d36", seam: "#48321f", pale: "#7f5e43" };
const tones = [terrain.plaster, terrain.slate, terrain.tile, terrain.moss, terrain.sand, terrain.bloom, terrain.macaw];

const paintBall = (context: Paint, colour: string, x: number, y: number, size: number) => {
    shade(context, x, y + size * 0.1, size * 1.12, size * 1.08, 0, 0.35);
    disc(context, domed(context, colour, x, y, size), x, y, size);
    context.save();
    context.beginPath();
    context.arc(x, y, size, 0, Math.PI * 2);
    context.clip();
    for (const [turn, tone] of [[0.5, "#ffffff"], [2.1, "#ffffff"], [3.6, colours.chrome]] as const)
        for (let strand = -2; strand <= 2; strand++) {
            const [aside, down] = [Math.cos(turn) * strand * size * 0.2, Math.sin(turn) * strand * size * 0.2];
            context.strokeStyle = alpha(tone, 0.24);
            context.lineWidth = size * 0.07;
            context.beginPath();
            context.ellipse(x + aside, y + down, size * 1.02, size * 0.44, turn + Math.PI / 2, 0, Math.PI);
            context.stroke();
        }
    context.restore();
};

const paintBasket = (context: Paint, x: number, y: number) => {
    shade(context, x, y + 12, 176, 164, 0, 0.45);
    disc(context, terrain.timber, x, y, 158, 148);
    for (let weave = 0; weave < 40; weave++) {
        const angle = (weave * Math.PI) / 20;
        disc(context, weave % 2 ? terrain.plank : terrain.thatch, x + Math.cos(angle) * 144, y + Math.sin(angle) * 134, 15, 10, angle + Math.PI / 2);
    }
    disc(context, colours.chrome, x, y, 126, 116);
    for (const [colour, aside, down, size] of [[terrain.slate, -58, -44, 54], [terrain.moss, 52, -54, 56], [terrain.tile, 64, 46, 54], [terrain.sand, -50, 52, 58], [terrain.bloom, 2, 0, 56]] as const) paintBall(context, colour, x + aside, y + down, size);
    for (const turn of [0.6, 0.86]) {
        line(context, terrain.drift, 7, [[x - 12, y + 6], [x - 12 + Math.cos(turn - 2.2) * 156, y + 6 + Math.sin(turn - 2.2) * 156]]);
        disc(context, terrain.gold, x - 12 + Math.cos(turn - 2.2) * 160, y + 6 + Math.sin(turn - 2.2) * 160, 11);
    }
};

const paintScissors = (context: Paint, x: number, y: number, turn: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    for (const side of [-1, 1]) {
        shape(context, side < 0 ? terrain.capShade : terrain.drift, [[side * 4, 12], [side * 22, -120], [side * 16, -136], [side * -4, -14]], 9);
        line(context, terrain.tile, 15, [[side * -2, 10], [side * -18, 44], [side * -26, 58]]);
        ring(context, terrain.tile, 14, side * -32, 88, 22, 33, side * 0.3);
    }
    disc(context, terrain.gold, 0, 0, 9);
    disc(context, terrain.timber, 0, 0, 3.5);
    context.restore();
};

const paintCushion = (context: Paint, x: number, y: number) => {
    const random = seeded(12);
    shade(context, x, y + 8, 92, 88, 0, 0.42);
    pool(context, terrain.tile, Array.from({ length: 12 }, (_, petal): Spot => [x + Math.cos((petal * Math.PI) / 6) * (petal % 2 ? 98 : 84), y + Math.sin((petal * Math.PI) / 6) * (petal % 2 ? 92 : 80)]));
    for (let seam = 0; seam < 6; seam++) line(context, terrain.shadow, 4, [[x, y], [x + Math.cos((seam * Math.PI) / 3 + 0.26) * 78, y + Math.sin((seam * Math.PI) / 3 + 0.26) * 72]]);
    disc(context, terrain.moss, x, y, 17);
    for (let pin = 0; pin < 11; pin++) {
        const [angle, far] = [pin * 0.571 + random() * 0.3, between(random, 34, 70)];
        const [pinX, pinY] = [x + Math.cos(angle) * far, y + Math.sin(angle) * far];
        line(context, terrain.cap, 2.5, [[pinX, pinY], [pinX + 7, pinY - 17]]);
        disc(context, [terrain.sail, terrain.gold, terrain.macaw, terrain.bloom][pin % 4], pinX + 8, pinY - 20, 6.5);
    }
};

const cup = { x: 1742, y: 196 };
const paintTea = (context: Paint) => {
    const { x, y } = cup;
    shade(context, x, y + 8, 106, 102, 0, 0.4);
    disc(context, terrain.plaster, x, y, 98, 94);
    ring(context, terrain.macaw, 4, x, y, 84, 80);
    disc(context, terrain.sail, x, y, 66, 63);
    ring(context, terrain.sail, 13, x + 68, y + 20, 21, 17, 0.4);
    disc(context, terrain.sail, x, y, 62, 59);
    disc(context, terrain.trunk, x, y, 51, 48);
    disc(context, alpha(terrain.lava, 0.5), x - 8, y - 8, 36, 32);
    disc(context, alpha("#ffffff", 0.3), x - 22, y - 22, 13, 7, -0.6);
    line(context, terrain.capShade, 8, [[x - 92, y + 78], [x - 40, y + 94], [x + 12, y + 96]]);
    disc(context, terrain.cap, x - 98, y + 74, 20, 12, 0.5);
};

const cloths: { tone: string; mark: string; weft: (context: Paint, mark: string) => void }[] = [
    {
        tone: "#173a42",
        mark: terrain.cascade,
        weft: (context, mark) => {
            for (let x = mat.left + 46; x < mat.right - 20; x += 47) line(context, alpha(mark, (x - mat.left - 46) % 235 ? 0.1 : 0.24), 2, [[x, mat.top + 22], [x, mat.bottom - 22]]);
            for (let y = mat.top + 46; y < mat.bottom - 20; y += 47) line(context, alpha(mark, (y - mat.top - 46) % 235 ? 0.1 : 0.24), 2, [[mat.left + 22, y], [mat.right - 22, y]]);
        },
    },
    {
        tone: "#37283a",
        mark: terrain.bloom,
        weft: (context, mark) => {
            for (let x = mat.left + 10; x < mat.right; x += 120) block(context, alpha(mark, 0.07), x, mat.top, 60, mat.bottom - mat.top, 0);
            for (let y = mat.top - 6; y < mat.bottom; y += 120) block(context, alpha(mark, 0.07), mat.left, y, mat.right - mat.left, 60, 0);
        },
    },
    {
        tone: "#1d2a42",
        mark: terrain.sail,
        weft: (context, mark) => {
            for (let row = 0; row < 13; row++) for (let dot = 0; dot < 20 - (row % 2); dot++) disc(context, alpha(mark, 0.13), mat.left + 38 + dot * 60 + (row % 2) * 30, mat.top + 36 + row * 58, 9);
        },
    },
    {
        tone: "#2b3a22",
        mark: terrain.sand,
        weft: (context, mark) => {
            for (let x = mat.left - 780; x < mat.right; x += 84) line(context, alpha(mark, (x - mat.left) % 168 ? 0.05 : 0.11), 30, [[x, mat.bottom + 20], [x + 808, mat.top - 20]]);
        },
    },
    {
        tone: "#47301f",
        mark: terrain.thatch,
        weft: (context, mark) => {
            context.setLineDash([12, 10]);
            for (let x = mat.left - 840; x < mat.right + 840; x += 140) for (const way of [0, 1]) line(context, alpha(mark, 0.2), 3, [[x + way * 768, mat.bottom], [x + (1 - way) * 768, mat.top]]);
            context.setLineDash([]);
        },
    },
    {
        tone: "#34353d",
        mark: terrain.cap,
        weft: (context, mark) => {
            for (let y = mat.top + 48; y < mat.bottom - 30; y += 56) line(context, alpha(mark, 0.1), 7, Array.from({ length: 42 }, (_, step): Spot => [mat.left - 10 + step * 31, y + (step % 2 ? 11 : -11)]));
        },
    },
    {
        tone: "#3d242a",
        mark: terrain.plaster,
        weft: (context, mark) => {
            for (let row = 0; row < 7; row++)
                for (let flower = 0; flower < 9; flower++) {
                    const [x, y] = [mat.left + 60 + flower * 128 + (row % 2) * 64, mat.top + 54 + row * 110];
                    for (let petal = 0; petal < 5; petal++) disc(context, alpha(mark, 0.1), x + Math.cos(petal * 1.257) * 14, y + Math.sin(petal * 1.257) * 14, 10);
                }
        },
    },
    {
        tone: "#40371a",
        mark: terrain.gold,
        weft: (context, mark) => {
            for (let row = 0; row < 12; row++)
                for (let cross = 0; cross < 15; cross++) {
                    const [x, y] = [mat.left + 56 + cross * 80 + (row % 2) * 40, mat.top + 48 + row * 62];
                    for (const side of [-1, 1]) line(context, alpha(mark, 0.15), 5, [[x - 11, y - side * 11], [x + 11, y + side * 11]]);
                }
        },
    },
    {
        tone: "#302a52",
        mark: terrain.macaw,
        weft: (context, mark) => {
            for (let row = 0; row < 14; row++)
                for (let scale = 0; scale < 16 + (row % 2); scale++) {
                    const [x, y] = [mat.left + 40 + scale * 76 - (row % 2) * 38, mat.top + 10 + row * 54];
                    line(context, alpha(mark, 0.13), 5, Array.from({ length: 9 }, (_, step): Spot => [x - Math.cos((step * Math.PI) / 8) * 36, y + Math.sin((step * Math.PI) / 8) * 42]));
                }
        },
    },
];

const paintCloth = (context: Paint, cloth: number, { hoop, cushion }: Fields) => {
    const { tone, mark, weft } = cloths[cloth];
    const { left, top, right, bottom } = mat;
    const [wide, high] = [right - left, bottom - top];
    drawShadowOf(context, depths.panel, () => context.roundRect(left, top, wide, high, radii.panel));
    block(context, tone, left, top, wide, high, radii.panel);
    context.save();
    context.beginPath();
    context.roundRect(left, top, wide, high, radii.panel);
    context.clip();
    weft(context, mark);
    context.strokeStyle = alpha(mark, 0.5);
    context.lineWidth = 4;
    context.setLineDash([18, 12]);
    context.beginPath();
    context.roundRect(left + 14, top + 14, wide - 28, high - 28, radii.inner);
    context.stroke();
    context.setLineDash([]);
    if (hoop) {
        const { x, y } = middle;
        context.beginPath();
        context.rect(left, top, wide, high);
        context.ellipse(x, y, hoopOf.wide + 52, hoopOf.high + 52, 0, 0, Math.PI * 2);
        context.fillStyle = alpha(colours.chrome, 0.5);
        context.fill("evenodd");
    }
    context.restore();
    if (cushion) {
        disc(context, alpha(terrain.sand, 0.5), middle.x, middle.y, cushionReach);
        paintCushion(context, middle.x, middle.y);
    }
    if (!hoop) return;
    const { x, y } = middle;
    for (const [tone, width, out] of [[terrain.timber, 26, 58], [terrain.plank, 16, 58], [terrain.thatch, 4, 54]] as const) ring(context, tone, width, x, y, hoopOf.wide + out, hoopOf.high + out);
    block(context, terrain.gold, x - 26, y - hoopOf.high - 84, 52, 22, 8);
    disc(context, terrain.gold, x + 36, y - hoopOf.high - 73, 15);
};

const paintTable = (context: Paint, cloth: number, fields: Fields) => {
    const random = seeded(37);
    flood(context, table.plank);
    for (let row = 0; row < 8; row++) {
        block(context, alpha(row % 2 ? table.pale : table.seam, between(random, 0.2, 0.5)), 0, row * 138, boardWidth, 138, 0);
        for (let grain = 0; grain < 15; grain++) {
            const [x, y, long] = [random() * boardWidth, row * 138 + between(random, 12, 126), between(random, 160, 620)];
            line(context, alpha(random() < 0.6 ? table.seam : "#a07c58", between(random, 0.14, 0.32)), between(random, 1.4, 3.4), [[x - long / 2, y], [x - long / 6, y + between(random, -7, 7)], [x + long / 6, y + between(random, -7, 7)], [x + long / 2, y]]);
        }
        block(context, alpha(table.seam, 0.8), 0, row * 138 - 2, boardWidth, 4, 0);
    }
    context.save();
    context.transform(1, 0, -0.42, 1, 0, 0);
    for (const [x, y, wide, high] of [[120, -40, 250, 330], [400, -40, 250, 330], [120, 320, 250, 330], [400, 320, 250, 330], [1900, -40, 230, 330], [1900, 320, 230, 330]]) for (const spread of [22, 10, 0]) block(context, alpha(colours.warning, 0.055), x - spread, y - spread, wide + spread * 2, high + spread * 2, 22);
    context.restore();
    paintCloth(context, cloth, fields);
    paintBasket(context, 168, 880);
    paintScissors(context, 190, 584, 0.62);
    paintCushion(context, 1724, 636);
    paintTea(context);
    for (const [x, y, tone] of [[92, 200, 0], [150, 160, 4], [216, 206, 5], [1606, 516, 3], [1610, 122, 2]] as const) paintButton(context, x, y, tones[tone], 22, x);
    for (const [x, y, colour] of [[304, 676, terrain.moss], [66, 470, terrain.macaw]] as const) {
        shade(context, x, y + 4, 36, 46, 0, 0.4);
        block(context, terrain.plank, x - 28, y - 42, 56, 14, 7);
        block(context, terrain.plank, x - 28, y + 28, 56, 14, 7);
        block(context, colour, x - 22, y - 30, 44, 60, 8);
        for (let wind = 0; wind < 7; wind++) line(context, terrain.shadow, 2, [[x - 20, y - 24 + wind * 8], [x + 20, y - 21 + wind * 8]]);
    }
    vignette(context, 0.42);
};

function paintButton(context: Paint, x: number, y: number, tone: string, size: number, turn: number) {
    disc(context, domed(context, tone, x, y, size), x, y, size);
    ring(context, alpha("#ffffff", 0.22), size * 0.09, x, y, size * 0.86);
    ring(context, alpha(colours.chrome, 0.3), size * 0.1, x, y, size * 0.66);
    for (let hole = 0; hole < 4; hole++) disc(context, alpha(colours.chrome, 0.8), x + Math.cos(turn + (hole * Math.PI) / 2) * size * 0.27, y + Math.sin(turn + (hole * Math.PI) / 2) * size * 0.27, size * 0.13);
}

const cat = { x: 1748, y: 884, fur: "#c9905a", dark: "#8f5d35", pale: "#ecd3b0" };
const drawCat = (context: Paint, now: number) => {
    const { x, y, fur, dark, pale } = cat;
    const breath = 1 + 0.014 * Math.sin(now / 900);
    const sway = Math.sin(now / 1100) * 0.5 + Math.sin(now / 470) * 0.14;
    context.save();
    context.translate(x, y);
    shade(context, 4, 16, 158, 122, 0, 0.45);
    const tail: Spot[] = [[92, 60], [40, 116], [-60, 118], [-118, 86 + sway * 12], [-150 - sway * 10, 48 + sway * 38]];
    line(context, dark, 35, tail);
    line(context, fur, 28, tail);
    context.scale(breath, breath);
    disc(context, dark, 0, 0, 137, 103);
    disc(context, fur, 0, -2, 132, 98);
    for (const [from, bend, to] of [[[16, -94], [34, -60], [22, -30]], [[62, -82], [82, -50], [66, -18]], [[102, -56], [116, -26], [98, 6]]] as const) line(context, dark, 13, [from, bend, to]);
    disc(context, dark, 40, 58, 60, 32, -0.2);
    disc(context, fur, 42, 54, 56, 29, -0.2);
    for (const side of [-1, 1]) {
        shape(context, dark, [[-64 + side * 14, -18], [-64 + side * 54, -62], [-64 + side * 56, -6]], 12);
        shape(context, terrain.bloom, [[-64 + side * 26, -20], [-64 + side * 48, -46], [-64 + side * 48, -12]], 8);
    }
    disc(context, dark, -64, 18, 63, 52);
    disc(context, fur, -64, 16, 59, 48);
    for (const side of [-1, 0, 1]) line(context, dark, 8, [[-64 + side * 15, -28], [-64 + side * 12, -10]]);
    disc(context, pale, -64, 38, 30, 20);
    for (const side of [-1, 1]) {
        line(context, colours.chrome, 4, [[-64 + side * 15, 14], [-64 + side * 25, 21], [-64 + side * 35, 14]]);
        for (const lean of [-3, 5]) line(context, alpha("#ffffff", 0.6), 2, [[-64 + side * 24, 36], [-64 + side * 68, 34 + lean * 2]]);
    }
    shape(context, terrain.tile, [[-70, 28], [-58, 28], [-64, 36]], 4);
    disc(context, pale, 2, 74, 27, 16, 0.1);
    for (const toe of [-7, 4]) line(context, alpha(dark, 0.6), 2.5, [[2 + toe, 80], [2 + toe, 88]]);
    context.restore();
};
const drawSleep = (context: Paint, now: number) => {
    const { x, y } = cat;
    for (let sleep = 0; sleep < 2; sleep++) {
        const share = (now / 3800 + sleep / 2) % 1;
        const base = context.globalAlpha;
        context.globalAlpha = base * Math.sin(share * Math.PI) * 0.8;
        drawText(context, "z", x - 110 - share * 34 + Math.sin(share * 9) * 6, y - 62 - share * 74, { size: sizes.label + share * 8, weight: 700, colour: colours.text, align: "center" });
        context.globalAlpha = base;
    }
};

const matOf = (round: number, { weave, cloth }: Cloth): Parameters<typeof drawJoined>[2][number] => {
    const { hoop, cushion } = weaves[weave];
    return [`untangleMat ${round % 2}`, `${cloth} ${hoop} ${cushion}`, (toys) => layMat(toys, mat, cloth, cloths[cloth], hoop && hoopOf, cushion && cushionReach), calm];
};

const drawAhead = (context: Paint, round: number, next: Cloth) => {
    drawToyLayer(context, ...matOf(round, next));
    drawButton(context, 0, false, 0, 0, 1);
    drawCord(context, [0, 0], [99, 0], 0);
    drawSolved(context, colours.good, 400);
};

const drawTable = (context: Paint, { net, next, round, times }: UntangleView, now: number) => {
    if (next) layAhead(`untangle ${round + 1} ${next.weave}`, () => drawAhead(context, round + 1, next));
    const { weave, cloth, at } = { at: 0, ...(net ?? next ?? { weave: 0, cloth: 0 }) };
    const { hoop, cushion } = weaves[weave];
    const { draw: air } = overLayer;
    overLayer.draw = null;
    if (drawJoined(context, "untangleWhole", [["untangle", "table", layTable, cottage], matOf(Math.max(1, round), { weave, cloth })])) {
        stirSewing(context, now, Object.values(times).reduce((sum, time) => sum + ease((now - at - time) / 1400), 0));
        return drawSleep(context, now);
    }
    overLayer.draw = air;
    drawLayer(context, "untangle", `${cloth} ${hoop} ${cushion}`, (layer) => paintTable(layer, cloth, { hoop, cushion }), 1.55);
    const base = context.globalAlpha;
    for (let leaf = 0; leaf < 14; leaf++) {
        const sway = Math.sin(now / 1500 + leaf * 0.8) * 12;
        disc(context, alpha(colours.chrome, 0.1), 60 + ((leaf * 97) % 260) + sway, 210 + ((leaf * 61) % 250) + sway * 0.4, 30, 12, 0.6 + leaf + sway * 0.015);
    }
    smoke(context, cup.x - 6, cup.y - 8, now, 1.8);
    drawCat(context, now);
    drawSleep(context, now);
    context.globalAlpha = base;
};

const drawSolved = (context: Paint, colour: string, age: number) => drawBurst(context, middle.x, middle.y, 420, colour, age / 800, 22);

const wools = [["#a5966f", "#dccfae", "#f5ecd6"], ["#4d7893", "#86b4cc", "#d3eaf4"]];
const drawThread = (context: Paint, from: Place, to: Place, wool: number, tangled: boolean, done: number) => {
    const lines: Spot[] = [from, to];
    if (drawCord(context, from, to, wool + (tangled ? 2 : 0))) {
        if (done <= 0) return;
        context.save();
        context.globalAlpha *= done;
        drawCord(context, from, to, 4);
        return context.restore();
    }
    const [edge, body, twist] = tangled ? wool ? ["#8a2f63", "#d65a96", "#ffb3d2"] : ["#a53345", colours.danger, "#ff9aa6"] : wools[wool];
    for (const [width, colour] of [[13, edge], [9, body]] as const) line(context, colour, width, lines);
    context.setLineDash([5, 10]);
    line(context, twist, 3, lines);
    context.setLineDash([]);
    if (done > 0) line(context, alpha(colours.good, done), 11, lines);
};

let carried: { at: number; button: number; spot: Place } | null = null;
const drawNet = (context: Paint, net: Net, spots: readonly Place[], held: number, hovered: number, refused: boolean, slot: number | undefined, solvedFor: number, now: number) => {
    const { tangled } = knotsOf(net, spots);
    const solved = !tangled.size && solvedFor > 0 ? Math.max(0, 1 - solvedFor / 900) * 0.9 : 0;
    const base = context.globalAlpha;
    for (const pass of [false, true])
        net.threads.forEach(([from, to], thread) => {
            const crossed = glideOf(`untangle crossed ${thread}`, tangled.has(thread), now);
            const share = pass ? crossed : Number(crossed < 1);
            if (!share) return;
            context.globalAlpha = base * share;
            drawThread(context, spots[from], spots[to], Number(from >= net.second), pass, solved);
        });
    context.globalAlpha = base;
    const hover = ease(shownFor("untangle hover", hovered < 0 ? null : hovered, now) / pressFor);
    const order = [...spots.keys()].sort((one, other) => Number(one === held) - Number(other === held));
    const { sewn = 0 } = weaves[net.weave];
    for (const button of order) {
        const [x, y] = spots[button];
        const lifted = button === held;
        const lift = ease(glideOf(`untangle lift ${button}`, lifted, now, pressFor));
        const size = radius * (1 + Math.max(0.08 * (button === hovered ? hover : Number(lifted)), 0.2 * lift));
        if (lift) shade(context, x, y + 8, size * 1.4, undefined, 0, 0.5 * lift);
        if (!drawButton(context, button, button < sewn, x, y, size / radius)) {
            if (button < sewn) for (let stitch = 0; stitch < 8; stitch++) line(context, terrain.cap, 6, [[x + Math.cos(stitch * 0.785) * radius * 0.8, y + Math.sin(stitch * 0.785) * radius * 0.8], [x + Math.cos(stitch * 0.785) * radius * 1.5, y + Math.sin(stitch * 0.785) * radius * 1.5]]);
            if (!lifted) shade(context, x, y + 2, size * 1.2, undefined, 0, 0.4);
            paintButton(context, x, y, button < sewn ? terrain.crag : buttonTones[button % buttonTones.length], size, button * 0.7 + 0.4);
        }
        if (lift) ring(context, alpha(refused ? colours.danger : lookOf(slot ?? 0).colour, lift), strokes.ring, x, y, size + 8);
        if (button === hovered) ring(context, alpha("#ffffff", alphas.soft * hover), strokes.thin, x, y, size + 7);
        if (solved) glint(context, alpha("#ffffff", Math.min(1, solved * 1.4)), x + 12, y - 14, 16);
    }
};

const drawRivals = (context: Paint, view: UntangleView, slots: readonly number[]) => {
    const onLeft = Math.ceil(slots.length / 2);
    slots.forEach((slot, place) => {
        const [spot, x] = place < onLeft ? [place, 178] : [place - onLeft, boardWidth - 178];
        const done = slot in view.times;
        drawFinds(context, [{ slot, text: done ? durationText(view.times[slot]) : String(view.knots[slot] ?? 0) }], x, 322 + spot * (tagHeight + 14) - (place < onLeft ? 40 : 0), done ? colours.goodTonal : null);
    });
};

export default {
    id: "untangle",
    title: "Untangle",
    rules: ["Click a button to lift and to drop it", "No threads may cross"],
    blurb: "Move buttons until no threads cross",
    track: "puzzle",
    mouse: "point",
    noticeTop: belowRound,
    luckySpots: () => [[290, 610], [170, 740], [1605, 290], [1605, 480], [1800, 620]].map(([x, y]) => ({ x, y })),

    start: (slots, random, goAt): UntangleGame => ({
        random,
        dealt: dealOf(random),
        slots,
        round: 0,
        net: null,
        loose: [],
        benches: {},
        times: {},
        knots: {},
        left: zeros(slots),
        endedAt: null,
        nextAt: Math.round(goAt) + firstAfter,
        points: zeros(slots),
        fastest: {},
    }),

    tick: (game, now, _positions, _lags, effects) => {
        const { net } = game;
        if (!net || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        const everyone = now >= net.at && game.slots.every((slot) => game.away?.has(slot) || slot in game.times);
        if (everyone || now >= lastAt(net, game.times) + grace) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const { net } = game;
        if (!net || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.away?.has(slot) || slot in game.times) return;
        const seen = Math.round(now - message.lag);
        if (seen < net.at || seen >= net.until) return;
        const before = benchOf(game, slot);
        const after = pressed(net, before, message, seen);
        game.benches[slot] = after;
        if (after.refused > before.refused) return void effects.push({ kind: "sound", name: "miss", slot });
        if (after.held >= 0) return void effects.push({ kind: "sound", name: "flip", slot });
        if (before.held < 0) return;
        const { count } = knotsOf(net, after.spots);
        game.knots[slot] = count;
        if (!count) game.times[slot] = seen - net.at;
        effects.push({ kind: "sound", name: count ? "stack" : "finish", slot });
        if (!count && Object.keys(game.times).length === places) effects.push({ kind: "sound", name: "whistle" });
    },

    view: (game) => ({
        endsAt: game.net && game.endedAt === null ? lastAt(game.net, game.times) : game.endedAt === null ? null : game.nextAt,
        round: game.round,
        net: game.net,
        next: game.round < rounds && (!game.net || game.endedAt !== null) ? { weave: game.dealt[game.round].weave, cloth: game.dealt[game.round].cloth } : null,
        loose: game.endedAt === null ? null : game.loose,
        times: game.times,
        knots: game.knots,
        endedAt: game.endedAt,
        points: game.points,
    }),

    secret: (game, slot) => (game.slots.includes(slot) ? benchOf(game, slot) : null),

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, luck, secret, noticed }) => {
        const { net } = view;
        if (!net || view.endedAt !== null || slot in view.times || !isBench(secret) || secret.spots.length !== net.spots.length) return null;
        const { spots, held, heard, refused } = secret;
        const key = `${net.round} ${heard} ${refused}`;
        const pace = 0.85 + 0.7 * luck("pace");
        const look = held < 0 ? (heard ? 350 : 1100) + 900 * luck(key) : 220 + 330 * luck(key);
        if (now < Math.max(net.at, heard) + look * pace) return null;
        const kept = noticed?.get(`untangle ${key}`);
        if (Array.isArray(kept)) return { x: Number(kept[0]), y: Number(kept[1]), click: true };
        const { tangled } = knotsOf(net, spots);
        const loops = [...new Set([...tangled].flatMap((thread) => net.threads[thread]))].filter((button) => button >= (weaves[net.weave].sewn ?? 0)).sort((one, other) => luck(`${key} ${one}`) - luck(`${key} ${other}`));
        let best = { button: loops[0] ?? 0, spot: spots[loops[0] ?? 0], worth: Infinity };
        for (const button of held < 0 ? loops.slice(0, 3) : [held])
            for (let tries = 0; tries < 30; tries++) {
                const spot = onMat(weaves[net.weave], { x: inside.left + (inside.right - inside.left) * luck(`${key} x ${button} ${tries}`), y: inside.top + (inside.bottom - inside.top) * luck(`${key} y ${button} ${tries}`) });
                if (!isFree(spots, button, spot)) continue;
                const worth = knotsOf(net, spots.map((other, place) => (place === button ? spot : other))).count + 1.2 * luck(`${key} ${button} ${tries}`);
                if (worth < best.worth) best = { button, spot, worth };
            }
        const to = held < 0 ? spots[best.button] : best.spot;
        noticed?.set(`untangle ${key}`, to);
        return { x: to[0], y: to[1], click: true };
    },

    draw: (context, view, page) => {
        const { now, you, pointer } = page;
        const { net, endedAt, loose } = view;
        drawTable(context, view, now);
        drawRound(context, Math.max(view.round, 1), rounds);
        const base = context.globalAlpha;
        const playing = you !== undefined && view.points[you] !== undefined;
        const fade = net ? Math.min(ease((now - net.at) / fadeFor), endedAt === null || view.round === rounds ? 1 : ease((endedAt + revealFor - lead - now) / fadeFor)) : 0;
        let holds = false;
        if (net && fade > 0) {
            const bench = playing ? benchOn(view, net, page) : { spots: net.spots, held: -1, heard: 0, refused: 0 };
            const weave = weaves[net.weave];
            const open = playing && endedAt === null && !(you in view.times);
            const held = open ? bench.held : -1;
            holds = held >= 0;
            if (endedAt === null) carried = holds && pointer ? { at: net.at, button: held, spot: onMat(weave, pointer) } : null;
            const hand = carried?.at === net.at ? carried : null;
            let spots = hand ? bench.spots.map((spot, button) => (button === hand.button ? hand.spot : spot)) : bench.spots;
            const slid = endedAt === null ? 0 : ease((now - endedAt) / loosenFor);
            if (loose && slid > 0 && knotsOf(net, bench.spots).count) spots = spots.map(([x, y], button): Place => [x + (loose[button][0] - x) * slid, y + (loose[button][1] - y) * slid]);
            const settled = endedAt === null ? 0 : ease((now - endedAt - loosenFor) / fadeFor);
            const solvedFor = playing ? shownFor("untangle solved", you in view.times ? net.at : null, now) : 0;
            const refused = holds && pointer !== undefined && !isFree(bench.spots, held, onMat(weave, pointer));
            const hovered = open && !holds && pointer ? buttonAt(spots, pointer) : -1;
            context.globalAlpha = base * fade;
            drawNet(context, net, spots, held, hovered >= (weave.sewn ?? 0) ? hovered : -1, refused, you, solvedFor, now);
            const { count } = knotsOf(net, spots);
            const closes = Object.keys(view.times).length >= places && view.endsAt !== null ? view.endsAt - now : Infinity;
            if (endedAt === null && closes <= tailFor) drawText(context, `Ends in ${Math.ceil(Math.max(0, closes) / 1000)}s`, boardWidth / 2, roundTop + 36, { size: sizes.body, weight: 700, colour: colours.warning, align: "center" });
            else if (endedAt === null) drawText(context, !open ? weave.name : holds && !count ? "Drop It" : `${weave.name} · ${countText(count, "Crossing")}`, boardWidth / 2, roundTop + 36, { size: sizes.body, weight: 700, align: "center" });
            drawRivals(context, view, Object.keys(view.knots).map(Number).filter((slot) => slot !== you));
            if (playing && you in view.times) {
                drawSolved(context, lookOf(you).colour, solvedFor);
                drawPop(context, "Untangled", middle.x, middle.y, solvedFor * 0.5, colours.good);
            }
            if (endedAt !== null && settled > 0) {
                const slots = Object.keys(view.times).map(Number).sort((first, second) => view.times[first] - view.times[second]);
                drawResultCards(
                    context,
                    slots.map((slot) => {
                        return { slot, value: `${durationText(view.times[slot])} +${worthOf(view.times, slot)}`, scored: true, since: endedAt + loosenFor };
                    }),
                    page,
                );
                context.globalAlpha = base * fade * settled;
                if (!slots.length) drawNotice(context, { text: "Nobody got it untangled", soft: true, top: cardsTop });
            }
        }
        context.globalAlpha = base;
        if (playing && pointer && !holds) drawMarkers(context, [{ slot: you, ...pointer, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: (game.points[slot] ?? 0) - Math.min(999, game.left[slot] ?? 0) / 1000 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Unraveler",
        lines: ["Not a single knot survived", "Grandmother is impressed"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const fastest = game.fastest[slot];
            return fastest === undefined ? [] : [{ slot, value: fastest, text: durationText(fastest) }];
        }),
    }),
} satisfies MiniGame<UntangleGame, UntangleView>;

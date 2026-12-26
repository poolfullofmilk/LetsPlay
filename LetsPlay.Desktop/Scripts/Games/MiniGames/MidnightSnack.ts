import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Pillar, Point, Positions, Random, Rectangle, Wall } from "../Contract.ts";
import { angleBetween, apart, clamp, fenceOf, mix, roomiest, smooth } from "../Geometry.ts";
import { mostBehind } from "../Lag.ts";
import { lookOf, yoursLast } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { lead, zeros } from "../Rounds.ts";
import { nearestTo, runnerRadius, touchesAny } from "../Runner.ts";
import { block, disc, dust, flood, frame, line, litOnce, luckAt, lure, moon, type Paint, ring, shade, shape, shine, type Spot, stars, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, castShadows, colours, countText, domed, drawGlow, drawLayer, drawPop, drawSoon, drawText, ease, fadeFor, popFor, strokes, terrain, toldAhead } from "../Theme.ts";
import { drawTreat } from "../Toy/Kitchen.ts";
import { kitchenAt, layKitchen, nightKitchen, stirKitchen } from "../Toy/Places/MidnightSnack.ts";
import { drawToyLayer } from "../Toy/Toys.ts";
import { gapBetween } from "./FoodFight.ts";

export const pieces = {
    island: { width: 320, height: 132 },
    table: { width: 250, height: 170 },
    dresser: { width: 300, height: 76 },
    bench: { width: 270, height: 62 },
    cake: { radius: 76 },
    trolley: { width: 150, height: 92 },
    washer: { width: 108, height: 108 },
    apples: { width: 96, height: 96 },
    bottles: { width: 110, height: 84 },
    stool: { radius: 38 },
    sack: { radius: 44 },
    barrel: { radius: 50 },
    plant: { radius: 46 },
    bin: { radius: 36 },
} as const;
type Kind = keyof typeof pieces;
const sets: readonly (readonly [readonly Kind[], number])[] = [[["island", "table", "dresser", "bench", "cake"], 3], [["trolley", "washer", "apples", "bottles"], 2], [["stool", "sack", "barrel", "plant", "bin"], 3]];
export type Piece = (Rectangle | Pillar) & { kind: Kind };

type Stand = readonly [x: number, y: number, at: number, turned: number, leave: number, look: number, face: number];
export type Stop = Stand | readonly [...Stand, asleep: 1];

export const tempers = {
    patrol: { pace: 1, turn: 1.2, cone: 25, sight: 430 },
    sleepy: { pace: 0.9, turn: 0.9, cone: 28, sight: 430 },
    quick: { pace: 1.5, turn: 1.7, cone: 18, sight: 480 },
    listener: { pace: 1, turn: 1, cone: 25, sight: 400 },
    watcher: { pace: 2, turn: 1, cone: 22, sight: 560 },
} as const;
type Temper = keyof typeof tempers;

interface Walker {
    temper: Temper;
    round: Stop[];
}

export interface Cat extends Point {
    body: number;
    gaze: number;
    walks: boolean;
    asleep: boolean;
    shines: number;
    cone: number;
    sight: number;
}

export const happenings = { light: 4500, plate: 5000, jar: 2500, lullaby: 4500, dark: 7000 } as const;
interface Happening extends Point {
    kind: keyof typeof happenings;
    at: number;
}

interface Crumb extends Point {
    born: number;
    cheese?: true;
    spilt?: true;
}

interface Eaten extends Point {
    slot: number;
    at: number;
    worth: number;
}

interface Caught extends Point {
    at: number;
    lost: number;
}

interface MidnightSnackView {
    goAt: number;
    endsAt: number;
    starts: { [slot: number]: Point };
    look: number;
    furniture: Piece[];
    cats: Walker[];
    happens: Happening[];
    crumbs: Crumb[];
    eaten: Eaten[];
    caught: { [slot: number]: Caught | undefined };
    points: BySlot;
}

export interface MidnightSnackGame extends MiniGameState, MidnightSnackView {
    starts: { [slot: number]: Point };
    random: Random;
    waiting: { at: number; cheese?: true }[];
    happened: Happening["kind"][];
    joined: boolean;
    litSince: { [slot: number]: number | undefined };
    times: BySlot;
}

export const length = 70000;
export const room = { left: 84, right: boardWidth - 84, top: 184, bottom: 972 };
const walls: Wall[] = fenceOf(room.top, room.bottom, room.left, room.right);

export const holeReach = 44;
export const nearSight = 58;
export const noticeFor = 150;
export const stunFor = 800;
export const caughtCost = 3;
const judgeMost = 100;
export const twoFrom = 5;
export const newcomerAt = 37000;
export const lightAfter = 1500;
export const darkSight = 230;
export const spiltFor = (count: number): number => 6 + Math.ceil(count / 2);

export const crumbsFor = (count: number): number => 5 + count * 2;
export const regrowAfter = 1300;
export const cheeseWorth = 4;
export const cheeseFirst = 5000;
export const cheeseEvery = 5000;

export const spacing = { pieces: 124, walls: 112, holes: 150 };
const catWidth = 50;
const crumbEdge = 36;
const spotTries = 8;

const shareOf = (from: number, to: number, time: number) => clamp((time - from) / (to - from || 1), 0, 1);

const boxOf = (piece: Piece): Rectangle => (piece.radius === undefined ? piece : { x: piece.x - piece.radius, y: piece.y - piece.radius, width: piece.radius * 2, height: piece.radius * 2 });

const holesOf = (spots: { [slot: number]: Point }): { [slot: number]: Point } => {
    const [middleX, middleY] = [(room.left + room.right) / 2, (room.top + room.bottom) / 2];
    return Object.fromEntries(
        Object.entries(spots).map(([slot, spot]) => {
            const [across, down] = [spot.x - boardWidth / 2, spot.y - 576];
            const share = Math.min((middleX - room.left - holeReach) / Math.abs(across), (middleY - room.top - holeReach) / Math.abs(down));
            return [slot, { x: Math.round(middleX + across * share), y: Math.round(middleY + down * share) }];
        }),
    );
};

const furnish = (random: Random, holes: readonly Point[]): Piece[] => {
    const kinds = sets.flatMap(([kinds, count]) => shuffle(random, kinds).slice(0, count)).slice(0, whole(random, 7, 8));
    let placed: Piece[] = [];
    while (placed.length < kinds.length) {
        placed = [];
        for (let attempt = 0; placed.length < kinds.length && attempt < 400; attempt++) {
            const kind = kinds[placed.length];
            const size = pieces[kind];
            const [long, high] = "radius" in size ? [size.radius * 2, size.radius * 2] : [size.width, size.height];
            const [width, height] = random() < 0.4 ? [high, long] : [long, high];
            const box = { x: whole(random, room.left + spacing.walls, room.right - spacing.walls - width), y: whole(random, room.top + spacing.walls, room.bottom - spacing.walls - height), width, height };
            if (placed.some((other) => gapBetween(boxOf(other), box) < spacing.pieces) || holes.some((hole) => touchesAny(hole, spacing.holes, [box]))) continue;
            placed.push("radius" in size ? { kind, x: box.x + size.radius, y: box.y + size.radius, radius: size.radius } : { kind, ...box });
        }
    }
    return placed;
};

export const openWay = (from: Point, to: Point, radius: number, furniture: readonly Piece[]): boolean => {
    const steps = Math.ceil(apart(from, to) / (radius * 0.6));
    for (let step = 1; step <= steps; step++) if (touchesAny({ x: mix(from.x, to.x, step / steps), y: mix(from.y, to.y, step / steps) }, radius, furniture)) return false;
    return true;
};

const freeSpot = (random: Random, clear: number, furniture: readonly Piece[], holes: readonly Point[]): Point => {
    for (;;) {
        const spot = { x: whole(random, room.left + clear, room.right - clear), y: whole(random, room.top + clear, room.bottom - clear) };
        if (!touchesAny(spot, clear, furniture) && holes.every((hole) => apart(hole, spot) > holeReach + clear * 2)) return spot;
    }
};

type Ways = Map<Point, Point[]>;
const routeOf = (ways: Ways, from: Point, to: Point): Point[] => {
    const came = new Map<Point, Point | null>([[from, null]]);
    for (const [spot] of came) for (const next of ways.get(spot)!) if (!came.has(next)) came.set(next, spot);
    const route: Point[] = [];
    for (let spot = came.has(to) ? to : null; spot && spot !== from; spot = came.get(spot)!) route.unshift(spot);
    return route;
};

const waysOf = (random: Random, furniture: readonly Piece[], holes: readonly Point[]): Ways => {
    const stands = Array.from({ length: 60 }, () => freeSpot(random, catWidth, furniture, holes));
    const all: Ways = new Map(stands.map((from) => [from, stands.filter((to) => apart(from, to) > 200 && apart(from, to) < 720 && openWay(from, to, catWidth, furniture))]));
    const hub = stands.reduce((best, stand) => (all.get(stand)!.length > all.get(best)!.length ? stand : best));
    return new Map([...all].filter(([stand]) => stand === hub || routeOf(all, hub, stand).length));
};

const tidy = (angle: number) => Math.round(angle * 100) / 100 || 0;

const loopOf = (random: Random, ways: Ways, from: Point): Point[] | null => {
    for (let attempt = 0; attempt < 200; attempt++) {
        const loop = [from];
        while (loop.length < 5) loop.push(roomiest(3, loop, () => pick(random, ways.get(loop.at(-1)!)!)));
        if (new Set(loop).size === 5 && ways.get(loop[4])!.includes(from)) return loop;
    }
    return null;
};

const runPace = 520;
const catRoom = 110;
const roundOf = (random: Random, ways: Ways, temper: Temper, from: Point, first: number, others: readonly Walker[], happens: readonly Happening[]): Stop[] => {
    const round: Stop[] = [];
    const { pace, turn } = tempers[temper];
    const loop = temper === "patrol" ? loopOf(random, ways, from) : null;
    const calls = happens.filter(({ kind, at }) => (kind === "plate" || kind === "lullaby") && at > first);
    let [spot, at, steps] = [from, first, 0];
    let face = Math.atan2((room.top + room.bottom) / 2 - from.y, boardWidth / 2 - from.x);
    const metFrom = (since: number) => {
        const cat: Walker = { temper, round: [...round, [spot.x, spot.y, at, at, at, face, face]] };
        let met = 0;
        for (let time = since; time < at + 4000; time += 200) met += others.filter((other) => apart(catAt(other, time), catAt(cat, time)) < catRoom).length;
        return met;
    };
    const tryEach = (ideas: readonly (() => void)[]) => {
        const kept = { count: round.length, spot, at, face, calls: [...calls] };
        const back = () => {
            round.length = kept.count;
            [spot, at, face] = [kept.spot, kept.at, kept.face];
            calls.splice(0, calls.length, ...kept.calls);
        };
        let [best, least] = [ideas[0], Infinity];
        for (const idea of ideas) {
            back();
            idea();
            const met = metFrom(kept.at);
            if (!met) return;
            if (met < least) [best, least] = [idea, met];
        }
        back();
        best();
    };
    const stay = (look: number, facing: number, turned: number, leave: number, asleep?: 1) => {
        const [turnedAt, leaveAt] = [at + Math.round(turned), at + Math.round(turned) + Math.round(leave)];
        const stop: Stand = [Math.round(spot.x), Math.round(spot.y), at, turnedAt, leaveAt, tidy(look), tidy(facing)];
        round.push(asleep ? [...stop, asleep] : stop);
        [face, at] = [facing, leaveAt];
    };
    const walk = (next: Point, speed: number, quick: number, aside: number) => {
        const way = angleBetween(face, Math.atan2(next.y - spot.y, next.x - spot.x));
        const look = -Math.sign(way || 1) * aside;
        stay(face + look, face + way, (Math.abs(look) / quick) * 1000, (Math.abs(way - look) / quick) * 1000);
        const arrives = at + Math.round((apart(spot, next) / speed) * 1000);
        const call = calls[0];
        if (!call || call.at >= arrives) {
            [spot, at] = [next, arrives];
            return;
        }
        calls.shift();
        const share = clamp((call.at - at) / (arrives - at), 0, 1);
        [spot, at] = [{ x: mix(spot.x, next.x, share), y: mix(spot.y, next.y, share) }, Math.max(at, call.at)];
        if (call.kind === "lullaby") {
            stay(face, face, 300, call.at + happenings.lullaby - at - 300, 1);
            return walk(next, speed, quick, 0);
        }
        const glance = angleBetween(face, Math.atan2(call.y - spot.y, call.x - spot.x));
        stay(face + glance, face, 250, 250);
        const route = [next, ...routeOf(ways, next, [...ways.keys()].find((stand) => apart(stand, call) < 1)!)];
        for (const [place, stand] of route.entries()) {
            const far = apart(spot, stand);
            const before = (away: number) => ({ x: mix(stand.x, spot.x, away / far), y: mix(stand.y, spot.y, away / far) });
            const isFree = (away: number) => away < far && others.every((other) => apart(catAt(other, call.at + happenings.plate - 500), before(away)) > catRoom);
            walk(place === route.length - 1 && far > 110 ? before([100, 230].find(isFree) ?? 100) : stand, runPace, 7, 0);
        }
        const stare = face + angleBetween(face, Math.atan2(call.y - spot.y, call.x - spot.x));
        if (at < call.at + happenings.plate - 400) stay(stare, stare, 300, call.at + happenings.plate - at - 300);
        walk(route.at(-2) ?? route[0], 200, 4, 0);
    };
    while (at < length) {
        const wild = Math.min(1, at / length);
        const quick = (1.5 + 1.2 * wild) * turn;
        const idle = !calls.length || calls[0].at > at + 5000;
        if (temper === "sleepy" && idle && steps && random() < 0.4) {
            const nap = between(random, 2300, 3400);
            tryEach([() => stay(face, face, 300, nap, 1), () => {}]);
        }
        if (temper === "listener" && idle && random() < 0.7) {
            const sides = shuffle(random, [-1, 1]);
            tryEach([() => sides.forEach((side) => stay(face + side * 1.2, face, 450, 650)), () => {}]);
        }
        if (temper === "watcher" && idle && steps) {
            const quarter = (pick(random, [-1, 1]) * Math.PI) / 2;
            tryEach(
                [4, 2, 0].map((turns) => () => {
                    for (let turned = 0; turned < turns; turned++) stay(face + quarter, face + quarter, 1150 - 250 * wild, 60);
                }),
            );
        }
        const next = loop
            ? [loop.includes(spot) ? loop[(loop.indexOf(spot) + 1) % loop.length] : routeOf(ways, spot, loop[0])[0]]
            : [roomiest(spotTries, [...round.slice(-4).map(([x, y]) => ({ x, y })), ...others.map((other) => catAt(other, at + 2500))], () => pick(random, ways.get(spot)!)), ...ways.get(spot)!];
        const [speed, aside] = [(135 + 125 * wild) * pace, between(random, 0.35, 0.6 + 0.7 * wild)];
        tryEach(
            [0, 900, 2000, 3500, 5000].flatMap((wait) =>
                next.map((to) => () => {
                    if (wait) stay(face, face, 0, wait);
                    walk(to, speed, quick, aside);
                }),
            ),
        );
        steps++;
    }
    return round;
};

const wakesFor = 600;
const onAt = (happens: readonly Happening[], kind: keyof typeof happenings, time: number): boolean => happens.some((each) => each.kind === kind && time >= each.at + (kind === "light" ? lightAfter : 0) && time < each.at + happenings[kind]);

export const catAt = ({ temper, round }: Walker, time: number, happens: readonly Happening[] = []): Cat => {
    const place = Math.max(0, round.findLastIndex((stop) => time >= stop[2]));
    const [x, y, at, turned, leave, look, face, asleep] = round[place];
    const next = round[place + 1];
    const came = round[place - 1]?.[6] ?? look;
    const walked = next ? shareOf(leave, next[2], time) : 0;
    const sway = mix(0.12, 0.42, shareOf(0, length, time)) * Math.sin((time / 1700) * Math.PI * 2 + round[0][0]);
    const { cone, sight } = tempers[temper];
    const lightOn = onAt(happens, "light", time);
    return {
        x: mix(x, next?.[0] ?? x, walked),
        y: mix(y, next?.[1] ?? y, walked),
        gaze: sway + (time < turned ? mix(came, look, smooth(shareOf(at, turned, time))) : mix(look, face, smooth(shareOf(turned, leave, time)))),
        body: mix(came, face, smooth(shareOf(at, leave, time))),
        walks: walked > 0 && walked < 1 && Math.hypot(next[0] - x, next[1] - y) > 2,
        asleep: asleep === 1 && time >= turned && time < leave,
        shines: asleep === 1 && time >= turned ? clamp(Math.max(1 - (time - turned) / 180, 1 - (leave - time) / wakesFor), 0, 1) : 1,
        cone: lightOn ? Math.PI : (cone * Math.PI) / 180,
        sight: lightOn ? boardWidth : onAt(happens, "dark", time) ? darkSight : sight,
    };
};

const reachOf = (from: Cat, angle: number, furniture: readonly Piece[]): number => {
    const [wayX, wayY] = [Math.cos(angle), Math.sin(angle)];
    let reach = from.sight;
    for (const piece of furniture) {
        const [offX, offY] = [piece.x - from.x, piece.y - from.y];
        if (piece.radius !== undefined) {
            const [ahead, aside] = [offX * wayX + offY * wayY, offX * wayY - offY * wayX];
            if (ahead > 0 && Math.abs(aside) < piece.radius) reach = Math.min(reach, ahead - Math.sqrt(piece.radius ** 2 - aside ** 2));
            continue;
        }
        const [left, right, top, bottom] = [offX / wayX, (offX + piece.width) / wayX, offY / wayY, (offY + piece.height) / wayY];
        const enters = Math.max(Math.min(left, right), Math.min(top, bottom));
        if (enters > 0 && enters <= Math.min(Math.max(left, right), Math.max(top, bottom))) reach = Math.min(reach, enters);
    }
    return reach;
};

export const sees = (cat: Cat, spot: Point, furniture: readonly Piece[]): boolean => {
    const off = apart(cat, spot);
    const angle = Math.atan2(spot.y - cat.y, spot.x - cat.x);
    return !cat.asleep && (off <= nearSight || (off <= cat.sight && Math.abs(angleBetween(cat.gaze, angle)) <= cat.cone && reachOf(cat, angle, furniture) >= off));
};

export const catsAt = ({ cats, happens }: Pick<MidnightSnackView, "cats" | "happens">, time: number): Cat[] => cats.filter(({ round: [[, , first]] }) => !first || time >= first).map((cat) => catAt(cat, time, happens));

export const isLit = (view: Pick<MidnightSnackView, "goAt" | "starts" | "furniture" | "cats" | "happens">, spot: Point, at: number, cats = catsAt(view, at - view.goAt)): boolean =>
    !Object.values(view.starts).some((hole) => apart(hole, spot) <= holeReach) && cats.some((cat) => sees(cat, spot, view.furniture));

export const reachFor = (crumb: Crumb): number => runnerRadius + (crumb.cheese ? 22 : 13);

const drop = (game: MidnightSnackGame, positions: Positions, born: number, cheese?: true) => {
    const others = [...game.slots.flatMap((slot) => positions[slot] ?? []), ...game.crumbs];
    const spot = roomiest(cheese ? spotTries : 3, others, () => freeSpot(game.random, crumbEdge, game.furniture, Object.values(game.starts)));
    game.crumbs.push({ ...spot, born: Math.round(born), ...(cheese && { cheese }) });
};

const spill = (game: MidnightSnackGame, { x, y }: Point, born: number) => {
    const holes = Object.values(game.starts);
    for (let attempt = 0, left = spiltFor(game.slots.length); left > 0 && attempt < 400; attempt++) {
        const [turn, far] = [game.random() * Math.PI * 2, between(game.random, 60, 110 + attempt / 2)];
        const spot = { x: Math.round(x + Math.cos(turn) * far), y: Math.round(y + Math.sin(turn) * far) };
        if (spot.x < room.left + crumbEdge || spot.x > room.right - crumbEdge || spot.y < room.top + crumbEdge || spot.y > room.bottom - crumbEdge || touchesAny(spot, crumbEdge, game.furniture) || holes.some((hole) => apart(hole, spot) < holeReach * 2) || game.crumbs.some((crumb) => apart(crumb, spot) < 40)) continue;
        game.crumbs.push({ ...spot, born, spilt: true });
        left--;
    }
};

const rings = { light: "flip", plate: "crash", jar: "again", lullaby: "heal", dark: "slow" } as const;
const happen = (game: MidnightSnackGame, now: number, effects: Effect[]) => {
    for (const happening of game.happens) {
        const at = game.goAt + happening.at;
        const toldAt = at - toldAhead;
        if (now < toldAt - lead || now >= toldAt - lead + 1000 || game.happened.includes(happening.kind)) continue;
        game.happened.push(happening.kind);
        if (happening.kind === "light") effects.push({ kind: "sound", name: "whistle", at: toldAt });
        effects.push({ kind: "sound", name: rings[happening.kind], at });
        if (happening.kind === "jar") spill(game, happening, at);
    }
    const joinsAt = game.goAt + newcomerAt;
    if (now >= joinsAt - toldAhead - lead && !game.joined) {
        game.joined = true;
        effects.push({ kind: "sound", name: "whistle", at: joinsAt - toldAhead }, { kind: "sound", name: "spawn", at: joinsAt });
    }
};

const sendHome = (game: MidnightSnackGame, slot: number, spot: Point, now: number, effects: Effect[]) => {
    const lost = Math.min(caughtCost, game.points[slot]);
    game.points[slot] -= lost;
    game.times[slot] += 1;
    game.caught[slot] = { x: Math.round(spot.x), y: Math.round(spot.y), at: Math.round(now), lost };
    delete game.litSince[slot];
    effects.push({ kind: "stun", slot, until: now + stunFor }, { kind: "snap", slot, ...game.starts[slot] }, { kind: "sound", name: "crash", slot });
};

const isStunned = (caught: Caught | undefined, now: number) => caught !== undefined && now < caught.at + stunFor;

const coats: { [temper in Temper]: { fur: string; dark: string; name: string; ears?: number; eyes?: number } } = {
    patrol: { fur: terrain.slate, dark: colours.chrome, name: "Major" },
    sleepy: { fur: terrain.sail, dark: terrain.thatch, name: "Mochi" },
    quick: { fur: terrain.lava, dark: terrain.tile, name: "Ginger" },
    listener: { fur: terrain.drift, dark: terrain.cliff, name: "Pepper", ears: 1.5 },
    watcher: { fur: terrain.cap, dark: terrain.rock, name: "Luna", eyes: 1.4 },
};

interface Kitchen {
    tiles: readonly [string, number, number, string, number, number];
    boards?: true;
    rug: "round" | "runner" | "flower" | "none";
    tones: readonly [string, string, string];
}

const kitchens: readonly Kitchen[] = [
    { tiles: [terrain.slate, 0.42, 0.52, terrain.snow, 0.6, 0.8], rug: "round", tones: [terrain.tile, terrain.plaster, terrain.slate] },
    { tiles: [terrain.tile, 0.4, 0.5, terrain.ruin, 0.4, 0.5], rug: "runner", tones: [terrain.slate, terrain.plaster, terrain.tile] },
    { tiles: [terrain.canopy, 0.8, 0.9, terrain.moss, 0.5, 0.62], rug: "flower", tones: [terrain.bloom, terrain.gold, terrain.plaster] },
    { tiles: [terrain.trunk, 0.5, 0.64, terrain.plank, 0.36, 0.5], boards: true, rug: "round", tones: [terrain.frond, terrain.sail, terrain.gold] },
    { tiles: [terrain.drift, 0.24, 0.3, terrain.shade, 0.8, 0.9], rug: "none", tones: [terrain.tile, terrain.plaster, terrain.slate] },
];

const rugAt = { x: boardWidth / 2, y: (room.top + room.bottom) / 2, width: 330, height: 190 };
const paintTiles = (context: Paint, { tiles: [light, lightFrom, lightTo, dark, darkFrom, darkTo], boards, rug, tones: [outer, middle, inner] }: Kitchen) => {
    const random = seeded(12);
    const size = 73;
    castShadows(context, 0);
    for (let y = room.top, row = 0; boards && y < room.bottom; y += 42, row++) {
        for (let x = room.left - ((row * 137) % 260); x < room.right; x += 262) {
            const [from, to] = [Math.max(room.left, x), Math.min(room.right, x + 260)];
            block(context, random() < 0.5 ? alpha(light, between(random, lightFrom, lightTo)) : alpha(dark, between(random, darkFrom, darkTo)), from, y + 1, to - from, 40, 6);
            line(context, alpha(terrain.timber, 0.35), strokes.hair, [[from + 20, y + 14], [(from + to) / 2, y + 17], [to - 24, y + 13]]);
        }
    }
    for (let row = boards ? 12 : 0; row < 12; row++) for (let column = 0; column < 24; column++) {
        const [x, y] = [room.left + column * size, room.top + row * size];
        block(context, (row + column) % 2 ? alpha(light, between(random, lightFrom, lightTo)) : alpha(dark, between(random, darkFrom, darkTo)), x + 1, y + 1, size - 2, size - 2, 7);
        if (random() < 0.1) line(context, alpha(terrain.cap, 0.1), strokes.hair, [[x + 14, y + 50], [x + 34, y + 34], [x + 56, y + 40]]);
    }
    if (rug === "runner") {
        for (const [tone, inset] of [[outer, 0], [middle, 12], [outer, 20], [inner, 62], [middle, 70]] as const) block(context, alpha(tone, 0.34), rugAt.x - 620 + inset, rugAt.y - 120 + inset, 1240 - inset * 2, 240 - inset * 2, 26);
        for (let fringe = 0; fringe < 18; fringe++) for (const side of [-1, 1]) line(context, alpha(middle, 0.3), strokes.thin, [[rugAt.x + side * 623, rugAt.y - 110 + fringe * 13], [rugAt.x + side * 638, rugAt.y - 110 + fringe * 13]]);
    }
    if (rug === "flower") {
        for (let petal = 0; petal < 8; petal++) disc(context, alpha(outer, 0.3), rugAt.x + Math.cos((petal * Math.PI) / 4) * 190, rugAt.y + Math.sin((petal * Math.PI) / 4) * 150, 120, 84, (petal * Math.PI) / 4);
        for (const [tone, reach] of [[middle, 130], [inner, 100], [middle, 60]] as const) disc(context, alpha(tone, 0.36), rugAt.x, rugAt.y, reach, reach * 0.8);
    }
    for (const [tone, share] of rug === "round" ? ([[outer, 1], [middle, 0.9], [outer, 0.84], [inner, 0.6], [middle, 0.54], [inner, 0.48]] as const) : []) disc(context, alpha(tone, 0.34), rugAt.x, rugAt.y, rugAt.width * share, rugAt.height * share);
    for (let fringe = 0; rug === "round" && fringe < 72; fringe++) {
        const at = (out: number): Spot => [rugAt.x + Math.cos((fringe * Math.PI) / 36) * (rugAt.width + out), rugAt.y + Math.sin((fringe * Math.PI) / 36) * (rugAt.height + out)];
        line(context, alpha(terrain.plaster, 0.3), strokes.thin, [at(3), at(16)]);
    }
    castShadows(context);
};

const windowsAt = [390, 1500];

const paintMoonlight = (context: Paint, x: number) => {
    for (const [from, to] of [[0, 0.47], [0.53, 1]]) {
        for (const [left, right] of [[-62, -4], [4, 62]]) {
            const at = (along: number, share: number): Spot => [x + along * (1 + share * 0.5) + 30 + share * 120, room.top + 34 + share * 250];
            shape(context, alpha(colours.accent, 0.15 - from * 0.08), [at(left, from), at(right, from), at(right, to), at(left, to)], 10);
        }
    }
};

const paintWindow = (context: Paint, x: number) => {
    block(context, terrain.capShade, x - 84, -20, 168, 118, 8);
    block(context, terrain.water, x - 74, -20, 148, 108, 6);
    context.save();
    context.beginPath();
    context.roundRect(x - 74, -20, 148, 108, 10);
    context.clip();
    stars(context, x, x - 74, 4, 148, 80, 26);
    if (x < boardWidth / 2) moon(context, x + 30, 62, 17);
    disc(context, terrain.jungle, x - 40, 104, 54, 34);
    disc(context, terrain.thicket, x + 44, 108, 60, 30);
    context.restore();
    block(context, terrain.capShade, x - 4, -20, 8, 112, 0);
    block(context, terrain.cap, x - 94, 92, 188, 10, 5);
    for (const side of [-1, 1]) shape(context, terrain.tile, [[x + side * 92, -20], [x + side * 46, -20], [x + side * 62, 40], [x + side * 90, 86]], 18);
};

const clockAt = { x: 1170, y: 76 };
const paintClock = (context: Paint) => {
    const { x, y } = clockAt;
    disc(context, terrain.timber, x, y, 38);
    disc(context, terrain.sail, x, y, 31);
    for (let hour = 0; hour < 12; hour++) disc(context, terrain.slab, x + Math.cos((hour * Math.PI) / 6) * 25, y + Math.sin((hour * Math.PI) / 6) * 25, 2);
    for (const side of [-1, 1]) line(context, terrain.timber, strokes.thin, [[x + side * 15, y + 1], [x + side * 9, y + 7], [x + side * 4, y + 1]]);
    line(context, terrain.timber, strokes.thin, [[x - 4, y + 14], [x, y + 18], [x + 4, y + 14]]);
    line(context, terrain.timber, strokes.ring, [[x, y - 4], [x + 2, y - 15]]);
    line(context, terrain.timber, strokes.thin, [[x, y - 4], [x - 2, y - 22]]);
};

const paintFridge = (context: Paint) => {
    block(context, terrain.drift, 1668, 4, 138, 174, 14);
    block(context, terrain.cap, 1682, 14, 90, 156, 8);
    block(context, colours.accent, 1690, 22, 76, 140, 6);
    for (const shelf of [58, 98, 136]) block(context, terrain.capShade, 1690, shelf, 76, 4, 2);
    for (const [tone, x, y, wide, high] of [[terrain.tile, 1696, 34, 16, 24], [terrain.leaf, 1716, 42, 22, 16], [terrain.gold, 1744, 36, 14, 22], [terrain.sail, 1698, 72, 14, 26], [terrain.gold, 1718, 82, 34, 16], [terrain.bloom, 1696, 112, 26, 24], [terrain.frond, 1730, 116, 28, 20], [terrain.tile, 1700, 144, 54, 16]] as const) block(context, tone, x, y, wide, high, 5);
    shape(context, terrain.drift, [[1776, 4], [1836, 22], [1836, 182], [1776, 178]], 12);
    block(context, terrain.capShade, 1822, 84, 6, 44, 3);
    for (const [tone, x, y] of [[terrain.tile, 1790, 60], [terrain.leaf, 1806, 72], [terrain.gold, 1792, 92]] as const) disc(context, tone, x, y, 5);
};

const ovenAt = { x: 963, y: 145 };
const paintStove = (context: Paint) => {
    block(context, terrain.crag, 868, 98, 190, 80, 8);
    block(context, terrain.drift, 860, 92, 206, 16, 6);
    block(context, colours.chrome, 900, 124, 126, 42, 10);
    block(context, alpha(terrain.lava, 0.5), 908, 130, 110, 30, 8);
    for (const knob of [884, 1042]) disc(context, terrain.capShade, knob, 120, 6);
    block(context, terrain.tile, 884, 54, 70, 38, 9);
    block(context, terrain.capShade, 878, 50, 82, 8, 4);
    disc(context, terrain.timber, 919, 46, 7, 5);
    disc(context, terrain.macaw, 1010, 70, 30, 24);
    block(context, terrain.macaw, 988, 72, 44, 20, 8);
    line(context, terrain.macaw, 9, [[1036, 74], [1052, 66], [1056, 56]]);
    line(context, terrain.timber, 6, [[990, 56], [1010, 32], [1030, 56]]);
};

const paintWall = (context: Paint) => {
    const random = seeded(31);
    block(context, terrain.bank, 0, 0, boardWidth, room.top, 0);
    castShadows(context, 0);
    for (let row = 0; row < 5; row++) for (let x = (row % 2) * -32; x < boardWidth; x += 64) block(context, alpha(terrain.drift, between(random, 0.16, 0.34)), x + 1, row * 24 - 6, 62, 22, 5);
    castShadows(context);
    for (const x of windowsAt) paintWindow(context, x);
    block(context, terrain.trunk, 0, 110, boardWidth, 60, 0);
    for (let x = 92; x < boardWidth; x += 148) {
        block(context, terrain.plank, x + 5, 122, 138, 46, 8);
        block(context, alpha(terrain.timber, 0.4), x + 14, 129, 120, 32, 7);
        disc(context, terrain.gold, x + 74, 136, 5);
    }
    block(context, terrain.drift, -10, 98, boardWidth + 20, 14, 6);
    block(context, terrain.timber, 0, 168, boardWidth, room.top - 168, 0);
    paintStove(context);
    paintFridge(context);
    paintClock(context);
    line(context, terrain.drift, strokes.ring, [[560, 26], [800, 26]]);
    for (const [x, reach] of [[590, 24], [652, 19], [706, 26], [766, 16]]) {
        line(context, terrain.crag, 7, [[x, 28], [x, 52]]);
        disc(context, terrain.crag, x, 54 + reach, reach);
        disc(context, terrain.slate, x, 54 + reach, reach * 0.76);
    }
    for (const [tone, x, high] of [[terrain.tile, 224, 30], [terrain.gold, 254, 38], [terrain.leaf, 286, 26], [terrain.gold, 1268, 34], [terrain.tile, 1300, 26], [terrain.sail, 1330, 40]] as const) {
        block(context, tone, x, 98 - high, 26, high, 7);
        block(context, terrain.timber, x + 3, 92 - high, 20, 8, 3);
    }
    line(context, terrain.drift, 8, [[1440, 98], [1440, 66], [1462, 62], [1466, 78]]);
};

const paintSides = (context: Paint, cats: readonly Walker[]) => {
    for (const side of [0, room.right]) {
        block(context, terrain.plank, side, room.top, room.left, boardHeight, 0);
        for (let board = 0; board < 3; board++) line(context, alpha(terrain.trunk, 0.7), strokes.hair, [[side + 16 + board * 24, room.top], [side + 16 + board * 24, boardHeight]]);
        block(context, terrain.timber, side || room.left - 12, room.top, 12, boardHeight, 0);
    }
    const [left, right] = [36, boardWidth - 36];
    disc(context, terrain.cap, left, 396, 30);
    disc(context, terrain.capShade, left, 396, 20);
    block(context, terrain.trunk, left - 26, 452, 52, 84, 12);
    for (const cloth of [478, 504]) disc(context, terrain.slate, left, cloth, 18, 14);
    for (const slash of [474, 486, 500, 512]) line(context, alpha(terrain.sail, 0.7), strokes.thin, [[left - 8, slash + 3], [left + 8, slash - 3]]);
    disc(context, terrain.tile, left, 740, 26);
    for (let leaf = 0; leaf < 7; leaf++) disc(context, leaf % 2 ? terrain.leaf : terrain.frond, left + Math.cos(leaf * 0.9) * 17, 740 + Math.sin(leaf * 0.9) * 17, 15, 8, leaf * 0.9);
    disc(context, terrain.slate, right, 400, 28);
    disc(context, colours.chrome, right, 400, 21);
    line(context, terrain.slate, 11, [[right, 430], [right, 476]]);
    for (const [tone, x, y] of [[terrain.frond, -12, 716], [terrain.moss, 10, 728], [terrain.leaf, -8, 742]] as const) disc(context, tone, right + x, y, 14);
    for (const [place, { temper }] of cats.entries()) {
        const [x, y, { name }] = [place === 1 ? right : left, place === 2 ? 924 : 838, coats[temper]];
        block(context, [terrain.tile, terrain.slate, terrain.frond][place], x - 35, y - 4, 70, 34, [10, 10, 17, 17]);
        disc(context, terrain.capShade, x, y - 2, 35, 12);
        disc(context, terrain.timber, x, y - 2, 28, 8);
        for (const bite of [-14, -3, 9]) disc(context, terrain.crag, x + bite, y - 5, 7, 5);
        drawText(context, name, x, y + 18, { size: 18, weight: 700, align: "center" });
    }
};

const paintHole = (context: Paint, slot: number, { x, y }: Point) => {
    const { colour } = lookOf(slot);
    const against = (wall: number, at: number) => Math.abs(at - wall) < holeReach + 2;
    context.save();
    context.translate(x, y);
    context.rotate(against(room.left, x) ? -Math.PI / 2 : against(room.right, x) ? Math.PI / 2 : against(room.top, y) ? 0 : Math.PI);
    for (const [tone, half, high] of [[terrain.slab, 31, 43], [colours.chrome, 23, 34]] as const) block(context, tone, -half, -holeReach - high, half * 2, high + 4, [half, half, 4, 4]);
    context.restore();
    disc(context, terrain.shade, x, y, holeReach);
    disc(context, alpha(colour, 0.24), x, y, holeReach);
    ring(context, alpha(colour, alphas.others), strokes.ring, x, y, holeReach - strokes.ring / 2);
    for (let stitch = 0; stitch < 24; stitch++) {
        const at = (reach: number): Spot => [x + Math.cos((stitch * Math.PI) / 12) * reach, y + Math.sin((stitch * Math.PI) / 12) * reach];
        line(context, alpha(colour, alphas.soft), strokes.thin, [at(25), at(32)]);
    }
};

const paintIsland = (context: Paint, wide: number, high: number, random: Random) => {
    block(context, terrain.trunk, 0, 0, wide, high, 12);
    block(context, terrain.rock, 0, 0, wide, high - 12, 12);
    context.strokeStyle = alpha(terrain.drift, alphas.soft);
    context.lineWidth = strokes.hair;
    frame(context, 8, 8, wide - 16, high - 28, 10);
    const at = (along: number, across: number): Spot => (wide > high ? [along * wide, across * (high - 12)] : [across * wide, along * (high - 12)]);
    const hob = random() < 0.5 ? 0.24 : 0.76;
    for (const [along, across] of [[-0.1, 0.28], [0.1, 0.28], [-0.1, 0.72], [0.1, 0.72]]) {
        const [x, y] = at(hob + along, across);
        disc(context, colours.chrome, x, y, 21);
        ring(context, terrain.slate, strokes.thin, x, y, 13);
    }
    const [potX, potY] = at(hob + 0.1, 0.28);
    for (const [tone, reach] of [[terrain.tile, 25], [terrain.timber, 19], [terrain.lava, 16]] as const) disc(context, tone, potX, potY, reach);
    const [boardX, boardY] = at(1 - hob, 0.5);
    block(context, terrain.plank, boardX - 40, boardY - 30, 80, 60, 12);
    block(context, terrain.cap, boardX + 20, boardY - 22, 8, 30, 4);
    block(context, terrain.timber, boardX + 20, boardY + 6, 8, 18, 4);
};

const paintTable = (context: Paint, wide: number, high: number, random: Random) => {
    block(context, terrain.tile, 0, 0, wide, high, 22);
    castShadows(context, 0);
    context.save();
    context.beginPath();
    context.roundRect(6, 6, wide - 12, high - 12, 18);
    context.clip();
    for (let x = 0; x < wide; x += 44) block(context, alpha(terrain.sail, 0.2), x, 0, 22, high, 0);
    for (let y = 0; y < high; y += 44) block(context, alpha(terrain.sail, 0.2), 0, y, wide, 22, 0);
    context.restore();
    castShadows(context);
    for (const [along, across] of [[0.24, 0.28], [0.76, 0.28], [0.24, 0.74], [0.76, 0.74]]) {
        const [x, y] = [along * wide, across * high];
        disc(context, terrain.slab, x, y, 25);
        disc(context, terrain.plaster, x, y, 18);
        if (random() < 0.7) disc(context, pick(random, [terrain.leaf, terrain.moss, terrain.slate]), x, y, 12, 9, random() * 3);
    }
    disc(context, terrain.macaw, wide / 2, high / 2, 18);
    for (let petal = 0; petal < 6; petal++) disc(context, petal % 2 ? terrain.frond : terrain.leaf, wide / 2 + Math.cos(petal) * 10, high / 2 + Math.sin(petal) * 10, 8);
};

const paintCrate = (context: Paint, wide: number, high: number, kind: Kind, random: Random) => {
    block(context, terrain.trunk, 0, 0, wide, high, 10);
    block(context, terrain.timber, 8, 8, wide - 16, high - 16, 8);
    for (let y = 22; y < high - 14; y += 25) {
        for (let x = 22; x < wide - 14; x += 25) {
            if (kind === "apples") {
                disc(context, pick(random, [terrain.leaf, terrain.moss]), x, y, 12);
                disc(context, alpha(terrain.cap, 0.4), x - 4, y - 5, 4, 3, -0.6);
                line(context, terrain.timber, strokes.thin, [[x + 1, y - 2], [x + 4, y - 8]]);
            } else for (const [tone, reach] of [[pick(random, [terrain.frond, terrain.pine, terrain.macaw]), 12], [terrain.sail, 6], [terrain.gold, 4]] as const) disc(context, tone, x, y, reach);
        }
    }
};

const paintRound = (context: Paint, kind: Kind, radius: number) => {
    const at = (fold: number, reach: number): Spot => [Math.cos(fold * 0.63) * reach, Math.sin(fold * 0.63) * reach];
    if (kind === "cake") {
        disc(context, terrain.slab, 0, 0, radius);
        disc(context, terrain.slate, 0, 0, radius - 5);
        for (let plate = 0; plate < 5; plate++) {
            disc(context, terrain.rock, ...at(plate * 2, radius - 22), 15);
            disc(context, terrain.slab, ...at(plate * 2, radius - 22), 10);
        }
        for (const [tone, reach] of [[terrain.crag, 35], [terrain.water, 32], [terrain.slate, 23], [terrain.crag, 7]] as const) disc(context, tone, 0, 0, reach);
        return;
    }
    if (kind === "barrel") {
        disc(context, terrain.crag, 0, 0, radius);
        disc(context, terrain.trunk, 0, 0, radius - 5);
        for (let board = -3; board < 4; board++) line(context, terrain.timber, strokes.thin, [[board * 12, -Math.sqrt((radius - 8) ** 2 - (board * 12) ** 2)], [board * 12, Math.sqrt((radius - 8) ** 2 - (board * 12) ** 2)]]);
        ring(context, terrain.crag, strokes.ring, 0, 0, radius - 17);
        disc(context, terrain.timber, 8, 10, 7);
        return;
    }
    if (kind === "plant") {
        disc(context, terrain.tile, 0, 0, radius);
        disc(context, terrain.timber, 0, 0, radius - 8);
        for (let leaf = 0; leaf < 15; leaf++) disc(context, [terrain.frond, terrain.leaf, terrain.canopy][leaf % 3], Math.cos(leaf * 2.4) * (leaf > 8 ? 13 : 25), Math.sin(leaf * 2.4) * (leaf > 8 ? 13 : 25), 19, 9, leaf * 2.4);
        return;
    }
    if (kind === "bin") {
        for (const [tone, reach] of [[terrain.crag, radius], [terrain.drift, radius - 4], [terrain.crag, radius - 11], [terrain.drift, radius - 13]] as const) disc(context, tone, 0, 0, reach);
        block(context, terrain.slate, -14, -4, 28, 8, 4);
        return;
    }
    disc(context, kind === "sack" ? terrain.thatch : terrain.trunk, 0, 0, radius);
    if (kind === "sack") {
        disc(context, terrain.sand, 0, 0, radius - 5);
        disc(context, terrain.slab, 0, 0, radius - 15);
        for (let fold = 0; fold < 10; fold++) line(context, terrain.thatch, strokes.thin, [at(fold, radius - 13), at(fold, radius - 4)]);
        return;
    }
    disc(context, terrain.tile, 0, 0, radius - 6);
    disc(context, alpha(terrain.bloom, 0.4), -6, -8, radius * 0.45, radius * 0.3, -0.5);
    disc(context, terrain.gold, 0, 0, 4);
};

const paintLong = (context: Paint, kind: Kind, long: number, high: number, random: Random) => {
    if (kind === "dresser") {
        block(context, terrain.trunk, 0, 0, long, high, 10);
        block(context, terrain.plank, 4, 4, long - 8, high - 14, 8);
        for (let x = 34; x < long - 20; x += 46) {
            const reach = between(random, 15, 19);
            disc(context, pick(random, [terrain.macaw, terrain.tile, terrain.frond, terrain.plaster]), x, high / 2 - 4, reach);
            disc(context, random() < 0.5 ? terrain.plaster : terrain.thatch, x, high / 2 - 4, reach * 0.66);
            disc(context, terrain.timber, x, high / 2 - 4, reach * 0.22);
        }
    }
    if (kind === "bench") {
        block(context, terrain.timber, 0, 0, long, high, 14);
        for (const y of [5, 23, 41]) block(context, terrain.plank, 5, y, long - 10, 15, 6);
        for (const x of [12, long - 76]) {
            block(context, terrain.tile, x, 8, 64, high - 16, 16);
            for (const dot of [20, 44]) disc(context, terrain.gold, x + dot, high / 2, 4);
        }
    }
    if (kind === "trolley") {
        for (const x of [14, long - 14]) for (const y of [4, high - 4]) disc(context, colours.chrome, x, y, 9);
        block(context, terrain.crag, 0, 4, long, high - 8, 16);
        block(context, terrain.drift, 6, 10, long - 12, high - 20, 12);
        disc(context, terrain.macaw, 48, high / 2, 24);
        disc(context, terrain.slate, 48, high / 2, 15);
        disc(context, terrain.drift, 48, high / 2, 5);
        line(context, terrain.macaw, 10, [[70, high / 2 - 4], [86, high / 2 - 12]]);
        for (const [x, y] of [[106, 30], [124, 58], [94, 64]]) {
            disc(context, terrain.plaster, x, y, 13);
            disc(context, terrain.trunk, x, y, 8);
        }
    }
    if (kind === "washer") {
        block(context, terrain.crag, 0, 0, long, high, 16);
        block(context, terrain.rock, 0, 0, long, high - 10, 16);
        disc(context, terrain.slate, long / 2, 58, 34);
        disc(context, terrain.water, long / 2, 58, 26);
        for (const [tone, x, y] of [[terrain.bloom, -8, 4], [terrain.macaw, 9, -5], [terrain.sail, 4, 11]] as const) disc(context, tone, long / 2 + x, 58 + y, 12, 8, x);
        for (const x of [18, 34]) disc(context, terrain.capShade, x, 15, 5);
        block(context, terrain.leaf, long - 42, 10, 26, 9, 4);
    }
};

const paintPiece = (context: Paint, piece: Piece) => {
    const random = luckAt(piece.x, piece.y);
    const { x, y, width, height } = boxOf(piece);
    shade(context, x + width / 2, y + height / 2 + 2, width * 0.55, height * 0.58);
    context.save();
    context.translate(piece.x, piece.y);
    if (piece.radius !== undefined) paintRound(context, piece.kind, piece.radius);
    else if (piece.kind === "island") paintIsland(context, width, height, random);
    else if (piece.kind === "table") paintTable(context, width, height, random);
    else if (piece.kind === "apples" || piece.kind === "bottles") paintCrate(context, width, height, piece.kind, random);
    else {
        if (height > width) context.transform(0, 1, -1, 0, width, 0);
        paintLong(context, piece.kind, Math.max(width, height), Math.min(width, height), random);
    }
    context.restore();
};

const paintKitchen = (context: Paint, view: MidnightSnackView) => {
    flood(context, terrain.shade);
    paintTiles(context, kitchens[view.look]);
    paintWall(context);
    paintSides(context, view.cats);
    block(context, terrain.timber, 0, room.bottom, boardWidth, boardHeight, 0);
    block(context, terrain.plank, 0, room.bottom + 12, boardWidth, boardHeight, 0);
    shade(context, boardWidth / 2, room.top + 2, boardWidth / 2, 18, 0, 0.5);
    flood(context, "rgba(14, 20, 48, 0.34)");
    for (const x of windowsAt) paintMoonlight(context, x);
    for (const x of windowsAt) drawGlow(context, x, 50, 150, colours.accent);
    for (const [y, reach] of [[90, 190], [200, 130]]) drawGlow(context, 1730, y, reach, colours.accent);
    drawGlow(context, ovenAt.x, ovenAt.y, 110, terrain.lava);
    for (const [slot, hole] of Object.entries(view.starts)) paintHole(context, Number(slot), hole);
    for (const piece of view.furniture) paintPiece(context, piece);
    vignette(context, 0.35);
};

const dull = (context: Paint, furniture: readonly Piece[]) => {
    for (const { x, y, radius } of furniture.filter((piece) => piece.radius !== undefined)) shade(context, x, y, radius! * 0.76);
    context.fillStyle = "rgba(14, 20, 48, 0.075)";
    for (let inset = 1; inset < 14; inset += 4) {
        context.beginPath();
        for (const piece of furniture) if (piece.radius === undefined) context.roundRect(piece.x + inset, piece.y + inset, piece.width - inset * 2, piece.height - inset * 2, 12);
        context.fill();
    }
};

const drawLetterZ = (context: Paint, x: number, y: number, reach: number, strength: number) => {
    context.globalAlpha = strength;
    line(context, terrain.cap, strokes.thin, [[x - reach, y - reach], [x + reach, y - reach], [x - reach, y + reach], [x + reach, y + reach]]);
    context.globalAlpha = 1;
};

const nightAt = { clock: clockAt, oven: ovenAt, tap: { x: 1466, y: 80 } };
const drawNight = (context: Paint, now: number, { clock, oven, tap }: typeof nightAt) => {
    for (let letter = 0; letter < 3; letter++) {
        const rise = (now / 3200 + letter / 3) % 1;
        const [x, y, reach] = [clock.x + 34 + rise * 34, clock.y - 8 - rise * 36, 5 + rise * 5];
        drawLetterZ(context, x, y, reach, Math.sin(rise * Math.PI) * alphas.soft);
    }
    context.globalAlpha = 0.5 + 0.2 * Math.sin(now / 700);
    drawGlow(context, oven.x, oven.y, 90, terrain.lava);
    context.globalAlpha = 1;
    const fallen = (now / 1500) % 1;
    if (fallen < 0.4) disc(context, colours.accent, tap.x, tap.y + (fallen / 0.4) ** 2 * 18, 2.5, 3.5);
};

const traceLight = (context: Paint, cat: Cat, furniture: readonly Piece[]) => {
    const rays = cat.cone > 1 ? 64 : 16;
    const turns = Array.from({ length: rays * 2 + 1 }, (_, ray) => ((ray - rays) / rays) * cat.cone);
    for (const piece of furniture) {
        const { x, y, width, height } = boxOf(piece);
        if (Math.hypot(x + width / 2 - cat.x, y + height / 2 - cat.y) > cat.sight + width) continue;
        const angles = piece.radius === undefined ? [[x, y], [x + width, y], [x, y + height], [x + width, y + height]].map(([left, top]) => Math.atan2(top - cat.y, left - cat.x)) : [-1, 1].map((side) => Math.atan2(piece.y - cat.y, piece.x - cat.x) + side * Math.asin(Math.min(1, piece.radius / apart(piece, cat))));
        turns.push(...angles.flatMap((angle) => [angle - 0.001, angle + 0.001]).map((angle) => angleBetween(cat.gaze, angle)).filter((turn) => Math.abs(turn) < cat.cone));
    }
    context.beginPath();
    context.arc(cat.x, cat.y, nearSight, cat.gaze + cat.cone, cat.gaze - cat.cone + Math.PI * 2);
    for (const turn of turns.sort((one, other) => one - other)) {
        const reach = Math.max(nearSight, reachOf(cat, cat.gaze + turn, furniture));
        context.lineTo(cat.x + Math.cos(cat.gaze + turn) * reach, cat.y + Math.sin(cat.gaze + turn) * reach);
    }
    context.closePath();
};

const drawLight = (context: Paint, cat: Cat, { furniture, starts }: MidnightSnackView) => {
    context.save();
    context.beginPath();
    context.rect(room.left, room.top, room.right - room.left, room.bottom - room.top);
    for (const { x, y } of Object.values(starts)) {
        context.moveTo(x + holeReach, y);
        context.arc(x, y, holeReach, 0, Math.PI * 2);
    }
    context.clip("evenodd");
    traceLight(context, cat, furniture);
    context.globalAlpha = cat.shines;
    const glow = context.createRadialGradient(cat.x, cat.y, 0, cat.x, cat.y, cat.sight);
    for (const [share, strength] of cat.cone > 1 ? [[0, 0.5], [0.4, 0.34], [1, 0.3]] : [[0, 0.8], [0.5, 0.6], [1, 0.42]]) glow.addColorStop(share, alpha(colours.warning, strength));
    context.fillStyle = glow;
    context.fill();
    context.lineJoin = "round";
    context.lineWidth = strokes.thin;
    context.strokeStyle = colours.warning;
    if (cat.cone < 1) context.stroke();
    context.restore();
};

const [hindReach, hindEdge] = [92, 34];
const bodies = new Map<Temper, { turn: number; at: number }>();
const bodyOf = ({ x, y, body }: Cat, temper: Temper, now: number): number => {
    const last = bodies.get(temper);
    if (last?.at === now) return last.turn;
    const isFree = (turn: number) => {
        const [hindX, hindY] = [x - Math.cos(turn) * hindReach, y - Math.sin(turn) * hindReach];
        return hindX > room.left + hindEdge && hindX < room.right - hindEdge && hindY > room.top + hindEdge && hindY < room.bottom - hindEdge;
    };
    const lean = last && angleBetween(body, last.turn) < 0 ? -1 : 1;
    let turn = body;
    for (let off = 0; off < Math.PI && !isFree(turn); off += 0.02) turn = isFree(body + lean * off) ? body + lean * off : body - lean * off;
    const since = last ? now - last.at : 0;
    if (last && since > 0 && since < 300) turn = last.turn + clamp(angleBetween(last.turn, turn), -since * 0.008, since * 0.008);
    bodies.set(temper, { turn, at: now });
    return turn;
};

const drawCat = (context: Paint, { x, y, body, gaze, walks, asleep }: Cat, temper: Temper, landed: number, now: number) => {
    const { fur, dark, ears = 1, eyes = 1 } = coats[temper];
    const size = ease(landed / 350);
    if (size <= 0) return;
    context.save();
    context.translate(x, y - (1 - size) * 90);
    context.scale(0.6 + size * 0.4, 0.6 + size * 0.4);
    shade(context, 9 - 50 * Math.cos(body), 13 - 50 * Math.sin(body), 74, 40, body, 0.55);
    context.rotate(body);
    context.save();
    context.translate(-90, 0);
    for (let part = 0; part < 7; part++) {
        context.rotate(0.3 * Math.sin(now / 520 - part * 0.55));
        line(context, part === 6 ? dark : fur, 15 - part * 0.8, [[0, 0], [-12, 0]]);
        if (part % 2) line(context, alpha(dark, alphas.others), 5, [[-4, part * 0.4 - 6], [-4, 6 - part * 0.4]]);
        context.translate(-11.5, 0);
    }
    context.restore();
    for (const [along, side, phase] of [[-12, -1, 0], [-12, 1, Math.PI], [-84, -1, Math.PI], [-84, 1, 0]]) disc(context, fur, along + (walks ? Math.sin(now / 130 + phase) * 11 : 0), side * 25, 14, 9);
    disc(context, domed(context, fur, -50, 0, 52), -50, 0, 54, 30);
    for (const [along, wide] of [[-84, 13], [-64, 17], [-44, 18], [-26, 15]]) line(context, alpha(dark, alphas.others), 9, [[along - 5, -wide], [along + 4, 0], [along - 5, wide]]);
    context.rotate(gaze - body);
    for (const side of [-1, 1]) {
        shape(context, dark, [[-12, side * 8], [-2 * ears, side * 27 * ears], [-30 * ears, side * 36 * ears]], 9);
        shape(context, terrain.bloom, [[-13, side * 14], [-7 * ears, side * 24 * ears], [-23 * ears, side * 29 * ears]], 6);
    }
    if (temper === "patrol") {
        line(context, terrain.tile, 9, [[-30, -19], [-34, 0], [-30, 19]]);
        disc(context, colours.warning, -35, 0, 6);
    }
    disc(context, domed(context, fur, 0, 0, 29), 0, 0, 28, 30);
    if (temper === "watcher") disc(context, alpha(dark, alphas.others), 10, 0, 19, 23);
    for (const stripe of [-10, 0, 10]) line(context, alpha(dark, alphas.others), 6, [[-20, stripe], [-8, stripe * 0.8]]);
    disc(context, terrain.cap, 19, 0, 12, 14);
    disc(context, terrain.bloom, 29, 0, 4, 5);
    for (const side of [-1, 1]) {
        if (asleep) line(context, colours.chrome, strokes.thin, [[8, side * 8], [13, side * 14], [8, side * 20]]);
        else {
            disc(context, colours.warning, 11, side * 14, 8 * eyes, 8.5 * eyes);
            disc(context, colours.chrome, 13, side * 14, 5.5 * eyes, 2.8 * eyes);
            disc(context, "#ffffff", 9, side * 14 - 2.5, 1.8);
        }
        for (const lean of [-4, 4]) line(context, alpha(terrain.cap, 0.7), 1.6, [[20, side * 8 + lean / 2], [28, side * 24 + lean], [22, side * 38 + lean * 2]]);
    }
    context.restore();
    for (let letter = 0; asleep && letter < 3; letter++) {
        const rise = (now / 2000 + letter / 3) % 1;
        drawLetterZ(context, x + 20 + rise * 40, y - 36 - rise * 46, 6 + rise * 6, Math.sin(rise * Math.PI));
    }
};

const told = { light: "Lights On", plate: "Plate Down", jar: "Cookie Jar", lullaby: "Lullaby", dark: "Lights Out" } as const;
const drawHappenings = (context: Paint, view: MidnightSnackView, time: number) => {
    for (const { kind, at } of view.happens) drawSoon(context, told[kind], at - time, toldAhead, kind === "light" ? undefined : colours.tonal);
    drawSoon(context, "New Cat", newcomerAt - time);
};

const drawUnder = (context: Paint, happens: readonly Happening[], time: number) => {
    for (const { kind, at, x, y } of happens) {
        const age = time - at;
        if (age < 0 || age > happenings[kind]) continue;
        const strength = Math.min(1, age / 300, (happenings[kind] - age) / 400);
        if (kind === "light") flood(context, `rgba(255, 238, 196, ${age < lightAfter ? (Math.floor(age / 140) % 3 ? 0.02 : 0.16) : 0.2 * strength})`);
        if (kind === "dark") flood(context, `rgba(4, 7, 22, ${0.58 * strength})`);
        if (kind !== "plate" && kind !== "jar") continue;
        context.save();
        context.translate(x, y);
        context.globalAlpha = Math.min(1, (happenings[kind] - age) / 500);
        const spread = ease(age / 220);
        for (let spark = 0; spark < 10 && age < 400; spark++) line(context, alpha("#ffffff", 1 - age / 400), strokes.thin, [[Math.cos(spark * 0.63) * (30 + spread * 40), Math.sin(spark * 0.63) * (30 + spread * 40)], [Math.cos(spark * 0.63) * (40 + spread * 60), Math.sin(spark * 0.63) * (40 + spread * 60)]]);
        if (kind === "plate") for (let shard = 0; shard < 7; shard++) {
            context.save();
            context.rotate(shard * 0.9);
            context.translate(8 + spread * (18 + (shard % 3) * 9), 0);
            context.rotate(shard * 1.7);
            shape(context, terrain.cap, [[-13, -9], [12, -12], [9, 11], [-8, 9]], 6);
            shape(context, colours.accent, [[-6, -4], [6, -6], [5, 5], [-4, 5]], 4);
            context.restore();
        }
        else {
            shade(context, 0, 8, 46, 26);
            context.rotate(-0.4);
            block(context, terrain.macaw, -36, -23, 58, 46, 17);
            block(context, terrain.cap, 18, -18, 9, 36, 4);
            disc(context, colours.chrome, 27, 0, 7, 15);
            for (const bite of [-18, -2]) disc(context, terrain.cap, bite, 0, 6);
            disc(context, terrain.tile, 62 + spread * 14, 12, 15, 17);
        }
        context.restore();
    }
};

const drawCheese = (context: Paint, now: number) => {
    drawGlow(context, 0, 0, 62 + Math.sin(now / 260) * 6, colours.warning);
    if (drawTreat(context, 4, 0)) return;
    shade(context, 0, 10, 26, 13);
    context.translate(0, Math.sin(now / 420) * 3);
    shape(context, colours.coin, [[-25, 2], [25, -4], [24, 16], [-24, 16]], 7);
    context.fillStyle = domed(context, colours.warning, 0, -4, 24);
    context.beginPath();
    context.moveTo(-22, 6);
    context.quadraticCurveTo(-28, 1, -20, -3);
    context.lineTo(10, -18);
    context.quadraticCurveTo(24, -22, 25, -5);
    context.quadraticCurveTo(26, 4, 18, 4);
    context.fill();
    for (const [x, y, reach] of [[-5, -1, 4], [10, -9, 5], [14, 10, 3.5], [-9, 11, 3]]) disc(context, alpha(terrain.tile, alphas.others), x, y, reach, reach * 0.8);
};

const foods = [colours.warning, terrain.cap, terrain.bloom, terrain.lava];
const paintCrumb = (context: Paint, food: number, turned: number, light: CanvasGradient) => {
    shade(context, 0, 5, 18, 12);
    context.rotate(turned);
    if (food === 1) {
        for (const [x, y, size] of [[-7, 3, 8], [7, 3, 8], [0, -7, 9], [0, 3, 8]]) disc(context, light, x, y, size);
        for (const [x, y] of [[-5, 4], [6, 1], [0, -5]]) disc(context, colours.warning, x, y, 2.6);
    } else if (food === 3) {
        shape(context, terrain.lava, [[-13, -8], [13, -8], [0, 17]], 13);
        disc(context, light, 0, -2, 12, 10);
        for (const [x, y] of [[-5, -1], [4, -2], [0, 6]]) disc(context, colours.warning, x, y, 1.6);
        for (const lean of [-0.7, 0, 0.7]) disc(context, terrain.leaf, lean * 11, -10, 7, 3.5, lean);
    } else {
        disc(context, light, 0, 0, 14, 13);
        if (food === 2) disc(context, terrain.timber, 0, 0, 4.5);
        for (let chip = 0; chip < (food ? 6 : 4); chip++) disc(context, food ? [colours.warning, colours.accent, terrain.sail][chip % 3] : terrain.timber, Math.cos(chip * (food ? 1.05 : 2.1)) * (food ? 9 : chip * 3), Math.sin(chip * (food ? 1.05 : 2.1)) * (food ? 8.5 : chip * 3), food ? 1.7 : 2.5);
    }
};
const drawCrumb = (context: Paint, crumb: Crumb, lights: readonly CanvasGradient[], now: number) => {
    const grown = ease((now - crumb.born) / 260);
    if (grown <= 0) return;
    const bob = lure(context, crumb.x, crumb.y, reachFor(crumb), now, grown);
    context.save();
    context.translate(crumb.x, crumb.y + bob);
    context.scale(grown * 1.32, grown * 1.32);
    if (crumb.cheese) drawCheese(context, now);
    else {
        const random = luckAt(crumb.x, crumb.y);
        const [food, turned] = [whole(random, 0, 3), between(random, -0.8, 0.8)];
        if (!drawTreat(context, food, Math.round(turned * 1.25))) paintCrumb(context, food, turned, lights[food]);
    }
    context.restore();
    if (crumb.cheese) shine(context, crumb.x, crumb.y + bob, 34, litOnce(now - crumb.born - 260));
};

const tails = new Map<number, Point>();
const tailLength = 38;
const drawMouse = (context: Paint, slot: number, { x, y }: Point, now: number) => {
    const last = tails.get(slot) ?? { x: x + 20, y: y + 26 };
    const off = apart(last, { x, y }) || 1;
    const [wayX, wayY] = [(last.x - x) / off, (last.y - y) / off];
    tails.set(slot, { x: x + wayX * tailLength, y: y + wayY * tailLength });
    const wag = Math.sin(now / 160 + slot) * 7;
    const at = (far: number, aside: number): Spot => [x + wayX * far - wayY * aside, y + wayY * far + wayX * aside];
    line(context, alpha(terrain.bloom, alphas.others), strokes.ring, [at(18, 0), at(tailLength * 0.7, wag), at(tailLength, -wag)]);
    const light = domed(context, lookOf(slot).colour, x, y - 15, 26);
    for (const side of [-17, 17]) {
        disc(context, light, x + side, y - 15, 11);
        disc(context, terrain.bloom, x + side, y - 14, 6);
    }
};

const drawAlarm = (context: Paint, { x, y }: Point) => {
    line(context, colours.danger, 9, [[x, y - 68], [x, y - 52]]);
    disc(context, colours.danger, x, y - 37, 5);
};

export default {
    id: "midnightSnack",
    title: "Midnight Snack",
    rules: ["Eat crumbs off the floor", "Stay out of the cat's sight", "Mouse holes are safe"],
    blurb: "Steal crumbs behind the cat's back",
    track: "sneak",
    mouse: "run",
    level: true,

    start: (slots, random, goAt, spots) => {
        const starts = holesOf(spots);
        const holes = Object.values(starts);
        const furniture = furnish(random, holes);
        const ways = waysOf(random, furniture, holes);
        const stands = [...ways.keys()].filter((stand) => ways.get(stand)!.length > 3);
        const homes: Point[] = [];
        while (homes.length < (slots.length < twoFrom ? 2 : 3)) homes.push(roomiest(spotTries, [...holes, ...homes], () => pick(random, stands)));
        const moods = shuffle(random, Object.keys(tempers) as Temper[]).slice(0, homes.length).sort((one, other) => Number(other === "patrol") - Number(one === "patrol"));
        const happens = shuffle(random, Object.keys(happenings) as Happening["kind"][]).slice(0, 3).map((kind, place) => ({ kind, at: [13000, 25000, 51000][place] + whole(random, 0, 4000), ...roomiest(spotTries, holes, () => pick(random, stands)) }));
        const game: MidnightSnackGame = {
            random,
            slots,
            goAt,
            endsAt: goAt + length,
            starts,
            look: whole(random, 0, kitchens.length - 1),
            furniture,
            cats: homes.reduce<Walker[]>((cats, home, place) => [...cats, { temper: moods[place], round: roundOf(random, ways, moods[place], home, place === homes.length - 1 ? newcomerAt : 0, cats, happens) }], []),
            happens,
            happened: [],
            joined: false,
            crumbs: [],
            waiting: [{ at: goAt + cheeseFirst, cheese: true }],
            eaten: [],
            caught: {},
            points: zeros(slots),
            litSince: {},
            times: zeros(slots),
        };
        while (game.crumbs.length < crumbsFor(slots.length)) drop(game, {}, goAt);
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        happen(game, now, effects);
        const due = game.waiting.filter(({ at }) => now >= at - lead);
        game.waiting = game.waiting.filter((each) => !due.includes(each));
        for (const { at, cheese } of due) {
            drop(game, positions, Math.max(at, now), cheese);
            if (cheese) effects.push({ kind: "sound", name: "signal", at: Math.max(at, now) });
        }
        const present = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot) && !isStunned(game.caught[slot], now));
        const seenAt = now - mostBehind(lags, present, judgeMost);
        for (const slot of present) {
            if (!isLit(game, positions[slot]!, seenAt)) delete game.litSince[slot];
            else if (seenAt - (game.litSince[slot] ??= seenAt) >= noticeFor) sendHome(game, slot, positions[slot]!, now, effects);
        }
        const eaters = present.filter((slot) => !isStunned(game.caught[slot], now));
        for (const crumb of [...game.crumbs]) {
            const slot = now >= crumb.born ? nearestTo(crumb, eaters, positions, reachFor(crumb)) : null;
            if (slot === null) continue;
            const worth = crumb.cheese ? cheeseWorth : 1;
            game.points[slot] += worth;
            game.crumbs = game.crumbs.filter((other) => other !== crumb);
            if (!crumb.spilt) game.waiting.push(crumb.cheese ? { at: now + cheeseEvery, cheese: true } : { at: now + regrowAfter });
            game.eaten.push({ slot, x: crumb.x, y: crumb.y, at: Math.round(now), worth });
            effects.push({ kind: "sound", name: crumb.cheese ? "gem" : "coin", slot });
        }
        if (game.eaten.length) game.eaten = game.eaten.filter(({ at }) => now < at + popFor);
    },

    view: ({ goAt, endsAt, starts, look, furniture, cats, happens, crumbs, eaten, caught, points }) => ({ goAt, endsAt, starts, look, furniture, cats, happens, crumbs, eaten, caught, points }),

    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => isStunned(game.caught[slot], now)).map((slot) => [slot, { stunned: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls: [...walls, ...view.furniture] }),

    bot: (view, page) => {
        if (page.now < view.goAt) return null;
        const beat = Math.floor(page.now / 700);
        const heedless = page.luck(`heedless ${beat}`) < 0.16;
        const lit = (spot: Point, ahead: number) => !heedless && isLit(view, spot, page.now + ahead);
        const soon = [0, 250, 500].map((ahead) => catsAt(view, page.now + ahead - view.goAt));
        const risky = (spot: Point) => !heedless && soon.some((cats) => isLit(view, spot, page.now, cats));
        const free = (spot: Point) => openWay(page.at, spot, runnerRadius + 3, view.furniture);
        const wanted = view.crumbs
            .filter((crumb) => page.now > crumb.born + 200 + page.luck(`late ${crumb.born} ${crumb.x}`) * 500)
            .map((crumb) => ({ crumb, cost: apart(crumb, page.at) * (0.6 + page.luck(`taste ${beat} ${crumb.x}`) * 0.8) * (crumb.cheese ? 0.4 : 1) }))
            .sort((one, other) => one.cost - other.cost)
            .map(({ crumb }) => crumb);
        if (risky(page.at)) {
            const ways = Array.from({ length: 12 }, (_, way) => ({ x: clamp(page.at.x + Math.cos((way * Math.PI) / 6) * 170, room.left + 20, room.right - 20), y: clamp(page.at.y + Math.sin((way * Math.PI) / 6) * 170, room.top + 20, room.bottom - 20) }));
            const aim = wanted[0] ?? page.at;
            const out = ways.filter((way) => !risky(way) && free(way)).sort((one, other) => apart(one, aim) - apart(other, aim))[0];
            return out ? { ...out, dash: lit(page.at, 0) && page.luck(`dash ${beat}`) < 0.6 } : view.starts[page.slot];
        }
        const quiet = (spot: Point) => [0.35, 0.7, 1].every((share) => !lit({ x: mix(page.at.x, spot.x, share), y: mix(page.at.y, spot.y, share) }, apart(spot, page.at) * share * 1.1));
        const crumb = wanted.find((each) => quiet(each) && free(each));
        if (crumb) return { x: crumb.x + (page.luck(`aside ${crumb.x}`) - 0.5) * 16, y: crumb.y };
        const roam = Array.from({ length: 6 }, (_, way) => ({ x: mix(room.left + 60, room.right - 60, page.luck(`roam ${beat} ${way}`)), y: mix(room.top + 60, room.bottom - 60, page.luck(`roams ${beat} ${way}`)) }));
        return roam.find((spot) => quiet(spot) && free(spot)) ?? null;
    },

    draw: (context, view, page: DrawPage) => {
        const { now, you = -1, positions } = page;
        const time = now - view.goAt;
        const holes = Object.entries(view.starts).map(([slot, hole]) => [hole.x, hole.y, lookOf(Number(slot)).colour] as const);
        const names = view.cats.map(({ temper }) => coats[temper].name);
        const key = JSON.stringify([view.look, names, view.furniture, holes]);
        const cats = catsAt(view, time);
        drawTreat(context, 4, 0);
        if (time < 0 && cats[0]) drawCat(context, { ...cats[0], asleep: true }, view.cats[0].temper, 1000, now);
        const toys = drawToyLayer(context, "midnightSnack", key, (place) => layKitchen(place, view.look, names, view.furniture, holes), nightKitchen);
        if (toys) stirKitchen(context, view.look, now, cats);
        else drawLayer(context, "midnightSnack", key, (layer) => paintKitchen(layer, view), 1.9);
        dull(context, view.furniture);
        drawNight(context, now, toys ? kitchenAt : nightAt);
        drawUnder(context, view.happens, time);
        for (const cat of cats) if (cat.shines) drawLight(context, cat, view);
        const own = positions?.[you];
        const lights = foods.map((colour) => domed(context, colour, 0, 0, 16));
        for (const crumb of view.crumbs) if (!own || now < crumb.born || apart(own, crumb) >= reachFor(crumb)) drawCrumb(context, crumb, lights, now);
        for (const [place, cat] of cats.entries()) {
            const { temper, round } = view.cats[place];
            drawCat(context, { ...cat, body: bodyOf(cat, temper, now) }, temper, round[0][2] ? time - newcomerAt : 1000, now);
        }
        for (const { slot, x, y, at, worth } of view.eaten) {
            const share = (now - at) / popFor;
            for (let bit = 0; bit < 7 && share >= 0 && share < 1; bit++) disc(context, alpha(bit % 2 ? colours.warning : lookOf(slot).colour, 1 - share), x + Math.cos(bit * 0.9) * 34 * ease(share), y + Math.sin(bit * 0.9) * 34 * ease(share), 4 * (1 - share));
            if (worth > 1 || slot === you) drawPop(context, `+${worth}`, x, y - 34, now - at, lookOf(slot).colour);
        }
        for (const [key, spot] of yoursLast(positions, you)) {
            if (!spot) continue;
            const caught = view.caught[Number(key)];
            if (caught) context.globalAlpha = clamp((now - caught.at) / fadeFor, 0, 1);
            drawMouse(context, Number(key), spot, now);
            context.globalAlpha = 1;
            if (!isStunned(caught, now) && isLit(view, spot, now, cats)) drawAlarm(context, spot);
            if (!caught) continue;
            dust(context, terrain.cap, caught.x, caught.y, 46, (now - caught.at) / popFor);
            drawPop(context, caught.lost ? `-${caught.lost}` : "Caught", caught.x, caught.y - 40, now - caught.at, colours.danger);
        }
        drawHappenings(context, view, time);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Cat Toy",
        lines: ["The cat's favorite guest", "Sneaky as a marching band"],
        lowest: false,
        entries: game.slots.filter((slot) => game.times[slot] >= 2).map((slot) => ({ slot, value: game.times[slot], text: `${game.times[slot]} Times Caught` })),
    }),

    luckySpots: (game) => {
        const spots = Array.from({ length: 60 }, (_, place) => ({ x: 200 + (place % 10) * 168, y: 290 + Math.floor(place / 10) * 122 }));
        return spots.filter((spot) => !touchesAny(spot, 50, game.furniture));
    },
} satisfies MiniGame<MidnightSnackGame, MidnightSnackView>;

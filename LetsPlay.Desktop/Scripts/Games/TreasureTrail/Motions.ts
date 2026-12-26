import type { Point } from "../Contract.ts";
import { apart, clamp, mix, smooth } from "../Geometry.ts";
import { boardWidth, ease, hudHeight } from "../Theme.ts";
import type { Board } from "./Map.ts";
import { backFor, caughtAt, landingOf } from "./Turn.ts";
import type { Item, Treasure, Turn, Use } from "./Turn.ts";

export type Move = Turn["moves"][number];
type Jump = Turn["jumps"][number];
export type Struck = Use["struck"][number];
export type Laid = "trap" | "mine" | "banana";

interface Pose extends Point {
    lift: number;
    turn: number;
    size: number;
    wide: number;
    tall: number;
}

export interface Standing extends Pose {
    space: number | null;
    under: Point;
    alpha: number;
    landedAt: number | null;
}

export const tokenFor = 200;
export const laysFor = 420;
export const grabFor = 350;
export const pullFor = 420;
export const settleFor = 220;
const healFor = 370;
const tosses: { [item in Item]?: number } = { rocket: 54, bomb: 74, mine: 98, bowl: 104, ufo: 186 };
export const tossOf = (item: Item): number => tosses[item] ?? 0;
export const healedAt = (use: Use, struck: Struck): number => struck.at + (use.item === "heal" ? healFor : 0);
export const around = Math.PI * 2;
const upright = { lift: 0, turn: 0, size: 1, wide: 1, tall: 1 };

export const part = (age: number, from: number, to: number): number => clamp((age - from) / (to - from), 0, 1);
export const hop = (share: number): number => Math.sin(clamp(share, 0, 1) * Math.PI);
export const spring = (age: number, soft = 0.6, speed = 28): number => {
    if (age <= 0) return 0;
    const [time, swing] = [Math.min(age, 4000) / 1000, speed * Math.sqrt(1 - soft * soft)];
    return 1 - Math.exp(-soft * speed * time) * (Math.cos(swing * time) + ((soft * speed) / swing) * Math.sin(swing * time));
};
const fallen = (age: number, high: number, takes: number): number => {
    const share = age / takes;
    return share < 0 ? high : share < 1 ? high * (1 - share * share) : high * (0.16 * hop((share - 1) / 0.7) + 0.04 * hop((share - 1.7) / 0.4));
};
export const between = (from: Point, to: Point, share: number): Point => ({ x: mix(from.x, to.x, share), y: mix(from.y, to.y, share) });
export const bowed = (from: Point, to: Point, share: number, bow: number): Point => {
    const { x, y } = between(from, to, share);
    const off = (hop(share) * bow) / (apart(from, to) || 1);
    return { x: x - (to.y - from.y) * off, y: y + (to.x - from.x) * off };
};
export const dropped = (from: Point, to: Point, age: number): Point & { grown: number } => {
    const share = part(age, 0, 280);
    const { x, y } = between(from, { x: to.x, y: to.y - 90 }, smooth(share));
    return { x, y: y - 60 * hop(share) + 90 - fallen(age - 280, 90, 130), grown: mix(0.5, 1, share) };
};
export const angleTo = (from: Point, to: Point): number => Math.atan2(to.y - from.y, to.x - from.x);
export const wayTo = (from: Point, to: Point): Point => ({ x: (to.x - from.x) / (apart(from, to) || 1), y: (to.y - from.y) / (apart(from, to) || 1) });

export const sideOf = ({ x }: Point): number => (x > boardWidth - 320 ? -1 : 1);
export const perch = ({ x, y }: Point, up = 78, beside = x - 1): Point => {
    const high = Math.max(up, 122 * part(y, 910, 932));
    return y - high >= hudHeight + 40 ? { x: clamp(x, 60, boardWidth - 60), y: y - high } : { x: x + (x > boardWidth - 260 || (x > 260 && beside > x) ? -92 : 92), y: Math.max(hudHeight + 50, y - 12) };
};
export const magnetAt = ({ x, y }: Point): Point => {
    const beside = smooth(part(y, 296, 236));
    return { x: x + 92 * beside * (1 - 2 * smooth(part(x, 1580, 1700))), y: Math.max(hudHeight + 50, y - mix(154, 77, beside)) };
};
export const bodyOf = ({ x, y }: Point): Point => ({ x, y: y - 12 });
export const machineAt = (from: Point): Point => ({ x: from.x + sideOf(from) * 118, y: Math.max(from.y - 44, hudHeight + 78) });
export const trayOf = (from: Point): Point => ({ x: machineAt(from).x, y: machineAt(from).y + 60 });
export const mouthOf = (from: Point): Point => ({ x: from.x + sideOf(from) * 86, y: Math.max(from.y - 26, hudHeight + 80) });

export const placed = ({ x, y }: Point, space: number | null, more: Partial<Standing> = {}): Standing => ({ x, y, space, under: { x, y }, alpha: 1, landedAt: null, ...upright, ...more });

export const jumpsOf = (turn: Turn, use: Use): Jump[] => turn.jumps.filter((jump) => jump.by === use.item && jump.at >= use.at && jump.at < use.at + 2000);

export const muzzleOf = (from: Point, to: Point, age = Infinity): { angle: number; x: number; up: number; lean: number } => {
    const least = Math.acos(clamp((from.y - hudHeight - 10) / 105, 0, 1));
    const lean = Math.sign(to.x - from.x || 1) * Math.max(least, Math.min(0.8, Math.abs(to.x - from.x) / 700)) * smooth(part(age, 290, 420));
    return { angle: lean - Math.PI / 2, x: Math.sin(lean) * 74, up: Math.cos(lean) * 74 - 6, lean };
};

const funnelTall = 220;
export const eyeOf = (board: Board, whirled: readonly Jump[]): Point => {
    const spots = whirled.map((jump) => board.spaces[jump.from]);
    return { x: clamp(spots.reduce((sum, spot) => sum + spot.x, 0) / spots.length, 220, 1700), y: clamp(spots.reduce((sum, spot) => sum + spot.y, 0) / spots.length, hudHeight + funnelTall + 40, 960) };
};

export const saucerUp = (y: number): number => clamp(y - hudHeight - 36, 62, 150);
export const carriedTo = (share: number): number => smooth(part(share, 0.24, 0.68));

type Flight = (from: Point, to: Point, share: number, age: number, jump: Jump, turn: Turn, board: Board) => Partial<Standing> & Point;

const flights: { [item in Item]?: Flight } = {
    balloon: (from, to, share, age) => {
        const along = smooth(part(share, 0.14, 0.8));
        const floating = part(share, 0, 0.2) - part(share, 0.8, 0.86);
        const ground = between(from, to, along);
        return { ...ground, under: ground, lift: (share < 0.81 ? ease(share / 0.3) : 1 - part(share, 0.81, 1) ** 2) * Math.min(74 + hop(along) * Math.min(90, apart(from, to) * 0.2), Math.max(0, ground.y - hudHeight - 62)), turn: 0.2 * Math.sin(age / 125) * floating };
    },
    swap: (from, to, share) => ({ ...bowed(from, to, smooth(share), Math.min(110, apart(from, to) * 0.22)), lift: hop(share) * 64, turn: around * smooth(share) * Math.sign(to.x - from.x || 1), size: 1 + 0.25 * hop(share) }),
    cannon: (from, to, share) => {
        const muzzle = muzzleOf(from, to);
        const { x, y } = between(from, to, share);
        return { x: x + muzzle.x * (1 - share) ** 2, y, under: { x, y }, lift: Math.min(muzzle.up * (1 - share) + hop(share) * (130 + apart(from, to) * 0.22), Math.max(muzzle.up * (1 - share), y - hudHeight - 60)), turn: muzzle.lean * (1 - share) + around * 2 * share * Math.sign(muzzle.x || 1), size: 0.85 + 0.15 * share + 1.15 * hop(share) };
    },
    twister: (from, to, share, age, jump, turn, board) => {
        const whirled = turn.jumps.filter((each) => each.by === jump.by && each.at === jump.at);
        const [eye, place] = [eyeOf(board, whirled), whirled.indexOf(jump)];
        const [pulled, thrown] = [ease(part(share, place * 0.02, 0.32 + place * 0.02)), smooth(part(share, 0.62 + place * 0.02, 1))];
        const high = 34 + (place % 4) * 42;
        const angle = (place * around) / whirled.length + age / 70;
        const reach = 34 + high * 0.34;
        const held = { x: eye.x + Math.cos(angle) * reach, y: eye.y + Math.sin(angle) * reach * 0.3 };
        return { ...(thrown > 0 ? between(held, to, thrown) : between(from, held, pulled)), lift: high * pulled * (1 - thrown) + hop(thrown) * 60, turn: around * 3 * share };
    },
    ufo: (from, to, share, age) => {
        const carried = carriedTo(share);
        const spot = between(from, to, carried);
        const held = Math.min(ease(part(share, 0, 0.25)), 1 - part(share, 0.7, 1) ** 2);
        return { ...spot, under: spot, lift: held * Math.max(14, mix(saucerUp(from.y), saucerUp(to.y), carried) - 62), turn: 0.35 * Math.sin(age / 85) * held, size: 1 - 0.12 * held };
    },
};

export const flightOf = (board: Board, turn: Turn, jump: Jump, now: number): Standing => {
    const [from, to] = [board.spaces[jump.from], board.spaces[jump.to]];
    const age = now - jump.at;
    const share = age / jump.takes;
    if (share >= 1 || jump.from === jump.to) return placed(to, jump.to, { landedAt: jump.at + jump.takes });
    if (jump.by) return placed(from, null, { landedAt: jump.at + jump.takes, under: between(from, to, smooth(share)), ...flights[jump.by]!(from, to, share, age, jump, turn, board) });
    const [gone, back] = [part(share, 0, 0.26), part(share, 0.78, 1)];
    return back > 0 ? placed(to, jump.to, { size: spring(age - jump.takes * 0.78, 0.6, 40) }) : placed(from, null, { turn: Math.PI / 2, size: 1 - ease(gone), alpha: gone < 1 ? 1 : 0 });
};

type Sway = Partial<Pose>;

const rock = (age: number) => Math.exp(-age / 130) * Math.cos(age / 75);
const flung = (age: number, high: number, takes: number, turns = 0): Sway => {
    if (age < 0) return {};
    const [start, thud] = [Math.exp(-age / 70), age < takes ? 0 : Math.exp((takes - age) / 80)];
    return { lift: hop(age / takes) * high + hop((age - takes) / (takes * 0.45)) * high * 0.14, turn: around * turns * ease(age / takes), wide: 1 - 0.1 * start + 0.18 * thud, tall: 1 + 0.12 * start - 0.15 * thud };
};
const pushed = (age: number, takes: number, away: Point, far: number) => ({ x: away.x * far * hop(age / takes), y: away.y * far * 0.6 * hop(age / takes) });
const thrownOff = (age: number, takes: number, { x, y }: Point, far: number) => pushed(age, takes, { x, y: Math.max(0, y) }, far);
const tugged = (age: number, away: Point): Sway => ({ ...pushed(age, 240, away, -14), turn: -0.22 * away.x * rock(age), lift: hop(age / 200) * 8 });

const reactions: { [item in Item]?: (age: number, away: Point, side: number) => Sway } = {
    sling: (age, away, side) => ({ x: away.x * 20 * rock(age), y: away.y * 12 * rock(age), turn: 0.6 * side * rock(age), wide: 1 - 0.14 * Math.exp(-age / 90) }),
    rocket: (age, _, side) => flung(age, tossOf("rocket"), 440, side),
    bomb: (age, away, side) => ({ ...flung(age, tossOf("bomb"), 520, side), ...thrownOff(age, 520, away, 34) }),
    storm: (age) => (age < 170 ? { tall: 1.16, wide: 0.88, lift: 7 } : flung(age - 170, 18, 210)),
    bowl: (age, away, side) => ({ ...flung(age, tossOf("bowl"), 600, side * 2), ...thrownOff(age, 600, away, 50) }),
    fireworks: (age) => (age < 90 ? { tall: 0.8, wide: 1.16 } : flung(age - 90, 22, 250)),
    mine: (age, _, side) => flung(age, tossOf("mine"), 600, side),
    trap: (age, _, side) => ({ lift: hop(age / 170) * 26 + hop((age - 170) / 150) * 16 + hop((age - 320) / 130) * 8, turn: 0.2 * side * Math.sin(age / 55) * (1 - part(age, 0, 450)) }),
    banana: (age, away, side) => {
        const [slid, up] = [ease(age / 420), smooth(part(age, 760, 940))];
        return { x: away.x * 34 * slid * (1 - up), y: away.y * 26 * slid * (1 - up) + 3 * slid * (1 - up), lift: hop(age / 380) * 20 + hop(up) * 14, turn: side * (around * 1.25 * slid - (around / 4) * up), wide: 1 + 0.16 * Math.exp(-Math.abs(age - 400) / 70), tall: 1 - 0.14 * Math.exp(-Math.abs(age - 400) / 70) };
    },
    whistle: (age) => flung(age, 26, 260),
    trade: (age) => flung(age, 14, 200),
    heal: (age) => flung(age - 330, 14, 220),
    pocket: tugged,
    purse: tugged,
    thief: tugged,
};

const readies: { [item in Item]?: (age: number, aim: number) => Sway } = {
    boots: (age) => flung(age - tokenFor, 18, 220),
    quake: (age) => (age < 60 ? {} : flung(age - 60, 46, 150)),
    sling: (age, aim) => ({ x: aim * (age < 430 ? -10 * ease(part(age, 200, 400)) : 8 * rock(age - 430)) }),
    bowl: (age, aim) => (age < 250 ? { turn: -0.3 * aim * ease(part(age, 60, 220)), x: -8 * aim * part(age, 60, 220) } : { turn: 0.3 * aim * rock(age - 250) }),
    whistle: (age) => (age < 250 ? { wide: 1 + 0.16 * part(age, 120, 250), tall: 1 + 0.06 * part(age, 120, 250) } : { wide: 1 - 0.12 * rock(age - 250), tall: 1 + 0.08 * rock(age - 250) }),
    banana: (age, aim) => ({ turn: 0.3 * aim * hop(part(age, 160, 330)) }),
};

export const cameFrom = (board: Board, use: Use, place: number): Point => {
    const { space, slot } = use.struck[place];
    const [road, back] = [[use.from, ...(use.way ?? [])], place > 0 && slot === use.slot && use.struck[place - 1].guard === "mirror"];
    return wayTo(board.spaces[back ? use.struck[place - 1].space : use.way ? road[Math.max(0, road.indexOf(space) - 1)] : use.from], board.spaces[space]);
};

const swayed = (treasure: Treasure, board: Board, slot: number, now: number): Sway => {
    const { uses, moves, jumps } = treasure.turn!;
    const coming = jumps.find((jump) => jump.slot === slot && jump.by && now < jump.at && now > jump.at - 130);
    if (coming && coming.by !== "cannon" && coming.by !== "ufo") return { tall: 1 - 0.15 * part(now, coming.at - 130, coming.at), wide: 1 + 0.12 * part(now, coming.at - 130, coming.at) };
    const hits = [
        ...uses.flatMap((use) => use.struck.flatMap((struck, place) => (struck.slot === slot ? [{ item: use.item, at: struck.at, struck, blocked: struck.guard !== null, out: struck.hurt?.out ?? false, away: cameFrom(board, use, place) }] : []))),
        ...moves.flatMap((move) => (move.slot === slot && (move.found === "trap" || move.found === "mine" || move.found === "banana") ? [{ item: move.found, at: landingOf(move), struck: null, blocked: move.blocked, out: move.hurt?.out ?? false, away: wayTo(board.spaces[move.path.at(-2) ?? move.from], board.spaces[move.path.at(-1) ?? move.from]) }] : [])),
    ].filter((each) => now >= each.at && now < each.at + 1000);
    const last = hits.toSorted((one, other) => one.at - other.at).at(-1);
    if (last) {
        const age = now - last.at;
        const side = last.away.x < 0 ? -1 : 1;
        if (last.blocked) return { x: last.away.x * 7 * rock(age), y: last.away.y * 5 * rock(age) };
        const sway = reactions[last.item]?.(age, last.away, side) ?? {};
        return last.out ? { ...sway, turn: (sway.turn ?? 0) + (side * Math.PI * part(age, 330, 560) ** 2) / 2 } : sway;
    }
    const own = uses.findLast((use) => use.slot === slot && now >= use.at && now < use.at + 900);
    if (!own) return {};
    const age = now - own.at;
    const shot = own.item === "cannon" ? jumpsOf(treasure.turn!, own)[0] : undefined;
    if (shot && now < shot.at) {
        const [muzzle, inside] = [muzzleOf(board.spaces[shot.from], board.spaces[shot.to], age), ease(part(age, 190, 300))];
        return { x: muzzle.x * inside, lift: muzzle.up * inside + hop(part(age, 170, 310)) * 34, turn: muzzle.lean, size: 1 - 0.15 * inside };
    }
    const goal = own.struck[0]?.space ?? own.way?.[0];
    return readies[own.item]?.(age, goal === undefined ? 1 : Math.sign(board.spaces[goal].x - board.spaces[own.from].x) || 1) ?? {};
};

export const swayedBy = (treasure: Treasure, board: Board, slot: number, stands: Standing, now: number): Standing => {
    if (!treasure.turn || stands.space === null) return stands;
    const { x = 0, y = 0, lift = 0, turn = 0, size = 1, wide = 1, tall = 1 } = swayed(treasure, board, slot, now);
    return { ...stands, x: stands.x + x, y: stands.y + y, lift: stands.lift + lift, turn: stands.turn + turn, size: stands.size * size, wide: stands.wide * wide, tall: stands.tall * tall };
};

export const lastsUntil = (turn: Turn, use: Use): number => {
    const { go, moves } = turn;
    const same = go?.slot === use.slot && use.at >= go.startedAt;
    const last = moves.findLast((move) => move.slot === use.slot && move.at >= use.at && (same || go?.slot !== use.slot || move.at < go.startedAt));
    return same && (go.left > 0 || !last) ? Infinity : (last ? landingOf(last) : use.at) + 400;
};

export const asShown = (treasure: Treasure, now: number): Treasure => {
    if (!treasure.turn) return treasure;
    const { uses, moves, haunt } = treasure.turn;
    const struck = uses.flatMap((use) => use.struck.map((each) => ({ ...each, item: use.item })));
    const walking = moves.filter((move) => now < landingOf(move));
    const early = (item: Item) => uses.filter((use) => use.item === item && now < use.at + tokenFor).map((use) => use.slot);
    const held = (guard: Struck["guard"], blocked: readonly number[] = []) => [...struck.filter((each) => each.guard === guard && now < each.at).map((each) => each.slot), ...blocked];
    const coming = (item: Item) => struck.filter((each) => each.item === item && !each.guard && now < each.at).map((each) => each.slot);
    const laid = (item: Laid, lying: Treasure["traps"]) => {
        const shown = { ...lying };
        for (const use of uses) if (use.item === item && now < use.at + laysFor) delete shown[use.from];
        for (const move of walking) if (move.found === item) shown[move.path.at(-1)!] = move.owner!;
        return shown;
    };
    return {
        ...treasure,
        shields: [...new Set([...treasure.shields.filter((slot) => !early("shield").includes(slot)), ...held("shield", [...walking.filter((move) => move.blocked).map((move) => move.slot), ...(haunt?.blocked && now < caughtAt(haunt) ? [haunt.caught!] : [])])])],
        mirrors: [...new Set([...treasure.mirrors.filter((slot) => !early("mirror").includes(slot)), ...held("mirror")])],
        slowed: treasure.slowed.filter((slot) => !coming("slow").includes(slot)),
        whistled: treasure.whistled !== null && coming("whistle").includes(treasure.whistled) ? null : treasure.whistled,
        traps: laid("trap", treasure.traps),
        mines: laid("mine", treasure.mines),
        bananas: laid("banana", treasure.bananas),
    };
};

export const backAt = (use: Use, struck: Struck): number | null => (struck.guard === "mirror" && use.struck.some((each) => each.slot === use.slot && each.at === struck.at + backFor) ? struck.at + backFor : null);

export const takesOf = (moves: readonly Move[]) => moves.flatMap((move) => move.took.map((take) => ({ ...take, slot: move.slot, ...(move.path.includes(take.gem) ? { lies: take.gem } : { at: take.at + pullFor, lies: move.path.at(-1)! }) })));

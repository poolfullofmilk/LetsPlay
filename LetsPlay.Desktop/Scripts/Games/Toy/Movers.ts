import { clamp } from "../Geometry.ts";
import * as kit from "../Scenery.ts";
import { boardWidth, colours, domed, toneOf as paintedTone } from "../Theme.ts";
import { noteStill } from "./Light.ts";
import type { Flat } from "./Mould.ts";
import { rgbaOf } from "./Mould.ts";
import type { Turned } from "./Outlines.ts";
import { movingTone, noteStops, recorded } from "./Record.ts";
import type { Build, Still, Wanted } from "./Toys.ts";
import { hasToys, isKept, keepToys, stillOf } from "./Toys.ts";
import { noteFloat } from "./Water.ts";

type Paint = CanvasRenderingContext2D;
const kinds = ["disc", "ring", "shape", "block", "line"] as const;
const traces = ["moveTo", "lineTo", "quadraticCurveTo", "bezierCurveTo", "arc", "ellipse", "rect", "roundRect", "closePath"] as const;
type Trace = readonly [call: number, ...rest: number[]];

interface Part {
    kind: number;
    look: number;
    tone: string;
    worn: string;
    args: readonly unknown[];
    spots: number[];
    sizes: number[];
    reach: number;
    turned: Turned;
}
interface Toy {
    wanted: Wanted;
    turn: number;
    step: number;
    still: Still | null;
    isAsked: boolean;
}
interface Pose {
    name: string;
    parts: readonly Part[];
    spots: number[];
    sizes: number[];
    middle: Flat;
    spread: readonly [across: number, slant: number, down: number];
    toys: Map<number, Toy>;
    turns: number;
    seen: number;
    made: number;
}
interface Sign {
    next: Map<number, Sign>;
    poses: Pose[];
    seen: number;
    missed: number;
    cuts: number[] | null;
    runs: Sign[];
    skips: number[] | null;
    isFlat: boolean;
    isWhole: boolean;
    isOpen: boolean;
    cutAt: number;
}
interface Piece {
    parts: Part[];
    sign: Sign;
    alpha: number;
    strength: number;
    left: number;
    top: number;
    right: number;
    bottom: number;
}
interface Held {
    toy: Toy;
    turns: number;
    parts: readonly Part[];
    fit: Fit;
    x: number;
    y: number;
    since: number;
}
interface Live {
    context: Paint;
    known: Turned | null;
    levels: { known: Turned | null; isClipped: boolean; isOdd: boolean; isDashed: boolean }[];
    isClipped: boolean;
    isOdd: boolean;
    isDashed: boolean;
    piece: Piece | null;
    isDue: boolean;
    isPainting: boolean;
    isRefused: boolean;
    isQuiet: boolean;
    time: number;
    shown: Map<number, Held[]>;
    before: Map<number, Held[]>;
    path: Trace[] | null;
    pathTurned: Turned;
    isOpen: boolean;
}

const widest = 420;
const thinnest = 5;
const solidFrom = 0.72;
const loose = 1.1;
const tracesMost = 40;
const posesMost = 8;
const firstLook = 3;
const holdFor = 1500;
const waitFor = 300;
const stray = 12;
const nearby = 120;
const goneMost = 0.03;
const patience = 40;
const atOnce = 20;
const slice = 6;
const pixelsMost = 16e6;
const plain = typeof CanvasRenderingContext2D === "undefined" ? null : CanvasRenderingContext2D.prototype;

let pixels = 0;
let each = 2;
let restUntil = 0;
const signOf = (): Sign => ({ next: new Map(), poses: [], seen: 0, missed: 0, cuts: null, runs: [], skips: null, isFlat: false, isWhole: false, isOpen: false, cutAt: 0 });
let root = signOf();
const rimSign: Sign = { ...signOf(), isFlat: true };
const wanted = new Set<Toy>();

interface Tone {
    id: number;
    base: string;
    worn: string;
    strength: number;
    share: number;
    isMark: boolean;
}
const tones = new Map<string, Tone>();
const toneOf = (colour: string): Tone => {
    let tone = tones.get(colour);
    if (tone) return tone;
    const [red, green, blue, strength] = rgbaOf(colour);
    const base = `#${[red, green, blue].map((part) => Math.round(part * 255).toString(16).padStart(2, "0")).join("")}`;
    const isMark = ([colours.warning, colours.danger, colours.good, colours.accentBlue, colours.accent] as string[]).includes(base);
    const share = strength > solidFrom ? 8 : Math.ceil(strength * 8);
    const name = `${base} ${share}`;
    const same = tones.get(name);
    const veil = share === 8 ? "" : Math.round((share / 8) * 255).toString(16).padStart(2, "0");
    tone = { id: same?.id ?? tones.size, base: base + veil, worn: movingTone(base) + veil, strength, share, isMark };
    tones.set(name, same ?? tone);
    tones.set(colour, tone);
    return tone;
};

const poseOf = (parts: readonly Part[]): Pose => {
    const spots = parts.flatMap((part) => part.spots);
    const count = spots.length / 2;
    let [middleX, middleY] = [0, 0];
    for (let at = 0; at < spots.length; at += 2) [middleX, middleY] = [middleX + spots[at] / count, middleY + spots[at + 1] / count];
    let [across, slant, down] = [0, 0, 0];
    for (let at = 0; at < spots.length; at += 2) {
        const [x, y] = [(spots[at] -= middleX), (spots[at + 1] -= middleY)];
        across += x * x;
        slant += x * y;
        down += y * y;
    }
    const turns = across + down > 900 * count ? 24 : 12;
    return { name: "", turns, parts, spots, sizes: parts.flatMap((part) => part.sizes), middle: [middleX, middleY], spread: [across, slant, down], toys: new Map(), seen: 0, made: 0 };
};

const fit = { a: 1, b: 0, c: 0, d: 1, x: 0, y: 0 };
type Fit = typeof fit;
const fits = ({ spots, spread: [across, slant, down], sizes }: Pose, parts: readonly Part[]): boolean => {
    let [x, y, xx, xy, yx, yy, at] = [0, 0, 0, 0, 0, 0, 0];
    for (const part of parts) {
        const own = part.spots;
        for (let spot = 0; spot < own.length; spot += 2, at += 2) {
            const [nowX, nowY, wasX, wasY] = [own[spot], own[spot + 1], spots[at], spots[at + 1]];
            x += nowX;
            y += nowY;
            xx += nowX * wasX;
            xy += nowX * wasY;
            yx += nowY * wasX;
            yy += nowY * wasY;
        }
    }
    if (at !== spots.length) return false;
    x /= at / 2;
    y /= at / 2;
    const whole = across * down - slant * slant;
    const size = across + down;
    let [a, b, c, d] = [1, 0, 0, 1];
    if (size < 1) a = d = (parts[0].sizes.at(-1) ?? 1) / (sizes.at(-1) || 1);
    else if (whole > 0.004 * size * size) {
        a = (xx * down - xy * slant) / whole;
        c = (xy * across - xx * slant) / whole;
        b = (yx * down - yy * slant) / whole;
        d = (yy * across - yx * slant) / whole;
    } else {
        a = d = (xx + yy) / size;
        b = (yx - xy) / size;
        c = -b;
    }
    const grown = Math.sqrt(Math.max(0, a * d - b * c));
    if (grown < 0.2 || grown > 5 || Math.hypot(a - d, b + c) > grown) return false;
    const rest = loose * Math.max(1, grown);
    at = 0;
    let sized = 0;
    for (const part of parts) {
        const own = part.spots;
        for (let spot = 0; spot < own.length; spot += 2, at += 2)
            if (Math.abs(a * spots[at] + c * spots[at + 1] + x - own[spot]) > rest || Math.abs(b * spots[at] + d * spots[at + 1] + y - own[spot + 1]) > rest) return false;
        for (const one of part.sizes) if (Math.abs(sizes[sized++] * grown - one) > rest) return false;
    }
    Object.assign(fit, { a, b, c, d, x, y });
    return true;
};

export interface MoverRecipe {
    parts: readonly Pick<Part, "kind" | "worn" | "args" | "turned">[];
    middle: Flat;
    cos: number;
    sin: number;
}
const fillTraces = (own: Paint, style: Paint["fillStyle"], [, calls, rim]: readonly unknown[]): void => {
    own.beginPath();
    for (const [call, ...rest] of calls as readonly Trace[]) (own[traces[call]] as (...rest: number[]) => void)(...rest);
    own.fillStyle = style;
    own.fill();
    if (!rim) return;
    Object.assign(own, { strokeStyle: style, lineWidth: rim, lineJoin: "round", lineCap: "round" });
    own.stroke();
};
const replay = (own: Paint, parts: MoverRecipe["parts"]): void => {
    for (const { kind, worn, args, turned } of parts) {
        own.save();
        own.transform(...turned);
        if (kind > 4) {
            fillTraces(own, args[0] === "" ? worn : domed(own, worn, 0, 0, 9), args);
            own.restore();
            continue;
        }
        const [colour, x, y, across, down] = args as readonly [unknown, number, number, number, number];
        (kit[kinds[kind]] as (own: Paint, ...args: unknown[]) => void)(own, !kind && typeof colour !== "string" ? domed(own, worn, x, y, Math.max(across, down)) : worn, ...args.slice(1));
        own.restore();
    }
};
export const moverOf = ({ parts, middle, cos, sin }: MoverRecipe): Build =>
    recorded(
        (own) => {
            own.transform(cos, sin, -sin, cos, 0, 0);
            own.translate(-middle[0], -middle[1]);
            replay(own, parts);
        },
        1,
        false,
    );
const nameOf = ({ parts, spots, turns }: Pose): string => {
    const all = JSON.stringify([turns, spots, parts.map(({ kind, tone, args: [colour, ...rest], turned }) => [kind, tone, typeof colour, rest, turned.slice(0, 4)])], (_, value: unknown) => (typeof value === "number" ? Math.round(value * 10) : value));
    let hash = all.length;
    for (let at = 0; at < all.length; at++) hash = Math.imul(hash ^ all.charCodeAt(at), 16777619);
    return `${(hash >>> 0).toString(36)} ${parts.length}`;
};
const toyOf = (pose: Pose, turn: number, step: number): Toy => {
    const { parts, middle, toys, turns } = pose;
    const place = turn + (step + 8) * 32;
    let toy = toys.get(place);
    if (toy) return toy;
    pose.name ||= nameOf(pose);
    const grown = 2 ** (step / 2);
    const angle = (turn / turns) * Math.PI * 2;
    const [cos, sin] = [Math.cos(angle) * grown, Math.sin(angle) * grown];
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const { kind, spots, reach } of parts)
        for (let at = 0; at < (kind < 2 ? 2 : spots.length); at += 2) {
            const [awayX, awayY] = [spots[at] - middle[0], spots[at + 1] - middle[1]];
            const [x, y] = [cos * awayX - sin * awayY, sin * awayX + cos * awayY];
            left = Math.min(left, x - reach * grown);
            right = Math.max(right, x + reach * grown);
            top = Math.min(top, y - reach * grown);
            bottom = Math.max(bottom, y + reach * grown);
        }
    const far = Math.min(40, 14 + 0.16 * Math.sqrt((right - left) * (bottom - top)));
    [left, top, right, bottom] = [left - 8, top - 8, right + far, bottom + far];
    const recipe: MoverRecipe = { parts: parts.map(({ kind, worn, args: [colour, ...args], turned }) => ({ kind, worn, args: [typeof colour === "string" ? "" : 0, ...args], turned })), middle, cos, sin };
    toy = { wanted: { key: `mover ${pose.name} ${place}`, box: [right - left, bottom - top, -(top + bottom) / 2, (left + right) / 2], build: moverOf(recipe), recipe }, turn, step, still: null, isAsked: false };
    toys.set(place, toy);
    return toy;
};

const isThin = ({ look }: Part): boolean => (look >> 9) % 9 < 8;
const splitOf = (one: readonly Part[], other: readonly Part[]): { cuts: number[]; skips: number[] } => {
    const [cuts, skips]: [number[], number[]] = [[], []];
    let run = [0];
    for (let to = 1; to < one.length; to++) {
        const next = [...run, to];
        if (fits(poseOf(next.map((at) => one[at])), next.map((at) => other[at]))) run = next;
        else if (isThin(one[to])) skips.push(to);
        else {
            cuts.push(to);
            run = [to];
        }
    }
    return { cuts, skips };
};

const turnedOf = (live: Live): Turned => {
    if (live.known) return live.known;
    const { a, b, c, d, e, f } = live.context.getTransform();
    const board = live.context.canvas.width / boardWidth;
    return (live.known = [a / board, b / board, c / board, d / board, e / board, f / board]);
};
const turnTo = (context: Paint, a: number, b: number, c: number, d: number, e: number, f: number): void => {
    const board = context.canvas.width / boardWidth;
    (plain!.setTransform as (...turned: Turned) => void).call(context, a * board, b * board, c * board, d * board, e * board, f * board);
};
const paintFlat = (live: Live, parts: readonly Part[], alpha: number): void => {
    const { context } = live;
    plain!.save.call(context);
    context.globalAlpha = alpha;
    live.isPainting = true;
    let last: Turned | null = null;
    for (const { turned, kind, args } of parts) {
        if (turned !== last) turnTo(context, ...turned);
        last = turned;
        if (kind > 4) fillTraces(context, args[0] as Paint["fillStyle"], args);
        else (kit[kinds[kind]] as (own: Paint, ...args: unknown[]) => void)(context, ...args);
    }
    live.isPainting = false;
    plain!.restore.call(context);
};

const nextOf = (sign: Sign, look: number): Sign => {
    let next = sign.next.get(look);
    if (!next) sign.next.set(look, (next = signOf()));
    return next;
};
const signFor = (parts: readonly Part[]): Sign => parts.reduce((sign, { look }) => nextOf(sign, look), root);
const cut = (sign: Sign, before: readonly Part[], parts: readonly Part[]): void => {
    if (parts.length === 1 || sign.skips) {
        sign.isFlat = true;
        return;
    }
    const { cuts, skips } = splitOf(before, parts);
    if (cuts.length || !skips.length) {
        sign.cuts = cuts.length ? cuts : parts.map((_, at) => at).slice(1);
        if (sign.cuts[0] === 1) nextOf(root, parts[0].look).isWhole = true;
    } else Object.assign(sign, { skips, poses: [], seen: 0, missed: 0 });
};

const ballOf = (part: Part): Pose => {
    const { spots: [x, y], sizes: [reach = part.reach], tone } = part;
    return poseOf([{ ...part, args: [tone, 0, 0, reach, reach, 0], spots: [x, y], sizes: [reach], reach, turned: [1, 0, 0, 1, x, y] }]);
};
const stretch = ({ sizes: [reach] }: Pose, { spots: [x, y, wideX, wideY, tallX, tallY], sizes }: Part): void => {
    let [a, b, d] = [sizes[0] / reach, 0, sizes[0] / reach];
    if (wideX !== undefined) {
        const [ux, uy, vx, vy] = [(wideX - x) / reach, (wideY - y) / reach, (tallX - x) / reach, (tallY - y) / reach];
        const [across, slant, down] = [ux * ux + vx * vx, ux * uy + vx * vy, uy * uy + vy * vy];
        const whole = Math.sqrt(Math.max(0, across * down - slant * slant));
        const far = Math.sqrt(across + down + 2 * whole) || 1;
        [a, b, d] = [(across + whole) / far, slant / far, (down + whole) / far];
    }
    Object.assign(fit, { a, b, c: b, d, x, y });
};

const paintToy = (live: Live, { still, wanted: { box }, turn, step }: Toy, turns: number, alpha: number): void => {
    if (!still) return;
    const { context } = live;
    const { a, b, c, d, x, y } = fit;
    const [grown, angle] = [2 ** (-step / 2), -(turn / turns) * Math.PI * 2];
    const [cos, sin] = [Math.cos(angle) * grown, Math.sin(angle) * grown];
    const was = context.globalAlpha;
    const known = turnedOf(live);
    if (was !== alpha) context.globalAlpha = alpha;
    const [left, top] = [box[3]! - box[0] / 2, -box[2]! - box[1] / 2];
    if (!turn && !known[1] && !known[2] && Math.abs(b) + Math.abs(c) < 0.002) {
        const wide = (a * grown) / known[0];
        const tall = (d * grown) / known[3];
        const spot = [(x - known[4]) / known[0] + left * wide, (y - known[5]) / known[3] + top * tall, box[0] * wide, box[1] * tall] as const;
        plain!.drawImage.call(context, still.sheet, still.left, still.top, still.wide, still.tall, ...spot);
        noteFloat(context, still, spot, box, (x - known[4]) / known[0], (y - known[5]) / known[3]);
        noteStill(context, still, ...spot);
    } else {
        turnTo(context, a * cos + c * sin, b * cos + d * sin, c * cos - a * sin, d * cos - b * sin, x, y);
        plain!.drawImage.call(context, still.sheet, still.left, still.top, still.wide, still.tall, left, top, box[0], box[1]);
        noteFloat(context, still, [left, top, box[0], box[1]], box, 0, 0);
        noteStill(context, still, left, top, box[0], box[1]);
        turnTo(context, known[0], known[1], known[2], known[3], known[4], known[5]);
    }
    if (was !== alpha) context.globalAlpha = was;
};

const remember = (live: Live, held: Held): void => {
    const { look } = held.parts[0];
    const all = live.shown.get(look);
    if (all) all.push(held);
    else live.shown.set(look, [held]);
};
const roomOf = (parts: readonly Part[]): number => {
    let room = 0;
    for (const { spots, reach } of parts) {
        let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
        for (let at = 0; at < spots.length; at += 2) {
            [left, right] = [Math.min(left, spots[at]), Math.max(right, spots[at])];
            [top, bottom] = [Math.min(top, spots[at + 1]), Math.max(bottom, spots[at + 1])];
        }
        room += (right - left + 2 * reach) * (bottom - top + 2 * reach);
    }
    return room;
};
const turnBetween = ({ spots: from, sizes: [old] }: Part, { spots: to, sizes: [own] }: Part): Flat => {
    let [cos, sin] = [old && own ? own / old : 1, 0];
    if (from.length > 2) {
        const [wasX, wasY, nowX, nowY] = [from[2] - from[0], from[3] - from[1], to[2] - to[0], to[3] - to[1]];
        const far = wasX * wasX + wasY * wasY;
        if (far > 16) [cos, sin] = [(wasX * nowX + wasY * nowY) / far, (wasX * nowY - wasY * nowX) / far];
    }
    const grown = Math.hypot(cos, sin);
    return grown > 0.5 && grown < 2 ? [cos, sin] : [1, 0];
};
const carry = ({ a, b, c, d, x, y }: Fit, { spots: [fromX, fromY] }: Part, { spots: [toX, toY] }: Part, [cos, sin]: Flat): void => {
    const [awayX, awayY] = [x - fromX, y - fromY];
    Object.assign(fit, { a: cos * a - sin * b, b: sin * a + cos * b, c: cos * c - sin * d, d: sin * c + cos * d, x: cos * awayX - sin * awayY + toX, y: sin * awayX + cos * awayY + toY });
};
const uncovered = ({ parts, fit: was }: Held, rest: readonly Part[], room: number): Part[] | null => {
    const [{ spots: [fromX, fromY] }] = parts;
    const [{ spots: [toX, toY] }] = rest;
    const [cos, sin] = turnBetween(parts[0], rest[0]);
    const isNear = (one: readonly number[], other: readonly number[]): boolean => {
        for (let at = 0; at < one.length; at += 2) {
            const [awayX, awayY] = [one[at] - fromX, one[at + 1] - fromY];
            if (Math.abs(cos * awayX - sin * awayY + toX - other[at]) > stray || Math.abs(sin * awayX + cos * awayY + toY - other[at + 1]) > stray) return false;
        }
        return true;
    };
    const twins = new Set<Part>();
    const left = rest.filter(({ look, spots }) => {
        const twin = parts.find((part) => part.look === look && part.spots.length === spots.length && !twins.has(part) && isNear(part.spots, spots));
        if (twin) twins.add(twin);
        return !twin;
    });
    if (!twins.has(parts[0]) || roomOf(parts.filter((part) => !twins.has(part))) > room * goneMost) return null;
    carry(was, parts[0], rest[0], [cos, sin]);
    return left;
};
const shifted = ({ parts, fit: was }: Held, rest: readonly Part[]): Part[] | null => {
    if (parts.length !== rest.length || parts.some(({ look }, at) => look !== rest[at].look)) return null;
    const rooms = parts.map((part) => roomOf([part]));
    const most = rooms.indexOf(Math.max(...rooms));
    const turns = parts.map((part, at) => turnBetween(part, rest[at]));
    const isStiff = parts.every(({ spots }, at) => spots.length < 3 || Math.hypot(turns[at][0] - turns[most][0], turns[at][1] - turns[most][1]) < 0.5);
    carry(was, parts[most], rest[most], isStiff ? turns[most] : [1, 0]);
    return [];
};
const unlike = ({ parts }: Held, rest: readonly Part[]): number => {
    let most = 0;
    for (let at = Math.min(parts.length, rest.length) - 1; at >= 0; at--) {
        const [was, now] = [parts[at].spots, rest[at].spots];
        for (let spot = Math.min(was.length, now.length) - 1; spot >= 0; spot--) most = Math.max(most, Math.abs(was[spot] - parts[0].spots[spot % 2] - now[spot] + rest[0].spots[spot % 2]));
    }
    return most;
};
const hold = (live: Live, drawn: readonly Part[], alpha: number, strength: number): boolean => {
    const { before, isQuiet, time } = live;
    if (isQuiet) return true;
    if (!drawn.some(({ look }) => before.has(look))) return false;
    const room = roomOf(drawn);
    for (let rest = drawn; rest.length; ) {
        const [first] = rest;
        const [x, y] = first.spots;
        let [old, least]: [Held | null, number] = [null, Infinity];
        for (const one of before.get(first.look) ?? []) {
            const away = Math.hypot(one.x - x, one.y - y);
            if (away >= nearby || time - one.since >= holdFor || !one.toy.still || !isKept(one.toy.still)) continue;
            const apart = away + unlike(one, rest);
            if (apart < least) [old, least] = [one, apart];
        }
        const left = old && (uncovered(old, rest, room) ?? (time - old.since < waitFor ? shifted(old, rest) : null));
        if (old && left) {
            paintToy(live, old.toy, old.turns, alpha * strength);
            remember(live, { ...old, x, y });
            rest = left;
        } else {
            paintFlat(live, [first], alpha);
            rest = rest.slice(1);
        }
    }
    return true;
};

const showRuns = (live: Live, drawn: readonly Part[], alpha: number, strength: number, { cuts, runs }: Sign): boolean => {
    let [from, isReady] = [0, true];
    for (let run = 0; run <= cuts!.length; run++) {
        const own = drawn.slice(from, (from = cuts![run] ?? drawn.length));
        isReady = show(live, own, alpha, strength, (runs[run] ??= signFor(own))) && isReady;
    }
    return isReady;
};
const show = (live: Live, drawn: readonly Part[], alpha: number, strength: number, sign: Sign): boolean => {
    if (sign.cuts) {
        if (!sign.isOpen) {
            const { isQuiet, time } = live;
            sign.cutAt ||= time;
            live.isQuiet = true;
            sign.isOpen = showRuns(live, drawn, alpha, strength, sign) || time - sign.cutAt > holdFor / 2;
            live.isQuiet = isQuiet;
            if (!sign.isOpen && hold(live, drawn, alpha, strength)) return false;
        }
        return showRuns(live, drawn, alpha, strength, sign);
    }
    if (sign.isFlat) {
        if (sign === rimSign || !hold(live, drawn, alpha, strength)) paintFlat(live, drawn, alpha);
        return true;
    }
    const { skips } = sign;
    const parts = skips ? drawn.filter((_, at) => !skips.includes(at)) : drawn;
    sign.seen++;
    const isBall = parts.length === 1 && !parts[0].kind;
    if (isBall && !sign.poses.length) sign.poses.push(ballOf(parts[0]));
    const pose = isBall ? sign.poses[0] : sign.poses.find((pose) => fits(pose, parts));
    if (!pose) {
        sign.missed++;
        const idle = sign.poses.length === posesMost ? sign.poses.findIndex(({ toys }) => !toys.size) : -1;
        if (idle >= 0) sign.poses.splice(idle, 1);
        if (sign.poses.length < posesMost) sign.poses.push(poseOf(parts));
        else if (sign.seen < posesMost * 100) cut(sign, sign.poses[0].parts, parts);
        else sign.poses.sort((one, other) => other.seen - one.seen).pop();
    } else if (++pose.seen >= firstLook) {
        if (isBall) stretch(pose, parts[0]);
        const { a, b, c, d } = fit;
        const { turns } = pose;
        const turn = isBall ? 0 : (Math.round((Math.atan2(b - c, a + d) / (Math.PI * 2)) * turns) + turns) % turns;
        const step = Math.ceil(Math.log2(a * d - b * c) - 0.3);
        const toy = toyOf(pose, turn, step);
        if (toy.still && !isKept(toy.still)) toy.still = null;
        let shown: Toy | null = toy.still ? toy : null;
        if (!shown) {
            let least = turns * 0.3;
            for (const other of pose.toys.values()) {
                const away = Math.abs(((other.turn - turn + turns * 1.5) % turns) - turns / 2) + Math.abs(other.step - step) * 0.5;
                if (other.still && away < least && isKept(other.still)) [shown, least] = [other, away];
            }
            if (!toy.isAsked && pose.seen >= pose.made * (shown && least < 2.6 ? patience : firstLook)) {
                toy.isAsked = true;
                pose.made++;
            }
            if (toy.isAsked) wanted.add(toy);
        }
        if (shown) {
            if (live.isQuiet) return true;
            paintToy(live, shown, turns, alpha * strength);
            const [x, y] = parts[0].spots;
            remember(live, { toy: shown, turns, parts, fit: { ...fit }, x, y, since: live.time });
            if (skips) paintFlat(live, drawn.filter((_, at) => skips.includes(at)), alpha);
            return true;
        }
    }
    if (!pose && sign.seen > 40 && sign.missed > sign.seen * (sign.seen > 160 ? 0.05 : 0.5)) cut(sign, sign.poses[0].parts, parts);
    if (!hold(live, drawn, alpha, strength)) paintFlat(live, drawn, alpha);
    return false;
};

const settle = (live: Live): void => {
    const { piece } = live;
    if (!piece) return;
    live.piece = null;
    show(live, piece.parts, piece.alpha, piece.strength, piece.sign);
};
const settleFlat = (live: Live): void => {
    const { piece } = live;
    live.piece = null;
    if (piece) paintFlat(live, piece.parts, piece.alpha);
};

const rimmed = (live: Live): boolean => {
    const { context, piece, path } = live;
    const part = piece?.parts.at(-1);
    if (!piece || !path || part?.args[1] !== path) return false;
    const style = context.strokeStyle;
    const tint = typeof style === "string" || style instanceof CanvasGradient ? paintedTone(style) : undefined;
    piece.parts.pop();
    if (tint && toneOf(tint).base === part.tone && !live.isDashed) {
        const wide = context.lineWidth * Math.hypot(part.turned[0], part.turned[1]);
        piece.parts.push({ ...part, kind: 6, look: part.look + 64, args: [...part.args, context.lineWidth], sizes: [...part.sizes, wide], reach: part.reach + wide / 2 });
        piece.sign = signFor(piece.parts);
        [piece.left, piece.top, piece.right, piece.bottom] = [piece.left - wide / 2, piece.top - wide / 2, piece.right + wide / 2, piece.bottom + wide / 2];
        return true;
    }
    if (piece.parts.length) {
        piece.sign = signFor(piece.parts);
        settle(live);
    }
    live.piece = { ...piece, parts: [part], sign: rimSign };
    return false;
};
const giveUp = (live: Live): void => {
    const { path, piece, context, pathTurned } = live;
    live.path = null;
    if (!path || !piece) return;
    settle(live);
    const known = turnedOf(live);
    turnTo(context, ...pathTurned);
    plain!.beginPath.call(context);
    for (const [call, ...rest] of path) (plain![traces[call]] as (...rest: number[]) => void).apply(context, rest);
    turnTo(context, ...known);
};

const build = (context: Paint): void => {
    const started = performance.now();
    if (!wanted.size || started < restUntil) return;
    const batch = [...wanted].slice(0, clamp(Math.floor(slice / each), 1, atOnce));
    if (pixels > pixelsMost) {
        root = signOf();
        pixels = 0;
        return wanted.clear();
    }
    keepToys(context, batch.map((toy) => toy.wanted), 1, true);
    for (const toy of batch) {
        wanted.delete(toy);
        toy.still = stillOf(context, toy.wanted.key) ?? null;
        if (toy.still) pixels += toy.still.wide * toy.still.tall;
    }
    const spent = performance.now() - started;
    each = (each + spent / batch.length) / 2;
    restUntil = started + spent * (wanted.size > atOnce ? 3 : 9);
};

const tame = (context: Paint): Live => {
    const live: Live = { context, known: null, levels: [], isClipped: false, isOdd: false, isDashed: false, piece: null, isDue: false, isPainting: false, isRefused: false, isQuiet: false, time: 0, shown: new Map(), before: new Map(), path: null, pathTurned: [1, 0, 0, 1, 0, 0], isOpen: false };
    const own = plain!;
    const names = ["fillRect", "strokeRect", "clearRect", "fillText", "strokeText", "drawImage", "reset", "fill", "stroke", "clip", "setTransform", "resetTransform"] as const;
    const turnBy = (a: number, b: number, c: number, d: number, e: number, f: number) => {
        if (live.isOpen && live.path?.length) giveUp(live);
        const { known } = live;
        if (known) live.known = [known[0] * a + known[2] * b, known[1] * a + known[3] * b, known[0] * c + known[2] * d, known[1] * c + known[3] * d, known[0] * e + known[2] * f + known[4], known[1] * e + known[3] * f + known[5]];
    };
    const wrapped = names.map((name, place) => {
        const draw = own[name] as (...rest: unknown[]) => unknown;
        return [
            name,
            place < 7
                ? (...rest: unknown[]) => {
                      if (live.piece) settle(live);
                      return draw.apply(context, rest);
                  }
                : place < 10
                  ? (...rest: unknown[]) => {
                        live.isOpen = false;
                        if (!rest.length && live.path && ((name === "fill" && traced(live, live.path)) || (name === "stroke" && rimmed(live)))) return;
                        if (live.path) giveUp(live);
                        else if (live.piece) (rest[0] instanceof Path2D ? settle : settleFlat)(live);
                        live.isRefused = false;
                        if (name === "clip") live.isClipped = true;
                        return draw.apply(context, rest);
                    }
                  : (...rest: unknown[]) => {
                        if (live.isOpen && live.path?.length) giveUp(live);
                        live.known = null;
                        return draw.apply(context, rest);
                    },
        ];
    });
    const paths = traces.map((name, call) => {
        const draw = own[name] as (...rest: number[]) => void;
        return [
            name,
            (...rest: number[]) => {
                const { path } = live;
                if (path) {
                    if (path.length < tracesMost) path.push([call, ...rest]);
                    else giveUp(live);
                }
                draw.apply(context, rest);
            },
        ];
    });
    Object.assign(context, Object.fromEntries([...wrapped, ...paths]), {
        arcTo: (...rest: [number, number, number, number, number]) => {
            giveUp(live);
            own.arcTo.apply(context, rest);
        },
        beginPath: () => {
            live.path = live.isPainting || live.isRefused ? null : [];
            if (live.path) [live.pathTurned, live.isOpen] = [turnedOf(live), true];
            else if (live.piece) settle(live);
            own.beginPath.call(context);
        },
        translate: (x: number, y: number) => {
            turnBy(1, 0, 0, 1, x, y);
            own.translate.call(context, x, y);
        },
        scale: (x: number, y: number) => {
            turnBy(x, 0, 0, y, 0, 0);
            own.scale.call(context, x, y);
        },
        rotate: (angle: number) => {
            const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
            turnBy(cos, sin, -sin, cos, 0, 0);
            own.rotate.call(context, angle);
        },
        transform: (a: number, b: number, c: number, d: number, e: number, f: number) => {
            turnBy(a, b, c, d, e, f);
            own.transform.call(context, a, b, c, d, e, f);
        },
        createLinearGradient: (...rest: [number, number, number, number]) => noteStops(own.createLinearGradient.apply(context, rest), false),
        createRadialGradient: (...rest: [number, number, number, number, number, number]) => noteStops(own.createRadialGradient.apply(context, rest), true),
        save: () => {
            live.levels.push({ known: live.known, isClipped: live.isClipped, isOdd: live.isOdd, isDashed: live.isDashed });
            live.isClipped = false;
            own.save.call(context);
        },
        restore: () => {
            if (live.isOpen && live.path?.length) giveUp(live);
            if (live.isClipped && live.piece) settle(live);
            const level = live.levels.pop();
            live.known = level?.known ?? null;
            live.isClipped = level?.isClipped ?? false;
            live.isOdd = level?.isOdd ?? false;
            live.isDashed = level?.isDashed ?? false;
            own.restore.call(context);
        },
        setLineDash: (pattern: number[]) => {
            live.isDashed = pattern.length > 0;
            own.setLineDash.call(context, pattern);
        },
    });
    const { get, set } = Object.getOwnPropertyDescriptor(own, "globalCompositeOperation")!;
    Object.defineProperty(context, "globalCompositeOperation", {
        configurable: true,
        get: () => get!.call(context) as GlobalCompositeOperation,
        set: (how: GlobalCompositeOperation) => {
            live.isOdd = how !== "source-over";
            set!.call(context, how);
        },
    });
    return live;
};

const lives = new WeakMap<Paint, Live | null>();
const liveOf = (context: Paint): Live | null => {
    let live = lives.get(context);
    if (live === undefined) lives.set(context, (live = plain && context.canvas.isConnected ? tame(context) : null));
    return live;
};

const roundSpots = (x: number, y: number, wide: number, tall: number, tilt: number) => [x, y, x + Math.cos(tilt) * wide, y + Math.sin(tilt) * wide, x - Math.sin(tilt) * tall, y + Math.cos(tilt) * tall];
const lineSpots = (corners: readonly Flat[], width: number): number[] => {
    const [[x, y], [nextX, nextY]] = corners;
    const far = width / (Math.hypot(nextX - x, nextY - y) || 1);
    return [...corners.flat(), x - (nextY - y) * far, y + (nextX - x) * far];
};
const spanOf = (corners: readonly Flat[], axis: 0 | 1) => {
    let [least, most] = [Infinity, -Infinity];
    for (const corner of corners) [least, most] = [Math.min(least, corner[axis]), Math.max(most, corner[axis])];
    return most - least;
};

const taken = (live: Live, kind: number, tint: string | undefined, args: readonly unknown[]): boolean => {
    if (!tint || !hasToys()) return false;
    const { piece } = live;
    const tone = toneOf(tint);
    if ((tone.isMark && (kind === 1 || kind === 4)) || (!piece && tone.strength <= solidFrom)) return false;
    const numbers = args as readonly number[];
    const first = kind === 1 ? 2 : 1;
    const turned = turnedOf(live);
    const [a, b, c, d, e, f] = turned;
    const grown = Math.sqrt(Math.abs(a * d - b * c));
    let spots: number[];
    let sizes: number[] = [];
    let reach = 0;
    let thick = 0;
    if (kind < 2) {
        const x = numbers[first];
        const y = numbers[first + 1];
        const wide = numbers[first + 2];
        const tall = numbers[first + 3];
        const isRound = Math.abs(wide - tall) < 0.02 * wide;
        const isEven = Math.hypot(a - d, b + c) < 0.02 * grown;
        spots = isRound && isEven ? [x, y] : roundSpots(x, y, wide, tall, numbers[first + 4]);
        if (kind) sizes = isRound && !isEven ? [numbers[1]] : [numbers[1], wide];
        else if (!isRound || isEven) sizes = [wide];
        reach = Math.max(wide, tall) + (kind ? numbers[1] / 2 : 0);
        thick = kind ? numbers[1] : 2 * Math.min(wide, tall);
    } else if (kind === 3) {
        const x = numbers[1];
        const y = numbers[2];
        const wide = numbers[3];
        const tall = numbers[4];
        spots = [x, y, x + wide, y, x + wide, y + tall, x, y + tall];
        thick = Math.min(Math.abs(wide), Math.abs(tall));
    } else {
        const corners = args[first + Number(kind === 4)] as readonly Flat[];
        spots = kind === 4 ? lineSpots(corners, numbers[1]) : corners.flat();
        thick = kind === 4 ? numbers[1] : Math.min(spanOf(corners, 0), spanOf(corners, 1));
        reach = kind === 4 ? thick / 2 : 0;
        if (kind === 4 && corners.length > 2) sizes = [thick];
    }
    const far = reach * Math.max(Math.hypot(a, b), Math.hypot(c, d));
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (let at = 0; at < spots.length; at += 2) {
        const x = spots[at];
        const y = spots[at + 1];
        const atX = (spots[at] = a * x + c * y + e);
        const atY = (spots[at + 1] = b * x + d * y + f);
        if ((at && kind < 2) || (kind === 4 && at === spots.length - 2)) continue;
        if (atX - far < left) left = atX - far;
        if (atX + far > right) right = atX + far;
        if (atY - far < top) top = atY - far;
        if (atY + far > bottom) bottom = atY + far;
    }
    for (let at = 0; at < sizes.length; at++) sizes[at] *= grown;
    return joined(live, { kind, look: ((tone.id * 9 + tone.share) * 8 + kind) * 64 + Math.min(63, spots.length / 2), tone: tone.base, worn: tone.worn, args, spots, sizes, reach: far, turned }, tone, thick * grown, left, top, right, bottom);
};
const joined = (live: Live, part: Part, tone: Tone, thick: number, left: number, top: number, right: number, bottom: number): boolean => {
    const { context, piece } = live;
    const { kind, look, sizes, turned } = part;
    const alpha = context.globalAlpha;
    const isSolid = tone.strength > solidFrom && thick >= thinnest && right - left < widest && bottom - top < widest;
    const isInside = piece !== null && left > piece.left - 3 && top > piece.top - 3 && right < piece.right + 3 && bottom < piece.bottom + 3;
    const isLimb = piece !== null && !isSolid && kind === 4 && thick * 2 >= thinnest && tone.strength > solidFrom && left < piece.right && right > piece.left && top < piece.bottom && bottom > piece.top;
    if ((!isSolid && !isInside && !isLimb) || live.isOdd || (live.isDashed && (kind === 1 || kind === 4))) return false;
    if (piece && !piece.sign.isWhole && piece.alpha === alpha && piece.parts.length < 60 && (tone.strength <= solidFrom || Math.abs(tone.strength - piece.strength) < 0.02)) {
        const [wide, high] = [Math.max(piece.right, right) - Math.min(piece.left, left), Math.max(piece.bottom, bottom) - Math.min(piece.top, top)];
        const last = piece.parts[piece.parts.length - 1].turned;
        const isSame = last === turned || last.every((value, at) => Math.abs(value - turned[at]) < 0.001);
        const touches = left < piece.right + 2 && right > piece.left - 2 && top < piece.bottom + 2 && bottom > piece.top - 2;
        const [begun] = piece.parts;
        const repeats = begun.look === look && Math.abs((begun.sizes[0] ?? 0) - (sizes[0] ?? 0)) < 0.5;
        if (isInside || (touches && isSame && !repeats && wide < widest && high < widest)) {
            piece.parts.push(part);
            piece.sign = nextOf(piece.sign, look);
            [piece.left, piece.top, piece.right, piece.bottom] = [Math.min(piece.left, left), Math.min(piece.top, top), Math.max(piece.right, right), Math.max(piece.bottom, bottom)];
            return true;
        }
    }
    if (!isSolid) return false;
    const begun = nextOf(root, look);
    if (begun.isFlat && !begun.next.size) return false;
    settle(live);
    live.piece = { parts: [part], sign: begun, alpha, strength: tone.strength, left, top, right, bottom };
    if (!live.isDue) {
        live.isDue = true;
        live.time = performance.now();
        queueMicrotask(() => {
            live.isDue = false;
            settle(live);
            [live.before, live.shown] = [live.shown, live.before];
            live.shown.clear();
            build(context);
        });
    }
    return true;
};
export const moves = (context: Paint, kind: number, tint: string | undefined, args: readonly unknown[]): boolean => {
    const live = liveOf(context);
    if (!live || live.isPainting) return false;
    const isTaken = taken(live, kind, tint, args);
    live.isRefused = !isTaken;
    if (isTaken) live.path = null;
    return isTaken;
};
const isWhole = (trace: Trace): boolean => (trace[0] === 4 && Math.abs(trace[5] - trace[4]) > 6.28) || (trace[0] === 5 && Math.abs(trace[7] - trace[6]) > 6.28);
const traced = (live: Live, calls: readonly Trace[]): boolean => {
    let [bends, boxes, count] = [0, 0, 0];
    let only: Trace | null = null;
    for (const trace of calls) {
        const [call] = trace;
        if (call && call < 8) {
            bends++;
            only = trace;
        }
        if (call > 5 && call < 8) boxes++;
        count += call < 2 ? 1 : call < 4 ? call : call < 6 ? (!isWhole(trace) ? 3 : call === 5 && Math.abs(trace[3] - trace[4]) > 0.02 * trace[3] ? 2 : 1) : call < 8 ? 4 : 0;
    }
    if (!only || bends === boxes || !hasToys()) return false;
    const { context, pathTurned: turned } = live;
    const style = context.fillStyle;
    const tint = typeof style === "string" || style instanceof CanvasGradient ? paintedTone(style) : undefined;
    if (!tint) return false;
    const tone = toneOf(tint);
    if (tone.strength < 0.95) return false;
    if (bends === 1 && isWhole(only)) {
        const [call, x, y, wide, tall, tilt] = only;
        return moves(context, 0, tint, [style, x, y, wide, call === 4 ? wide : tall, call === 4 ? 0 : tilt]);
    }
    const look = ((tone.id * 9 + tone.share) * 8 + 5) * 64 + Math.min(63, count);
    if (!live.piece) {
        const begun = root.next.get(look);
        if (begun?.isFlat && !begun.next.size) return false;
    }
    const [a, b, c, d, e, f] = turned;
    const grown = Math.sqrt(Math.abs(a * d - b * c));
    const spots: number[] = [];
    const sizes: number[] = [];
    let reach = 0;
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    const put = (x: number, y: number, room: number) => {
        const atX = a * x + c * y + e;
        const atY = b * x + d * y + f;
        spots.push(atX, atY);
        if (atX - room < left) left = atX - room;
        if (atY - room < top) top = atY - room;
        if (atX + room > right) right = atX + room;
        if (atY + room > bottom) bottom = atY + room;
    };
    for (const trace of calls) {
        const call = trace[0];
        if (call < 4) for (let at = 1; at < trace.length; at += 2) put(trace[at], trace[at + 1], 0);
        else if (call < 6) {
            const [, x, y, wide] = trace;
            const [tall, tilt, from, to] = call === 4 ? [wide, 0, trace[4], trace[5]] : trace.slice(4);
            const far = Math.max(wide, tall) * grown;
            put(x, y, far);
            sizes.push(far);
            reach = Math.max(reach, far);
            const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
            if (!isWhole(trace)) for (const turn of [from, to]) put(x + Math.cos(turn) * wide * cos - Math.sin(turn) * tall * sin, y + Math.cos(turn) * wide * sin + Math.sin(turn) * tall * cos, 0);
            else if (Math.abs(wide - tall) > 0.02 * wide) put(x + cos * wide, y + sin * wide, 0);
        } else if (call < 8) {
            const [, x, y, wide, tall] = trace;
            put(x, y, 0);
            put(x + wide, y, 0);
            put(x + wide, y + tall, 0);
            put(x, y + tall, 0);
        }
    }
    return joined(live, { kind: 5, look, tone: tone.base, worn: tone.worn, args: [style, calls], spots, sizes, reach, turned }, tone, Math.min(right - left, bottom - top), left, top, right, bottom);
};

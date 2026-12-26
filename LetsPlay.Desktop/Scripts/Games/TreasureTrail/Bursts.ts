import type { Point } from "../Contract.ts";
import { apart, clamp, smooth } from "../Geometry.ts";
import { drawShape } from "../Players.ts";
import { disc, line, ring, shape } from "../Scenery.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { alpha, boardHeight, colours, ease, font, hudHeight, markers, pillsAt, sizes } from "../Theme.ts";
import { steady } from "../Toon.ts";
import { lightUp } from "../Toy/Light.ts";
import { drawPuff } from "../Toy/Smoke.ts";
import { hasToys } from "../Toy/Toys.ts";
import { drawStill } from "../Toy/TrailProps.ts";
import type { Pawn } from "./Draw.ts";
import { drawItem } from "./Items.ts";
import type { Board } from "./Map.ts";
import { angleTo, around, between, bowed, hop, part, perch, sideOf, spring, tokenFor, wayTo } from "./Motions.ts";
import type { Struck } from "./Motions.ts";
import { drawFlame, drawFume, drawMirror, drawProp, gold, white } from "./Props.ts";
import type { Item, Turn, Use } from "./Turn.ts";

export interface Scene {
    context: Paint;
    board: Board;
    turn: Turn;
    use: Use;
    now: number;
    age: number;
    from: Point;
    colour: string;
    pawnOf: (slot: number) => Pawn | undefined;
}

export interface Show {
    under?: (scene: Scene) => void;
    over?: (scene: Scene) => void;
}

export const ice = "#8fd0ff";
export const fires: readonly string[] = ["#ff6a2b", "#ffb52e", "#fff3c4"];
const smokes = ["#66718c", "#8a94ac"];

export const pieces = (context: Paint, { x, y }: Point, reach: number, tones: readonly string[], age: number, { count = 12, takes = 700, size = 0.1, seed = 0, sink = 0.35, inner = 0.3 } = {}): void => {
    for (let piece = 0; piece < count && age >= 0; piece++) {
        const [one, two, three] = [0, 1, 2].map((luck) => steady(seed + piece * 3 + luck));
        const share = age / (takes * (0.75 + 0.5 * three));
        if (share >= 1) continue;
        const angle = (piece / count) * around + one * 0.6;
        const far = reach * (inner + (1 - inner) * (0.3 + 0.7 * two) * ease(share));
        const spot = { x: x + Math.cos(angle) * far, y: y + Math.sin(angle) * far - 30 * Math.min(1, share * 6) * (1 - share) + share * share * reach * sink };
        const grown = reach * size * (0.7 + 0.6 * one) * (1 - share * share);
        if (piece % 3) disc(context, tones[piece % tones.length], spot.x, spot.y, grown);
        else drawProp(context, "glint", spot.x, spot.y, { size: grown / 10, turn: angle + share * 3, colour: tones[piece % tones.length] });
    }
};

export const puffs = (context: Paint, { x, y }: Point, age: number, { count = 6, far = 44, size = 13, takes = 520, colour = white } = {}): void => {
    for (let puff = 0; puff < count && age >= 0; puff++) {
        const [one, two] = [steady(83 + puff * 2), steady(84 + puff * 2)];
        const share = age / (takes * (0.7 + 0.5 * one));
        if (share >= 1) continue;
        const angle = (puff / count) * around + one * 0.5;
        const off = far * (0.7 + 0.3 * two) * ease(share);
        drawFume(context, colour, puff, x + Math.cos(angle) * off, y + Math.sin(angle) * off * 0.4 - share * 22, (size / 25) * (0.7 + 0.6 * two) * (0.6 + 0.9 * share), Math.min(1, share * 12) * (1 - share));
    }
};

export const wave = (context: Paint, { x, y }: Point, reach: number, colour: string, share: number, width = 9): void => {
    if (share <= 0 || share >= 1) return;
    ring(context, alpha(colour, 1 - share), width * (1 - share) + 1, x, y + 8, reach * ease(share), reach * 0.52 * ease(share));
};

export const tail = (context: Paint, colour: string, width: number, spots: readonly Point[], least = 0): void => {
    const kept = spots.filter((spot, index) => index === 0 || apart(spot, spots[index - 1]) > 0.5);
    if (kept.length < 3) return;
    const edges = kept.map((spot, index): [one: Spot, other: Spot] => {
        const angle = angleTo(kept[Math.max(0, index - 1)], kept[Math.min(kept.length - 1, index + 1)]) + Math.PI / 2;
        const half = (width / 2) * (least + ((1 - least) * index) / (kept.length - 1));
        const [offX, offY] = [Math.cos(angle) * half, Math.sin(angle) * half];
        return [[spot.x + offX, spot.y + offY], [spot.x - offX, spot.y - offY]];
    });
    shape(context, colour, [...edges.map(([one]) => one), ...edges.map(([, other]) => other).toReversed()], 200);
};

export const trailed = (path: (share: number) => Point, share: number, back: number, count = 8): Point[] => Array.from({ length: count }, (_, step) => path(Math.max(0, share - back + (back * step) / (count - 1))));

export const blast = (context: Paint, { x, y }: Point, reach: number, age: number, seed = 0): void => {
    if (age < 0 || age >= 1000) return;
    lightUp(context, [x, y, reach * 0.7], 260 + reach * 4, "#ffb060", 3 * Math.min(1, age / 45) * (1 - part(age, 60, 520)));
    wave(context, { x, y }, reach * 1.35, "#fff3c4", age / 300, 14);
    for (let puff = 0; puff < 9; puff++) {
        const [one, two] = [steady(seed + puff), steady(seed + puff + 50)];
        const angle = (puff / 9) * around + one * 0.7;
        const far = reach * (0.35 + 0.5 * two) * ease(age / 420);
        drawFume(context, smokes[puff % 2], puff, x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.7 - 44 * ease(age / 900), (reach / 25) * (0.3 + 0.13 * one) * (0.5 + 0.8 * ease(age / 700)), Math.min(1, age / 60) * (1 - part(age, 200, 760 + 240 * two)));
    }
    const burning = Math.min(1.1, 0.5 + age / 120);
    for (let lick = 0; lick < 9; lick++) {
        const [one, two] = [steady(seed + lick + 20), steady(seed + lick + 70)];
        const [angle, far] = [(lick / 8) * around + seed, lick < 8 ? reach * (0.26 + 0.14 * two) * Math.min(1.1, 0.4 + age / 160) : 0];
        const [atX, atY, wide, left] = [x + Math.cos(angle) * far, y - 6 + Math.sin(angle) * far * 0.85, reach * (lick < 8 ? 0.26 + 0.1 * one : 0.46) * burning, 1 - part(age, 130 + 110 * two, 320 + 160 * two)];
        if (hasToys()) {
            context.globalAlpha = left;
            drawPuff(context, lick % 3 ? ["#ffc04f", "#ea4a16"] : ["#fff6cf", "#ffa02e"], lick, atX, atY - 14 * (1 - left), wide * (1.9 + 0.5 * (1 - left)), one * 6);
            context.globalAlpha = 1;
        } else drawProp(context, "fire", atX, atY, { size: (wide / 25) * left, turn: one * 6 });
    }
};

export const knock = (context: Paint, { x, y }: Point, age: number, reach = 74, tone = "#ffe9a8", seed = 0): void => {
    if (age < 0 || age >= 900) return;
    if (age < 45) drawProp(context, "glint", x, y, { size: reach / 26, turn: 0.4, colour: tone });
    if (age < 220) ring(context, alpha(white, 1 - age / 220), 7 * (1 - age / 220) + 1, x, y, reach * (0.4 + 0.6 * ease(age / 220)));
    pieces(context, { x, y }, reach, [tone, white, tone], age, { count: 9, seed, inner: 0.42 });
};

export const dizzy = (context: Paint, pawn: Pawn, age: number, takes: number): void => {
    const strength = Math.min(spring(age), 1 - part(age, takes - 160, takes));
    if (age < 0 || strength <= 0.05) return;
    const head = { x: pawn.x + Math.sin(pawn.turn) * 34, y: pawn.y - pawn.lift - 6 - Math.cos(pawn.turn) * 38 };
    for (let star = 0; star < 3; star++) {
        const angle = (star * around) / 3 + age / 150;
        drawShape(context, "star", head.x + Math.cos(angle) * 30 * strength, head.y + Math.sin(angle) * 9, (8 + 2 * Math.sin(angle)) * strength, gold);
    }
};

export const bolt = (context: Paint, from: Point, to: Point, age: number, seed: number): void => {
    const width = 13 * (1 - part(age, 50, 260));
    if (age < 0 || width <= 0.3) return;
    const [long, way] = [apart(from, to), wayTo(from, to)];
    const count = clamp(Math.round(long / 75), 3, 7);
    const beside = ({ x, y }: Point, off: number): Point => ({ x: x + way.y * off, y: y - way.x * off });
    const joints = Array.from({ length: count + 1 }, (_, joint): Point => (joint % count ? beside(between(from, to, (joint + 0.3 * (steady(seed + joint + 9) - 0.5)) / count), (joint % 2 ? 1 : -1) * (12 + 22 * steady(seed + joint)) * Math.min(1, long / 300)) : joint ? to : from));
    const strike = (tone: string, wide: number, spots: readonly Point[]) => {
        const side = (one: number) => spots.map((spot, joint) => beside(spot, (one * wide * (1 - (0.7 * joint) / spots.length)) / 2)).map(({ x, y }): Spot => [x, y]);
        shape(context, tone, [...side(-1), ...side(1).toReversed()], 2);
    };
    const [{ x, y }] = joints.slice(3);
    const branch = [{ x, y }, { x: x + 46, y: y + 34 }, { x: x + 40, y: y + 62 }, { x: x + 74, y: y + 100 }];
    for (const [tone, wide] of [["#7a5cff", width * 2.5], ["#ffe46b", width * 1.7], [white, width * 0.8]] as const) {
        if (to.y - from.y > 260) strike(tone, wide * 0.6, branch);
        strike(tone, wide, joints);
    }
};

export const curved = (from: Point, to: Point, share: number): Point => {
    const over = { x: from.x + (to.x - from.x) * 0.2, y: Math.max(hudHeight + 20, Math.min(from.y, to.y) - 230) };
    return between(between(from, over, share), between(over, to, share), share);
};

export const flown = (context: Paint, path: (share: number) => Point, share: number): void => {
    const [size, takes, burns] = [0.8, 420, 260];
    for (let puff = 0; puff < 20; puff++) {
        const passed = (puff + 0.5) / 20;
        const age = takes * (share - passed);
        if (age < 0 || age > burns * 1.6 || (share > 1 && passed > 0.8)) continue;
        const [{ x, y }, luck] = [path(passed), steady(puff + 5)];
        drawFume(context, white, puff, x + (luck - 0.5) * 12, y + (luck - 0.5) * 12 + 4 - age / 30, size * 0.8 * (0.6 + 0.5 * luck) * (0.55 + age / burns / 1.6), Math.min(1, age / 40) * (1 - part(age, 0, burns * 1.6)));
    }
    if (share <= 0 || share >= 1) return;
    const { x, y } = path(share);
    const angle = angleTo(path(share), path(Math.min(1, share + 0.03))) + Math.PI / 2;
    drawFlame(context, x - Math.sin(angle) * 40 * size, y + Math.cos(angle) * 40 * size, angle, takes * share, size);
    drawProp(context, "rocket", x, y, { size, turn: angle });
};

export const drawBigHeart = (context: Paint, { x, y }: Point, size: number, count: number | null = null): void => {
    drawProp(context, "heart", x, y, { size });
    if (count === null || size < 0.3) return;
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    Object.assign(context, { font: font(sizes.title, 900), textAlign: "center", textBaseline: "middle", fillStyle: white });
    context.fillText(String(count), 0, 1);
    context.restore();
};

export const drawFunnel = (context: Paint, x: number, y: number, now: number, size: number): void => {
    const bent = (high: number) => x + Math.sin(now / 170 + high * 3.4) * 20 * high;
    for (let layer = 0; layer < 12; layer++) {
        const high = layer / 11;
        const [left, top, reach] = [bent(high), y - high * 214 * size, (13 + 84 * high ** 1.35) * size];
        context.save();
        context.globalAlpha *= 0.66;
        context.translate(left, top);
        context.scale(reach / 100, reach / 100);
        drawStill(context, "item whirl", [0, 0, 210, 100], (still) => disc(still, "#8aa0c8", 0, 0, 100, 34));
        context.restore();
        const angle = now / (74 + layer * 5) + layer * 1.3;
        for (const turn of [0, Math.PI]) line(context, alpha(white, 0.9), 2.5 + 3 * high, Array.from({ length: 6 }, (_, step): Spot => [left + Math.cos(angle + turn + step * 0.24) * reach, top + Math.sin(angle + turn + step * 0.24) * (reach * 0.3 + 4)]));
    }
    for (let bit = 0; bit < 9; bit++) {
        const [high, angle] = [(steady(bit) + now / 900) % 1, now / 120 + bit * 2.4];
        const reach = (20 + 88 * high ** 1.35) * size;
        disc(context, ["#8bcf5f", "#c98b4b", white][bit % 3], bent(high) + Math.cos(angle) * reach, y - high * 214 * size + Math.sin(angle) * reach * 0.3, 4.5, 3, angle);
    }
};

export const crack = (context: Paint, from: Point, to: Point, opened: number, wide: number, seed: number): void => {
    if (opened < 0.05 || wide < 0.4) return;
    const way = wayTo(from, to);
    const joints = Array.from({ length: 6 }, (_, joint): Point => {
        const spot = between(from, to, (opened * joint) / 5);
        const off = joint === 0 ? 0 : (joint % 2 ? 1 : -1) * (4 + 8 * steady(seed + joint));
        return { x: spot.x - way.y * off, y: spot.y + 8 + way.x * off };
    });
    const lips = (down: number, side: number) => joints.map((spot, joint): Spot => [spot.x + (side * way.y * wide * (1 - joint / 5)) / 2, spot.y - (side * way.x * wide * (1 - joint / 5) * 0.8) / 2 + down]);
    for (const [tone, down] of [["rgba(255, 236, 200, 0.6)", 3], ["#33211a", 0]] as const) shape(context, tone, [...lips(down, 1), ...lips(down, -1).toReversed()], 1);
};

export const drawTarget = (context: Paint, x: number, y: number, reach: number, turn: number): void => {
    for (const [tone, width] of [["rgba(70, 0, 12, 0.6)", 9], [colours.danger, 5]] as const) {
        ring(context, tone, width, x, y, reach, reach * 0.5);
        for (let mark = 0; mark < 4; mark++) {
            const angle = turn + (mark * around) / 4;
            line(context, tone, width, [[x + Math.cos(angle) * reach * 0.78, y + Math.sin(angle) * reach * 0.39], [x + Math.cos(angle) * reach * 1.26, y + Math.sin(angle) * reach * 0.63]]);
        }
    }
};

export const drawPane = (context: Paint, x: number, y: number, angle: number, shine: number): void => {
    const [side, front] = [Math.cos(angle), Math.sin(angle)];
    const wide = 5 + 25 * Math.abs(front);
    const [left, top] = [x + side * 42 - wide / 2, y + front * 9 - 29];
    context.save();
    context.translate(left + wide / 2, top + 28);
    context.scale((wide / 30) * 0.72, 0.9);
    drawMirror(context, 0, 0);
    context.restore();
    if (shine > 0) disc(context, alpha(white, Math.min(1, shine)), left + wide / 2, top + 28, wide * 0.48, 27);
};

export const drawGuard = (context: Paint, { x, y }: Point, kind: Struck["guard"], age: number, away: Point): void => {
    if (age < 0 || age >= 800) return;
    const middle = { x, y: y - 13 };
    const hit = { x: middle.x - away.x * 40, y: middle.y - away.y * 34 };
    const tone = kind === "mirror" ? "#d8f3ff" : ice;
    if (kind === "shield" && age < 130) {
        drawProp(context, "bubble", middle.x, middle.y, { size: 0.9, wide: 1 - 0.16 * Math.abs(away.x) * (1 - age / 130), tall: 1 - 0.14 * Math.abs(away.y) * (1 - age / 130) });
        for (const late of [0, 45]) ring(context, alpha(white, 0.9 * (1 - part(age, late, late + 130))), 4, hit.x, hit.y, 40 * part(age, late, late + 130));
    }
    if (age < 90) drawProp(context, "glint", hit.x, hit.y, { size: 2.6 - age / 90, turn: age / 200, colour: tone });
    const burst = part(age, kind === "shield" ? 110 : 0, 720);
    if (burst <= 0 || burst >= 1) return;
    if (burst < 0.4) ring(context, alpha(tone, 1 - burst / 0.4), 7 * (1 - burst / 0.4), middle.x, middle.y, 42 + 36 * ease(burst / 0.4));
    for (let splinter = 0; splinter < 11; splinter++) {
        const luck = steady(splinter + 3);
        const angle = (splinter / 11) * around + luck * 0.5;
        const far = 40 + (34 + 44 * luck) * ease(burst);
        const long = 10 * (1 - burst);
        const [left, top, turn] = [middle.x + Math.cos(angle) * far, middle.y + Math.sin(angle) * far + 34 * burst * burst, angle + burst * 5 * (luck - 0.5)];
        for (const [paint, width] of [["#3d86c6", 8 * (1 - burst)], [splinter % 2 ? white : tone, 5 * (1 - burst)]] as const) line(context, paint, width, [[left - Math.sin(turn) * long, top + Math.cos(turn) * long], [left + Math.cos(turn) * 3, top + Math.sin(turn) * 3], [left + Math.sin(turn) * long, top - Math.cos(turn) * long]]);
    }
};

export const drawToken = (context: Paint, item: Item, { x, y }: Point, grown: number, colour: string): void => {
    if (grown < 0.2) return;
    context.save();
    context.translate(x, y);
    context.scale(grown, grown);
    drawItem(context, item, 0, 0, 26, colour);
    context.restore();
};

export const intro = ({ context, turn, use, age, from, colour }: Scene, to = perch(from)): void => {
    if (age >= tokenFor + 130) return;
    const plate = pillsAt.get(use.slot);
    const start = plate ? { x: plate.x + markers.card, y: plate.y } : { x: to.x, y: boardHeight };
    const before = turn.uses[turn.uses.indexOf(use) - 1];
    const boxed = before?.became === use.item && before.lands === use.at;
    const path = (share: number) => (boxed ? between(perch(from), to, smooth(share)) : bowed(start, to, smooth(share), 70 * sideOf(to)));
    const [share, gone] = [part(age, 0, tokenFor), part(age, tokenFor, tokenFor + 130)];
    const spot = path(share);
    if (!boxed && share < 1) tail(context, alpha(colour, 0.5), 22, trailed(path, share, 0.4));
    if (gone) ring(context, alpha(white, 1 - gone), 6 * (1 - gone), spot.x, spot.y, 26 + 30 * ease(gone));
    drawToken(context, use.item, spot, gone ? 1.15 * (1 - gone) ** 2 : boxed ? 1.25 + 0.25 * hop(share) : 0.55 + 0.6 * share, colour);
};

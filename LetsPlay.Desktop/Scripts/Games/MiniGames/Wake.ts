import type { BotMove, BotPage, Pillar, Point, Positions, Rectangle, Wall } from "../Contract.ts";
import { apart, nearestOn } from "../Geometry.ts";
import { runnerRadius, touchesAny } from "../Runner.ts";
import { boardHeight, boardWidth } from "../Theme.ts";

interface Step extends Point {
    gone: number;
}

export type Wakes = Map<number, Step[]>;

const stepLeast = 3;
const jumpFrom = 240;

export const follow = (wakes: Wakes, positions: Positions | undefined, kept: number): void => {
    for (const [key, spot] of Object.entries(positions ?? {})) {
        if (!spot) continue;
        const wake = wakes.get(Number(key));
        const last = wake?.at(-1);
        const moved = last ? apart(last, spot) : Infinity;
        if (!wake || !last || moved > jumpFrom) wakes.set(Number(key), [{ x: spot.x, y: spot.y, gone: 0 }]);
        else if (moved >= stepLeast) {
            wake.push({ x: spot.x, y: spot.y, gone: last.gone + moved });
            while (wake[1].gone < last.gone + moved - kept) wake.shift();
        }
    }
};

const seen: { game: number; wakes: Wakes } = { game: 0, wakes: new Map() };
export const followSeen = (game: number, positions: Positions | undefined, kept: number): Wakes => {
    if (seen.game !== game) Object.assign(seen, { game, wakes: new Map() });
    follow(seen.wakes, positions, kept);
    return seen.wakes;
};

export const spotBack = (wakes: Wakes, slot: number, back: number): Point | null => {
    const wake = wakes.get(slot);
    if (!wake) return null;
    const gone = wake[wake.length - 1].gone - back;
    const place = wake.findLastIndex((step) => step.gone <= gone);
    if (place < 0) {
        const [first, short] = [wake[0], wake[0].gone - gone];
        const [aside, down] = [first.x - boardWidth / 2, first.y - boardHeight / 2];
        const turn = Math.atan2(down, aside) + (aside * down > 0 ? -Math.PI / 2 : Math.PI / 2);
        return { x: first.x + Math.cos(turn) * short, y: first.y + Math.sin(turn) * short };
    }
    const [from, to] = [wake[place], wake[place + 1] ?? wake[place]];
    const share = to === from ? 0 : (gone - from.gone) / (to.gone - from.gone);
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
};

export const headingAt = (wakes: Wakes, slot: number, back: number): number => {
    const [from, to] = [spotBack(wakes, slot, back + 14), spotBack(wakes, slot, Math.max(0, back - 14))];
    return from && to ? Math.atan2(to.y - from.y, to.x - from.x) : 0;
};

export const round = <Kind extends string>(kind: Kind, usual: number) => (x: number, y: number, radius = usual): Pillar & { kind: Kind } => ({ kind, x, y, radius });
export const long = <Kind extends string>(kind: Kind, wideUsual = 0, highUsual = 0) => (x: number, y: number, width = wideUsual, height = highUsual): Rectangle & { kind: Kind } => ({ kind, x, y, width, height });

export const flipped = <Each extends Wall>(solids: readonly Each[], turn: number, middleY: number): Each[] =>
    solids.map((solid) => {
        const [wide, high] = solid.radius == null ? [solid.width, solid.height] : [0, 0];
        return { ...solid, x: turn % 2 ? boardWidth - solid.x - wide : solid.x, y: turn > 1 ? middleY * 2 - solid.y - high : solid.y };
    });

export const spotsRound = (slots: readonly number[], middle: Point, wide: number, high: number, solids: readonly Wall[], room: number): { [slot: number]: Point } => {
    const placed: Point[] = [];
    for (const place of slots.keys()) {
        const at = (off: number): Point => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length + (off % 2 ? off + 1 : -off) * 0.02;
            return { x: Math.round(middle.x + Math.cos(angle) * wide), y: Math.round(middle.y + Math.sin(angle) * high) };
        };
        placed.push(Array.from({ length: 80 }, (_, off) => at(off)).find((spot) => !touchesAny(spot, room, solids) && placed.every((other) => apart(other, spot) > room * 2)) ?? at(0));
    }
    return Object.fromEntries(slots.map((slot, place) => [slot, placed[place]]));
};

const inTheWay = (from: Point, to: Point, wall: Wall): boolean => {
    const room = runnerRadius - 2;
    if (wall.radius != null) return apart(nearestOn(from, to, wall), wall) < wall.radius + room;
    let [enters, leaves] = [0, 1];
    for (const [start, end, low, high] of [[from.x, to.x, wall.x, wall.x + wall.width], [from.y, to.y, wall.y, wall.y + wall.height]]) {
        const [one, other] = [low - room - start, high + room - start].map((edge) => edge / (end - start || 1e-9));
        enters = Math.max(enters, Math.min(one, other));
        leaves = Math.min(leaves, Math.max(one, other));
    }
    return enters < leaves;
};

const cornerRoom = runnerRadius + 14;
const cornersOf = (wall: Wall): Point[] =>
    wall.radius != null
        ? Array.from({ length: 8 }, (_, turn) => ({ x: wall.x + Math.cos((turn * Math.PI) / 4) * (wall.radius + cornerRoom) * 1.08, y: wall.y + Math.sin((turn * Math.PI) / 4) * (wall.radius + cornerRoom) * 1.08 }))
        : [wall.x - cornerRoom, wall.x + wall.width + cornerRoom].flatMap((x) => [wall.y - cornerRoom, wall.y + wall.height + cornerRoom].map((y) => ({ x, y })));

export const wayRound = (at: Point, target: Point, solids: readonly Wall[], fence: readonly Wall[]): Point => {
    const gapTo = (wall: Wall) => (wall.radius != null ? apart(at, wall) - wall.radius : Math.hypot(Math.max(wall.x - at.x, at.x - wall.x - wall.width, 0), Math.max(wall.y - at.y, at.y - wall.y - wall.height, 0)));
    const blocking = solids.filter((wall) => inTheWay(at, target, wall)).sort((one, other) => gapTo(one) - gapTo(other))[0];
    if (!blocking) return target;
    const costOf = (corner: Point) => apart(at, corner) + apart(corner, target);
    const ways = cornersOf(blocking).filter((corner) => apart(at, corner) > 6 && !touchesAny(corner, runnerRadius, solids) && !touchesAny(corner, runnerRadius, fence) && !inTheWay(at, corner, blocking));
    return ways.length ? ways.reduce((best, corner) => (costOf(corner) < costOf(best) ? corner : best)) : target;
};

const thinkEvery = 50;
export const nowAndThen = ({ now, noticed }: BotPage, think: () => BotMove | null): BotMove | null => {
    const turn = Math.floor(now / thinkEvery);
    const last = noticed?.get("thought") as { turn: number; move: BotMove | null } | undefined;
    if (last?.turn === turn) return last.move;
    const move = think();
    noticed?.set("thought", { turn, move });
    return move;
};

import type { Control, Effect, Lags, Point, Position, Positions, Wall } from "./Contract.ts";
import { apart, clamp } from "./Geometry.ts";
import { boardHeight, boardWidth, hudHeight } from "./Theme.ts";

export interface Runner extends Point {
    dashUntil: number;
    readyAt: number;
    pushX: number;
    pushY: number;
    pushAt: number;
    stunUntil: number;
    credit?: number;
    heading?: number;
    slide?: Point;
}

interface Rules extends Partial<Control> {
    radius?: number;
    dashing?: boolean;
    slack?: number;
}

interface Swept extends Point {
    touched: boolean;
}

export const runnerRadius = 16;
export const runnerSpeed = 900;
export const dashFactor = 2;
export const dashMilliseconds = 300;
export const dashCooldown = 4000;
export const pushMilliseconds = 500;

export const creditSeconds = 0.3;
const creditRate = 1.1;

export const claimSlack = 50;

const slideFor = 0.4;
const slideEase = 4;

const stepLength = runnerRadius / 2;
const clear = 0.001;

const inBoard = (point: Point, radius: number): Point => ({
    x: clamp(point.x, radius, boardWidth - radius),
    y: clamp(point.y, hudHeight + radius, boardHeight - radius),
});

export const touches = (point: Point, radius: number, wall: Wall): boolean => {
    if (wall.radius != null) return apart(point, wall) < wall.radius + radius;
    const nearestX = Math.max(wall.x, Math.min(point.x, wall.x + wall.width));
    const nearestY = Math.max(wall.y, Math.min(point.y, wall.y + wall.height));
    return Math.hypot(point.x - nearestX, point.y - nearestY) < radius;
};

export const touchesAny = (point: Point, radius: number, walls?: readonly Wall[]): boolean => (walls ?? []).some((wall) => touches(point, radius, wall));

const pushOut = (point: Point, radius: number, wall: Wall): Point => {
    if (wall.radius != null) {
        const distance = apart(point, wall) || 1;
        const reach = wall.radius + radius + clear;
        return { x: wall.x + ((point.x - wall.x) / distance) * reach, y: wall.y + ((point.y - wall.y) / distance) * reach };
    }
    const nearestX = Math.max(wall.x, Math.min(point.x, wall.x + wall.width));
    const nearestY = Math.max(wall.y, Math.min(point.y, wall.y + wall.height));
    const distance = Math.hypot(point.x - nearestX, point.y - nearestY);
    if (distance > 0) return { x: nearestX + ((point.x - nearestX) / distance) * (radius + clear), y: nearestY + ((point.y - nearestY) / distance) * (radius + clear) };
    const exits = [
        { x: wall.x - radius, y: point.y, cost: point.x - wall.x },
        { x: wall.x + wall.width + radius, y: point.y, cost: wall.x + wall.width - point.x },
        { x: point.x, y: wall.y - radius, cost: point.y - wall.y },
        { x: point.x, y: wall.y + wall.height + radius, cost: wall.y + wall.height - point.y },
    ];
    return exits.reduce((best, exit) => (exit.cost < best.cost ? exit : best));
};

export const keepOut = (point: Point, radius: number, walls?: readonly Wall[]): Point => (walls ?? []).reduce((kept, wall) => (touches(kept, radius, wall) ? pushOut(kept, radius, wall) : kept), point);

export const sweep = (from: Point, to: Point, radius: number, walls?: readonly Wall[]): Swept => {
    const distance = apart(to, from);
    const steps = Math.max(1, Math.ceil(distance / stepLength));
    const stepX = (to.x - from.x) / steps;
    const stepY = (to.y - from.y) / steps;
    let position = { x: from.x, y: from.y };
    let touched = false;
    for (let step = 0; step < steps; step++) {
        let next = inBoard({ x: position.x + stepX, y: position.y + stepY }, radius);
        if (touchesAny(next, radius, walls)) {
            touched = true;
            next = keepOut(next, radius, walls);
            if (touchesAny(next, radius, walls)) return { x: position.x, y: position.y, touched };
        }
        position = next;
    }
    return { x: position.x, y: position.y, touched };
};

export const newRunner = (at: Point): Runner => ({ x: at.x, y: at.y, dashUntil: 0, readyAt: 0, pushX: 0, pushY: 0, pushAt: 0, stunUntil: 0 });

export const dashSlack = 50;

export const startDash = (runner: Runner, now: number, cooldown = dashCooldown, slack = 0): boolean => {
    if (now < runner.readyAt - slack) return false;
    runner.dashUntil = now + dashMilliseconds;
    runner.readyAt = Math.max(now, runner.readyAt) + cooldown;
    return true;
};

export const shove = (runner: Runner, velocityX: number, velocityY: number, now: number): void => {
    runner.pushX = velocityX;
    runner.pushY = velocityY;
    runner.pushAt = now;
};

export const step = (runner: Runner, target: Point, milliseconds: number, now: number, rules: Rules = {}): { touched: boolean } => {
    const radius = rules.radius ?? runnerRadius;
    const stunned = now < runner.stunUntil;
    const pushLeft = 1 - (now - runner.pushAt) / pushMilliseconds;
    if (rules.frozen || (stunned && pushLeft <= 0)) return { touched: false };
    const seconds = Math.min(milliseconds, 100) / 1000;
    target = rules.holds?.find((hold) => apart(hold, runner) < hold.radius + radius) ?? target;
    const dashing = now < runner.dashUntil;
    const speed = stunned ? 0 : (rules.speed ?? runnerSpeed) * (dashing ? (rules.dash?.factor ?? dashFactor) : 1);
    const towardX = target.x - runner.x;
    const towardY = target.y - runner.y;
    const distance = Math.hypot(towardX, towardY);
    const reach = Math.min(distance, speed * seconds);
    let moveX = distance > 0 ? (towardX / distance) * reach : 0;
    let moveY = distance > 0 ? (towardY / distance) * reach : 0;
    if (rules.steer) {
        runner.heading ??= rules.steer.heading;
        const want = distance > 1 ? Math.atan2(towardY, towardX) : runner.heading;
        const off = Math.atan2(Math.sin(want - runner.heading), Math.cos(want - runner.heading));
        runner.heading += Math.max(-rules.steer.turn * seconds, Math.min(rules.steer.turn * seconds, off));
        moveX = Math.cos(runner.heading) * speed * seconds;
        moveY = Math.sin(runner.heading) * speed * seconds;
    }
    if (rules.slippery) {
        const want = distance > 0 ? Math.min(speed, distance * slideEase) / distance : 0;
        const grip = 1 - Math.exp(-seconds / slideFor);
        const slide = (runner.slide ??= { x: 0, y: 0 });
        slide.x += (towardX * want - slide.x) * grip;
        slide.y += (towardY * want - slide.y) * grip;
        moveX = slide.x * seconds;
        moveY = slide.y * seconds;
    }
    if (pushLeft > 0) {
        moveX += runner.pushX * pushLeft * seconds;
        moveY += runner.pushY * pushLeft * seconds;
    }
    const moved = sweep(runner, { x: runner.x + moveX, y: runner.y + moveY }, radius, rules.walls);
    runner.x = moved.x;
    runner.y = moved.y;
    if (moved.touched) delete runner.slide;
    return { touched: moved.touched };
};

export const accept = (previous: Pick<Runner, "x" | "y" | "credit">, claimed: Point, milliseconds: number, rules: Rules = {}): Swept => {
    const radius = rules.radius ?? runnerRadius;
    if (rules.frozen) return { x: previous.x, y: previous.y, touched: false };
    const seconds = clamp(milliseconds, 0, 250) / 1000;
    const rate = (rules.speed ?? runnerSpeed) * (rules.dashing ? (rules.dash?.factor ?? dashFactor) : 1);
    const credit = Math.min(creditSeconds, (previous.credit ?? creditSeconds) + seconds * creditRate);
    const allowed = rate * credit + (rules.slack ?? 0);
    const towardX = claimed.x - previous.x;
    const towardY = claimed.y - previous.y;
    const distance = Math.hypot(towardX, towardY);
    const scale = distance > allowed ? allowed / distance : 1;
    const moved = sweep(previous, { x: previous.x + towardX * scale, y: previous.y + towardY * scale }, radius, rules.walls);
    previous.credit = Math.max(0, credit - apart(moved, previous) / rate);
    return moved;
};

export const openFor = (lags: Lags, slots: readonly number[], first: number, most: number): number => {
    const later = Math.max(...slots.map((slot) => lags[slot] ?? 0)) - (lags[first] ?? 0);
    return later > 0 ? Math.min(most, later + claimSlack) : 0;
};

export const bumpSpeed = 700;
export const shoveSpeed = 3000;
export const shoveStun = 600;
const bumpPause = 250;

const pathMost = 100;

export interface Shoved {
    by: number;
    victim: number;
}

const pathFrom = (dasher: Position): Point => (dasher.from && apart(dasher, dasher.from) <= pathMost ? dasher.from : dasher);

const contactOf = (dasher: Position, rival: Point): Point => {
    const from = pathFrom(dasher);
    const alongX = dasher.x - from.x;
    const alongY = dasher.y - from.y;
    const length = alongX ** 2 + alongY ** 2;
    const share = length > 0 ? clamp(((rival.x - from.x) * alongX + (rival.y - from.y) * alongY) / length, 0, 1) : 1;
    return { x: from.x + alongX * share, y: from.y + alongY * share };
};

const unit = (from: Point, to: Point, fallback: Point): Point => {
    const length = apart(to, from);
    return length > 0.5 ? { x: (to.x - from.x) / length, y: (to.y - from.y) / length } : fallback;
};

export const bump = (slots: readonly number[], positions: Positions, pauses: { [pair: string]: number | undefined }, now: number, effects: Effect[], shoveWith = shoveSpeed): Shoved[] => {
    const shoved: Shoved[] = [];
    for (const [index, first] of slots.entries()) {
        for (const second of slots.slice(index + 1)) {
            const one = positions[first];
            const other = positions[second];
            if (!one || !other) continue;
            const pair = `${Math.min(first, second)}:${Math.max(first, second)}`;
            let dashed = false;
            for (const [by, victim, dasher, rival, side] of [
                [first, second, one, other, 1],
                [second, first, other, one, -1],
            ] as const) {
                const key = `dash ${by}:${victim}`;
                if (!dasher.dashing || now < (pauses[key] ?? 0)) continue;
                const contact = contactOf(dasher, rival);
                if (apart(rival, contact) >= runnerRadius * 2) continue;
                pauses[key] = now + dashMilliseconds + bumpPause;
                const away = unit(contact, rival, unit(pathFrom(dasher), dasher, { x: side, y: 0 }));
                effects.push({ slot: victim, kind: "push", x: away.x * shoveWith, y: away.y * shoveWith });
                if (!rival.dashing) effects.push({ slot: by, kind: "push", x: -away.x * bumpSpeed, y: -away.y * bumpSpeed });
                effects.push({ slot: victim, kind: "stun", until: now + shoveStun });
                effects.push({ kind: "sound", name: "hit", slot: by }, { kind: "sound", name: "bump", slot: victim });
                shoved.push({ by, victim });
                dashed = true;
            }
            const distance = apart(other, one);
            // The dash holds the plain bump off too, or that would replace the shove
            if (dashed) pauses[pair] = now + bumpPause;
            if (dashed || distance >= runnerRadius * 2 || now < (pauses[pair] ?? 0)) continue;
            pauses[pair] = now + bumpPause;
            const away = unit(one, other, { x: 1, y: 0 });
            effects.push({ slot: second, kind: "push", x: away.x * bumpSpeed, y: away.y * bumpSpeed });
            effects.push({ slot: first, kind: "push", x: -away.x * bumpSpeed, y: -away.y * bumpSpeed });
        }
    }
    return shoved;
};

export const nearestTo = (spot: Point, slots: readonly number[], positions: Positions, within: number): number | null => {
    const near = slots.flatMap((slot) => (positions[slot] ? [{ slot, off: apart(positions[slot], spot) }] : [])).filter(({ off }) => off < within);
    return near.length ? near.reduce((best, each) => (each.off < best.off ? each : best)).slot : null;
};

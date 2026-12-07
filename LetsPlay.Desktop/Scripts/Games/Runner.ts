import type { Control, Effect, Point, Positions, Wall, Zone } from "./Contract.ts";
import { boardHeight, boardWidth, hudHeight } from "./Theme.ts";

// Runner Or Shared Cursor, Kept Alike By Page And Host
export interface Runner extends Point {
    dashUntil: number;
    readyAt: number;
    pushX: number;
    pushY: number;
    pushAt: number;
    stunUntil: number;

    // Travel Time Banked By accept
    credit?: number;
}

// What step And accept Move By: Control Plus Caller Extras
export interface Rules extends Partial<Control> {
    radius?: number;
    dashing?: boolean;
    slack?: number;
}

// Where A Sweep Ended, And Whether It Touched A Wall
export interface Swept extends Point {
    touched: boolean;
}

// Equal For Every Mouse And DPI, In Board Pixels
export const runnerRadius = 16;
export const runnerSpeed = 900;
export const dashFactor = 2;
export const dashMilliseconds = 300;
export const dashCooldown = 4000;
export const pushMilliseconds = 500;

// Travel Time Earned And Banked
export const creditSeconds = 0.3;
export const creditRate = 1.1;

// Small Steps, So A Dash Never Jumps A Wall
const stepLength = runnerRadius / 2;
const clear = 0.001;

const inBoard = (point: Point, radius: number): Point => ({
    x: Math.min(boardWidth - radius, Math.max(radius, point.x)),
    y: Math.min(boardHeight - radius, Math.max(hudHeight + radius, point.y)),
});

// A Wall Is A Rectangle Or A Round Pillar
export const touches = (point: Point, radius: number, wall: Wall): boolean => {
    if (wall.radius != null) return Math.hypot(point.x - wall.x, point.y - wall.y) < wall.radius + radius;
    const nearestX = Math.max(wall.x, Math.min(point.x, wall.x + wall.width));
    const nearestY = Math.max(wall.y, Math.min(point.y, wall.y + wall.height));
    return Math.hypot(point.x - nearestX, point.y - nearestY) < radius;
};

export const touchesAny = (point: Point, radius: number, walls?: readonly Wall[]): boolean => (walls ?? []).some((wall) => touches(point, radius, wall));

// Pushed Out Of A Wall The Shortest Way, Runners Slide
const pushOut = (point: Point, radius: number, wall: Wall): Point => {
    if (wall.radius != null) {
        const distance = Math.hypot(point.x - wall.x, point.y - wall.y) || 1;
        // A Hair Past Touching: Rounding Exact Contact Stuck Runners Inside
        const reach = wall.radius + radius + clear;
        return { x: wall.x + ((point.x - wall.x) / distance) * reach, y: wall.y + ((point.y - wall.y) / distance) * reach };
    }
    const nearestX = Math.max(wall.x, Math.min(point.x, wall.x + wall.width));
    const nearestY = Math.max(wall.y, Math.min(point.y, wall.y + wall.height));
    const distance = Math.hypot(point.x - nearestX, point.y - nearestY);
    if (distance > 0) return { x: nearestX + ((point.x - nearestX) / distance) * (radius + clear), y: nearestY + ((point.y - nearestY) / distance) * (radius + clear) };
    // Centre Inside The Wall, Out Through The Nearest Side
    const exits = [
        { x: wall.x - radius, y: point.y, cost: point.x - wall.x },
        { x: wall.x + wall.width + radius, y: point.y, cost: wall.x + wall.width - point.x },
        { x: point.x, y: wall.y - radius, cost: point.y - wall.y },
        { x: point.x, y: wall.y + wall.height + radius, cost: wall.y + wall.height - point.y },
    ];
    return exits.reduce((best, exit) => (exit.cost < best.cost ? exit : best));
};

// Moves From A Toward B, Sliding On Walls
export const sweep = (from: Point, to: Point, radius: number, walls?: readonly Wall[]): Swept => {
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(distance / stepLength));
    const stepX = (to.x - from.x) / steps;
    const stepY = (to.y - from.y) / steps;
    let position = { x: from.x, y: from.y };
    let touched = false;
    for (let step = 0; step < steps; step++) {
        // Steps Start Where The Last Ended, Walls Cost Their Share
        let next = inBoard({ x: position.x + stepX, y: position.y + stepY }, radius);
        const hit = (walls ?? []).find((wall) => touches(next, radius, wall));
        if (hit) {
            touched = true;
            next = pushOut(next, radius, hit);
            // A Corner Between Two Walls Holds The Runner Still
            if (touchesAny(next, radius, walls)) return { x: position.x, y: position.y, touched };
        }
        position = next;
    }
    return { x: position.x, y: position.y, touched };
};

// The Slowest Zone It Stands In Sets Its Speed
export const zoneFactor = (point: Point, zones?: readonly Zone[]): number => {
    let factor = 1;
    for (const zone of zones ?? []) {
        if (point.x >= zone.x && point.x <= zone.x + zone.width && point.y >= zone.y && point.y <= zone.y + zone.height) factor = Math.min(factor, zone.factor);
    }
    return factor;
};

export const newRunner = (at: Point): Runner => ({ x: at.x, y: at.y, dashUntil: 0, readyAt: 0, pushX: 0, pushY: 0, pushAt: 0, stunUntil: 0 });

// Starts A Dash After Its Cooldown, Page And Host Alike
export const startDash = (runner: Runner, now: number): boolean => {
    if (now < runner.readyAt) return false;
    runner.dashUntil = now + dashMilliseconds;
    runner.readyAt = now + dashCooldown;
    return true;
};

export const shove = (runner: Runner, velocityX: number, velocityY: number, now: number): void => {
    runner.pushX = velocityX;
    runner.pushY = velocityY;
    runner.pushAt = now;
};

// One Frame Chasing The Pointer, By The Host's Rules
export const step = (runner: Runner, target: Point, milliseconds: number, now: number, rules: Rules = {}): { touched: boolean } => {
    const radius = rules.radius ?? runnerRadius;
    // A Stun Takes The Steering, A Shove Still Carries
    const stunned = now < runner.stunUntil;
    const pushLeft = 1 - (now - runner.pushAt) / pushMilliseconds;
    if (rules.frozen || (stunned && pushLeft <= 0)) return { touched: false };
    const seconds = Math.min(milliseconds, 100) / 1000;
    const dashing = now < runner.dashUntil;
    const speed = stunned ? 0 : (rules.speed ?? runnerSpeed) * (dashing ? dashFactor : 1) * zoneFactor(runner, rules.zones);
    const towardX = target.x - runner.x;
    const towardY = target.y - runner.y;
    const distance = Math.hypot(towardX, towardY);
    const reach = Math.min(distance, speed * seconds);
    let moveX = distance > 0 ? (towardX / distance) * reach : 0;
    let moveY = distance > 0 ? (towardY / distance) * reach : 0;
    // A Shove Fades Out Over Its Time
    if (pushLeft > 0) {
        moveX += runner.pushX * pushLeft * seconds;
        moveY += runner.pushY * pushLeft * seconds;
    }
    const moved = sweep(runner, { x: runner.x + moveX, y: runner.y + moveY }, radius, rules.walls);
    runner.x = moved.x;
    runner.y = moved.y;
    return { touched: moved.touched };
};

// The Host's Check Of A Reported Position: Speed, Then Walls
export const accept = (previous: Pick<Runner, "x" | "y" | "credit">, claimed: Point, milliseconds: number, rules: Rules = {}): Swept => {
    const radius = rules.radius ?? runnerRadius;
    if (rules.frozen) return { x: previous.x, y: previous.y, touched: false };
    const seconds = Math.min(Math.max(milliseconds, 0), 250) / 1000;
    const fastest = Math.max(1, ...(rules.zones ?? []).map((zone) => zone.factor));
    const rate = (rules.speed ?? runnerSpeed) * (rules.dashing ? dashFactor : 1) * fastest;
    // The Clock Earns Travel, No Report Rate Beats It
    const credit = Math.min(creditSeconds, (previous.credit ?? creditSeconds) + seconds * creditRate);
    const allowed = rate * credit + (rules.slack ?? 0);
    const towardX = claimed.x - previous.x;
    const towardY = claimed.y - previous.y;
    const distance = Math.hypot(towardX, towardY);
    const scale = distance > allowed ? allowed / distance : 1;
    const moved = sweep(previous, { x: previous.x + towardX * scale, y: previous.y + towardY * scale }, radius, rules.walls);
    previous.credit = Math.max(0, credit - Math.hypot(moved.x - previous.x, moved.y - previous.y) / rate);
    return moved;
};

// Bumps Between Runners, Any Mini Game Can Use Them
export const bumpSpeed = 700;
export const shoveSpeed = 3000;
export const shoveStun = 600;
const bumpPause = 250;

// Who Dashed Into Whom
export interface Shoved {
    by: number;
    victim: number;
}

// Overlapping Runners Push Apart, A Dash Shoves Hard And Stuns
export const bump = (slots: readonly number[], positions: Positions, pauses: { [pair: string]: number | undefined }, now: number, effects: Effect[], shoveWith = shoveSpeed): Shoved[] => {
    const shoved: Shoved[] = [];
    for (const [index, first] of slots.entries()) {
        for (const second of slots.slice(index + 1)) {
            const from = positions[first];
            const to = positions[second];
            const pair = `${first}:${second}`;
            if (!from || !to || now < (pauses[pair] ?? 0)) continue;
            const distance = Math.hypot(to.x - from.x, to.y - from.y);
            if (distance >= runnerRadius * 2) continue;
            pauses[pair] = now + bumpPause;
            const awayX = distance > 0 ? (to.x - from.x) / distance : 1;
            const awayY = distance > 0 ? (to.y - from.y) / distance : 0;
            const secondSpeed = from.dashing ? shoveWith : bumpSpeed;
            const firstSpeed = to.dashing ? shoveWith : bumpSpeed;
            effects.push({ slot: second, kind: "push", x: awayX * secondSpeed, y: awayY * secondSpeed });
            effects.push({ slot: first, kind: "push", x: -awayX * firstSpeed, y: -awayY * firstSpeed });
            // Stunned Under Stars, The Shove Carries Them Its Full Way
            for (const [by, victim, dashing] of [[first, second, from.dashing], [second, first, to.dashing]] as const) {
                if (!dashing) continue;
                effects.push({ slot: victim, kind: "stun", until: now + shoveStun });
                shoved.push({ by, victim });
            }
        }
    }
    return shoved;
};

import type { Control, Effect, Lags, Point, Position, Positions, Wall } from "./Contract.ts";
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

    // Where A Steered Runner Faces, In Radians
    heading?: number;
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

// A Late Friend's Claim Rides Out This Much Jitter
export const claimSlack = 50;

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

// A Pointer Pushed Out Of Every Wall It Touches, Never Inside One
export const keepOut = (point: Point, radius: number, walls?: readonly Wall[]): Point => (walls ?? []).reduce((kept, wall) => (touches(kept, radius, wall) ? pushOut(kept, radius, wall) : kept), point);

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
        if (touchesAny(next, radius, walls)) {
            touched = true;
            next = keepOut(next, radius, walls);
            // A Corner Between Two Walls Holds The Runner Still
            if (touchesAny(next, radius, walls)) return { x: position.x, y: position.y, touched };
        }
        position = next;
    }
    return { x: position.x, y: position.y, touched };
};

export const newRunner = (at: Point): Runner => ({ x: at.x, y: at.y, dashUntil: 0, readyAt: 0, pushX: 0, pushY: 0, pushAt: 0, stunUntil: 0 });

// Reports Come Unevenly, So The Host Takes One This Early
export const dashSlack = 50;

// Starts A Dash After Its Cooldown, Page And Host Alike
export const startDash = (runner: Runner, now: number, cooldown = dashCooldown, slack = 0): boolean => {
    if (now < runner.readyAt - slack) return false;
    runner.dashUntil = now + dashMilliseconds;
    // One Taken Early Never Shortens The Next Wait
    runner.readyAt = Math.max(now, runner.readyAt) + cooldown;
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
    // A Hold In Reach Draws The Runner To Its Middle
    target = rules.holds?.find((hold) => Math.hypot(hold.x - runner.x, hold.y - runner.y) < hold.radius + radius) ?? target;
    const dashing = now < runner.dashUntil;
    const speed = stunned ? 0 : (rules.speed ?? runnerSpeed) * (dashing ? (rules.dash?.factor ?? dashFactor) : 1);
    const towardX = target.x - runner.x;
    const towardY = target.y - runner.y;
    const distance = Math.hypot(towardX, towardY);
    const reach = Math.min(distance, speed * seconds);
    let moveX = distance > 0 ? (towardX / distance) * reach : 0;
    let moveY = distance > 0 ? (towardY / distance) * reach : 0;
    // A Steered Runner Never Stops: It Moves Along Its Heading, Turning Toward The Target No Faster Than Allowed
    if (rules.steer) {
        runner.heading ??= rules.steer.heading;
        const want = distance > 1 ? Math.atan2(towardY, towardX) : runner.heading;
        const off = Math.atan2(Math.sin(want - runner.heading), Math.cos(want - runner.heading));
        runner.heading += Math.max(-rules.steer.turn * seconds, Math.min(rules.steer.turn * seconds, off));
        moveX = Math.cos(runner.heading) * speed * seconds;
        moveY = Math.sin(runner.heading) * speed * seconds;
    }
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
    const rate = (rules.speed ?? runnerSpeed) * (rules.dashing ? (rules.dash?.factor ?? dashFactor) : 1);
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

// A Claim Stays Open Only For Slower Players
export const openFor = (lags: Lags, slots: readonly number[], first: number, most: number): number => {
    const later = Math.max(...slots.map((slot) => lags[slot] ?? 0)) - (lags[first] ?? 0);
    return later > 0 ? Math.min(most, later + claimSlack) : 0;
};

// Bumps Between Runners, Any Mini Game Can Use Them
export const bumpSpeed = 700;
export const shoveSpeed = 3000;
export const shoveStun = 600;
const bumpPause = 250;

// A Dasher's Path Since The Last Tick Counts, Unless Longer Than A Move Can Be: Then It Was A Snap
const pathMost = 100;

// Who Dashed Into Whom
export interface Shoved {
    by: number;
    victim: number;
}

// Where A Dasher Stood The Tick Before, Itself When Unknown Or After A Snap
const pathFrom = (dasher: Position): Point => (dasher.from && Math.hypot(dasher.x - dasher.from.x, dasher.y - dasher.from.y) <= pathMost ? dasher.from : dasher);

// The Nearest Spot To A Rival On A Dasher's Path Since The Last Tick
const contactOf = (dasher: Position, rival: Point): Point => {
    const from = pathFrom(dasher);
    const alongX = dasher.x - from.x;
    const alongY = dasher.y - from.y;
    const length = alongX ** 2 + alongY ** 2;
    const share = length > 0 ? Math.min(1, Math.max(0, ((rival.x - from.x) * alongX + (rival.y - from.y) * alongY) / length)) : 1;
    return { x: from.x + alongX * share, y: from.y + alongY * share };
};

// A Unit Step From One Point To Another, Else The Fallback
const unit = (from: Point, to: Point, fallback: Point): Point => {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    return length > 0.5 ? { x: (to.x - from.x) / length, y: (to.y - from.y) / length } : fallback;
};

// Overlapping Runners Push Apart; A Dash That Touches Shoves A Rival Once, Stuns It And Sounds On Both Pages
export const bump = (slots: readonly number[], positions: Positions, pauses: { [pair: string]: number | undefined }, now: number, effects: Effect[], shoveWith = shoveSpeed): Shoved[] => {
    const shoved: Shoved[] = [];
    for (const [index, first] of slots.entries()) {
        for (const second of slots.slice(index + 1)) {
            const one = positions[first];
            const other = positions[second];
            if (!one || !other) continue;
            // Alike Whichever Way Round The Slots Come
            const pair = `${Math.min(first, second)}:${Math.max(first, second)}`;
            // A Dash Never Asks The Plain Pause: It Shoves A Rival Once, However Long They Overlap
            let dashed = false;
            for (const [by, victim, dasher, rival, side] of [
                [first, second, one, other, 1],
                [second, first, other, one, -1],
            ] as const) {
                const key = `dash ${by}:${victim}`;
                if (!dasher.dashing || now < (pauses[key] ?? 0)) continue;
                const contact = contactOf(dasher, rival);
                if (Math.hypot(rival.x - contact.x, rival.y - contact.y) >= runnerRadius * 2) continue;
                pauses[key] = now + dashMilliseconds + bumpPause;
                // Away From Where They Touched, Along The Dash When That Was Dead Centre
                const away = unit(contact, rival, unit(pathFrom(dasher), dasher, { x: side, y: 0 }));
                // Stunned Under Stars, The Shove Carries Them Its Full Way; The Dasher Recoils As From A Bump
                effects.push({ slot: victim, kind: "push", x: away.x * shoveWith, y: away.y * shoveWith });
                if (!rival.dashing) effects.push({ slot: by, kind: "push", x: -away.x * bumpSpeed, y: -away.y * bumpSpeed });
                effects.push({ slot: victim, kind: "stun", until: now + shoveStun });
                effects.push({ kind: "sound", name: "hit", slot: by }, { kind: "sound", name: "bump", slot: victim });
                shoved.push({ by, victim });
                dashed = true;
            }
            // A Plain Bump Pushes Both Apart, Only When Neither Shoved; A Shove Holds It Off Too, Or It Would Replace The Shove
            const distance = Math.hypot(other.x - one.x, other.y - one.y);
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

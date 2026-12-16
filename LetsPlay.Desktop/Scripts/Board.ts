// The Board: The Host Runs Games, Every Page Draws Them
import { alphas, boardWidth, boardHeight, hudHeight, colours, depths, drawBoxes, drawCross, drawNotice, drawProgressRing, drawRim, drawShadows, noticeLog, overLayer, drawText, drawTimerIn, ease, fadeFor, fitText, gap, hitFor, hitGrowth, markers, padding, pillHeight, pointerSize, pressFor, radii, ringGap, scoresAt, sizes, strokes, tagHeight, textWidth, timerWidth } from "./Games/Theme.ts";
import { lookOf, drawHeading, drawMarker, drawMarkerShadows, drawShape } from "./Games/Players.ts";
import { newRunner, step, accept, startDash, shove, runnerRadius, dashCooldown, dashSlack, pushMilliseconds, keepOut } from "./Games/Runner.ts";
import { drawEmote, drawTrailOf, emotes, shakeNow } from "./Games/Toon.ts";
import { botOf } from "./Bot.ts";
import { music, play } from "./Sound.ts";
import type { Click, Control, Effect, GameMessage, GameModule, Lags, Mark, Marks, Panel, Point, Position, Positions, Seat, Tally } from "./Games/Contract.ts";
import type { Bot } from "./Bot.ts";
import type { Box } from "./Games/Theme.ts";
import type { Marker } from "./Games/Players.ts";
import type { Runner } from "./Games/Runner.ts";

// View Fields The Board Reads, The Rest Is The Game's
export interface BoardView {
    phase?: unknown;
    players?: readonly { slot: number }[];
    marks?: Marks;

    // The Loop Of This Name Plays, None While Null
    music?: string | null;

    // Reactions Still Showing, By Slot
    emotes?: { [slot: number]: { emote: number; at: number } | undefined };
}

type BoardState = { effects: Effect[] };

// A Friend's Message Or A View, Unknown Until Checked
type Fields = { [field: string]: unknown };

// What Changed Since A Page's Last View
export interface Patch {
    set?: Fields;
    drop?: string[];
    into?: { [field: string]: Patch };
}

// What Changed, With The Page's Secret And Snap Number
export type ViewMessage<Secret = unknown> = { t: "view"; patch: Patch; secret: Secret | null; now: number; snap: number };

// Positions By Slot, Dots Add Their Age
type Spots = { [key: string]: Position & { ago?: number } };

// What The Host Sends A Page
export type BoardMessage<Secret = unknown> =
    | ViewMessage<Secret>
    | { t: "effect"; effect: Effect }
    | { t: "sound"; name: string; at?: number }
    | { t: "dots"; now: number; dots: Spots };

// What A Page Sends, Moves With Their Time And Snap
export type PageInput =
    | { kind: "point"; x: number; y: number; at: number }
    | { kind: "run"; x: number; y: number; dash: boolean; snap: number; at: number }
    | { kind: "click"; x: number; y: number; at: number }
    | GameMessage;

// The Page's Time Of A Move, And The Host's
type Stamped = { stamp: number; at: number };

// The Host's Runner, With The Time Of Its Last Report
type HostRunner = Runner & Stamped & { reportedAt: number };

// A Panel Box And What A Click On It Sends
interface Area {
    x: number;
    y: number;
    width: number;
    height: number;
    radius?: number;
}

interface Hit extends Area {
    message: GameMessage;
    key: string;
}

type Tag = Box & { name: string; you: boolean; alpha: number };

// Drawn Bigger Than It Touches, So A Face Reads
const runnerDrawn = 1.2;

export interface Peek {
    phase: unknown;
    mode: Control["mode"];
    locked: boolean;
    dots: number;
    others: number;
}

// What pageOf Builds: Last View, Secret, Predicted Runner, Panel State
export interface Page<View extends BoardView = BoardView, Secret = unknown> {
    view: View | null;
    secret: Secret | null;
    dots: Positions;
    offset: number | null;
    lag: number;
    pointer: Point;
    runner: Runner | null;
    dash: boolean;

    // The Last Snap Number Seen
    snap: number;

    // Reports Earned, One Each 1000 / 60 Ms
    reports: number;
    lastFrame: number;
    moved: boolean;
    hits: Hit[];
    control: Control;
    dotsCount: number;
    frames: number;
    slowestFrame: number;
    countedAt: number;
    paused: boolean;
    panelTitle?: string | null;
    panelSince?: number;
    hoverKey?: string | null;
    hoverSince?: number;
    pressKey?: string;
    pressAt?: number;

    // Last Left Click In point Mode, Host Clock
    clickedAt?: number;
    now: () => number;

    // Keeps Others' Spots From Dots, Places Them Each Frame
    hear: (time: number, spots: Spots) => void;
    placeAt: (seenAt: number) => void;
    place: () => void;
    effect: (effect: Effect) => void;
    peek: () => Peek;
    measure: () => string;
    stop: () => void;
}

interface PageOptions<State extends BoardState, View extends BoardView, Secret> {
    module: GameModule<State, View, Secret>;
    canvas: HTMLCanvasElement;
    you: number;

    // Fast Goes Over Dots, Lost Moves Overtaken By The Next
    send: (message: PageInput, fast?: boolean) => void;
    nameOf: (slot: number) => string | null | undefined;
}

export interface GuestOptions<State extends BoardState, View extends BoardView, Secret> extends PageOptions<State, View, Secret> {
    host: false;
}

export interface HostOptions<State extends BoardState, View extends BoardView, Secret> {
    host: true;
    module: GameModule<State, View, Secret>;
    canvas: HTMLCanvasElement;

    // The Host Is Always Slot 0, Whatever Is Passed
    you?: number;
    players: Seat[];
    seed: number;

    // What The Host Picked In The Lobby
    length?: string;
    map?: string;
    skip?: string[];
    only?: string;
    surprises?: boolean;
    lags: Lags;

    // Mini Game Seen Counts And Where A New One Goes
    tally?: Tally;
    remember?: (tally: Tally) => void;
    send: (slot: number, message: BoardMessage<Secret>, fast?: boolean) => void;
    over: () => void;
    note: (text: string) => void;
    nameOf: (slot: number) => string | null | undefined;
}

export type BoardOptions<State extends BoardState, View extends BoardView, Secret> = HostOptions<State, View, Secret> | GuestOptions<State, View, Secret>;

export interface GuestBoard<View = BoardView, Secret = unknown> {
    receive(message: BoardMessage<Secret>): void;
    dots(message: BoardMessage<Secret>): void;
    lag(slot: number, milliseconds: unknown): void;
    peek(): Peek;
    seen(): View | null;
    measure(): string;
    say(message: GameMessage): void;
    stop(): void;
}

export interface HostBoard {
    seen(): unknown;
    input(slot: number, message: unknown): void;
    force(what: "pause" | "end"): void;
    join(player: Seat): void;
    leave(slot: number): void;
    away(slot: number, away: boolean): void;
    lag(slot: number, milliseconds: unknown): void;
    peek(): Peek;
    measure(): string;
    resend(slot: number): void;
    say(message: GameMessage): void;
    stop(): void;
}

// Host's Board Runs The Game, A Friend's Only Receives It
export type Board<View = BoardView, Secret = unknown> = HostBoard | GuestBoard<View, Secret>;

const tickMilliseconds = 1000 / 60;

// After A Hitch At Most 5 Ticks, The Rest Dropped
const catchUp = 5;

// Every Refresh Up To 360 Hz, Every Second Above
const drawEvery = 4;
const snapDistance = 20;

// A Slow PC Draws Fewer Pixels, Never Fewer Frames
const sharpness = [1, 0.8, 0.65, 0.5];
const slowFrame = 20;
const watched = 120;

// Kept From Board To Board, Until It Stops Helping
const sharp = { level: 0, before: Infinity, worthIt: true };

// Others Drawn 50 Ms Behind, On The Host's Page Too
export const glide = 50;

// The Most A Click Is Taken Back For Lag
export const mostLag = 150;

// The Quickest Message In 2 S Sets The Clock
const clockWindow = 2000;

// The Host Is Judged A Frame Late, Like Every Friend
const hostFrame = 16;
const starTurn = 1200;
const centre = { x: boardWidth / 2, y: boardHeight / 2 };

// Headings Read The Last 100 Ms, Full At 300 Px/s, Hidden When Nearly Still
const headingWindow = 100;
const headingPace = 300;
const headingLeast = 0.15;

// Further In One Frame Is A Snap, Not A Move
const jumpDistance = 150;

// A Steered Runner's Aim Rides This Far Ahead, So It Never Catches It And The Mouse Only Swings It Round
const aimReach = 160;

// A Panel's Table: Its Header Line, And Its Columns' Widths, The First For What A Player Did
const tableHeader = 32;
const cellWidths = [220, 100, 100];

// Runners And The Cursor Stay Below The Hud
const hudWall = { x: 0, y: -boardHeight, width: boardWidth, height: boardHeight + hudHeight };
const fenced = (control: Control) => ({ ...control, walls: [...(control.walls ?? []), hudWall] });
const now = () => performance.now();

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

// Both Coordinates Are Finite, So The Message Is A Point
const placed = (message: Fields): message is Fields & Point => finite(message.x) && finite(message.y);
const isFields = (value: unknown): value is Fields => typeof value === "object" && value !== null;
// How Many A Second Since A Time, For The Log
const rate = (count: number, since: number) => Math.round((count * 1000) / Math.max(1, now() - since));
const onBoard = (point: Point): Point => ({ x: Math.min(Math.max(point.x, 0), boardWidth), y: Math.min(Math.max(point.y, 0), boardHeight) });
const isPlain = (value: unknown): value is Fields => isFields(value) && !Array.isArray(value);

// Least Of The Last 2 S, Slow Ones Move Nothing
const leastOf = () => {
    const recent: { at: number; value: number }[] = [];
    return (value: number) => {
        const at = now();
        recent.push({ at, value });
        while (recent[0].at < at - clockWindow) recent.shift();
        return Math.min(...recent.map((sample) => sample.value));
    };
};

// Only What Changed, Objects Compared Field By Field
const patchOf = (before: Fields, after: Fields): Patch => {
    const patch: Patch = {};
    for (const [field, value] of Object.entries(after)) {
        const old = before[field];
        if (JSON.stringify(old) === JSON.stringify(value)) continue;
        if (isPlain(old) && isPlain(value)) (patch.into ??= {})[field] = patchOf(old, value);
        else (patch.set ??= {})[field] = value;
    }
    for (const field of Object.keys(before)) if (!(field in after)) (patch.drop ??= []).push(field);
    return patch;
};

// The Last View Plus What Changed, The Rest Kept
export const patched = (before: Fields, patch: Patch): Fields => {
    const after: Fields = { ...before, ...patch.set };
    for (const field of patch.drop ?? []) delete after[field];
    for (const [field, inner] of Object.entries(patch.into ?? {})) {
        const old = before[field];
        after[field] = patched(isPlain(old) ? old : {}, inner);
    }
    return after;
};

// A Worker's Beat The Page Cannot Hold Back, Else setInterval
const beatEvery = (beat: () => void) => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let worker: Worker | undefined;
    const ownTimer = () => (timer ??= setInterval(beat, tickMilliseconds));
    if (typeof Worker === "undefined") ownTimer();
    else {
        worker = new Worker(new URL("./Beat.js", import.meta.url), { type: "module" });
        worker.onmessage = beat;
        worker.onerror = () => {
            worker?.terminate();
            ownTimer();
        };
    }
    return () => {
        worker?.terminate();
        clearInterval(timer);
    };
};


// One Page: Draws The View, Steers Its Own Mouse
const pageOf = <State extends BoardState, View extends BoardView, Secret>({ canvas, you, module, send, nameOf }: PageOptions<State, View, Secret>): Page<View, Secret> => {
    const context = canvas.getContext("2d", { alpha: false })!;
    // Its Functions Are Set Below, Before Anything Calls Them
    const page = { view: null, secret: null, dots: {}, offset: null, lag: 0, pointer: { ...centre }, runner: null, dash: false, snap: 0, reports: 0, lastFrame: now(), moved: false, hits: [] as Hit[], control: { mode: "none" }, dotsCount: 0, frames: 0, slowestFrame: 0, countedAt: now(), paused: false, place: () => {} } as Page<View, Secret>;
    page.now = () => now() + (page.offset ?? 0);

    // Others' Last Spots By Their Own Time, Dots May Overtake
    const trails = new Map<string, (Position & { at: number })[]>();
    let newestDot = -Infinity;
    page.hear = (time, spots) => {
        for (const [key, spot] of Object.entries(spots)) {
            if (key === String(you) || !spot || !finite(spot.x) || !finite(spot.y)) continue;
            const at = time - (finite(spot.ago) ? spot.ago : 0);
            const trail = trails.get(key) ?? [];
            trails.set(key, trail);
            // The Same Move Comes In Every Dot Until The Next
            if (trail.some((sample) => Math.abs(sample.at - at) < 1)) continue;
            let index = trail.length;
            while (index > 0 && trail[index - 1].at > at) index--;
            trail.splice(index, 0, { x: spot.x, y: spot.y, dashing: spot.dashing, at });
            if (trail.length > 8) trail.shift();
        }
        // The Newest Dot Says Who Is Still There
        if (time < newestDot) return;
        newestDot = time;
        for (const key of trails.keys()) if (!spots[key]) trails.delete(key);
    };

    // Others At seenAt, Between Two Moves, Never Guessed
    page.placeAt = (seenAt) => {
        // Ponytail: Fixed Glide Rides Out 20 Ms Of Jitter
        const placed: { [key: string]: Position } = {};
        for (const [key, trail] of trails) {
            const after = trail.findIndex((sample) => sample.at > seenAt);
            const newer = after === -1 ? trail[trail.length - 1] : trail[after];
            const older = after > 0 ? trail[after - 1] : null;
            const share = older ? (seenAt - older.at) / (newer.at - older.at) : 1;
            const from = older ?? newer;
            placed[key] = { x: from.x + (newer.x - from.x) * share, y: from.y + (newer.y - from.y) * share, dashing: newer.dashing };
        }
        page.dots = placed;
    };

    const fit = () => {
        // The Board Keeps 16:9, Letterboxed When Full Screen
        const rect = canvas.getBoundingClientRect();
        const scale = Math.min(rect.width / boardWidth, rect.height / boardHeight) || 1;
        return { left: rect.left + (rect.width - boardWidth * scale) / 2, top: rect.top + (rect.height - boardHeight * scale) / 2, scale };
    };

    const toBoard = (event: PointerEvent) => {
        const box = fit();
        return onBoard({ x: (event.clientX - box.left) / box.scale, y: (event.clientY - box.top) / box.scale });
    };

    const onMove = (event: PointerEvent) => {
        if (document.pointerLockElement === canvas) {
            // Locked, The Mouse Moves A Pointer Kept On The Board
            const { scale } = fit();
            page.pointer = onBoard({ x: page.pointer.x + event.movementX / scale, y: page.pointer.y + event.movementY / scale });
        } else {
            page.pointer = toBoard(event);
        }

        page.moved = true;
    };

    // Windows May Refuse For A Moment, Like Right After Escape
    const capture = (tries = 4): void => {
        if ((page.control.mode !== "run" && !page.control.capture) || !canvas.isConnected || document.pointerLockElement === canvas) return;
        canvas.requestPointerLock?.()?.catch?.(() => tries && setTimeout(() => capture(tries - 1), 400));
    };

    const onDown = (event: PointerEvent) => {
        const mode = page.control.mode;
        if (event.button === 2) {
            if (mode === "run" && page.runner && !page.control.frozen && startDash(page.runner, page.now(), page.control.dash?.cooldown)) {
                page.dash = true;
                play("dash");
            }
            return;
        }

        if (event.button !== 0) return;
        const at = document.pointerLockElement === canvas ? page.pointer : toBoard(event);
        const hit = page.hits.find((box) => at.x >= box.x && at.x <= box.x + box.width && at.y >= box.y && at.y <= box.y + box.height);
        if (hit) {
            Object.assign(page, { pressKey: hit.key, pressAt: now() });
            return send(hit.message);
        }

        if (mode === "point") {
            // When The Host Judges It, Two Frames Back
            page.clickedAt = page.now() - 2 * hostFrame;
            send({ kind: "click", x: at.x, y: at.y, at: Math.round(page.now()) });
        }

        // A Runner Needs The Mouse Captured, And A Click The Game Says So Captures It Too
        capture();
    };

    const noMenu = (event: Event) => event.preventDefault();

    // Held Tab Shows The Scoreboard, Never Moves The Focus
    let scores = false;
    const onKey = (event: KeyboardEvent) => {
        // By Place On The Keyboard, So Every Layout Reacts Alike
        const digit = Number(/^(?:Digit|Numpad)([1-6])$/.exec(event.code)?.[1]);
        if (digit && event.type === "keydown" && !event.repeat && !event.ctrlKey && emotes[digit - 1]) return send({ kind: "emote", emote: digit - 1 });
        if (event.key !== "Tab") return;
        event.preventDefault();
        scores = event.type === "keydown";
    };
    const onBlur = () => (scores = false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("keyup", onKey);
    document.addEventListener("visibilitychange", onBlur);

    // A Hidden Page's Pause Is No Slow Frame
    const onVisibility = () => (page.paused = true);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("contextmenu", noMenu);

    page.effect = (effect: Effect) => {
        // Every Report Carries The Last Snap Number It Saw
        if (effect.kind === "snap" && finite(effect.number)) page.snap = effect.number;

        const target = page.runner;
        if (!target) return;
        if (effect.kind === "snap") {
            Object.assign(target, { x: effect.x, y: effect.y });
            // A Steered Runner Faces Its Start Again
            delete target.heading;

            // A Game's Snap Moves Your Aim, A Correction Does Not
            if (!effect.correction) page.pointer = { x: effect.x, y: effect.y };
        } else if (effect.kind === "push") shove(target, effect.x, effect.y, page.now());
        else if (effect.kind === "stun") target.stunUntil = effect.until;
    };

    const steer = (milliseconds: number, time: number) => {
        // The Host's Own Rules, Run Here At Once
        const control = (page.control = page.view ? module.control(page.view, page.secret, you, page.now()) : { mode: "none" });
        const mode = control.mode;
        if (mode !== "run" && !control.capture && document.pointerLockElement === canvas) document.exitPointerLock();
        canvas.style.cursor = mode === "none" ? "default" : "none";
        // Up To 60 Reports A Second, Evenly On Any Screen
        page.reports = Math.min(1, page.reports + milliseconds / tickMilliseconds);
        // Each Stamped With Its Frame's Time On The Host's Clock
        const at = Math.round(time + (page.offset ?? 0));
        if (mode === "run") {
            page.runner ??= newRunner(control.at ?? centre);
            // A Frozen Runner's Aim Waits On It, So It Stands Until The Mouse Moves
            if (control.frozen) page.pointer = { x: page.runner.x, y: page.runner.y };
            step(page.runner, page.pointer, milliseconds, page.now(), fenced(control));
            if (control.steer) {
                const angle = Math.hypot(page.pointer.x - page.runner.x, page.pointer.y - page.runner.y) > 1 ? Math.atan2(page.pointer.y - page.runner.y, page.pointer.x - page.runner.x) : (page.runner.heading ?? control.steer.heading);
                page.pointer = { x: page.runner.x + Math.cos(angle) * aimReach, y: page.runner.y + Math.sin(angle) * aimReach };
            }
            report({ kind: "run", x: page.runner.x, y: page.runner.y, dash: page.dash, snap: page.snap, at });
        } else {
            page.runner = null;
        }

        // A Pointer Never Sits Inside A Wall, Here As On The Host
        if (mode === "point") page.pointer = keepOut(page.pointer, pointerSize, control.walls);
        if (mode === "point" && page.moved) report({ kind: "point", x: page.pointer.x, y: page.pointer.y, at });
    };

    const report = (message: PageInput) => {
        // Half Earned Is Enough, So 60 Hz Reports Every Frame
        if (page.reports < 0.5) return;
        page.reports--;
        // A Dash Must Arrive, Plain Moves May Be Lost
        send(message, !page.dash);
        page.moved = false;
        page.dash = false;
    };

    const draw = () => {
        const { scale } = fit();
        const pixels = scale * devicePixelRatio * sharpness[sharp.level];
        const width = Math.max(1, Math.round(boardWidth * pixels));
        const height = Math.max(1, Math.round(boardHeight * pixels));
        if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
        const shake = shakeNow();
        context.setTransform(width / boardWidth, 0, 0, height / boardHeight, (shake.x * width) / boardWidth, (shake.y * height) / boardHeight);
        context.fillStyle = colours.surface;
        context.fillRect(0, 0, boardWidth, boardHeight);
        if (!page.view) return drawText(context, "Starting", boardWidth / 2, boardHeight / 2, { size: sizes.heading, weight: 700, colour: colours.textSoft, align: "center" });
        const positions = { ...page.dots };
        if (page.runner) positions[you] = { x: page.runner.x, y: page.runner.y, dashing: page.now() < page.runner.dashUntil };
        if (page.control.mode === "point") positions[you] = { ...page.pointer };
        noticeLog.bottom = 0;
        overLayer.first = true;
        scoresAt.open = false;
        module.draw(context, page.view, page.secret, { now: page.now(), positions, you, clickedAt: page.clickedAt, pointer: page.pointer, scores });
        drawPlayers(positions, headingsOf(positions));
        // Your Own Hit Flashes The Board's Rim Red
        const hitAge = page.now() - (hitSince.get(you) ?? -Infinity);
        if (hitAge < hitFor) drawRim(context, colours.danger, 1 - ease(hitAge / hitFor));
        if (page.runner) {
            // A Ring Where Your Runner Is Heading, Your Mouse
            context.beginPath();
            context.arc(page.pointer.x, page.pointer.y, 8, 0, Math.PI * 2);
            context.lineWidth = strokes.thin;
            context.strokeStyle = colours.textSoft;
            context.stroke();
        }

        // Asks For The Click That Captures The Mouse, Which A Runner Needs To Steer
        if (page.control.mode === "run" && document.pointerLockElement !== canvas) drawNotice(context, { text: "Click to capture your mouse", top: Math.max(hudHeight + gap * 2 + pillHeight, noticeLog.bottom + gap) });

        page.hits = [];
        const panel = module.panel(page.view, page.secret, you, page.now());
        if (panel && !scoresAt.open) drawPanel(panel);
        else page.panelTitle = null;
    };

    // Each Mover's Spots Of The Last 100 Ms, For The Way It Heads
    const moves = new Map<string, (Point & { at: number })[]>();
    const headingsOf = (positions: Positions) => {
        const time = now();
        const headings = new Map<string, { angle: number; alpha: number }>();
        const present = Object.entries(positions).filter((entry): entry is [string, Position] => Boolean(entry[1]));
        for (const key of moves.keys()) if (!present.some(([other]) => other === key)) moves.delete(key);
        for (const [key, spot] of present) {
            const recent = moves.get(key) ?? [];
            moves.set(key, recent);
            const last = recent.at(-1);
            if (last && Math.hypot(spot.x - last.x, spot.y - last.y) > jumpDistance) recent.length = 0;
            recent.push({ x: spot.x, y: spot.y, at: time });
            while (recent.length > 2 && time - recent[1].at >= headingWindow) recent.shift();
            const from = recent[0];
            const alpha = Math.min(1, (Math.hypot(spot.x - from.x, spot.y - from.y) * 1000) / Math.max(1, time - from.at) / headingPace);
            if (alpha >= headingLeast) headings.set(key, { angle: Math.atan2(spot.y - from.y, spot.x - from.x), alpha });
        }
        return headings;
    };

    // When Each Runner's Hit Began, Shown The Same On Every Page
    const hitSince = new Map<number, number>();

    const drawPlayers = (positions: { [key: string]: Position | null | undefined }, headings: Map<string, { angle: number; alpha: number }>) => {
        for (const slot of hitSince.keys()) if (!positions[slot]) hitSince.delete(slot);
        const markers: Marker[] = [];
        const tags: Tag[] = [];
        const crosses: { x: number; y: number; reach: number }[] = [];
        const dizzy: { x: number; y: number; size: number; alpha: number }[] = [];
        // Trails And Rings Wait Until Every Shadow Is Down
        const rings: (() => void)[] = [];
        for (const [key, position] of Object.entries(positions)) {
            const slot = Number(key);
            if (!Number.isInteger(slot) || !position) continue;
            const mark: Mark = page.view!.marks?.[slot] ?? {};
            if (mark.hidden) continue;
            // Each Player's Own Mode, So A Watcher Sees Pointers As Pointers
            const pointing = (slot === you ? page.control : module.control(page.view!, page.secret, slot, page.now())).mode === "point";
            // Rivals' Pointers Crowd One Spot, So Yours Alone Is Bold
            const quiet = pointing && you !== undefined && slot !== you && !mark.unnamed && !page.view!.marks?.[you]?.out;
            const size = (pointing ? pointerSize : runnerRadius * runnerDrawn) * (mark.tiny ? 0.5 : 1) * (quiet ? 0.75 : 1);
            // Your Own Stun Shows At Once, Others' With The View
            const stunned = mark.stunned || mark.frozen || (slot === you && page.runner && page.now() < page.runner.stunUntil);
            // Others At 80%, So Your Own Stands Out; Below 1 Means No Shadow, Which Would Show Through
            const others = quiet ? alphas.faded : alphas.others;
            const alpha = (slot === you ? 1 : others) * (mark.out ? alphas.soft : mark.ghost && slot !== you ? alphas.faded : stunned ? alphas.soft : 1);
            if (stunned || mark.knocked) dizzy.push({ x: position.x, y: position.y, size, alpha: mark.ghost && slot !== you ? 0.5 : 1 });
            // Every Hit Looks The Same: A Ring Bursting Out As It Fades, From The Frame It Began
            if (!stunned && !mark.knocked) hitSince.delete(slot);
            else if (!hitSince.has(slot)) hitSince.set(slot, page.now());
            const hitAge = page.now() - (hitSince.get(slot) ?? -Infinity);
            const seen = (slot === you ? 1 : others) * (mark.ghost && slot !== you ? alphas.faded : 1);
            if (hitAge < hitFor) {
                rings.push(() => {
                    const before = context.globalAlpha;
                    context.globalAlpha = before * seen * (1 - ease(hitAge / hitFor));
                    context.beginPath();
                    context.arc(position.x, position.y, size + ringGap + hitGrowth * ease(hitAge / hitFor), 0, Math.PI * 2);
                    context.lineWidth = strokes.ring;
                    context.strokeStyle = colours.warning;
                    context.stroke();
                    context.globalAlpha = before;
                });
            }
            // Runners Show Which Way They Head, Free Pointers Need Not
            const heading = pointing ? null : headings.get(key);
            if (heading) rings.push(() => drawHeading(context, position.x, position.y, size, heading.angle, lookOf(slot).colour, heading.alpha * alpha));
            // A Dash Leaves A Streak: Three Fading Copies Behind It, Along Its Heading
            if (position.dashing && heading) {
                rings.push(() => {
                    for (const [back, share] of [
                        [12, alphas.faded],
                        [24, alphas.tint],
                        [36, alphas.tint / 2],
                    ]) drawShape(context, lookOf(slot).shape, position.x - Math.cos(heading.angle) * back, position.y - Math.sin(heading.angle) * back, size, lookOf(slot).colour, share * alpha);
                });
            }
            if (mark.it) {
                rings.push(() => {
                    context.beginPath();
                    context.arc(position.x, position.y, size + ringGap, 0, Math.PI * 2);
                    context.lineWidth = strokes.ring;
                    context.strokeStyle = colours.danger;
                    context.stroke();
                });
            }

            // A Thin Ring Fills Round Your Runner While Dash Recharges
            const charging = slot === you && page.runner ? (page.runner.readyAt - page.now()) / (page.control.dash?.cooldown ?? dashCooldown) : 0;
            if (charging > 0) rings.push(() => drawProgressRing(context, position.x, position.y, size, 1 - charging, colours.textFaint));

            const own = headings.get(key);
            markers.push({ slot, x: position.x, y: position.y, size, alpha, gaze: { angle: own?.angle, hurt: Boolean(stunned || mark.knocked || mark.out) } });
            if (!quiet) rings.unshift(() => drawTrailOf(context, slot, lookOf(slot).trail ?? 0, position, size));
            if (mark.out) crosses.push({ x: position.x, y: position.y, reach: size });
            const name = mark.unnamed || quiet ? "" : fitText(context, nameOf(slot) ?? "", 240, sizes.label, 500);
            if (!name) continue;
            const tagWidth = textWidth(context, name, sizes.label, 500) + gap * 2;
            // Flip Above Near The Score Row
            const below = position.y + size + 12;
            tags.push({ x: Math.min(Math.max(position.x - tagWidth / 2, gap), boardWidth - gap - tagWidth), y: below + tagHeight > boardHeight - hudHeight ? position.y - size - 12 - tagHeight : below, width: tagWidth, height: tagHeight, radius: radii.pill, tint: slot === you ? colours.tonal : null, name, you: slot === you, alpha });
        }

        // Tilted Dizzy Stars: Far Behind The Runner, Near In Front
        const drawStars = (front: boolean) => {
            for (const spot of dizzy) {
                for (let star = 0; star < 3; star++) {
                    const angle = (page.now() / starTurn + star / 3) * Math.PI * 2;
                    const depth = Math.sin(angle);
                    if (depth >= 0 !== front) continue;
                    drawShape(context, "star", spot.x + Math.cos(angle) * (spot.size + 10), spot.y - spot.size * 0.45 + depth * spot.size * 0.42, 7 + depth * 2, colours.warning, spot.alpha * (0.8 + depth * 0.2));
                }
            }
        };
        // Your Own Lies On Top Of Any Crowd
        const onTop = (first: { slot?: number }, second: { slot?: number }) => Number(first.slot === you) - Number(second.slot === you);
        markers.sort(onTop);
        // Shadows First, So None Darkens A Runner, Ring Or Star
        const solidTags = tags.filter((tag) => tag.alpha >= 1);
        drawShadows(context, solidTags);
        drawMarkerShadows(context, markers);
        for (const ring of rings) ring();
        drawStars(false);
        for (const marker of markers) {
            // Stretched Along The Way It Goes, Breathing While It Stands
            const heading = headings.get(String(marker.slot));
            const stretch = heading ? heading.alpha * 0.2 : Math.sin(page.now() / 260 + marker.slot) * 0.04;
            context.save();
            context.translate(marker.x, marker.y);
            if (heading) context.rotate(heading.angle);
            context.scale(1 + stretch, 1 - stretch * 0.8);
            if (heading) context.rotate(-heading.angle);
            drawMarker(context, marker.slot, 0, 0, marker.size, marker.alpha ?? 1, marker.gaze);
            context.restore();
        }
        for (const { x, y, reach } of crosses) drawCross(context, x, y, reach * 1.2);
        drawStars(true);
        for (const marker of markers) {
            const shown = page.view!.emotes?.[marker.slot];
            if (shown) drawEmote(context, shown.emote, marker.x, marker.y - marker.size - 52, 46, page.now() - shown.at);
        }
        // Name Tags Under Each, Faded Ones Without A Shadow
        drawBoxes(context, solidTags, { depth: null });
        for (const tag of tags) {
            context.globalAlpha = tag.alpha;
            if (tag.alpha < 1) drawBoxes(context, [tag], { depth: null });
            drawText(context, tag.name, tag.x + tag.width / 2, tag.y + tagHeight / 2, { size: sizes.label, weight: 500, colour: tag.you ? colours.accent : colours.text, align: "center" });
            context.globalAlpha = 1;
        }
    };

    // Row Fills And Text By State, Tonal At 20%
    const states: { [state: string]: string[] | undefined } = {
        on: [colours.tonal, colours.accent],
        red: [colours.dangerTonal, colours.danger],
        orange: [colours.warningTonal, colours.warning],
        win: [colours.goodTonal, colours.good],
        off: [colours.line, colours.textFaint],
    };

    const drawPanel = (panel: Panel) => {
        // Fading Card Over The Board With Clickable Rows
        const time = now();
        if (panel.title !== page.panelTitle) {
            page.panelTitle = panel.title;
            page.panelSince = time;
        }

        const items = panel.items ?? [];
        // A Table Keeps One Column Of Rows, Its Headers Above Them
        const table = panel.columns?.length ? panel.columns : null;
        const columns = !table && items.length > 6 ? 2 : 1;
        const perColumn = Math.ceil(items.length / columns);
        const width = table ? 960 : columns === 2 ? 1120 : 800;
        const inside = 32;
        const rowHeight = pillHeight;
        const rowGap = 12;
        const header = table ? tableHeader : 0;
        const height = inside * 2 + pillHeight + (panel.text ? 44 : 0) + (items.length ? 24 + header + perColumn * (rowHeight + rowGap) - rowGap : 0) + (panel.action ? 24 + pillHeight : 0);
        const left = (boardWidth - width) / 2;
        const top = Math.max(hudHeight + gap, (boardHeight - height) / 2);
        context.globalAlpha = ease((time - page.panelSince!) / fadeFor);
        drawBoxes(context, [{ x: left, y: top, width, height, radius: radii.panel }], { fill: colours.popover, depth: depths.panel });
        let y = top + inside;
        const timed = panel.endsAt != null;
        const timer = timed ? timerWidth(context) : 0;
        drawText(context, fitText(context, panel.title ?? "", width - inside * 2 - timer - gap, sizes.heading, 700), left + inside, y + pillHeight / 2, { size: sizes.heading, weight: 700 });
        if (timed) {
            const box = { x: left + width - inside - timer, y, width: timer, height: pillHeight, radius: radii.pill };
            drawBoxes(context, [box], { depth: null });
            drawTimerIn(context, box, panel.endsAt! - page.now());
        }

        y += pillHeight;
        if (panel.text) {
            drawText(context, fitText(context, panel.text, width - inside * 2, sizes.body), left + inside, y + 8 + 18, { size: sizes.body, colour: colours.textSoft });
            y += 44;
        }

        y += 24;
        const columnWidth = (width - inside * 2 - gap * (columns - 1)) / columns;
        // Each Cell Right Aligned In Its Column, Counted From The Row's Right Padding
        const cellRight = (right: number, index: number) => right - padding - cellWidths.slice(index + 1, table?.length).reduce((sum, each) => sum + each, 0);
        if (table) {
            table.forEach((title, index) => drawText(context, title, cellRight(left + inside + columnWidth, index), y + header / 2, { size: sizes.label, colour: colours.textFaint, align: "right" }));
            y += header;
        }
        items.forEach((item, index) => {
            const column = Math.floor(index / perColumn);
            const box = { x: left + inside + column * (columnWidth + gap), y: y + (index % perColumn) * (rowHeight + rowGap), width: columnWidth, height: rowHeight };
            const [fill, ink] = states[item.state as string] ?? [colours.line, colours.text];
            context.fillStyle = fill;
            context.beginPath();
            context.roundRect(box.x, box.y, box.width, box.height, radii.inner);
            context.fill();
            shade(box, item.message ? `item ${item.id ?? index}` : null);
            let textLeft = box.x + padding;
            if (Number.isInteger(item.slot)) {
                drawMarker(context, item.slot!, box.x + padding + markers.small, box.y + rowHeight / 2, markers.small);
                textLeft = box.x + padding + 32;
            }

            const detailWidth = item.detail ? textWidth(context, item.detail, sizes.label) : 0;
            const labelRight = table ? cellRight(box.x + box.width, 0) - cellWidths[0] - gap : box.x + box.width - padding - detailWidth - gap;
            drawText(context, fitText(context, item.label ?? "", labelRight - textLeft, sizes.body, 500), textLeft, box.y + rowHeight / 2, { size: sizes.body, weight: 500, colour: ink });
            if (item.detail) drawText(context, item.detail, box.x + box.width - padding, box.y + rowHeight / 2, { size: sizes.label, colour: colours.textSoft, align: "right" });
            // A Table Row: What They Did Soft, What They Gained Light Blue, Their Total Bold
            if (table) (item.cells ?? []).slice(0, table.length).forEach((cell, index) => drawText(context, fitText(context, cell, (cellWidths[index] ?? cellWidths[1]) - gap, sizes.label, index === 2 ? 700 : 500), cellRight(box.x + box.width, index), box.y + rowHeight / 2, { size: sizes.label, weight: index === 2 ? 700 : 500, colour: index === 0 ? colours.textSoft : index === 1 ? colours.accent : ink, align: "right" }));
            if (item.message) page.hits.push({ ...box, message: item.message, key: `item ${item.id ?? index}` });
        });

        if (panel.action) {
            const label = panel.action.label ?? "";
            const buttonWidth = Math.max(200, textWidth(context, label, sizes.body, 500) + 64);
            const box = { x: left + width - inside - buttonWidth, y: top + height - inside - pillHeight, width: buttonWidth, height: pillHeight, radius: radii.pill };
            drawBoxes(context, [box], { fill: colours.accent });
            shade(box, "action");
            drawText(context, label, box.x + buttonWidth / 2, box.y + pillHeight / 2, { size: sizes.body, weight: 500, colour: colours.chrome, align: "center" });
            page.hits.push({ ...box, message: panel.action.message, key: "action" });
        }

        context.globalAlpha = 1;
    };

    // Hover And Press Darken Over 120 Ms
    const shade = (box: Area, key: string | null) => {
        if (!key) return;
        const time = now();
        const over = page.pointer.x >= box.x && page.pointer.x <= box.x + box.width && page.pointer.y >= box.y && page.pointer.y <= box.y + box.height;
        if (over && page.hoverKey !== key) Object.assign(page, { hoverKey: key, hoverSince: time });
        if (!over && page.hoverKey === key) page.hoverKey = null;
        const hover = over ? ease((time - page.hoverSince!) / pressFor) : 0;
        const press = page.pressKey === key ? 1 - ease((time - page.pressAt!) / pressFor) : 0;
        if (hover + press <= 0) return;
        const before = context.globalAlpha;
        context.globalAlpha = before * Math.min(1, hover + press);
        context.fillStyle = colours.hover;
        context.beginPath();
        context.roundRect(box.x, box.y, box.width, box.height, box.radius ?? radii.inner);
        context.fill();
        if (press > 0) {
            context.globalAlpha = before * press;
            context.fill();
        }

        context.globalAlpha = before;
    };

    // Slow Frames Mean Fewer Pixels, Back When Nothing Changed
    const paces: number[] = [];
    const watchPace = (milliseconds: number) => {
        paces.push(milliseconds);
        if (paces.length < watched || !sharp.worthIt) return;
        const pace = paces.splice(0).toSorted((one, other) => one - other)[Math.floor(watched * 0.7)];
        if (sharp.level && sharp.before < Infinity && pace > sharp.before * 0.9) {
            sharp.level--;
            sharp.worthIt = false;
        } else if (pace > slowFrame && sharp.level < sharpness.length - 1) {
            sharp.level++;
            sharp.before = pace;
        } else sharp.before = Infinity;
    };

    // The Middle Refresh, A Hitch Never Changes The Pace
    const refreshes: number[] = [];
    let lastRefresh = 0;
    let waited = 0;
    let frame = requestAnimationFrame(function loop(time) {
        frame = requestAnimationFrame(loop);
        if (time - lastRefresh >= 1) refreshes.push(time - lastRefresh);
        if (refreshes.length > 30) refreshes.shift();
        lastRefresh = time;

        // Fast Screens Skip The Same Number Of Refreshes Each Frame
        const refresh = refreshes.toSorted((one, other) => one - other)[refreshes.length >> 1] ?? drawEvery;
        if (++waited < Math.max(1, Math.round(drawEvery / refresh))) return;
        waited = 0;
        const milliseconds = time - page.lastFrame;
        page.lastFrame = time;
        page.frames++;
        if (page.paused) paces.length = 0;
        else {
            page.slowestFrame = Math.max(page.slowestFrame, milliseconds);
            watchPace(milliseconds);
        }
        page.paused = false;
        page.place();
        steer(milliseconds, time);
        draw();
    });

    // What Tests Read, Nothing A Friend Could Not See
    page.peek = () => ({ phase: page.view?.phase ?? null, mode: page.control.mode, locked: document.pointerLockElement === canvas, dots: page.dotsCount, others: Object.keys(page.dots).length });

    page.measure = () => {
        const text = `${rate(page.frames, page.countedAt)} Frames A Second (Slowest ${Math.round(page.slowestFrame)}ms)${sharp.level ? ` At ${sharpness[sharp.level] * 100}% Sharpness` : ""}`;
        Object.assign(page, { frames: 0, slowestFrame: 0, countedAt: now() });
        return text;
    };

    page.stop = () => {
        cancelAnimationFrame(frame);
        page.control = { mode: "none" };
        document.removeEventListener("visibilitychange", onVisibility);
        document.removeEventListener("visibilitychange", onBlur);
        document.removeEventListener("keydown", onKey);
        document.removeEventListener("keyup", onKey);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("contextmenu", noMenu);
        if (document.pointerLockElement === canvas) document.exitPointerLock();
        // Full Screen Ends With The Game, Never Over The Lobby
        if (document.fullscreenElement === canvas) document.exitFullscreen().catch(() => {});
        canvas.style.cursor = "default";
        music(null);
    };
    return page;
};

// A Friend's Board: Draws The Host's View, Reports Moves
const guestBoard = <State extends BoardState, View extends BoardView, Secret>({ module, canvas, you, send, nameOf }: GuestOptions<State, View, Secret>): GuestBoard<View, Secret> => {
    const page = pageOf({ canvas, you, module, send, nameOf });
    const counted = { dots: 0, longestWait: 0, lastDots: now(), since: now() };

    // The Quickest Message In 2 S, Slow Ones Move Nothing
    const quickest = leastOf();
    let ahead: number | null = null;
    const sync = (hostTime: number) => {
        ahead = -quickest(now() - hostTime);
        // The Host's Clock: Quickest Arrival Plus Half A Round Trip
        page.offset = ahead + page.lag;
    };

    // Others Drawn A Glide Behind The Newest Dot
    page.place = () => ahead !== null && page.placeAt(now() + ahead - glide);

    return {
        receive: (message) => {
            if (message.t === "view") {
                // The Host's View And Secret Arrive Together, Never Apart
                page.view = patched(isFields(page.view) ? page.view : {}, message.patch) as unknown as View;
                // With The View, So A Hidden Page Stops It Too
                music(typeof page.view.music === "string" ? page.view.music : null);
                page.secret = message.secret ?? null;
                // Adopted Here Too, For A Page Joined After The Snap
                if (finite(message.snap)) page.snap = message.snap;
                if (finite(message.now)) sync(message.now);
            } else if (message.t === "effect" && message.effect) page.effect(message.effect);
            else if (message.t === "sound") play(message.name, finite(message.at) ? message.at - page.now() : 0);
        },
        dots: (message) => {
            if (message.t !== "dots" || !isPlain(message.dots) || !finite(message.now)) return;
            page.hear(message.now, message.dots);
            page.dotsCount++;
            counted.dots++;
            counted.longestWait = Math.max(counted.longestWait, now() - counted.lastDots);
            counted.lastDots = now();
            sync(message.now);
        },
        lag: (slot, milliseconds) => {
            if (slot !== you || !finite(milliseconds)) return;
            page.lag = milliseconds;
            if (ahead !== null) page.offset = ahead + milliseconds;
        },
        peek: () => page.peek(),
        seen: () => page.view,
        measure: () => {
            const text = `${page.measure()}, ${rate(counted.dots, counted.since)} Dots A Second (Longest Wait ${Math.round(counted.longestWait)}ms)`;
            Object.assign(counted, { dots: 0, longestWait: 0, since: now() });
            return text;
        },
        say: (message) => send(message),
        stop: () => page.stop(),
    };
};

// The Host's Board: Steps The Game, Sends Each Page's Share
const hostBoard = <State extends BoardState, View extends BoardView, Secret>({ module, canvas, players, seed, length, map, skip, only, surprises, lags: startLags, tally, remember, send, over, note, nameOf }: HostOptions<State, View, Secret>): HostBoard => {
    // Clicks Judged With lags, Contacts With seen, Host Included
    const lags: Lags = {};
    const seen: Lags = {};
    // Held To 0 To 150 Ms Here, Whoever Sets It, So No Game Checks A Click's Lag
    const setLag = (slot: number, milliseconds: number) => {
        const lag = Math.min(Math.max(milliseconds, 0), mostLag);
        lags[slot] = lag;
        // Each Game Caps Its Own Window, Glide On Top
        seen[slot] = lag + glide;
    };
    setLag(0, hostFrame);
    for (const [slot, lag] of Object.entries(startLags)) if (Number(slot) !== 0 && finite(lag)) setLag(Number(slot), lag);

    // The Host's Clock: Real Time Less What Hitches Dropped
    const startedAt = now();
    let stepped = 0;
    let dropped = 0;
    const clockNow = () => now() - dropped;

    const runners: { [slot: number]: HostRunner | undefined } = {};
    const pointers: { [slot: number]: (Point & Stamped) | undefined } = {};
    let positions: Spots = {};

    // Where Each Runner Stood The Tick Before, So A Dash's Whole Path Counts
    let before: { [key: string]: Point | undefined } = {};

    // When Each Position Was Taken, On The Host's Clock
    let takenAt: { [key: string]: number } = {};

    // A Move's Host Time: Its Own Plus The Quickest Trip
    const trips = new Map<number, (late: number) => number>();
    const hostTimeOf = (slot: number, stamp: number, time: number) => {
        if (!trips.has(slot)) trips.set(slot, leastOf());
        return stamp + trips.get(slot)!(time - stamp);
    };

    // Raised On Every Game Snap, Older Reports Are Dropped
    const snaps: { [slot: number]: number | undefined } = {};

    // What Each Friend Last Got, So Only Changes Go
    const sentSecrets: { [slot: number]: string | undefined } = {};
    const sentViews: { [slot: number]: Fields | undefined } = {};
    let state = module.start(players, { seed, now: startedAt, length, map, skip, only, surprises, tally });
    let view = module.view(state, startedAt);
    let viewJson = "";
    let shown: Fields = {};
    let ended = false;
    const ticked = { count: 0, slowest: 0, last: now(), since: now() };
    const slots = () => (view.players ?? players).map((player) => player.slot);

    // Bots Play Through The Same Door As Friends
    const bots = new Map<number, Bot>();
    for (const player of players) {
        if (!player.bot) continue;
        bots.set(player.slot, botOf(player.slot, seed, (message) => input(player.slot, message)));
        setLag(player.slot, hostFrame);
    }
    const friends = () => slots().filter((slot) => slot !== 0 && !bots.has(slot));
    const secretOf = (slot: number, time: number) => module.secret(state, slot, time);
    const page = pageOf({ canvas, you: 0, module, send: (message) => input(0, message), nameOf });
    page.offset = hostFrame;
    page.place = () => page.placeAt(clockNow() - glide);

    const toAll = (message: BoardMessage<Secret>, fast = false) => {
        for (const slot of friends()) send(slot, message, fast);
    };

    // A Held Up Click Counts From When It Was Made
    const lateOf = (slot: number, stamp: unknown, time: number) => Math.min(mostLag, Math.max(lags[slot] ?? 0, finite(stamp) ? time - stamp + hostFrame : 0));

    const input = (slot: number, message: unknown) => {
        // A Friend's Message Is Checked Before The Game Sees It
        if (!isFields(message) || JSON.stringify(message).length > 2000) return;
        const time = clockNow();
        const control = module.control(view, secretOf(slot, time), slot, time);
        // A Move Older Than The Last Is Dropped
        const stamp = finite(message.at) ? message.at : time;
        if (message.kind === "point") {
            if (control.mode !== "point" || !placed(message) || stamp <= (pointers[slot]?.stamp ?? -Infinity)) return;
            // A Pointer Never Sits Inside A Wall
            pointers[slot] = { ...keepOut(onBoard(message), pointerSize, control.walls), stamp, at: hostTimeOf(slot, stamp, time) };
        } else if (message.kind === "run") {
            if (control.mode !== "run" || !placed(message)) return;
            // A Runner Starts Where The Game Says, Never Where Claimed
            const runner = (runners[slot] ??= Object.assign(newRunner(control.at ?? centre), { reportedAt: time, stamp: -Infinity, at: time }));
            // A Dash Counts Even On A Dropped Report
            if (message.dash === true && !control.frozen) startDash(runner, time, control.dash?.cooldown, dashSlack);
            // Before The Last Snap Or Overtaken, It Drags Runners Back
            if (message.snap !== (snaps[slot] ?? 0) || stamp <= runner.stamp) return;
            const pushing = time - runner.pushAt < pushMilliseconds ? (Math.hypot(runner.pushX, runner.pushY) * pushMilliseconds) / 1000 : 0;
            // Stunned Still Moves While A Shove Carries It
            const frozen = control.frozen || (time < runner.stunUntil && !pushing);
            const accepted = accept(runner, onBoard(message), time - runner.reportedAt, { ...fenced(control), frozen, dashing: time < runner.dashUntil, slack: pushing });
            Object.assign(runner, { x: accepted.x, y: accepted.y, reportedAt: time, stamp, at: hostTimeOf(slot, stamp, time) });
            if (Math.hypot(accepted.x - message.x, accepted.y - message.y) > snapDistance) effectTo(slot, { slot, kind: "snap", correction: true, x: accepted.x, y: accepted.y });
        } else if (message.kind === "click") {
            if (control.mode === "point" && placed(message)) state = module.input(state, slot, { kind: "click", ...keepOut(onBoard(message), pointerSize, control.walls), lag: lateOf(slot, message.at, time) } satisfies Click, time);
        } else {
            state = module.input(state, slot, message, time);
        }
    };

    const effectTo = (slot: number, effect: Effect) => {
        if (slot === 0) page.effect(effect);
        else if (bots.has(slot)) bots.get(slot)!.effect(effect, clockNow());
        else send(slot, { t: "effect", effect });
    };

    // One Fixed Tick Of The Game
    const step = (time: number) => {
        ticked.count++;
        // A Bot Sees The Last Tick, Like Everyone
        for (const [slot, bot] of bots) {
            const secret = secretOf(slot, time);
            bot.step((seen) => module.bot?.(view, secret, seen) ?? null, fenced(module.control(view, secret, slot, time)), positions, time);
        }
        positions = {};
        takenAt = {};
        for (const slot of slots()) {
            const mode = module.control(view, secretOf(slot, time), slot, time).mode;
            const runner = runners[slot];
            const pointer = pointers[slot];
            if (mode === "run" && runner) {
                positions[slot] = { x: runner.x, y: runner.y, dashing: time < runner.dashUntil || undefined, from: before[slot] };
                takenAt[slot] = runner.at;
            } else if (mode === "point" && pointer) {
                positions[slot] = { x: pointer.x, y: pointer.y };
                takenAt[slot] = pointer.at;
            }
            if (mode !== "run") delete runners[slot];
            if (mode !== "point") delete pointers[slot];
        }

        before = Object.fromEntries(Object.entries(positions).map(([key, spot]) => [key, { x: spot.x, y: spot.y }]));
        state = module.tick(state, time, positions, seen);
        for (const effect of state.effects ?? []) {
            if (effect.kind === "note") note(effect.text);
            else if (effect.kind === "tally") remember?.(effect.tally);
            else if (effect.kind === "sound" && Number.isInteger(effect.slot)) {
                // A Player's Own Sound Plays On Their Page Alone
                if (effect.slot === 0) play(effect.name, (effect.at ?? time) - time);
                else if (!bots.has(effect.slot!)) send(effect.slot!, { t: "sound", name: effect.name, at: effect.at });
            } else if (effect.kind === "sound") {
                play(effect.name, (effect.at ?? time) - time);
                toAll({ t: "sound", name: effect.name, at: effect.at });
            } else if (Number.isInteger(effect.slot)) {
                const runner = runners[effect.slot];
                if (effect.kind === "snap") {
                    effect.number = snaps[effect.slot] = (snaps[effect.slot] ?? 0) + 1;
                    // A New Move Now, So Every Page Sees The Jump, A Steered Runner Facing Its Start Again
                    if (runner) Object.assign(runner, { x: effect.x, y: effect.y, at: time });
                    if (runner) delete runner.heading;
                }
                if (runner && effect.kind === "push") shove(runner, effect.x, effect.y, time);
                if (runner && effect.kind === "stun") runner.stunUntil = effect.until;
                effectTo(effect.slot, effect);
            }
        }

        if (state.effects) state.effects.length = 0;
        view = module.view(state, time);
        page.view = view;
        music(typeof view.music === "string" ? view.music : null);
        page.secret = secretOf(0, time);
        if (module.over(state)) {
            ended = true;
            over();
        }
    };

    // Checked Every Tick, So Friends See A Change At Once
    const sendOut = (time: number) => {
        const secrets = new Map<number, string>();
        for (const slot of friends()) secrets.set(slot, JSON.stringify(secretOf(slot, time) ?? null));
        const json = JSON.stringify(view);
        const fresh = json !== viewJson;
        if (fresh) {
            viewJson = json;
            shown = JSON.parse(json);
        }

        // Pages Mostly Share A Last View, So Patches Are Shared
        const patches = new Map<Fields, Patch>();
        for (const [slot, secret] of secrets) {
            const last = sentViews[slot];
            if (!fresh && last && secret === sentSecrets[slot]) continue;
            const patch = (last && patches.get(last)) ?? patchOf(last ?? {}, shown);
            if (last) patches.set(last, patch);
            sentViews[slot] = shown;
            sentSecrets[slot] = secret;
            send(slot, { t: "view", patch, secret: JSON.parse(secret), now: time, snap: snaps[slot] ?? 0 });
        }

        // Whole Pixels And Each Spot's Age Go On The Wire
        // Where It Stood The Tick Before Stays Here
        const dots: Spots = Object.fromEntries(Object.entries(positions).map(([key, spot]) => [key, { x: Math.round(spot.x), y: Math.round(spot.y), dashing: spot.dashing, ago: Math.round(time - (takenAt[key] ?? time)) }]));
        page.hear(time, dots);
        toAll({ t: "dots", now: time, dots }, true);
    };

    // Each Beat Steps Due Ticks, 5 At Most, Then Sends
    const beat = () => {
        if (ended) return;
        const wall = now();
        ticked.slowest = Math.max(ticked.slowest, wall - ticked.last);
        ticked.last = wall;
        let due = Math.floor((clockNow() - startedAt) / tickMilliseconds) - stepped;
        if (due > catchUp) {
            dropped += (due - catchUp) * tickMilliseconds;
            page.offset = hostFrame - dropped;
            due = catchUp;
        }

        if (due <= 0) return;
        for (let left = due; left > 0 && !ended; left--) step(startedAt + ++stepped * tickMilliseconds);
        if (!ended) sendOut(startedAt + stepped * tickMilliseconds);
    };

    const stopBeat = beatEvery(beat);
    return {
        input,
        force: (what) => module.force?.(state, what, clockNow()),
        join: (player) => (state = module.join(state, player, clockNow())),
        leave: (slot) => {
            bots.delete(slot);
            state = module.leave(state, slot, clockNow());
        },
        away: (slot, away) => (state = module.away(state, slot, away, clockNow())),
        lag: (slot, milliseconds) => slot !== 0 && finite(milliseconds) && setLag(slot, milliseconds),
        peek: () => page.peek(),
        seen: () => page.view,
        measure: () => {
            const text = `${page.measure()}, ${rate(ticked.count, ticked.since)} Ticks A Second (Slowest ${Math.round(ticked.slowest)}ms)`;
            Object.assign(ticked, { count: 0, slowest: 0, since: now() });
            return text;
        },
        resend: (slot) => {
            // A Late Or Returning Friend Gets Everything Next Beat
            delete sentSecrets[slot];
            delete sentViews[slot];
        },
        say: (message) => input(0, message),
        stop: () => {
            ended = true;
            stopBeat();
            page.stop();
        },
    };
};

export const createBoard = <State extends BoardState, View extends BoardView, Secret>(options: BoardOptions<State, View, Secret>): Board<View, Secret> => (options.host ? hostBoard(options) : guestBoard(options));

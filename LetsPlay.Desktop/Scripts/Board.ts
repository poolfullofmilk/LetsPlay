import { alphas, boardHeight, boardWidth, colours, depths, drawBoxes, drawCross, drawNotice, drawPicture, drawProgressRing, drawRim, drawShadows, drawText, drawTimerIn, ease, fadeFor, fitText, gap, hitFor, hitGrowth, hudHeight, markers, named, noticeLog, overLayer, padding, pillHeight, pointerSize, pressFor, radii, ringGap, sizes, softLines, strokes, tagHeight, textWidth, timerWidth } from "./Games/Theme.ts";
import { apart, clamp } from "./Games/Geometry.ts";
import { lookOf, drawHeading, drawMarker, drawMarkerShadows, drawShape } from "./Games/Players.ts";
import { tickFor } from "./Games/Rounds.ts";
import { newRunner, step, accept, startDash, shove, runnerRadius, dashCooldown, dashSlack, pushMilliseconds, keepOut } from "./Games/Runner.ts";
import { drawEmote, emotes, shakeNow } from "./Games/Toon.ts";
import { botOf } from "./Bot.ts";
import { music, play } from "./Sound.ts";
import type { Click, Control, Effect, GameMessage, GameModule, Lags, Mark, Marks, Panel, Point, Position, Positions, Records, Seat, Tally } from "./Games/Contract.ts";
import type { Bot } from "./Bot.ts";
import type { Box } from "./Games/Theme.ts";
import type { Marker } from "./Games/Players.ts";
import type { Runner } from "./Games/Runner.ts";
import { flood, ring } from "./Games/Scenery.ts";

export interface BoardView {
    phase?: unknown;
    players?: readonly { slot: number }[];
    marks?: Marks;
    music?: string | null;
    emotes?: { [slot: number]: { emote: number; at: number } | undefined };
}

type BoardState = { effects: Effect[] };

type Fields = { [field: string]: unknown };

interface Patch {
    set?: Fields;
    drop?: string[];
    into?: { [field: string]: Patch };
}

export type ViewMessage<Secret = unknown> = { t: "view"; patch: Patch; secret: Secret | null; now: number; snap: number };

type Spots = { [key: string]: Position & { ago?: number } };

export type BoardMessage<Secret = unknown> =
    | ViewMessage<Secret>
    | { t: "effect"; effect: Effect }
    | { t: "sound"; name: string; at?: number }
    | { t: "dots"; now: number; dots: Spots };

export type PageInput =
    | { kind: "point"; x: number; y: number; at: number }
    | { kind: "run"; x: number; y: number; dash: boolean; snap: number; at: number }
    | { kind: "click"; x: number; y: number; at: number }
    | GameMessage;

type Stamped = { stamp: number; at: number };

type HostRunner = Runner & Stamped & { reportedAt: number };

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

const runnerDrawn = 1.2;

interface Peek {
    phase: unknown;
    mode: Control["mode"];
    locked: boolean;
    dots: number;
    others: number;
}

interface Page<View extends BoardView = BoardView, Secret = unknown> {
    view: View | null;
    secret: Secret | null;
    dots: Positions;
    offset: number | null;
    lag: number;
    pointer: Point;
    runner: Runner | null;
    dash: boolean;
    snap: number;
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
    clickedAt?: number;
    records?: Records;
    now: () => number;
    hear: (time: number, spots: Spots) => void;
    placeAt: (seenAt: number) => void;
    place: () => void;
    celebrate: (records: Records) => void;
    effect: (effect: Effect) => void;
    peek: () => Peek;
    measure: () => string;
    stop: () => void;
}

interface PageOptions<State extends BoardState, View extends BoardView, Secret> {
    module: GameModule<State, View, Secret>;
    canvas: HTMLCanvasElement;
    you: number;
    send: (message: PageInput, fast?: boolean) => void;
    nameOf: (slot: number) => string | null | undefined;
}

interface GuestOptions<State extends BoardState, View extends BoardView, Secret> extends PageOptions<State, View, Secret> {
    host: false;
}

interface HostOptions<State extends BoardState, View extends BoardView, Secret> {
    host: true;
    module: GameModule<State, View, Secret>;
    canvas: HTMLCanvasElement;
    you: number;
    players: Seat[];
    seed: number;
    length?: string;
    map?: string;
    skip?: string[];
    only?: string;
    surprises?: boolean;
    lags: Lags;
    tally?: Tally;
    remember?: (tally: Tally) => void;
    kept?: unknown;
    keep?: (kept: object | null) => void;
    send: (slot: number, message: BoardMessage<Secret>, fast?: boolean) => void;
    over: () => void;
    note: (text: string) => void;
    nameOf: (slot: number) => string | null | undefined;
}

type BoardOptions<State extends BoardState, View extends BoardView, Secret> = HostOptions<State, View, Secret> | GuestOptions<State, View, Secret>;

export interface GuestBoard<View = BoardView, Secret = unknown> {
    receive(message: BoardMessage<Secret>): void;
    dots(message: BoardMessage<Secret>): void;
    lag(slot: number, milliseconds: unknown): void;
    peek(): Peek;
    seen(): View | null;
    celebrate(records: Records): void;
    measure(): string;
    say(message: GameMessage): void;
    stop(): void;
}

export interface HostBoard {
    seen(): unknown;
    celebrate(records: Records): void;
    input(slot: number, message: unknown): void;
    force(what: "pause" | "end"): void;
    join(player: Seat): void;
    leave(slot: number): void;
    away(slot: number, away: boolean, lost?: boolean): void;
    lag(slot: number, milliseconds: unknown): void;
    peek(): Peek;
    measure(): string;
    resend(slot: number): void;
    say(message: GameMessage): void;
    stop(): void;
}

export type Board<View = BoardView, Secret = unknown> = HostBoard | GuestBoard<View, Secret>;

const catchUp = 5;

const drawEvery = 4;
const snapDistance = 20;

const sharpness = [1, 0.8, 0.65];
const slowFrame = 20;
const slowInARow = 2;
const watched = 120;
const easyFrame = 17.5;
const easyFor = 20000;

const sharp = { level: 0, slow: 0, before: Infinity, worthIt: true, easySince: 0, retries: 3 };

export const glide = 50;

export const mostLag = 150;

const clockWindow = 2000;

export const hostFrame = 16;
const starTurn = 1200;
const centre = { x: boardWidth / 2, y: boardHeight / 2 };

const headingWindow = 100;
const headingPace = 300;
const headingLeast = 0.15;

const jumpDistance = 150;

const aimReach = 160;

const picture = { width: 496, height: 279, text: 88 };
const pictures = new Map<string, HTMLImageElement>();
const pictureOf = (name: string) => {
    const image = pictures.get(name) ?? Object.assign(new Image(), { src: `Guide/${name}.webp` });
    pictures.set(name, image);
    return image.complete && image.naturalWidth ? image : null;
};

const tableHeader = 32;
const panelLine = 44;
const cellWidths = [220, 100, 100];

const hudWall = { x: 0, y: -boardHeight, width: boardWidth, height: boardHeight + hudHeight };
const fenced = (control: Control) => ({ ...control, walls: [...(control.walls ?? []), hudWall] });
const now = () => performance.now();

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

const placed = (message: Fields): message is Fields & Point => finite(message.x) && finite(message.y);
const isFields = (value: unknown): value is Fields => typeof value === "object" && value !== null;
const rate = (count: number, since: number) => Math.round((count * 1000) / Math.max(1, now() - since));
const onBoard = (point: Point): Point => ({ x: clamp(point.x, 0, boardWidth), y: clamp(point.y, 0, boardHeight) });
const isPlain = (value: unknown): value is Fields => isFields(value) && !Array.isArray(value);

const leastOf = () => {
    const recent: { at: number; value: number }[] = [];
    return (value: number) => {
        const at = now();
        recent.push({ at, value });
        while (recent[0].at < at - clockWindow) recent.shift();
        return Math.min(...recent.map((sample) => sample.value));
    };
};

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

export const patched = (before: Fields, patch: Patch): Fields => {
    const after: Fields = { ...before, ...patch.set };
    for (const field of patch.drop ?? []) delete after[field];
    for (const [field, inner] of Object.entries(patch.into ?? {})) {
        const old = before[field];
        after[field] = patched(isPlain(old) ? old : {}, inner);
    }
    return after;
};

const delayedBy = (trip: () => number) => {
    const waiting: { due: number; run: () => void }[] = [];
    const drain = () => {
        while (waiting.length && waiting[0].due <= now() + 1) waiting.shift()!.run();
    };
    return (run: () => void) => {
        if (!waiting.length && trip() <= 0) return run();
        waiting.push({ due: now() + trip(), run });
        setTimeout(drain, trip());
    };
};

const beatEvery = (beat: () => void) => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let worker: Worker | undefined;
    const ownTimer = () => (timer ??= setInterval(beat, tickFor));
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

const pageOf = <State extends BoardState, View extends BoardView, Secret>({ canvas, you, module, send, nameOf }: PageOptions<State, View, Secret>): Page<View, Secret> => {
    // Never opaque, or Windows draws every letter with coloured edges
    const context = canvas.getContext("2d")!;
    const page = { view: null, secret: null, dots: {}, offset: null, lag: 0, pointer: { ...centre }, runner: null, dash: false, snap: 0, reports: 0, lastFrame: now(), moved: false, hits: [] as Hit[], control: { mode: "none" }, dotsCount: 0, frames: 0, slowestFrame: 0, countedAt: now(), paused: false, place: () => {} } as Page<View, Secret>;
    page.now = () => now() + (page.offset ?? 0);

    const trails = new Map<string, (Position & { at: number })[]>();
    let newestDot = -Infinity;
    page.hear = (time, spots) => {
        for (const [key, spot] of Object.entries(spots)) {
            if (key === String(you) || !spot || !finite(spot.x) || !finite(spot.y)) continue;
            const at = time - (finite(spot.ago) ? spot.ago : 0);
            const trail = trails.get(key) ?? [];
            trails.set(key, trail);
            if (trail.some((sample) => Math.abs(sample.at - at) < 1)) continue;
            let index = trail.length;
            while (index > 0 && trail[index - 1].at > at) index--;
            trail.splice(index, 0, { x: spot.x, y: spot.y, dashing: spot.dashing, at });
            if (trail.length > 8) trail.shift();
        }
        if (time < newestDot) return;
        newestDot = time;
        for (const key of trails.keys()) if (!spots[key]) trails.delete(key);
    };

    page.placeAt = (seenAt) => {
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
        const rect = canvas.getBoundingClientRect();
        const scale = Math.min(rect.width / boardWidth, rect.height / boardHeight) || 1;
        return { left: rect.left + (rect.width - boardWidth * scale) / 2, top: rect.top + (rect.height - boardHeight * scale) / 2, scale };
    };

    // The size as the screen snaps it, or every edge lands between two pixels and blurs
    let onScreen: ResizeObserverSize | undefined;
    const resizes = new ResizeObserver(([entry]) => (onScreen = entry.devicePixelContentBoxSize[0]));
    resizes.observe(canvas, { box: "device-pixel-content-box" });
    const pixelsOf = (size: number, snapped = size) => Math.max(1, Math.round((Math.abs(snapped - size) < 2 ? snapped : size) * sharpness[sharp.level]));

    const toBoard = (event: PointerEvent) => {
        const box = fit();
        return onBoard({ x: (event.clientX - box.left) / box.scale, y: (event.clientY - box.top) / box.scale });
    };

    let scores: Point | null = null;

    const onMove = (event: PointerEvent) => {
        const locked = document.pointerLockElement === canvas;
        const movedFrom = ({ x, y }: Point, way: number) => (locked ? onBoard({ x: x + event.movementX / way, y: y + event.movementY / way }) : toBoard(event));
        const { scale } = fit();
        if (scores) return void (scores = movedFrom(scores, scale));
        page.pointer = movedFrom(page.pointer, page.control.reversed ? -scale : scale);
        page.moved = true;
    };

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

        if (event.button !== 0 || scores) return;
        const at = document.pointerLockElement === canvas ? page.pointer : toBoard(event);
        const hit = page.hits.find((box) => at.x >= box.x && at.x <= box.x + box.width && at.y >= box.y && at.y <= box.y + box.height);
        if (hit) {
            Object.assign(page, { pressKey: hit.key, pressAt: now() });
            return send(hit.message);
        }

        if (mode === "point") {
            page.clickedAt = page.now() - 2 * hostFrame;
            send({ kind: "click", x: at.x, y: at.y, at: Math.round(page.now()) });
        }

        capture();
    };

    const noMenu = (event: Event) => event.preventDefault();

    const onKey = (event: KeyboardEvent) => {
        const digit = Number(/^(?:Digit|Numpad)([1-6])$/.exec(event.code)?.[1]);
        if (digit && event.type === "keydown" && !event.repeat && !event.ctrlKey && emotes[digit - 1]) return send({ kind: "emote", emote: digit - 1 });
        if (event.key !== "Tab") return;
        event.preventDefault();
        scores = event.type === "keydown" ? (scores ?? page.pointer) : null;
    };
    const onVisibility = () => {
        page.paused = true;
        scores = null;
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("keyup", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("contextmenu", noMenu);

    page.effect = (effect: Effect) => {
        if (effect.kind === "snap" && finite(effect.number)) page.snap = effect.number;

        const target = page.runner;
        if (!target) return;
        if (effect.kind === "snap") {
            Object.assign(target, { x: effect.x, y: effect.y, heading: undefined });
            if (!effect.correction) page.pointer = { x: effect.x, y: effect.y };
        } else if (effect.kind === "push") shove(target, effect.x, effect.y, page.now());
        else if (effect.kind === "stun") target.stunUntil = effect.until;
    };

    const steer = (milliseconds: number, time: number) => {
        const control = (page.control = page.view ? module.control(page.view, page.secret, you, page.now()) : { mode: "none" });
        const mode = control.mode;
        if (mode !== "run" && !control.capture && document.pointerLockElement === canvas) document.exitPointerLock();
        canvas.style.cursor = mode === "none" ? "default" : "none";
        page.reports = Math.min(1, page.reports + milliseconds / tickFor);
        const at = Math.round(time + (page.offset ?? 0));
        if (mode === "run") {
            page.runner ??= newRunner(control.at ?? centre);
            if (control.frozen) page.pointer = { x: page.runner.x, y: page.runner.y };
            step(page.runner, page.pointer, milliseconds, page.now(), fenced(control));
            if (control.steer) {
                const angle = apart(page.pointer, page.runner) > 1 ? Math.atan2(page.pointer.y - page.runner.y, page.pointer.x - page.runner.x) : (page.runner.heading ?? control.steer.heading);
                page.pointer = { x: page.runner.x + Math.cos(angle) * aimReach, y: page.runner.y + Math.sin(angle) * aimReach };
            }
            report({ kind: "run", x: page.runner.x, y: page.runner.y, dash: page.dash, snap: page.snap, at });
        } else {
            page.runner = null;
        }

        if (mode === "point") page.pointer = keepOut(page.pointer, pointerSize, control.walls);
        if (mode === "point" && page.moved) report({ kind: "point", x: page.pointer.x, y: page.pointer.y, at });
    };

    const report = (message: PageInput) => {
        if (page.reports < 0.5) return;
        page.reports--;
        send(message, !page.dash);
        page.moved = false;
        page.dash = false;
    };

    const draw = () => {
        const { scale } = fit();
        const width = pixelsOf(boardWidth * scale * devicePixelRatio, onScreen?.inlineSize);
        const height = pixelsOf(boardHeight * scale * devicePixelRatio, onScreen?.blockSize);
        if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
        const shake = shakeNow();
        context.setTransform(width / boardWidth, 0, 0, height / boardHeight, (shake.x * width) / boardWidth, (shake.y * height) / boardHeight);
        softLines(context);
        context.imageSmoothingQuality = "high";
        flood(context, colours.surface);
        if (!page.view) return drawText(context, "Starting", boardWidth / 2, boardHeight / 2, { size: sizes.heading, weight: 700, colour: colours.textSoft, align: "center" });
        const positions = { ...page.dots };
        if (page.runner) positions[you] = { x: page.runner.x, y: page.runner.y, dashing: page.now() < page.runner.dashUntil };
        if (page.control.mode === "point") positions[you] = { ...page.pointer };
        noticeLog.bottom = 0;
        overLayer.first = true;
        const shown = { now: page.now(), positions, you, clickedAt: page.clickedAt, pointer: page.pointer, scores, pictureOf, records: page.records };
        module.draw(context, page.view, page.secret, shown);
        drawPlayers(positions, headingsOf(positions));
        const hitAge = page.now() - (hitSince.get(you) ?? -Infinity);
        if (hitAge < hitFor) drawRim(context, colours.danger, 1 - ease(hitAge / hitFor));
        if (page.runner) ring(context, colours.textSoft, strokes.thin, page.pointer.x, page.pointer.y, 8);

        if (page.control.mode === "run" && document.pointerLockElement !== canvas) drawNotice(context, { text: "Click to capture your mouse", top: Math.max(hudHeight + gap * 2 + pillHeight, noticeLog.bottom + gap) });

        page.hits = [];
        const panel = module.panel(page.view, page.secret, you, page.now());
        if (panel) drawPanel(panel);
        else page.panelTitle = null;
        module.drawOver?.(context, page.view, shown);
    };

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
            if (last && apart(spot, last) > jumpDistance) recent.length = 0;
            recent.push({ x: spot.x, y: spot.y, at: time });
            while (recent.length > 2 && time - recent[1].at >= headingWindow) recent.shift();
            const from = recent[0];
            const alpha = Math.min(1, (apart(spot, from) * 1000) / Math.max(1, time - from.at) / headingPace);
            if (alpha >= headingLeast) headings.set(key, { angle: Math.atan2(spot.y - from.y, spot.x - from.x), alpha });
        }
        return headings;
    };

    const hitSince = new Map<number, number>();

    const drawPlayers = (positions: { [key: string]: Position | null | undefined }, headings: Map<string, { angle: number; alpha: number }>) => {
        for (const slot of hitSince.keys()) if (!positions[slot]) hitSince.delete(slot);
        const markers: Marker[] = [];
        const tags: Tag[] = [];
        const crosses: { x: number; y: number; reach: number }[] = [];
        const dizzy: { x: number; y: number; size: number; alpha: number }[] = [];
        const rings: (() => void)[] = [];
        for (const [key, position] of Object.entries(positions)) {
            const slot = Number(key);
            if (!Number.isInteger(slot) || !position) continue;
            const mark: Mark = page.view!.marks?.[slot] ?? {};
            if (mark.hidden) continue;
            const pointing = (slot === you ? page.control : module.control(page.view!, page.secret, slot, page.now())).mode === "point";
            const quiet = pointing && you !== undefined && slot !== you && !mark.unnamed && !page.view!.marks?.[you]?.out;
            const size = (pointing ? pointerSize : runnerRadius * runnerDrawn) * (mark.tiny ? 0.5 : 1) * (quiet ? 0.75 : 1);
            const stunned = mark.stunned || mark.frozen || (slot === you && page.runner && page.now() < page.runner.stunUntil);
            const others = quiet ? alphas.faded : alphas.others;
            const alpha = (slot === you ? 1 : others) * (mark.out ? alphas.soft : mark.ghost && slot !== you ? alphas.faded : stunned ? alphas.soft : 1);
            if (stunned || mark.knocked) dizzy.push({ x: position.x, y: position.y, size, alpha: mark.ghost && slot !== you ? 0.5 : 1 });
            if (!stunned && !mark.knocked) hitSince.delete(slot);
            else if (!hitSince.has(slot)) hitSince.set(slot, page.now());
            const hitAge = page.now() - (hitSince.get(slot) ?? -Infinity);
            const seen = (slot === you ? 1 : others) * (mark.ghost && slot !== you ? alphas.faded : 1);
            if (hitAge < hitFor) {
                rings.push(() => {
                    const before = context.globalAlpha;
                    context.globalAlpha = before * seen * (1 - ease(hitAge / hitFor));
                    ring(context, colours.warning, strokes.ring, position.x, position.y, size + ringGap + hitGrowth * ease(hitAge / hitFor));
                    context.globalAlpha = before;
                });
            }
            const heading = pointing ? null : headings.get(key);
            if (heading) rings.push(() => drawHeading(context, position.x, position.y, size, heading.angle, lookOf(slot).colour, heading.alpha * alpha));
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
                    ring(context, colours.danger, strokes.ring, position.x, position.y, size + ringGap);
                });
            }

            if (mark.ring) {
                rings.push(() => {
                    ring(context, mark.ring!, strokes.thin, position.x, position.y, size + ringGap / 2);
                });
            }

            const charging = slot === you && page.runner ? (page.runner.readyAt - page.now()) / (page.control.dash?.cooldown ?? dashCooldown) : 0;
            if (charging > 0) rings.push(() => drawProgressRing(context, position.x, position.y, size, 1 - charging, colours.textFaint));

            markers.push({ slot, x: position.x, y: position.y, size, alpha });
            if (mark.out) crosses.push({ x: position.x, y: position.y, reach: size });
            const name = mark.unnamed || quiet ? "" : fitText(context, named(slot, nameOf(slot) ?? ""), 240, sizes.label, 500);
            if (!name) continue;
            const tagWidth = textWidth(context, name, sizes.label, 500) + gap * 2;
            const below = position.y + size + ringGap;
            tags.push({ x: clamp(position.x - tagWidth / 2, gap, boardWidth - gap - tagWidth), y: below + tagHeight > boardHeight - hudHeight ? position.y - size - ringGap - tagHeight : below, width: tagWidth, height: tagHeight, radius: radii.pill, tint: slot === you ? colours.tonal : null, name, you: slot === you, alpha });
        }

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
        const onTop = (first: { slot?: number }, second: { slot?: number }) => Number(first.slot === you) - Number(second.slot === you);
        markers.sort(onTop);
        const solidTags = tags.filter((tag) => tag.alpha >= 1);
        drawShadows(context, solidTags);
        drawMarkerShadows(context, markers);
        for (const ring of rings) ring();
        drawStars(false);
        for (const marker of markers) {
            const heading = headings.get(String(marker.slot));
            const stretch = heading ? heading.alpha * 0.2 : Math.sin(page.now() / 260 + marker.slot) * 0.04;
            context.save();
            context.translate(marker.x, marker.y);
            if (heading) context.rotate(heading.angle);
            context.scale(1 + stretch, 1 - stretch * 0.8);
            if (heading) context.rotate(-heading.angle);
            drawMarker(context, marker.slot, 0, 0, marker.size, marker.alpha ?? 1);
            context.restore();
        }
        for (const { x, y, reach } of crosses) drawCross(context, x, y, reach * 1.2);
        drawStars(true);
        for (const marker of markers) {
            const shown = page.view!.emotes?.[marker.slot];
            if (shown) drawEmote(context, shown.emote, marker.x, marker.y - marker.size - 52, 46, page.now() - shown.at);
        }
        drawBoxes(context, solidTags, { depth: null });
        for (const tag of tags) {
            context.globalAlpha = tag.alpha;
            if (tag.alpha < 1) drawBoxes(context, [tag], { depth: null });
            drawText(context, tag.name, tag.x + tag.width / 2, tag.y + tagHeight / 2, { size: sizes.label, weight: 500, align: "center" });
            context.globalAlpha = 1;
        }
    };

    const states: { [state: string]: string[] | undefined } = {
        on: [colours.tonal, colours.accent],
        red: [colours.dangerTonal, colours.danger],
        orange: [colours.warningTonal, colours.warning],
        win: [colours.goodTonal, colours.text],
        off: [colours.line, colours.textFaint],
    };

    const drawPanel = (panel: Panel) => {
        const time = now();
        if (panel.title !== page.panelTitle) {
            page.panelTitle = panel.title;
            page.panelSince = time;
        }

        const items = panel.items ?? [];
        const lines = panel.lines ?? [];
        const table = panel.columns?.length ? panel.columns : null;
        const cards = items.some((item) => item.picture);
        const columns = cards ? items.length : !table && items.length > 6 ? 2 : 1;
        const perColumn = Math.ceil(items.length / columns);
        const inside = gap * 2;
        const width = cards ? inside * 2 + columns * (picture.width + gap) - gap : table ? 960 : columns === 2 ? 1120 : 800;
        const rowHeight = cards ? picture.height + picture.text : pillHeight;
        const header = table ? tableHeader : 0;
        const height = inside * 2 + pillHeight + lines.length * panelLine + (items.length ? 24 + header + perColumn * (rowHeight + ringGap) - ringGap : 0) + (panel.action ? 24 + pillHeight : 0);
        const left = (boardWidth - width) / 2;
        const top = Math.max(hudHeight + gap, boardHeight * (cards ? 0.4 : 0.5) - height / 2);
        context.globalAlpha = ease((time - page.panelSince!) / fadeFor);
        if (panel.mine) drawBoxes(context, [{ x: left - strokes.bold, y: top - strokes.bold, width: width + strokes.bold * 2, height: height + strokes.bold * 2, radius: radii.panel + strokes.bold }], { fill: colours.accent, depth: depths.panel });
        drawBoxes(context, [{ x: left, y: top, width, height, radius: radii.panel }], { fill: colours.popover, depth: depths.panel });
        let y = top + inside;
        const timed = panel.endsAt != null;
        const timer = timed ? timerWidth(context) : 0;
        const whose = panel.slot === undefined ? 0 : markers.card * 3 + gap;
        if (panel.slot !== undefined) drawMarker(context, panel.slot, left + inside + markers.card * 1.5, y + pillHeight / 2, markers.card * 1.5);
        drawText(context, fitText(context, panel.title, width - inside * 2 - timer - gap - whose, sizes.heading, 700), left + inside + whose, y + pillHeight / 2, { size: sizes.heading, weight: 700 });
        if (timed) {
            const box = { x: left + width - inside - timer, y, width: timer, height: pillHeight, radius: radii.pill };
            drawBoxes(context, [box], { depth: null });
            drawTimerIn(context, box, panel.endsAt! - page.now());
        }

        y += pillHeight;
        for (const line of lines) {
            drawText(context, fitText(context, line, width - inside * 2, sizes.body), left + inside, y + panelLine / 2, { size: sizes.body, colour: colours.textSoft });
            y += panelLine;
        }

        y += 24;
        const columnWidth = (width - inside * 2 - gap * (columns - 1)) / columns;
        const cellRight = (right: number, index: number) => right - padding - cellWidths.slice(index + 1, table?.length).reduce((sum, each) => sum + each, 0);
        if (table) {
            table.forEach((title, index) => drawText(context, title, cellRight(left + inside + columnWidth, index), y + header / 2, { size: sizes.label, colour: colours.textFaint, align: "right" }));
            y += header;
        }
        items.forEach((item, index) => {
            const column = Math.floor(index / perColumn);
            const box = { x: left + inside + column * (columnWidth + gap), y: y + (index % perColumn) * (rowHeight + ringGap), width: columnWidth, height: rowHeight };
            const [fill, ink] = states[item.state as string] ?? [colours.line, colours.text];
            context.fillStyle = fill;
            context.beginPath();
            context.roundRect(box.x, box.y, box.width, box.height, radii.inner);
            context.fill();
            if (item.picture) {
                drawPicture(context, pictureOf(item.picture), box.x, box.y, box.width, picture.height, [radii.inner, radii.inner, 0, 0]);
                shade(box, item.message ? `item ${item.id}` : null);
                const textTop = box.y + picture.height;
                drawText(context, item.label, box.x + padding, textTop + 30, { size: sizes.body, weight: 500, colour: ink });
                drawText(context, fitText(context, item.detail ?? "", box.width - padding * 2, sizes.label), box.x + padding, textTop + 62, { size: sizes.label, colour: colours.textSoft });
                if (item.message) page.hits.push({ ...box, message: item.message, key: `item ${item.id}` });
                return;
            }

            shade(box, item.message ? `item ${item.id ?? index}` : null);
            let textLeft = box.x + padding;
            if (Number.isInteger(item.slot)) {
                drawMarker(context, item.slot!, box.x + padding + markers.small, box.y + rowHeight / 2, markers.small);
                textLeft += markers.small * 2 + ringGap;
            }

            if (item.place) {
                drawText(context, item.place, textLeft, box.y + rowHeight / 2, { size: sizes.body, weight: 500, colour: ink });
                textLeft += textWidth(context, "10th", sizes.body, 500) + gap;
            }

            const detailWidth = item.detail ? textWidth(context, item.detail, sizes.label) : 0;
            const labelRight = table ? cellRight(box.x + box.width, 0) - cellWidths[0] - gap : box.x + box.width - padding - detailWidth - gap;
            drawText(context, fitText(context, item.label ?? "", labelRight - textLeft, sizes.body, 500), textLeft, box.y + rowHeight / 2, { size: sizes.body, weight: 500, colour: ink });
            if (item.detail) drawText(context, item.detail, box.x + box.width - padding, box.y + rowHeight / 2, { size: sizes.label, colour: colours.textSoft, align: "right" });
            if (table) (item.cells ?? []).slice(0, table.length).forEach((cell, index) => drawText(context, fitText(context, cell, (cellWidths[index] ?? cellWidths[1]) - gap, sizes.label, index === 2 ? 700 : 500), cellRight(box.x + box.width, index), box.y + rowHeight / 2, { size: sizes.label, weight: index === 2 ? 700 : 500, colour: index === 0 ? colours.textSoft : ink, align: "right" }));
            if (item.message) page.hits.push({ ...box, message: item.message, key: `item ${item.id ?? index}` });
        });

        if (panel.action) {
            const label = panel.action.label ?? "";
            const buttonWidth = Math.max(200, textWidth(context, label, sizes.body, 500) + gap * 4);
            const box = { x: left + width - inside - buttonWidth, y: top + height - inside - pillHeight, width: buttonWidth, height: pillHeight, radius: radii.pill };
            drawBoxes(context, [box], { fill: colours.accent });
            shade(box, "action");
            drawText(context, label, box.x + buttonWidth / 2, box.y + pillHeight / 2, { size: sizes.body, weight: 500, colour: colours.chrome, align: "center" });
            page.hits.push({ ...box, message: panel.action.message, key: "action" });
        }

        context.globalAlpha = 1;
    };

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

    const paces: number[] = [];
    const watchPace = (milliseconds: number, time: number) => {
        paces.push(milliseconds);
        if (paces.length < watched || !sharp.worthIt) return;
        const pace = paces.splice(0).toSorted((one, other) => one - other)[Math.floor(watched * 0.7)];
        if (pace > easyFrame) sharp.easySince = time;
        sharp.slow = pace > slowFrame ? sharp.slow + 1 : 0;
        if (sharp.level && sharp.before < Infinity && pace > sharp.before * 0.9) {
            sharp.level--;
            sharp.worthIt = false;
        } else if (sharp.slow >= slowInARow && sharp.level < sharpness.length - 1) {
            Object.assign(sharp, { level: sharp.level + 1, before: pace, slow: 0 });
        } else {
            sharp.before = Infinity;
            if (!sharp.level || !sharp.retries || time - sharp.easySince < easyFor) return;
            Object.assign(sharp, { level: sharp.level - 1, retries: sharp.retries - 1, easySince: time });
        }
    };

    const refreshes: number[] = [];
    let lastRefresh = 0;
    let waited = 0;
    let frame = requestAnimationFrame(function loop(time) {
        frame = requestAnimationFrame(loop);
        if (time - lastRefresh >= 1) refreshes.push(time - lastRefresh);
        if (refreshes.length > 30) refreshes.shift();
        lastRefresh = time;

        const refresh = refreshes.toSorted((one, other) => one - other)[refreshes.length >> 1] ?? drawEvery;
        if (++waited < Math.max(1, Math.round(drawEvery / refresh))) return;
        waited = 0;
        const milliseconds = time - page.lastFrame;
        page.lastFrame = time;
        page.frames++;
        if (page.paused) paces.length = 0;
        else {
            page.slowestFrame = Math.max(page.slowestFrame, milliseconds);
            watchPace(milliseconds, time);
        }
        page.paused = false;
        page.place();
        steer(milliseconds, time);
        draw();
    });

    page.celebrate = (records) => {
        page.records = records;
        play("perfect");
    };

    page.peek = () => ({ phase: page.view?.phase ?? null, mode: page.control.mode, locked: document.pointerLockElement === canvas, dots: page.dotsCount, others: Object.keys(page.dots).length });

    page.measure = () => {
        const text = `${rate(page.frames, page.countedAt)} Frames A Second (Slowest ${Math.round(page.slowestFrame)}ms)${sharp.level ? ` At ${sharpness[sharp.level] * 100}% Sharpness` : ""}`;
        Object.assign(page, { frames: 0, slowestFrame: 0, countedAt: now() });
        return text;
    };

    page.stop = () => {
        cancelAnimationFrame(frame);
        resizes.disconnect();
        page.control = { mode: "none" };
        document.removeEventListener("visibilitychange", onVisibility);
        document.removeEventListener("keydown", onKey);
        document.removeEventListener("keyup", onKey);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("contextmenu", noMenu);
        if (document.pointerLockElement === canvas) document.exitPointerLock();
        if (document.fullscreenElement === canvas) document.exitFullscreen().catch(() => {});
        canvas.style.cursor = "default";
        music(null);
    };
    return page;
};

const receive = <View extends BoardView, Secret>(page: Page<View, Secret>, message: BoardMessage<Secret>) => {
    if (message.t === "view") {
        page.view = patched(isFields(page.view) ? page.view : {}, message.patch) as unknown as View;
        music(typeof page.view.music === "string" ? page.view.music : null);
        page.secret = message.secret ?? null;
        if (finite(message.snap)) page.snap = message.snap;
    } else if (message.t === "dots" && isPlain(message.dots) && finite(message.now)) {
        page.hear(message.now, message.dots);
        page.dotsCount++;
    } else if (message.t === "effect" && message.effect) page.effect(message.effect);
    else if (message.t === "sound") play(message.name, finite(message.at) ? message.at - page.now() : 0);
};

const guestBoard = <State extends BoardState, View extends BoardView, Secret>({ module, canvas, you, send, nameOf }: GuestOptions<State, View, Secret>): GuestBoard<View, Secret> => {
    const page = pageOf({ canvas, you, module, send, nameOf });
    const counted = { dots: 0, longestWait: 0, lastDots: now(), since: now() };

    const quickest = leastOf();
    let ahead: number | null = null;
    const sync = (hostTime: number) => {
        ahead = -quickest(now() - hostTime);
        page.offset = ahead + page.lag;
    };

    page.place = () => ahead !== null && page.placeAt(now() + ahead - glide);

    return {
        receive: (message) => {
            if (message.t === "dots") return;
            receive(page, message);
            if (message.t === "view" && finite(message.now)) sync(message.now);
        },
        dots: (message) => {
            if (message.t !== "dots" || !isPlain(message.dots) || !finite(message.now)) return;
            receive(page, message);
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
        celebrate: page.celebrate,
        measure: () => {
            const text = `${page.measure()}, ${rate(counted.dots, counted.since)} Dots A Second (Longest Wait ${Math.round(counted.longestWait)}ms)`;
            Object.assign(counted, { dots: 0, longestWait: 0, since: now() });
            return text;
        },
        say: (message) => send(message),
        stop: () => page.stop(),
    };
};

const hostBoard = <State extends BoardState, View extends BoardView, Secret>({ module, canvas, you, players, seed, length, map, skip, only, surprises, lags: startLags, tally, remember, kept, keep, send, over, note, nameOf }: HostOptions<State, View, Secret>): HostBoard => {
    const lags: Lags = {};
    const seen: Lags = { host: hostFrame + glide };
    const setLag = (slot: number, milliseconds: number) => {
        const lag = clamp(milliseconds, 0, mostLag);
        lags[slot] = lag;
        seen[slot] = lag + glide;
    };
    for (const [slot, lag] of Object.entries(startLags)) if (finite(lag)) setLag(Number(slot), lag);
    const trip = () => Math.max(0, (lags[you] ?? 0) - hostFrame);
    const [up, down] = [delayedBy(trip), delayedBy(trip)];

    const startedAt = now();
    let stepped = 0;
    let dropped = 0;
    const clockNow = () => now() - dropped;

    const runners: { [slot: number]: HostRunner | undefined } = {};
    const pointers: { [slot: number]: (Point & Stamped) | undefined } = {};
    let positions: Spots = {};

    let before: { [key: string]: Point | undefined } = {};

    let takenAt: { [key: string]: number } = {};

    const trips = new Map<number, (late: number) => number>();
    const hostTimeOf = (slot: number, stamp: number, time: number) => {
        if (!trips.has(slot)) trips.set(slot, leastOf());
        return stamp + trips.get(slot)!(time - stamp);
    };

    const snaps: { [slot: number]: number | undefined } = {};

    const sentSecrets: { [slot: number]: string | undefined } = {};
    const sentViews: { [slot: number]: Fields | undefined } = {};
    let state = module.start(players, { seed, now: startedAt, length, map, skip, only, surprises, tally, kept });
    let view = module.view(state, startedAt);
    let viewJson = "";
    let shown: Fields = {};
    let keptPhase: unknown;
    let ended = false;
    const ticked = { count: 0, slowest: 0, last: now(), since: now() };
    const slots = () => (view.players ?? players).map((player) => player.slot);

    const bots = new Map<number, Bot>();
    for (const player of players) {
        if (!player.bot) continue;
        bots.set(player.slot, botOf(player.slot, seed, (message) => input(player.slot, message)));
        setLag(player.slot, hostFrame);
    }
    const pages = () => slots().filter((slot) => !bots.has(slot));
    const secretOf = (slot: number, time: number) => module.secret(state, slot, time);
    const page = pageOf({ canvas, you, module, send: (message) => up(() => input(you, message)), nameOf });
    page.offset = hostFrame;
    page.place = () => page.placeAt(clockNow() - trip() - glide);

    const toPage = (slot: number, message: BoardMessage<Secret>, fast = false) => (slot === you ? down(() => void (ended || receive(page, message))) : send(slot, message, fast));

    const toAll = (message: BoardMessage<Secret>, fast = false) => {
        for (const slot of pages()) toPage(slot, message, fast);
    };

    const lateOf = (slot: number, stamp: unknown, time: number) => clamp(finite(stamp) ? time - stamp + hostFrame : 0, lags[slot] ?? 0, mostLag);

    const input = (slot: number, message: unknown) => {
        if (!isFields(message) || JSON.stringify(message).length > 2000) return;
        const time = clockNow();
        const control = module.control(view, secretOf(slot, time), slot, time);
        const stamp = finite(message.at) ? message.at : time;
        if (message.kind === "point") {
            if (control.mode !== "point" || !placed(message) || stamp <= (pointers[slot]?.stamp ?? -Infinity)) return;
            pointers[slot] = { ...keepOut(onBoard(message), pointerSize, control.walls), stamp, at: hostTimeOf(slot, stamp, time) };
        } else if (message.kind === "run") {
            if (control.mode !== "run" || !placed(message)) return;
            const runner = (runners[slot] ??= Object.assign(newRunner(control.at ?? centre), { reportedAt: time, stamp: -Infinity, at: time }));
            if (message.dash === true && !control.frozen) startDash(runner, time, control.dash?.cooldown, dashSlack);
            if (message.snap !== (snaps[slot] ?? 0) || stamp <= runner.stamp) return;
            const pushing = time - runner.pushAt < pushMilliseconds ? (Math.hypot(runner.pushX, runner.pushY) * pushMilliseconds) / 1000 : 0;
            const frozen = control.frozen || (time < runner.stunUntil && !pushing);
            const accepted = accept(runner, onBoard(message), time - runner.reportedAt, { ...fenced(control), frozen, dashing: time < runner.dashUntil, slack: pushing });
            Object.assign(runner, { x: accepted.x, y: accepted.y, reportedAt: time, stamp, at: hostTimeOf(slot, stamp, time) });
            if (apart(accepted, message) > snapDistance) effectTo(slot, { slot, kind: "snap", correction: true, x: accepted.x, y: accepted.y });
        } else if (message.kind === "click") {
            if (control.mode === "point" && placed(message)) state = module.input(state, slot, { kind: "click", ...keepOut(onBoard(message), pointerSize, control.walls), lag: lateOf(slot, message.at, time) } satisfies Click, time);
        } else {
            state = module.input(state, slot, message, time);
        }
    };

    const effectTo = (slot: number, effect: Effect) => {
        if (bots.has(slot)) bots.get(slot)!.effect(effect, clockNow());
        else toPage(slot, { t: "effect", effect });
    };

    const step = (time: number) => {
        ticked.count++;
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
                if (!bots.has(effect.slot!)) toPage(effect.slot!, { t: "sound", name: effect.name, at: effect.at });
            } else if (effect.kind === "sound") toAll({ t: "sound", name: effect.name, at: effect.at });
            else if (Number.isInteger(effect.slot)) {
                const runner = runners[effect.slot];
                if (effect.kind === "snap") {
                    effect.number = snaps[effect.slot] = (snaps[effect.slot] ?? 0) + 1;
                    if (runner) Object.assign(runner, { x: effect.x, y: effect.y, at: time, heading: undefined });
                }
                if (runner && effect.kind === "push") shove(runner, effect.x, effect.y, time);
                if (runner && effect.kind === "stun") runner.stunUntil = effect.until;
                effectTo(effect.slot, effect);
            }
        }

        if (state.effects) state.effects.length = 0;
        view = module.view(state, time);
        if (view.phase !== keptPhase) {
            keptPhase = view.phase;
            const safe = module.keep?.(state);
            if (safe !== undefined) keep?.(safe);
        }
        if (module.over(state)) {
            ended = true;
            over();
        }
    };

    const sendOut = (time: number) => {
        const secrets = new Map<number, string>();
        for (const slot of pages()) secrets.set(slot, JSON.stringify(secretOf(slot, time) ?? null));
        const json = JSON.stringify(view);
        const fresh = json !== viewJson;
        if (fresh) {
            viewJson = json;
            shown = JSON.parse(json);
        }

        const patches = new Map<Fields, Patch>();
        for (const [slot, secret] of secrets) {
            const last = sentViews[slot];
            if (!fresh && last && secret === sentSecrets[slot]) continue;
            const patch = (last && patches.get(last)) ?? patchOf(last ?? {}, shown);
            if (last) patches.set(last, patch);
            sentViews[slot] = shown;
            sentSecrets[slot] = secret;
            toPage(slot, { t: "view", patch, secret: JSON.parse(secret), now: time, snap: snaps[slot] ?? 0 });
        }

        const dots: Spots = Object.fromEntries(Object.entries(positions).map(([key, spot]) => [key, { x: Math.round(spot.x), y: Math.round(spot.y), dashing: spot.dashing, ago: Math.round(time - (takenAt[key] ?? time)) }]));
        toAll({ t: "dots", now: time, dots }, true);
    };

    const beat = () => {
        if (ended) return;
        const wall = now();
        ticked.slowest = Math.max(ticked.slowest, wall - ticked.last);
        ticked.last = wall;
        let due = Math.floor((clockNow() - startedAt) / tickFor) - stepped;
        if (due > catchUp) {
            dropped += (due - catchUp) * tickFor;
            page.offset = hostFrame - dropped;
            due = catchUp;
        }

        if (due <= 0) return;
        for (let left = due; left > 0 && !ended; left--) step(startedAt + ++stepped * tickFor);
        if (!ended) sendOut(startedAt + stepped * tickFor);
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
        away: (slot, away, lost) => (state = module.away(state, slot, away, clockNow(), lost)),
        lag: (slot, milliseconds) => finite(milliseconds) && setLag(slot, milliseconds),
        peek: () => page.peek(),
        seen: () => page.view,
        celebrate: page.celebrate,
        measure: () => {
            const text = `${page.measure()}, ${rate(ticked.count, ticked.since)} Ticks A Second (Slowest ${Math.round(ticked.slowest)}ms)`;
            Object.assign(ticked, { count: 0, slowest: 0, since: now() });
            return text;
        },
        resend: (slot) => {
            delete sentSecrets[slot];
            delete sentViews[slot];
        },
        say: (message) => up(() => input(you, message)),
        stop: () => {
            ended = true;
            stopBeat();
            page.stop();
        },
    };
};

export const createBoard = <State extends BoardState, View extends BoardView, Secret>(options: BoardOptions<State, View, Secret>): Board<View, Secret> => (options.host ? hostBoard(options) : guestBoard(options));

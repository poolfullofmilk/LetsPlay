import { readFileSync } from "node:fs";
import path from "node:path";
import { createBoard } from "../LetsPlay.Desktop/Scripts/Board.ts";
import cursorParty, { winnerFor } from "../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import treasureTrail from "../LetsPlay.Desktop/Scripts/Games/TreasureTrail/TreasureTrail.ts";
import { seeded } from "../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardHeight, pillHeight, pointerSize } from "../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import type { BoardView, GuestBoard, HostBoard } from "../LetsPlay.Desktop/Scripts/Board.ts";
import type { CursorPartyView } from "../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import type { DrawPage, Effect, GameModule, Likes, Point, Positions, Seat } from "../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import type { DotNetReference, LetsPlayApi } from "../LetsPlay.Desktop/Scripts/Party.ts";
import type { Check, FakeContext, Harness } from "./Shared.ts";

const clock = { now: 0, frame: 1000 / 60 };

interface Timer {
    at: number;
    every: number;
    run: () => void;
}

const timers = new Map<number, Timer>();
const failures: string[] = [];
let timerCount = 0;

const later = (milliseconds: number, run: () => void, every = 0): number => {
    timers.set(++timerCount, { at: clock.now + Math.max(0, milliseconds), every, run });
    return timerCount;
};

const cancel = (id: unknown) => {
    timers.delete(Number(id));
};

const settle = () => new Promise<void>((resolve) => setImmediate(resolve));

const advance = async (milliseconds: number) => {
    const until = clock.now + milliseconds;
    for (;;) {
        let nextId = 0;
        let next: Timer | undefined;
        for (const [id, timer] of timers) {
            if (timer.at <= until && (!next || timer.at < next.at)) [nextId, next] = [id, timer];
        }
        if (!next) break;
        clock.now = Math.max(clock.now, next.at);
        if (!next.every) timers.delete(nextId);
        else next.at = next.at + next.every > clock.now ? next.at + next.every : clock.now + next.every;
        try {
            next.run();
        } catch (error) {
            failures.push(error instanceof Error ? (error.stack ?? error.message) : String(error));
        }
        await settle();
    }
    clock.now = until;
};

interface FakeEvent {
    clientX: number;
    clientY: number;
    movementX: number;
    movementY: number;
    button: number;
    buttons: number;
    preventDefault: () => void;
}

type Listener = (event: FakeEvent) => void;

interface FakeCanvas {
    clientWidth: number;
    width: number;
    height: number;
    style: { cursor?: string };
    listeners: Map<string, Listener>;
    getContext: (kind: string) => FakeContext | null;
    getBoundingClientRect: () => { left: number; top: number; width: number; height: number };
    addEventListener: (type: string, listener: Listener) => void;
    removeEventListener: (type: string) => void;
    requestPointerLock: () => Promise<void>;
    requestFullscreen: () => Promise<void>;
}

const canvasOf = new WeakMap<object, FakeCanvas>();
let makeContext: () => FakeContext = () => {
    throw new Error("No Context Yet");
};

const fakeCanvas = (): FakeCanvas => {
    const canvas: FakeCanvas = {
        clientWidth: 1920,
        width: 0,
        height: 0,
        style: {},
        listeners: new Map(),
        getContext: (kind) => {
            if (kind !== "2d") return null;
            const context = makeContext();
            canvasOf.set(context, canvas);
            return context;
        },
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 1920, height: 1080 }),
        addEventListener: (type, listener) => canvas.listeners.set(type, listener),
        removeEventListener: (type) => canvas.listeners.delete(type),
        requestPointerLock: () => Promise.resolve(),
        requestFullscreen: () => Promise.resolve(),
    };
    return canvas;
};

const pointerAt = (canvas: FakeCanvas, kind: string, point: Point, button = 0, buttons = 0) => canvas.listeners.get(kind)?.({ clientX: point.x, clientY: point.y, movementX: 0, movementY: 0, button, buttons, preventDefault: () => {} });

const windowListeners: (() => void)[] = [];

class FakeAudio {
    currentTime = 0;
    destination = {};
    createOscillator() {
        return { type: "sine", frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: (node: unknown) => node, start: () => {}, stop: () => {} };
    }
    createGain() {
        return { gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, setTargetAtTime: () => {} }, connect: (node: unknown) => node, disconnect: () => {} };
    }
}

interface Carried {
    from: FakeConnection;
    label: string;
    data: string;
    at: number;
}

const carried: Carried[] = [];
const linkDelay = 10;

class FakeChannel {
    readyState: RTCDataChannelState = "connecting";
    onopen: (() => void) | null = null;
    onclose: (() => void) | null = null;
    onmessage: ((event: { data: string }) => void) | null = null;
    mirror: FakeChannel | null = null;
    lastArrival = 0;
    connection: FakeConnection;
    label: string;
    unordered: boolean;

    constructor(connection: FakeConnection, label: string, unordered: boolean) {
        this.connection = connection;
        this.label = label;
        this.unordered = unordered;
    }

    send(sent: string) {
        const mirror = this.mirror;
        if (this.readyState !== "open" || !mirror) return;
        const data = this.connection.rewrite(sent);
        carried.push({ from: this.connection, label: this.label, data, at: clock.now });
        const arrival = clock.now + this.connection.delay(this.label, data);
        const at = this.unordered ? arrival : Math.max(arrival, this.lastArrival);
        this.lastArrival = at;
        later(at - clock.now, () => {
            if (mirror.readyState === "open") mirror.onmessage?.({ data });
        });
    }

    close() {
        if (this.readyState === "closed") return;
        this.readyState = "closed";
        this.onclose?.();
        this.mirror?.close();
    }
}

class FakeConnection {
    static made: FakeConnection[] = [];
    connectionState: RTCPeerConnectionState = "new";
    iceConnectionState: RTCIceConnectionState = "new";
    iceGatheringState: RTCIceGatheringState = "complete";
    signalingState: RTCSignalingState = "stable";
    localDescription: RTCSessionDescriptionInit | null = null;
    remoteDescription: RTCSessionDescriptionInit | null = null;
    onicecandidate: ((event: { candidate: null }) => void) | null = null;
    onconnectionstatechange: (() => void) | null = null;
    onnegotiationneeded: (() => void) | null = null;
    ondatachannel: ((event: { channel: FakeChannel }) => void) | null = null;
    channels: FakeChannel[] = [];
    other: FakeConnection | null = null;
    id = FakeConnection.made.push(this);

    delay: (label: string, data: string) => number = () => linkDelay;
    rewrite: (data: string) => string = (data) => data;
    refuse = false;

    createDataChannel(label: string, options?: RTCDataChannelInit) {
        const channel = new FakeChannel(this, label, options?.ordered === false);
        this.channels.push(channel);
        if (this.channels.length === 1) later(0, () => this.onnegotiationneeded?.());
        return channel;
    }

    async setLocalDescription() {
        this.localDescription = { type: this.remoteDescription?.type === "offer" ? "answer" : "offer", sdp: String(this.id) };
        this.pair();
    }

    async setRemoteDescription(description: RTCSessionDescriptionInit) {
        this.remoteDescription = description;
        this.other = FakeConnection.made.find((connection) => String(connection.id) === description.sdp) ?? null;
        this.pair();
    }

    async addIceCandidate() {}

    restartIce() {}

    setConfiguration() {}

    async getStats() {
        return new Map<string, object>([
            ["transport", { type: "transport", selectedCandidatePairId: "pair" }],
            ["pair", { localCandidateId: "local", remoteCandidateId: "remote" }],
            ["local", { candidateType: "host", protocol: "udp" }],
            ["remote", { candidateType: "host" }],
        ]);
    }

    close() {
        if (this.connectionState === "closed") return;
        this.connectionState = "closed";
        for (const channel of this.channels) channel.close();
        const other = this.other;
        if (other?.connectionState === "connected") later(linkDelay, () => other.set("disconnected"));
    }

    set(state: RTCPeerConnectionState) {
        if (this.connectionState === "closed") return;
        this.connectionState = state;
        this.iceConnectionState = state === "connected" ? "connected" : state === "failed" ? "failed" : "checking";
        this.onconnectionstatechange?.();
        if (state !== "connected") for (const channel of this.channels) channel.close();
    }

    pair() {
        const other = this.other;
        if (!other || other.other !== this || !this.localDescription || !this.remoteDescription || !other.localDescription || !other.remoteDescription) return;
        const offerer = this.localDescription.type === "offer" ? this : other;
        const answerer = offerer === this ? other : this;
        if (offerer.refuse || answerer.refuse) {
            later(1000, () => [offerer, answerer].forEach((connection) => connection.set("failed")));
            return;
        }
        later(50, () => {
            if (offerer.connectionState === "closed" || answerer.connectionState === "closed") return;
            offerer.set("connected");
            answerer.set("connected");
            for (const channel of offerer.channels) {
                const mirror = new FakeChannel(answerer, channel.label, channel.unordered);
                answerer.channels.push(mirror);
                channel.mirror = mirror;
                mirror.mirror = channel;
                answerer.ondatachannel?.({ channel: mirror });
            }
            later(0, () => {
                for (const channel of [...offerer.channels, ...answerer.channels]) {
                    if (channel.readyState !== "connecting") continue;
                    channel.readyState = "open";
                    channel.onopen?.();
                }
            });
        });
    }
}

const saved = { setTimeout, clearTimeout, setInterval, clearInterval, performance: Object.getOwnPropertyDescriptor(globalThis, "performance") };

const install = (harness: Harness) => {
    makeContext = harness.fakeContext;
    Object.defineProperty(globalThis, "performance", { value: { now: () => clock.now }, configurable: true, writable: true });
    Object.assign(globalThis, {
        window: globalThis,
        setTimeout: (run: (...values: unknown[]) => void, milliseconds = 0, ...values: unknown[]) => later(milliseconds, () => run(...values)),
        clearTimeout: cancel,
        setInterval: (run: () => void, milliseconds = 0) => later(milliseconds, run, Math.max(1, milliseconds)),
        clearInterval: cancel,
        requestAnimationFrame: (run: (time: number) => void) => later((Math.floor(clock.now / clock.frame + 1e-6) + 1) * clock.frame - clock.now, () => run(clock.now)),
        cancelAnimationFrame: cancel,
        devicePixelRatio: 1,
        screen: { width: 1920, height: 1080 },
        addEventListener: (type: string, listener: () => void) => windowListeners.push(listener),
        AudioContext: FakeAudio,
        Image: class {
            complete = true;
            naturalWidth = 1280;
        },
        RTCPeerConnection: FakeConnection,
        ResizeObserver: class {
            observe() {}
            disconnect() {}
        },
        HTMLCanvasElement: class {
            requestPointerLock() {}
        },
        document: {
            pointerLockElement: null,
            fullscreenElement: null,
            addEventListener: () => {},
            removeEventListener: () => {},
            exitPointerLock: () => {},
            exitFullscreen: () => Promise.resolve(),
            getElementById: () => fakeCanvas(),
            createElement: () => fakeCanvas(),
        },
    });
};

const uninstall = () => {
    Object.assign(globalThis, { setTimeout: saved.setTimeout, clearTimeout: saved.clearTimeout, setInterval: saved.setInterval, clearInterval: saved.clearInterval });
    if (saved.performance) Object.defineProperty(globalThis, "performance", saved.performance);
};

const reset = () => {
    timers.clear();
    carried.length = 0;
    windowListeners.length = 0;
};

const drawnCanvases = new Map<number, FakeCanvas>();
const drawnViews = new Map<number, unknown>();
let drawnSpots: Positions = {};

const recordCanvas = <State extends { effects: Effect[] }, View, Secret>(module: GameModule<State, View, Secret>) => {
    const draw = module.draw;
    module.draw = (context, view, secret, page) => {
        const canvas = canvasOf.get(context);
        if (canvas && page.you !== undefined) drawnCanvases.set(page.you, canvas);
        if (page.you !== undefined) drawnViews.set(page.you, view);
        if (page.you === 0) drawnSpots = page.positions ?? {};
        draw(context, view, secret, page);
    };
};

const botsFor = (canvases: Map<number, FakeCanvas>) => {
    let step = 0;
    return later(
        50,
        () => {
            step++;
            for (const [slot, canvas] of canvases) {
                const angle = step / 20 + slot;
                const point = { x: 960 + Math.cos(angle) * (300 + slot * 40), y: 600 + Math.sin(angle * 1.3) * 300 };
                pointerAt(canvas, "pointermove", point);
                if (step % 10 === slot % 10) pointerAt(canvas, "pointerdown", point);
            }
            if (step % 40 === 0) for (const listener of windowListeners) listener();
        },
        50,
    );
};

interface Sent {
    slot: number;
    fast: boolean;
    json: string;
    at: number;
}

const wire = <State extends { effects: Effect[] }, View extends BoardView, Secret>(module: GameModule<State, View, Secret>, players: Seat[], delayOf: (slot: number, fast: boolean) => number, carryDots = true) => {
    const guests = new Map<number, GuestBoard<View, Secret>>();
    const canvases = new Map<number, FakeCanvas>([[0, fakeCanvas()]]);
    const sent: Sent[] = [];
    const lanes = new Map<string, number>();
    const names = new Map(players.map((player) => [player.slot, player.name]));
    const deliver = (lane: string, delay: number, ordered: boolean, run: () => void) => {
        const at = ordered ? Math.max(clock.now + delay, lanes.get(lane) ?? 0) : clock.now + delay;
        lanes.set(lane, at);
        later(at - clock.now, run);
    };
    const asCanvas = (canvas: FakeCanvas) => canvas as unknown as HTMLCanvasElement;
    const host = createBoard({
        host: true,
        module,
        canvas: asCanvas(canvases.get(0)!),
        you: 0,
        players,
        seed: 7,
        lags: {},
        send: (slot, message, fast = false) => {
            if (fast && !carryDots) return;
            const json = JSON.stringify(message);
            sent.push({ slot, fast, json, at: clock.now });
            deliver(`to ${slot}`, delayOf(slot, fast), !fast, () => {
                const guest = guests.get(slot);
                if (fast) guest?.dots(JSON.parse(json));
                else guest?.receive(JSON.parse(json));
            });
        },
        over: () => {},
        note: () => {},
        nameOf: (slot) => names.get(slot),
    }) as HostBoard;
    for (const { slot } of players) {
        if (slot === 0) continue;
        const canvas = fakeCanvas();
        canvases.set(slot, canvas);
        const send = (message: unknown, fast = false) => {
            const json = JSON.stringify(message);
            deliver(`from ${slot}`, delayOf(slot, fast), !fast, () => host.input(slot, JSON.parse(json)));
        };
        guests.set(slot, createBoard({ host: false, module, canvas: asCanvas(canvas), you: slot, send, nameOf: (named) => names.get(named) }) as GuestBoard<View, Secret>);
    }
    const stop = () => {
        host.stop();
        for (const guest of guests.values()) guest.stop();
        reset();
    };
    return { host, guests, canvases, sent, stop };
};

interface ProbeState {
    effects: Effect[];
    ticks: { at: number; now: number }[];
}

const probeOf = (onDraw: (page: DrawPage) => void): GameModule<ProbeState, { phase: string }, null> => ({
    id: "probe",
    title: "Probe",
    fewest: 2,
    most: 8,
    start: () => ({ effects: [], ticks: [] }),
    input: (state) => state,
    tick: (state, now) => {
        state.ticks.push({ at: clock.now, now });
        return state;
    },
    view: () => ({ phase: "play" }),
    secret: () => null,
    control: () => ({ mode: "none" }),
    panel: () => null,
    draw: (context, view, secret, page) => onDraw(page),
    join: (state) => state,
    leave: (state) => state,
    away: (state) => state,
    over: () => false,
});

const pair: Seat[] = [
    { slot: 0, name: "Host" },
    { slot: 2, name: "Watcher" },
];

const glideChecks = async (check: Check) => {
    const drawn: Point[] = [];
    const base = clock.now;
    const probe = probeOf((page) => {
        const spot = page.positions?.[1];
        if (page.you === 2 && spot && clock.now > base + 1500) drawn.push({ x: spot.x, y: spot.y });
    });
    const wired = wire(probe, pair, () => 20, false);
    const watcher = wired.guests.get(2)!;
    const jitter = seeded(11);
    for (let sentAt = 0; sentAt < 4000; sentAt += 1000 / 60) {
        const x = 200 + Math.abs((((900 * sentAt) / 1000 + 1400) % 2800) - 1400);
        const hostTime = base + sentAt;
        later(sentAt + 20 + jitter() * 40, () => watcher.dots({ t: "dots", now: hostTime, dots: { 1: { x, y: 500 } } }));
    }
    await advance(4000);
    wired.stop();
    const steps = drawn.slice(1).map((spot, index) => Math.abs(spot.x - drawn[index].x));
    const largest = Math.max(...steps);
    check("other runners glide, no step between frames over 30 px with 0 to 40 ms of jitter", largest <= 30, `${largest.toFixed(1)} px at most, ${(900 / 60).toFixed(0)} px a frame is even`);
};

const setDownChecks = async (check: Check) => {
    const drawn: { x: number; at: number }[] = [];
    const base = clock.now;
    const probe = probeOf((page) => {
        const spot = page.positions?.[1];
        if (page.you === 2 && spot) drawn.push({ x: spot.x, at: clock.now - base });
    });
    const wired = wire(probe, pair, () => 10, false);
    const watcher = wired.guests.get(2)!;
    for (let sentAt = 0; sentAt < 2000; sentAt += 1000 / 60) later(sentAt + (sentAt > 980 && sentAt < 990 ? 40 : 10), () => watcher.dots({ t: "dots", now: base + sentAt, dots: { 1: { x: sentAt < 999 ? 200 : 900, y: 500 } } }));
    await advance(2000);
    wired.stop();
    const there = drawn.findIndex(({ x }) => x > 200);
    check("a player set down elsewhere stands there with the next picture, and nothing late takes them back", drawn[there].at < 1030 && drawn.slice(there).every(({ x }) => x === 900), `after ${Math.round(drawn[there].at - 1000)} ms`);
};

const smoothChecks = async (check: Check) => {
    const drawn = new Map<number, number[]>([
        [0, []],
        [2, []],
    ]);
    const base = clock.now;
    const probe = probeOf((page) => {
        const spot = page.positions?.[1];
        if (page.you !== undefined && spot && clock.now > base + 1500) drawn.get(page.you)?.push(spot.x);
    });
    probe.control = () => ({ mode: "run", at: { x: 200, y: 500 } });
    const trio: Seat[] = [...pair, { slot: 1, name: "Runner" }];
    const jitter = seeded(5);
    const wired = wire(probe, trio, () => 10 + jitter() * 10);
    const runner = wired.canvases.get(1)!;
    for (let leg = 0; leg < 3; leg++) later(leg * 2000, () => pointerAt(runner, "pointermove", { x: leg % 2 ? 200 : 1700, y: 500 }));
    await advance(6000);
    wired.stop();
    const largest = (slot: number) => {
        const xs = drawn.get(slot)!;
        return Math.max(...xs.slice(1).map((x, index) => Math.abs(x - xs[index])));
    };
    check("a friend's runner moves evenly on the host and another friend, no step over 20 px", largest(0) <= 20 && largest(2) <= 20, `${largest(0).toFixed(1)} and ${largest(2).toFixed(1)} px at most, 15 px a frame is even`);
};

const paceChecks = async (check: Check) => {
    const rates: string[] = [];
    let even = true;
    for (const hertz of [60, 144, 240, 360, 480]) {
        clock.frame = 1000 / hertz;
        const drawnAt: number[] = [];
        const wired = wire(probeOf((page) => page.you === 2 && drawnAt.push(clock.now)), pair, () => 10);
        await advance(1000);
        wired.stop();
        const gaps = drawnAt.slice(10).map((at, index) => at - drawnAt[index + 9]);
        even &&= Math.max(...gaps) - Math.min(...gaps) < 0.5;
        rates.push(`${hertz} Hz ${Math.round(1000 / gaps[0])}`);
    }
    clock.frame = 1000 / 60;
    check("every screen draws evenly, each refresh up to 360 Hz, every second one above", even && rates.join() === "60 Hz 60,144 Hz 144,240 Hz 240,360 Hz 360,480 Hz 240", rates.join(", "));
};

const clockChecks = async (check: Check) => {
    const offsets: number[] = [];
    const base = clock.now;
    const probe = probeOf((page) => {
        if (page.you === 2) offsets.push(page.now - clock.now);
    });
    const wired = wire(probe, pair, () => 10, false);
    const watcher = wired.guests.get(2)!;
    for (let sentAt = 0; sentAt < 4000; sentAt += 1000 / 60) {
        const hostTime = base + sentAt;
        const slow = Math.abs(sentAt - 2000) < 8;
        later(sentAt + (slow ? 300 : 10), () => watcher.dots({ t: "dots", now: hostTime, dots: {} }));
    }
    await advance(1900);
    const before = offsets.at(-1)!;
    offsets.length = 0;
    await advance(2100);
    wired.stop();
    const moved = Math.max(...offsets.map((offset) => Math.abs(offset - before)));
    check("one slow packet moves the page clock by nothing", moved < 1, `moved ${moved.toFixed(1)} ms`);
};

const roadChecks = async (check: Check) => {
    const clocks: number[] = [];
    const base = clock.now;
    const probe = probeOf((page) => page.you === 2 && clock.now > base + 3000 && clocks.push(page.now));
    const wired = wire(probe, pair, () => ((clock.now - base) % 10000 < 5000 ? 20 : 130));
    await advance(26000);
    wired.stop();
    const steps = clocks.slice(1).map((now, index) => now - clocks[index]);
    check("a ping that changes between 20 and 130 ms bends the page clock by a tenth at most and never turns it back", Math.min(...steps) > 14.9 && Math.max(...steps) < 18.4, `${Math.min(...steps).toFixed(1)} to ${Math.max(...steps).toFixed(1)} ms a frame`);
};

const hitchChecks = async (check: Check) => {
    const shown: number[] = [];
    const probe = probeOf((page) => page.you === 0 && shown.push(page.now));
    const ticks: ProbeState["ticks"] = [];
    probe.start = () => ({ effects: [], ticks });
    const wired = wire(probe, pair, () => 10);
    await advance(1000);
    clock.now += 300;
    await advance(500);
    wired.stop();
    const spacing = ticks.slice(1).map((tick, index) => tick.now - ticks[index].now);
    const even = spacing.every((gap) => Math.abs(gap - 1000 / 60) < 0.01);
    const bursts = new Map<number, number>();
    for (const tick of ticks) bursts.set(tick.at, (bursts.get(tick.at) ?? 0) + 1);
    const burst = Math.max(...bursts.values());
    check("the host steps a fixed 1000 / 60 ms", even, `gaps ${Math.min(...spacing).toFixed(1)} to ${Math.max(...spacing).toFixed(1)} ms`);
    check("a hitch catches up 5 ticks at most", burst >= 2 && burst <= 5, `${burst} at once`);
    const back = Math.max(...shown.slice(1).map((now, index) => shown[index] - now));
    check("a hitch never turns the host's own picture back", back <= 0, `${back.toFixed(1)} ms back at most`);
};

const heldUpChecks = async (check: Check) => {
    const seen: number[] = [];
    const probe = probeOf(() => {});
    probe.control = () => ({ mode: "point" });
    probe.input = (state, slot, message, now) => {
        if (slot === 1 && message.kind === "click") seen.push(now - Number(message.lag));
        return state;
    };
    let delay = 20;
    const wired = wire(probe, [{ slot: 0, name: "Host" }, { slot: 1, name: "Amy" }], () => delay);
    wired.host.lag(1, 36);
    wired.guests.get(1)!.lag(1, 36);
    await advance(1000);
    const made: number[] = [];
    for (const each of [20, 110, 400, 20]) {
        delay = each;
        made.push(clock.now);
        pointerAt(wired.canvases.get(1)!, "pointerdown", { x: 900, y: 500 });
        delay = 20;
        await advance(1000);
    }
    wired.stop();
    const off = seen.map((at, index) => Math.round(at - made[index]));
    check("a click held up on its way counts from when it was made, 150 ms back at most", off.length === 4 && Math.max(off[0], off[1], off[3]) - Math.min(off[0], off[1], off[3]) <= 20 && off[2] >= 230, off.join(", "));
};

const levelChecks = async (check: Check) => {
    const trip = 40;
    const reactFor = 200;
    const shown = new Map<number, number>();
    const clicked = new Map<number, number>();
    const moved = new Map<number, number>();
    const probe = probeOf((page) => {
        if (page.you !== undefined && page.you !== 1 && (page.positions?.[1]?.x ?? 0) > 1000 && !shown.has(page.you)) shown.set(page.you, clock.now);
    });
    let mode: "run" | "point" = "run";
    probe.control = () => ({ mode, at: { x: 900, y: 500 } });
    probe.tick = (state, now, positions) => {
        for (const slot of [0, 2]) if ((positions?.[slot]?.x ?? 900) < 880 && !moved.has(slot)) moved.set(slot, clock.now);
        return state;
    };
    probe.input = (state, slot, message, now) => {
        if (message.kind === "click") clicked.set(slot, now - Number(message.lag));
        return state;
    };
    const trio: Seat[] = [{ slot: 0, name: "Host" }, { slot: 1, name: "Amy" }, { slot: 2, name: "Ben" }];
    const reactions = async (kind: "run" | "point") => {
        mode = kind;
        shown.clear();
        const wired = wire(probe, trio, () => trip);
        for (const slot of [0, 1, 2]) wired.host.lag(slot, trip + 16);
        for (const slot of [1, 2]) wired.guests.get(slot)!.lag(slot, trip + 16);
        await advance(1500);
        pointerAt(wired.canvases.get(1)!, "pointermove", { x: 1500, y: 500 });
        await advance(700);
        for (const slot of [0, 2]) later(shown.get(slot)! + 700 + reactFor - clock.now, () => pointerAt(wired.canvases.get(slot)!, kind === "run" ? "pointermove" : "pointerdown", { x: 300, y: 500 }));
        await advance(1000);
        wired.stop();
        return Math.abs(shown.get(0)! - shown.get(2)!);
    };
    const apartBy = (times: Map<number, number>) => Math.abs((times.get(0) ?? -Infinity) - (times.get(2) ?? Infinity));
    const gaps = [await reactions("run"), apartBy(moved), await reactions("point"), apartBy(clicked)];
    check("the host sees a friend no sooner than another friend does, and neither's answer lands first", gaps.every((gap) => gap <= 1000 / 60 + 1), gaps.map((gap) => `${gap.toFixed(1)} ms`).join(", "));
};

const snapChecks = async (check: Check) => {
    const counts: string[] = [];
    const trips = 3;
    for (const delay of [0, 20, 50, 80]) {
        const probe = probeOf(() => {});
        let snaps = 0;
        probe.control = () => ({ mode: "run", at: { x: 900, y: 500 } });
        probe.tick = (state, now, positions) => {
            if ((positions?.[1]?.x ?? 0) > 1000) {
                snaps++;
                state.effects.push({ slot: 1, kind: "snap", x: 900, y: 500 });
            }
            return state;
        };
        const wired = wire(probe, [{ slot: 0, name: "Host" }, { slot: 1, name: "Amy" }], () => delay);
        const canvas = wired.canvases.get(1)!;
        await advance(500);
        for (let trip = 0; trip < trips; trip++) {
            pointerAt(canvas, "pointermove", { x: 1500, y: 500 });
            await advance(1500);
        }
        counts.push(`${delay} ms: ${snaps}`);
        wired.stop();
    }
    check("one snap a trip at 0, 20, 50 and 80 ms one way", counts.every((count) => count.endsWith(`: ${trips}`)), counts.join(", "));
};

const dragChecks = async (check: Check) => {
    const heard: string[] = [];
    const drawn: string[] = [];
    const probe = probeOf(({ you, clickedOn }) => {
        const spot = clickedOn && `${clickedOn.x} ${clickedOn.y}`;
        if (you === 1 && spot && spot !== drawn.at(-1)) drawn.push(spot);
    });
    probe.control = () => ({ mode: "point", drag: 80 });
    probe.input = (state, slot, message) => {
        if (slot === 1 && message.kind === "click") heard.push(`${message.x} ${message.y}`);
        return state;
    };
    const wired = wire(probe, [{ slot: 0, name: "Host" }, { slot: 1, name: "Amy" }], () => 20);
    const canvas = wired.canvases.get(1)!;
    await advance(300);
    const strokes: Point[][] = [[{ x: 500, y: 500 }, { x: 530, y: 510 }, { x: 545, y: 505 }, { x: 700, y: 505 }], [{ x: 900, y: 500 }], [{ x: 300, y: 300 }, { x: 310, y: 200 }]];
    for (const [start, ...way] of strokes) {
        pointerAt(canvas, "pointermove", start);
        pointerAt(canvas, "pointerdown", start);
        for (const point of way) {
            pointerAt(canvas, "pointermove", point, 0, 1);
            if (start.x > 300) await advance(50);
        }
        await advance(50);
    }
    await advance(200);
    wired.stop();
    const wanted = "500 500, 580 500, 900 500, 300 300, 300 220";
    check("a drag past half a step is one more click a step further, drawn after the press, a let go button is none", heard.join(", ") === wanted && drawn.join(", ") === wanted, `${heard.join(", ")}; ${drawn.join(", ")}`);
};

const wallChecks = async (check: Check) => {
    const lamp = { x: 960, y: 540, radius: 162 };
    const seen: { drawn?: Point; judged?: Point; clicked?: Point } = {};
    const probe = probeOf((page) => {
        const own = page.positions?.[1];
        if (page.you === 1 && own) seen.drawn = { x: own.x, y: own.y };
    });
    probe.control = () => ({ mode: "point", walls: [lamp] });
    probe.tick = (state, now, positions) => {
        const spot = positions?.[1];
        if (spot) seen.judged = { x: spot.x, y: spot.y };
        return state;
    };
    probe.input = (state, slot, message) => {
        if (slot === 1 && message.kind === "click" && typeof message.x === "number" && typeof message.y === "number") seen.clicked = { x: message.x, y: message.y };
        return state;
    };
    const wired = wire(probe, [{ slot: 0, name: "Host" }, { slot: 1, name: "Amy" }], () => 20);
    const canvas = wired.canvases.get(1)!;
    await advance(300);
    pointerAt(canvas, "pointermove", { x: 960, y: 570 });
    await advance(300);
    pointerAt(canvas, "pointerdown", { x: 960, y: 570 });
    await advance(300);
    wired.stop();
    const gapOf = (point?: Point) => (point ? Math.hypot(point.x - lamp.x, point.y - lamp.y) - lamp.radius - pointerSize : NaN);
    check("a pointer inside a wall is drawn and judged on its edge, a click there still counts", [seen.drawn, seen.judged, seen.clicked].every((point) => Math.abs(gapOf(point)) < 1.5), [seen.drawn, seen.judged, seen.clicked].map((point) => gapOf(point).toFixed(1)).join(", "));
};

interface ShownLobby {
    phase: string;
    hostSlot: number;
    length: string;
    map: string;
    you: number;
    players: { slot: number; name: string; bot: boolean; shape: number; colour: number; ready: boolean; watching: boolean; reconnecting: boolean; ping: number | null }[];
}

interface PartyPage {
    name: string;
    installId: string;
    api: LetsPlayApi;
    dotnet: DotNetReference;
    notes: string[];
    shown: ShownLobby | null;
    lost: string | null;
    waits: { key: string; leads: boolean }[];
    took: boolean;
    votes: string[];
}

const relay = new Map<number, { host: PartyPage; friend: PartyPage }>();
const ice = JSON.stringify({ iceServers: [] });
let opened = 0;
let linked = 0;

const meet = (page: PartyPage) => {
    for (const { key, leads } of page.waits) {
        const other = [...pages].find((each) => each !== page && each.waits.some((wait) => wait.key === key && wait.leads !== leads));
        if (!other) continue;
        const [host, friend] = leads ? [page, other] : [other, page];
        for (const side of [page, other]) {
            if (!side.took) side.api.takeOver(side === host);
            side.took = true;
            side.waits = side.waits.filter((wait) => wait.key !== key);
        }
        linkUp(host, friend);
    }
};

const pages = new Set<PartyPage>();

const openPage = async (name: string, installId: string = crypto.randomUUID()): Promise<PartyPage> => {
    await import(`../LetsPlay.Desktop/Scripts/Party.ts?page=${++opened}`);
    const page: PartyPage = { name, installId, api: window.letsPlay, notes: [], shown: null, lost: null, waits: [], took: false, votes: [], dotnet: { invokeMethodAsync: async () => null } };
    page.dotnet = {
        invokeMethodAsync: async (method, ...values) => {
            const [first, second] = values;
            if (method === "Note") page.notes.push(String(first));
            else if (method === "Show") page.shown = JSON.parse(String(first));
            else if (method === "Lost") page.lost = String(first);
            else if (method === "Like") page.votes.push(values.join());
            else if (method === "Drop") relay.delete(Number(first));
            else if (method === "Stay") page.waits = [];
            else if (method === "HandOver") {
                const leads = first === page.shown?.you;
                Object.assign(page, { took: false, waits: (second as string[]).map((key) => ({ key, leads })) });
                if (leads && values[2]) {
                    page.took = true;
                    page.api.takeOver(true);
                }
                later(300, () => meet(page));
            }
            else if (method === "Signal") {
                const made = /"sdp":"(\d+)"/.exec(String(second));
                if (made) owners.set(Number(made[1]), page);
                const link = relay.get(Number(first));
                const other = link && (link.host === page ? link.friend : link.host);
                if (other) later(30, () => other.api.signal(Number(first), String(second)));
            }
            return null;
        },
    };
    pages.add(page);
    return page;
};

const startPage = (page: PartyPage, isHost: boolean) => page.api.start(page.dotnet, isHost, page.name, "1.0.2", page.installId);

const owners = new Map<number, PartyPage>();

const linkUp = (host: PartyPage, friend: PartyPage) => {
    const id = ++linked;
    relay.set(id, { host, friend });
    host.api.link(id, ice);
    friend.api.link(id, ice);
    const [hostSide, friendSide] = FakeConnection.made.slice(-2);
    return { id, hostSide, friendSide };
};

const seatOf = (host: PartyPage, name: string) => host.shown?.players.find((player) => player.name === name);

const partyChecks = async (check: Check) => {
    recordCanvas(cursorParty);
    const host = await openPage("Host");
    startPage(host, true);
    await advance(200);
    const amy = await openPage("Amy");
    startPage(amy, false);
    const amyLink = linkUp(host, amy);
    let pongs = 0;
    amyLink.friendSide.delay = (label, data) => (data.includes('"t":"pong"') && ++pongs === 3 ? 310 : linkDelay);
    await advance(2000);
    check("a friend is seated", seatOf(host, "Amy")?.slot === 1, JSON.stringify(host.shown?.players.map((player) => player.name)));

    const ben = await openPage("Ben");
    startPage(ben, false);
    linkUp(host, ben).hostSide.refuse = true;
    await advance(25000);
    const benSeat = seatOf(host, "Ben");
    check("a link that never connects is tried once more", benSeat !== undefined, host.notes.filter((note) => note.includes("Ben")).join("; "));

    const lags = carried.filter((entry) => entry.from === amyLink.hostSide && entry.data.includes('"t":"ping"')).map((entry) => Number(JSON.parse(entry.data).lag));
    const settled = lags.filter((lag) => lag > 0);
    check("a single 300 ms ping among 20 ms ones changes lag by nothing", settled.length > 5 && Math.max(...settled) - Math.min(...settled) < 1, settled.map((lag) => lag.toFixed(0)).join(", "));

    const otherAmy = await openPage("Amy");
    startPage(otherAmy, false);
    linkUp(host, otherAmy);
    await advance(2000);
    const names = host.shown?.players.map((player) => player.name) ?? [];
    check("a second player of the same name shows as Amy 2", names.includes("Amy") && names.includes("Amy 2"), names.join(", "));

    amy.api.look(5, null);
    await advance(300);
    ben.api.look(5, null);
    await advance(300);
    ben.api.look(null, 7);
    await advance(300);
    ben.api.look(null, 1);
    await advance(300);
    const looked = [host, amy, ben, otherAmy].every((page) => seatOf(page, "Amy")?.shape === 5 && seatOf(page, "Amy")?.colour === 1 && seatOf(page, "Ben")?.shape === 2 && seatOf(page, "Ben")?.colour === 7);
    check("a free shape and a free colour are claimed on every page, taken ones are refused", looked, JSON.stringify(host.shown?.players.map((player) => [player.name, player.shape, player.colour])));

    for (const page of [host, amy, ben, otherAmy]) page.api.ready(true);
    await advance(500);
    amy.api.length("20");
    await advance(300);
    const onlyHost = host.shown?.length === "10" && host.shown.players.every((player) => player.ready);
    host.api.length("20");
    await advance(500);
    const pages = [host, amy, ben, otherAmy];
    check("only the host sets the length, which resets Ready on every page", onlyHost && pages.every((page) => page.shown?.length === "20" && page.shown.phase === "lobby" && page.shown.players.every((player) => !player.ready)), JSON.stringify(pages.map((page) => [page.shown?.length, page.shown?.players.map((player) => player.ready)])));

    for (const page of pages) page.api.ready(true);
    await advance(5000);
    check("the game starts on every page", pages.every((page) => page.shown?.phase === "game"));
    check("every page plays the long party", [0, 1, 2].every((slot) => (drawnViews.get(slot) as { total?: number } | undefined)?.total === 20), [0, 1, 2].map((slot) => (drawnViews.get(slot) as { total?: number } | undefined)?.total).join());
    const bots = botsFor(drawnCanvases);

    const cleo = await openPage("Cleo");
    startPage(cleo, false);
    const cleoLink = linkUp(host, cleo);
    await advance(3000);
    const firstView = carried.find((entry) => entry.from === cleoLink.hostSide && entry.data.includes('"t":"view"'));
    check("a late joiner gets view and secret in one message", Boolean(firstView?.data.includes('"secret"') && firstView.data.includes('"players"')), firstView ? `${firstView.data.length} bytes` : "no view");

    const benBefore = seatOf(host, "Ben");
    killFriend(ben);
    await advance(3000);
    const playersBefore = host.shown?.players.length;
    startPage(ben, false);
    linkUp(host, ben);
    await advance(3000);
    const benAfter = seatOf(host, "Ben");
    check("a friend back keeps their seat", benAfter?.slot === benBefore?.slot && host.shown?.players.length === playersBefore && !benAfter?.reconnecting, `slot ${benBefore?.slot} then ${benAfter?.slot}, ${host.notes.filter((note) => note.includes("Ben")).at(-1)}`);

    ben.api.stop();
    await advance(2000);
    const without = seatOf(host, "Ben") === undefined;
    startPage(ben, false);
    linkUp(host, ben);
    await advance(3000);
    const again = seatOf(host, "Ben");
    check("a friend who left gets their own seat and look back", without && again?.slot === benBefore?.slot && again?.shape === benBefore?.shape && again?.colour === benBefore?.colour, JSON.stringify([benBefore, again]));

    const ghost = linkUp(host, await openPage("Eve")).id;
    Object.assign(crypto.subtle, { importKey: async () => ({}), verify: async (...[, , signature]: [unknown, unknown, Uint8Array]) => signature.length === 5 });
    amy.api.force("log", btoa("no"));
    otherAmy.api.force("log", btoa("owner"));
    await advance(60000);
    check("a friend whose app died before it was seated gives its place back", !relay.has(ghost), host.notes.filter((note) => note.includes("Joining Friend")).join("; "));
    const followed = (page: PartyPage) => page.notes.filter((note) => note.startsWith("The Host: "));
    const refused = host.notes.includes("Refused A Forced Log By Amy") && [amy, ben, cleo].every((page) => !followed(page).length);
    const missed = host.notes.filter((note) => !followed(otherAmy).some((other) => other.endsWith(note)));
    check("the host's whole log, from before too, goes to the proven owner alone", refused && followed(otherAmy).length >= host.notes.length && !missed.length, `${missed.length} missed of ${host.notes.length}, ${followed(otherAmy)[0]}`);
    check("every friend's frame rate is in the host's log", ["Amy", "Amy 2", "Ben", "Cleo"].every((name) => host.notes.some((note) => note.startsWith(`${name}: `) && note.includes("Frames A Second"))), host.notes.slice(-6).join("; "));

    const dan = await openPage("Dan");
    startPage(dan, false);
    linkUp(host, dan).friendSide.rewrite = (data) => data.replace(/"protocol":\d+/, '"protocol":1');
    await advance(3000);
    check("a friend of another version is told so", dan.lost === "mismatch", `${dan.lost}, ${host.notes.filter((note) => note.includes("Dan")).join("; ")}`);

    cancel(bots);
    for (const page of [cleo, otherAmy, ben, amy, host, dan]) page.api.stop();
    await advance(1000);
    reset();
    if (process.argv.includes("notes")) console.log(host.notes.join("\n"));
};

const handOverChecks = async (check: Check) => {
    drawnCanvases.clear();
    drawnViews.clear();
    const names = ["Sam", "Amy", "Ben", "Cleo"];
    const party: PartyPage[] = [];
    const begin = cursorParty.start;
    let weighed: Likes | undefined;
    cursorParty.start = (players, options) => {
        weighed = options.likes;
        return begin(players, options);
    };
    for (const name of names) {
        const page = await openPage(name);
        party.push(page);
        page.api.likes({ miniGolf: [party.length, 0] }, {});
        startPage(page, name === "Sam");
        if (name !== "Sam") linkUp(party[0], page);
        await advance(1500);
    }
    const [sam, amy, ben, cleo] = party;
    const viewOf = (page: PartyPage) => drawnViews.get(page.shown!.you) as CursorPartyView;
    const scores = (view: CursorPartyView) => view.players.map((player) => `${player.name} ${player.score}`).join();
    const until = async (done: () => boolean, most = 240000) => {
        for (let waited = 0; waited < most && !done(); waited += 250) await advance(250);
        return done();
    };
    sam.api.choose("treasureTrail");
    sam.api.map("frostPeak");
    sam.api.choose("cursorParty");
    for (const page of party) page.api.ready(true);
    await advance(6000);
    const bots = botsFor(drawnCanvases);
    const friends = [amy, ben, cleo];
    const hostOf = (page: PartyPage) => page.shown?.players.find((player) => player.slot === page.shown?.hostSlot)?.name;
    const agreed = (group: PartyPage[]) => new Set(group.map(hostOf)).size === 1 && group.every((page) => page.lost === null && page.shown!.players.every((player) => !player.reconnecting));

    await until(() => viewOf(sam)?.played.length === 1);
    const blipped = FakeConnection.made.filter((connection) => connection.connectionState === "connected" && owners.get(connection.id) === ben);
    for (const connection of blipped) connection.set("disconnected");
    await advance(12000);
    const alone = sam.shown!.hostSlot === 0 && amy.shown!.hostSlot === 0 && ben.waits.length > 0 && ben.lost === null;
    startPage(ben, false);
    ben.waits = [];
    linkUp(sam, ben);
    await advance(3000);
    check("a friend who alone lost the host waits for them and splits nothing", alone && agreed(party) && ben.shown!.hostSlot === 0, `${party.map(hostOf).join()}`);

    await until(() => viewOf(sam).phase === "play");
    const stateOf = (view: CursorPartyView) => [view.total, view.played.length, scores(view), friends.map((page) => page.shown!.you), friends.map((page) => seatOf(page, page.name)).map((seat) => [seat?.shape, seat?.colour])].join();
    const before = stateOf(viewOf(sam));
    sam.api.stop();
    await until(() => agreed(friends) && friends.every((page) => page.shown!.hostSlot !== 0 && viewOf(page).phase !== "play"), 20000);
    const next = friends.find((page) => page.shown!.you === page.shown!.hostSlot)!;
    const after = stateOf(viewOf(next));
    const round = viewOf(next).played.length;
    check("the host leaves and a friend hosts on, every seat, look and star kept, the round begun again", agreed(friends) && hostOf(amy) !== "Sam" && after === before, `${friends.map(hostOf).join()}, ${before} then ${after}`);

    cursorParty.start = begin;
    check("the next host weighs the mini games by the likes its own app heard", weighed?.miniGolf?.[0] === party.indexOf(next) + 1, JSON.stringify(weighed));

    startPage(sam, false);
    linkUp(next, sam);
    await advance(3000);
    const samBack = seatOf(next, "Sam");
    await until(() => viewOf(next).phase === "results");
    await advance(winnerFor + 500);
    for (const page of party) page.votes = [];
    const spoken = carried.length;
    for (let y = 100; y < boardHeight; y += pillHeight) pointerAt(drawnCanvases.get(sam.shown!.you)!, "pointerdown", { x: 1137, y });
    check("a thumb on the results votes once, in that player's own app for the game just played, and tells no other page", sam.votes.join() === `${viewOf(next).results?.game},true` && [amy, ben, cleo].every((page) => !page.votes.length) && carried.length === spoken, `${party.map((page) => page.votes.join(" ")).join(" | ")}, ${carried.length - spoken} messages`);
    const played = await until(() => viewOf(next).played.length > round);
    check("the old host comes back as a friend, in their own seat with their stars, and the party plays on", samBack?.slot === 0 && sam.shown?.hostSlot === next.shown!.you && played && sam.lost === null, `seat ${samBack?.slot}, ${scores(viewOf(next))}`);

    const others = party.filter((page) => page !== next);
    await until(() => viewOf(next).phase === "play");
    const stars = scores(viewOf(next));
    for (const connection of FakeConnection.made.filter((each) => each.connectionState === "connected" && (owners.get(each.id) === next || owners.get(each.other?.id ?? 0) === next))) connection.set("disconnected");
    const offline = setInterval(() => (next.waits = []), 10);
    await advance(20000);
    const third = others.find((page) => page.shown!.you === page.shown!.hostSlot);
    const survived = third !== undefined && new Set(others.map(hostOf)).size === 1 && others.every((page) => page.lost === null);
    check("the host drops dead and the next friend takes over within 20 s, nobody loses a star", survived && scores(viewOf(third)) === stars, `${others.map(hostOf).join()} ${stars} then ${third && scores(viewOf(third))}`);
    clearInterval(offline);
    cancel(bots);
    third?.api.lobby();
    third?.api.choose("treasureTrail");
    await advance(500);
    check("the board the first host picked by hand is still the one under the third", third?.shown?.phase === "lobby" && third.shown.map === "frostPeak", third?.shown?.map);
    for (const page of party) page.api.stop();
    await advance(1000);
    pages.clear();
    reset();
};

const botChecks = async (check: Check) => {
    const kept = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", { value: { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) }, configurable: true });
    drawnCanvases.clear();
    drawnViews.clear();
    const host = await openPage("Host");
    startPage(host, true);
    await advance(200);
    host.api.bot(true);
    await advance(300);
    const bot = seatOf(host, "Bot");
    const seated = bot?.slot === 1 && bot.bot && bot.ready && host.shown?.phase === "lobby";
    host.api.bot(false);
    await advance(300);
    const unseated = host.shown?.players.length === 1;
    host.api.bot(true);
    host.api.ready(true);
    await advance(500);
    const bots = botsFor(drawnCanvases);
    const seen = new Set<string>();
    const spots = new Set<string>();
    for (let second = 0; second < 150 && !seen.has("results"); second++) {
        await advance(1000);
        const view = drawnViews.get(0) as { phase: string } | undefined;
        if (view) seen.add(view.phase);
        const spot = drawnSpots[1];
        if (spot) spots.add(`${Math.round(spot.x)} ${Math.round(spot.y)}`);
    }
    const tally = JSON.parse(kept.get("letsPlayTally") ?? "{}") as { [id: string]: number };
    check("the host's bot sits down ready, leaves again, and plays a whole mini game alone with the host, never Away", seated && unseated && ["choosing", "play", "results"].every((phase) => seen.has(phase)) && spots.size > 0 && !host.notes.includes("Marked Bot Away"), `${[...seen].join(", ")}, ${spots.size} spots`);
    check("how often each mini game came up is kept on the host's PC", Object.values(tally).filter((count) => count > 0).length >= 2, JSON.stringify(tally));
    cancel(bots);

    host.api.lobby();
    await advance(300);
    const back = seatOf(host, "Bot")?.ready === true && host.shown?.phase === "lobby";
    host.api.choose("treasureTrail");
    host.api.ready(true);
    await advance(300);
    const suggested = [host.shown?.map];
    let unready = 0;
    const friends: PartyPage[] = [];
    for (let index = 0; index < 9; index++) {
        const friend = await openPage(`Friend ${index + 1}`);
        friends.push(friend);
        startPage(friend, false);
        linkUp(host, friend);
        await advance(1000);
        suggested.push(host.shown?.map);
        if (!seatOf(host, "Host")?.ready || host.shown?.phase !== "lobby") unready++;
        if (index === 7) check("the bot stays ready in the lobby and gives its seat to the ninth friend", back && seatOf(host, "Bot") !== undefined && host.shown?.players.length === 10);
    }
    await advance(1500);
    check("a full party seats nine friends and no bot", host.shown?.players.length === 10 && seatOf(host, "Bot") === undefined && seatOf(host, "Friend 9") !== undefined, host.shown?.players.map((player) => player.name).join(", "));
    friends[8].api.stop();
    friends[7].api.stop();
    await advance(500);
    suggested.push(host.shown?.map);
    host.api.map(host.shown!.map);
    friends[6].api.stop();
    await advance(500);
    suggested.push(host.shown?.map);
    const stays = seatOf(host, "Host")?.ready === true;
    host.api.map("neonHarbor");
    friends[5].api.stop();
    await advance(500);
    const picked = host.shown?.map === "neonHarbor" && seatOf(host, "Host")?.ready === false;
    check("the board follows as friends come and go and takes back nobody's Ready, until the host picks one by hand", suggested.join() === "cloudCastle,cloudCastle,lavaLagoon,lavaLagoon,lostTemple,lostTemple,frostPeak,pirateCove,neonHarbor,neonHarbor,frostPeak,lostTemple" && unready === 0 && stays && picked, `${suggested.join()}, ${unready} times not ready, ${stays}, ${picked}`);
    for (const page of [...friends, host]) page.api.stop();
    await advance(1000);
    Reflect.deleteProperty(globalThis, "localStorage");
    reset();
};

const killFriend = (page: PartyPage) => {
    for (const [id, link] of relay) if (link.friend === page) relay.delete(id);
    for (const connection of FakeConnection.made.filter((made) => owners.get(made.id) === page)) {
        const other = connection.other;
        connection.connectionState = "closed";
        for (const channel of connection.channels) channel.readyState = "closed";
        if (other?.connectionState === "connected") other.set("disconnected");
    }
    page.api.stop();
};

const measureBytes = async () => {
    clock.frame = 1000 / 30;
    for (const [game, count] of [cursorParty, treasureTrail].flatMap((game) => [4, 8, 10].map((count) => [game, count] as const))) {
        const players: Seat[] = [...Array(count).keys()].map((slot) => ({ slot, name: `Player ${slot}` }));
        const wired = wire(game, players, () => linkDelay);
        const bots = botsFor(wired.canvases);
        const started = clock.now;
        await advance(8 * 60000);
        cancel(bots);
        const toFirst = wired.sent.filter((sent) => sent.slot === 1);
        const seconds = ((toFirst.at(-1)?.at ?? clock.now) - started) / 1000;
        const views = toFirst.filter((sent) => !sent.fast);
        const kilobytes = (sent: Sent[]) => (sent.reduce((sum, entry) => sum + entry.json.length, 0) / seconds / 1000).toFixed(1);
        console.log(`${game.title}, ${count} players: ${kilobytes(views)} KB/s views and effects (${views.length} messages), ${kilobytes(toFirst.filter((sent) => sent.fast))} KB/s dots, over ${seconds.toFixed(0)} s`);
        wired.stop();
    }
    clock.frame = 1000 / 60;
};

export const run = async (harness: Harness) => {
    install(harness);
    const page = readFileSync(path.join(import.meta.dirname, "../LetsPlay.Desktop/Scripts/Page.ts"), "utf8");
    harness.check("Page.ts stays a plain script, loaded before any module", !/^(import|export) /m.test(page));
    try {
        if (process.argv.includes("bytes")) await measureBytes();
        await glideChecks(harness.check);
        await setDownChecks(harness.check);
        await smoothChecks(harness.check);
        await paceChecks(harness.check);
        await clockChecks(harness.check);
        await roadChecks(harness.check);
        await hitchChecks(harness.check);
        await heldUpChecks(harness.check);
        await levelChecks(harness.check);
        await snapChecks(harness.check);
        await dragChecks(harness.check);
        await wallChecks(harness.check);
        await partyChecks(harness.check);
        await handOverChecks(harness.check);
        await botChecks(harness.check);
    } finally {
        uninstall();
    }
    harness.check("the engine ran without an error", failures.length === 0, failures.slice(0, 3).join(" | "));
};

// The Real Board And Party On Fake Clock, Canvas, Links
import { createBoard } from "../LetsPlay.Desktop/Scripts/Board.ts";
import cursorParty from "../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import treasureTrail from "../LetsPlay.Desktop/Scripts/Games/CursorParty/TreasureTrail.ts";
import { seeded } from "../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { pointerSize } from "../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import type { BoardView, GuestBoard, HostBoard } from "../LetsPlay.Desktop/Scripts/Board.ts";
import type { DrawPage, Effect, GameModule, Point, Positions, Seat } from "../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import type { DotNetReference, LetsPlayApi } from "../LetsPlay.Desktop/Scripts/Party.ts";
import type { Check, FakeContext, Harness } from "./games.ts";

// One Clock For Every Page, Moved By Hand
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

// Promises Settle Before The Next Timer, Like A Real Loop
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
        // A Late Interval Fires Once, Then Keeps Its Beat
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

// A Canvas Taking Pointer Events From The Checks
interface FakeEvent {
    clientX: number;
    clientY: number;
    movementX: number;
    movementY: number;
    button: number;
    preventDefault: () => void;
}

type Listener = (event: FakeEvent) => void;

interface FakeCanvas {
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

const pointerAt = (canvas: FakeCanvas, kind: string, point: Point, button = 0) => canvas.listeners.get(kind)?.({ clientX: point.x, clientY: point.y, movementX: 0, movementY: 0, button, preventDefault: () => {} });

// Window Listeners, Fed By The Bots So Nobody Goes Away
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

// What Every Fake Link Carried, For Bytes And Reading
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
        // The Reliable Channel Keeps Its Order, Dots May Overtake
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

    // Set By A Check: One Way Delay, Rewrite, Refusal
    delay: (label: string, data: string) => number = () => linkDelay;
    rewrite: (data: string) => string = (data) => data;
    refuse = false;

    createDataChannel(label: string, options?: RTCDataChannelInit) {
        const channel = new FakeChannel(this, label, options?.ordered === false);
        this.channels.push(channel);
        // Asked Once, After The Code That Made The Channels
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

    // Both Sides Described, Linked Soon Unless Told To Fail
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

// The Browser Pieces Board.ts And Party.ts Touch, Faked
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
        // The Next Frame Strictly After Now, Whatever The Rounding
        requestAnimationFrame: (run: (time: number) => void) => later((Math.floor(clock.now / clock.frame + 1e-6) + 1) * clock.frame - clock.now, () => run(clock.now)),
        cancelAnimationFrame: cancel,
        devicePixelRatio: 1,
        screen: { width: 1920, height: 1080 },
        addEventListener: (type: string, listener: () => void) => windowListeners.push(listener),
        AudioContext: FakeAudio,
        RTCPeerConnection: FakeConnection,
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

// Ends A Check's Boards And Parties, The Next Starts Clean
const reset = () => {
    timers.clear();
    carried.length = 0;
    windowListeners.length = 0;
};

// Bots Steer Every Page Round, Clicking Now And Then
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

// Host And Friend Boards Over Fake Lanes, Dots Unordered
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
    // The Fake Canvas Stands In For The Real One
    const asCanvas = (canvas: FakeCanvas) => canvas as unknown as HTMLCanvasElement;
    const host = createBoard({
        host: true,
        module,
        canvas: asCanvas(canvases.get(0)!),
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

// A Game That Only Records Its Ticks And Draws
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

// Dots 20 To 60 Ms Late: The Largest Drawn Step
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
        // Back And Forth At Runner Speed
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

// Moves Up To 10 Ms Late Still Glide Evenly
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

// Every Screen Draws On An Even Share Of Its Refreshes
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

// One 300 Ms Late Dot Leaves The Clock Alone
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

// Fixed Steps, At Most 5 After A 300 Ms Hitch
const pace: ProbeState["ticks"][] = [];
const hitchChecks = async (check: Check) => {
    const probe = probeOf(() => {});
    const start = probe.start;
    probe.start = (players, options) => {
        const state = start(players, options);
        pace.push(state.ticks);
        return state;
    };
    const wired = wire(probe, pair, () => 10);
    await advance(1000);
    clock.now += 300;
    await advance(500);
    wired.stop();
    const ticks = pace.pop() ?? [];
    const spacing = ticks.slice(1).map((tick, index) => tick.now - ticks[index].now);
    const even = spacing.every((gap) => Math.abs(gap - 1000 / 60) < 0.01);
    const bursts = new Map<number, number>();
    for (const tick of ticks) bursts.set(tick.at, (bursts.get(tick.at) ?? 0) + 1);
    const burst = Math.max(...bursts.values());
    check("the host steps a fixed 1000 / 60 ms", even, `gaps ${Math.min(...spacing).toFixed(1)} to ${Math.max(...spacing).toFixed(1)} ms`);
    check("a hitch catches up 5 ticks at most", burst >= 2 && burst <= 5, `${burst} at once`);
};

// A Click Held Up Counts From When It Was Made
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

// A Runner Past x 1000 Is Snapped Back To x 900: One Snap A Trip At Every Ping, A Report From Before It Never Drags The Runner Over The Line Again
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
        // Each Trip Steers Right Again, A Snap Moves The Aim Back With The Runner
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

// A Pointer Inside A Wall Is Drawn And Judged On Its Edge, And A Click There Still Counts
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

// A Real Party, Each Page Its Own Party.ts
interface ShownLobby {
    phase: string;
    length: string;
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
}

const relay = new Map<number, { host: PartyPage; friend: PartyPage }>();
const ice = JSON.stringify({ iceServers: [] });
let opened = 0;
let linked = 0;

const openPage = async (name: string, installId: string = crypto.randomUUID()): Promise<PartyPage> => {
    await import(`../LetsPlay.Desktop/Scripts/Party.ts?page=${++opened}`);
    const page: PartyPage = { name, installId, api: window.letsPlay, notes: [], shown: null, lost: null, dotnet: { invokeMethodAsync: async () => null } };
    page.dotnet = {
        invokeMethodAsync: async (method, ...values) => {
            const [first, second] = values;
            if (method === "Note") page.notes.push(String(first));
            else if (method === "Show") page.shown = JSON.parse(String(first));
            else if (method === "Lost") page.lost = String(first);
            else if (method === "Drop") relay.delete(Number(first));
            else if (method === "Signal") {
                // A Description Names The Fake Connection That Sent It
                const made = /"sdp":"(\d+)"/.exec(String(second));
                if (made) owners.set(Number(made[1]), page);
                // Signals Cross The Relay In 30 Ms
                const link = relay.get(Number(first));
                const other = link && (link.host === page ? link.friend : link.host);
                if (other) later(30, () => other.api.signal(Number(first), String(second)));
            }
            return null;
        },
    };
    return page;
};

const startPage = (page: PartyPage, isHost: boolean) => page.api.start(page.dotnet, isHost, page.name, "1.0.2", page.installId);

// Which Page Made Each Fake Connection, Retried Ones Included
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
    // Amy's Third Pong Takes 300 Ms More
    let pongs = 0;
    amyLink.friendSide.delay = (label, data) => (data.includes('"t":"pong"') && ++pongs === 3 ? 310 : linkDelay);
    await advance(2000);
    check("a friend is seated", seatOf(host, "Amy")?.slot === 1, JSON.stringify(host.shown?.players.map((player) => player.name)));

    // Ben's First Link Never Connects
    const ben = await openPage("Ben");
    startPage(ben, false);
    linkUp(host, ben).hostSide.refuse = true;
    await advance(25000);
    const benSeat = seatOf(host, "Ben");
    check("a link that never connects is tried once more", benSeat !== undefined, host.notes.filter((note) => note.includes("Ben")).join("; "));

    const lags = carried.filter((entry) => entry.from === amyLink.hostSide && entry.data.includes('"t":"ping"')).map((entry) => Number(JSON.parse(entry.data).lag));
    const settled = lags.filter((lag) => lag > 0);
    check("a single 300 ms ping among 20 ms ones changes lag by nothing", settled.length > 5 && Math.max(...settled) - Math.min(...settled) < 1, settled.map((lag) => lag.toFixed(0)).join(", "));

    // A Second Amy From Another PC
    const otherAmy = await openPage("Amy");
    startPage(otherAmy, false);
    linkUp(host, otherAmy);
    await advance(2000);
    const names = host.shown?.players.map((player) => player.name) ?? [];
    check("a second player of the same name shows as Amy 2", names.includes("Amy") && names.includes("Amy 2"), names.join(", "));

    // A Free Shape And A Free Colour Are Claimed Apart, Taken Ones Refused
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

    // A New Length Asks Everyone Again, Every Page Shows It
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

    // Cleo Joins During The Game
    const cleo = await openPage("Cleo");
    startPage(cleo, false);
    const cleoLink = linkUp(host, cleo);
    await advance(3000);
    const firstView = carried.find((entry) => entry.from === cleoLink.hostSide && entry.data.includes('"t":"view"'));
    check("a late joiner gets view and secret in one message", Boolean(firstView?.data.includes('"secret"') && firstView.data.includes('"players"')), firstView ? `${firstView.data.length} bytes` : "no view");

    // Ben's PC Drops Off, Then Ben Starts Again
    const benBefore = seatOf(host, "Ben");
    killFriend(ben);
    await advance(3000);
    const playersBefore = host.shown?.players.length;
    startPage(ben, false);
    linkUp(host, ben);
    await advance(3000);
    const benAfter = seatOf(host, "Ben");
    check("a friend back keeps their seat", benAfter?.slot === benBefore?.slot && host.shown?.players.length === playersBefore && !benAfter?.reconnecting, `slot ${benBefore?.slot} then ${benAfter?.slot}, ${host.notes.filter((note) => note.includes("Ben")).at(-1)}`);

    // Ben Leaves And Comes Back In The Same Look
    ben.api.stop();
    await advance(2000);
    const without = seatOf(host, "Ben") === undefined;
    startPage(ben, false);
    linkUp(host, ben);
    await advance(3000);
    const again = seatOf(host, "Ben");
    check("a friend who left gets their own seat and look back", without && again?.slot === benBefore?.slot && again?.shape === benBefore?.shape && again?.colour === benBefore?.colour, JSON.stringify([benBefore, again]));

    // Dan Runs Another Version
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

// The Host's Bot: Ready, Playing, And The First To Go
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
    check("the host's bot sits down ready, leaves again, and plays a whole mini game alone with the host, never Away", seated && unseated && ["choosing", "play", "results"].every((phase) => seen.has(phase)) && spots.size > 0 && !host.notes.some((note) => note.includes("Bot Went Away")), `${[...seen].join(", ")}, ${spots.size} spots`);
    check("how often each mini game came up is kept on the host's PC", Object.values(tally).filter((count) => count > 0).length >= 2, JSON.stringify(tally));
    cancel(bots);

    // Nine Friends Fill The Party, Ninth Takes Bot's Seat
    host.api.lobby();
    await advance(300);
    const back = seatOf(host, "Bot")?.ready === true && host.shown?.phase === "lobby";
    const friends: PartyPage[] = [];
    for (let index = 0; index < 9; index++) {
        const friend = await openPage(`Friend ${index + 1}`);
        friends.push(friend);
        startPage(friend, false);
        linkUp(host, friend);
        await advance(1000);
        if (index === 7) check("the bot stays ready in the lobby and gives its seat to the ninth friend", back && seatOf(host, "Bot") !== undefined && host.shown?.players.length === 10);
    }
    await advance(1500);
    check("a full party seats nine friends and no bot", host.shown?.players.length === 10 && seatOf(host, "Bot") === undefined && seatOf(host, "Friend 9") !== undefined, host.shown?.players.map((player) => player.name).join(", "));
    for (const page of [...friends, host]) page.api.stop();
    await advance(1000);
    Reflect.deleteProperty(globalThis, "localStorage");
    reset();
};

// A Friend's PC Gone At Once, No Goodbye Heard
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

// Bytes A Second To One Friend, Views Apart From Dots, In Both Games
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
    try {
        if (process.argv.includes("bytes")) await measureBytes();
        await glideChecks(harness.check);
        await smoothChecks(harness.check);
        await paceChecks(harness.check);
        await clockChecks(harness.check);
        await hitchChecks(harness.check);
        await heldUpChecks(harness.check);
        await snapChecks(harness.check);
        await wallChecks(harness.check);
        await partyChecks(harness.check);
        await botChecks(harness.check);
    } finally {
        uninstall();
    }
    harness.check("the engine ran without an error", failures.length === 0, failures.slice(0, 3).join(" | "));
};

// The Party On This Page: Links, Lobby, Pings, Board
import { looks, playerColours, playerShapes, useLooks } from "./Games/Players.ts";
import { durationText } from "./Games/Theme.ts";
import { createBoard, mostLag, patched } from "./Board.ts";
import type { BoardMessage, BoardView, GuestBoard, HostBoard, PageInput, ViewMessage } from "./Board.ts";
import type { Choice, Effect, GameModule, Tally } from "./Games/Contract.ts";

// The Party Never Reads A Game's State, View Or Secret
type Game = GameModule<{ effects: Effect[] }, BoardView, unknown>;

// One Field For Either Board, Each Side Calls Its Part
type EitherBoard = HostBoard & GuestBoard;

// .NET, Called For Signals, Drops, Lost Host And Lobby
export interface DotNetReference {
    invokeMethodAsync(method: string, ...args: unknown[]): Promise<unknown>;
}

export type Phase = "lobby" | "game";

// What .NET Carries Between Pages To Set Up Their Link
export interface Signal {
    fresh?: boolean;
    description?: RTCSessionDescriptionInit | null;
    candidate?: RTCIceCandidateInit;
}

export interface Peer {
    id: number;
    config: RTCConfiguration;
    signals: Promise<void>;
    connection?: RTCPeerConnection;
    reliable?: RTCDataChannel | null;
    dots?: RTCDataChannel | null;
    logged?: RTCPeerConnectionState;

    // When Made, Whether Ever Up, Whether Made Again
    since: number;
    upOnce?: boolean;
    retried?: boolean;
}

export interface Player {
    slot: number;
    name: string;

    // The Seat's Install, Never Shown Or Sent On
    installId: string;

    // Null For The Host's Own Seat And A Bot's
    peerId: number | null;

    // Nobody Sits Here, Always Ready And Never Away
    bot: boolean;
    ready: boolean;
    away: boolean;
    watching: boolean;
    reconnecting: boolean;
    heldUntil: number;

    // Which Of The Ten Shapes And Ten Colours, Each Never Held By Two
    shape: number;
    colour: number;
    ping: number | null;
    route: "Relayed" | "Direct" | null;

    // For The Log: The Full Route, This Minute's Pings
    detail: string | null;
    pings: number[];

    // The Last 8 Round Trips, The Quickest Sets lag
    trips: number[];
    lag: number;
    lastInput: number;
}

export type LobbyPlayer = Pick<Player, "slot" | "name" | "bot" | "shape" | "colour" | "ready" | "away" | "watching" | "reconnecting" | "ping" | "route">;

// The Party As The Host Tells It, Shown By .NET
export type Lobby = {
    phase: Phase;
    game: string;

    // The Length And Board Picked, Of Those The Game Offers
    length: string;
    map: string;
    games: (Pick<Game, "id" | "title" | "fewest" | "most"> & { lengths: Choice[]; maps: Choice[] })[];
    startsIn: number | null;
    players: LobbyPlayer[];
};

export type LobbyMessage = { t: "lobby" } & Lobby;

// Channel Messages Told Apart By t, Board Ones Pass Unread
export type WireMessage =
    | { t: "hello"; name: string; id: string; version: string; protocol: number }
    | { t: "welcome"; slot: number; protocol: number }
    | LobbyMessage
    | { t: "ping"; at: number; lag: number; ping: number | null }
    | { t: "pong"; at: unknown }
    | { t: "full" }
    | { t: "mismatch" }
    | { t: "bye" }
    | { t: "input"; m: PageInput }
    | { t: "ready"; ready: boolean }
    | { t: "look"; shape?: number; colour?: number }
    | { t: "alive" }
    | BoardMessage;

// The Part Of A Candidate's Stats Read For The Route
type CandidateStats = { candidateType?: string; protocol?: string; relayProtocol?: string };

// What A Peer Sent, Each Field Checked Before Being Believed
export type HeardMessage = { t?: unknown; [field: string]: unknown };

export interface Party {
    dotnet: DotNetReference;
    isHost: boolean;
    name: string;
    version: string;
    installId: string;
    peers: Map<number, Peer>;
    players: Map<number, Player>;
    host: Peer | null;
    phase: Phase;
    game: string;
    length: string;
    map: string;
    startsAt: number | null;
    board: EitherBoard | null;

    // The Whole View So Far, Until A Board Takes It
    held: { view?: ViewMessage };

    // Who Sat In Each Seat Freed This Game
    freed: Map<number, Player>;
    you: number | null;
    lastAlive: number;
    hostLostAt: number | null;
    showing: boolean;

    // For The Log: A Friend's Route, Pings And Timings
    route: Player["route"];
    detail: string | null;
    pings: number[];
    minuteAt: number;
    startedAt: number;
    timer?: ReturnType<typeof setInterval>;
    lobby?: LobbyMessage;
    sent?: string | null;
    shown?: string | null;
}

export type StartDetails = [dotnet: DotNetReference, isHost: boolean, name: string, version: string, installId: string];

// What .NET Calls On The Page
export interface LetsPlayApi {
    start(...details: StartDetails): void;
    link(id: number, ice: string): void;
    signal(id: number, json: string): void;
    left(id: number): void;
    stop(): void;
    ready(ready: boolean): void;
    choose(id: string): void;
    length(id: string): void;
    map(id: string): void;
    look(shape: number | null, colour: number | null): void;
    bot(plays: boolean): void;
    lobby(): void;
    peek(): { phase: Phase; you: number | null; players: number; board: unknown } | null;
    copy(text: string): Promise<boolean> | boolean;
    fullScreen(): Promise<void> | undefined;
}

declare global {
    interface Window {
        letsPlay: LetsPlayApi;
        letsPlayLoaded?: () => void;
        letsPlayStart: (...details: StartDetails) => Promise<void>;

        // Volumes From 0 To 1, Set By The App Bar
        letsPlaySound?: { effects: number; music: number };
        letsPlayVolume: (effects: number, music: number) => void;
    }
}

// A Game That Fails To Load Is Left Out
const gamePaths = ["./Games/CursorParty/CursorParty.ts", "./Games/CursorParty/TreasureTrail.ts"];
const games = (await Promise.all(gamePaths.map((path) => import(path).then((module: { default: Game }) => module.default, () => null)))).filter(Boolean) as Game[];

const holdSeat = 30000;
const awayAfter = 60000;
const startDelay = 3000;
const mostPlayers = 10;
const aliveEvery = 5000;

// A Link Not Up By Then Is Made Again Once
const retryAfter = 15000;

// Raised Whenever A Wire Message Changes
const protocol = 11;

// Mini Game Seen Counts, Kept In WebView2 Profile
const tallyKey = "letsPlayTally";
const tallyOf = (): Tally => {
    try {
        const kept: unknown = JSON.parse(globalThis.localStorage?.getItem(tallyKey) ?? "{}");
        return Object.fromEntries(Object.entries(kept ?? {}).filter(([, count]) => Number.isFinite(count)));
    } catch {
        // Damaged Or Refused Counts From Zero
        return {};
    }
};
const remember = (tally: Tally) => {
    try {
        globalThis.localStorage?.setItem(tallyKey, JSON.stringify(tally));
    } catch {
        // A Full Or Refused Store Only Loses The Count
    }
};

let party: Party | null = null;
const now = () => performance.now();

const cleanName = (typed: unknown) => {
    // No Control Or Direction Marks, 16 Letters At Most
    const name = [...String(typed ?? "").replace(/[\p{Cc}\p{Cf}]/gu, (mark) => (/\s/.test(mark) ? " " : "")).replace(/\s+/g, " ").trim()].slice(0, 16).join("").trim();
    return name ? name[0].toUpperCase() + name.slice(1) : "Friend";
};

const send = (peer: Peer | null | undefined, message: WireMessage, fast = false) => {
    const channel = fast ? peer?.dots : peer?.reliable;
    if (channel?.readyState === "open") channel.send(JSON.stringify(message));
};

const signalOut = (peer: Peer, message: Signal) => party?.dotnet.invokeMethodAsync("Signal", peer.id, JSON.stringify(message)).catch(() => {});

const playerOf = (peer: Peer) => [...(party?.players.values() ?? [])].find((player) => player.peerId === peer.id);

const peerOf = (slot: number) => party?.peers.get(party.players.get(slot)?.peerId as number);

const nameOf = (slot: number) => (party?.isHost ? party.players.get(slot) : party?.lobby?.players?.find((player) => player.slot === slot))?.name;

const titleOf = (id: string) => games.find((game) => game.id === id)?.title ?? id;

// A Line In This PC's Log
const note = (text: string) => party?.dotnet.invokeMethodAsync("Note", text).catch(() => {});

// A Friend's Party Ends Here, .NET Says Why
const lost = (reason: string) => party?.dotnet.invokeMethodAsync("Lost", reason).catch(() => {});

const titled = (text: string) => text[0].toUpperCase() + text.slice(1);

// How A Link's Paths Stand, For The Log
const pathsOf = (connection: RTCPeerConnection | undefined) => (connection ? `ICE ${titled(connection.iceConnectionState)}, Gathering ${titled(connection.iceGatheringState)}, Signaling ${titled(connection.signalingState)}` : "No Connection");

// The Minute's Average, Fastest And Slowest, Then Started Again
const pingsText = (pings: number[]) => {
    const taken = pings.splice(0);
    return taken.length ? `${Math.round(taken.reduce((sum, ping) => sum + ping, 0) / taken.length)}ms (${Math.min(...taken)} To ${Math.max(...taken)})` : "No Ping";
};

// Once A Page, Calm 5 S Into Its First Party
let measured = false;
const measurePage = async () => {
    if (measured) return;
    measured = true;
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const graphics = document.createElement("canvas").getContext("webgl");
    const renderer: unknown = graphics?.getParameter(graphics.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? graphics.RENDERER);
    graphics?.getExtension("WEBGL_lose_context")?.loseContext();
    let frames = 0;
    let ticks = 0;
    const counting = () => {
        frames++;
        frame = requestAnimationFrame(counting);
    };
    let frame = requestAnimationFrame(counting);
    const timer = setInterval(() => ticks++, 16);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    cancelAnimationFrame(frame);
    clearInterval(timer);
    const screenSize = `${Math.round(screen.width * devicePixelRatio)}x${Math.round(screen.height * devicePixelRatio)}`;
    const pointerLock = "requestPointerLock" in HTMLCanvasElement.prototype ? "Pointer Lock Offered" : "No Pointer Lock";
    note(`Measured The Page, ${String(renderer ?? "No WebGL")}, ${screenSize} At ${frames} Hz, Scale ${Math.round(devicePixelRatio * 100)}%, A 16ms Timer Every ${ticks ? (1000 / ticks).toFixed(1) : "-"}ms, ${pointerLock}`);
};

// Links

const connect = (peer: Peer) => {
    const connection = new RTCPeerConnection({ ...peer.config, bundlePolicy: "max-bundle" });
    peer.connection = connection;
    peer.since = now();
    peer.reliable = peer.dots = null;
    connection.onicecandidate = ({ candidate }) => candidate && signalOut(peer, { candidate });
    connection.onconnectionstatechange = () => watch(peer);
    if (party!.isHost) {
        // Only The Host Offers, So Offers Never Cross
        connection.onnegotiationneeded = async () => {
            try {
                await connection.setLocalDescription();
                signalOut(peer, { description: connection.localDescription });
            } catch {
                // A Newer Negotiation Took Over
            }
        };
        wire(peer, connection.createDataChannel("reliable"));
        wire(peer, connection.createDataChannel("dots", { ordered: false, maxRetransmits: 0 }));
    } else {
        connection.ondatachannel = ({ channel }) => wire(peer, channel);
    }
};

const wire = (peer: Peer, channel: RTCDataChannel) => {
    if (channel.label !== "reliable" && channel.label !== "dots") return channel.close();
    peer[channel.label] = channel;
    channel.onopen = () => {
        watch(peer);
        if (!party!.isHost && channel.label === "reliable") send(peer, { t: "hello", name: party!.name, id: party!.installId, version: party!.version, protocol });
    };
    channel.onclose = () => watch(peer);
    channel.onmessage = ({ data }) => {
        // A Just Ended Party Still Hears Links For 300 Ms
        if (!party || typeof data !== "string" || data.length > 65536) return;
        let message: HeardMessage;
        try {
            message = JSON.parse(data);
        } catch {
            return;
        }

        if (message && typeof message === "object") (party?.isHost ? fromFriend : fromHost)(peer, message, channel.label);
    };
};

const signalIn = (peer: Peer, message: Signal) => {
    // Applied In Order, One At A Time
    peer.signals = peer.signals
        .then(async () => {
            if (message.fresh && !party!.isHost) {
                // The Host Made It Again, Logged With How It Stood
                note(`Found The Link To The Host Made Again, It Was ${titled(peer.connection?.connectionState ?? "new")} (${pathsOf(peer.connection)})`);
                peer.connection?.close();
                return connect(peer);
            }

            const connection = peer.connection!;
            if (message.description) {
                await connection.setRemoteDescription(message.description);
                if (message.description.type === "offer") {
                    await connection.setLocalDescription();
                    signalOut(peer, { description: connection.localDescription });
                }
            } else if (message.candidate) {
                await connection.addIceCandidate(message.candidate).catch(() => {});
            }
        })
        .catch(() => {});
};

const isUp = (peer: Peer) => peer?.connection?.connectionState === "connected" && peer.reliable?.readyState === "open";

const watch = (peer: Peer) => {
    if (!party) return;
    const up = isUp(peer);
    const state = peer.connection?.connectionState;
    peer.upOnce ||= up;

    // Lost Paths Restart, A Link Never Up Is Remade Once
    if (party.isHost && state === "failed") {
        if (peer.upOnce || peer.retried) peer.connection!.restartIce();
        else return retry(peer);
    }
    if (!party.isHost) {
        party.hostLostAt = up ? null : (party.hostLostAt ?? now());
        return noteLink(peer, "The Host");
    }

    const player = playerOf(peer);
    noteLink(peer, player?.name ?? "A Joining Friend");
    if (!player || player.reconnecting === !up) return;
    player.reconnecting = !up;
    player.heldUntil = up ? 0 : now() + holdSeat;
    // Dropped Links Sit Out Like Away, Not Frozen In Place
    party.board?.away(player.slot, !up || player.away);
    checkStart();
    changed();
};

// Only Trouble And Recovery, Seated And Linked Tell The Rest
const noteLink = (peer: Peer, who: string) => {
    const state = peer.connection?.connectionState;
    if (!state || state === peer.logged) return;
    const recovered = state === "connected" && (peer.logged === "disconnected" || peer.logged === "failed");
    if (recovered) note(`Found The Link To ${who} Connected Again`);
    else if (state === "disconnected" || state === "failed") note(`Found The Link To ${who} ${titled(state)} (${pathsOf(peer.connection)})`);
    peer.logged = state;
};

// Logged With How It Stood, Then Made Again From Scratch
const retry = (peer: Peer) => {
    peer.retried = true;
    note(`Found The Link To A Joining Friend ${titled(peer.connection?.connectionState ?? "new")} After ${durationText(now() - peer.since)} (${pathsOf(peer.connection)}), Trying Once More`);
    peer.connection?.close();
    signalOut(peer, { fresh: true });
    connect(peer);
};

// Told Why, Then Let Go, Or The Message Is Lost
const turnAway = (peer: Peer, message: WireMessage) => {
    send(peer, message);
    party!.peers.delete(peer.id);
    setTimeout(() => {
        peer.connection?.close();
        party?.dotnet.invokeMethodAsync("Drop", peer.id).catch(() => {});
    }, 500);
};

// The Lobby, Kept By The Host

const changed = (everyone = false) => {
    if (!party) return;
    if (everyone) party.sent = party.shown = null;
    if (party.showing) return;
    party.showing = true;
    setTimeout(() => {
        if (!party) return;
        party.showing = false;
        if (!party.isHost) return show(party.lobby);
        const lobby = lobbyOf();

        // Only A Changed Lobby Goes Out, Seconds Left Excepted
        const json = JSON.stringify(lobby);
        if (json !== party.sent) {
            party.sent = json;
            for (const peer of party.peers.values()) send(peer, { t: "lobby", ...lobby });
        }

        show(lobby);
    }, 50);
};

const lobbyOf = (): Lobby => ({
    phase: party!.phase,
    game: party!.game,
    length: party!.length,
    map: party!.map,
    games: games.map(({ id, title, fewest, most, lengths, maps }) => ({ id, title, fewest, most, lengths: lengths ?? [], maps: maps ?? [] })),
    startsIn: party!.startsAt ? Math.max(0, (party!.startsAt - now()) / 1000) : null,
    players: [...party!.players.values()]
        .sort((first, second) => first.slot - second.slot)
        // Pings Only Show In The Lobby, So A Game Sends No Lobby Each Second
        .map(({ slot, name, bot, shape, colour, ready, away, watching, reconnecting, ping, route }) => ({ slot, name, bot, shape, colour, ready, away, watching, reconnecting, ping: party!.phase === "lobby" ? ping : null, route })),
});

const show = (lobby: Lobby | undefined) => {
    if (!lobby || party!.you == null) return;
    const json = JSON.stringify(lobby);
    if (json === party!.shown) return;
    party!.shown = json;
    // Every Page Draws The Looks The Lobby Holds
    useLooks(Object.fromEntries(lobby.players.map((player) => [player.slot, { shape: player.shape, colour: player.colour }])));
    party!.dotnet.invokeMethodAsync("Show", JSON.stringify({ ...lobby, you: party!.you, shapes: playerShapes, colours: playerColours })).catch(() => {});
};

// The Seat's Own Shape Or Colour If Free, Else The First Free
const freeOf = (key: "shape" | "colour", slot: number) => {
    const taken = new Set([...party!.players.values()].map((player) => player[key]));
    return taken.has(slot % looks.length) ? looks.findIndex((look, index) => !taken.has(index)) : slot % looks.length;
};

// Only In The Lobby, Only A Whole Number In Range, Never One Another Player Holds
const claim = (player: Player | undefined, key: "shape" | "colour", index: unknown) => {
    if (!player || party!.phase !== "lobby" || !Number.isInteger(index) || !looks[index as number]) return;
    if ([...party!.players.values()].some((other) => other !== player && other[key] === index)) return;
    player[key] = index as number;
    changed();
};

// A Second Tom Shows As Tom 2
const freeName = (name: string) => {
    const taken = new Set([...party!.players.values()].map((other) => other.name));
    let seatName = name;
    for (let count = 2; taken.has(seatName); count++) seatName = `${name} ${count}`;
    return seatName;
};

const freeSeats = () => Array.from({ length: mostPlayers - 1 }, (_, index) => index + 1).filter((seat) => !party!.players.has(seat));

const botSeat = () => [...party!.players.values()].find((player) => player.bot);

// The Host's Switch, Only In The Lobby
const seatBot = (plays: boolean) => {
    if (!party?.isHost || party.phase !== "lobby" || plays === Boolean(botSeat())) return;
    const [slot] = freeSeats();
    if (!plays) dropBot();
    else if (slot !== undefined) party.players.set(slot, { ...newPlayer(slot, freeName("Bot"), null, ""), bot: true, ready: true });
    checkStart();
    changed();
};

const dropBot = () => {
    const slot = botSeat()?.slot;
    if (slot === undefined) return;
    party!.players.delete(slot);
    party!.board?.leave(slot);
};

const newPlayer = (slot: number, name: string, peerId: number | null, installId: string): Player => ({ slot, name, installId, peerId, bot: false, ready: false, away: false, watching: party!.phase === "game", reconnecting: false, heldUntil: 0, shape: freeOf("shape", slot), colour: freeOf("colour", slot), ping: null, route: null, detail: null, pings: [], trips: [], lag: 0, lastInput: now() });

const welcome = (peer: Peer, hello: HeardMessage) => {
    const name = cleanName(hello.name);
    // Another Version Is Told So At The Door
    if (hello.protocol !== protocol) {
        note(`Turned Away ${name}, Another Version (${typeof hello.version === "string" ? hello.version.slice(0, 20) : "Older"})`);
        return turnAway(peer, { t: "mismatch" });
    }

    const installId = typeof hello.id === "string" ? hello.id.slice(0, 64) : "";
    let player = playerOf(peer);

    // The Same Install Back, Even Restarted, Keeps Its Seat
    const held = player ?? [...party!.players.values()].find((other) => other.slot !== 0 && installId !== "" && other.installId === installId);
    if (held) {
        if (held.peerId !== peer.id) drop(held.peerId!, true, false);
        player = held;
        Object.assign(player, { peerId: peer.id, reconnecting: false, heldUntil: 0, lastInput: now() });
        party!.board?.away(player.slot, player.away);
        note(`Gave ${player.name} Seat ${player.slot} Back`);
    } else {
        // A Friend Always Goes Before The Bot
        if (!freeSeats().length) dropBot();
        // Freed Seats Wait For Their Install, Newcomers Take Unplayed Seats
        const free = freeSeats();
        const slot = free.find((seat) => installId !== "" && party!.freed.get(seat)?.installId === installId) ?? free.find((seat) => !party!.freed.has(seat)) ?? free[0];
        if (slot == null || party!.players.size >= mostPlayers) {
            note(`Turned Away ${name}, The Party Is Full`);
            return turnAway(peer, { t: "full" });
        }

        const seatName = freeName(name);
        const was = party!.freed.get(slot);
        const returning = installId !== "" && was?.installId === installId;
        player = newPlayer(slot, seatName, peer.id, installId);
        // Their Own Look Too, Unless Someone Took It
        if (returning) for (const key of ["shape", "colour"] as const) if (![...party!.players.values()].some((other) => other[key] === was![key])) player[key] = was![key];
        party!.players.set(slot, player);
        party!.freed.delete(slot);
        party!.board?.join({ slot, name: seatName, returning });
        note(returning ? `Gave ${seatName} Seat ${slot} Back` : `Seated ${seatName} In Seat ${slot}`);
    }

    send(peer, { t: "welcome", slot: player.slot, protocol });
    party!.board?.resend(player.slot);
    checkStart();

    // A Returning Friend Needs The Lobby Again
    changed(true);
};

const drop = (id: number, tellApp: boolean, freeSeat = true, why = "") => {
    const peer = party?.peers.get(id);
    if (!peer) return;
    party!.peers.delete(id);
    peer.connection?.close();
    const player = playerOf(peer);
    if (player && freeSeat) {
        if (why) note(`Freed ${player.name}'s Seat, ${why}`);
        party!.players.delete(player.slot);
        if (party!.board) party!.freed.set(player.slot, player);
        party!.board?.leave(player.slot);
    }

    if (tellApp) party!.dotnet.invokeMethodAsync("Drop", id).catch(() => {});
    checkStart();
    changed();
};

const setReady = (player: Player | undefined, ready: boolean) => {
    if (!player || party!.phase !== "lobby" || player.ready === ready) return;
    player.ready = ready;
    checkStart();
    changed();
};

const active = (player: Player | undefined) => {
    if (!player) return;
    player.lastInput = now();
    if (player.away) setAway(player, false);
};

const setAway = (player: Player, away: boolean) => {
    note(`Marked ${player.name} ${away ? "Away" : "Back"}`);
    player.away = away;
    party!.board?.away(player.slot, away);
    checkStart();
    changed();
};

const checkStart = () => {
    // Everyone Here And Ready, In Numbers The Game Allows
    const game = games.find((candidate) => candidate.id === party!.game);
    const playing = [...party!.players.values()].filter((player) => !player.away);
    const fits = game && playing.length >= game.fewest && party!.players.size <= game.most;
    const ready = playing.every((player) => player.ready && !player.reconnecting);
    party!.startsAt = party!.phase === "lobby" && fits && ready ? (party!.startsAt ?? now() + startDelay) : null;
};

const startGame = () => {
    const module = games.find((candidate) => candidate.id === party!.game)!;
    party!.phase = "game";
    party!.startsAt = null;
    party!.startedAt = now();
    party!.freed.clear();
    // Ready Means Here, Only The Away And Unready Start Away
    for (const player of party!.players.values()) if (player.ready && !player.reconnecting) Object.assign(player, { away: false, lastInput: now() });
    for (const player of party!.players.values()) Object.assign(player, { ready: player.bot, watching: false });
    const players = [...party!.players.values()].sort((first, second) => first.slot - second.slot).map(({ slot, name, bot, away, reconnecting }) => ({ slot, name, bot, away: away || reconnecting }));
    party!.board = createBoard({
        host: true,
        module,
        canvas: document.getElementById("board") as HTMLCanvasElement,
        you: 0,
        players,
        seed: crypto.getRandomValues(new Uint32Array(1))[0] || 1,
        length: party!.length,
        map: party!.map,
        tally: tallyOf(),
        remember,
        lags: Object.fromEntries([...party!.players.values()].map((player) => [player.slot, player.lag])),
        send: (slot, message, fast) => send(peerOf(slot), message, fast),
        over: endGame,
        note,
        nameOf,
    }) as EitherBoard;
    note(`Started ${module.title} With ${players.map((player) => player.name).join(", ")}`);
    changed();
};

const endGame = () => {
    note(`Ended ${titleOf(party!.game)} After ${durationText(now() - party!.startedAt)}`);
    party!.board?.stop();
    party!.board = null;
    party!.phase = "lobby";
    for (const player of party!.players.values()) player.watching = false;
    checkStart();
    changed();
};

const tick = async () => {
    if (!party) return;
    if (!party.isHost) {
        if (party.hostLostAt != null && now() - party.hostLostAt > holdSeat) lost("lost");
        if (party.host && isUp(party.host)) {
            await followRoute(party.host, party, "The Host");
            if (!party) return;
        }

        minute();
        // Restarted Friend's Canvas Follows The Lobby, So Retry The Board
        if (party.lobby) followPhase(party.lobby);
        return;
    }

    for (const peer of party.peers.values()) if (!peer.upOnce && !peer.retried && now() - peer.since > retryAfter) retry(peer);
    for (const player of party.players.values()) {
        const peer = party.peers.get(player.peerId!);
        if (player.reconnecting && now() > player.heldUntil) drop(player.peerId!, true, true, "Not Back Within 30s");
        else if (!player.away && !player.bot && now() - player.lastInput > awayAfter) setAway(player, true);
        if (peer && isUp(peer)) {
            send(peer, { t: "ping", at: now(), lag: player.lag, ping: player.ping });
            await followRoute(peer, player, player.name);
            // The Party May Have Ended While That Waited
            if (!party) return;
        }
    }

    if (party.startsAt && now() >= party.startsAt) startGame();
    minute();
    changed();
};

// Each Minute: Routes, Pings And The Board's Pace
const minute = () => {
    if (now() - party!.minuteAt < 60000) return;
    party!.minuteAt = now();
    const links = party!.isHost
        ? [...party!.players.values()].filter((player) => player.peerId !== null).map((player) => `${player.name} ${player.route ?? "Unlinked"} ${pingsText(player.pings)}`)
        : [`The Host ${party!.route ?? "Unlinked"} ${pingsText(party!.pings)}`];
    const parts = [...links, party!.board?.measure()].filter(Boolean);
    if (parts.length) note(`Measured A Minute, ${parts.join(", ")}`);
};

// Shown In The Lobby, Logged In Full When It Changes
const followRoute = async (peer: Peer, holder: { route: Player["route"]; detail: string | null }, who: string) => {
    const found = await routeOf(peer.connection!);
    holder.route = found?.route ?? null;
    if (!found || !party || found.detail === holder.detail) return;
    holder.detail = found.detail;
    note(`Linked ${who} ${found.detail}`);
};

const routeOf = async (connection: RTCPeerConnection) => {
    // The Pair In Use: Relayed Through TURN, Or Direct
    try {
        const report = await connection.getStats();
        let pair: RTCIceCandidatePairStats | undefined;
        report.forEach((stat: RTCTransportStats) => {
            if (stat.type === "transport" && stat.selectedCandidatePairId) pair = report.get(stat.selectedCandidatePairId);
        });
        if (!pair) return null;
        const local: CandidateStats | undefined = report.get(pair.localCandidateId);
        const remote: CandidateStats | undefined = report.get(pair.remoteCandidateId);
        const route = local?.candidateType === "relay" || remote?.candidateType === "relay" ? "Relayed" : "Direct";
        // Relayed Over TCP Is The Slow One
        const over = (local?.relayProtocol ?? local?.protocol ?? "").toUpperCase();
        return { route, detail: `${route} Over ${over} (${local?.candidateType} To ${remote?.candidateType})` } as const;
    } catch {
        return null;
    }
};

// Messages

const fromFriend = (peer: Peer, message: HeardMessage, label: string) => {
    const player = playerOf(peer);
    if (label === "dots") {
        // Moves Come Over Dots Too, Lost Ones Overtaken
        if (player && message.t === "input") party!.board?.input(player.slot, message.m);
        return;
    }
    if (message.t === "hello") return welcome(peer, message);
    if (!player) return;
    if (message.t === "ready") setReady(player, message.ready === true);
    else if (message.t === "look") {
        claim(player, "shape", message.shape);
        claim(player, "colour", message.colour);
    }
    else if (message.t === "alive") active(player);
    else if (message.t === "pong" && typeof message.at === "number") {
        const roundTrip = Math.max(0, now() - message.at);
        player.ping = Math.round(roundTrip);
        player.pings.push(player.ping);
        // The Quickest Of 8 Round Trips, Slow Ones Move Nothing
        player.trips = [...player.trips.slice(-7), roundTrip];
        player.lag = Math.min(mostLag, Math.min(...player.trips) / 2 + 16);
        party!.board?.lag(player.slot, player.lag);
    } else if (message.t === "input") {
        // Reports Repeat Without Input, So They Never Clear Away
        party!.board?.input(player.slot, message.m);
    } else if (message.t === "bye") drop(peer.id, true, true, "They Left");
};

// A Friend Believes The Host's Messages As They Came
const fromHost = (peer: Peer, message: HeardMessage, label: string) => {
    if (label === "dots") return party!.board?.dots(message as BoardMessage);
    if (message.t === "welcome" && Number.isInteger(message.slot)) {
        // The Host Says Its Version At The Door Too
        if (message.protocol !== protocol) return lost("mismatch");
        party!.you = message.slot as number;
        note(`Took Seat ${party!.you}`);
    } else if (message.t === "lobby") {
        // Held Views End With Their Game
        if (message.phase !== "game") party!.held = {};
        party!.lobby = message as LobbyMessage;
        followPhase(message as LobbyMessage);
        changed();
    } else if (message.t === "ping") {
        send(peer, { t: "pong", at: message.at });
        party!.board?.lag(party!.you!, message.lag);
        if (typeof message.ping === "number") party!.pings.push(message.ping);
    } else if (message.t === "full" || message.t === "mismatch") lost(message.t);
    else if (message.t === "bye") lost("ended");
    else {
        // Folded Into One Whole View Until A Board Exists
        if (message.t === "view" && !party!.board) {
            const view = message as ViewMessage;
            party!.held.view = { ...view, patch: { set: patched(party!.held.view?.patch.set ?? {}, view.patch) } };
        }
        party!.board?.receive(message as BoardMessage);
    }
};

const followPhase = (lobby: Lobby) => {
    // A Friend's Page Draws The Host's Game, Never Runs It
    if (lobby.phase === "game" && !party!.board) {
        const module = games.find((candidate) => candidate.id === lobby.game);
        const canvas = document.getElementById("board") as HTMLCanvasElement | null;

        // A Late Joiner's Board Waits Until The Party Shows
        if (!module || party!.you == null || !canvas) return;
        party!.board = createBoard({ host: false, module, canvas, you: party!.you, nameOf, send: (message, fast) => send(party!.host, { t: "input", m: message }, fast) }) as EitherBoard;
        party!.startedAt = now();
        note(`Started ${module.title}`);
        if (party!.held.view) party!.board.receive(party!.held.view);
    } else if (lobby.phase !== "game" && party!.board) {
        note(`Ended ${titleOf(lobby.game)} After ${durationText(now() - party!.startedAt)}`);
        party!.board.stop();
        party!.board = null;
        party!.held = {};
    }
};

// A Pick The Game Offers, Else Its First
const offered = (choices: Choice[] | undefined, id: string) => (choices?.some((choice) => choice.id === id) ? id : (choices?.[0]?.id ?? ""));

// Host Picks A Length Or Board, Everyone Agrees Again
const pick = (field: "length" | "map", id: string) => {
    const game = games.find((candidate) => candidate.id === party?.game);
    const choices = field === "length" ? game?.lengths : game?.maps;
    if (!party?.isHost || party.phase !== "lobby" || party[field] === id || !choices?.some((choice) => choice.id === id)) return;
    for (const player of party.players.values()) player.ready = player.bot;
    party.startsAt = null;
    party[field] = id;
    checkStart();
    changed();
};

const markActive = () => {
    if (!party) return;
    if (party.isHost) return active(party.players.get(0));
    if (now() - party.lastAlive < aliveEvery) return;
    party.lastAlive = now();
    send(party.host, { t: "alive" });
};

// Once A Burst, With What Windows Thinks Of The Page
let refusedAt = -Infinity;
document.addEventListener("pointerlockerror", () => {
    if (now() - refusedAt > 5000) note(`Failed To Capture The Mouse, The Page ${document.hasFocus() ? "Has" : "Lacks"} Focus`);
    refusedAt = now();
});
for (const kind of ["pointermove", "pointerdown", "keydown", "wheel"]) addEventListener(kind, markActive, { passive: true, capture: true });

const stopAll = () => {
    if (!party) return;
    clearInterval(party.timer);
    party.board?.stop();
    const peers = party.isHost ? [...party.peers.values()] : [party.host].filter(Boolean) as Peer[];

    // Goodbye Over Every Open Channel, Then Closed
    for (const peer of peers) send(peer, { t: "bye" });
    setTimeout(() => peers.forEach((peer) => peer.connection?.close()), 300);
    party = null;
};

// Page.js Holds Back A Party Started Before This Line
queueMicrotask(() => window.letsPlayLoaded?.());

window.letsPlay = {
    start: (dotnet, isHost, name, version, installId) => {
        stopAll();
        party = { dotnet, isHost, name: cleanName(name), version: String(version), installId: String(installId), peers: new Map(), players: new Map(), host: null, phase: "lobby", game: games[0]?.id ?? "", length: offered(games[0]?.lengths, ""), map: offered(games[0]?.maps, ""), startsAt: null, board: null, held: {}, freed: new Map(), you: isHost ? 0 : null, lastAlive: 0, hostLostAt: null, showing: false, route: null, detail: null, pings: [], minuteAt: now(), startedAt: now() };
        if (isHost) party.players.set(0, newPlayer(0, party.name, null, party.installId));
        party.timer = setInterval(tick, 1000);
        void measurePage();
        changed();
    },
    link: (id, ice) => {
        if (!party) return;
        const config: RTCConfiguration = JSON.parse(ice);
        let peer = party.isHost ? party.peers.get(id) : party.host;
        if (!peer) {
            peer = { id, config, signals: Promise.resolve(), since: now() };
            if (party.isHost) party.peers.set(id, peer);
            else party.host = peer;
            return connect(peer);
        }

        // Fresh Credentials Each Link, Then New Paths Found With Them
        peer.config = config;
        const broken = ["closed", "failed"].includes(peer.connection?.connectionState as string) || peer.reliable?.readyState === "closed";
        if (party.isHost && broken) {
            peer.connection?.close();
            signalOut(peer, { fresh: true });
            return connect(peer);
        }

        try {
            peer.connection!.setConfiguration({ ...config, bundlePolicy: "max-bundle" });
        } catch {
            // Kept As It Was, The Restart Still Runs
        }

        if (party.isHost) peer.connection!.restartIce();
    },
    signal: (id, json) => {
        const peer = party?.isHost ? party.peers.get(id) : party?.host;
        if (!peer || peer.id !== id) return;
        try {
            signalIn(peer, JSON.parse(json));
        } catch {
            // Not A Signal
        }
    },
    left: (id) => party?.isHost && drop(id, false, true, "Their Link Ended"),
    stop: stopAll,
    ready: (ready) => {
        if (!party) return;
        if (party.isHost) setReady(party.players.get(0), ready);
        else send(party.host, { t: "ready", ready });
    },
    choose: (id) => {
        if (!party?.isHost || party.phase !== "lobby" || !games.some((game) => game.id === id)) return;
        if (party.game !== id) {
            // A New Game Needs Everyone To Agree Again
            for (const player of party.players.values()) player.ready = player.bot;
            party.startsAt = null;
        }

        party.game = id;
        // Length And Board Stay When The New Game Offers Them
        const game = games.find((candidate) => candidate.id === id);
        party.length = offered(game?.lengths, party.length);
        party.map = offered(game?.maps, party.map);
        checkStart();
        changed();
    },
    length: (id) => pick("length", id),
    map: (id) => pick("map", id),
    look: (shape, colour) => {
        if (!party) return;
        if (party.isHost) {
            claim(party.players.get(0), "shape", shape);
            claim(party.players.get(0), "colour", colour);
        } else send(party.host, { t: "look", shape: shape ?? undefined, colour: colour ?? undefined });
    },
    bot: seatBot,
    lobby: () => {
        if (!party?.isHost || party.phase !== "game") return;
        note("Went Back To The Lobby");
        endGame();
    },
    peek: () => (party ? { phase: party.phase, you: party.you, players: party.isHost ? party.players.size : (party.lobby?.players?.length ?? 0), board: party.board?.peek() ?? null } : null),
    copy: (text) => navigator.clipboard?.writeText(text).then(() => true, () => false) ?? false,
    fullScreen: () => document.getElementById("board")?.requestFullscreen?.().catch(() => {}),
};

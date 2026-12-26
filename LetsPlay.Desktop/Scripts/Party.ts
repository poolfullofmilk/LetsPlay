import { looks, playerColours, playerShapes, useLooks } from "./Games/Players.ts";
import { durationText } from "./Games/Theme.ts";
import { hats } from "./Games/Toon.ts";
import treasureTrail from "./Games/TreasureTrail/TreasureTrail.ts";
import { createBoard, hostFrame, mostLag, patched } from "./Board.ts";
import type { BoardMessage, BoardView, GuestBoard, HostBoard, PageInput, Thumbs, ViewMessage } from "./Board.ts";
import cursorParty from "./Games/CursorParty/CursorParty.ts";
import type { CursorPartyView } from "./Games/CursorParty/CursorParty.ts";
import type { Choice, Effect, GameModule, Likes, Tally } from "./Games/Contract.ts";
import { qualityName } from "./Games/Quality.ts";
import type { QualityName } from "./Games/Quality.ts";

type Game = GameModule<{ effects: Effect[] }, BoardView, unknown>;

type EitherBoard = HostBoard & GuestBoard;

export interface DotNetReference {
    invokeMethodAsync(method: string, ...args: unknown[]): Promise<unknown>;
}

type Phase = "lobby" | "game";

export interface Signal {
    fresh?: boolean;
    description?: RTCSessionDescriptionInit | null;
    candidate?: RTCIceCandidateInit;
}

interface Peer {
    id: number;
    config: RTCConfiguration;
    signals: Promise<void>;
    connection?: RTCPeerConnection;
    reliable?: RTCDataChannel | null;
    dots?: RTCDataChannel | null;
    logged?: RTCPeerConnectionState;
    since: number;
    upOnce?: boolean;
    retried?: boolean;
}

export interface Player {
    slot: number;
    name: string;
    installId: string;
    peerId: number | null;
    bot: boolean;
    ready: boolean;
    away: boolean;
    watching: boolean;
    reconnecting: boolean;
    heldUntil: number;
    shape: number;
    colour: number;
    hat: number;
    ping: number | null;
    route: "Relayed" | "Direct" | null;
    detail: string | null;
    pings: number[];
    trips: number[];
    lag: number;
    lastInput: number;
    measuredAt: number;
    follows: boolean;
    key: string;
    told: string;
}

type LobbyPlayer = Pick<Player, "slot" | "name" | "bot" | "shape" | "colour" | "hat" | "ready" | "away" | "watching" | "reconnecting" | "ping" | "route">;

type Lobby = {
    phase: Phase;
    hostSlot: number;
    game: string;
    length: string;
    map: string;
    games: (Pick<Game, "id" | "title" | "fewest" | "most"> & { lengths: Choice[]; maps: Choice[] })[];
    startsIn: number | null;
    players: LobbyPlayer[];
};

type LobbyMessage = { t: "lobby" } & Lobby;

interface Estate {
    ids: { [slot: number]: string };
    map: string | null;
    skip: string[];
    surprises: boolean;
    freed: Pick<Player, "slot" | "name" | "installId" | "shape" | "colour" | "hat">[];
}

type Will = { slot: number; keys: string[]; estate?: Estate };

type WireMessage =
    | { t: "hello"; name: string; id: string; version: string; protocol: number }
    | { t: "welcome"; slot: number; protocol: number; nonce: string }
    | LobbyMessage
    | { t: "ping"; at: number; lag: number; ping: number | null }
    | { t: "pong"; at: unknown }
    | { t: "full" }
    | { t: "mismatch" }
    | { t: "bye" }
    | { t: "input"; m: PageInput }
    | { t: "ready"; ready: boolean }
    | { t: "look"; shape?: number; colour?: number; hat?: number }
    | { t: "force"; what: "pause" | "end" | "log"; proof: string }
    | { t: "measured"; text: string }
    | { t: "note"; text: string }
    | { t: "alive" }
    | ({ t: "heir" } & Will)
    | { t: "kept"; kept: object | null }
    | BoardMessage;

type CandidateStats = { candidateType?: string; protocol?: string; relayProtocol?: string };

type HeardMessage = { t?: unknown; [field: string]: unknown };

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
    map: string | null;
    startsAt: number | null;
    skip: string[];
    surprises: boolean;
    practice: string | null;
    nonce: string;
    counted: string;
    pickCounted: string;
    heir: number | null;
    will: Will | null;
    kept: object | null;
    handing: boolean;
    ended: boolean;
    resumeAt: number | null;
    board: EitherBoard | null;
    held: { view?: ViewMessage };
    freed: Map<number, Player>;
    you: number | null;
    lastAlive: number;
    hostLostAt: number | null;
    showing: boolean;
    route: Player["route"];
    detail: string | null;
    pings: number[];
    minuteAt: number;
    notes: { text: string; at: number }[];
    follows: boolean;
    startedAt: number;
    timer?: ReturnType<typeof setInterval>;
    lobby?: LobbyMessage;
    sent?: string | null;
    shown?: string | null;
}

type OwnLikes = { [game: string]: boolean | undefined };

type StartDetails = [dotnet: DotNetReference, isHost: boolean, name: string, version: string, installId: string];

export interface LetsPlayApi {
    start(...details: StartDetails): void;
    link(id: number, ice: string): void;
    signal(id: number, json: string): void;
    left(id: number): void;
    takeOver(leads: boolean): void;
    stop(): void;
    ready(ready: boolean): void;
    choose(id: string): void;
    length(id: string): void;
    map(id: string): void;
    look(shape: number | null, colour: number | null, hat?: number | null): void;
    skip(ids: string[]): void;
    surprises(on: boolean): void;
    likes(all: Likes, own: OwnLikes): void;
    practice(id: string): void;
    challenge(what: string): string | null;
    force(what: "pause" | "end" | "log", proof: string): void;
    bot(plays: boolean): void;
    lobby(): void;
    vote(what: "pause" | "end"): void;
    peek(): { phase: Phase; you: number | null; players: number; board: unknown } | null;
    copy(text: string): Promise<boolean> | boolean;
    copyPicture(): Promise<boolean> | boolean;
    fullScreen(): Promise<void> | undefined;
}

declare global {
    interface Window {
        letsPlay: LetsPlayApi;
        letsPlayLoaded?: () => void;
        letsPlayStart: (...details: StartDetails) => Promise<void>;

        letsPlaySound?: { effects: number; music: number };
        letsPlayVolume: (effects: number, music: number) => void;
        letsPlayCard?: () => string;
        letsPlayGraphics: (chosen: string | null) => QualityName;
    }
}

const games = [cursorParty, treasureTrail] as Game[];

const holdSeat = 30000;
const handAfter = 8000;
const resumeAfter = 5000;
const awayAfter = 60000;
const startDelay = 3000;
const mostPlayers = 10;
const aliveEvery = 5000;
const measureLeast = 5000;

const retryAfter = 15000;

const protocol = 17;

const tallyKey = "letsPlayTally";
const tallyOf = (): Tally => {
    try {
        const kept: unknown = JSON.parse(globalThis.localStorage?.getItem(tallyKey) ?? "{}");
        return Object.fromEntries(Object.entries(kept ?? {}).filter(([, count]) => Number.isFinite(count)));
    } catch {
        return {};
    }
};
const remember = (tally: Tally) => {
    try {
        globalThis.localStorage?.setItem(tallyKey, JSON.stringify(tally));
    } catch {
    }
};

let likes: Likes = {};
let ownLikes: OwnLikes = {};
const thumbs: Thumbs = { of: (game) => ownLikes[game], press: (game, liked) => void tell("Like", game, liked) };

const ownerKey = "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEiYHj7JlxMWMsGYEqbqSBxJTSOWqziKCKwQfMs54p7SWMdTFpaVsK89Sv9dxBipabFEPS6c7VBaXHJoG7NkmCgw==";
const bytesOf = (text: string) => Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));
const challengeOf = (nonce: string, slot: number, what: string): string => `LetsPlay Owner|${nonce}|${slot}|${what}`;
const isOwner = async (challenge: string, proof: unknown): Promise<boolean> => {
    if (typeof proof !== "string" || proof.length > 200) return false;
    try {
        const key = await crypto.subtle.importKey("spki", bytesOf(ownerKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
        return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, bytesOf(proof), new TextEncoder().encode(challenge));
    } catch {
        return false;
    }
};

const forced = async (player: Player | undefined, what: unknown, proof: unknown) => {
    if (!player || (what !== "pause" && what !== "end" && what !== "log")) return;
    const asked = party;
    if (!(await isOwner(challengeOf(party!.nonce, player.slot, what), proof))) return note(`Refused A Forced ${titled(what)} By ${player.name}`);
    if (party !== asked) return;
    if (what !== "log") return party!.board?.force(what);
    if (player.follows) return;
    for (const { text, at } of party!.notes) send(peerOf(player.slot), { t: "note", text: `${durationText(now() - at)} Earlier, ${text}` });
    player.follows = true;
    note(`Started Sending This Log To ${player.name}, The Owner`);
};

let party: Party | null = null;
const now = () => performance.now();

const cleanName = (typed: unknown) => {
    const name = [...String(typed ?? "").replace(/[\p{Cc}\p{Cf}]/gu, (mark) => (/\s/.test(mark) ? " " : "")).replace(/\s+/g, " ").trim()].slice(0, 16).join("").trim();
    return name ? name[0].toUpperCase() + name.slice(1) : "Friend";
};

const send = (peer: Peer | null | undefined, message: WireMessage, fast = false) => {
    const channel = fast ? peer?.dots : peer?.reliable;
    if (channel?.readyState === "open") channel.send(JSON.stringify(message));
};

const tell = (method: string, ...details: unknown[]) => party?.dotnet.invokeMethodAsync(method, ...details).catch(() => null);

const signalOut = (peer: Peer, message: Signal) => tell("Signal", peer.id, JSON.stringify(message));

const everyone = () => [...(party?.players.values() ?? [])];

const gameOf = (id: string | undefined) => games.find((game) => game.id === id);

const playerOf = (peer: Peer) => everyone().find((player) => player.peerId === peer.id);

const peerOf = (slot: number) => party?.peers.get(party.players.get(slot)?.peerId as number);

const nameOf = (slot: number) => (party?.isHost ? party.players.get(slot) : party?.lobby?.players?.find((player) => player.slot === slot))?.name;

const titleOf = (id: string) => gameOf(id)?.title ?? id;

const notesKept = 300;
const note = (text: string) => {
    if (party?.isHost) {
        party.notes = [...party.notes.slice(1 - notesKept), { text, at: now() }];
        for (const player of everyone()) if (player.follows) send(peerOf(player.slot), { t: "note", text });
    }
    return tell("Note", text);
};

const lost = (reason: string) => tell("Lost", reason);

const titled = (text: string) => text[0].toUpperCase() + text.slice(1);

const pathsOf = (connection: RTCPeerConnection | undefined) => (connection ? `ICE ${titled(connection.iceConnectionState)}, Gathering ${titled(connection.iceGatheringState)}, Signaling ${titled(connection.signalingState)}` : "No Connection");

const pingsText = (pings: number[]) => {
    const taken = pings.splice(0);
    return taken.length ? `${Math.round(taken.reduce((sum, ping) => sum + ping, 0) / taken.length)}ms (${Math.min(...taken)} To ${Math.max(...taken)})` : "No Ping";
};

let measured = false;
let pageText = "";
const measurePage = async () => {
    if (measured) return;
    measured = true;
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const card = window.letsPlayCard?.() || "No WebGL";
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
    pageText = `Measured The Page, ${card}, ${qualityName()} Quality, ${screenSize} At ${frames} Hz, Scale ${Math.round(devicePixelRatio * 100)}%, A 16ms Timer Every ${ticks ? (1000 / ticks).toFixed(1) : "-"}ms, ${pointerLock}`;
    note(pageText);
    send(party?.host, { t: "measured", text: pageText });
};

const connect = (peer: Peer) => {
    const connection = new RTCPeerConnection({ ...peer.config, bundlePolicy: "max-bundle" });
    peer.connection = connection;
    peer.since = now();
    peer.reliable = peer.dots = null;
    connection.onicecandidate = ({ candidate }) => candidate && signalOut(peer, { candidate });
    connection.onconnectionstatechange = () => watch(peer);
    if (party!.isHost) {
        connection.onnegotiationneeded = async () => {
            try {
                await connection.setLocalDescription();
                signalOut(peer, { description: connection.localDescription });
            } catch {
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
        if (!party || !isOurs(peer) || typeof data !== "string" || data.length > 65536) return;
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
    peer.signals = peer.signals
        .then(async () => {
            if (message.fresh && !party!.isHost) {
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

const isOurs = (peer: Peer) => (party?.isHost ? party.peers.get(peer.id) : party?.host) === peer;

const isUp = (peer: Peer) => peer?.connection?.connectionState === "connected" && peer.reliable?.readyState === "open";

const watch = (peer: Peer) => {
    if (!party || !isOurs(peer)) return;
    const up = isUp(peer);
    const state = peer.connection?.connectionState;
    peer.upOnce ||= up;

    if (party.isHost && state === "failed") {
        if (peer.upOnce || peer.retried) peer.connection!.restartIce();
        else return retry(peer);
    }
    if (up && party.handing && !party.ended) {
        party.handing = false;
        tell("Stay");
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
    party.board?.away(player.slot, !up || player.away, !up);
    checkStart();
    changed();
};

const noteLink = (peer: Peer, who: string) => {
    const state = peer.connection?.connectionState;
    if (!state || state === peer.logged) return;
    const recovered = state === "connected" && (peer.logged === "disconnected" || peer.logged === "failed");
    if (recovered) note(`Found The Link To ${who} Connected Again`);
    else if (state === "disconnected" || state === "failed") note(`Found The Link To ${who} ${titled(state)} (${pathsOf(peer.connection)})`);
    peer.logged = state;
};

const retry = (peer: Peer) => {
    peer.retried = true;
    note(`Found The Link To A Joining Friend ${titled(peer.connection?.connectionState ?? "new")} After ${durationText(now() - peer.since)} (${pathsOf(peer.connection)}), Trying Once More`);
    peer.connection?.close();
    signalOut(peer, { fresh: true });
    connect(peer);
};

const turnAway = (peer: Peer, message: WireMessage) => {
    send(peer, message);
    party!.peers.delete(peer.id);
    setTimeout(() => {
        peer.connection?.close();
        tell("Drop", peer.id);
    }, 500);
};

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
    hostSlot: party!.you!,
    game: party!.game,
    length: party!.length,
    map: mapOf(),
    games: games.map(({ id, title, fewest, most, lengths, maps, lastsFor }) => ({ id, title, fewest, most, lengths: (lengths ?? []).map((length) => ({ ...length, about: lastsFor?.(length.id, party!.players.size) ?? length.about })), maps: maps ?? [] })),
    startsIn: party!.startsAt ? Math.max(0, (party!.startsAt - now()) / 1000) : null,
    players: everyone()
        .sort((first, second) => first.slot - second.slot)
        .map(({ slot, name, bot, shape, colour, hat, ready, away, watching, reconnecting, ping, route }) => ({ slot, name, bot, shape, colour, hat, ready, away, watching, reconnecting, ping: party!.phase === "lobby" ? ping : null, route })),
});

const show = (lobby: Lobby | undefined) => {
    if (!lobby || party!.you == null) return;
    const json = JSON.stringify(lobby);
    if (json === party!.shown) return;
    party!.shown = json;
    useLooks(Object.fromEntries(lobby.players.map((player) => [player.slot, { shape: player.shape, colour: player.colour, hat: player.hat }])));
    tell("Show", JSON.stringify({ ...lobby, you: party!.you, shapes: playerShapes, colours: playerColours, hats }));
};

const freeOf = (key: "shape" | "colour", slot: number) => {
    const taken = new Set(everyone().map((player) => player[key]));
    return taken.has(slot % looks.length) ? looks.findIndex((look, index) => !taken.has(index)) : slot % looks.length;
};

const claim = (player: Player | undefined, key: "shape" | "colour", index: unknown) => {
    if (!player || party!.phase !== "lobby" || !Number.isInteger(index) || !looks[index as number]) return;
    if (everyone().some((other) => other !== player && other[key] === index)) return;
    player[key] = index as number;
    changed();
};

const wear = (player: Player | undefined, hat: unknown) => {
    if (!player || party!.phase !== "lobby" || !Number.isInteger(hat) || !hats[hat as number]) return;
    player.hat = hat as number;
    changed();
};

const dress = (player: Player | undefined, look: HeardMessage) => {
    claim(player, "shape", look.shape);
    claim(player, "colour", look.colour);
    wear(player, look.hat);
};

const freeName = (name: string) => {
    const taken = new Set(everyone().map((other) => other.name));
    let seatName = name;
    for (let count = 2; taken.has(seatName); count++) seatName = `${name} ${count}`;
    return seatName;
};

const freeSeats = () => Array.from({ length: mostPlayers }, (_, index) => index).filter((seat) => !party!.players.has(seat));

const botSeat = () => everyone().find((player) => player.bot);

const seatBot = (plays: boolean) => {
    if (!party?.isHost || party.phase !== "lobby" || plays === Boolean(botSeat())) return;
    const [slot] = freeSeats();
    if (!plays) dropBot();
    else if (slot !== undefined) party.players.set(slot, newBot(slot));
    checkStart();
    changed();
};

const newBot = (slot: number): Player => ({ ...newPlayer(slot, freeName("Bot"), null, ""), bot: true, ready: true, hat: 1 + (slot % (hats.length - 1)) });

const dropBot = () => {
    const slot = botSeat()?.slot;
    if (slot === undefined) return;
    party!.players.delete(slot);
    party!.board?.leave(slot);
};

const newKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));

const newPlayer = (slot: number, name: string, peerId: number | null, installId: string): Player => ({ slot, name, installId, peerId, bot: false, ready: false, away: false, watching: party!.phase === "game", reconnecting: false, heldUntil: 0, shape: freeOf("shape", slot), colour: freeOf("colour", slot), hat: 0, ping: null, route: null, detail: null, pings: [], trips: [], lag: 0, lastInput: now(), measuredAt: 0, follows: false, key: newKey(), told: "" });

const welcome = (peer: Peer, hello: HeardMessage) => {
    const name = cleanName(hello.name);
    if (hello.protocol !== protocol) {
        note(`Turned Away ${name}, Another Version (${typeof hello.version === "string" ? hello.version.slice(0, 20) : "Older"})`);
        return turnAway(peer, { t: "mismatch" });
    }

    const installId = typeof hello.id === "string" ? hello.id.slice(0, 64) : "";
    let player = playerOf(peer);

    const held = player ?? everyone().find((other) => other.slot !== party!.you && installId !== "" && other.installId === installId);
    if (held) {
        if (held.peerId !== peer.id) drop(held.peerId!, true, false);
        player = held;
        Object.assign(player, { peerId: peer.id, reconnecting: false, heldUntil: 0, lastInput: now(), told: "" });
        party!.board?.away(player.slot, player.away);
        note(`Gave ${player.name} Seat ${player.slot} Back`);
    } else {
        if (!freeSeats().length) dropBot();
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
        if (returning) player.hat = was!.hat;
        if (returning) for (const key of ["shape", "colour"] as const) if (!everyone().some((other) => other[key] === was![key])) player[key] = was![key];
        party!.players.set(slot, player);
        party!.freed.delete(slot);
        party!.board?.join({ slot, name: seatName, returning });
        note(returning ? `Gave ${seatName} Seat ${slot} Back` : `Seated ${seatName} In Seat ${slot}`);
    }

    send(peer, { t: "welcome", slot: player.slot, protocol, nonce: party!.nonce });
    party!.board?.resend(player.slot);
    checkStart();

    changed(true);
};

const freeSeat = (player: Player, why: string) => {
    if (why) note(`Freed ${player.name}'s Seat, ${why}`);
    party!.players.delete(player.slot);
    if (party!.heir === player.slot) party!.heir = null;
    if (party!.phase === "game") party!.freed.set(player.slot, player);
    party!.board?.leave(player.slot);
};

const drop = (id: number, tellApp: boolean, frees = true, why = "") => {
    const peer = party?.peers.get(id);
    if (!peer) return;
    party!.peers.delete(id);
    peer.connection?.close();
    const player = playerOf(peer);
    if (player && frees) freeSeat(player, why);

    if (tellApp) tell("Drop", id);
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
    party!.board?.away(player.slot, away, player.reconnecting);
    checkStart();
    changed();
};

const levelHost = () => {
    const lags = everyone().filter((player) => player.peerId !== null && player.trips.length && !player.reconnecting && !player.away).map((player) => player.lag).sort((one, other) => one - other);
    const host = party!.players.get(party!.you!)!;
    host.lag = lags[(lags.length - 1) >> 1] ?? hostFrame;
    party!.board?.lag(host.slot, host.lag);
};

const checkStart = () => {
    const game = gameOf(party!.game);
    const playing = everyone().filter((player) => !player.away);
    const fits = game && playing.length >= game.fewest && party!.players.size <= game.most;
    const ready = playing.every((player) => player.ready && !player.reconnecting);
    party!.startsAt = party!.phase === "lobby" && fits && ready ? (party!.startsAt ?? now() + startDelay) : null;
};

const nameHeir = () => {
    const friends = everyone().filter((player) => isUp(peerOf(player.slot)!));
    const heir = friends.find((player) => player.slot === party!.heir) ?? friends.filter((player) => !player.away).sort((one, other) => one.lag - other.lag)[0];
    if (!heir || friends.length < 2) return;
    if (party!.heir !== heir.slot) for (const player of everyone()) player.key = newKey();
    party!.heir = heir.slot;
    const people = everyone().filter((player) => !player.bot);
    const estate: Estate = {
        ids: Object.fromEntries(people.map((player) => [player.slot, player.installId])),
        map: party!.map,
        skip: party!.skip,
        surprises: party!.surprises,
        freed: [...party!.freed.values()].map(({ slot, name, installId, shape, colour, hat }) => ({ slot, name, installId, shape, colour, hat })),
    };
    for (const player of friends) {
        const will: Will = player === heir ? { slot: heir.slot, keys: people.filter((other) => other !== heir).map((other) => other.key), estate } : { slot: heir.slot, keys: [player.key] };
        const json = JSON.stringify(will);
        if (player.told === json) continue;
        player.told = json;
        send(peerOf(player.slot), { t: "heir", ...will });
        if (player === heir) send(peerOf(player.slot), { t: "kept", kept: party!.kept });
    }
};

const keep = (kept: object | null) => {
    party!.kept = structuredClone(kept);
    if (party!.heir !== null) send(peerOf(party!.heir), { t: "kept", kept });
};

const handOver = (slot: number, keys: string[]) => {
    party!.handing = true;
    note("Started Looking For The Next Host");
    tell("HandOver", slot, keys, party!.ended);
};

const followHeir = (): boolean => {
    const { will, lobby } = party!;
    const here = (lobby?.players ?? []).filter((player) => !player.bot && !player.reconnecting && player.slot !== lobby!.hostSlot);
    if (!will || (will.slot === party!.you && !will.estate) || here.length < 2 || !here.some((player) => player.slot === will.slot)) return false;
    handOver(will.slot, will.keys);
    return true;
};

const hostLeft = () => {
    party!.ended = true;
    party!.hostLostAt ??= now();
    if (!party!.handing && !followHeir()) lost("ended");
};

const followLost = () => {
    const friends = everyone().filter((player) => player.peerId !== null);
    if (party!.handing || party!.heir === null || friends.length < 2) return;
    if (friends.every((player) => player.reconnecting && now() > player.heldUntil - holdSeat + handAfter)) handOver(party!.heir, [party!.players.get(party!.you!)!.key]);
};

const inherit = ({ will, kept, lobby, you, ended }: Party) => {
    const { ids, map, skip, surprises, freed } = will!.estate!;
    const { players, freed: left } = party!;
    party!.you = you;
    players.clear();
    for (const { slot, name, bot, shape, colour, hat, away } of lobby!.players) {
        const waits = slot !== you && !bot;
        const player: Player = { ...newPlayer(slot, name, null, ids[slot] ?? ""), bot, shape, colour, hat, away, ready: bot, reconnecting: waits, heldUntil: waits ? now() + holdSeat : 0 };
        (ended && slot === lobby!.hostSlot ? left : players).set(slot, player);
    }
    for (const seat of freed) left.set(seat.slot, { ...newPlayer(seat.slot, seat.name, null, seat.installId), ...seat });
    Object.assign(party!, { game: lobby!.game, length: lobby!.length, map, skip, surprises });
    if (lobby!.phase === "game" && kept) Object.assign(party!, { phase: "game", kept, resumeAt: now() + resumeAfter });
};

const resume = () => {
    if (party!.resumeAt === null || (now() < party!.resumeAt && everyone().some((player) => player.reconnecting))) return;
    party!.resumeAt = null;
    try {
        startGame(structuredClone(party!.kept));
    } catch {
        note("Failed To Go On With The Game");
        endGame();
    }
};

const startGame = (kept: object | null = null) => {
    const module = gameOf(party!.game)!;
    levelHost();
    party!.phase = "game";
    party!.startsAt = null;
    party!.startedAt = now();
    if (!kept) party!.freed.clear();
    for (const player of everyone()) if (player.ready && !player.reconnecting) Object.assign(player, { away: false, lastInput: now() });
    for (const player of everyone()) Object.assign(player, { ready: player.bot, watching: false });
    const players = everyone().sort((first, second) => first.slot - second.slot).map(({ slot, name, bot, away, reconnecting }) => ({ slot, name, bot, away: away || reconnecting }));
    party!.board = createBoard({
        host: true,
        module,
        canvas: document.getElementById("board") as HTMLCanvasElement,
        you: party!.you!,
        players,
        seed: crypto.getRandomValues(new Uint32Array(1))[0] || 1,
        length: party!.length,
        map: mapOf(),
        skip: party!.skip,
        only: party!.practice ?? undefined,
        surprises: party!.surprises && !party!.practice,
        tally: tallyOf(),
        remember,
        likes,
        thumbs,
        kept,
        keep,
        lags: Object.fromEntries(everyone().map((player) => [player.slot, player.lag])),
        send: (slot, message, fast) => send(peerOf(slot), message, fast),
        over: endGame,
        note,
        nameOf,
    }) as EitherBoard;
    note(`${kept ? "Went On With" : "Started"} ${module.title} With ${players.map((player) => player.name).join(", ")}`);
    changed();
};

const endGame = () => {
    note(`Ended ${titleOf(party!.game)} After ${durationText(now() - party!.startedAt)}`);
    party!.board?.stop();
    party!.board = null;
    party!.phase = "lobby";
    party!.resumeAt = null;
    keep(null);
    for (const player of everyone()) player.watching = false;
    if (party!.practice) return void tell("Practised");
    checkStart();
    changed();
};

const countStats = async () => {
    const seen = party!.board?.seen() as Partial<CursorPartyView> | null | undefined;
    if (!seen || party!.practice || !Array.isArray(seen.players)) return;
    const pickKey = `${party!.startedAt} ${seen.picked?.game}`;
    if (seen.picked && party!.pickCounted !== pickKey) {
        party!.pickCounted = pickKey;
        tell("Picked", seen.picked.game, seen.picked.over);
    }
    const bots = new Set((party!.isHost ? everyone() : (party!.lobby?.players ?? [])).filter((player) => player.bot).map((player) => player.slot));
    const people = seen.players.filter((player) => !bots.has(player.slot) && !player.gone);
    const results = seen.phase === "results" ? seen.results : null;
    const key = `${party!.startedAt} ${results ? seen.played?.length : seen.phase}`;
    if (party!.counted === key || (!results && seen.phase !== "podium")) return;
    party!.counted = key;
    const nameAt = (slot: number) => people.find((player) => player.slot === slot)?.name;
    const standings = people.filter((player) => !player.watching).map((player) => ({ name: player.name, rank: (seen.treasure?.held[player.slot] ?? 0) * 1000 + player.score }));
    const best = Math.max(...standings.map((player) => player.rank));
    const rows = results ? results.rows.filter((row) => nameAt(row.slot)).map((row) => ({ name: nameAt(row.slot)!, won: row.place === 1, result: row.result, score: row.score })) : standings.map((player) => ({ name: player.name, won: player.rank === best, result: "", score: null }));
    const beaten = (await tell("Count", JSON.stringify({ game: results?.game ?? "", rows }))) as string[] | null;
    if (results && beaten?.length) party?.board?.celebrate({ game: results.game, names: beaten });
};

const tick = async () => {
    if (!party) return;
    const mine = party;
    void countStats();
    if (!party.isHost) {
        const lostFor = party.hostLostAt === null ? 0 : now() - party.hostLostAt;
        if (lostFor > holdSeat) lost("lost");
        else if (lostFor > handAfter && !party.handing) followHeir();
        if (party.host && isUp(party.host)) {
            await followRoute(party.host, party, "The Host");
            if (party !== mine) return;
        }

        minute();
        if (party.lobby) followPhase(party.lobby);
        return;
    }

    for (const peer of party.peers.values()) {
        const waited = now() - peer.since;
        if (!peer.upOnce && !peer.retried && waited > retryAfter) retry(peer);
        else if (waited > holdSeat && !playerOf(peer)) {
            note("Let A Joining Friend Go, Not Seated Within 30s");
            drop(peer.id, true);
        }
    }
    for (const player of everyone()) {
        const peer = party.peers.get(player.peerId!);
        if (player.reconnecting && now() > player.heldUntil) {
            if (player.peerId === null) freeSeat(player, "Not Back Within 30s");
            else drop(player.peerId, true, true, "Not Back Within 30s");
        } else if (!player.away && !player.bot && now() - player.lastInput > awayAfter) setAway(player, true);
        if (peer && isUp(peer)) {
            send(peer, { t: "ping", at: now(), lag: player.lag, ping: player.ping });
            await followRoute(peer, player, player.name);
            if (party !== mine) return;
        }
    }

    levelHost();
    nameHeir();
    followLost();
    resume();
    if (party.startsAt && now() >= party.startsAt) startGame();
    minute();
    changed();
};

const minute = () => {
    if (now() - party!.minuteAt < 60000) return;
    party!.minuteAt = now();
    const links = party!.isHost
        ? everyone().filter((player) => player.peerId !== null).map((player) => `${player.name} ${player.route ?? "Unlinked"} ${pingsText(player.pings)}`)
        : [`The Host ${party!.route ?? "Unlinked"} ${pingsText(party!.pings)}`];
    const board = party!.board?.measure();
    if (board) send(party!.host, { t: "measured", text: board });
    const parts = [...links, board].filter(Boolean);
    if (parts.length) note(`Measured A Minute, ${parts.join(", ")}`);
};

const followRoute = async (peer: Peer, holder: { route: Player["route"]; detail: string | null }, who: string) => {
    const found = await routeOf(peer.connection!);
    holder.route = found?.route ?? null;
    if (!found || !party || found.detail === holder.detail) return;
    holder.detail = found.detail;
    note(`Linked ${who} ${found.detail}`);
};

const routeOf = async (connection: RTCPeerConnection) => {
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
        const over = (local?.relayProtocol ?? local?.protocol ?? "").toUpperCase();
        return { route, detail: `${route} Over ${over} (${local?.candidateType} To ${remote?.candidateType})` } as const;
    } catch {
        return null;
    }
};

const fromFriend = (peer: Peer, message: HeardMessage, label: string) => {
    const player = playerOf(peer);
    if (label === "dots") {
        if (player && message.t === "input") party!.board?.input(player.slot, message.m);
        return;
    }
    if (message.t === "hello") return welcome(peer, message);
    if (!player) return;
    if (message.t === "ready") setReady(player, message.ready === true);
    else if (message.t === "look") dress(player, message);
    else if (message.t === "force") void forced(player, message.what, message.proof);
    else if (message.t === "alive") active(player);
    else if (message.t === "pong" && typeof message.at === "number") {
        const roundTrip = Math.max(0, now() - message.at);
        player.ping = Math.round(roundTrip);
        player.pings.push(player.ping);
        player.trips = [...player.trips.slice(-7), roundTrip];
        player.lag = Math.min(mostLag, Math.min(...player.trips) / 2 + hostFrame);
        party!.board?.lag(player.slot, player.lag);
    } else if (message.t === "input") {
        party!.board?.input(player.slot, message.m);
    } else if (message.t === "measured" && typeof message.text === "string" && now() - player.measuredAt > measureLeast) {
        player.measuredAt = now();
        note(`${player.name}: ${message.text.slice(0, 300)}`);
    } else if (message.t === "bye") drop(peer.id, true, true, "They Left");
};

const fromHost = (peer: Peer, message: HeardMessage, label: string) => {
    if (label === "dots") return party!.board?.dots(message as BoardMessage);
    if (message.t === "welcome" && Number.isInteger(message.slot)) {
        if (message.protocol !== protocol) return lost("mismatch");
        party!.you = message.slot as number;
        party!.nonce = String(message.nonce);
        note(`Took Seat ${party!.you}`);
        if (pageText) send(peer, { t: "measured", text: pageText });
    } else if (message.t === "lobby") {
        if (message.phase !== "game") party!.held = {};
        party!.lobby = message as LobbyMessage;
        followPhase(message as LobbyMessage);
        changed();
    } else if (message.t === "ping") {
        send(peer, { t: "pong", at: message.at });
        party!.board?.lag(party!.you!, message.lag);
        if (typeof message.ping === "number") party!.pings.push(message.ping);
    } else if (message.t === "heir" && Number.isInteger(message.slot) && Array.isArray(message.keys)) {
        party!.will = { slot: message.slot as number, keys: message.keys.map(String), estate: message.estate as Estate | undefined };
    } else if (message.t === "kept") {
        party!.kept = message.kept as object | null;
    } else if (message.t === "note") {
        if (party!.follows) note(`The Host: ${String(message.text)}`);
    } else if (message.t === "full" || message.t === "mismatch") lost(message.t);
    else if (message.t === "bye") hostLeft();
    else {
        if (message.t === "view" && !party!.board) {
            const view = message as ViewMessage;
            party!.held.view = { ...view, patch: { set: patched(party!.held.view?.patch.set ?? {}, view.patch) } };
        }
        party!.board?.receive(message as BoardMessage);
    }
};

const followPhase = (lobby: Lobby) => {
    if (lobby.phase === "game" && !party!.board) {
        const module = gameOf(lobby.game);
        const canvas = document.getElementById("board") as HTMLCanvasElement | null;

        if (!module || party!.you == null || !canvas) return;
        party!.board = createBoard({ host: false, module, canvas, you: party!.you, nameOf, thumbs, send: (message, fast) => send(party!.host, { t: "input", m: message }, fast) }) as EitherBoard;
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

const firstLength = "10";

const offered = (choices: Choice[] | undefined, id: string) => (choices?.some((choice) => choice.id === id) ? id : (choices?.[0]?.id ?? ""));

const mapOf = () => gameOf(party!.game)!.mapFor?.(party!.players.size, party!.map) ?? "";

const unready = () => {
    for (const player of everyone()) player.ready = player.bot;
    party!.startsAt = null;
};

const pick = (field: "length" | "map", id: string) => {
    const game = gameOf(party?.game);
    const choices = field === "length" ? game?.lengths : game?.maps;
    if (!party?.isHost || party.phase !== "lobby" || (field === "map" ? mapOf() : party.length) === id || !choices?.some((choice) => choice.id === id && party!.players.size <= (choice.most ?? Infinity))) return;
    unready();
    party[field] = id;
    checkStart();
    changed();
};

const markActive = () => {
    if (!party) return;
    if (party.isHost) return active(party.players.get(party.you!));
    if (now() - party.lastAlive < aliveEvery) return;
    party.lastAlive = now();
    send(party.host, { t: "alive" });
};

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

    for (const peer of peers) send(peer, { t: "bye" });
    setTimeout(() => peers.forEach((peer) => peer.connection?.close()), 300);
    party = null;
};

const start = (...[dotnet, isHost, name, version, installId]: StartDetails) => {
    stopAll();
    party = { dotnet, isHost, name: cleanName(name), version: String(version), installId: String(installId), peers: new Map(), players: new Map(), host: null, phase: "lobby", game: games[0].id, length: offered(games[0].lengths, firstLength), map: null, startsAt: null, skip: [], surprises: false, practice: null, nonce: crypto.randomUUID(), counted: "", pickCounted: "", heir: null, will: null, kept: null, handing: false, ended: false, resumeAt: null, notes: [], follows: false, board: null, held: {}, freed: new Map(), you: isHost ? 0 : null, lastAlive: 0, hostLostAt: null, showing: false, route: null, detail: null, pings: [], minuteAt: now(), startedAt: now() };
    if (isHost) party.players.set(0, newPlayer(0, party.name, null, party.installId));
    party.timer = setInterval(tick, 1000);
    void measurePage();
    changed();
};

queueMicrotask(() => window.letsPlayLoaded?.());

window.letsPlay = {
    start,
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
        }

        if (party.isHost) peer.connection!.restartIce();
    },
    signal: (id, json) => {
        const peer = party?.isHost ? party.peers.get(id) : party?.host;
        if (!peer || peer.id !== id) return;
        try {
            signalIn(peer, JSON.parse(json));
        } catch {
        }
    },
    left: (id) => {
        if (party?.isHost) drop(id, false, true, "Their Link Ended");
        else if (party) hostLeft();
    },
    takeOver: (leads) => {
        const was = party;
        if (!was) return;
        start(was.dotnet, leads, was.name, was.version, was.installId);
        if (leads) inherit(was);
        else party!.hostLostAt = now();
    },
    stop: stopAll,
    ready: (ready) => {
        if (!party) return;
        if (party.isHost) setReady(party.players.get(party.you!), ready);
        else send(party.host, { t: "ready", ready });
    },
    choose: (id) => {
        if (!party?.isHost || party.phase !== "lobby" || !gameOf(id)) return;
        if (party.game !== id) unready();
        party.game = id;
        party.length = offered(gameOf(id)?.lengths, party.length);
        checkStart();
        changed();
    },
    length: (id) => pick("length", id),
    map: (id) => pick("map", id),
    look: (shape, colour, hat) => {
        if (!party) return;
        const look = { shape: shape ?? undefined, colour: colour ?? undefined, hat: hat ?? undefined };
        if (party.isHost) dress(party.players.get(party.you!), look);
        else send(party.host, { t: "look", ...look });
    },
    skip: (ids) => {
        if (party?.isHost) party.skip = ids;
    },
    surprises: (on) => {
        if (party?.isHost) party.surprises = on;
    },
    likes: (all, own) => {
        [likes, ownLikes] = [all, own];
    },
    practice: (id) => {
        if (!party?.isHost || party.phase !== "lobby") return;
        Object.assign(party, { practice: id, game: games[0].id });
        for (const slot of [1, 2, 3]) party.players.set(slot, newBot(slot));
        const waiting = setInterval(() => {
            if (party?.practice === id && !document.getElementById("board")) return;
            clearInterval(waiting);
            if (party?.practice === id && party.phase === "lobby") startGame();
        }, 50);
    },
    challenge: (what) => (party?.you == null ? null : challengeOf(party.nonce, party.you, what)),
    force: (what, proof) => {
        if (!party) return;
        party.follows ||= what === "log";
        if (party.isHost) void forced(party.players.get(party.you!), what, proof);
        else send(party.host, { t: "force", what, proof });
    },
    bot: seatBot,
    lobby: () => {
        if (!party?.isHost || party.phase !== "game") return;
        note("Went Back To The Lobby");
        endGame();
    },
    vote: (what) => party?.board?.say({ kind: "vote", what }),
    peek: () => (party ? { phase: party.phase, you: party.you, players: party.isHost ? party.players.size : (party.lobby?.players?.length ?? 0), board: party.board?.peek() ?? null } : null),
    copy: (text) => navigator.clipboard?.writeText(text).then(() => true, () => false) ?? false,
    copyPicture: () => {
        const picture = new Promise<Blob>((resolve, reject) => document.querySelector<HTMLCanvasElement>("#board")?.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No Picture")))));
        return navigator.clipboard.write([new ClipboardItem({ "image/png": picture })]).then(() => true, () => false);
    },
    fullScreen: () => document.getElementById("board")?.requestFullscreen?.().catch(() => {}),
};

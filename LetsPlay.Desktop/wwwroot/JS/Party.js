// The Party On This Page: Links, Lobby, Pings, Board
import { lookOf } from "./Games/Players.js";
import { createBoard } from "./Board.js";

// A Game That Fails To Load Is Left Out
const gamePaths = ["./Games/CursorParty/CursorParty.js", "./Games/WhosDriving.js"];
const games = (await Promise.all(gamePaths.map((path) => import(path).then((module) => module.default, () => null)))).filter(Boolean);

const holdSeat = 30000;
const awayAfter = 60000;
const startDelay = 3000;
const mostPlayers = 8;
const aliveEvery = 5000;
const silentFor = 3000;

let party = null;
const now = () => performance.now();

const cleanName = (typed) => {
    // No Control Or Direction Marks, 16 Letters At Most
    const name = [...String(typed ?? "").replace(/[\p{Cc}\p{Cf}]/gu, (mark) => (/\s/.test(mark) ? " " : "")).replace(/\s+/g, " ").trim()].slice(0, 16).join("").trim();
    return name ? name[0].toUpperCase() + name.slice(1) : "Friend";
};

const send = (peer, message, fast = false) => {
    const channel = fast ? peer?.dots : peer?.reliable;
    if (channel?.readyState === "open") channel.send(JSON.stringify(message));
};

const signalOut = (peer, message) => party?.dotnet.invokeMethodAsync("Signal", peer.id, JSON.stringify(message)).catch(() => {});

const playerOf = (peer) => [...(party?.players.values() ?? [])].find((player) => player.peerId === peer.id);

const peerOf = (slot) => party?.peers.get(party.players.get(slot)?.peerId);

const nameOf = (slot) => (party?.isHost ? party.players.get(slot) : party?.lobby?.players?.find((player) => player.slot === slot))?.name;

// Links

const connect = (peer) => {
    const connection = new RTCPeerConnection({ ...peer.config, bundlePolicy: "max-bundle" });
    peer.connection = connection;
    peer.reliable = peer.dots = null;
    connection.onicecandidate = ({ candidate }) => candidate && signalOut(peer, { candidate });
    connection.onconnectionstatechange = () => watch(peer);
    if (party.isHost) {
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

const wire = (peer, channel) => {
    if (channel.label !== "reliable" && channel.label !== "dots") return channel.close();
    peer[channel.label] = channel;
    channel.onopen = () => {
        watch(peer);
        if (!party.isHost && channel.label === "reliable") send(peer, { t: "hello", name: party.name });
    };
    channel.onclose = () => watch(peer);
    channel.onmessage = ({ data }) => {
        // A Party Just Ended Still Hears Its Links For 300 Ms
        if (!party || typeof data !== "string" || data.length > 65536) return;
        let message;
        try {
            message = JSON.parse(data);
        } catch {
            return;
        }

        if (message && typeof message === "object") (party?.isHost ? fromFriend : fromHost)(peer, message, channel.label);
    };
};

const signalIn = (peer, message) => {
    // Applied In Order, One At A Time
    peer.signals = peer.signals
        .then(async () => {
            if (message.fresh && !party.isHost) {
                peer.connection?.close();
                return connect(peer);
            }

            const connection = peer.connection;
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

const isUp = (peer) => peer?.connection?.connectionState === "connected" && peer.reliable?.readyState === "open";

const watch = (peer) => {
    if (!party) return;
    const up = isUp(peer);
    const state = peer.connection?.connectionState;

    // Lost Paths Come Back Over The Same Link First
    if (party.isHost && state === "failed") peer.connection.restartIce();
    if (!party.isHost) {
        party.hostLostAt = up ? null : (party.hostLostAt ?? now());
        return;
    }

    const player = playerOf(peer);
    if (!player || player.reconnecting === !up) return;
    player.reconnecting = !up;
    player.heldUntil = up ? 0 : now() + holdSeat;
    // A Dropped Link Sits Out Like Away, Or It Stood Still For 30 S, Still It, Still On The Hill
    party.board?.away(player.slot, !up || player.away);
    checkStart();
    changed();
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

const lobbyOf = () => ({
    phase: party.phase,
    game: party.game,
    games: games.map(({ id, title, fewest, most }) => ({ id, title, fewest, most })),
    startsIn: party.startsAt ? Math.max(0, (party.startsAt - now()) / 1000) : null,
    players: [...party.players.values()]
        .sort((first, second) => first.slot - second.slot)
        .map(({ slot, name, ready, away, watching, reconnecting, ping, route }) => ({ slot, name, ...lookOf(slot), ready, away, watching, reconnecting, ping, route })),
});

const show = (lobby) => {
    if (!lobby || party.you == null) return;
    const json = JSON.stringify(lobby);
    if (json === party.shown) return;
    party.shown = json;
    party.dotnet.invokeMethodAsync("Show", JSON.stringify({ ...lobby, you: party.you })).catch(() => {});
};

const newPlayer = (slot, name, peerId) => ({ slot, name, peerId, ready: false, away: false, watching: party.phase === "game", reconnecting: false, heldUntil: 0, ping: null, route: null, lag: 0, lastInput: now(), heardAt: now() });

const welcome = (peer, typed) => {
    const name = cleanName(typed);
    let player = playerOf(peer);

    // Back Within 30 S, Even Restarted, Keeps The Seat
    const gone = (other) => other.slot !== 0 && other.name === name && (other.reconnecting || now() - other.heardAt > silentFor);
    const held = player ?? [...party.players.values()].find(gone);
    if (held) {
        if (held.peerId !== peer.id) drop(held.peerId, true, false);
        player = held;
        Object.assign(player, { peerId: peer.id, reconnecting: false, heldUntil: 0, lastInput: now(), heardAt: now() });
        party.board?.away(player.slot, player.away);
    } else {
        // A Seat Freed In This Game Waits For Its Owner's Name, A Newcomer Takes One Nobody Played In While Any Is Left
        const free = [1, 2, 3, 4, 5, 6, 7].filter((seat) => !party.players.has(seat));
        const slot = free.find((seat) => party.freed.get(seat) === name) ?? free.find((seat) => !party.freed.has(seat)) ?? free[0];
        if (slot == null || party.players.size >= mostPlayers) {
            send(peer, { t: "full" });
            return drop(peer.id, true);
        }

        player = newPlayer(slot, name, peer.id);
        party.players.set(slot, player);
        party.freed.delete(slot);
        party.board?.join({ slot, name });
    }

    send(peer, { t: "welcome", slot: player.slot });
    party.board?.resend(player.slot);
    checkStart();

    // A Returning Friend Needs The Lobby Again
    changed(true);
};

const drop = (id, tellApp, freeSeat = true) => {
    const peer = party?.peers.get(id);
    if (!peer) return;
    party.peers.delete(id);
    peer.connection?.close();
    const player = playerOf(peer);
    if (player && freeSeat) {
        party.players.delete(player.slot);
        if (party.board) party.freed.set(player.slot, player.name);
        party.board?.leave(player.slot);
    }

    if (tellApp) party.dotnet.invokeMethodAsync("Drop", id).catch(() => {});
    checkStart();
    changed();
};

const setReady = (player, ready) => {
    if (!player || party.phase !== "lobby" || player.ready === ready) return;
    player.ready = ready;
    checkStart();
    changed();
};

const active = (player) => {
    if (!player) return;
    player.lastInput = now();
    if (player.away) setAway(player, false);
};

const setAway = (player, away) => {
    player.away = away;
    party.board?.away(player.slot, away);
    checkStart();
    changed();
};

const checkStart = () => {
    // Everyone Here And Ready, In Numbers The Game Allows
    const game = games.find((candidate) => candidate.id === party.game);
    const playing = [...party.players.values()].filter((player) => !player.away);
    const fits = game && playing.length >= game.fewest && party.players.size <= game.most;
    const ready = playing.every((player) => player.ready && !player.reconnecting);
    party.startsAt = party.phase === "lobby" && fits && ready ? (party.startsAt ?? now() + startDelay) : null;
};

const startGame = () => {
    const module = games.find((candidate) => candidate.id === party.game);
    party.phase = "game";
    party.startsAt = null;
    party.freed.clear();
    // Ready Means Here: Waiting A Minute For Slower Friends Benches Nobody, Only Someone Away And Not Ready Starts Away
    for (const player of party.players.values()) if (player.ready && !player.reconnecting) Object.assign(player, { away: false, lastInput: now() });
    for (const player of party.players.values()) Object.assign(player, { ready: false, watching: false });
    const players = [...party.players.values()].sort((first, second) => first.slot - second.slot).map(({ slot, name, away, reconnecting }) => ({ slot, name, away: away || reconnecting }));
    party.board = createBoard({
        host: true,
        module,
        canvas: document.getElementById("board"),
        you: 0,
        players,
        seed: crypto.getRandomValues(new Uint32Array(1))[0] || 1,
        lags: Object.fromEntries([...party.players.values()].map((player) => [player.slot, player.lag])),
        send: (slot, message, fast) => send(peerOf(slot), message, fast),
        over: endGame,
        nameOf,
    });
    changed();
};

const endGame = () => {
    party.board?.stop();
    party.board = null;
    party.phase = "lobby";
    for (const player of party.players.values()) player.watching = false;
    checkStart();
    changed();
};

const tick = async () => {
    if (!party) return;
    if (!party.isHost) {
        if (party.hostLostAt != null && now() - party.hostLostAt > holdSeat) party.dotnet.invokeMethodAsync("Lost", "lost").catch(() => {});
        // A Restarted Friend's Canvas Comes After The First Lobby Message, So The Board Is Tried Again Here
        if (party.lobby) followPhase(party.lobby);
        return;
    }

    for (const player of party.players.values()) {
        const peer = party.peers.get(player.peerId);
        if (player.reconnecting && now() > player.heldUntil) drop(player.peerId, true);
        else if (!player.away && now() - player.lastInput > awayAfter) setAway(player, true);
        if (peer && isUp(peer)) {
            send(peer, { t: "ping", at: now(), lag: player.lag });
            player.route = await routeOf(peer.connection);
            // The Party May Have Ended While That Waited
            if (!party) return;
        }
    }

    if (party.startsAt && now() >= party.startsAt) startGame();
    changed();
};

const routeOf = async (connection) => {
    // The Pair In Use: Relayed Through TURN, Or Direct
    try {
        const report = await connection.getStats();
        let pair;
        report.forEach((stat) => {
            if (stat.type === "transport" && stat.selectedCandidatePairId) pair = report.get(stat.selectedCandidatePairId);
        });
        if (!pair) return null;
        const local = report.get(pair.localCandidateId);
        const remote = report.get(pair.remoteCandidateId);
        return local?.candidateType === "relay" || remote?.candidateType === "relay" ? "Relayed" : "Direct";
    } catch {
        return null;
    }
};

// Messages

const fromFriend = (peer, message, label) => {
    const player = playerOf(peer);
    if (label === "dots") return;
    if (player) player.heardAt = now();
    if (message.t === "hello") return welcome(peer, message.name);
    if (!player) return;
    if (message.t === "ready") setReady(player, message.ready === true);
    else if (message.t === "alive") active(player);
    else if (message.t === "pong" && typeof message.at === "number") {
        const roundTrip = Math.max(0, now() - message.at);
        player.ping = Math.round(roundTrip);
        player.lag = Math.min(150, roundTrip / 2 + 16);
        party.board?.lag(player.slot, player.lag);
    } else if (message.t === "input") {
        // Reports Repeat Without Input, So They Never Clear Away
        party.board?.input(player.slot, message.m);
    } else if (message.t === "bye") drop(peer.id, true);
};

const fromHost = (peer, message, label) => {
    if (label === "dots") return party.board?.dots(message);
    if (message.t === "welcome" && Number.isInteger(message.slot)) party.you = message.slot;
    else if (message.t === "lobby") {
        party.lobby = message;
        followPhase(message);
        changed();
    } else if (message.t === "ping") {
        send(peer, { t: "pong", at: message.at });
        party.board?.lag(party.you, message.lag);
    } else if (message.t === "full") party.dotnet.invokeMethodAsync("Lost", "full").catch(() => {});
    else if (message.t === "bye") party.dotnet.invokeMethodAsync("Lost", "ended").catch(() => {});
    else {
        // Kept For A Board Still Waiting On Its Lobby
        if (message.t === "view") party.held.view = message;
        party.board?.receive(message);
    }
};

const followPhase = (lobby) => {
    // A Friend's Page Draws The Host's Game, Never Runs It
    if (lobby.phase === "game" && !party.board) {
        const module = games.find((candidate) => candidate.id === lobby.game);
        const canvas = document.getElementById("board");

        // A Late Joiner's Board Waits Until The Party Shows
        if (!module || party.you == null || !canvas) return;
        party.board = createBoard({ host: false, module, canvas, you: party.you, nameOf, send: (message) => send(party.host, { t: "input", m: message }) });
        for (const message of Object.values(party.held)) party.board.receive(message);
    } else if (lobby.phase !== "game" && party.board) {
        party.board.stop();
        party.board = null;
        party.held = {};
    }
};

const markActive = () => {
    if (!party) return;
    if (party.isHost) return active(party.players.get(0));
    if (now() - party.lastAlive < aliveEvery) return;
    party.lastAlive = now();
    send(party.host, { t: "alive" });
};

for (const kind of ["pointermove", "pointerdown", "keydown", "wheel"]) addEventListener(kind, markActive, { passive: true, capture: true });

const stopAll = () => {
    if (!party) return;
    clearInterval(party.timer);
    party.board?.stop();
    const peers = party.isHost ? [...party.peers.values()] : [party.host].filter(Boolean);

    // Goodbye Over Every Open Channel, Then Closed
    for (const peer of peers) send(peer, { t: "bye" });
    setTimeout(() => peers.forEach((peer) => peer.connection?.close()), 300);
    party = null;
};

// Page.js Holds Back A Party Started Before This Line
queueMicrotask(() => window.letsPlayLoaded?.());

window.letsPlay = {
    start: (dotnet, isHost, name) => {
        stopAll();
        party = { dotnet, isHost, name: cleanName(name), peers: new Map(), players: new Map(), host: null, phase: "lobby", game: games[0]?.id ?? "", startsAt: null, board: null, held: {}, freed: new Map(), you: isHost ? 0 : null, lastAlive: 0, hostLostAt: null, showing: false };
        if (isHost) party.players.set(0, newPlayer(0, party.name, null));
        party.timer = setInterval(tick, 1000);
        changed();
    },
    link: (id, ice) => {
        if (!party) return;
        const config = JSON.parse(ice);
        let peer = party.isHost ? party.peers.get(id) : party.host;
        if (!peer) {
            peer = { id, config, signals: Promise.resolve() };
            if (party.isHost) party.peers.set(id, peer);
            else party.host = peer;
            return connect(peer);
        }

        // Fresh Credentials Each Link, Then New Paths Found With Them
        peer.config = config;
        const broken = ["closed", "failed"].includes(peer.connection?.connectionState) || peer.reliable?.readyState === "closed";
        if (party.isHost && broken) {
            peer.connection?.close();
            signalOut(peer, { fresh: true });
            return connect(peer);
        }

        try {
            peer.connection.setConfiguration({ ...config, bundlePolicy: "max-bundle" });
        } catch {
            // Kept As It Was, The Restart Still Runs
        }

        if (party.isHost) peer.connection.restartIce();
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
    left: (id) => party?.isHost && drop(id, false),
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
            for (const player of party.players.values()) player.ready = false;
            party.startsAt = null;
        }

        party.game = id;
        checkStart();
        changed();
    },
    lobby: () => {
        if (!party?.isHost || party.phase !== "game") return;
        endGame();
    },
    peek: () => (party ? { phase: party.phase, you: party.you, players: party.isHost ? party.players.size : (party.lobby?.players?.length ?? 0), board: party.board?.peek() ?? null } : null),
    copy: (text) => navigator.clipboard?.writeText(text).then(() => true, () => false) ?? false,
    fullScreen: () => document.getElementById("board")?.requestFullscreen?.().catch(() => {}),
};

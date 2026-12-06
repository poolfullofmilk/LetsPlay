import { drawMarker, lookOf } from "./Players.js";
import { between, newSeed, pick, seeded, shuffle, whole } from "./Random.js";
import { touches } from "./Runner.js";
import { boardHeight, boardWidth, colours, depths, drawBoxes, drawHud, drawShadows, drawSurface, drawText, hudHeight, pillHeight, radii, sizes, tagHeight, textWidth } from "./Theme.js";
import { boards, drawIcon, landmarkRadius } from "./WhosDrivingBoards.js";

// Phase Lengths In Milliseconds
export const phaseLengths = { roles: 5000, drive: 45000, replay: 10000, claims: 30000, talk: 60000, vote: 20000, reveal: 10000, final: 10000 };

// The Shared Cursor
export const cursorSpeed = 700;
export const cursorRadius = 10;

// Leg Lengths, A Saboteur Gets One Of 4 S
const shortestLeg = 3000;
const longestLeg = 6000;
const saboteurLeg = 4000;
const sampleMilliseconds = 100;
const shortestHop = 640;

// Neutral Leg Tones, Never A Player's Colour
const legTones = ["#e0e0e0", "#8a8a8a", "#c8b898", "#8ea4ba", "#b39fb5", "#9cb49c"];

const afterDrive = ["replay", "claims", "talk", "vote", "reveal"];
const none = { mode: "none" };

const playerOf = (state, slot) => state.players.find((player) => player.slot === slot);

const present = (state, slot) => {
    const player = playerOf(state, slot);
    return Boolean(player) && !player.away && !player.gone;
};

const enter = (state, phase, now) => {
    state.phase = phase;
    state.endsAt = now + phaseLengths[phase];
};

const legAt = (legs, now) => legs.find((leg) => now >= leg.start && now < leg.end) ?? legs.at(-1);

// Leg Index At A Moment, The Last Past The End
const legIndexAt = (legs, time) => {
    const index = legs.findIndex((leg) => time < leg.end);
    return index === -1 ? legs.length - 1 : index;
};

const distanceBetween = (from, to) => Math.hypot(to.x - from.x, to.y - from.y);

// Everyone Sabotages Once Before Anyone Does Twice
const drawSaboteurs = (state, count) => {
    const chosen = [];
    const waiting = () => state.bag.find((slot) => state.members.includes(slot) && !chosen.includes(slot));
    while (chosen.length < Math.min(count, state.members.length)) {
        let next = waiting();
        if (next === undefined) {
            // A Fresh Bag Queues Behind Whoever Still Waits
            const fresh = state.players.filter((player) => !player.gone && !state.bag.includes(player.slot)).map((player) => player.slot);
            state.bag.push(...shuffle(state.random, fresh));
            next = waiting();
        }
        if (next === undefined) break;
        chosen.push(next);
        state.bag.splice(state.bag.indexOf(next), 1);
    }
    return chosen;
};

// A Start, Then 4 Landmarks, No Hop Too Short
const chooseRoute = (random, board) => {
    for (let attempt = 0; ; attempt++) {
        const [start, ...route] = shuffle(random, [...board.landmarks.keys()]).slice(0, 5);
        const stops = [start, ...route].map((index) => board.landmarks[index]);
        const hops = route.map((index, stop) => distanceBetween(stops[stop], stops[stop + 1]));
        if (Math.min(...hops) >= shortestHop || attempt === 60) return { start, route };
    }
};

// Even Shares As Far As Each Player's Leg Count Allows
const shareOut = (bounds) => {
    const total = phaseLengths.drive;
    const clamp = (bound, level) => Math.min(bound.most, Math.max(bound.least, level));
    let low = 0;
    let high = total;
    for (let halving = 0; halving < 40; halving++) {
        const level = (low + high) / 2;
        if (bounds.reduce((sum, bound) => sum + clamp(bound, level), 0) < total) low = level;
        else high = level;
    }
    const shares = bounds.map((bound) => Math.floor(clamp(bound, high)));
    // Leftover Milliseconds Go To Whoever Has Room
    let left = total - shares.reduce((sum, share) => sum + share, 0);
    for (let index = 0; left > 0; index = (index + 1) % shares.length) {
        if (shares[index] < bounds[index].most) {
            shares[index] += 1;
            left -= 1;
        }
    }
    return shares;
};

// About Ten Legs, The Count That Splits Time Most Evenly
const planShares = (random, drivers, saboteurs) => {
    const even = phaseLengths.drive / drivers.length;
    let best = null;
    for (const count of [10, 9, 11, 8, 12, 13, 14, 15]) {
        const fewest = Math.floor(count / drivers.length);
        if (fewest === 0) continue;
        const extra = shuffle(random, drivers).slice(0, count % drivers.length);
        const bounds = drivers.map((slot) => {
            const legs = fewest + (extra.includes(slot) ? 1 : 0);
            const least = legs * shortestLeg + (saboteurs.includes(slot) ? saboteurLeg - shortestLeg : 0);
            return { slot, legs, least, most: legs * longestLeg };
        });
        const least = bounds.reduce((sum, bound) => sum + bound.least, 0);
        const most = bounds.reduce((sum, bound) => sum + bound.most, 0);
        if (least > phaseLengths.drive || most < phaseLengths.drive) continue;
        const shares = shareOut(bounds);
        const unevenness = Math.max(...shares.map((share) => Math.abs(share - even)));
        if (!best || unevenness < best.unevenness - 1) best = { bounds, shares, unevenness };
    }
    return best;
};

// A Share Cut Into Legs, Saboteur's First Lasts 4 S
const cut = (random, share, legs, saboteur) => {
    const lengths = [];
    let left = share;
    for (let after = legs - 1; after > 0; after--) {
        const least = Math.max(lengths.length === 0 && saboteur ? saboteurLeg : shortestLeg, left - after * longestLeg);
        const most = Math.min(longestLeg, left - after * shortestLeg);
        const length = Math.round(between(random, least, most));
        lengths.push(length);
        left -= length;
    }
    return [...lengths, left];
};

// A Random Order, Nobody Twice In A Row If Avoidable
const orderLegs = (random, pieces) => {
    const left = shuffle(random, pieces);
    const ordered = [];
    while (left.length > 0) {
        const previous = ordered.at(-1)?.slot;
        const countOf = (slot) => left.filter((piece) => piece.slot === slot).length;
        // Whoever Holds Over Half The Legs Left Must Go Now
        const crowded = left.find((piece) => piece.slot !== previous && countOf(piece.slot) * 2 > left.length);
        const next = crowded ?? left.find((piece) => piece.slot !== previous) ?? left[0];
        ordered.push(next);
        left.splice(left.indexOf(next), 1);
    }
    return ordered;
};

const planLegs = (random, drivers, saboteurs, now) => {
    const { bounds, shares } = planShares(random, drivers, saboteurs);
    const pieces = bounds.flatMap((bound, index) => cut(random, shares[index], bound.legs, saboteurs.includes(bound.slot)).map((length) => ({ slot: bound.slot, length })));
    let start = now;
    return orderLegs(random, pieces).map((piece) => {
        const leg = { slot: piece.slot, start, end: start + piece.length };
        start = leg.end;
        return leg;
    });
};

// Route Points, Then The Vote, Where A Tie Catches Nobody
export const roundPoints = (members, saboteurs, done, votes) => {
    const points = Object.fromEntries(members.map((slot) => [slot, 0]));
    for (const slot of members) {
        if (done && !saboteurs.includes(slot)) points[slot] += 2;
        if (!done && saboteurs.includes(slot)) points[slot] += 3;
    }
    const tally = {};
    for (const target of Object.values(votes)) tally[target] = (tally[target] ?? 0) + 1;
    const most = Math.max(0, ...Object.values(tally));
    const leaders = Object.keys(tally)
        .map(Number)
        .filter((slot) => tally[slot] === most);
    const caught = leaders.length === 1 && saboteurs.includes(leaders[0]) ? leaders[0] : null;
    for (const [voter, target] of Object.entries(votes)) {
        if (caught !== null && saboteurs.includes(target)) points[voter] += 1;
    }
    for (const saboteur of saboteurs) {
        if (saboteur !== caught) points[saboteur] += 2;
    }
    return { points, caught };
};

const startRound = (state, now) => {
    state.round += 1;
    // Away Players Watch This Round, Late Joiners Play From Here
    const playing = state.players.filter((player) => !player.gone && !player.away).map((player) => player.slot);
    state.members = playing.length > 0 ? playing : state.players.filter((player) => !player.gone).map((player) => player.slot);
    state.saboteurs = drawSaboteurs(state, state.members.length >= 6 ? 2 : 1);
    state.roundSeed = newSeed(state.random);
    state.roundRandom = seeded(state.roundSeed);
    state.board = pick(
        state.roundRandom,
        [...boards.keys()].filter((index) => index !== state.board),
    );
    Object.assign(state, chooseRoute(state.roundRandom, boards[state.board]));
    Object.assign(state, { legs: [], reached: 0, done: false, path: [], splashes: [], claims: {}, locked: [], ready: [], votes: {}, points: {}, caught: null });
    enter(state, "roles", now);
};

const beginDrive = (state, now) => {
    enter(state, "drive", now);
    const drivers = state.members.filter((slot) => present(state, slot));
    state.legs = planLegs(state.roundRandom, drivers.length > 0 ? drivers : state.members, state.saboteurs, now);
    const start = boards[state.board].landmarks[state.start];
    state.cursor = { x: start.x, y: start.y };
    state.path = [[start.x, start.y]];
    state.sampleAt = now + sampleMilliseconds;
    state.effects.push({ slot: state.legs[0].slot, kind: "snap", cursor: true, x: start.x, y: start.y });
};

// The Host's Cursor Against Lava And The Next Landmark
const steer = (state, now, cursor) => {
    const board = boards[state.board];
    if (cursor) state.cursor = { x: cursor.x, y: cursor.y };
    while (now >= state.sampleAt) {
        state.path.push([Math.round(state.cursor.x), Math.round(state.cursor.y)]);
        state.sampleAt += sampleMilliseconds;
    }
    // Lava Sends The Cursor Back To The Last Landmark Touched
    if (board.lava.some((pool) => touches(state.cursor, cursorRadius, pool))) {
        const back = board.landmarks[state.reached === 0 ? state.start : state.route[state.reached - 1]];
        state.splashes.push([state.path.length, Math.round(state.cursor.x), Math.round(state.cursor.y)]);
        state.cursor = { x: back.x, y: back.y };
        state.effects.push({ slot: legAt(state.legs, now).slot, kind: "snap", cursor: true, x: back.x, y: back.y }, { kind: "sound", name: "splash" });
        return;
    }
    // Only The Next Landmark Counts
    if (distanceBetween(state.cursor, board.landmarks[state.route[state.reached]]) <= landmarkRadius + cursorRadius) {
        state.reached += 1;
        state.done = state.reached === state.route.length;
        state.effects.push({ kind: "sound", name: state.done ? "finish" : "hit" });
    }
};

const endDrive = (state, now) => {
    state.path.push([Math.round(state.cursor.x), Math.round(state.cursor.y)]);
    // A Route Done Early Drops The Legs Never Driven
    state.legs = state.legs.filter((leg) => leg.start < now).map((leg) => ({ ...leg, end: Math.min(leg.end, now) }));
    if (!state.done) state.effects.push({ kind: "sound", name: "crash" });
    enter(state, "replay", now);
};

const beginClaims = (state, now) => {
    // Claims Start As The Truth
    state.claims = Object.fromEntries(state.members.map((slot) => [slot, state.legs.flatMap((leg, index) => (leg.slot === slot ? [index] : []))]));
    enter(state, "claims", now);
};

const beginReveal = (state, now) => {
    const { points, caught } = roundPoints(state.members, state.saboteurs, state.done, state.votes);
    for (const player of state.players) player.score += points[player.slot] ?? 0;
    Object.assign(state, { points, caught });
    state.effects.push({ kind: "sound", name: caught === null ? "miss" : "tag" });
    enter(state, "reveal", now);
};

const nextPhase = {
    roles: beginDrive,
    drive: endDrive,
    replay: beginClaims,
    claims: (state, now) => enter(state, "talk", now),
    talk: (state, now) => enter(state, "vote", now),
    vote: beginReveal,
    reveal: (state, now) => {
        if (state.round < state.rounds) startRound(state, now);
        else {
            enter(state, "final", now);
            state.effects.push({ kind: "sound", name: "win" });
        }
    },
    final: (state) => {
        state.phase = "done";
    },
};

const endsEarly = (state) => {
    if (state.phase === "drive") return state.done;
    const here = state.members.filter((slot) => present(state, slot));
    if (state.phase === "claims") return here.every((slot) => state.locked.includes(slot));
    if (state.phase === "talk") return here.every((slot) => state.ready.includes(slot));
    return false;
};

const nameOf = (view, slot) => view.players.find((player) => player.slot === slot)?.name ?? "Someone";

const namesOf = (view, slots) => slots.map((slot) => nameOf(view, slot)).join(" And ");

const claimersOf = (view, leg) => view.players.filter((player) => view.claims[player.slot]?.includes(leg)).map((player) => player.slot);

const legSeconds = (leg) => `${((leg.end - leg.start) / 1000).toFixed(1)} s`;

const hudLines = (view, now) => {
    const board = boards[view.board];
    if (view.phase === "roles") return { title: `Round ${view.round} Of ${view.rounds}`, rule: `${board.name}, Touch ${view.route.length} Landmarks In Order` };
    if (view.phase === "drive") return { title: `Leg ${legIndexAt(view.legs, now) + 1} Of ${view.legs.length}`, rule: `${view.reached} Of ${view.route.length} Landmarks` };
    if (view.phase === "replay") return { title: "Replay", rule: view.done ? "Route Done" : "Route Failed" };
    if (view.phase === "claims") return { title: "Claims", rule: "Mark The Legs You Drove" };
    if (view.phase === "talk") return { title: "Talk", rule: view.saboteurCount === 2 ? "Who Are The Saboteurs" : "Who Is The Saboteur" };
    if (view.phase === "vote") return { title: "Vote", rule: "One Name, Never Your Own" };
    if (view.phase === "reveal") return { title: "Reveal", rule: `${namesOf(view, view.saboteurs)} ${view.saboteurs.length === 2 ? "Were The Saboteurs" : "Was The Saboteur"}` };
    return { title: "Final Standings", rule: "Who's Driving" };
};

const drawBadge = (context, x, y, text, fill) => {
    const width = Math.max(tagHeight, textWidth(context, text, sizes.label, 700) + 24);
    drawBoxes(context, [{ x: x - width / 2, y: y - tagHeight / 2, width, height: tagHeight, radius: tagHeight / 2 }], { fill, depth: null });
    drawText(context, text, x, y + 1, { size: sizes.label, weight: 700, colour: colours.chrome, align: "center" });
};

const circleBox = (x, y, radius) => ({ x: x - radius, y: y - radius, width: radius * 2, height: radius * 2, radius });

// Pads, Names And Route Badges
const drawLandmarks = (context, board, view, now) => {
    const onRouteOf = (index) => index === view.start || view.route.includes(index);
    drawShadows(
        context,
        board.landmarks.filter((landmark, index) => onRouteOf(index)).map((landmark) => circleBox(landmark.x, landmark.y, landmarkRadius)),
    );
    const reached = view.reached ?? 0;
    board.landmarks.forEach((landmark, index) => {
        const stop = view.route.indexOf(index);
        const onRoute = onRouteOf(index);
        context.globalAlpha = onRoute ? 1 : 0.4;
        context.fillStyle = colours.lifted;
        context.beginPath();
        context.arc(landmark.x, landmark.y, landmarkRadius, 0, Math.PI * 2);
        context.fill();
        drawIcon(context, landmark.icon, landmark.x, landmark.y, onRoute ? colours.text : colours.textSoft);
        drawText(context, landmark.name, landmark.x, landmark.y + landmarkRadius + 24, { size: sizes.label, weight: 700, colour: colours.textSoft, align: "center" });
        context.globalAlpha = 1;
        // The Next Landmark Breathes Slowly While Driving
        if (stop === reached && view.phase === "drive") {
            context.lineWidth = 5;
            context.strokeStyle = colours.accent;
            context.globalAlpha = 0.6 + 0.4 * Math.sin(now / 320);
            context.beginPath();
            context.arc(landmark.x, landmark.y, landmarkRadius + 10, 0, Math.PI * 2);
            context.stroke();
            context.globalAlpha = 1;
        }
        if (stop >= 0) drawBadge(context, landmark.x + 40, landmark.y - 40, String(stop + 1), stop < reached ? colours.good : colours.accent);
        if (index === view.start) drawBadge(context, landmark.x, landmark.y - landmarkRadius - 26, "Start", colours.text);
    });
};

const drawMud = (context, zones) => {
    context.save();
    context.fillStyle = colours.warning;
    for (const zone of zones) {
        context.globalAlpha = 0.14;
        context.beginPath();
        context.roundRect(zone.x, zone.y, zone.width, zone.height, radii.panel);
        context.fill();
        // Speckles So Mud Reads Apart From Lava
        context.globalAlpha = 0.28;
        context.beginPath();
        for (let row = 0; zone.y + 16 + row * 26 < zone.y + zone.height - 8; row++) {
            for (let column = 0; zone.x + 16 + column * 30 + (row % 2) * 15 < zone.x + zone.width - 8; column++) {
                const x = zone.x + 16 + column * 30 + (row % 2) * 15;
                const y = zone.y + 16 + row * 26;
                context.moveTo(x + 3, y);
                context.arc(x, y, 3, 0, Math.PI * 2);
            }
        }
        context.fill();
    }
    context.restore();
};

const outlinePool = (context, pool, grow) => {
    if (pool.radius != null) {
        const radius = Math.max(2, pool.radius + grow);
        context.moveTo(pool.x + radius, pool.y);
        context.arc(pool.x, pool.y, radius, 0, Math.PI * 2);
    } else context.roundRect(pool.x - grow, pool.y - grow, Math.max(4, pool.width + grow * 2), Math.max(4, pool.height + grow * 2), Math.max(2, 12 + grow));
};

// Glow, Muted Lava, Slow Warm Core, One Path Each
const drawLava = (context, pools, now) => {
    const layer = (colour, alpha, grow) => {
        context.fillStyle = colour;
        context.globalAlpha = alpha;
        context.beginPath();
        for (const pool of pools) outlinePool(context, pool, grow(pool));
        context.fill();
    };
    layer(colours.danger, 0.12, () => 10);
    layer(colours.danger, 0.55, () => 0);
    layer(colours.warning, 0.16 + 0.04 * Math.sin(now / 700), (pool) => -Math.min(pool.radius ?? Math.min(pool.width, pool.height) / 2, 40) * 0.45);
    context.globalAlpha = 1;
};

// A Dark Halo Instead Of A Blurred Shadow
const drawCursor = (context, cursor, driving) => {
    context.fillStyle = depths.slight.colour;
    context.beginPath();
    context.arc(cursor.x, cursor.y + 2, 20, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(cursor.x, cursor.y, 15, 0, Math.PI * 2);
    context.fillStyle = colours.lifted;
    context.fill();
    context.lineWidth = 4;
    context.strokeStyle = colours.text;
    context.stroke();
    context.beginPath();
    context.arc(cursor.x, cursor.y, 5, 0, Math.PI * 2);
    context.fillStyle = colours.text;
    context.fill();
    // Only The Driver's Own Page Rings It
    if (driving) {
        context.lineWidth = 5;
        context.strokeStyle = colours.accent;
        context.beginPath();
        context.arc(cursor.x, cursor.y, 26, 0, Math.PI * 2);
        context.stroke();
    }
};

// Each Page Keeps Its Own Live Trail Of Cursor Samples
const trail = [];

const drawTrail = (context, cursor, now) => {
    const last = trail.at(-1);
    if (cursor && last && distanceBetween(last, cursor) > 150) trail.length = 0;
    if (cursor && (!last || last.x !== cursor.x || last.y !== cursor.y)) trail.push({ x: cursor.x, y: cursor.y, at: now });
    while (trail.length > 0 && now - trail[0].at > 900) trail.shift();
    context.save();
    context.lineWidth = 5;
    context.lineCap = "round";
    context.strokeStyle = colours.text;
    for (let index = 1; index < trail.length; index++) {
        context.globalAlpha = 0.35 * (1 - (now - trail[index].at) / 900);
        context.beginPath();
        context.moveTo(trail[index - 1].x, trail[index - 1].y);
        context.lineTo(trail[index].x, trail[index].y);
        context.stroke();
    }
    context.restore();
};

const drawSplash = (context, x, y) => {
    context.save();
    context.lineWidth = 4;
    context.strokeStyle = colours.danger;
    context.beginPath();
    context.arc(x, y, 14, 0, Math.PI * 2);
    context.moveTo(x - 7, y - 7);
    context.lineTo(x + 7, y + 7);
    context.moveTo(x + 7, y - 7);
    context.lineTo(x - 7, y + 7);
    context.stroke();
    context.restore();
};

const legColour = (view, leg) => (view.drivers ? lookOf(view.drivers[leg]).colour : legTones[leg % legTones.length]);

// Replay Path, Coloured By Leg, By Driver In The Reveal
const drawPath = (context, view, now) => {
    const driveStart = view.legs[0].start;
    const progress = view.phase === "replay" ? Math.min(1, Math.max(0, (now - view.endsAt + phaseLengths.replay) / (phaseLengths.replay - 1000))) : 1;
    const last = Math.floor(progress * (view.path.length - 1));
    const breaks = new Map(view.splashes.map(([index, x, y]) => [index, { x, y }]));
    const splashes = [];
    context.save();
    context.lineWidth = 6;
    context.lineCap = "round";
    context.lineJoin = "round";
    let runLeg = null;
    for (let index = 1; index <= last; index++) {
        const leg = legIndexAt(view.legs, driveStart + index * sampleMilliseconds);
        if (leg !== runLeg) {
            if (runLeg !== null) context.stroke();
            context.beginPath();
            context.strokeStyle = legColour(view, leg);
            context.moveTo(...view.path[index - 1]);
            runLeg = leg;
        }
        const splash = breaks.get(index);
        if (splash) {
            context.lineTo(splash.x, splash.y);
            context.moveTo(...view.path[index]);
            splashes.push(splash);
        } else context.lineTo(...view.path[index]);
    }
    if (runLeg !== null) context.stroke();
    context.restore();
    for (const splash of splashes) drawSplash(context, splash.x, splash.y);
    // Leg Numbers Where Each Leg Began
    view.legs.forEach((leg, index) => {
        const first = Math.min(view.path.length - 1, Math.ceil((leg.start - driveStart) / sampleMilliseconds));
        if (first > last) return;
        const [x, y] = view.path[first];
        drawLegNumber(context, view, index, x, y);
    });
    if (view.phase === "replay") drawCursor(context, { x: view.path[last][0], y: view.path[last][1] }, false);
};

const drawLegNumber = (context, view, leg, x, y) => {
    context.beginPath();
    context.arc(x, y, 18, 0, Math.PI * 2);
    context.fillStyle = colours.chrome;
    context.fill();
    context.lineWidth = 4;
    context.strokeStyle = legColour(view, leg);
    context.stroke();
    drawText(context, String(leg + 1), x, y + 1, { size: sizes.label, weight: 700, align: "center" });
};

// Legs On Bottom Glass, Claims Above, Drivers Below
const drawTimeline = (context, view, now) => {
    const left = 420;
    const width = 1080;
    const first = view.legs[0].start;
    const span = view.legs.at(-1).end - first;
    const bottom = boardHeight - (hudHeight - pillHeight) / 2;
    const barBottom = bottom - (view.drivers ? 48 : 24);
    const barTop = barBottom - 12;
    const numbersY = barTop - 20;
    const claimsY = numbersY - 34;
    const top = view.claims ? claimsY - 24 : numbersY - 24;
    drawBoxes(context, [{ x: left - 24, y: top, width: width + 48, height: bottom - top, radius: radii.panel }]);
    view.legs.forEach((leg, index) => {
        const x = left + ((leg.start - first) / span) * width;
        const legWidth = Math.max(4, ((leg.end - leg.start) / span) * width - 4);
        const current = view.phase === "drive" && now >= leg.start && now < leg.end;
        context.globalAlpha = view.phase !== "drive" || now >= leg.start ? 1 : 0.3;
        context.fillStyle = legColour(view, index);
        context.beginPath();
        context.roundRect(x, current ? barTop - 4 : barTop, legWidth, current ? 20 : 12, radii.small);
        context.fill();
        context.globalAlpha = 1;
        drawText(context, String(index + 1), x + legWidth / 2, numbersY, { size: sizes.label, weight: current ? 700 : 400, colour: current ? colours.text : colours.textSoft, align: "center" });
        if (view.drivers) drawMarker(context, view.drivers[index], x + legWidth / 2, bottom - 24, 9);
        if (!view.claims) return;
        // Claim Shapes, Red For A Clash, Amber For Nobody
        const claimers = claimersOf(view, index);
        claimers.forEach((slot, order) => drawMarker(context, slot, x + legWidth / 2 + (order - (claimers.length - 1) / 2) * 22, claimsY, 9));
        if (claimers.length !== 1) {
            context.lineWidth = 4;
            context.strokeStyle = claimers.length === 0 ? colours.warning : colours.danger;
            context.beginPath();
            context.roundRect(x - 4, claimsY - 18, legWidth + 8, barBottom + 6 - (claimsY - 18), radii.inner);
            context.stroke();
        }
    });
    // Now Marker While Driving
    if (view.phase === "drive") {
        const x = left + (Math.min(Math.max(now - first, 0), span) / span) * width;
        context.fillStyle = colours.text;
        context.beginPath();
        context.roundRect(x - 2, barTop - 10, 4, 32, 2);
        context.fill();
    }
};

// Light Blue Edges From Soft Gradients, No Blur
const glowDepth = 64;
const glowEdges = [
    [0, 0, 0, glowDepth, 0, 0, boardWidth, glowDepth],
    [0, boardHeight, 0, boardHeight - glowDepth, 0, boardHeight - glowDepth, boardWidth, glowDepth],
    [0, 0, glowDepth, 0, 0, 0, glowDepth, boardHeight],
    [boardWidth, 0, boardWidth - glowDepth, 0, boardWidth - glowDepth, 0, glowDepth, boardHeight],
];

const drawGlow = (context) => {
    for (const [fromX, fromY, toX, toY, x, y, width, height] of glowEdges) {
        const fade = context.createLinearGradient(fromX, fromY, toX, toY);
        fade.addColorStop(0, "rgba(177, 209, 254, 0.35)");
        fade.addColorStop(1, "rgba(177, 209, 254, 0)");
        context.fillStyle = fade;
        context.fillRect(x, y, width, height);
    }
};

const roundPanel = (view, secret, slot) => {
    if (view.phase === "roles") {
        if (!secret) return { title: "Watching", text: "You Play From The Next Round", endsAt: view.endsAt };
        if (!secret.saboteur) return { title: "You Are Honest", text: `Touch The ${view.route.length} Landmarks In Order`, endsAt: view.endsAt };
        return {
            title: secret.partners.length > 0 ? "You Are A Saboteur" : "You Are The Saboteur",
            text: "Make The Route Fail Without Getting Caught",
            items: secret.partners.map((slot) => ({ id: `partner${slot}`, label: nameOf(view, slot), detail: "Saboteur Too", slot })),
            endsAt: view.endsAt,
        };
    }
    if (view.phase === "claims") {
        const lockedIn = `${view.locked.length} Of ${view.players.filter((player) => player.playing).length} Locked In`;
        if (!secret) return { title: "Claims", text: lockedIn, endsAt: view.endsAt };
        const locked = view.locked.includes(slot);
        return {
            title: "Mark The Legs You Drove",
            text: lockedIn,
            items: view.legs.map((leg, index) => {
                const item = { id: `leg${index}`, label: `Leg ${index + 1}`, detail: legSeconds(leg), state: secret.claims.includes(index) ? "on" : "off" };
                if (!locked) item.message = { kind: "claim", leg: index };
                return item;
            }),
            action: locked ? null : { label: "Lock In", message: { kind: "lock" } },
            endsAt: view.endsAt,
        };
    }
    if (view.phase === "talk") {
        return {
            title: "Talk It Over",
            text: `${view.ready.length} Of ${view.players.filter((player) => player.playing).length} Ready`,
            items: view.legs.map((leg, index) => {
                const claimers = claimersOf(view, index);
                const item = { id: `leg${index}`, label: `Leg ${index + 1}`, detail: claimers.length === 0 ? "Nobody" : claimers.map((slot) => nameOf(view, slot)).join(", ") };
                if (claimers.length === 1) item.slot = claimers[0];
                else item.state = claimers.length === 0 ? "orange" : "red";
                return item;
            }),
            action: secret && !view.ready.includes(slot) ? { label: "Ready To Vote", message: { kind: "ready" } } : null,
            endsAt: view.endsAt,
        };
    }
    if (view.phase === "vote") {
        if (!secret) return { title: "Vote", text: `${view.voted.length} Voted`, endsAt: view.endsAt };
        return {
            title: view.saboteurCount === 2 ? "Who Is A Saboteur" : "Who Is The Saboteur",
            text: secret.vote === null ? "One Name, Never Your Own" : `You Voted For ${nameOf(view, secret.vote)}`,
            items: view.players
                .filter((player) => player.playing && player.slot !== slot)
                .map((player) => ({ id: `vote${player.slot}`, label: player.name, slot: player.slot, state: secret.vote === player.slot ? "on" : "off", message: { kind: "vote", slot: player.slot } })),
            endsAt: view.endsAt,
        };
    }
    if (view.phase === "reveal") {
        return {
            title: hudLines(view).rule,
            text: `${view.done ? "Route Done" : "Route Failed"}, ${view.caught === null ? "Nobody Caught" : `${nameOf(view, view.caught)} Caught`}`,
            items: view.players
                .filter((player) => player.playing)
                .sort((first, second) => view.points[second.slot] - view.points[first.slot])
                .map((player) => {
                    const item = { id: `points${player.slot}`, label: player.name, slot: player.slot, detail: `+${view.points[player.slot]}` };
                    if (view.saboteurs.includes(player.slot)) item.state = "red";
                    return item;
                }),
            endsAt: view.endsAt,
        };
    }
    if (view.phase === "final" || view.phase === "done") {
        const best = Math.max(...view.players.map((player) => player.score));
        return {
            title: "Final Standings",
            items: [...view.players]
                .sort((first, second) => second.score - first.score)
                .map((player) => {
                    const item = { id: `score${player.slot}`, label: player.name, slot: player.slot, detail: String(player.score) };
                    if (player.score === best) item.state = "win";
                    return item;
                }),
            endsAt: view.phase === "final" ? view.endsAt : null,
        };
    }
    return null;
};

export default {
    id: "whosDriving",
    title: "Who's Driving",
    fewest: 3,
    most: 8,

    start: (players, { seed, now }) => {
        const random = seeded(seed);
        const state = {
            random,
            effects: [],
            players: players.map((player) => ({ slot: player.slot, name: player.name, score: 0, away: false, gone: false })),
            // One Round Per Player
            rounds: players.length,
            round: 0,
            bag: shuffle(
                random,
                players.map((player) => player.slot),
            ),
            members: [],
            saboteurs: [],
        };
        startRound(state, now);
        return state;
    },

    input: (state, slot, message, now) => {
        if (!state.members.includes(slot) || !message) return state;
        if (state.phase === "claims" && !state.locked.includes(slot)) {
            const claims = state.claims[slot];
            if (message.kind === "claim" && Number.isInteger(message.leg) && message.leg >= 0 && message.leg < state.legs.length) {
                state.claims[slot] = claims.includes(message.leg) ? claims.filter((leg) => leg !== message.leg) : [...claims, message.leg].sort((first, second) => first - second);
            }
            if (message.kind === "lock") state.locked.push(slot);
        }
        if (state.phase === "talk" && message.kind === "ready" && !state.ready.includes(slot)) state.ready.push(slot);
        // One Name Each, Never Your Own
        if (state.phase === "vote" && message.kind === "vote" && message.slot !== slot && state.members.includes(message.slot)) state.votes[slot] = message.slot;
        return state;
    },

    tick: (state, now, positions = {}) => {
        if (state.phase === "drive") steer(state, now, positions.cursor);
        if (state.phase !== "done" && (now >= state.endsAt || endsEarly(state))) nextPhase[state.phase](state, now);
        return state;
    },

    view: (state) => {
        const shown = {
            phase: state.phase,
            round: state.round,
            rounds: state.rounds,
            endsAt: state.endsAt,
            board: state.board,
            start: state.start,
            route: state.route,
            saboteurCount: state.saboteurs.length,
            players: state.players.map((player) => ({ slot: player.slot, name: player.name, score: player.score, away: player.away, gone: player.gone, playing: state.members.includes(player.slot) })),
        };
        // Leg Times Only, Never Who Drives Them
        if (state.phase === "drive" || afterDrive.includes(state.phase)) {
            shown.reached = state.reached;
            shown.legs = state.legs.map((leg) => ({ start: leg.start, end: leg.end }));
        }
        // The Path Only In The Phases That Draw It
        if (afterDrive.includes(state.phase)) Object.assign(shown, { done: state.done, path: state.path, splashes: state.splashes });
        if (state.phase === "claims") shown.locked = [...state.locked];
        if (["talk", "vote", "reveal"].includes(state.phase)) shown.claims = state.claims;
        if (state.phase === "talk") shown.ready = [...state.ready];
        if (state.phase === "vote") shown.voted = Object.keys(state.votes).map(Number);
        if (state.phase === "reveal") Object.assign(shown, { drivers: state.legs.map((leg) => leg.slot), saboteurs: state.saboteurs, votes: state.votes, points: state.points, caught: state.caught });
        return shown;
    },

    secret: (state, slot, now) => {
        if (!state.members.includes(slot)) return null;
        const saboteur = state.saboteurs.includes(slot);
        const shown = { saboteur, partners: saboteur ? state.saboteurs.filter((other) => other !== slot) : [] };
        const leg = state.phase === "drive" ? legAt(state.legs, now) : null;
        if (leg?.slot === slot && now < leg.end) Object.assign(shown, { driving: true, until: leg.end });
        if (state.phase === "claims") shown.claims = state.claims[slot];
        if (state.phase === "vote") shown.vote = state.votes[slot] ?? null;
        return shown;
    },

    control: (view, secret, slot, now) => {
        if (view.phase !== "drive") return none;
        const board = boards[view.board];
        return { mode: "drive", active: Boolean(secret?.driving) && now < secret.until, speed: cursorSpeed, zones: board.mud, at: board.landmarks[view.start] };
    },

    panel: (view, secret, slot) => roundPanel(view, secret, slot),

    draw: (context, view, secret, page) => {
        drawSurface(context);
        const board = boards[view.board];
        const playing = view.phase !== "final" && view.phase !== "done";
        if (playing) {
            board.scenery(context);
            drawMud(context, board.mud);
            drawLava(context, board.lava, page.now);
            drawLandmarks(context, board, view, page.now);
        }
        if (view.path) drawPath(context, view, page.now);
        if (view.legs) drawTimeline(context, view, page.now);
        const driving = view.phase === "drive" && Boolean(secret?.driving) && page.now < secret.until;
        if (view.phase === "drive") {
            const cursor = page.positions?.cursor;
            drawTrail(context, cursor, page.now);
            if (cursor) drawCursor(context, cursor, driving);
            if (driving) drawGlow(context);
        } else trail.length = 0;
        const { title, rule } = hudLines(view, page.now);
        // Scores Show While The Timeline Does Not
        const scores = view.legs ? null : view.players.filter((player) => !player.gone).map((player) => ({ slot: player.slot, name: player.name, value: player.score, away: player.away }));
        drawHud(context, { title, rule, endsAt: view.phase === "done" ? null : view.endsAt, now: page.now, scores, you: page.you ?? page.slot, notice: driving ? { text: "You Drive" } : null });
    },

    join: (state, player) => {
        const known = playerOf(state, player.slot);
        if (known) Object.assign(known, { name: player.name, gone: false, away: false });
        else state.players.push({ slot: player.slot, name: player.name, score: Math.min(...state.players.filter((other) => !other.gone).map((other) => other.score)), away: false, gone: false });
        // A Late Joiner Takes A Random Place In This Bag
        if (!state.bag.includes(player.slot)) state.bag.splice(whole(state.random, 0, state.bag.length), 0, player.slot);
        return state;
    },

    leave: (state, slot) => {
        const player = playerOf(state, slot);
        if (player) player.gone = true;
        state.bag = state.bag.filter((other) => other !== slot);
        return state;
    },

    away: (state, slot, away) => {
        const player = playerOf(state, slot);
        if (player) player.away = away;
        return state;
    },

    over: (state) => state.phase === "done",
};

import { between } from "../Random.js";
import { boardHeight, boardWidth, colours, drawShadows, drawText, ease, hudHeight, sizes } from "../Theme.js";

// Size, Points And Life Of Each Kind
export const kinds = {
    big: { radius: 72, points: 1, life: 2000 },
    medium: { radius: 52, points: 2, life: 2000 },
    small: { radius: 34, points: 3, life: 2000 },
    gold: { radius: 44, points: 5, life: 3000 },
    bomb: { radius: 50, points: -3, life: 2000 },
};

export const length = 45000;
export const spawnsPerSecond = 0.8;
export const claimWindow = 150;
export const missLock = 250;
const goldSpeed = 160;
const spotTries = 12;
const popFor = 800;
const pointer = { mode: "point" };

// Bounces Between Two Edges, Worked Out For Any Moment
const fold = (value, low, high) => {
    const span = high - low;
    const travelled = (((value - low) % (span * 2)) + span * 2) % (span * 2);
    return low + (travelled <= span ? travelled : span * 2 - travelled);
};

// Where A Target Is And How Big At A Moment
export const targetAt = (target, time) => {
    const { radius, life } = kinds[target.kind];
    const age = time - target.born;
    const size = age < 0 || age >= life ? 0 : radius * (1 - age / life);
    if (!target.speedX && !target.speedY) return { x: target.x, y: target.y, radius: size };
    return {
        x: fold(target.x + (target.speedX * age) / 1000, radius, boardWidth - radius),
        y: fold(target.y + (target.speedY * age) / 1000, hudHeight + radius, boardHeight - radius),
        radius: size,
    };
};

const alive = (target, time) => time >= target.born && time < target.born + kinds[target.kind].life;

// The Best Of 12 Spots, Farthest From Pointers And Targets
const spawn = (game, now, positions) => {
    const roll = game.random();
    const kind = roll < 0.12 ? "bomb" : roll < 0.17 ? "gold" : ["big", "medium", "small"][Math.min(2, Math.floor(((roll - 0.17) / 0.83) * 3))];
    const { radius } = kinds[kind];
    const others = [
        ...game.slots.map((slot) => positions[slot]).filter(Boolean),
        ...game.targets.filter((target) => !target.claimedAt && alive(target, now)).map((target) => targetAt(target, now)),
    ];
    let best = null;
    let bestRoom = -1;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        const spot = { x: between(game.random, radius, boardWidth - radius), y: between(game.random, hudHeight + radius, boardHeight - radius) };
        const room = Math.min(Infinity, ...others.map((other) => Math.hypot(other.x - spot.x, other.y - spot.y)));
        if (room > bestRoom) {
            best = spot;
            bestRoom = room;
        }
    }
    const target = { id: game.nextId++, kind, x: Math.round(best.x), y: Math.round(best.y), born: Math.round(now) };
    if (kind === "gold") {
        const angle = game.random() * Math.PI * 2;
        target.speedX = Math.round(Math.cos(angle) * goldSpeed);
        target.speedY = Math.round(Math.sin(angle) * goldSpeed);
    }
    game.targets.push(target);
};

// Three Hits In A Row Double The Next
const award = (game, slot, target, now, effects) => {
    const streak = game.streaks[slot];
    const doubled = streak >= 3;
    const gained = kinds[target.kind].points * (doubled ? 2 : 1);
    game.points[slot] += gained;
    game.hits[slot] += 1;
    game.streaks[slot] = doubled ? 0 : streak + 1;
    const spot = targetAt(target, target.claims[0].seen);
    game.pops.push({ x: Math.round(spot.x), y: Math.round(spot.y), text: `+${gained}`, at: Math.round(now) });
    effects.push({ kind: "sound", name: "hit" });
};

const claim = (target, slot, seen, now) => {
    if (!target.claims) {
        target.claimedAt = now;
        target.claims = [];
    }
    if (!target.claims.some((entry) => entry.slot === slot)) target.claims.push({ slot, seen });
};

const drawTarget = (context, x, y, radius, colour) => {
    for (const [share, fill] of [
        [1, colour],
        [0.66, colours.surface],
        [0.36, colour],
    ]) {
        context.beginPath();
        context.arc(x, y, radius * share, 0, Math.PI * 2);
        context.fillStyle = fill;
        context.fill();
    }
};

const drawBomb = (context, x, y, radius) => {
    context.beginPath();
    for (let corner = 0; corner < 24; corner++) {
        const angle = (corner * Math.PI) / 12;
        const reach = corner % 2 ? radius * 0.74 : radius;
        if (corner === 0) context.moveTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
        else context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
    context.closePath();
    context.fillStyle = colours.danger;
    context.fill();
    context.beginPath();
    context.arc(x, y, radius * 0.4, 0, Math.PI * 2);
    context.fillStyle = "rgba(0, 0, 0, 0.35)";
    context.fill();
};

export default {
    id: "targetRush",
    title: "Target Rush",
    rule: "Small Targets Score More, Bombs Cost 3",

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        nextSpawnAt: goAt,
        nextId: 0,
        targets: [],
        pops: [],
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        hits: Object.fromEntries(slots.map((slot) => [slot, 0])),
        clicks: Object.fromEntries(slots.map((slot) => [slot, 0])),
        streaks: Object.fromEntries(slots.map((slot) => [slot, 0])),
        lockedUntil: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        while (game.nextSpawnAt <= now && game.nextSpawnAt < game.endsAt) {
            spawn(game, now, positions);
            game.nextSpawnAt += (1000 / (spawnsPerSecond * game.slots.length)) * between(game.random, 0.5, 1.5);
        }
        // A Claimed Target Goes To The Earliest Reaction
        for (const target of game.targets) {
            if (!target.claims || target.done || now < target.claimedAt + claimWindow) continue;
            const winner = target.claims.reduce((best, entry) => (entry.seen < best.seen ? entry : best));
            if (target.kind !== "bomb") award(game, winner.slot, target, now, effects);
            target.done = true;
        }
        game.targets = game.targets.filter((target) => !target.done && (target.claims || now < target.born + kinds[target.kind].life + claimWindow));
        game.pops = game.pops.filter((pop) => now < pop.at + popFor);
    },

    click: (game, slot, message, now, effects) => {
        const seen = now - Math.min(Math.max(Number(message.lag) || 0, 0), claimWindow);
        if (!game.slots.includes(slot) || !Number.isFinite(message.x) || !Number.isFinite(message.y)) return;
        if (seen < game.goAt || seen >= game.endsAt || seen < (game.lockedUntil[slot] ?? -Infinity)) return;
        game.clicks[slot] += 1;
        // The Target On Top At The Moment They Saw It
        const target = game.targets.findLast((candidate) => {
            if (!alive(candidate, seen) || (candidate.claimedAt && now > candidate.claimedAt + claimWindow)) return false;
            const spot = targetAt(candidate, seen);
            return Math.hypot(message.x - spot.x, message.y - spot.y) < spot.radius;
        });
        if (target && target.kind !== "bomb") {
            claim(target, slot, seen, now);
            return;
        }
        // A Miss Breaks The Streak And Locks Clicks
        game.streaks[slot] = 0;
        game.lockedUntil[slot] = seen + missLock;
        if (target) {
            game.points[slot] += kinds.bomb.points;
            claim(target, slot, seen, now);
        }
        game.pops.push({ x: Math.round(message.x), y: Math.round(message.y), text: target ? String(kinds.bomb.points) : "Miss", at: Math.round(now) });
        effects.push({ kind: "sound", name: "miss" });
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        targets: game.targets.filter((target) => !target.claimedAt && now < target.born + kinds[target.kind].life),
        pops: game.pops,
        points: game.points,
    }),

    control: () => pointer,

    draw: (context, view, page) => {
        // One Soft Shadow Under Every Target, Then The Rings
        const spots = view.targets.map((target) => ({ kind: target.kind, ...targetAt(target, page.now) })).filter((spot) => spot.radius > 0);
        drawShadows(
            context,
            spots.map((spot) => ({ x: spot.x - spot.radius, y: spot.y - spot.radius, width: spot.radius * 2, height: spot.radius * 2, radius: spot.radius })),
        );
        for (const spot of spots) {
            if (spot.kind === "bomb") drawBomb(context, spot.x, spot.y, spot.radius);
            else drawTarget(context, spot.x, spot.y, spot.radius, spot.kind === "gold" ? colours.warning : colours.accent);
        }
        // Points Rise And Fade, Eased Out
        for (const pop of view.pops) {
            const age = (page.now - pop.at) / popFor;
            if (age < 0 || age >= 1) continue;
            context.globalAlpha = 1 - ease(age);
            const colour = pop.text.startsWith("+") ? colours.good : pop.text === "Miss" ? colours.textSoft : colours.danger;
            drawText(context, pop.text, pop.x, pop.y - ease(age) * 56, { size: sizes.heading, weight: 700, colour, align: "center" });
            context.globalAlpha = 1;
        }
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    // Late Clicks Arrive Up To 150 Ms Late
    done: (game, now) => now >= game.endsAt + claimWindow * 2,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    // Sharpshooter Needs 5 Clicks At Least
    award: (game) => ({
        title: "Sharpshooter",
        lowest: false,
        entries: game.slots
            .filter((slot) => game.clicks[slot] >= 5)
            .map((slot) => {
                const accuracy = game.hits[slot] / game.clicks[slot];
                return { slot, value: accuracy, text: `${Math.round(accuracy * 100)}%` };
            }),
    }),
};

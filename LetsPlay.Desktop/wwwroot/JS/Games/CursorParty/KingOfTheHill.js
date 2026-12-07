import { runnerRadius } from "../Runner.js";
import { colours } from "../Theme.js";

export const length = 45000;
export const largest = 240;
export const smallest = 120;
export const pointsPerSecond = 3;
export const bumpSpeed = 500;
export const shoveSpeed = 1800;
const bumpPause = 250;
export const loopFor = 9000;
const shoveWatch = 600;
const dashSpacing = 1000;

// Hills Stay Clear Of The Bars
export const hillMiddleY = 540;
export const hillReachY = 228;

// Hills Ride One Loop, Opposite Each Other, Shrinking
export const hillsAt = (game, time) => {
    const played = Math.min(Math.max(time - game.goAt, 0), length);
    const radius = largest - ((largest - smallest) * played) / length;
    return [...Array(game.hills).keys()].map((index) => {
        const angle = game.phase + game.turn * (played / loopFor) * Math.PI * 2 + index * Math.PI;
        return { x: 960 + Math.cos(angle) * 560, y: hillMiddleY + Math.sin(angle) * hillReachY, radius };
    });
};

const within = (point, hill) => Math.hypot(point.x - hill.x, point.y - hill.y) <= hill.radius;

const watchShove = (game, by, victim, now, positions, effects) => {
    // Only A Rival On A Hill, One Watch Per Dash
    if (now < (game.shoveAt[by] ?? 0) || !hillsAt(game, now).some((hill) => within(positions[victim], hill))) return;
    game.shoveAt[by] = now + dashSpacing;
    game.shoves.push({ by, victim, until: now + shoveWatch });
    effects.push({ kind: "sound", name: "hit", slot: by });
};

export default {
    id: "kingOfTheHill",
    title: "King Of The Hill",
    rule: "Stay On The Hill, Right Click Dashes To Shove Rivals Off",
    blurb: "Hold The Hill, Shove Rivals",

    start: (slots, random, goAt, spots) => ({
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        hills: slots.length >= 6 ? 2 : 1,
        phase: Math.round(random() * 628) / 100,
        turn: random() < 0.5 ? -1 : 1,
        lastAt: goAt,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        pushes: Object.fromEntries(slots.map((slot) => [slot, 0])),
        pauses: {},
        shoves: [],
        shoveAt: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const until = Math.min(now, game.endsAt);
        const seconds = Math.max(0, until - game.lastAt) / 1000;
        game.lastAt = Math.max(game.lastAt, until);
        // 3 Points A Second, Split Among The Runners Inside
        for (const hill of hillsAt(game, now)) {
            const inside = game.slots.filter((slot) => positions[slot] && within(positions[slot], hill));
            for (const slot of inside) game.points[slot] += (pointsPerSecond * seconds) / inside.length;
        }
        // Overlapping Runners Push Apart, A Dash Shoves Hard
        for (const [index, first] of game.slots.entries()) {
            for (const second of game.slots.slice(index + 1)) {
                const from = positions[first];
                const to = positions[second];
                const pair = `${first}:${second}`;
                if (!from || !to || now < (game.pauses[pair] ?? 0)) continue;
                const distance = Math.hypot(to.x - from.x, to.y - from.y);
                if (distance >= runnerRadius * 2) continue;
                game.pauses[pair] = now + bumpPause;
                const awayX = distance > 0 ? (to.x - from.x) / distance : 1;
                const awayY = distance > 0 ? (to.y - from.y) / distance : 0;
                const secondSpeed = from.dashing ? shoveSpeed : bumpSpeed;
                const firstSpeed = to.dashing ? shoveSpeed : bumpSpeed;
                effects.push({ slot: second, kind: "push", x: awayX * secondSpeed, y: awayY * secondSpeed });
                effects.push({ slot: first, kind: "push", x: -awayX * firstSpeed, y: -awayY * firstSpeed });
                // A Shove Counts If It Clears The Hill
                if (from.dashing) watchShove(game, first, second, now, positions, effects);
                if (to.dashing) watchShove(game, second, first, now, positions, effects);
            }
        }
        for (const shove of game.shoves) {
            const spot = positions[shove.victim];
            if (spot && !hillsAt(game, now).some((hill) => within(spot, hill))) {
                game.pushes[shove.by] += 1;
                shove.until = 0;
            }
        }
        game.shoves = game.shoves.filter((shove) => now < shove.until);
    },

    view: (game) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        starts: game.starts,
        hills: game.hills,
        phase: game.phase,
        turn: game.turn,
        points: Object.fromEntries(game.slots.map((slot) => [slot, Math.round(game.points[slot] * 10) / 10])),
    }),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot] }),

    draw: (context, view, page) => {
        // A Light Blue Glow, Brightest In The Middle
        for (const hill of hillsAt(view, page.now)) {
            const glow = context.createRadialGradient(hill.x, hill.y, 0, hill.x, hill.y, hill.radius);
            glow.addColorStop(0, "rgba(177, 209, 254, 0.30)");
            glow.addColorStop(1, "rgba(177, 209, 254, 0.12)");
            context.fillStyle = glow;
            context.beginPath();
            context.arc(hill.x, hill.y, hill.radius, 0, Math.PI * 2);
            context.fill();
            context.globalAlpha = 0.7;
            context.lineWidth = 5;
            context.strokeStyle = colours.accent;
            context.stroke();
            context.globalAlpha = 1;
        }
    },

    scoreOf: (view, slot) => String(Math.floor(view.points[slot] ?? 0)),

    done: (game, now) => now >= game.endsAt,

    // Ranked By The Points Shown, Equal Is A Tie
    standings: (game) => game.slots.map((slot) => ({ slot, score: Math.floor(game.points[slot]) })),

    award: (game) => ({
        title: "Bulldozer",
        lowest: false,
        entries: game.slots.filter((slot) => game.pushes[slot] > 0).map((slot) => ({ slot, value: game.pushes[slot], text: game.pushes[slot] === 1 ? "1 Push" : `${game.pushes[slot]} Pushes` })),
    }),
};

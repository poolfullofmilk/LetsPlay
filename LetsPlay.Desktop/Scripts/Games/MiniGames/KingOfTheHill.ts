import type { DrawPage, MiniGame, MiniGameState, Point, Positions, Random, Wall } from "../Contract.ts";
import { apart, clamp, fenceOf } from "../Geometry.ts";
import { lookOf } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import { bump, shoveStun } from "../Runner.ts";
import { block, disc, house, line, pine, pool, shadow, shape, smoke, type Paint, type Spot, vignette, flood, shade } from "../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, glideOf, hudHeight, strokes, terrain } from "../Theme.ts";
import { knockedMarks, zeros } from "../Rounds.ts";
import { focus } from "../Toy/Focus.ts";
import { bannerToy, drawAlpLife, drawCableCar, knollToy, layAlp, noon, readyBanners } from "../Toy/Places/KingOfTheHill.ts";
import { drawToyLayer, hasToys, inWeather } from "../Toy/Toys.ts";

type Wave = [period: number, start: number];

interface Wander {
    x: [Wave, Wave];
    y: [Wave, Wave];
    size: Wave;
    pace: Wave;
}

interface Hill extends Point {
    radius: number;
}

interface Shove {
    by: number;
    victim: number;
    until: number;
}

export interface KingOfTheHillGame extends MiniGameState {
    endsAt: number;
    goAt: number;
    starts: { [slot: number]: Point };
    hills: number;
    wander: Wander;
    knocked: { [slot: number]: number | undefined };
    lastAt: number;
    points: { [slot: number]: number };
    pushes: { [slot: number]: number };
    pauses: { [pair: string]: number | undefined };
    shoves: Shove[];
    shoveAt: { [slot: number]: number | undefined };
}

interface KingOfTheHillView {
    endsAt: number;
    goAt: number;
    starts: { [slot: number]: Point };
    hills: number;
    wander: Wander;
    points: { [slot: number]: number | undefined };
}

export const length = 45000;
export const largest = 180;
export const smallest = 90;
const pointsPerSecond = 3;
const shoveWatch = 600;
const dashSpacing = 1000;
export const meadow = { left: 96, right: boardWidth - 96, top: 160, bottom: boardHeight - hudHeight };
const walls: Wall[] = [...fenceOf(meadow.top, meadow.bottom, meadow.left, meadow.right), { x: 60, y: 1060, radius: 190 }, { x: 262, y: 1085, radius: 114 }];

export const breath = 0.12;

export const rush = 0.5;

const wide = 0.65;
const wave = (time: number, [period, start]: Wave) => Math.sin((time / period + start) * Math.PI * 2);
const drawWave = (random: Random, low: number, high: number): Wave => [Math.round(between(random, low, high)), Math.round(random() * 100) / 100];
export const wanderOf = (random: Random): Wander => ({
    x: [drawWave(random, 13200, 18500), drawWave(random, 6600, 9200)],
    y: [drawWave(random, 8800, 11400), drawWave(random, 4000, 5300)],
    size: drawWave(random, 5000, 8000),
    pace: drawWave(random, 8000, 12000),
});

export const hillsAt = (game: Pick<KingOfTheHillView, "goAt" | "hills" | "wander">, time: number) => {
    const played = clamp(time - game.goAt, 0, length);
    const { x, y, size, pace } = game.wander;
    const radius = (largest - ((largest - smallest) * played) / length) * (1 + breath * wave(played, size));
    const moved = played + ((rush * pace[0]) / (Math.PI * 2)) * wave(played, pace);
    const across = wide * wave(moved, x[0]) + (1 - wide) * wave(moved, x[1]);
    const down = wide * wave(moved, y[0]) + (1 - wide) * wave(moved, y[1]);
    const [field, reachY] = [meadow.right - meadow.left, (meadow.bottom - meadow.top) / 2 - radius];
    const halves = (game.hills === 2 ? [0.25, 0.75] : [0.5]).map((share) => meadow.left + field * share);
    const reachX = field / 2 / halves.length - radius;
    return halves.map((middle, index) => {
        const side = index ? -1 : 1;
        return { x: middle + side * across * reachX, y: (meadow.top + meadow.bottom) / 2 + side * down * reachY, radius };
    });
};

const within = (point: Point, hill: Hill) => apart(point, hill) <= hill.radius;

const watchShove = (game: KingOfTheHillGame, by: number, victim: number, now: number, positions: Positions) => {
    if (now < (game.shoveAt[by] ?? 0) || !hillsAt(game, now).some((hill) => within(positions[victim]!, hill))) return;
    game.shoveAt[by] = now + dashSpacing;
    game.shoves.push({ by, victim, until: now + shoveWatch });
};

const stoneWall = (context: Paint, seed: number, corners: readonly Spot[]) => {
    const random = seeded(seed);
    for (const [lift, colour] of [[3, terrain.cliff], [-5, terrain.crag], [-12, terrain.rock]] as const) {
        for (let index = 1; index < corners.length; index++) {
            const [[fromX, fromY], [toX, toY]] = [corners[index - 1], corners[index]];
            const count = Math.round(Math.hypot(toX - fromX, toY - fromY) / 15);
            for (let stone = 0; stone < count; stone++) {
                const share = (stone + (lift === -5 ? 0.5 : 0)) / count;
                disc(context, colour, fromX + (toX - fromX) * share + between(random, -2, 2), fromY + (toY - fromY) * share + lift + between(random, -1, 1), between(random, 8, 10), between(random, 5, 6.5));
            }
        }
    }
};

const flock: [x: number, y: number, faces: number][] = [[1822, 560, -1], [1880, 628, 1], [1846, 694, -1], [1890, 486, -1], [44, 792, 1], [92, 846, -1], [1758, 946, 1]];
const paintSheep = (context: Paint, x: number, y: number, faces: number) => {
    shadow(context, x, y + 8, 17);
    for (const side of [-7, 7]) block(context, terrain.cliff, x + side - 1.5, y + 1, 3, 9, 0);
    disc(context, terrain.rock, x, y - 4, 16, 10);
    for (const [alongX, alongY] of [[-9, -8], [0, -11], [9, -8], [-4, -5], [5, -5]]) disc(context, terrain.capShade, x + alongX * 0.9 - faces, y + alongY + 1, 6.5, 5.5);
};
const drawHeads = (context: Paint, now: number) => {
    flock.forEach(([x, y, faces], index) => {
        const dip = 5 * Math.max(0, Math.sin(now / 1900 + index * 2.4)) ** 0.5;
        disc(context, terrain.cliff, x + faces * 17, y - 8 + dip, 5, 4, faces * 0.5);
    });
};

const standingStone = (context: Paint, x: number, y: number, size: number) => {
    disc(context, terrain.shadow, x + 12 * size, y, 22 * size, 7 * size);
    shape(context, terrain.crag, [[x - 12 * size, y], [x - 10 * size, y - 44 * size], [x - 2 * size, y - 52 * size], [x + 10 * size, y - 40 * size], [x + 13 * size, y]]);
    shape(context, terrain.rock, [[x - 12 * size, y], [x - 10 * size, y - 44 * size], [x - 2 * size, y - 52 * size], [x + 1 * size, y]]);
    disc(context, terrain.moss, x + 2 * size, y - 2 * size, 16 * size, 4 * size);
};

const chimney: Spot = [1512, 40];

const paintMeadow = (context: Paint) => {
    const random = seeded(23);
    flood(context, terrain.grass);
    for (let patch = 0; patch < 70; patch++) disc(context, alpha(random() < 0.6 ? terrain.meadow : terrain.canopy, 0.2), between(random, 0, boardWidth), between(random, 0, boardHeight), between(random, 70, 220), between(random, 26, 70), between(random, -0.3, 0.3));
    const paths: Spot[][] = [
        [[-20, 420], [260, 470], [520, 330], [900, 300], [1180, 210], [1330, 60]],
        [[534, 346], [640, 560], [980, 720], [1380, 700], [1940, 830]],
        [[986, 700], [820, 900], [760, 1100]],
    ];
    for (const corners of paths) line(context, alpha(terrain.canopy, 0.45), 46, corners, "butt");
    for (const corners of paths) line(context, terrain.field, 36, corners, "butt");
    for (const corners of paths) line(context, alpha(terrain.lane, 0.55), 24, corners);
    for (const [left, top, width, height] of [[0, 560, 130, 120], [330, 940, 330, 130], [1500, 900, 400, 120], [1700, 180, 220, 160], [120, 90, 260, 90], [1000, 980, 300, 90]]) {
        for (let sprig = 0; sprig < 26; sprig++) {
            const [x, y] = [left + random() * width, top + random() * height];
            disc(context, alpha(terrain.canopy, 0.6), x, y + 3, 13, 6);
            for (let bloom = 0; bloom < 4; bloom++) disc(context, alpha(terrain.bloom, 0.3), x + between(random, -10, 10), y + between(random, -5, 3), 2.6);
        }
    }
    context.strokeStyle = alpha(terrain.leaf, 0.4);
    context.lineWidth = strokes.hair;
    context.lineCap = "round";
    context.beginPath();
    for (let tuft = 0; tuft < 260; tuft++) {
        const [x, y] = [random() * boardWidth, between(random, 90, 1070)];
        for (const lean of [-5, 0, 5]) {
            context.moveTo(x + lean * 0.4, y);
            context.lineTo(x + lean, y - between(random, 6, 10));
        }
    }
    context.stroke();
    for (let stone = 0; stone < 40; stone++) {
        const [x, y, size] = [random() * boardWidth, between(random, 100, 1070), between(random, 3, 8)];
        disc(context, terrain.shadow, x + 2, y + 2, size, size * 0.7);
        disc(context, terrain.crag, x, y, size, size * 0.7);
        disc(context, terrain.rock, x - size * 0.2, y - size * 0.2, size * 0.6, size * 0.4);
    }
    for (const [colour, width] of [[terrain.canopy, 62], [terrain.sand, 50], [terrain.shallows, 40], [terrain.shoal, 24]] as const) line(context, colour, width, [[-30, 900], [90, 930], [170, 1010], [330, 1030], [380, 1110]]);
    line(context, terrain.wave, strokes.hair, [[-10, 898], [84, 926], [160, 1000], [300, 1026]]);
    const evening = context.createLinearGradient(0, 200, boardWidth, 880);
    evening.addColorStop(0, alpha(colours.warning, 0.13));
    evening.addColorStop(0.45, alpha(colours.warning, 0.03));
    evening.addColorStop(1, "rgba(8, 14, 34, 0.34)");
    flood(context, evening);
    pool(context, terrain.canopy, [[-40, -40], [960, -60], [1960, -40], [1960, 60], [1500, 44], [960, 50], [400, 40], [-40, 70]]);
    for (let tree = 0; tree < 46; tree++) pine(context, tree * 42 + between(random, -12, 12), between(random, 42, 74), between(random, 0.75, 1.1));
    house(context, 1492, 84, 1.25, terrain.plaster, terrain.slate, true);
    house(context, 420, 84, 1, terrain.slab, terrain.thatch, true);
    block(context, terrain.crag, chimney[0] - 5, chimney[1] - 8, 10, 14, 0);
    for (const side of [-13, 13]) drawGlow(context, 1492 + side * 1.25, 66, 40, colours.warning);
    for (const side of [-13, 13]) drawGlow(context, 420 + side, 70, 32, colours.warning);
    stoneWall(context, 5, [[-10, 92], [300, 98], [640, 90], [960, 96], [1250, 92]]);
    stoneWall(context, 6, [[1410, 92], [1660, 98], [1930, 92]]);
    stoneWall(context, 7, [[1886, 120], [1876, 260], [1890, 400]]);
    stoneWall(context, 8, [[34, 130], [26, 250], [36, 350]]);
    for (const [x, y, size] of [[70, 590, 1.1], [34, 660, 0.85], [112, 672, 0.95], [150, 600, 0.7]]) standingStone(context, x, y, size);
    for (const [x, y, size] of [[1852, 1000, 1.3], [1900, 960, 1.1], [1800, 1050, 1.2], [1890, 1070, 1.3], [24, 1060, 1.2], [1860, 880, 0.9], [64, 180, 0.9], [84, 300, 0.75], [1838, 200, 0.95], [1830, 330, 0.8], [460, 1074, 1.1], [1500, 1076, 1.1], [1580, 1070, 0.9]]) pine(context, x, y, size);
    for (const [x, y, faces] of flock) paintSheep(context, x, y, faces);
    context.save();
    context.translate(120, 958);
    context.rotate(0.86);
    for (let plank = 0; plank < 9; plank++) block(context, plank % 2 ? terrain.plank : terrain.trunk, -22, -46 + plank * 10, 44, 9, 1);
    for (const side of [-22, 22]) block(context, terrain.timber, side - 2, -50, 4, 98);
    context.restore();
    vignette(context, 0.3);
};

const drawClouds = (context: Paint, now: number) => {
    for (const [speed, y, width, height, start] of [[0.016, 360, 400, 146, 300], [0.011, 800, 492, 162, 1500]]) shade(context, ((start + now * speed) % (boardWidth + width * 2.6)) - width * 1.3, y, width, height, 0, 0.16);
};

const terraces = [
    [0.84, 0.05, terrain.crown, terrain.meadow],
    [0.6, 0.13, terrain.crown, terrain.tuft],
    [0.34, 0.2, terrain.crown, terrain.leaf],
] as const;

const paintKnoll = (context: Paint, { x, y, radius }: Hill) => {
    shade(context, x, y + 2, radius + 10, undefined, 0, 0.5);
    disc(context, terrain.frond, x, y, radius);
    let below = 0;
    for (const [share, high, bank, top] of terraces) {
        disc(context, bank, x, y - radius * below, radius * share, radius * share);
        disc(context, top, x, y - radius * high, radius * share * 0.98, radius * share * 0.96);
        below = high;
    }
    disc(context, alpha(terrain.cap, 0.1), x - radius * 0.06, y - radius * 0.24, radius * 0.25, radius * 0.2);
};

const drawHill = (context: Paint, { x, y, radius }: Hill, at: number, page: DrawPage) => {
    const holders = Object.entries(page.positions ?? {}).filter(([, spot]) => spot && within(spot, { x, y, radius }));
    const banner = holders.length === 1 ? lookOf(Number(holders[0][0])).colour : colours.accent;
    if (hasToys()) shade(context, x + radius * 0.09, y + radius * 0.1, radius * 1.05, undefined, 0, 0.34);
    let isToy = false;
    inWeather(noon, () => (isToy = knollToy(context, { x, y }, radius, at)));
    if (!isToy) paintKnoll(context, { x, y, radius });
    const base = context.globalAlpha;
    const shares = [colours.accent, ...Object.keys(page.positions ?? {}).map((slot) => lookOf(Number(slot)).colour)]
        .map((tone) => [tone, glideOf(`hill ${at} ${tone}`, tone === banner, page.now)] as const)
        .filter(([tone, share]) => share > 0 || tone === banner)
        .toSorted(([one], [other]) => Number(one === banner) - Number(other === banner));
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    for (const [tone, share] of shares) {
        const glow = context.createRadialGradient(x, y, radius * (isToy ? 0.86 : 0.76), x, y, radius);
        glow.addColorStop(0, alpha(tone, 0));
        glow.addColorStop(1, alpha(tone, 0.55));
        context.fillStyle = glow;
        context.globalAlpha = base * share;
        context.fill();
    }
    context.globalAlpha = base;
    context.lineWidth = strokes.bold;
    context.strokeStyle = colours.accent;
    context.stroke();
    if (isToy) {
        const flown = shares.map(([tone, share]) => {
            context.globalAlpha = tone === banner ? base * share : base;
            return bannerToy(context, { x, y }, radius, tone, page.now);
        });
        context.globalAlpha = base;
        if (flown.every(Boolean)) return;
    }
    const foot = y - radius * 0.2;
    disc(context, terrain.shadow, x, foot, 14, 5);
    block(context, terrain.sail, x - 2, foot - 64, 4, 64);
    const wave = (along: number) => Math.sin(page.now / 210 - along / 11) * (along / 11);
    const steps = [0, 8, 16, 24, 32, 40];
    shape(context, banner, [...steps.map((along): Spot => [x + 2 + along, foot - 63 + along * 0.16 + wave(along)]), ...steps.toReversed().map((along): Spot => [x + 2 + along, foot - 35 - along * 0.16 + wave(along)])], 5);
    disc(context, terrain.gold, x, foot - 66, 4);
};

export default {
    id: "kingOfTheHill",
    title: "King of the Hill",
    rules: ["Stay on the hill", "Right click dashes to shove rivals off"],
    blurb: "Hold the hill and shove rivals",
    track: "party",
    mouse: "run",
    golden: "points",
    air: "leaves",
    twists: "all",
    level: true,

    start: (slots, random, goAt, spots) => ({
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        hills: slots.length >= 6 ? 2 : 1,
        wander: wanderOf(random),
        knocked: {},
        lastAt: goAt,
        points: zeros(slots),
        pushes: zeros(slots),
        pauses: {},
        shoves: [],
        shoveAt: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const until = Math.min(now, game.endsAt);
        const seconds = Math.max(0, until - game.lastAt) / 1000;
        game.lastAt = Math.max(game.lastAt, until);
        for (const hill of hillsAt(game, now)) {
            const inside = game.slots.filter((slot) => positions[slot] && within(positions[slot], hill));
            for (const slot of inside) game.points[slot] += (pointsPerSecond * seconds) / inside.length;
        }
        for (const { by, victim } of bump(game.slots, positions, game.pauses, now, effects)) {
            game.knocked[victim] = now + shoveStun;
            watchShove(game, by, victim, now, positions);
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
        wander: game.wander,
        points: Object.fromEntries(game.slots.map((slot) => [slot, Math.floor(game.points[slot])])),
    }),

    marks: knockedMarks,

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls }),

    bot: (view, { slot, now, at, positions, luck }) => {
        const beat = Math.floor(now / 900);
        const hills = hillsAt(view, now - 250);
        const hill = hills[Math.floor(luck(`hill ${Math.floor(now / 12000)}`) * hills.length)];
        const rival = Object.keys(positions).map(Number).find((other) => other !== slot && within(positions[other]!, hill) && apart(positions[other]!, at) < 220);
        if (rival !== undefined && luck(`dash ${beat}`) < 0.3) return { x: positions[rival]!.x, y: positions[rival]!.y, dash: true };
        const [turn, off] = [luck(`turn ${beat}`) * Math.PI * 2, luck(`off ${beat}`) * hill.radius * 1.15];
        return { x: hill.x + Math.cos(turn) * off, y: hill.y + Math.sin(turn) * off };
    },

    draw: (context, view, page) => {
        const isLaid = drawToyLayer(context, "kingOfTheHill", "alp", layAlp, noon);
        if (isLaid) {
            inWeather(noon, () => drawAlpLife(context, page.now));
            readyBanners(context, [colours.accent, ...Object.keys(view.points).map((slot) => lookOf(Number(slot)).colour)], page.now);
        } else {
            drawLayer(context, "kingOfTheHill", "meadow", paintMeadow);
            drawHeads(context, page.now);
            smoke(context, ...chimney, page.now);
        }
        for (const [at, hill] of hillsAt(view, page.now).entries()) drawHill(context, hill, at, page);
        if (!focus.weather) drawClouds(context, page.now);
        if (isLaid && focus.weather !== "rain" && focus.weather !== "fog") drawCableCar(context, page.now);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: Math.floor(game.points[slot]) })),

    resultOf: (game, slot) => countText(Math.floor(game.points[slot]), "Point"),

    award: (game) => ({
        title: "Bulldozer",
        lines: ["Move or be moved", "The hill was never yours"],
        lowest: false,
        entries: game.slots.filter((slot) => game.pushes[slot] > 0).map((slot) => ({ slot, value: game.pushes[slot], text: countText(game.pushes[slot], "Push", "Pushes") })),
    }),
} satisfies MiniGame<KingOfTheHillGame, KingOfTheHillView>;

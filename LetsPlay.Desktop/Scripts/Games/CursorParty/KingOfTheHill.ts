import type { DrawPage, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import { bump, shoveStun } from "../Runner.ts";
import { block, disc, house, line, type Paint, pool, shadow, shape, smoke, type Spot, vignette } from "../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, hudHeight, strokes, terrain } from "../Theme.ts";

// One Wave Of A Wander: Its Period And Start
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

export interface KingOfTheHillView {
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
export const pointsPerSecond = 3;
const shoveWatch = 600;
const dashSpacing = 1000;

// The Hill Breathes By This Share Around Its Shrinking Size
export const breath = 0.12;

// In Turns The Hill Rushes And Lingers By This Share
export const rush = 0.5;

// Wander: Slow Wide And Quick Small Waves, Fresh Every Game
const wide = 0.65;
const wave = (time: number, [period, start]: Wave) => Math.sin((time / period + start) * Math.PI * 2);
const drawWave = (random: Random, low: number, high: number): Wave => [Math.round(between(random, low, high)), Math.round(random() * 100) / 100];
export const wanderOf = (random: Random): Wander => ({
    x: [drawWave(random, 15000, 21000), drawWave(random, 7500, 10500)],
    y: [drawWave(random, 10000, 13000), drawWave(random, 4500, 6000)],
    size: drawWave(random, 5000, 8000),
    pace: drawWave(random, 8000, 12000),
});

// Hills At Any Moment, Every Page Alike, Bar To Pills
export const hillsAt = (game: Pick<KingOfTheHillView, "goAt" | "hills" | "wander">, time: number) => {
    const played = Math.min(Math.max(time - game.goAt, 0), length);
    const { x, y, size, pace } = game.wander;
    const radius = (largest - ((largest - smallest) * played) / length) * (1 + breath * wave(played, size));
    // Its Path Runs Half Again Faster Or Half Slower
    const moved = played + ((rush * pace[0]) / (Math.PI * 2)) * wave(played, pace);
    const across = wide * wave(moved, x[0]) + (1 - wide) * wave(moved, x[1]);
    const down = wide * wave(moved, y[0]) + (1 - wide) * wave(moved, y[1]);
    const reachY = (boardHeight - hudHeight * 2) / 2 - radius;
    // Two Hills Get Half The Board Each, Mirrored, Never Overlapping
    const halves = game.hills === 2 ? [boardWidth / 4, (boardWidth * 3) / 4] : [boardWidth / 2];
    const reachX = boardWidth / 2 / halves.length - radius;
    return halves.map((middle, index) => {
        const side = index ? -1 : 1;
        return { x: middle + side * across * reachX, y: boardHeight / 2 + side * down * reachY, radius };
    });
};

const within = (point: Point, hill: Hill) => Math.hypot(point.x - hill.x, point.y - hill.y) <= hill.radius;

const watchShove = (game: KingOfTheHillGame, by: number, victim: number, now: number, positions: Positions) => {
    // Only A Rival On A Hill, One Watch Per Dash
    if (now < (game.shoveAt[by] ?? 0) || !hillsAt(game, now).some((hill) => within(positions[victim]!, hill))) return;
    game.shoveAt[by] = now + dashSpacing;
    game.shoves.push({ by, victim, until: now + shoveWatch });
};

// A Pine Without Snow, Lit From The Left
const pine = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 15 * size);
    block(context, terrain.trunk, x - 2 * size, y - 9 * size, 4 * size, 9 * size, 0);
    for (const [top, half, base] of [
        [-34, 19, -6],
        [-48, 15, -21],
        [-60, 11, -37],
    ]) {
        shape(context, terrain.canopy, [[x, y + top * size], [x + half * size, y + base * size], [x - half * size, y + base * size]]);
        shape(context, terrain.pine, [[x, y + top * size], [x - half * 0.1 * size, y + base * size], [x - half * size, y + base * size]]);
    }
};

// A Dry Stone Wall, Two Courses And Its Coping
const stoneWall = (context: Paint, seed: number, corners: readonly Spot[]) => {
    const random = seeded(seed);
    line(context, terrain.shadow, 20, corners.map(([x, y]): Spot => [x + 4, y + 5]));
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

// Grazing Sheep Dip Their Heads Now And Then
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

// Leaning Stones Older Than The Walls
const standingStone = (context: Paint, x: number, y: number, size: number) => {
    disc(context, terrain.shadow, x + 12 * size, y, 22 * size, 7 * size);
    shape(context, terrain.crag, [[x - 12 * size, y], [x - 10 * size, y - 44 * size], [x - 2 * size, y - 52 * size], [x + 10 * size, y - 40 * size], [x + 13 * size, y]]);
    shape(context, terrain.rock, [[x - 12 * size, y], [x - 10 * size, y - 44 * size], [x - 2 * size, y - 52 * size], [x + 1 * size, y]]);
    disc(context, terrain.moss, x + 2 * size, y - 2 * size, 16 * size, 4 * size);
};

const chimney: Spot = [1512, 40];

// The Whole Highland Evening, Painted Once
const paintMeadow = (context: Paint) => {
    const random = seeded(23);
    context.fillStyle = terrain.grass;
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (let patch = 0; patch < 70; patch++) disc(context, alpha(random() < 0.6 ? terrain.meadow : terrain.canopy, 0.2), between(random, 0, boardWidth), between(random, 0, boardHeight), between(random, 70, 220), between(random, 26, 70), between(random, -0.3, 0.3));
    // Worn Paths From Gate To Gate
    const paths: Spot[][] = [
        [[-20, 420], [260, 470], [520, 330], [900, 300], [1180, 210], [1330, 60]],
        [[534, 346], [640, 560], [980, 720], [1380, 700], [1940, 830]],
        [[986, 700], [820, 900], [760, 1100]],
    ];
    for (const corners of paths) line(context, alpha(terrain.canopy, 0.45), 46, corners, "butt");
    for (const corners of paths) line(context, terrain.field, 36, corners, "butt");
    for (const corners of paths) line(context, alpha(terrain.lane, 0.55), 24, corners);
    // Heather On The Rises, Tufts And Small Stones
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
    // A Burn Runs Down The Corner Under Its Bridge
    for (const [colour, width] of [[terrain.canopy, 62], [terrain.sand, 50], [terrain.shallows, 40], [terrain.shoal, 24]] as const) line(context, colour, width, [[-30, 900], [90, 930], [170, 1010], [330, 1030], [380, 1110]]);
    line(context, terrain.wave, strokes.hair, [[-10, 898], [84, 926], [160, 1000], [300, 1026]]);
    // Evening Sun Low On The Left
    const evening = context.createLinearGradient(0, 200, boardWidth, 880);
    evening.addColorStop(0, alpha(colours.warning, 0.13));
    evening.addColorStop(0.45, alpha(colours.warning, 0.03));
    evening.addColorStop(1, "rgba(8, 14, 34, 0.34)");
    context.fillStyle = evening;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Woods And The Croft Behind The Top Wall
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
    // Planks Over The Burn
    context.save();
    context.translate(120, 958);
    context.rotate(0.86);
    block(context, terrain.shadow, -20, -44, 46, 92);
    for (let plank = 0; plank < 9; plank++) block(context, plank % 2 ? terrain.plank : terrain.trunk, -22, -46 + plank * 10, 44, 9, 1);
    for (const side of [-22, 22]) block(context, terrain.timber, side - 2, -50, 4, 98);
    context.restore();
    vignette(context, 0.3);
};

// Two Cloud Shadows Drift Over The Meadow
const drawClouds = (context: Paint, now: number) => {
    for (const [speed, y, width, height, start] of [[0.016, 360, 520, 190, 300], [0.011, 800, 640, 210, 1500]]) {
        context.save();
        context.translate(((start + now * speed) % (boardWidth + width * 2)) - width, y);
        context.scale(width, height);
        const shade = context.createRadialGradient(0, 0, 0.2, 0, 0, 1);
        shade.addColorStop(0, "rgba(0, 0, 0, 0.16)");
        shade.addColorStop(1, "rgba(0, 0, 0, 0)");
        context.fillStyle = shade;
        context.fillRect(-1, -1, 2, 2);
        context.restore();
    }
};

// Each Terrace's Share Of The Hill, Its Height, Its Greens
const terraces = [
    [0.84, 0.05, terrain.crown, terrain.meadow],
    [0.6, 0.13, terrain.crown, terrain.tuft],
    [0.34, 0.2, terrain.crown, terrain.leaf],
] as const;

// A Mound Rimmed Where It Ends, Its Flag The Holder's
const drawHill = (context: Paint, { x, y, radius }: Hill, page: DrawPage) => {
    const holders = Object.entries(page.positions ?? {}).filter(([, spot]) => spot && within(spot, { x, y, radius }));
    const banner = holders.length === 1 ? lookOf(Number(holders[0][0])).colour : colours.accent;
    disc(context, terrain.shadow, x + 12, y + 14, radius + 4);
    disc(context, terrain.shadow, x + 5, y + 7, radius + 3);
    disc(context, terrain.frond, x, y, radius);
    let below = 0;
    for (const [share, high, bank, top] of terraces) {
        disc(context, bank, x, y - radius * below, radius * share, radius * share);
        disc(context, top, x, y - radius * high, radius * share * 0.98, radius * share * 0.96);
        below = high;
    }
    disc(context, alpha(terrain.cap, 0.1), x - radius * 0.06, y - radius * 0.24, radius * 0.25, radius * 0.2);
    const glow = context.createRadialGradient(x, y, radius * 0.76, x, y, radius);
    glow.addColorStop(0, alpha(banner, 0));
    glow.addColorStop(1, alpha(banner, 0.55));
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.lineWidth = strokes.bold;
    context.strokeStyle = colours.accent;
    context.stroke();
    // The Flag On Top
    const foot = y - radius * 0.2;
    disc(context, terrain.shadow, x + 9, foot + 1, 12, 4);
    block(context, terrain.sail, x - 2, foot - 64, 4, 64);
    const wave = (along: number) => Math.sin(page.now / 210 - along / 11) * (along / 11);
    context.fillStyle = banner;
    context.beginPath();
    context.moveTo(x + 2, foot - 63);
    for (let along = 8; along <= 44; along += 6) context.lineTo(x + 2 + along, foot - 63 + along * 0.16 + wave(along));
    for (let along = 44; along >= 8; along -= 6) context.lineTo(x + 2 + along, foot - 35 - along * 0.16 + wave(along));
    context.lineTo(x + 2, foot - 35);
    context.fill();
    disc(context, terrain.gold, x, foot - 66, 4);
};

export default {
    id: "kingOfTheHill",
    title: "King of the Hill",
    rule: "Stay on the hill, right click dashes to shove rivals off",
    blurb: "Hold the hill, shove rivals",
    track: "party",
    mouse: "run",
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
        // Dashes Knock The Rival, Counting If It Clears The Hill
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
        points: Object.fromEntries(game.slots.map((slot) => [slot, Math.round(game.points[slot] * 10) / 10])),
    }),

    // Stars Circle A Rival Knocked Off Balance By A Dash
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? 0)).map((slot) => [slot, { knocked: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot] }),

    // Follows Hill Late And Off Centre, Dashes At Holder
    bot: (view, { slot, now, at, positions, luck }) => {
        const beat = Math.floor(now / 900);
        const hills = hillsAt(view, now - 250);
        const hill = hills[Math.floor(luck(`hill ${Math.floor(now / 12000)}`) * hills.length)];
        const rival = Object.keys(positions).map(Number).find((other) => other !== slot && within(positions[other]!, hill) && Math.hypot(positions[other]!.x - at.x, positions[other]!.y - at.y) < 220);
        if (rival !== undefined && luck(`dash ${beat}`) < 0.3) return { x: positions[rival]!.x, y: positions[rival]!.y, dash: true };
        const [turn, off] = [luck(`turn ${beat}`) * Math.PI * 2, luck(`off ${beat}`) * hill.radius * 1.15];
        return { x: hill.x + Math.cos(turn) * off, y: hill.y + Math.sin(turn) * off };
    },

    draw: (context, view, page) => {
        drawLayer(context, "kingOfTheHill", "meadow", paintMeadow);
        drawHeads(context, page.now);
        smoke(context, ...chimney, page.now);
        for (const hill of hillsAt(view, page.now)) drawHill(context, hill, page);
        drawClouds(context, page.now);
    },

    scoreOf: (view, slot) => String(Math.floor(view.points[slot] ?? 0)),

    done: (game, now) => now >= game.endsAt,

    // Ranked By The Points Shown, Equal Is A Tie
    standings: (game) => game.slots.map((slot) => ({ slot, score: Math.floor(game.points[slot]) })),

    resultOf: (game, slot) => countText(Math.floor(game.points[slot]), "Point"),

    award: (game) => ({
        title: "Bulldozer",
        lines: ["Move or be moved", "The hill was never yours"],
        lowest: false,
        entries: game.slots.filter((slot) => game.pushes[slot] > 0).map((slot) => ({ slot, value: game.pushes[slot], text: countText(game.pushes[slot], "Push", "Pushes") })),
    }),
} satisfies MiniGame<KingOfTheHillGame, KingOfTheHillView>;

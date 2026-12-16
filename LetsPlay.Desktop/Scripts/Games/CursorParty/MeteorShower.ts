import type { Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { between, pick, seeded } from "../Random.ts";
import { runnerRadius } from "../Runner.ts";
import { block, disc, dust, line, type Paint, shape, type Spot, stars, vignette } from "../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawPop, drawProgressRing, drawShield, ease, fadeFor, gap, hudHeight, ringGap, strokes, terrain } from "../Theme.ts";

// Impact Radius And Warning Of Each Kind
export const kinds = {
    normal: { radius: 90, warning: 950 },
    big: { radius: 150, warning: 1300 },
};

// Lands When Every Page Expects, Judged Runner By Runner
export interface Meteor extends Point {
    id: number;
    radius: number;
    shows: number;
    lands: number;
    judged: number[];
    done?: boolean;
}

// A Fallen Star Shields The First To Reach It
export interface Star extends Point {
    lands: number;
    until: number;
    by?: number;
    at?: number;
}

export type MeteorView = Pick<Meteor, "x" | "y" | "radius" | "shows" | "lands">;

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface MeteorShowerGame extends MiniGameState {
    endsAt: number;
    random: Random;
    goAt: number;
    starts: { [slot: number]: Point };
    nextAt: number;
    nextId: number;
    meteors: Meteor[];
    hits: BySlot;

    // Each Runner's Last Hit, Stunned And Then Safe
    struck: { [slot: number]: number | undefined };

    // The Latest Star, And Who Holds A Shield
    star: Star | null;
    nextStar: number;
    shielded: { [slot: number]: boolean | undefined };
    blocked: { [slot: number]: number | undefined };

    // Away At Some Moment, So Never Untouchable
    wasAway: { [slot: number]: boolean | undefined };
}

export interface MeteorShowerView {
    endsAt: number;
    starts: { [slot: number]: Point };

    // Keyed By Id, So A Patch Carries New Ones
    meteors: { [id: string]: MeteorView };
    hits: BySlot;
    struck: { [slot: number]: number | undefined };
    star: Star | null;
    shielded: { [slot: number]: boolean | undefined };
    blocked: { [slot: number]: number | undefined };
}

export const length = 45000;
export const bigShare = 0.2;

// The Share Aimed At A Present Runner, The Rest At Open Spots
export const aimShare = 0.6;

// Meteors A Second From Go To The End, 2 Players
export const rates: [number, number] = [2.6, 7];

// Warnings Shrink To This Share By The End
export const shortest = 0.72;

// How Often A Star Falls, Its Fall And Its Wait
export const starEvery: [number, number] = [5500, 7500];
export const starFall = 1200;
export const starWaits = 5000;
export const starReach = 30;

// A Blocked Hit Leaves This Much Time To Get Away
export const blockFor = 900;

// Each Player Over 2 Adds A Twelfth
export const perPlayer = 1 / 12;
export const stunFor = 800;
export const safeFor = 1500;

// Announced Ahead So Pages Show Them With The Host
export const spawnLead = 150;

// The Longest A Runner's Lag Holds Back Their Judging
export const judgeWindow = 100;
const spotTries = 6;
const impactFor = 400;
const fallFor = 300;

// Rocks Come In From The Upper Right
const fall = { x: 240, y: -360 };

// Runners Stay Above The Score Pills, Nobody Hides Under Them
const walls = [{ x: 0, y: boardHeight - hudHeight, width: boardWidth, height: hudHeight }];

// Ramps Up Over The Game, Busier With More Players
export const rateAt = (game: Pick<MeteorShowerGame, "goAt">, time: number, present: number) => {
    const played = Math.min(Math.max((time - game.goAt) / length, 0), 1);
    return (rates[0] + (rates[1] - rates[0]) * played) * (1 + (present - 2) * perPlayer);
};

// Stunned First, Then Safe Until This Moment
export const safeUntil = (struck: number | undefined) => (struck ?? -Infinity) + stunFor + safeFor;


// The Whole Circle Between Top Bar And Score Pills
const inBand = (point: Point, radius: number): Point => ({
    x: Math.round(Math.min(Math.max(point.x, radius), boardWidth - radius)),
    y: Math.round(Math.min(Math.max(point.y, hudHeight + radius), boardHeight - hudHeight - radius)),
});

// The Best Of 6 Spots, Farthest From Meteors Still Falling
const openSpot = (game: MeteorShowerGame, radius: number, now: number) => {
    const falling = game.meteors.filter((meteor) => meteor.lands > now);
    let best = { x: boardWidth / 2, y: boardHeight / 2 };
    let bestRoom = -1;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        const spot = { x: between(game.random, radius, boardWidth - radius), y: between(game.random, hudHeight + radius, boardHeight - hudHeight - radius) };
        const room = Math.min(Infinity, ...falling.map((meteor) => Math.hypot(meteor.x - spot.x, meteor.y - spot.y)));
        if (room > bestRoom) {
            best = spot;
            bestRoom = room;
        }
    }
    return best;
};

// Most Aim At A Runner, The Rest At An Open Spot
const spawn = (game: MeteorShowerGame, now: number, positions: Positions) => {
    const { radius, warning: longest } = kinds[game.random() < bigShare ? "big" : "normal"];
    const shows = Math.round(now) + spawnLead;
    const warning = Math.round(longest * (1 - (1 - shortest) * Math.min(1, Math.max(0, (now - game.goAt) / length))));
    const lands = shows + warning;
    if (lands + judgeWindow > game.endsAt) return;
    const runners = game.slots.flatMap((slot) => positions[slot] ?? []);
    const aimed = game.random() < aimShare && runners.length > 0;
    const spot = aimed ? pick(game.random, runners) : openSpot(game, radius, now);
    game.meteors.push({ id: game.nextId++, ...inBand(spot, radius), radius, shows, lands, judged: [] });
};

// Lands Away From Everyone, So Nobody Gets It Free
const dropStar = (game: MeteorShowerGame, now: number, positions: Positions) => {
    const runners = game.slots.flatMap((slot) => positions[slot] ?? []);
    const spots = Array.from({ length: 12 }, () => ({ x: Math.round(between(game.random, 160, boardWidth - 160)), y: Math.round(between(game.random, hudHeight + 120, boardHeight - hudHeight - 120)) }));
    const room = (spot: Point) => Math.min(Infinity, ...runners.map((runner) => Math.hypot(runner.x - spot.x, runner.y - spot.y)));
    const spot = spots.reduce((best, each) => (room(each) > room(best) ? each : best));
    const lands = Math.round(now) + spawnLead + starFall;
    game.star = { ...spot, lands, until: lands + starWaits };
};

// A Report From Impact Arrives Their Lag Beyond The Host's
const delayOf = (lags: Lags, slot: number) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), judgeWindow);

const strike = (game: MeteorShowerGame, slot: number, now: number, effects: Effect[]) => {
    const at = Math.round(now);
    game.hits[slot] += 1;
    game.struck[slot] = at;
    effects.push({ kind: "stun", slot, until: at + stunFor }, { kind: "sound", name: "boom", slot });
};

// The Ringed Planet That Lights The Whole Plain
const planet = { x: 1512, y: 100, radius: 84 };

// An Old Crater, Its Far Wall Lit By The Planet
const paintCrater = (context: Paint, x: number, y: number, radius: number) => {
    disc(context, alpha(terrain.drift, 0.16), x, y, radius * 1.2, radius * 1.04);
    disc(context, alpha(terrain.drift, 0.3), x, y - radius * 0.02, radius * 1.06, radius * 0.9);
    disc(context, terrain.snow, x, y, radius, radius * 0.82);
    context.save();
    context.beginPath();
    context.ellipse(x, y, radius, radius * 0.82, 0, 0, Math.PI * 2);
    context.clip();
    disc(context, terrain.bank, x - radius * 0.16, y + radius * 0.2, radius, radius * 0.82);
    disc(context, terrain.cliff, x - radius * 0.08, y + radius * 0.1, radius * 0.7, radius * 0.5);
    disc(context, alpha(terrain.drift, 0.2), x - radius * 0.34, y + radius * 0.26, radius * 0.3, radius * 0.14, 0.5);
    context.restore();
};

const paintBoulder = (context: Paint, x: number, y: number, size: number) => {
    disc(context, terrain.shadow, x - size * 0.5, y + size * 0.34, size * 1.3, size * 0.5);
    shape(context, terrain.pack, [[x - size, y + size * 0.4], [x - size * 0.8, y - size * 0.4], [x - size * 0.1, y - size * 0.8], [x + size * 0.7, y - size * 0.5], [x + size, y + size * 0.4]]);
    shape(context, terrain.drift, [[x - size * 0.1, y - size * 0.8], [x + size * 0.7, y - size * 0.5], [x + size, y + size * 0.4], [x + size * 0.1, y + size * 0.1]]);
};

// A Dome Of The Outpost, Its Ports Lit
const paintDome = (context: Paint, x: number, y: number, size: number) => {
    disc(context, terrain.shadow, x - 10 * size, y + 4 * size, 62 * size, 16 * size);
    context.save();
    context.beginPath();
    context.ellipse(x, y, 50 * size, 46 * size, 0, Math.PI, 0);
    context.lineTo(x + 50 * size, y + 4 * size);
    context.lineTo(x - 50 * size, y + 4 * size);
    context.clip();
    disc(context, terrain.pack, x, y, 50 * size, 46 * size);
    block(context, terrain.pack, x - 50 * size, y - 2 * size, 100 * size, 8 * size, 0);
    disc(context, terrain.drift, x + 14 * size, y - 6 * size, 38 * size, 36 * size);
    disc(context, alpha(terrain.cap, 0.4), x + 24 * size, y - 18 * size, 16 * size, 13 * size);
    context.strokeStyle = terrain.shadow;
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (const bulge of [-30, 0, 30]) {
        context.moveTo(x, y - 46 * size);
        context.quadraticCurveTo(x + bulge * 1.6 * size, y - 26 * size, x + bulge * size, y + 4 * size);
    }
    context.stroke();
    context.restore();
    for (const port of [-28, -10, 10, 28]) block(context, colours.warning, x + (port - 4) * size, y - 12 * size, 8 * size, 7 * size, 3);
    drawGlow(context, x, y - 8 * size, 80 * size, colours.warning);
};

// The Outpost's Mast, Its Lamp Blinking Over The Plain
const mast: Spot = [152, 118];

// The Plain Under The Planet, Painted Once
const paintPlain = (context: Paint) => {
    const random = seeded(83);
    context.fillStyle = terrain.bank;
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (let patch = 0; patch < 60; patch++) disc(context, alpha(random() < 0.5 ? terrain.snow : terrain.pack, 0.2), random() * boardWidth, between(random, 80, boardHeight), between(random, 80, 260), between(random, 24, 70), between(random, -0.2, 0.2));
    // Long Low Ridges, Shade Under Light
    for (const ridge of [[[-20, 360], [240, 320], [460, 380], [700, 350], [860, 390]], [[1120, 480], [1400, 440], [1640, 500], [1940, 450]], [[300, 820], [620, 780], [900, 850], [1180, 810]], [[1300, 900], [1560, 860], [1940, 910]]] as Spot[][]) {
        line(context, alpha(terrain.snow, 0.5), 20, ridge.map(([x, y]): Spot => [x, y + 8]));
        line(context, alpha(terrain.pack, 0.5), 8, ridge);
    }
    for (const [x, y, radius] of [[430, 590, 118], [1330, 270, 84], [1640, 720, 104], [840, 930, 70], [960, 220, 46], [150, 860, 92], [1120, 620, 58], [700, 430, 36], [1810, 300, 62], [1400, 960, 54], [260, 270, 52], [620, 760, 32], [1500, 520, 30], [1020, 800, 26], [560, 170, 30], [1860, 940, 60], [300, 990, 34]]) paintCrater(context, x, y, radius);
    for (let pit = 0; pit < 110; pit++) {
        const [x, y, size] = [random() * boardWidth, between(random, 120, 1070), between(random, 3, 10)];
        disc(context, alpha(terrain.drift, 0.34), x - size * 0.2, y + size * 0.2, size, size * 0.75);
        disc(context, terrain.snow, x, y, size * 0.9, size * 0.66);
    }
    for (let grain = 0; grain < 420; grain++) disc(context, alpha(random() < 0.5 ? terrain.drift : terrain.shade, 0.5), random() * boardWidth, between(random, 100, boardHeight), between(random, 0.8, 2.2));
    for (const [x, y, size] of [[1880, 560, 26], [1840, 590, 14], [34, 640, 24], [72, 664, 12], [40, 460, 16], [1890, 180, 20], [1700, 1010, 18], [700, 1060, 20], [740, 1072, 11], [1180, 1066, 16], [60, 1040, 24]]) paintBoulder(context, x, y, size);
    // A Flag And The Boot Prints Round It
    for (let step = 0; step < 17; step++) {
        const [x, y] = [1150 + step * 13, 330 - step * 5 + Math.sin(step / 2.4) * 14];
        disc(context, alpha(terrain.shade, 0.7), x, y + (step % 2 ? 6 : -6), 6, 3.4, -0.3);
    }
    disc(context, terrain.shadow, 1112, 342, 24, 6);
    block(context, terrain.capShade, 1118, 262, 4, 80, 1);
    shape(context, terrain.tile, [[1122, 264], [1176, 268], [1168, 283], [1176, 300], [1122, 298]]);
    disc(context, terrain.cap, 1142, 281, 8);
    // An Old Ship, Nose Down In The Dust
    context.save();
    context.translate(540, 968);
    context.rotate(0.5);
    disc(context, terrain.shadow, -24, 34, 92, 24, -0.5);
    shape(context, terrain.slate, [[-96, -26], [-30, -34], [30, -24], [52, 0], [30, 22], [-96, 26]]);
    shape(context, terrain.shadow, [[-96, 4], [44, 4], [30, 22], [-96, 26]]);
    for (const side of [-1, 1]) shape(context, terrain.crag, [[-100, 24 * side], [-124, 58 * side], [-58, 28 * side]]);
    block(context, terrain.shade, -112, -19, 18, 38, 4);
    disc(context, terrain.shallows, -4, -10, 11, 9);
    block(context, terrain.tile, -62, -30, 12, 57, 0);
    context.restore();
    paintCrater(context, 600, 1012, 42);
    // Bones Of Something Large, Long Gone
    for (let rib = 0; rib < 7; rib++) line(context, alpha(terrain.capShade, 0.75), 6, [[1330 + rib * 26, 640], [1318 + rib * 26, 612 - Math.sin(((rib + 1) * Math.PI) / 8) * 26], [1336 + rib * 26, 592 - Math.sin(((rib + 1) * Math.PI) / 8) * 30]]);
    line(context, alpha(terrain.capShade, 0.75), 8, [[1300, 642], [1400, 650], [1530, 638]]);
    disc(context, terrain.capShade, 1556, 628, 25, 18, -0.2);
    disc(context, terrain.shade, 1562, 623, 6, 5);
    // The Planet's Light Fades Across The Dust
    const light = context.createRadialGradient(planet.x, planet.y, 80, planet.x, planet.y, 1500);
    light.addColorStop(0, alpha(colours.accent, 0.2));
    light.addColorStop(0.4, alpha(colours.accent, 0.04));
    light.addColorStop(1, "rgba(6, 10, 26, 0.42)");
    context.fillStyle = light;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Wheel Tracks Lead Back To The Rover
    for (const side of [-9, 9]) {
        context.setLineDash([5, 6]);
        line(context, alpha(terrain.shade, 0.6), 6, [[190, 190 + side], [420, 230 + side], [560, 480 + side], [780, 640 + side], [1250, 700 + side], [1500, 840 + side], [1786, 820 + side]], "butt");
        context.setLineDash([]);
    }
    // Black Sky And Its Stars Behind The Far Ridges
    const sky: Spot[] = [[0, 0], [boardWidth, 0], [boardWidth, 74]];
    for (let x = boardWidth - 60; x > 0; x -= 60) sky.push([x, between(random, 52, 84)]);
    context.save();
    shape(context, colours.chrome, [...sky, [0, 78]]);
    context.clip();
    stars(context, 19, 0, 0, boardWidth, 92, 170);
    for (const reach of [150, 360]) drawGlow(context, planet.x, planet.y, reach, colours.accent);
    disc(context, terrain.cascade, planet.x, planet.y, planet.radius);
    context.save();
    context.beginPath();
    context.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    context.clip();
    for (const [y, high, colour] of [[-68, 12, terrain.cap], [-44, 6, terrain.shallows], [-28, 5, terrain.capShade]] as const) disc(context, alpha(colour, 0.5), planet.x, planet.y + y, planet.radius * 1.1, high, -0.12);
    disc(context, "rgba(0, 0, 0, 0.34)", planet.x - 46, planet.y + 14, planet.radius, planet.radius * 1.1);
    context.restore();
    context.strokeStyle = alpha(terrain.cap, 0.5);
    for (const [reach, width] of [[1.75, 7], [1.5, 3]]) {
        context.lineWidth = width;
        context.beginPath();
        context.ellipse(planet.x, planet.y, planet.radius * reach, planet.radius * reach * 0.2, -0.32, -0.6, Math.PI + 0.6);
        context.stroke();
    }
    disc(context, terrain.pack, 436, 34, 11);
    disc(context, terrain.snow, 431, 36, 10);
    context.restore();
    line(context, alpha(terrain.drift, 0.5), strokes.thin, sky.slice(2));
    // The Outpost, And The Rover Parked Out On The Plain
    block(context, terrain.pack, 60, 158, 90, 14, 5);
    paintDome(context, 62, 176, 1);
    paintDome(context, 176, 180, 0.72);
    block(context, terrain.drift, mast[0] - 1.5, mast[1], 3, 56, 0);
    const [roverX, roverY] = [1820, 826];
    disc(context, terrain.shadow, roverX - 8, roverY + 18, 44, 12);
    block(context, terrain.drift, roverX - 32, roverY - 10, 64, 18, 5);
    block(context, terrain.capShade, roverX - 4, roverY - 28, 30, 20, 5);
    block(context, alpha(colours.warning, 0.8), roverX + 8, roverY - 24, 14, 9, 2);
    for (const wheel of [-24, 0, 24]) {
        disc(context, colours.chrome, roverX + wheel, roverY + 12, 10);
        disc(context, terrain.pack, roverX + wheel, roverY + 12, 4);
    }
    line(context, terrain.drift, strokes.hair, [[roverX - 22, roverY - 10], [roverX - 22, roverY - 40]]);
    disc(context, terrain.capShade, roverX - 22, roverY - 42, 11, 5, -0.5);
    vignette(context, 0.36);
};

// Landed Meteors, Kept By This Page While Craters Cool
const coolFor = 5000;
const scars = new Map<string, MeteorView>();

// Glowing Ember To Grey Dust, Then The Wind Takes It
const drawScars = (context: Paint, meteors: readonly MeteorView[], now: number) => {
    for (const meteor of meteors) if (now >= meteor.lands) scars.set(`${meteor.lands} ${meteor.x} ${meteor.y}`, meteor);
    for (const [key, { x, y, radius, lands }] of scars) {
        const age = now - lands;
        if (age < 0 || age >= coolFor) {
            scars.delete(key);
            continue;
        }
        const [left, heat, size] = [Math.min(1, (coolFor - age) / 3400), Math.max(0, 1 - age / 1800), radius * 0.5];
        context.globalAlpha = left * 0.85;
        for (const grown of [1.6, 1.4, 1.24]) disc(context, alpha(terrain.shade, 0.18), x, y, size * grown, size * grown * 0.86);
        disc(context, terrain.pack, x, y - size * 0.04, size * 1.08, size * 0.94);
        disc(context, terrain.shade, x, y, size, size * 0.84);
        disc(context, terrain.cliff, x - size * 0.1, y + size * 0.14, size * 0.8, size * 0.6);
        for (const [share, colour] of [[0.96, terrain.lava], [0.66, colours.warning], [0.34, terrain.cap]] as const) disc(context, alpha(colour, heat * heat * 0.8), x, y + size * 0.06, size * share * (0.6 + heat * 0.4), size * share * 0.82 * (0.6 + heat * 0.4));
    }
    context.globalAlpha = 1;
};

// The Burning Rock, Its Tail Streaming Back
const drawRock = (context: Paint, meteor: MeteorView, now: number) => {
    const left = meteor.lands - now;
    if (left <= 0 || left > fallFor) return;
    const [x, y, size] = [meteor.x + (fall.x * left) / fallFor, meteor.y + (fall.y * left) / fallFor, meteor.radius * 0.24];
    const [alongX, alongY] = [fall.x / Math.hypot(fall.x, fall.y), fall.y / Math.hypot(fall.x, fall.y)];
    context.globalAlpha = ease((fallFor - left) / fadeFor);
    drawGlow(context, x, y, size * 4, terrain.lava);
    for (const [width, reach, colour] of [[1.15, 9, alpha(terrain.lava, 0.5)], [0.85, 6.5, alpha(colours.warning, 0.75)], [0.45, 4, terrain.cap]] as const) {
        const flicker = reach * (1 + 0.12 * Math.sin(now / 24 + meteor.x));
        shape(context, colour, [[x - alongY * size * width, y + alongX * size * width], [x + alongX * size * flicker, y + alongY * size * flicker], [x + alongY * size * width, y - alongX * size * width]]);
        disc(context, colour, x, y, size * width);
    }
    const spin = now / 90;
    const corner = (index: number, reach: number): Spot => [x + Math.cos(spin + index * 0.9) * size * reach, y + Math.sin(spin + index * 0.9) * size * reach];
    shape(context, terrain.timber, [corner(0, 0.95), corner(1, 0.75), corner(2, 0.95), corner(3, 0.8), corner(4, 0.98), corner(5, 0.72), corner(6, 0.9)]);
    line(context, terrain.lava, strokes.thin, [corner(0, 0.6), corner(2, 0.2), corner(4, 0.6)]);
    context.globalAlpha = 1;
};

// Its Ring Says How Long It Still Waits
const drawStar = (context: Paint, star: Star, now: number) => {
    if (star.by !== undefined) return;
    const fallen = (now - (star.lands - starFall)) / starFall;
    if (fallen < 0 || now >= star.until) return;
    const left = Math.max(0, 1 - fallen) ** 1.6;
    const [x, y] = [star.x - 300 * left, star.y - 620 * left];
    context.globalAlpha = Math.min(1, fallen * 4, (star.until - now) / 300);
    disc(context, alpha("#000000", 0.3), star.x, star.y + 26, 26 * (1 - left), 8 * (1 - left));
    drawGlow(context, x, y, 84 + Math.sin(now / 130) * 8, colours.warning);
    if (left > 0) shape(context, alpha(colours.warning, 0.5), [[x - 12, y + 8], [x - 70, y - 145], [x + 12, y - 8]]);
    const beat = 1 + Math.sin(now / 160) * 0.08;
    const points = (size: number) => Array.from({ length: 10 }, (_, corner): Spot => [x + Math.sin(now / 500 + (corner * Math.PI) / 5) * size * (corner % 2 ? 0.52 : 1) * beat, y - Math.cos(now / 500 + (corner * Math.PI) / 5) * size * (corner % 2 ? 0.52 : 1) * beat]);
    shape(context, colours.chrome, points(starReach + 6));
    shape(context, colours.warning, points(starReach));
    shape(context, terrain.cap, points(starReach * 0.5));
    if (now >= star.lands) drawProgressRing(context, star.x, star.y, starReach + 10, (star.until - now) / starWaits, colours.accent);
    context.globalAlpha = 1;
};

export default {
    id: "meteorShower",
    title: "Meteor Shower",
    rule: "Dodge the meteors, a star shields you from one, fewest hits wins",
    blurb: "Dodge falling meteors",
    track: "space",
    mouse: "run",

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        nextAt: goAt,
        nextId: 0,
        meteors: [],
        hits: Object.fromEntries(slots.map((slot) => [slot, 0])),
        struck: {},
        star: null,
        nextStar: goAt + starEvery[0],
        shielded: {},
        blocked: {},
        wasAway: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        for (const slot of game.away ?? []) game.wasAway[slot] = true;
        // Away Players Add No Meteors
        const present = game.slots.filter((slot) => !game.away?.has(slot)).length;
        while (game.nextAt <= now) {
            spawn(game, now, positions);
            game.nextAt += (1000 / rateAt(game, game.nextAt, present)) * between(game.random, 0.5, 1.5);
        }
        if (now >= game.nextStar && now + starFall + starWaits < game.endsAt) {
            dropStar(game, now, positions);
            game.nextStar = now + starFall + between(game.random, ...starEvery);
        }
        // The First To Touch A Star Takes Its Shield
        const star = game.star;
        if (star && star.by === undefined && now >= star.lands && now < star.until) {
            const first = game.slots.filter((slot) => !game.shielded[slot] && positions[slot] && !game.away?.has(slot)).sort((one, other) => Math.hypot(positions[one]!.x - star.x, positions[one]!.y - star.y) - Math.hypot(positions[other]!.x - star.x, positions[other]!.y - star.y))[0];
            if (first !== undefined && Math.hypot(positions[first]!.x - star.x, positions[first]!.y - star.y) < starReach + runnerRadius) {
                game.star = { ...star, by: first, at: Math.round(now) };
                game.shielded[first] = true;
                effects.push({ kind: "sound", name: "award", slot: first });
            }
        }
        // Inside An Impact Is A Hit, Unless Still Safe
        for (const meteor of game.meteors) {
            if (meteor.done || now < meteor.lands) continue;
            for (const slot of game.slots) {
                const position = positions[slot];
                if (!position || meteor.judged.includes(slot) || now < meteor.lands + delayOf(lags, slot)) continue;
                meteor.judged.push(slot);
                const safe = now < safeUntil(game.struck[slot]) || now < (game.blocked[slot] ?? -Infinity) + blockFor;
                if (safe || Math.hypot(position.x - meteor.x, position.y - meteor.y) >= meteor.radius + runnerRadius) continue;
                if (!game.shielded[slot]) {
                    strike(game, slot, now, effects);
                    continue;
                }
                // The Shield Takes This One And Breaks
                delete game.shielded[slot];
                game.blocked[slot] = Math.round(now);
                effects.push({ kind: "sound", name: "bounce", slot });
            }
            meteor.done = now >= meteor.lands + judgeWindow;
        }
        game.meteors = game.meteors.filter((meteor) => now < meteor.lands + impactFor);
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        meteors: Object.fromEntries(game.meteors.map(({ id, x, y, radius, shows, lands }) => [id, { x, y, radius, shows, lands }])),
        hits: game.hits,
        struck: game.struck,
        star: game.star,
        shielded: game.shielded,
        blocked: game.blocked,
    }),

    // Stars Circle A Runner Stunned By A Hit
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.struck[slot] ?? -Infinity) + stunFor).map((slot) => [slot, { stunned: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls }),

    // Dodges Noticed Meteors 250 To 650 Ms Late, Missing Some
    bot: (view, { now, at, luck, slot }) => {
        const seen = Object.entries(view.meteors).filter(([id, meteor]) => luck(`miss ${id}`) > 0.12 && now >= meteor.shows + 250 + luck(`meteor ${id}`) * 400 && now < meteor.lands + 100);
        const clearance = (spot: Point) => Math.min(Infinity, ...seen.map(([, meteor]) => Math.hypot(meteor.x - spot.x, meteor.y - spot.y) - meteor.radius - runnerRadius));
        if (clearance(at) > 30) {
            // Out Of Danger It Runs For A Star
            const star = view.star;
            const wanted = star && star.by === undefined && !view.shielded[slot] && now > star.lands - 500 && now < star.until && luck(`star ${star.lands}`) < 0.7;
            return wanted ? { x: star.x, y: star.y } : null;
        }
        const options = [...Array(16).keys()].map((index) => ({
            x: Math.min(Math.max(at.x + Math.cos((index * Math.PI) / 8) * 260, 40), boardWidth - 40),
            y: Math.min(Math.max(at.y + Math.sin((index * Math.PI) / 8) * 260, hudHeight + 40), boardHeight - hudHeight - 40),
            jitter: luck(`dodge ${Math.floor(now / 400)} ${index}`) * 40,
        }));
        const worthOf = (spot: { x: number; y: number; jitter: number }) => Math.min(clearance(spot), 150) + spot.jitter;
        const best = options.reduce((most, spot) => (worthOf(spot) > worthOf(most) ? spot : most));
        return { x: best.x, y: best.y, dash: clearance(at) < -20 };
    },

    draw: (context, view, page) => {
        const now = page.now;
        const meteors = Object.values(view.meteors);
        drawLayer(context, "meteorShower", "plain", paintPlain);
        const blink = Math.max(0, Math.sin(now / 480)) ** 6;
        disc(context, alpha(colours.accent, 0.3 + blink * 0.7), ...mast, 4);
        drawScars(context, meteors, now);
        // Warning Shadows Fill Their Circle As The Meteor Lands
        for (const meteor of meteors) {
            if (now < meteor.shows || now >= meteor.lands) continue;
            const { x, y, radius } = meteor;
            const nearing = (now - meteor.shows) / (meteor.lands - meteor.shows);
            context.globalAlpha = ease((now - meteor.shows) / fadeFor);
            disc(context, "rgba(0, 0, 0, 0.2)", x, y, radius);
            disc(context, colours.dangerTonal, x, y, radius);
            context.lineWidth = strokes.ring;
            context.strokeStyle = colours.danger;
            context.stroke();
            disc(context, alpha(colours.danger, 0.36), x, y, radius * nearing);
        }
        // Each Impact Flashes Amber And Throws Up Its Dust
        for (const meteor of meteors) {
            const share = (now - meteor.lands) / impactFor;
            if (share < 0 || share >= 1) continue;
            context.globalAlpha = (1 - ease(share)) * 0.6;
            disc(context, colours.warning, meteor.x, meteor.y, meteor.radius * (1 + ease(share) * 0.15));
            context.globalAlpha = 1;
            dust(context, terrain.capShade, meteor.x, meteor.y, meteor.radius, share);
        }
        for (const meteor of meteors) drawRock(context, meteor, now);
        if (view.star) drawStar(context, view.star, now);
        // A Star's Shield Stays Until It Takes A Hit
        for (const slot of Object.keys(view.shielded).map(Number)) {
            const position = page.positions?.[slot];
            if (position && view.shielded[slot]) drawShield(context, position.x, position.y, runnerRadius + ringGap + 3 + Math.sin(now / 180) * 2);
        }
        // A Light Blue Shield While A Hit Runner Is Safe
        for (const [key, struck] of Object.entries(view.struck)) {
            const position = page.positions?.[Number(key)];
            if (struck === undefined || !position || now < struck || now >= safeUntil(struck)) continue;
            context.globalAlpha = Math.min(ease((now - struck) / fadeFor), ease((safeUntil(struck) - now) / fadeFor));
            drawShield(context, position.x, position.y, runnerRadius + ringGap);
        }
        context.globalAlpha = 1;
        // Your Own Hit Says So, Rising Red Above Your Runner
        const yours = page.you === undefined ? undefined : view.struck[page.you];
        const spot = page.you === undefined ? undefined : page.positions?.[page.you];
        const saved = page.you === undefined ? undefined : view.blocked[page.you];
        if (saved !== undefined && spot) drawPop(context, "Blocked", spot.x, spot.y - runnerRadius - gap, now - saved, colours.good);
        if (view.star?.by === page.you && view.star?.at !== undefined && spot) drawPop(context, "Shield", spot.x, spot.y - runnerRadius - gap, now - view.star.at, colours.accent);
        if (yours !== undefined && spot) drawPop(context, "Hit", spot.x, spot.y - runnerRadius - gap, now - yours, colours.danger);
    },

    scoreOf: (view, slot) => countText(view.hits[slot] ?? 0, "Hit"),

    done: (game, now) => now >= game.endsAt,

    // Fewest Hits Ranks Highest
    standings: (game) => game.slots.map((slot) => ({ slot, score: -game.hits[slot] })),

    // Only For Those Who Played The Whole Game
    resultOf: (game, slot) => countText(game.hits[slot], "Hit"),

    award: (game) => ({
        title: "Untouchable",
        lines: ["The sky missed every time", "The meteors gave up"],
        lowest: true,
        entries: game.slots.filter((slot) => !game.wasAway[slot]).map((slot) => ({ slot, value: game.hits[slot], text: countText(game.hits[slot], "Hit") })),
    }),
} satisfies MiniGame<MeteorShowerGame, MeteorShowerView>;

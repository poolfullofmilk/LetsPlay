import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { clamp, smooth } from "../Geometry.ts";
import { drawMarker, drawMarkers, lookOf } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { answerFor, answerSlack, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { catchToy, fishAhead } from "../Toy/LakeFolk.ts";
import { lightUp } from "../Toy/Light.ts";
import { coralToy, drawLake, dropToys, hookToy } from "../Toy/Places/GoneFishing.ts";
import { type Paint, type Spot, beam, block, bush, church, disc, fadeDown, flood, house, lamp, line, luckAt, moon, mountain, oak, palm, pine, pool, ring, rocks, shade, shape, stars, traceCurve, tuft, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawPlate, drawPop, drawProgressRing, drawStill, ease, fadeFor, markers, pointerSize, sizes, strokes, terrain } from "../Theme.ts";

export const levels = [
    { points: 1, top: 384, bottom: 452 },
    { points: 2, top: 506, bottom: 606 },
    { points: 3, top: 660, bottom: 772 },
    { points: 6, top: 856, bottom: 892 },
    { points: 0, top: 480, bottom: 760 },
    { points: 0, top: 470, bottom: 800 },
] as const;
export const golden = 3;
export const boot = 4;
export const holder = 5;

interface Look {
    back: string;
    side: string;
    belly: string;
    fin: string;
    marks?: "bars" | "spots" | "scales" | "bands" | "stripe" | "waves" | "lights";
    extra?: "eel" | "horn" | "sword" | "crest";
}
export interface Catch {
    name: string;
    long: number;
    high: number;
    slow: number;
    fast: number;
    share: number;
    look?: Look;
}
export interface Water {
    name: string;
    way?: "coral" | "current" | "holes" | "boats" | "dark";
    caught: string;
    catches: Catch[];
}

const old = { slow: 45, fast: 75, share: 0.05 };
const held = { slow: 30, fast: 60, share: 0.02 };
const gold = { back: terrain.lava, side: colours.warning, belly: "#fde68a", fin: terrain.lava };

export const waters: Water[] = [
    {
        name: "Mountain Lake",
        caught: "Shocked",
        catches: [
            { name: "Minnow", long: 28, high: 13, slow: 110, fast: 210, share: 0.36, look: { back: terrain.slate, side: terrain.capShade, belly: terrain.cap, fin: terrain.drift } },
            { name: "Perch", long: 46, high: 23, slow: 100, fast: 200, share: 0.3, look: { back: terrain.frond, side: terrain.leaf, belly: terrain.sail, fin: terrain.lava, marks: "bars" } },
            { name: "Pike", long: 88, high: 21, slow: 120, fast: 230, share: 0.19, look: { back: terrain.moss, side: terrain.field, belly: terrain.plaster, fin: terrain.tile, marks: "spots" } },
            { name: "Golden Carp", long: 58, high: 33, slow: 130, fast: 190, share: 0.08, look: { ...gold, marks: "scales" } },
            { name: "Old Boot", long: 32, high: 28, ...old },
            { name: "Jellyfish", long: 34, high: 42, ...held },
        ],
    },
    {
        name: "Coral Reef",
        way: "coral",
        caught: "Stung",
        catches: [
            { name: "Damselfish", long: 27, high: 17, slow: 120, fast: 220, share: 0.34, look: { back: "#2f6fb5", side: "#4f9be0", belly: "#8fc7f2", fin: "#f2c94c" } },
            { name: "Clownfish", long: 42, high: 25, slow: 90, fast: 180, share: 0.3, look: { back: "#c9571f", side: "#ee8136", belly: "#f7b06c", fin: "#b94a1a", marks: "bands" } },
            { name: "Barracuda", long: 96, high: 18, slow: 170, fast: 280, share: 0.2, look: { back: "#4a6a78", side: "#9db8c2", belly: "#e2edf0", fin: "#3d5864", marks: "waves" } },
            { name: "Golden Moonfish", long: 52, high: 46, slow: 110, fast: 170, share: 0.09, look: { ...gold, marks: "stripe" } },
            { name: "Flip-Flop", long: 36, high: 20, ...old },
            { name: "Pufferfish", long: 38, high: 36, ...held },
        ],
    },
    {
        name: "Wild River",
        way: "current",
        caught: "Pinched",
        catches: [
            { name: "Bleak", long: 30, high: 12, slow: 190, fast: 300, share: 0.34, look: { back: "#5d7a6a", side: "#b9cfc2", belly: "#eef5ee", fin: "#8aa596" } },
            { name: "Trout", long: 52, high: 22, slow: 170, fast: 280, share: 0.31, look: { back: "#6b7a3c", side: "#b6a35a", belly: "#efe0b4", fin: "#8b6a3a", marks: "spots" } },
            { name: "Salmon", long: 80, high: 27, slow: 200, fast: 330, share: 0.2, look: { back: "#8b4a52", side: "#d98078", belly: "#f4c9b8", fin: "#7a3e48", marks: "stripe" } },
            { name: "Golden Sturgeon", long: 92, high: 24, slow: 180, fast: 240, share: 0.08, look: { ...gold, marks: "lights", extra: "crest" } },
            { name: "Rubber Boot", long: 30, high: 32, slow: 80, fast: 120, share: 0.05 },
            { name: "Crayfish", long: 44, high: 24, slow: 60, fast: 90, share: 0.02 },
        ],
    },
    {
        name: "Frozen Lake",
        way: "holes",
        caught: "Shocked",
        catches: [
            { name: "Smelt", long: 29, high: 12, slow: 110, fast: 210, share: 0.36, look: { back: "#5f8fa6", side: "#b9dbe6", belly: "#f2fbff", fin: "#7fb2c6", marks: "stripe" } },
            { name: "Char", long: 50, high: 22, slow: 100, fast: 190, share: 0.3, look: { back: "#3d5d72", side: "#c97f6a", belly: "#f0b49a", fin: "#e8eef2", marks: "spots" } },
            { name: "Cod", long: 74, high: 30, slow: 110, fast: 200, share: 0.2, look: { back: "#6f7250", side: "#a9a878", belly: "#e8e4c8", fin: "#5c5f42", marks: "waves" } },
            { name: "Golden Narwhal", long: 74, high: 32, slow: 120, fast: 180, share: 0.08, look: { ...gold, marks: "spots", extra: "horn" } },
            { name: "Ice Skate", long: 34, high: 30, ...old },
            { name: "Electric Ray", long: 52, high: 24, ...held },
        ],
    },
    {
        name: "Old Harbor",
        way: "boats",
        caught: "Inked",
        catches: [
            { name: "Sprat", long: 26, high: 12, slow: 120, fast: 220, share: 0.36, look: { back: "#3f6a7a", side: "#a9c9c8", belly: "#f0f6ee", fin: "#5f8d94" } },
            { name: "Mackerel", long: 50, high: 19, slow: 130, fast: 240, share: 0.28, look: { back: "#2c6a6a", side: "#7fc0b4", belly: "#eef6ee", fin: "#2c5a5c", marks: "waves" } },
            { name: "Eel", long: 100, high: 14, slow: 100, fast: 190, share: 0.18, look: { back: "#6f6a3a", side: "#b8ad66", belly: "#f0e8c0", fin: "#5a5230", extra: "eel" } },
            { name: "Golden Swordfish", long: 86, high: 27, slow: 170, fast: 250, share: 0.08, look: { ...gold, marks: "stripe", extra: "sword" } },
            { name: "High Heel", long: 33, high: 26, slow: 45, fast: 75, share: 0.08 },
            { name: "Octopus", long: 42, high: 40, ...held },
        ],
    },
    {
        name: "Deep Sea",
        way: "dark",
        caught: "Bitten",
        catches: [
            { name: "Lanternfish", long: 29, high: 14, slow: 100, fast: 190, share: 0.36, look: { back: "#3a3f78", side: "#6a78c0", belly: "#a9b8f0", fin: "#545fa0", marks: "lights" } },
            { name: "Hatchetfish", long: 36, high: 32, slow: 90, fast: 170, share: 0.3, look: { back: "#4f6f80", side: "#a5c6d0", belly: "#e6f4f6", fin: "#6f95a4", marks: "lights" } },
            { name: "Oarfish", long: 116, high: 15, slow: 120, fast: 210, share: 0.19, look: { back: "#a04a58", side: "#b9c8d8", belly: "#e8f0f6", fin: "#d8606a", extra: "eel" } },
            { name: "Golden Fossil Fish", long: 66, high: 35, slow: 110, fast: 170, share: 0.08, look: { ...gold, marks: "scales", extra: "crest" } },
            { name: "Diving Boot", long: 33, high: 30, ...old },
            { name: "Anglerfish", long: 44, high: 36, ...held },
        ],
    },
];

export const kindsOf = waters.map(({ catches }) => catches.map((each, kind) => ({ ...levels[kind], ...each })));

export interface Grounds {
    water: number;
    flow: number;
    spots: [x: number, half: number, top: number][];
}

export type Fish = [kind: number, y: number, at: number, speed: number];
type Shoal = { [id: string]: Fish };

export interface Haul {
    kind: number;
    fish: string | null;
    y: number;
    at: number;
    up: number;
}

export interface Drop {
    x: number;
    from: number;
    at: number;
    haul: Haul | null;
}

type Drops = { [slot: number]: Drop };

export interface GoneFishingGame extends MiniGameState {
    grounds: Grounds;
    endsAt: number;
    coming: [id: number, fish: Fish][];
    shoal: Shoal;
    drops: Drops;
    bitten: BySlot;
    boots: BySlot;
    points: BySlot;
}

interface GoneFishingView {
    grounds: Grounds;
    endsAt: number;
    shoal: Shoal;
    drops: Drops;
    points: BySlot;
}

export const playFor = 65000;
const stockedFor = 45000;
export const shoalsAt = [0.3, 0.66];
const signFor = 300;
const countdownFor = 4000;
const showFor = 600;

export const surface = 300;
export const bed = 944;
export const sinkSpeed = 750;
const bootSpeed = 260;
export const shockFor = 1500;
const hookReach = 7;
const beyond = 100;
const sides = { left: 76, right: boardWidth - 40 };
const bootsLeast = 2;

export const groundsOf = (random: Random, water: number): Grounds => {
    const { way } = waters[water];
    const [count, least, most] = { coral: [4, 96, 128], holes: [7, 46, 46], boats: [3, 124, 168], current: [0, 0, 0], dark: [0, 0, 0] }[way ?? "dark"];
    const wide = (sides.right - sides.left) / Math.max(1, count);
    const spots = Array.from({ length: count }, (_, spot): Grounds["spots"][number] => {
        const half = whole(random, least, most);
        const room = Math.max(0, wide / 2 - half - 60);
        return [Math.round(sides.left + wide * (spot + 0.5) + between(random, -room, room)), half, way === "coral" ? whole(random, 640, 730) : surface];
    });
    return { water, flow: way === "current" ? (random() < 0.5 ? -1 : 1) : 0, spots };
};

export const floorAt = ({ water, spots }: Grounds, x: number): number => (waters[water].way === "coral" ? Math.min(bed, ...spots.filter(([middle, half]) => Math.abs(x - middle) <= half).map(([, , top]) => top)) : bed);

export const aimed = ({ water, spots }: Grounds, x: number): number => {
    const { way } = waters[water];
    const wanted = Math.round(clamp(x, sides.left, sides.right));
    if (way === "holes") return spots.reduce((best, [hole]) => (Math.abs(hole - wanted) < Math.abs(best - wanted) ? hole : best), spots[0][0]);
    const boat = way === "boats" && spots.find(([middle, half]) => Math.abs(middle - wanted) < half + 12);
    return boat ? boat[0] + (wanted < boat[0] ? -1 : 1) * (boat[1] + 12) : wanted;
};

export const swimAt = ([, , at, speed]: Fish, now: number): number => (speed > 0 ? -beyond : boardWidth + beyond) + (speed * (now - at)) / 1000;

const leavesAt = ([, , at, speed]: Fish) => at + ((boardWidth + beyond * 2) / Math.abs(speed)) * 1000;

export const comingOf = (random: Random, players: number, goAt: number, { water, flow }: Grounds): GoneFishingGame["coming"] => {
    const every = 1000 / (1.1 + 0.3 * players);
    const count = Math.ceil((stockedFor + playFor) / every);
    const kinds = kindsOf[water];
    const fishOf = (kind: number, at: number, speed: number): Fish => [kind, Math.round(between(random, kinds[kind].top, kinds[kind].bottom)), Math.round(at) || 0, Math.round(speed)];
    const wayOf = () => flow || (random() < 0.5 ? -1 : 1);
    const fish = Array.from({ length: count }, (_, place): Fish => {
        let chance = random();
        const kind = Math.max(0, kinds.findIndex(({ share }) => (chance -= share) < 0));
        return fishOf(kind, goAt - stockedFor + (place + random()) * every, Math.round(between(random, kinds[kind].slow, kinds[kind].fast)) * wayOf());
    });
    const shoals = shoalsAt.flatMap((share) => {
        const [kind, way, at] = [whole(random, 1, 2), wayOf(), goAt + (share + between(random, -0.06, 0.06)) * playFor];
        const speed = kinds[kind].fast * 1.1;
        return Array.from({ length: 8 + Math.round(players * 0.7) }, (_, place) => fishOf(kind, at + ((place + random() * 0.5) * kinds[kind].long * 1150) / speed, speed * way));
    });
    return [...fish, ...shoals]
        .filter((each) => leavesAt(each) > goAt - countdownFor)
        .sort((one, other) => one[2] - other[2])
        .map((each, place) => [place, each]);
};

const arrive = (game: GoneFishingGame, now: number): GoneFishingGame => {
    while (game.coming.length && game.coming[0][1][2] - lead <= now) {
        const [id, fish] = game.coming.shift()!;
        game.shoal[id] = fish;
    }
    return game;
};

export const meetOf = (grounds: Grounds, fish: Fish, x: number, at: number): number | null => {
    const [kind, y, , speed] = fish;
    const { long, high } = kindsOf[grounds.water][kind];
    const reach = long + hookReach;
    const from = at + ((y - high - surface) / sinkSpeed) * 1000;
    const ahead = x - swimAt(fish, from);
    const last = at + ((Math.min(y + high, floorAt(grounds, x)) - surface) / sinkSpeed) * 1000;
    if (from > last) return null;
    if (Math.abs(ahead) <= reach) return from;
    const wait = ((ahead - Math.sign(speed) * reach) / speed) * 1000;
    return wait > 0 && from + wait <= last ? from + wait : null;
};

const haulOf = (at: number, met: number, fish: string | null, kind: number): Haul => {
    const y = surface + ((met - at) * sinkSpeed) / 1000;
    const up = met + (kind === holder ? shockFor : 0) + ((y - surface) / (kind === boot ? bootSpeed : sinkSpeed)) * 1000;
    return { kind, fish, y: Math.round(y), at: Math.round(met), up: Math.round(up) };
};

export const haulsOf = (grounds: Grounds, shoal: Shoal, drops: Drops): { [slot: number]: Haul } => {
    const hauls: { [slot: number]: Haul } = {};
    const taken = new Set<string>();
    const meets: { slot: number; fish: string; met: number; off: number }[] = [];
    const swimmers = Object.entries(shoal);
    for (const [key, { x, at, haul }] of Object.entries(drops)) {
        const slot = Number(key);
        if (haul) hauls[slot] = haul;
        else
            for (const [fish, each] of swimmers) {
                const met = meetOf(grounds, each, x, at);
                if (met !== null) meets.push({ slot, fish, met, off: Math.abs(swimAt(each, met) - x) });
            }
    }
    meets.sort((one, other) => one.met - other.met || one.off - other.off);
    for (const { slot, fish, met } of meets) {
        if (hauls[slot] || taken.has(fish)) continue;
        const [kind] = shoal[fish];
        hauls[slot] = haulOf(drops[slot].at, met, fish, kind);
        if (kind !== holder) taken.add(fish);
    }
    for (const [key, { x, at }] of Object.entries(drops)) hauls[Number(key)] ??= haulOf(at, at + ((floorAt(grounds, x) - surface) / sinkSpeed) * 1000, null, -1);
    return hauls;
};

export const hookAt = ({ at }: Drop, haul: Haul, now: number): number => {
    if (now < haul.at) return surface + (Math.max(0, now - at) * sinkSpeed) / 1000;
    const rises = haul.at + (haul.kind === holder ? shockFor : 0);
    return haul.y - (haul.y - surface) * clamp((now - rises) / Math.max(1, haul.up - rises), 0, 1);
};

const land = (game: GoneFishingGame, now: number, effects: Effect[]) => {
    const hauls = haulsOf(game.grounds, game.shoal, (game.drops = Object.fromEntries(game.slots.map((slot) => [slot, game.drops[slot]]))));
    for (const slot of game.slots) {
        const drop = game.drops[slot];
        const haul = hauls[slot];
        if (drop.haul) continue;
        if (now >= haul.at && game.bitten[slot] !== drop.at) {
            game.bitten[slot] = drop.at;
            if (haul.kind >= 0) effects.push({ kind: "sound", name: haul.kind === holder ? "trap" : "bounce", slot });
        }
        if (now < haul.up) continue;
        game.drops[slot] = { ...drop, haul };
        if (haul.fish === null || haul.kind === holder) continue;
        delete game.shoal[haul.fish];
        if (game.away?.has(slot)) continue;
        game.points[slot] += levels[haul.kind].points;
        if (haul.kind === boot) game.boots[slot] += 1;
        effects.push({ kind: "sound", name: haul.kind === boot ? "splat" : haul.kind === golden ? "gem" : "coin", slot });
    }
};

let tossed: { clicked: number; drop: Drop | null } = { clicked: 0, drop: null };
export const dropsOn = (view: GoneFishingView, { now, you, clickedAt, pointer }: Pick<DrawPage, "now" | "you" | "clickedAt" | "pointer">): Drops => {
    const said = view.drops[you ?? -1];
    if (you === undefined || !said) return view.drops;
    if (clickedAt !== undefined && pointer && clickedAt !== tossed.clicked) {
        const last = tossed.drop && tossed.drop.at > said.at + grace && clickedAt < tossed.drop.at + answerFor ? { ...view.drops, [you]: tossed.drop } : view.drops;
        const { up } = haulsOf(view.grounds, view.shoal, last)[you];
        const x = aimed(view.grounds, pointer.x);
        tossed = { clicked: clickedAt, drop: clickedAt >= up - answerSlack && clickedAt < view.endsAt ? { x, from: x, at: Math.round(Math.max(clickedAt, up)), haul: null } : null };
    }
    const guess = tossed.drop;
    return guess && said.at < guess.at - grace && now < guess.at + answerFor ? { ...view.drops, [you]: guess } : view.drops;
};

const drawEel = (context: Paint, { long, high, look }: Catch, now: number, beat: number) => {
    const { back, side, belly, fin } = look!;
    const at = (along: number, down = 0): Spot => [along * long, down * high + Math.sin(along * 4.4 - now / beat) * high * 0.7 * (1.1 - along * 0.6)];
    const spine = Array.from({ length: 13 }, (_, step) => at(step / 6 - 1));
    line(context, fin, high * 2.1, spine.slice(1, 11).map(([x, y]): Spot => [x, y - high * 0.35]));
    line(context, back, high * 1.7, spine);
    line(context, side, high * 1.15, spine.map(([x, y]): Spot => [x, y + high * 0.12]));
    line(context, belly, high * 0.4, spine.slice(2).map(([x, y]): Spot => [x, y + high * 0.45]));
    disc(context, side, ...at(0.96), high * 1.15, high * 0.95);
    disc(context, "#ffffff", ...at(1, -0.28), 5);
    disc(context, colours.chrome, at(1)[0] + 1.5, at(1, -0.28)[1], 2.8);
};

const drawFish = (context: Paint, caught: Catch, now: number, beat: number) => {
    const { long, high, look } = caught;
    const { back, side, belly, fin, marks, extra } = look!;
    if (extra === "eel") return drawEel(context, caught, now, beat);
    const wag = Math.sin(now / beat) * high * 0.4;
    const at = (along: number, down: number): Spot => [along * long, down * high];
    const [tailX, tailY] = at(-0.62, 0);
    shape(context, fin, [[tailX + long * 0.1, tailY], [-long, -high * 0.82 + wag], [-long * 0.86, wag * 0.6], [-long, high * 0.82 + wag]], high * 0.4);
    drawStill(context, `${caught.name} ${back}`, [0, 0, long * 3.6, high * 4], (still) => {
        if (extra === "horn") for (const [tone, width] of [[terrain.plaster, 8], [terrain.sail, 4]] as const) line(still, tone, width, [at(0.92, -0.1), at(1.62, -0.5)]);
        if (extra === "sword") line(still, side, 8, [at(0.9, 0.04), at(1.2, 0), at(1.6, -0.06)]);
        shape(still, fin, extra === "sword" ? [at(0.34, -0.6), at(0.1, -1.7), at(-0.3, -1.1), at(-0.36, -0.5)] : [at(0.22, -0.7), at(-0.06, -1.04), at(-0.36, -0.94), at(-0.4, -0.5)], high * 0.35);
        shape(still, fin, [at(0.08, 0.66), at(-0.16, 1.02), at(-0.34, 0.6)], high * 0.3);
        if (extra === "crest") for (const along of [0.3, 0.12, -0.08, -0.28]) shape(still, fin, [at(along + 0.1, -0.66), at(along - 0.06, -1.24), at(along - 0.14, -0.6)], 4);
        still.beginPath();
        still.moveTo(...at(1, 0.08));
        still.bezierCurveTo(...at(0.74, -0.9), ...at(0.1, -1.04), ...at(-0.7, -0.16));
        still.quadraticCurveTo(...at(-0.76, 0), ...at(-0.7, 0.16));
        still.bezierCurveTo(...at(0.1, 1.04), ...at(0.74, 0.9), ...at(1, 0.08));
        still.fillStyle = fadeDown(still, -high * 0.8, high * 0.8, back, side, side, belly);
        still.fill();
        if (marks === "bars") for (const [along, tall] of [[0.3, 0.5], [0.06, 0.52], [-0.18, 0.4], [-0.4, 0.26]]) line(still, alpha(terrain.jungle, 0.5), 5, [at(along, -tall - 0.1), at(along - 0.03, tall * 0.5)]);
        if (marks === "bands") for (const [along, tall, width] of [[0.42, 0.52, 9], [-0.06, 0.6, 10], [-0.5, 0.26, 7]]) for (const [tone, more] of [[colours.chrome, 4], [terrain.sail, 0]] as const) line(still, tone, width + more, [at(along, -tall), at(along + 0.06, 0), at(along, tall)]);
        if (marks === "waves") for (const along of [0.34, 0.14, -0.06, -0.26, -0.44]) line(still, alpha(terrain.jungle, 0.45), 4, [at(along, -0.5 + Math.abs(along - 0.1) * 0.4), at(along - 0.05, -0.3), at(along + 0.03, -0.08)]);
        if (marks === "spots") for (const [along, down] of [[0.42, -0.2], [0.26, 0.14], [0.12, -0.3], [-0.04, 0.08], [-0.2, -0.22], [-0.34, 0.1], [-0.48, -0.1]]) disc(still, alpha(terrain.sail, 0.5), along * long, down * high, 4.5, 3);
        if (marks === "lights") for (const [along, down] of [[0.5, 0.26], [0.3, 0.38], [0.08, 0.42], [-0.14, 0.34], [-0.36, 0.2]]) for (const [reach, strength] of [[7, 0.3], [3.4, 1]]) disc(still, alpha("#dff7ff", strength), along * long, down * high, reach);
        if (marks === "stripe") line(still, alpha("#ffffff", 0.4), Math.max(4, high * 0.18), [at(0.44, -0.04), at(-0.1, -0.1), at(-0.6, 0)]);
        if (marks === "scales") for (const [along, down] of [[0.22, -0.3], [0.22, 0.24], [0.02, -0.02], [-0.02, -0.52], [-0.02, 0.48], [-0.2, -0.26], [-0.2, 0.22], [-0.4, 0]]) ring(still, alpha(terrain.lava, 0.6), 2, along * long, down * high, 6, 7);
        still.strokeStyle = alpha(terrain.jungle, 0.35);
        still.lineWidth = strokes.hair;
        still.beginPath();
        still.arc(long * 0.4, 0, high * 0.5, -0.9, 0.9);
        still.stroke();
        const eye = clamp(high * 0.26, 3.6, 7);
        disc(still, "#ffffff", long * 0.66, -high * 0.18, eye);
        disc(still, colours.chrome, long * 0.66 + eye * 0.25, -high * 0.18, eye * 0.55);
    });
};

const boots: ((context: Paint) => void)[] = [
    (context) => {
        shape(context, terrain.trunk, [[-24, -28], [4, -28], [6, 2], [30, 8], [32, 22], [-26, 22]], 9);
        shape(context, terrain.shadow, [[-24, -28], [-12, -28], [-12, 22], [-26, 22]], 6);
        block(context, terrain.timber, -28, 18, 60, 10, 4);
        block(context, terrain.plank, -28, -28, 35, 10, 5);
        for (const down of [-10, -1, 8]) line(context, terrain.sail, 2.5, [[-4, down], [6 + (down + 10) * 0.3, down - 3]]);
        disc(context, terrain.leaf, -14, 8, 8, 4, 0.5);
    },
    (context) => {
        shape(context, "#2c7f86", [[-36, 2], [-20, -8], [10, -10], [34, -6], [36, 8], [10, 16], [-22, 14]], 12);
        shape(context, "#56b6b4", [[-32, 0], [-18, -8], [10, -10], [32, -6], [32, 3], [8, 9], [-20, 9]], 10);
        line(context, terrain.bloom, 7, [[20, -6], [2, -19], [-10, -2]]);
        line(context, terrain.bloom, 7, [[20, -6], [10, -19], [2, 5]]);
    },
    (context) => {
        shape(context, "#8a9a3c", [[-20, -32], [8, -32], [10, 4], [28, 10], [30, 24], [-20, 24]], 9);
        shape(context, "#b5c458", [[-14, -28], [0, -28], [2, 12], [-14, 14]], 6);
        block(context, "#5d6a28", -24, 20, 56, 10, 4);
        block(context, terrain.sail, -23, -33, 34, 8, 4);
    },
    (context) => {
        shape(context, terrain.sail, [[-22, -30], [4, -30], [6, -4], [28, 2], [30, 14], [-24, 14]], 8);
        block(context, terrain.bloom, -24, -31, 30, 9, 4);
        for (const down of [-14, -6, 2]) line(context, terrain.slate, 2.5, [[-2, down], [9, down - 2]]);
        for (const along of [-16, 18]) line(context, terrain.drift, 4, [[along, 14], [along, 25]]);
        line(context, terrain.cap, 5, [[-30, 26], [30, 26], [35, 20]]);
    },
    (context) => {
        shape(context, "#8a3f63", [[-30, -22], [-12, -18], [6, 6], [30, 12], [33, 22], [8, 22], [-14, 4], [-28, 0]], 8);
        line(context, "#6b2f4d", 6, [[-26, -4], [-24, 12], [-25, 25]]);
        shape(context, "#c77aa2", [[-27, -19], [-14, -15], [2, 5], [-8, 3], [-24, -6]], 5);
        disc(context, terrain.gold, 22, 12, 5);
    },
    (context) => {
        shape(context, "#8c6a38", [[-24, -28], [6, -28], [8, 0], [30, 6], [32, 18], [-26, 18]], 9);
        block(context, terrain.drift, -30, 14, 64, 14, 4);
        for (const down of [-20, -4]) {
            block(context, "#c9a055", -27, down, 36, 8, 4);
            disc(context, terrain.cap, 4, down + 4, 3);
        }
        disc(context, "#c9a055", 22, 8, 8, 6);
    },
];

const tentacle = (from: Spot, long: number, now: number, sway: number): Spot[] => [from, [from[0] + sway * Math.sin(now / 300 + from[0]), from[1] + long * 0.5], [from[0] + sway * 1.3 * Math.sin(now / 300 + from[0] + 1.6), from[1] + long]];
const drawFace = (context: Paint, y: number, wide: number) => {
    for (const side of [-wide, wide]) disc(context, colours.chrome, side + 1, y, 3.4, 4.4);
    line(context, colours.chrome, 2, [[-4, y + 6], [1, y + 9], [6, y + 6]]);
};

const holders: ((context: Paint, now: number) => void)[] = [
    (context, now) => {
        const swell = 1 + 0.06 * Math.sin(now / 380);
        drawGlow(context, 0, -8, 70, terrain.bloom);
        for (const [along, long] of [[-20, 36], [-10, 46], [0, 40], [10, 47], [20, 35]]) line(context, alpha(terrain.bloom, 0.7), 3.5, tentacle([along, -6], long, now, 5));
        context.save();
        context.scale(swell, 2 - swell);
        context.beginPath();
        context.moveTo(-34, -6);
        context.bezierCurveTo(-34, -52, 34, -52, 34, -6);
        for (let frill = 0; frill < 4; frill++) context.quadraticCurveTo(25.5 - frill * 17, 5, 17 - frill * 17, -6);
        context.fillStyle = fadeDown(context, -42, 0, "#fbcfe8", terrain.bloom, alpha(terrain.bloom, 0.75));
        context.fill();
        context.restore();
        disc(context, alpha("#ffffff", 0.55), -13, -28, 8, 5, -0.5);
        drawFace(context, -16, 10);
    },
    (context, now) => {
        const swell = 31 + 2.5 * Math.sin(now / 420);
        for (let spike = 0; spike < 16; spike++) line(context, "#b98a34", 5, [[Math.cos(spike * 0.393) * swell * 0.8, Math.sin(spike * 0.393) * swell * 0.8], [Math.cos(spike * 0.393) * (swell + 9), Math.sin(spike * 0.393) * (swell + 9)]]);
        shape(context, "#d9a94a", [[-30, 0], [-50, -14], [-46, 0], [-50, 14]], 6);
        disc(context, "#e3b65a", 0, 0, swell, swell * 0.95);
        disc(context, "#f8ecc8", 3, 12, swell * 0.76, swell * 0.5);
        for (const [x, y] of [[-14, -16], [-2, -22], [-20, -4]]) disc(context, "#a8752a", x, y, 4.5, 3.5);
        for (const side of [4, 22]) {
            disc(context, "#ffffff", side, -8, 8);
            disc(context, colours.chrome, side + 2, -7, 4);
        }
        line(context, "#8a5c1e", 5, [[9, 6], [16, 8], [21, 5]]);
    },
    (context, now) => {
        const snap = 3 * Math.sin(now / 260);
        for (const [back, tone] of [[-40, "#8a3d2c"], [-28, "#a94f38"], [-15, "#bd5f45"]] as const) disc(context, tone, back, 2, 12, 13);
        for (const side of [-1, 1]) {
            shape(context, "#8a3d2c", [[-44, 2], [-60, side * 13], [-50, side * 15]], 5);
            for (const leg of [-6, 4, 14]) line(context, "#8a3d2c", 4, [[leg, side * 8], [leg + 4, side * 19], [leg + 10, side * 23]]);
            line(context, "#a94f38", 7, [[18, side * 6], [30, side * 17], [42, side * 15]]);
            shape(context, "#cf7052", [[38, side * 9], [52, side * (6 + snap)], [62, side * 12], [50, side * 15], [62, side * (22 + snap)], [46, side * 23]], 5);
            line(context, "#cf7052", 2.5, [[26, side * 3], [44, side * 2], [64, side * 5 - 6]]);
        }
        disc(context, "#cf7052", 8, 0, 24, 15);
        for (const side of [-6, 6]) disc(context, colours.chrome, 24, side, 3.5);
    },
    (context, now) => {
        const flap = Math.sin(now / 420) * 9;
        line(context, "#4f6275", 5, [[-28, 2], [-56, 6], [-82, 2 + flap * 0.5]]);
        shape(context, "#5f7890", [[36, 2], [4, -24 - flap], [-30, 0], [4, 24 + flap * 0.4]], 14);
        shape(context, "#86a3bd", [[30, 1], [4, -16 - flap * 0.8], [-22, 0], [4, 13]], 12);
        for (const [x, y] of [[-6, -6], [2, 4], [-12, 3]]) disc(context, alpha(colours.warning, 0.8), x, y, 4);
        for (const side of [-5, 5]) disc(context, colours.chrome, 22, side, 3.2);
    },
    (context, now) => {
        for (const [tone, width] of [["#7a3f68", 11], ["#b06a98", 7]] as const) for (const [along, long] of [[-26, 34], [-16, 44], [-6, 40], [6, 45], [16, 40], [26, 33]]) line(context, tone, width, tentacle([along, 2], long, now, 7));
        disc(context, "#7a3f68", 0, -14, 33, 31);
        disc(context, "#b06a98", 0, -15, 30, 28);
        disc(context, alpha("#ffffff", 0.35), -13, -29, 9, 6, -0.5);
        for (const side of [-10, 12]) {
            disc(context, "#ffffff", side, -10, 8);
            disc(context, colours.chrome, side + 1, -9, 4.5);
        }
        line(context, "#7a3f68", 3, [[-4, 4], [1, 7], [6, 4]]);
    },
    (context, now) => {
        const lamp: Spot = [44 + 3 * Math.sin(now / 420), -42 + 4 * Math.sin(now / 360)];
        line(context, "#4b3f5c", 4, [[6, -30], [24, -52], lamp]);
        drawGlow(context, ...lamp, 66, "#dff7ff");
        disc(context, "#eaffff", ...lamp, 7);
        shape(context, "#4b3f5c", [[-30, 0], [-50, -16], [-44, 0], [-50, 16]], 6);
        disc(context, "#4b3f5c", 0, 0, 38, 34);
        disc(context, "#6a5a80", -3, -5, 32, 26);
        shape(context, colours.chrome, [[0, 4], [38, -4], [34, 18], [4, 22]], 8);
        for (const [x, y, down] of [[8, 5, 9], [18, 3, 10], [28, 1, 9], [12, 20, -8], [24, 18, -8]]) shape(context, terrain.sail, [[x - 4, y], [x + 4, y], [x, y + down]], 2);
        disc(context, "#ffffff", 14, -14, 7);
        disc(context, colours.chrome, 16, -13, 3.6);
    },
];

const drawCatch = (context: Paint, water: number, kind: number, now: number, beat: number) => {
    if (kind === boot) drawStill(context, `boot ${water}`, [0, 0, 120, 120], boots[water]);
    else if (kind === holder) holders[water](context, now);
    else drawFish(context, waters[water].catches[kind], now, beat);
};

interface Lamp extends Point {
    light: number;
}
const swum = new Map<string, Fish>();
const drawShoal = (context: Paint, { water }: Grounds, shoal: Shoal, caught: ReadonlySet<string | null>, lamps: readonly Lamp[], now: number) => {
    const base = context.globalAlpha;
    const dark = waters[water].way === "dark";
    for (const [id, fish] of Object.entries(shoal)) {
        swum.set(id, fish);
        if (caught.has(id)) continue;
        const [kind, y, , speed] = fish;
        const { long } = kindsOf[water][kind];
        const x = swimAt(fish, now);
        if (Math.abs(x - boardWidth / 2) > boardWidth / 2 + long * 1.7) continue;
        const near = dark ? Math.max(0, ...lamps.map((lamp) => lamp.light * (1 - Math.max(0, Math.hypot(x - lamp.x, (y - lamp.y) * 0.5) - long) / 190))) : 1;
        context.save();
        context.globalAlpha = base * (0.2 + 0.8 * ease(near * 1.6));
        context.translate(x, y);
        if (kind === golden) drawGlow(context, 0, 0, 92, colours.warning);
        const isBack = speed < 0 && kind !== boot && !(kind === holder && (water === 0 || water === 4));
        if (kind === boot) context.rotate(0.12 * Math.sin(now / 900 + y));
        if (!catchToy(context, water, kind, waters[water].catches[kind], now + y * 40, 16000 / Math.abs(speed), isBack ? -1 : 1)) {
            if (isBack) context.scale(-1, 1);
            drawCatch(context, water, kind, now + y * 40, 16000 / Math.abs(speed));
        }
        context.restore();
    }
};

const jetty = 236;
const boards = [420, 556, 716, 874] as const;

interface Scene {
    sky: string[];
    sea: string[];
    hills: [string, string];
    beds: [string, string];
    plants: [string, string];
    beams: number;
    light: number;
}
const scenes: Scene[] = [
    { sky: [alpha(terrain.slate, 0.95), alpha(terrain.bloom, 0.62), alpha(terrain.lava, 0.72), alpha(terrain.gold, 0.8)], sea: ["#356c60", "#285a52", "#1d464a", "#173941", "#112d35"], hills: ["#1b4347", "#163a3f"], beds: [terrain.stone, terrain.floor], plants: [terrain.leaf, terrain.frond], beams: 0.16, light: 1.7 },
    { sky: ["#3f7fa6", "#5f9fb0", "#a3b89c", "#c9b072"], sea: ["#2c8088", "#236c7a", "#1b5868", "#164758", "#123a4a"], hills: ["#1a5362", "#164654"], beds: [terrain.sand, terrain.lane], plants: ["#8a5a78", "#4f8f6a"], beams: 0.2, light: 1.7 },
    { sky: ["#5d7690", "#8195a0", "#a8a48e", "#b59a62"], sea: ["#52704c", "#435f48", "#334d41", "#273d38", "#1d302f"], hills: ["#2f4839", "#263c32"], beds: [terrain.ruin, terrain.stone], plants: ["#7a9a4a", "#567a3c"], beams: 0.12, light: 1.65 },
    { sky: ["#24385c", "#35607a", "#6b93a0", "#a9bcc4"], sea: ["#2d6681", "#25546e", "#1d435a", "#173549", "#122a3a"], hills: ["#1c4057", "#17354a"], beds: [terrain.pack, terrain.cliff], plants: ["#4f8a8a", "#3d6f78"], beams: 0.22, light: 1.65 },
    { sky: ["#2b2f5a", "#53416e", "#8b5468", "#b97a55"], sea: ["#2a5563", "#224754", "#1b3946", "#162e3a", "#112530"], hills: ["#1b3a44", "#16303a"], beds: [terrain.floor, terrain.wall], plants: [terrain.frond, terrain.pine], beams: 0.08, light: 1.6 },
    { sky: ["#10142e", "#1a2148", "#2a3563", "#3c4a76"], sea: ["#1d3a66", "#162b50", "#10203e", "#0c172e", "#091122"], hills: ["#131f3c", "#0f1930"], beds: ["#262f4a", "#1b2238"], plants: ["#3f9a9a", "#6a5fa8"], beams: 0.05, light: 1.4 },
];

const shores: ((context: Paint, random: Random) => void)[] = [
    (context, random) => {
        drawGlow(context, 1190, 214, 460, colours.warning);
        disc(context, terrain.cap, 1190, 208, 44);
        for (const [x, size] of [[150, 1.25], [470, 0.95], [1010, 1.1], [1420, 1.45], [1770, 1]] as const) mountain(context, x, 274, size);
        block(context, terrain.canopy, -20, 262, boardWidth + 40, 60, 0);
        for (let x = -10; x < boardWidth + 30; x += between(random, 22, 62)) pine(context, x, between(random, 262, 276), between(random, 0.6, 1.2));
        for (let x = 30; x < boardWidth; x += between(random, 130, 340)) bush(context, random, x, 282, 1.1);
    },
    (context, random) => {
        drawGlow(context, 520, 120, 420, colours.warning);
        disc(context, "#f3e2a6", 520, 118, 40);
        for (const [x, wide, high] of [[190, 300, 60], [860, 260, 44], [1500, 380, 74]] as const) {
            disc(context, terrain.tuft, x, 268, wide * 0.8, high);
            disc(context, terrain.sand, x, 276, wide, 22);
            for (let tree = 0; tree < 7; tree++) palm(context, x + (tree - 3) * wide * 0.24 + between(random, -14, 14), 268 - Math.max(0, 1 - Math.abs(tree - 3) / 3) * high * 0.5, between(random, 1.5, 2.3));
        }
    },
    (context, random) => {
        for (const [tone, foot, lift] of [[terrain.field, 190, 60], [terrain.lane, 226, 40]] as const) pool(context, tone, [[-200, 400], ...Array.from({ length: 12 }, (_, hill): Spot => [-120 + hill * 200, foot + (hill % 2 ? lift : -lift * 0.3) + random() * 14]), [2200, 400]]);
        for (const [x, size] of [[380, 1.5], [1280, 1.7]] as const) house(context, x, 250, size, terrain.plaster, terrain.tile, true);
        for (let x = -10; x < boardWidth + 30; x += between(random, 40, 96)) if (Math.abs(x - 380) > 70 && Math.abs(x - 1280) > 80) random() < 0.4 ? pine(context, x, 268, between(random, 0.9, 1.5)) : oak(context, x, 270, between(random, 1.1, 1.8));
        block(context, terrain.crown, -20, 264, boardWidth + 40, 60, 0);
    },
    (context, random) => {
        for (let curtain = 0; curtain < 4; curtain++) beam(context, curtain % 2 ? "#6fd0b4" : "#8fb4e0", 0.3, [300 + curtain * 420, 60], [200 + curtain * 460, 250], 90, 220);
        for (const [x, size] of [[90, 1.4], [430, 1], [760, 1.25], [1240, 1.05], [1560, 1.5], [1860, 1.1]] as const) mountain(context, x, 268, size);
        block(context, terrain.drift, -20, 252, boardWidth + 40, 60, 0);
        for (let x = -10; x < boardWidth + 30; x += between(random, 44, 130)) pine(context, x, between(random, 250, 262), between(random, 0.8, 1.4), true);
    },
    (context, random) => {
        drawGlow(context, 900, 250, 620, colours.warning);
        block(context, terrain.cliff, -20, 240, boardWidth + 40, 70, 0);
        for (let x = 60; x < boardWidth; x += between(random, 96, 136)) if (Math.abs(x - 1010) > 80 && x < 1690) house(context, x, 246, between(random, 1.5, 2.1), pick(random, [terrain.plaster, terrain.sand, terrain.slab, terrain.thatch]), pick(random, [terrain.tile, terrain.slate, terrain.crag]), true);
        church(context, 1010, 246, 1.9, terrain.slab, terrain.slate, true);
        shape(context, terrain.sail, [[1766, 246], [1780, 110], [1820, 110], [1834, 246]], 6);
        for (const y of [140, 196]) block(context, terrain.tile, 1773 - (y - 110) * 0.08, y, 54 + (y - 110) * 0.16, 26, 2);
        block(context, terrain.crag, 1772, 102, 56, 10, 4);
        block(context, colours.warning, 1784, 78, 32, 26, 6);
        shape(context, terrain.tile, [[1776, 80], [1800, 56], [1824, 80]], 5);
        drawGlow(context, 1800, 90, 150, colours.warning);
        for (const x of [330, 700, 1330]) lamp(context, x, 250, 74);
    },
    (context) => {
        stars(context, 41, 0, 40, boardWidth, 190, 130);
        moon(context, 1420, 138, 46);
        pool(context, "#141c3a", [[-100, 330], [60, 250], [260, 226], [420, 262], [560, 330]]);
        for (const x of [90, 180, 300]) pine(context, x, 252, 1);
        for (let wave = 0; wave < 26; wave++) line(context, alpha("#9fb4e0", 0.22), 3, [[(wave * 173) % boardWidth, 262 + (wave % 4) * 9], [((wave * 173) % boardWidth) + 60, 260 + (wave % 4) * 9], [((wave * 173) % boardWidth) + 120, 262 + (wave % 4) * 9]]);
    },
];

const paintJetty = (context: Paint, { water, spots }: Grounds) => {
    const random = seeded(64);
    if (waters[water].way === "holes") {
        const edges = [-60, ...spots.flatMap(([x, half]) => [x - half, x + half]), boardWidth + 60];
        for (let floe = 0; floe < edges.length; floe += 2) {
            const [left, wide] = [edges[floe], edges[floe + 1] - edges[floe]];
            block(context, terrain.glaze, left, jetty, wide, 84, [12, 12, 26, 26]);
            block(context, terrain.capShade, left, jetty, wide, 50, [12, 12, 20, 20]);
            block(context, terrain.cap, left, jetty, wide, 20, 10);
            for (let drip = left + 30; drip < left + wide - 20; drip += between(random, 26, 64)) shape(context, alpha(terrain.capShade, 0.7), [[drip - 9, jetty + 78], [drip + 9, jetty + 78], [drip, jetty + between(random, 92, 124)]], 5);
        }
        return;
    }
    const [plank, seam, under] = water === 5 ? [terrain.timber, "#463626", terrain.snow] : water === 4 ? [terrain.slab, terrain.ruin, terrain.cliff] : [terrain.plank, terrain.trunk, terrain.timber];
    for (let x = 112; x < boardWidth; x += 212) {
        if (water === 0) {
            block(context, terrain.tile, x - 50, jetty + 22, 100, 54, 26);
            for (const side of [-28, 22]) block(context, terrain.crag, x + side, jetty + 20, 7, 58, 3);
            block(context, alpha(terrain.sail, 0.22), x - 38, jetty + 29, 76, 7, 3);
        } else if (water < 3) for (const side of [-12, 12]) line(context, water === 1 ? terrain.thatch : terrain.trunk, 12, [[x + side, jetty + 16], [x + side * 1.6, surface + 40]]);
        else if (water === 4) block(context, terrain.cliff, x - 26, jetty + 16, 52, surface - jetty + 20, 6);
        else {
            line(context, terrain.snow, 14, [[x, jetty + 16], [x, surface + 30]]);
            line(context, terrain.timber, 5, [[x + 60, jetty], [x + 60, jetty - 74], [x + 86, jetty - 74]]);
            drawGlow(context, x + 86, jetty - 52, 74, colours.warning);
            block(context, colours.warning, x + 78, jetty - 66, 17, 24, 5);
        }
    }
    block(context, under, -20, jetty + 14, boardWidth + 40, 18, 4);
    for (let x = -10; x < boardWidth; x += 61) {
        block(context, random() < 0.5 ? plank : seam, x, jetty, 58, 19, 5);
        line(context, terrain.shadow, 2, [[x + 8, jetty + 7], [x + 46, jetty + 6 + random() * 4]]);
        if (water !== 4) for (const nail of [8, 50]) disc(context, terrain.crag, x + nail, jetty + 13, 2);
    }
    if (waters[water].way === "boats")
        for (const [index, [x, half]] of spots.entries()) {
            const tone = [terrain.tile, terrain.cascade, terrain.gold][index % 3];
            shape(context, terrain.timber, [[x - half - 4, 262], [x + half + 4, 262], [x + half * 0.74, 342], [x - half * 0.74, 342]], 22);
            shape(context, tone, [[x - half, 266], [x + half, 266], [x + half * 0.8, 318], [x - half * 0.8, 318]], 16);
            line(context, terrain.sail, 7, [[x - half + 12, 278], [x + half - 12, 278]]);
            for (const along of [-0.5, 0, 0.5]) {
                disc(context, terrain.crag, x + along * half, 298, 13);
                disc(context, terrain.floor, x + along * half, 298, 6);
            }
        }
};

const paintCart = (context: Paint, x: number, y: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(0.16);
    shape(context, terrain.timber, [[-96, -64], [96, -64], [76, -8], [-76, -8]], 10);
    for (const down of [-52, -34, -18]) line(context, terrain.trunk, 9, [[-84 + (down + 64) * 0.3, down], [84 - (down + 64) * 0.3, down]]);
    for (const along of [-70, 0, 70]) block(context, terrain.timber, along - 5, -66, 10, 60, 3);
    line(context, terrain.trunk, 10, [[84, -34], [150, -8]]);
    ring(context, terrain.timber, 11, -44, 4, 34);
    for (let spoke = 0; spoke < 4; spoke++) line(context, terrain.timber, 6, [[-44 - Math.cos(spoke * 0.785) * 30, 4 - Math.sin(spoke * 0.785) * 30], [-44 + Math.cos(spoke * 0.785) * 30, 4 + Math.sin(spoke * 0.785) * 30]]);
    disc(context, terrain.trunk, -44, 4, 8);
    for (const [along, down, size] of [[-60, -66, 22], [20, -62, 30], [66, -20, 16]]) disc(context, terrain.moss, along, down, size, size * 0.4);
    context.restore();
};

const paintStarfish = (context: Paint, colour: string, x: number, y: number, size: number) => {
    for (let arm = 0; arm < 5; arm++) line(context, colour, size * 0.6, [[x, y], [x + Math.cos(arm * 1.257 + x) * size, y + Math.sin(arm * 1.257 + x) * size * 0.7]]);
};

const sunken: ((context: Paint) => void)[] = [
    (context) => paintCart(context, 1480, bed + 14),
    (context) => {
        for (const [x, y, size] of [[620, 1000, 24], [1310, 1016, 20], [1660, 1000, 26]]) paintStarfish(context, terrain.lava, x, y, size);
        block(context, terrain.timber, 1440, bed - 12, 130, 62, 8);
        block(context, terrain.trunk, 1436, bed - 44, 138, 44, [26, 26, 6, 6]);
        for (const x of [1452, 1544]) block(context, terrain.gold, x, bed - 44, 14, 94, 3);
        for (const [x, y] of [[1492, -2], [1512, -8], [1530, 0], [1478, 2]]) disc(context, colours.warning, x, bed + y, 10, 7);
    },
    (context) => {
        for (const [x, y, size] of [[420, 972, 3.4], [980, 980, 2.6], [1530, 974, 3.6], [1250, 992, 1.8]]) rocks(context, x, y, size, terrain.crag, terrain.rock);
        line(context, terrain.timber, 44, [[680, bed + 30], [880, bed + 12]]);
        line(context, terrain.trunk, 32, [[684, bed + 26], [876, bed + 8]]);
        disc(context, terrain.plank, 882, bed + 10, 12, 21, 0.1);
    },
    (context) => {
        for (const [x, y, size] of [[360, 976, 3], [1010, 984, 2.2], [1600, 974, 3.4]]) rocks(context, x, y, size, terrain.powder, terrain.capShade);
        for (const lift of [0, 26]) line(context, terrain.tile, 8, [[680, bed + 30 - lift], [820, bed + 22 - lift], [850, bed + 2 - lift], [838, bed - 12 - lift]]);
        for (const x of [700, 750, 800]) block(context, terrain.plank, x, bed - 4, 34, 12, 4);
    },
    (context) => {
        for (const [x, y, size, tone] of [[1430, 2, 84, terrain.plank], [1520, 20, 66, terrain.trunk], [1462, -70, 62, terrain.trunk]] as const) {
            block(context, terrain.timber, x - size / 2, bed + y - size / 2, size, size, 6);
            block(context, tone, x - size / 2 + 6, bed + y - size / 2 + 6, size - 12, size - 12, 4);
            line(context, terrain.timber, 8, [[x - size / 2 + 10, bed + y - size / 2 + 10], [x + size / 2 - 10, bed + y + size / 2 - 10]]);
        }
        line(context, terrain.crag, 15, [[560, bed - 92], [590, bed + 34]]);
        line(context, terrain.crag, 15, [[520, bed - 4], [540, bed + 34], [592, bed + 44], [640, bed + 16], [644, bed - 22]]);
        line(context, terrain.crag, 13, [[530, bed - 62], [600, bed - 76]]);
        ring(context, terrain.crag, 8, 556, bed - 106, 14);
        ring(context, terrain.shade, 24, 1010, bed + 26, 40, 30, 0.2);
    },
    (context) => {
        shape(context, "#3a3148", [[1270, bed - 30], [1640, bed - 70], [1600, bed + 60], [1320, bed + 60]], 24);
        for (let rib = 0; rib < 6; rib++) line(context, "#544766", 12, [[1310 + rib * 56, bed + 50], [1296 + rib * 58, bed - 20 - rib * 6], [1306 + rib * 60, bed - 84 - rib * 8]]);
        line(context, "#544766", 13, [[1440, bed - 40], [1410, bed - 250]]);
        line(context, "#544766", 9, [[1360, bed - 180], [1470, bed - 200]]);
        shape(context, alpha("#9aa3c8", 0.35), [[1366, bed - 170], [1464, bed - 188], [1452, bed - 110], [1400, bed - 92]], 10);
    },
];

const coralTones = [["#a8506c", "#dc96ac"], ["#b07a3a", "#dcb274"], ["#6c5796", "#a594c8"], ["#357a70", "#74b5a4"], ["#a85f44", "#d89c7e"]];
const paintCoral = (context: Paint, spots: Grounds["spots"]) => {
    for (const [index, [x, half, top]] of spots.entries()) {
        const random = seeded(Math.round(x) + top);
        shade(context, x, bed + 44, half * 1.35, 26, 0, 0.4);
        shape(context, "#464a66", [[x - half - 18, bed + 46], [x - half + between(random, -6, 6), (top + bed) / 2], [x - half, top + 40], [x - half + 16, top + 4], [x - half * 0.3, top + 8], [x + half * 0.3, top], [x + half - 14, top + 6], [x + half, top + 50], [x + half + between(random, -6, 6), (top + bed) / 2], [x + half + 18, bed + 46]], 34);
        for (let ledge = 0; ledge < 6; ledge++) {
            const down = top + 40 + (ledge * (bed - top)) / 6.6;
            shape(context, alpha(ledge % 2 ? "#5c6180" : "#363a54", 0.7), [[x - half * between(random, 0.5, 0.95), down], [x + half * between(random, 0.5, 0.95), down - 14], [x + half * 0.5, down + 26], [x - half * 0.5, down + 30]], 16);
        }
        for (let plant = 0; plant < 16; plant++) {
            const row = Math.floor(plant / 4);
            const [deep, light] = coralTones[(plant * 2 + index + row) % coralTones.length];
            const at = x + ((plant % 4) - 1.5 + (row % 2) * 0.3) * half * 0.46 + between(random, -16, 16);
            const foot = top + 42 + (row * (bed - top)) / 4.1 + between(random, row ? -20 : 0, 20);
            const sort = (plant + index + row) % 4;
            if (sort === 0)
                for (const [lean, long] of [[-22, 30], [-8, 42], [7, 39], [21, 28]]) {
                    line(context, deep, 14, [[at, foot], [at + lean * 0.6, foot - long * 0.5], [at + lean, foot - long + 6]]);
                    line(context, light, 6, [[at, foot], [at + lean * 0.6, foot - long * 0.5], [at + lean, foot - long + 6]]);
                }
            else if (sort === 1) {
                disc(context, deep, at, foot - 10, 30, 23);
                for (const reach of [22, 14, 6]) ring(context, light, 4, at, foot - 10, reach, reach * 0.72);
            } else if (sort === 2)
                for (const [aside, long] of [[-15, 26], [0, 40], [15, 31]]) {
                    block(context, deep, at + aside - 9, foot - long, 18, long + 10, 8);
                    disc(context, light, at + aside, foot - long + 4, 9, 5);
                }
            else {
                shape(context, deep, [[at, foot + 8], [at - 32, foot - 26], [at - 12, foot - 40], [at + 14, foot - 39], [at + 32, foot - 22]], 12);
                for (const lean of [-18, -6, 7, 19]) line(context, light, 3, [[at, foot], [at + lean, foot - 28]]);
            }
        }
    }
};

const paintWater = (context: Paint, grounds: Grounds) => {
    const { water } = grounds;
    const { sky, sea, hills, beds, plants, beams } = scenes[water];
    const random = seeded(51 + water);
    flood(context, sea[2]);
    wash(context, sky, 0, 0, boardWidth, surface);
    if (water !== 5) for (const [x, y, wide] of [[300, 96, 190], [700, 132, 150], [1540, 92, 230], [1060, 112, 120]]) for (const [aside, down, share] of [[0, 0, 1], [60, 11, 0.6], [-70, 8, 0.5]]) disc(context, alpha(terrain.sail, 0.3), x + aside, y + down, wide * share, 9 * share + 2);
    shores[water](context, seeded(23));
    context.fillStyle = fadeDown(context, surface, boardHeight, ...sea);
    context.fillRect(0, surface, boardWidth, boardHeight - surface);
    for (const [x, aside, wide] of [[240, -90, 120], [620, 70, 170], [980, 110, 110], [1300, 60, 210], [1700, 120, 130]]) beam(context, terrain.cap, beams, [x, surface], [x + aside, 880], wide * 0.4, wide);
    for (const [tone, height, seed, wave] of [[hills[0], 250, 5 + water, 260], [hills[1], 150, 9 + water, 190]] as const) {
        const far = seeded(seed);
        pool(context, tone, [[-300, 1300], ...Array.from({ length: 13 }, (_, hill): Spot => [-120 + hill * 180, bed + 60 - between(far, 0.3, 1) * height + Math.abs(hill - 6) * -wave * 0.12]), [2300, 1300]]);
    }
    for (const [colour, drop, deep] of [[beds[0], 0, 16], [beds[1], 34, 12]] as const) {
        context.fillStyle = colour;
        context.beginPath();
        context.moveTo(0, boardHeight);
        for (let x = 0; x <= boardWidth; x += 30) context.lineTo(x, bed + 12 + drop + Math.sin(x / 170 + drop) * deep * 0.6 + Math.sin(x / 71) * 4);
        context.lineTo(boardWidth, boardHeight);
        context.fill();
    }
    for (let pebble = 0; pebble < 190; pebble++) disc(context, alpha(random() < 0.5 ? terrain.sail : colours.chrome, 0.16), random() * boardWidth, between(random, bed + 26, boardHeight), between(random, 2, 8), between(random, 1.5, 4));
    sunken[water](context);
    for (const [x, y, size] of [[60, 970, 3], [230, 984, 1.5], [1870, 972, 3.2], [1730, 988, 1.6], [760, 984, 1.2], [1120, 990, 1.3]]) rocks(context, x, y, size, beds[1], beds[0]);
    for (let plant = 0; plant < 46; plant++) tuft(context, alpha(plants[plant % 2], 0.5), random() * boardWidth, between(random, bed + 14, bed + 44), between(random, 1, 1.9));
    paintJetty(context, grounds);
    for (const x of [34, boardWidth - 34]) line(context, terrain.timber, 12, [[x, jetty + 20], [x, boards[golden]]]);
    vignette(context, 0.36);
};

const weeds = Array.from({ length: 15 }, (_, weed) => {
    const random = seeded(weed + 300);
    const inward = weed < 8 ? weed : 14 - weed;
    return { x: (weed < 8 ? 20 : 1580) + (weed % 8) * 46 + random() * 24, high: between(random, 110, 220) * (1 - inward * 0.07), late: random() * 6 };
});

const drawSnail = (context: Paint, x: number, y: number, size: number, way: number, now: number) => {
    const stretch = 2.4 * Math.sin(now / 520 + x);
    context.save();
    context.translate(x, y);
    context.scale(size * way, size);
    shade(context, 2, 3, 26, 6);
    line(context, terrain.sand, 9, [[-22, 0], [8, 0], [24 + stretch, -3], [27 + stretch, -11]]);
    for (const aside of [-1, 6]) {
        line(context, terrain.sand, 2.5, [[26 + stretch, -12], [26 + stretch + aside, -23]]);
        disc(context, colours.chrome, 26 + stretch + aside, -24, 2.4);
    }
    disc(context, terrain.tile, -3, -13, 15);
    for (const [reach, aside] of [[9.5, 1], [4.5, 2.5]]) ring(context, terrain.plaster, 2.5, -3 + aside, -13 + aside * 0.4, reach);
    context.restore();
};

const drawWater = (context: Paint, grounds: Grounds, now: number) => {
    const { water, flow, spots } = grounds;
    const { plants, light } = scenes[water];
    const glows = waters[water].way === "dark";
    drawLayer(context, "goneFishing", `${water} ${spots.join()}`, (layer) => paintWater(layer, grounds), light);
    const base = context.globalAlpha;
    if (!glows) for (const [x, aside, wide, pace] of [[430, 120, 150, 2300], [1130, 80, 190, 3100], [1560, 130, 130, 2700]]) {
        context.globalAlpha = base * (0.5 + 0.5 * Math.sin(now / pace + x));
        beam(context, terrain.cap, 0.2, [x, surface], [x + aside, 900], wide * 0.4, wide);
    }
    context.globalAlpha = base;
    if (flow)
        for (let streak = 0; streak < 26; streak++) {
            const x = (((streak * 211 + (flow * now) / (3.2 + (streak % 4))) % (boardWidth + 300)) + boardWidth + 300) % (boardWidth + 300);
            line(context, alpha("#ffffff", 0.1 + (streak % 3) * 0.04), 4, [[x - 150, 350 + ((streak * 97) % 560)], [x - 90 + (streak % 3) * 20, 350 + ((streak * 97) % 560)]]);
        }
    for (const [weed, { x, high, late }] of weeds.entries()) {
        const tone = plants[weed % 2];
        const sway = Math.sin(now / (flow ? 700 : 1300) + late) * (flow ? 9 : 16) + flow * high * 0.45;
        const foot = bed + 34;
        context.save();
        context.transform(1, 0, -sway / high, 1, x, foot);
        drawStill(context, `weed ${weed} ${tone}`, [0, 0, 60, high + 20, high / 2], (still) => {
            line(still, tone, 10, [[0, 0], [-6, -high * 0.4], [6, -high * 0.75], [0, -high]]);
            for (const [up, side] of [[0.3, 1], [0.5, -1], [0.68, 1]]) disc(still, tone, side * 10, -high * up, 12, 5, -side * 0.6);
        });
        context.restore();
        if (glows) drawGlow(context, x + sway, foot - high, 34, tone);
    }
    if (water < 3) drawSnail(context, 900 + ((now / 260) % 420), bed + 28, 1, 1, now);
    if (water < 3) drawSnail(context, 660 - ((now / 330) % 300), bed + 58, 1.25, -1, now);
    for (let bubble = 0; bubble < 9; bubble++) {
        const share = (now / 7000 + bubble * 0.37) % 1;
        ring(context, alpha(terrain.cap, 0.5 * Math.sin(share * Math.PI)), 2, [1440, 1520, 330][bubble % 3] + Math.sin(share * 14 + bubble) * 9 + bubble * 5, bed - 20 - share * 560, 3 + share * 5);
    }
};

const drawSurface = (context: Paint, { water, spots }: Grounds, now: number) => {
    const waveAt = (x: number): Spot => [x, surface + Math.sin(x / 67 + now / 700) * 3];
    if (waters[water].way === "holes") for (const [x, half] of spots) line(context, alpha("#ffffff", 0.75), strokes.thin, [waveAt(x - half + 6), waveAt(x), waveAt(x + half - 6)]);
    else {
        const waves = Array.from({ length: 33 }, (_, step) => waveAt(step * 60));
        traceCurve(context, waves);
        context.lineTo(boardWidth, surface + 26);
        context.lineTo(0, surface + 26);
        context.fillStyle = fadeDown(context, surface - 4, surface + 26, alpha(terrain.cap, 0.5), alpha(terrain.cap, 0));
        context.fill();
        line(context, alpha("#ffffff", 0.75), strokes.thin, waves);
        for (let glint = 0; glint < 14; glint++) block(context, alpha("#ffffff", 0.3 * Math.max(0, Math.sin(now / 800 + glint * 1.7))), glint * 142 + 30 + 10 * Math.sin(now / 1500 + glint), surface + 9, 46, 3, 2);
    }
    for (const x of [34, boardWidth - 34]) for (const [kind, y] of boards.entries()) drawPlate(context, `+${levels[kind].points}`, x, y, sizes.label);
};

const [splashFor, castFor, hangFor, landFor] = [700, 340, 180, 300];
const drawSplash = (context: Paint, x: number, age: number, size: number) => {
    if (age < 0 || age >= splashFor) return;
    const share = age / splashFor;
    for (const late of [0, 0.25]) if (share > late) ring(context, alpha("#ffffff", 0.6 * (1 - share)), strokes.thin, x, surface + 4, (12 + 46 * (share - late)) * size, (3 + 8 * (share - late)) * size);
    if (!dropToys(context, x, age, size)) for (let drop = -3; drop <= 3; drop++) disc(context, alpha("#ffffff", 0.85 * (1 - share)), x + drop * (6 + 20 * share), surface - Math.sin(share * Math.PI) * (38 - Math.abs(drop) * 7), 4.5 - share * 2);
};

const drawHaul = (context: Paint, water: number, { kind, fish, y, at, up }: Haul, bitAt: number, hook: Point, hand: Point, now: number) => {
    const catches = kindsOf[water][kind];
    const from = swum.get(fish ?? "");
    const side = from && from[3] < 0 && kind !== boot ? -1 : 1;
    const hung = from ? ease((now - at) / hangFor) : 1;
    const landed = clamp((now - up) / landFor, 0, 1);
    const turn = kind === boot ? 0.12 * Math.sin(now / 900) * (1 - hung) : side * hung * (1 - smooth(landed)) * (0.14 * Math.sin(now / 80) - Math.PI / 2);
    const size = 1 - 0.65 * landed ** 1.5;
    const beat = from ? ((at + from[1] * 40) * Math.abs(from[3])) / 267 + now - at : now;
    const [aside, below] = kind === boot ? [8, catches.high] : [-side * catches.long * Math.cos(turn), -side * catches.long * Math.sin(turn)];
    const [swimX, swimY] = from ? [swimAt(from, at) - bitAt + (kind === boot ? 0 : side * catches.long), from[1] - y - (kind === boot ? catches.high : 0)] : [0, 0];
    const [startX, startY] = [hook.x + aside + swimX * (1 - hung), hook.y + below + swimY * (1 - hung)];
    context.save();
    context.globalAlpha *= 1 - clamp((landed - 0.75) / 0.25, 0, 1);
    context.translate(startX + (hand.x - startX) * smooth(landed), startY + (hand.y - startY) * landed * (2 - landed) - 46 * Math.sin(Math.PI * landed));
    context.rotate(turn);
    context.scale(size, size);
    if (kind === golden) drawGlow(context, 0, 0, 92, colours.warning);
    if (!catchToy(context, water, kind, catches, beat, 60, side)) {
        if (side < 0) context.scale(-1, 1);
        drawCatch(context, water, kind, beat, 60);
    }
    context.restore();
};

const drawBolts = (context: Paint, x: number, from: number, to: number, now: number) => {
    const beat = Math.floor(now / 75) % 997;
    const steps = Math.max(3, Math.round((to - from) / 24));
    const spots = Array.from({ length: steps + 1 }, (_, step): Spot => [x + (step % steps ? 30 * (luckAt(step, beat)() - 0.5) : 0), from + ((to - from) * step) / steps]);
    const base = context.globalAlpha;
    context.lineCap = context.lineJoin = "round";
    for (const [colour, width, strength] of [["#ffd768", 20, 0.14], ["#ffd768", 11, 0.24], ["#ffe9a8", 6, 0.6], ["#ffffff", 2.8, 1]] as const) {
        context.globalAlpha = base * strength;
        context.strokeStyle = colour;
        context.lineWidth = width;
        context.beginPath();
        for (const [step, [spotX, spotY]] of spots.entries()) {
            context.lineTo(spotX, spotY);
            if (luckAt(step, beat + 7)() < 0.82 || step === steps) continue;
            const way = luckAt(step, beat + 9)() < 0.5 ? -1 : 1;
            context.lineTo(spotX + way * 20, spotY + 12);
            context.lineTo(spotX + way * 30, spotY + 30);
            context.moveTo(spotX, spotY);
        }
        context.stroke();
    }
    context.globalAlpha = base;
    drawGlow(context, x, to, 76, colours.warning);
    lightUp(context, [x, to, 90], 460, "#ffe9a8", 5 + 3 * luckAt(beat, 3)());
};

const stand = { aside: 25, size: 21, hand: jetty - 22, tip: 166 };
const casts = new Map<number, { at: number; from: number; seen: number; spot: number; drawn: number }>();
const castOf = (slot: number, { at, from }: Drop, now: number) => {
    const last = casts.get(slot);
    if (last?.at === at) return last;
    const cast = last && last.at < at && now - at < answerFor ? { at, from: last.spot, seen: now, spot: last.spot, drawn: last.drawn } : { at, from, seen: at, spot: from, drawn: at };
    casts.set(slot, cast);
    return cast;
};

const drawAngler = (context: Paint, water: number, slot: number, drop: Drop, haul: Haul, now: number, own: boolean, aim: number) => {
    const { x, at } = drop;
    const { colour } = lookOf(slot);
    const { kind, y, up } = haul;
    const kinds = kindsOf[water];
    const out = now >= at && now < up;
    const bitten = out && now >= haul.at;
    const cast = castOf(slot, drop, now);
    const spot = own ? cast.spot + ((out ? x : aim) - cast.spot) * (1 - 0.5 ** (clamp(now - cast.drawn, 0, 200) / 20)) : cast.from + (x - cast.from) * smooth(clamp((now - cast.seen) / castFor, 0, 1));
    Object.assign(cast, { spot, drawn: now });
    const depth = out ? hookAt(drop, haul, now) : surface + 8 + 3 * Math.sin(now / 500 + slot);
    const hookX = out || !own ? x : spot;
    const bend = kind >= 0 ? ease((now - haul.at) / 90) * (1 - ease((now - up) / fadeFor)) * ((kind === holder ? 20 : 12) + 3 * Math.sin(now / 90)) : 0;
    const base = context.globalAlpha;

    context.globalAlpha = base * (own ? 1 : alphas.soft);
    line(context, colour, own ? strokes.thin : strokes.hair, [[spot, stand.tip + bend], [hookX, surface - 30], [hookX, depth - 18]]);
    context.globalAlpha = base * (own ? 1 : alphas.others);
    if (bitten && kind === holder && now < haul.at + shockFor && waters[water].caught === "Shocked") drawBolts(context, hookX, surface, depth, now);
    if (!hookToy(context, hookX, depth)) line(context, terrain.cap, 4, [[hookX, depth - 16], [hookX, depth + 6], [hookX - 5, depth + 12], [hookX - 12, depth + 8], [hookX - 11, depth + 1]]);
    if (kind >= 0 && kind !== holder && now >= haul.at && now < up + landFor) drawHaul(context, water, haul, x - 4, { x: x - 4, y: out ? depth + 4 : surface + 4 }, { x: spot - stand.aside, y: stand.hand }, now);
    drawMarker(context, slot, hookX, depth - 24, own ? 11 : 9);

    line(context, terrain.timber, 6, [[spot - 18, stand.hand + 4], [spot - 8, stand.hand - 22], [spot, stand.tip + bend]]);
    drawMarkers(context, [{ slot, x: spot - stand.aside, y: stand.hand, size: stand.size }]);
    context.globalAlpha = base;
    drawSplash(context, x, now - at, 0.7);
    if (kind < 0) return;
    if (kind !== holder) drawSplash(context, x, now - up, 0.8 + kinds[kind].long / 150);
    const { points } = kinds[kind];
    if (points) drawPop(context, `+${points}`, x, surface - 20, now - up, own ? colours.good : colour);
    if (kind === boot) drawPop(context, kinds[boot].name, x, surface - 20, now - up, colours.text);
    if (!own || kind !== holder || !bitten) return;
    drawPop(context, waters[water].caught, x, y - 46, now - haul.at, colours.warning);
    if (now < haul.at + shockFor) drawProgressRing(context, x, depth - 24, markers.small, (now - haul.at) / shockFor, colours.warning);
};

const drawAim = (context: Paint, x: number, floor: number, now: number) => {
    context.strokeStyle = alpha("#ffffff", alphas.tint);
    context.lineWidth = strokes.thin;
    context.lineCap = "round";
    context.setLineDash([2, 18]);
    context.lineDashOffset = -now / 40;
    context.beginPath();
    context.moveTo(x, surface + 34);
    context.lineTo(x, floor);
    context.stroke();
    context.setLineDash([]);
};

const luckyPlaces = Array.from({ length: 30 }, (_, place): Point => ({ x: 250 + (place % 10) * 155, y: [450, 590, 770][Math.floor(place / 10)] }));

interface Plan {
    at: number;
    x: number;
}
const isPlan = (value: unknown): value is Plan => typeof value === "object" && value !== null && "at" in value && "x" in value;

export default {
    id: "goneFishing",
    title: "Gone Fishing",
    rules: ["Click to drop your hook", "Deeper fish pay more"],
    blurb: "Drop your hook on the big ones",
    track: "think",
    mouse: "point",
    air: "bubbles",
    golden: "points",
    noticeTop: belowRound,

    start: (slots, random, goAt): GoneFishingGame => {
        const grounds = groundsOf(random, whole(random, 0, waters.length - 1));
        const placeOf = (place: number) => aimed(grounds, sides.left + ((place + 0.5) * (sides.right - sides.left)) / slots.length);
        const drops = Object.fromEntries(shuffle(random, slots).map((slot, place) => [slot, { x: placeOf(place), from: placeOf(place), at: 0, haul: { kind: -1, fish: null, y: surface, at: 0, up: goAt } }]));
        return arrive({ slots, grounds, endsAt: goAt + playFor, coming: comingOf(random, slots.length, goAt, grounds), shoal: {}, drops, bitten: {}, boots: zeros(slots), points: zeros(slots) }, goAt);
    },

    tick: (game, now, _positions, _lags, effects) => {
        land(arrive(game, now), now, effects);
        for (const [id, fish] of Object.entries(game.shoal)) if (now > leavesAt(fish)) delete game.shoal[id];
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
        land(game, now, effects);
        const last = game.drops[slot];
        const seen = Math.round(now - message.lag);
        if (!last.haul || seen < last.haul.up - answerSlack || seen >= game.endsAt) return;
        game.drops[slot] = { x: aimed(game.grounds, message.x), from: last.x, at: Math.max(seen, last.haul.up), haul: null };
        effects.push({ kind: "sound", name: "splash", slot });
    },

    view: (game) => ({
        grounds: game.grounds,
        endsAt: game.endsAt,
        shoal: { ...game.shoal },
        drops: Object.fromEntries(game.slots.map((slot) => [slot, game.drops[slot]])),
        points: game.points,
    }),

    marks: allHidden,

    luckySpots: ({ grounds }) => luckyPlaces.filter(({ x, y }) => [-50, 0, 50].every((aside) => floorAt(grounds, x + aside) > y + 50)),

    control: () => pointing,

    bot: (view, { slot, now, luck, noticed }) => {
        const drop = view.drops[slot];
        if (!drop?.haul || now >= view.endsAt) return null;
        const beat = 420;
        const first = drop.haul.up + 320 + 520 * luck("pace") + 300 * luck(`wait ${drop.at}`);
        const at = first + Math.max(0, Math.ceil((now - first) / beat)) * beat;
        const kept = noticed?.get("goneFishing");
        let plan = isPlan(kept) ? kept : null;
        if (plan?.at !== at) {
            const tries = Object.entries(view.shoal).map(([id, fish]) => {
                const there = swimAt(fish, at + ((fish[1] - surface) / sinkSpeed) * 1000);
                const x = aimed(view.grounds, there);
                if (there < sides.left || there > sides.right) return { x, worth: 0 };
                const { kind, up } = haulsOf(view.grounds, view.shoal, { [slot]: { x, from: x, at, haul: null } })[slot];
                return { x, worth: kind < 0 ? 0 : (levels[kind].points / (up - at + 900)) * (0.4 + luck(`${drop.at} ${id}`)) };
            });
            const best = tries.reduce((most, each) => (each.worth > most.worth ? each : most), { x: boardWidth / 2, worth: 0 });
            plan = { at, x: best.x + (luck(`off ${at}`) - 0.5) * (60 + 80 * luck("hand")) };
            noticed?.set("goneFishing", plan);
        }
        return { x: plan.x, y: 620, click: now >= at - 40 };
    },

    draw: (context, view, page) => {
        const { now, you, pointer } = page;
        const { grounds } = view;
        const { water } = grounds;
        const drops = dropsOn(view, page);
        const hauls = haulsOf(grounds, view.shoal, drops);
        fishAhead(context, water, waters[water].catches);
        if (!drawLake(context, grounds, { goldAt: Math.max(0, ...Object.values(hauls).filter(({ kind, up }) => kind === golden && now >= up).map(({ up }) => up)) }, now)) drawWater(context, grounds, now);
        const lamps = Object.keys(drops).map((slot): Lamp => {
            const drop = drops[Number(slot)];
            const y = hookAt(drop, hauls[Number(slot)], now);
            return { x: drop.x, y, light: clamp((y - surface) / 400, 0, 1) };
        });
        if (pointer) lamps.push({ x: pointer.x, y: Math.max(surface + 60, pointer.y), light: 1 });
        if (waters[water].way === "dark") for (const { x, y, light } of lamps) {
            context.globalAlpha = light;
            drawGlow(context, x, y, 230, "#9fd4ff");
        }
        context.globalAlpha = 1;
        drawShoal(context, grounds, view.shoal, new Set(Object.values(hauls).filter((haul) => haul.kind !== holder && now >= haul.at).map((haul) => haul.fish)), lamps, now);
        if (waters[water].way === "coral" && !coralToy(context, grounds.spots)) drawLayer(context, "goneFishing coral", grounds.spots.join(), (layer) => paintCoral(layer, grounds.spots), 1);
        drawSurface(context, grounds, now);
        const mine = you === undefined ? undefined : drops[you];
        const aim = mine && pointer ? aimed(grounds, pointer.x) : null;
        if (aim !== null && now >= hauls[you!].up && now < view.endsAt) drawAim(context, aim, floorAt(grounds, aim), now);
        for (const slot of Object.keys(drops).map(Number)) if (slot !== you) drawAngler(context, water, slot, drops[slot], hauls[slot], now, !mine, drops[slot].x);
        const named = ease((view.endsAt - playFor + signFor - now) / fadeFor);
        if (named > 0) {
            context.globalAlpha = named;
            drawPlate(context, waters[water].name, boardWidth / 2, 730, sizes.display);
            context.globalAlpha = 1;
        }
        if (!mine) return;
        drawAngler(context, water, you!, mine, hauls[you!], now, true, aim ?? mine.x);
        if (pointer) drawMarkers(context, [{ slot: you!, ...pointer, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt + grace && game.slots.every((slot) => game.away?.has(slot) || now >= (game.drops[slot].haul?.up ?? Infinity) + showFor),

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Boot Collector",
        lines: ["One more and they match", "The water is cleaner now"],
        lowest: false,
        entries: game.slots.filter((slot) => game.boots[slot] >= bootsLeast).map((slot) => ({ slot, value: game.boots[slot], text: countText(game.boots[slot], "Boot") })),
    }),
} satisfies MiniGame<GoneFishingGame, GoneFishingView>;

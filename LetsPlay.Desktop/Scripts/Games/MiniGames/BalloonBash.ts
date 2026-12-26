import type { BySlot, Effect, MiniGame, MiniGameState, Point, Random, Rectangle, SomeSlots, Wall } from "../Contract.ts";
import { apart, clamp, fenceOf, mix } from "../Geometry.ts";
import { mostBehind } from "../Lag.ts";
import { lookOf, trace, yoursLast } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { bump, contactOf, dashMilliseconds, nearestTo, runnerRadius, shoveStun, touchesAny } from "../Runner.ts";
import { endRound, knockedMarks, startRound, stillIn, zeros, roundBreak } from "../Rounds.ts";
import { aloft, block, disc, fadeDown, flame, flood, line, oak, type Paint, ring, shade, shape, type Spot, tuft, vignette } from "../Scenery.ts";
import { alpha, alphas, belowCue, belowRound, boardHeight, boardWidth, colours, countText, domed, drawBetweenRounds, drawLayer, drawPlate, drawPop, drawProgressRing, drawRound, drawShield, drawSoon, ease, fadeFor, glideOf, named, popFor, revealFor, ringGap, strokes, tagHeight, terrain, phaseOf } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { smooth } from "../Toy/Isle.ts";
import { drawFalcon, drawFeast, falconFrom, type Feast, layFeast, layLand, lights, trails } from "../Toy/Places/BalloonBash.ts";
import { drawToyLayer, layAhead } from "../Toy/Toys.ts";
import { flipped, follow, followSeen, headingAt, long, nowAndThen, round, spotBack, spotsRound, type Wakes, wayRound } from "./Wake.ts";

interface Pop extends Point {
    slot: number;
    by: number | null;
    at: number;
}

interface Bird extends Partial<Point> {
    slot: number;
    at: number;
}

type Held = { [slot: number]: number[] };

type Kind = "bale" | "stack" | "hedge" | "pond" | "thorns" | "stone" | "tree" | "cart";
export type Solid = Wall & { kind: Kind };
export type Ground = "rings" | "stripes" | "checks" | "stubble" | "poppies" | "tulips";
export type Light = "day" | "evening" | "dusk";

interface Meadow {
    ground: Ground;
    light: Light;
    solids: Solid[];
    wide?: number;
    high?: number;
    wind?: Spot;
    word?: string;
}

interface Plan {
    meadow: number;
    turn: number;
}

export interface BalloonBashGame extends MiniGameState {
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    random: Random;
    plans: Plan[];
    starts: { [slot: number]: Point };
    balloons: Held;
    wakes: Wakes;
    safe: SomeSlots;
    spent: SomeSlots;
    out: SomeSlots;
    points: BySlot;
    popped: BySlot;
    pops: Pop[];
    bird: Bird | null;
    birdAt: number;
    knocked: SomeSlots;
    pauses: { [pair: string]: number | undefined };
}

export interface BalloonBashView extends Plan {
    endsAt: number;
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    next: Plan | null;
    starts: { [slot: number]: Point };
    balloons: Held;
    safe: SomeSlots;
    out: SomeSlots;
    points: BySlot;
    pops: Pop[];
    bird: Bird | null;
}

export const rounds = 4;
export const roundFor = 25000;
export const balloonRadius = 22;
export const safeFor = 2000;
export const spentFor = dashMilliseconds + 100;
export const birdFrom = 12000;
export const birdEvery = 5000;
export const birdWarn = 1500;
const birdBack = 1200;
const judgeMost = 100;
const reach = runnerRadius + balloonRadius;
export const prickle = balloonRadius * 0.9;
const backs = [62, 106, 150];
const wakeKept = 200;

const middle: Point = { x: 960, y: 567 };
const field = { left: 110, top: 132, right: 1810, bottom: 1002 };
const ropes = fenceOf(field.top, field.bottom, field.left, field.right);
const [widest, highest] = [740, 366];

const [bale, thorns, tree, pondAt] = [round("bale", 44), round("thorns", 46), round("tree", 60), round("pond", 120)];
const [stack, hedge, stone, cart] = [long("stack"), long("hedge"), long("stone"), long("cart", 168, 92)];
const ringOf = (count: number, wide: number, high: number, make: (x: number, y: number) => Solid): Solid[] =>
    Array.from({ length: count }, (_, place) => make(Math.round(middle.x + Math.cos((place * Math.PI * 2) / count) * wide), Math.round(middle.y + Math.sin((place * Math.PI * 2) / count) * high)));

const plain: Meadow[] = [
    { ground: "rings", light: "day", solids: [bale(520, 420), bale(700, 640), bale(590, 800, 50), bale(850, 350, 50), bale(1010, 560), bale(900, 830), bale(1200, 400), bale(1290, 690, 52), bale(1420, 470), bale(1130, 800)] },
    { ground: "checks", light: "day", solids: [hedge(470, 545, 320, 44), hedge(1130, 545, 320, 44), hedge(938, 240, 44, 190), hedge(938, 704, 44, 190), tree(640, 370), tree(1280, 764)] },
    { ground: "stripes", light: "evening", solids: [hedge(450, 356, 400, 44), hedge(1070, 356, 400, 44), hedge(660, 545, 600, 44), hedge(450, 734, 400, 44), hedge(1070, 734, 400, 44)] },
    { ground: "stubble", light: "evening", solids: [stack(440, 390, 192, 56), stack(770, 280, 56, 192), stack(1010, 430, 288, 56), stack(1400, 320, 56, 192), stack(560, 600, 56, 192), stack(720, 780, 288, 56), stack(1120, 600, 56, 192), stack(1290, 740, 192, 56), bale(900, 620)] },
    { ground: "poppies", light: "day", solids: [pondAt(960, 567, 160), tree(560, 400), tree(1350, 360), tree(620, 770, 70), tree(1330, 750, 70), cart(870, 270), bale(1000, 850)] },
    { ground: "tulips", light: "day", solids: [stone(500, 330, 260, 40), stone(500, 370, 40, 150), stone(1160, 764, 260, 40), stone(1380, 614, 40, 150), stone(1150, 330, 40, 220), stone(730, 590, 40, 220), bale(960, 470), bale(960, 680)] },
];
const worded = (word: string, group: Meadow[]): Meadow[] => group.map((meadow) => ({ ...meadow, word }));
const windy = worded("Strong Wind", [
    { ground: "stripes", light: "day", wind: [72, -12], solids: [bale(660, 430, 52), bale(1260, 700, 52), cart(880, 640), bale(1120, 360), bale(740, 800)] },
    { ground: "poppies", light: "evening", wind: [-24, 66], solids: [pondAt(600, 560, 96), pondAt(960, 360, 84), pondAt(1310, 610, 110), pondAt(950, 780, 78)] },
    { ground: "rings", light: "dusk", wind: [62, 40], solids: [hedge(620, 290, 44, 330), hedge(938, 460, 44, 340), hedge(1256, 290, 44, 330), tree(780, 800), tree(1130, 290)] },
    { ground: "stubble", light: "day", wind: [-76, 4], solids: [stack(520, 440, 288, 56), stack(1110, 440, 288, 56), stack(820, 690, 288, 56), bale(960, 330), bale(560, 740), bale(1360, 740)] },
]);
const thorny = worded("Mind the Thorns", [
    { ground: "stripes", light: "day", solids: [thorns(620, 400), thorns(940, 330, 54), thorns(1290, 400), thorns(660, 730, 54), thorns(1000, 790), thorns(1310, 700), thorns(960, 560)] },
    { ground: "tulips", light: "day", solids: [...ringOf(7, 270, 210, thorns), bale(960, 567, 52)] },
    { ground: "checks", light: "dusk", solids: [hedge(560, 400, 300, 44), thorns(916, 422), hedge(1060, 690, 300, 44), thorns(1004, 712), thorns(660, 700), thorns(1260, 440), tree(800, 800), tree(1130, 320)] },
    { ground: "rings", light: "evening", solids: [thorns(560, 567, 58), thorns(760, 400), thorns(760, 734), thorns(960, 567, 58), thorns(1160, 400), thorns(1160, 734), thorns(1360, 567, 58)] },
]);
const small = worded("Small Ring", [
    { ground: "rings", light: "dusk", wide: 270, high: 270, solids: ringOf(28, 388, 388, (x, y) => bale(x, y, 42)) },
    { ground: "poppies", light: "day", wide: 430, high: 250, solids: [...ringOf(32, 572, 378, (x, y) => tree(x, y, 46)), pondAt(960, 567, 84)] },
    { ground: "stubble", light: "evening", wide: 390, high: 190, solids: [stack(440, 250, 1040, 56), stack(440, 828, 1040, 56), stack(440, 306, 56, 522), stack(1424, 306, 56, 522), bale(800, 480), bale(1120, 660)] },
    { ground: "checks", light: "day", wide: 460, high: 180, solids: [stone(380, 270, 1160, 40), stone(380, 824, 1160, 40), stone(380, 310, 40, 514), stone(1500, 310, 40, 514), stone(760, 310, 40, 170), stone(1120, 654, 40, 170)] },
]);
const specials = [windy, thorny, small];
export const meadows = [plain, ...specials].flat();

const laid = new Map<number, Solid[]>();
export const solidsOf = ({ meadow, turn }: Plan): Solid[] => {
    const key = meadow * 4 + turn;
    if (!laid.has(key)) laid.set(key, flipped(meadows[meadow].solids, turn, middle.y));
    return laid.get(key)!;
};
export const windOf = ({ meadow, turn }: Plan): Spot => {
    const [x, y] = meadows[meadow].wind ?? [0, 0];
    return [turn % 2 ? -x : x, turn > 1 ? -y : y];
};

const plansFor = (random: Random): Plan[] => [plain, ...shuffle(random, specials)].map((group) => ({ meadow: meadows.indexOf(pick(random, group)), turn: Math.floor(random() * 4) }));
export const startsOf = (slots: readonly number[], plan: Plan) => {
    const { wide, high } = meadows[plan.meadow];
    return spotsRound(slots, middle, wide ?? widest, high ?? highest, solidsOf(plan), runnerRadius + 22);
};

const pulled = ({ x, y }: Point, back: number, [windX, windY]: Spot, now: number): Point => {
    const pull = (back / backs[2]) ** 1.2 * (0.8 + 0.2 * Math.sin(now / 700));
    return { x: clamp(x + windX * pull, field.left + 8, field.right - 8), y: clamp(y + windY * pull, field.top + 8, field.bottom - 8) };
};

export const balloonAt = (wakes: Wakes, slot: number, place: number, now: number, wind: Spot): Point => {
    const { x, y } = spotBack(wakes, slot, backs[place]) ?? { x: 0, y: 0 };
    const [angle, sway] = [headingAt(wakes, slot, backs[place]), Math.sin(now / 420 + place * 1.7 + slot) * 7];
    return pulled({ x: x - Math.sin(angle) * sway, y: y + Math.cos(angle) * sway }, backs[place], wind, now);
};

const pop = (game: BalloonBashGame, slot: number, place: number, at: Point, by: number | null, now: number, effects: Effect[]) => {
    game.balloons[slot] = game.balloons[slot].filter((other) => other !== place);
    game.safe[slot] = Math.round(now) + safeFor;
    game.pops.push({ slot, by, x: Math.round(at.x), y: Math.round(at.y), at: Math.round(now) });
    effects.push({ kind: "sound", name: "shot" }, { kind: "sound", name: "drop", slot });
    if (by !== null) {
        game.popped[by] += 1;
        game.points[by] += 1;
        effects.push({ kind: "sound", name: "hit", slot: by });
    }
    if (game.balloons[slot].length) return;
    game.out[slot] = Math.round(now);
    for (const other of stillIn(game)) game.points[other] += 1;
    effects.push({ kind: "sound", name: "out" });
};

const freshRound = (random: Random, slots: readonly number[], plan: Plan, goAt: number) => ({
    goAt,
    endedAt: null,
    winner: null,
    starts: startsOf(shuffle(random, slots), plan),
    balloons: Object.fromEntries(slots.map((slot) => [slot, backs.map((_, place) => place)])),
    wakes: new Map() as Wakes,
    safe: {},
    spent: {},
    out: {},
    pops: [],
    bird: null,
    birdAt: goAt + birdFrom,
    knocked: {},
    pauses: {},
});

const nextRound = (game: BalloonBashGame, effects: Effect[]) => {
    Object.assign(game, { round: game.round + 1, ...freshRound(game.random, game.slots, game.plans[game.round], game.endedAt! + roundBreak) });
    startRound(game.slots, game.starts, `Round ${game.round}`, effects);
};

const finish = (game: BalloonBashGame, now: number, effects: Effect[]) => {
    const left = stillIn(game);
    const fewer = (slot: number) => left.filter((other) => game.balloons[other].length < game.balloons[slot].length).length;
    for (const slot of left) game.points[slot] += fewer(slot);
    game.winner = left.find((slot) => fewer(slot) === left.length - 1) ?? null;
    endRound(game, rounds, roundBreak, Math.round(now), effects);
};

const tickBird = (game: BalloonBashGame, seen: number, now: number, wind: Spot, effects: Effect[]) => {
    if (game.bird && now >= game.bird.at + birdBack) game.bird = null;
    if (game.bird && game.bird.x === undefined && now >= game.bird.at) {
        const { slot } = game.bird;
        const spot = balloonAt(game.wakes, slot, game.balloons[slot]?.at(-1) ?? 0, seen, wind);
        Object.assign(game.bird, { x: Math.round(spot.x), y: Math.round(spot.y) });
        if (stillIn(game).includes(slot) && game.balloons[slot].length > 1 && seen >= (game.safe[slot] ?? 0)) pop(game, slot, game.balloons[slot].at(-1)!, spot, null, now, effects);
    }
    if (game.bird || now < game.birdAt - birdWarn || game.birdAt >= game.goAt + roundFor) return;
    const richest = shuffle(game.random, stillIn(game)).sort((one, other) => game.balloons[other].length - game.balloons[one].length || game.popped[one] - game.popped[other])[0];
    if (richest !== undefined && game.balloons[richest].length > 1) {
        game.bird = { slot: richest, at: Math.round(game.birdAt) };
        effects.push({ kind: "sound", name: "whistle" });
    }
    game.birdAt += birdEvery;
};

const drawBalloon = (context: Paint, slot: number, { x, y }: Point, knot: number, size: number) => {
    const look = lookOf(slot);
    const radius = balloonRadius * size;
    const at = (forth: number, side = 0): Spot => [x + Math.cos(knot) * forth - Math.sin(knot) * side, y + Math.sin(knot) * forth + Math.cos(knot) * side];
    aloft(context, x, y, radius, 15, 0.38);
    shape(context, look.colour, [at(radius * 0.9), at(radius * 1.32, radius * 0.22), at(radius * 1.32, -radius * 0.22)], 4);
    disc(context, domed(context, look.colour, x, y, radius), x, y, radius * 1.06, radius * 0.97, knot);
    context.beginPath();
    trace(context, look.shape, x, y, radius * 0.5);
    context.fillStyle = alpha(colours.chrome, alphas.faded);
    context.fill();
    disc(context, alpha("#ffffff", 0.75), x - radius * 0.44, y - radius * 0.5, radius * 0.24, radius * 0.13, -0.75);
};

const drawString = (context: Paint, wakes: Wakes, slot: number, furthest: number, now: number, wind: Spot) => {
    const last = backs[furthest] - balloonRadius;
    const spots = Array.from({ length: 9 }, (_, step): Spot => {
        const back = (last * (step + 1)) / 9;
        const { x, y } = pulled(spotBack(wakes, slot, back)!, back, wind, now);
        return [x, y];
    });
    const end = balloonAt(wakes, slot, furthest, now, wind);
    line(context, alpha(terrain.cap, alphas.soft), strokes.thin, [...spots.slice(0, -1), [end.x, end.y]]);
};

const gores = 8;
const bulge = (along: number) => Math.max(0.1, (along ** 0.6 * (1 - along) ** 0.42) / 0.5);

const paintEnvelope = (context: Paint, x: number, y: number, turn: number, long: number, wide: number, tones: readonly string[]) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    const rim = (across: number): Spot[] => Array.from({ length: 37 }, (_, step): Spot => [(step / 36) * long, Math.sin(across) * (wide / 2) * bulge(step / 36)]);
    const outline = (from: number, to: number) => {
        context.beginPath();
        for (const [alongX, down] of [...rim(from), ...rim(to).reverse()]) context.lineTo(alongX, down);
    };
    shade(context, long * 0.56, 10, long * 0.46, wide * 0.5, 0, 0.45);
    for (let gore = 0; gore < gores; gore++) {
        outline(-Math.PI / 2 + (gore * Math.PI) / gores, -Math.PI / 2 + ((gore + 1) * Math.PI) / gores + 0.02);
        context.fillStyle = tones[gore % tones.length];
        context.fill();
    }
    const light = context.createLinearGradient(0, -wide / 2, 0, wide / 2);
    for (const [share, tone] of [[0, "rgba(255, 255, 255, 0.05)"], [0.3, "rgba(255, 255, 255, 0.3)"], [0.6, "rgba(0, 0, 0, 0.04)"], [1, "rgba(0, 0, 0, 0.4)"]] as const) light.addColorStop(share, tone);
    outline(-Math.PI / 2, Math.PI / 2);
    context.fillStyle = light;
    context.fill();
    for (const [side, far] of [[-0.6, 0.34], [-0.2, 0.46], [0.24, 0.4], [0.62, 0.3]]) line(context, "rgba(0, 0, 0, 0.16)", 7, [[6, side * wide * 0.06], [long * far * 0.5, side * wide * 0.22], [long * far, side * wide * 0.34]]);
    for (const side of [-1, -0.4, 0.4, 1]) line(context, terrain.sail, strokes.hair, [[-58, side * 18], [4, side * wide * 0.1]]);
    for (const [grown, tone] of [[30, terrain.timber], [25, terrain.trunk], [17, colours.chrome]] as const) block(context, tone, -82 - grown, -grown, grown * 2, grown * 2, 10);
    for (let weave = -2; weave <= 2; weave++) for (const side of [-21, 21]) line(context, terrain.thatch, strokes.thin, [[-82 + side, weave * 9 - 3], [-82 + side, weave * 9 + 3]]);
    ring(context, terrain.drift, 5, -82, 0, 10);
    context.restore();
};

const paintBlanket = (context: Paint, x: number, y: number, turn: number, tone: string) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, terrain.sail, -66, -46, 132, 92, 10);
    for (let square = 0; square < 24; square++) if ((square + Math.floor(square / 6)) % 2) block(context, tone, -63 + (square % 6) * 21, -43 + Math.floor(square / 6) * 21.5, 21, 21.5, 4);
    shade(context, 30, -8, 26, 18);
    block(context, terrain.trunk, 10, -32, 42, 32, 7);
    block(context, terrain.plank, 10, -32, 42, 14, 6);
    for (const [plateX, plateY, fruit] of [[-32, -14, terrain.leaf], [-12, 22, terrain.tile]] as const) {
        disc(context, terrain.cap, plateX, plateY, 14);
        disc(context, terrain.capShade, plateX, plateY, 9);
        disc(context, fruit, plateX, plateY, 6);
    }
    context.restore();
};

const clothes = [terrain.tile, terrain.sail, terrain.gold, terrain.macaw, terrain.bloom];
const posts = [40, 420, 800, 1120, 1500, 1880];

const paintBunting = (context: Paint) => {
    for (const [index, x] of posts.slice(0, -1).entries()) {
        if (x === 800) continue;
        const [from, to] = [x, posts[index + 1]];
        const at = (share: number): Spot => [from + (to - from) * share, 84 + Math.sin(share * Math.PI) * 26];
        line(context, terrain.timber, strokes.thin, Array.from({ length: 13 }, (_, step) => at(step / 12)));
        for (let flag = 1; flag < 12; flag++) {
            const [flagX, flagY] = at(flag / 12);
            shape(context, clothes[(flag + index) % 5], [[flagX - 11, flagY], [flagX + 11, flagY], [flagX, flagY + 25]], 5);
        }
    }
    for (const x of posts) {
        shade(context, x, 134, 14, 6);
        block(context, terrain.plank, x - 5, 70, 10, 64, 4);
        disc(context, terrain.gold, x, 68, 8);
    }
};

const paintTrail = (context: Paint, random: Random, trail: Spot[]) => {
    for (const [tone, width] of [[alpha(terrain.canopy, 0.4), 84], [alpha(terrain.lane, 0.75), 70], [alpha(terrain.sand, 0.55), 48]] as const) line(context, tone, width, trail);
    for (let pebble = 0; pebble < 70; pebble++) {
        const [step, along] = [Math.floor(random() * (trail.length - 1)), random()];
        const [from, to] = [trail[step], trail[step + 1]];
        disc(context, alpha(terrain.plaster, 0.4), from[0] + (to[0] - from[0]) * along + between(random, -20, 20), from[1] + (to[1] - from[1]) * along + between(random, -16, 16), between(random, 2, 5), between(random, 2, 4));
    }
};

const paintBands = (context: Paint, tones: readonly string[], wide: number, tilt: number) => {
    context.save();
    context.translate(middle.x, middle.y);
    context.rotate(tilt);
    for (let band = 0; band < 2600 / wide; band++) {
        context.fillStyle = tones[band % tones.length];
        context.fillRect(-1300 + band * wide, -1300, wide + 1, 2600);
    }
    context.restore();
};

const paintGround = (context: Paint, random: Random, ground: Ground) => {
    flood(context, ground === "stubble" ? terrain.lane : terrain.meadow);
    if (ground === "rings") for (let mown = 15; mown > 0; mown--) disc(context, mown % 2 ? terrain.grass : terrain.meadow, middle.x, middle.y, mown * 84, mown * 56);
    if (ground === "stripes") paintBands(context, [terrain.grass, terrain.meadow], 118, 0.2);
    if (ground === "checks") for (const tilt of [0.12, 0.12 + Math.PI / 2]) paintBands(context, [alpha(terrain.grass, 0.6), alpha(terrain.tuft, 0.35)], 126, tilt);
    if (ground === "stubble") {
        paintBands(context, [alpha(terrain.trunk, 0.3), alpha(terrain.crop, 0.6)], 46, 1.4);
        for (let straw = 0; straw < 900; straw++) {
            const [x, y, lean] = [random() * boardWidth, between(random, 120, 1070), between(random, -0.5, 0.5)];
            line(context, alpha(pick(random, [terrain.sand, terrain.plaster, terrain.timber]), 0.3), strokes.hair, [[x, y], [x + lean * 10, y - 9]]);
        }
    }
    if (ground === "tulips") {
        paintBands(context, [alpha(terrain.bloom, 0.24), alpha(terrain.grass, 0.6), alpha(terrain.gold, 0.28), alpha(terrain.grass, 0.6), alpha(terrain.tile, 0.28), alpha(terrain.grass, 0.6)], 78, 1.36);
        for (let bud = 0; bud < 900; bud++) disc(context, alpha(pick(random, [terrain.bloom, terrain.sail, terrain.gold, terrain.tile]), 0.3), random() * boardWidth, between(random, 120, 1075), between(random, 2.5, 4.5), between(random, 3, 6));
    }
    for (let patch = 0; patch < 60; patch++) disc(context, alpha(pick(random, ground === "stubble" ? [terrain.lane, terrain.thatch, terrain.sand] : [terrain.field, terrain.canopy, terrain.tuft]), 0.2), random() * boardWidth, random() * boardHeight, between(random, 50, 170), between(random, 24, 70), between(random, -0.3, 0.3));
    if (ground === "poppies") for (let clump = 0; clump < 46; clump++) {
        const [x, y, tone] = [random() * boardWidth, between(random, 150, 1060), pick(random, [terrain.tile, terrain.tile, terrain.macaw, terrain.sail])];
        for (let head = 0; head < 22; head++) disc(context, alpha(tone, 0.5), x + between(random, -90, 90) * random(), y + between(random, -44, 44) * random(), between(random, 3, 6));
    }
};

export const inside = ({ x, y, width, height }: Rectangle, random: Random, off: number): Spot => [between(random, x + off, x + width - off), between(random, y + off, y + height - off)];

const spiky = (x: number, y: number, radius: number, points: number, turn: number): Spot[] => Array.from({ length: points * 2 }, (_, step) => [x + Math.cos(turn + (step * Math.PI) / points) * radius * (step % 2 ? 0.66 : 1), y + Math.sin(turn + (step * Math.PI) / points) * radius * (step % 2 ? 0.66 : 1)]);

const paintRound = (context: Paint, random: Random, kind: Kind, x: number, y: number, radius: number) => {
    shade(context, x, y, radius * 1.16, radius * 1.16, 0, 0.42);
    if (kind === "bale") {
        disc(context, terrain.timber, x, y, radius);
        disc(context, terrain.thatch, x, y, radius - 3);
        for (let turn = 1; turn < 5; turn++) ring(context, alpha(turn % 2 ? terrain.trunk : terrain.sail, 0.5), 4, x + turn, y, (radius - 5) * (turn / 4.6));
        for (let straw = 0; straw < 26; straw++) {
            const [angle, far] = [random() * Math.PI * 2, radius * between(random, 0.3, 0.98)];
            line(context, alpha(terrain.sail, 0.5), strokes.hair, [[x + Math.cos(angle) * far, y + Math.sin(angle) * far], [x + Math.cos(angle + 0.2) * (far + 4), y + Math.sin(angle + 0.2) * (far + 4)]]);
        }
        disc(context, alpha("#ffffff", 0.16), x - radius * 0.34, y - radius * 0.38, radius * 0.42, radius * 0.28, -0.7);
    } else if (kind === "thorns") {
        shape(context, terrain.timber, spiky(x, y, radius * 1.12, 13, random()), 3);
        shape(context, terrain.thicket, spiky(x, y, radius, 11, random()), 3);
        for (let twig = 0; twig < 15; twig++) {
            const [angle, far] = [(twig * Math.PI * 2) / 15 + random() * 0.2, radius * between(random, 0.86, 1.06)];
            const at = (out: number, side = 0): Spot => [x + Math.cos(angle + side) * far * out, y + Math.sin(angle + side) * far * out];
            line(context, terrain.reed, 4, [at(0.2), at(0.6, 0.16), at(0.94)]);
            line(context, terrain.sail, strokes.thin, [at(0.88), at(1.12)]);
        }
        for (let berry = 0; berry < 9; berry++) disc(context, terrain.lava, x + between(random, -0.5, 0.5) * radius, y + between(random, -0.5, 0.5) * radius, 4.5);
    } else if (kind === "tree") {
        disc(context, terrain.canopy, x, y, radius);
        for (let leaf = 0; leaf < 13; leaf++) {
            const [angle, far, size] = [leaf * 2.4, radius * 0.74 * Math.sqrt(leaf / 13), radius * between(random, 0.22, 0.34)];
            disc(context, pick(random, [terrain.crown, terrain.frond, terrain.pine]), x + Math.cos(angle) * far, y + Math.sin(angle) * far, size);
            disc(context, alpha(terrain.leaf, 0.5), x + Math.cos(angle) * far - size * 0.3, y + Math.sin(angle) * far - size * 0.34, size * 0.5);
        }
        if (radius > 50) for (let fruit = 0; fruit < 9; fruit++) disc(context, terrain.tile, x + between(random, -0.62, 0.62) * radius, y + between(random, -0.62, 0.62) * radius, 5);
    } else {
        disc(context, terrain.slab, x, y, radius);
        for (let stone = 0; stone < Math.round(radius / 4); stone++) {
            const angle = (stone * Math.PI * 2) / Math.round(radius / 4);
            disc(context, pick(random, [terrain.plaster, terrain.rock, terrain.capShade]), x + Math.cos(angle) * (radius - 8), y + Math.sin(angle) * (radius - 8), between(random, 9, 13), between(random, 7, 9), angle);
        }
        disc(context, terrain.shallows, x, y, radius - 15);
        disc(context, terrain.glaze, x - radius * 0.1, y - radius * 0.1, radius - 34);
        for (const [grown, lit] of [[0.6, 0.2], [0.36, 0.26]]) ring(context, alpha(terrain.cap, lit), strokes.thin, x, y, radius * grown, radius * grown * 0.8);
        for (let pad = 0; pad < 4; pad++) {
            const [angle, far] = [random() * Math.PI * 2, radius * 0.56];
            disc(context, terrain.frond, x + Math.cos(angle) * far, y + Math.sin(angle) * far, 13, 10, angle);
            disc(context, pad % 2 ? terrain.bloom : terrain.sail, x + Math.cos(angle) * far, y + Math.sin(angle) * far, 5);
        }
    }
};

export const paintHedge = (context: Paint, random: Random, box: Rectangle) => {
    const { x, y, width, height } = box;
    const span = Math.max(width, height);
    block(context, terrain.canopy, x, y, width, height, 18);
    for (let leaf = 0; leaf < span / 5; leaf++) {
        const [[leafX, leafY], size] = [inside(box, random, 12), between(random, 8, 13)];
        disc(context, pick(random, [terrain.crown, terrain.frond, terrain.pine]), leafX, leafY, size);
        disc(context, alpha(terrain.leaf, 0.6), leafX - size * 0.3, leafY - size * 0.3, size * 0.45);
    }
    for (let flower = 0; flower < span / 26; flower++) disc(context, pick(random, [terrain.bloom, terrain.sail, terrain.gold]), ...inside(box, random, 8), 4.5);
};

export const shadeLong = (context: Paint, { x, y, width, height }: Rectangle) => {
    const [steps, soft] = [Math.round(Math.max(width, height) / 60), Math.min(width, height) * 0.5 + 12];
    for (let step = 0; step <= steps; step++) shade(context, x + (width > height ? (width * step) / steps : width / 2), y + (width > height ? height / 2 : (height * step) / steps), soft, soft, 0, 0.16);
};

const paintLong = (context: Paint, random: Random, kind: Kind, box: Rectangle) => {
    const { x, y, width, height } = box;
    const [flat, span] = [width > height, Math.max(width, height)];
    shadeLong(context, box);
    if (kind === "stack") {
        const count = Math.round(span / 92);
        for (let part = 0; part < count; part++) {
            const [left, top, wide, high] = flat ? [x + (part * width) / count, y, width / count, height] : [x, y + (part * height) / count, width, height / count];
            block(context, pick(random, [terrain.thatch, terrain.crop, terrain.sand]), left + 1, top + 1, wide - 2, high - 2, 9);
            for (let straw = 0; straw < 20; straw++) {
                const [strawX, strawY] = inside({ x: left, y: top, width: wide, height: high }, random, 12);
                line(context, alpha(pick(random, [terrain.sail, terrain.timber]), 0.34), strokes.hair, [[strawX - between(random, 2, 6), strawY], [strawX + between(random, 2, 6), strawY + between(random, -3, 3)]]);
            }
            for (const tie of [0.3, 0.7]) line(context, alpha(terrain.tile, 0.8), strokes.thin, flat ? [[left + wide * tie, top + 3], [left + wide * tie, top + high - 3]] : [[left + 3, top + high * tie], [left + wide - 3, top + high * tie]]);
        }
    } else if (kind === "hedge") paintHedge(context, random, box);
    else if (kind === "stone") {
        block(context, terrain.cliff, x, y, width, height, 12);
        for (let along = 0; along < span; along += 27) for (const side of [0, 1]) {
            const [far, size] = [along + (side ? 13 : 0), between(random, 22, 26)];
            if (far + size > span + 4) continue;
            const [left, top] = flat ? [x + far, y + 2 + side * (height / 2 - 1)] : [x + 2 + side * (width / 2 - 1), y + far];
            block(context, pick(random, [terrain.slab, terrain.rock, terrain.plaster, terrain.ruin]), left, top, flat ? size : width / 2 - 3, flat ? height / 2 - 3 : size, 7);
        }
    } else {
        for (const wheelX of [0.2, 0.8]) for (const side of [-4, height - 8]) block(context, terrain.timber, x + width * wheelX - 22, y + side, 44, 13, 6);
        block(context, terrain.plank, x, y + 5, width, height - 10, 12);
        for (let plank = 1; plank < 6; plank++) line(context, alpha(terrain.timber, 0.5), strokes.hair, [[x + (plank * width) / 6, y + 10], [x + (plank * width) / 6, y + height - 10]]);
        for (let heap = 0; heap < 26; heap++) disc(context, pick(random, [terrain.lava, terrain.lava, terrain.gold]), ...inside(box, random, 24), between(random, 9, 14), between(random, 8, 11));
        line(context, terrain.trunk, 9, [[x + width, y + height / 2], [x + width + 12, y + height / 2]]);
    }
};

const skies: Record<Light, [top: string, between: string, low: string, dark: number]> = {
    day: [alpha(colours.warning, 0.15), alpha(colours.warning, 0.04), alpha(terrain.water, 0.16), 0.28],
    evening: [alpha(terrain.lava, 0.3), alpha(terrain.lava, 0.12), alpha(terrain.tile, 0.26), 0.36],
    dusk: [alpha(terrain.slate, 0.34), alpha(terrain.water, 0.18), alpha(terrain.water, 0.34), 0.34],
};

const dressed: [string, string][] = [[terrain.tile, terrain.gold], [terrain.slate, terrain.sail], [terrain.bloom, terrain.sail], [terrain.macaw, terrain.gold], [terrain.leaf, terrain.sail]];

const paintMeadow = (context: Paint, plan: Plan) => {
    const { ground, light, wide, high = 0 } = meadows[plan.meadow];
    const solids = solidsOf(plan);
    const random = seeded(91 + plan.meadow * 4 + plan.turn);
    const [mirrored, cloth] = [plan.turn % 2 > 0, plan.meadow % dressed.length];
    const across = (x: number) => (mirrored ? boardWidth - x : x);
    paintGround(context, random, ground);
    paintTrail(context, random, trails[plan.meadow % trails.length].map(([x, y]): Spot => [across(x), y]));
    if (!touchesAny(middle, 170, solids)) {
        for (const [grown, width] of [[150, 9], [100, 5]]) ring(context, alpha(terrain.sail, 0.3), width, middle.x, middle.y, grown, grown * 0.72);
        for (const side of [-1, 1]) line(context, alpha(terrain.sail, 0.3), 16, [[middle.x - 56, middle.y - 40 * side], [middle.x + 56, middle.y + 40 * side]]);
    }
    for (let blade = 0; blade < 210; blade++) tuft(context, alpha(pick(random, [terrain.leaf, terrain.tuft, terrain.crop]), 0.42), random() * boardWidth, between(random, 140, 1070), between(random, 0.4, 0.8));
    for (let flower = 0; flower < 210; flower++) disc(context, alpha(pick(random, [terrain.sail, terrain.sail, terrain.gold, terrain.bloom]), 0.6), random() * boardWidth, between(random, 130, 1075), between(random, 2, 3.6));
    for (let tree = 0; tree < 15; tree++) oak(context, 90 + tree * 126 + between(random, -24, 24), between(random, 78, 96), between(random, 0.95, 1.4));
    for (let bush = 0; bush < 64; bush++) disc(context, pick(random, [terrain.canopy, terrain.crown, terrain.frond]), bush * 31, between(random, 96, 108), between(random, 16, 26), between(random, 10, 15));
    paintBunting(context);
    paintEnvelope(context, across(46), 560, Math.PI / 2 - 0.06, 440, 270, dressed[cloth]);
    paintEnvelope(context, across(1876), 640, -Math.PI / 2 - 0.05, 430, 260, dressed[(cloth + 1) % dressed.length]);
    paintBlanket(context, across(1842), 884, 0.24, dressed[cloth][0]);
    paintBlanket(context, across(64), 290, -0.3, dressed[(cloth + 3) % dressed.length][0]);
    for (const [x, y] of [[92, 182], [116, 198], [1792, 972], [1772, 954]]) {
        shade(context, across(x), y + 4, 12, 6);
        block(context, terrain.drift, across(x) - 8, y - 30, 16, 34, 7);
        block(context, terrain.tile, across(x) - 4, y - 37, 8, 9, 3);
    }
    const camps: Point[] = [];
    if (wide) for (let camp = 0; camp < 60; camp++) {
        const spot = { x: between(random, 230, 1690), y: between(random, 200, 960) };
        if (Math.hypot((spot.x - middle.x) / (wide + 250), (spot.y - middle.y) / (high + 250)) < 1 || touchesAny(spot, 70, solids) || camps.some((other) => apart(other, spot) < 120)) continue;
        camps.push(spot);
        if (camps.length % 4) oak(context, spot.x, spot.y + 30, between(random, 1.1, 1.6));
        else paintBlanket(context, spot.x, spot.y, between(random, -0.5, 0.5), pick(random, dressed)[0]);
    }
    for (const solid of solids) {
        if (solid.radius == null) paintLong(context, random, solid.kind, solid);
        else paintRound(context, random, solid.kind, solid.x, solid.y, solid.radius);
    }
    for (let bush = 0; bush < 52; bush++) disc(context, pick(random, [terrain.canopy, terrain.crown, terrain.frond]), bush * 38, between(random, 1058, 1072), between(random, 22, 32), between(random, 14, 22));
    const [top, half, low, dark] = skies[light];
    flood(context, fadeDown(context, 0, boardHeight, top, half, low));
    vignette(context, dark);
};

const floats = [
    { x: 236, y: 120, radius: 92, tones: ["#5fa8ec", "#f6eeda", "#f2b93b"] },
    { x: 1742, y: 136, radius: 108, tones: ["#f09ac0", "#f6eeda", "#e8705a"] },
];

const drawFloats = (context: Paint, now: number) => {
    for (const [index, { x: homeX, y: homeY, radius, tones }] of floats.entries()) {
        const [x, y, turn] = [homeX + Math.sin(now / 2600 + index * 2) * 12, homeY + Math.cos(now / 3100 + index) * 7, now / 16000 + index];
        shade(context, x + 50, y + 74, radius * 0.94, radius * 0.8, 0, 0.3);
        for (let gore = 0; gore < 12; gore++) {
            context.fillStyle = tones[gore % 3];
            context.beginPath();
            context.moveTo(x, y);
            context.arc(x, y, radius, turn + (gore * Math.PI) / 6, turn + ((gore + 1) * Math.PI) / 6 + 0.02);
            context.fill();
        }
        const light = context.createRadialGradient(x - radius * 0.35, y - radius * 0.4, 0, x, y, radius);
        light.addColorStop(0, "rgba(255, 255, 255, 0.42)");
        light.addColorStop(0.5, "rgba(255, 255, 255, 0.08)");
        light.addColorStop(1, "rgba(0, 0, 0, 0.34)");
        disc(context, light, x, y, radius);
        disc(context, terrain.sail, x, y, radius * 0.13);
        ring(context, alpha(terrain.timber, alphas.faded), strokes.thin, x, y, radius * 0.13);
    }
};

const burners: [x: number, y: number][] = [[51, 478], [1872, 722]];

const drawWind = (context: Paint, [windX, windY]: Spot, now: number) => {
    const [strength, angle] = [Math.hypot(windX, windY), Math.atan2(windY, windX)];
    if (!strength) return;
    for (let gust = 0; gust < 16; gust++) {
        const pass = now / 1500 + gust * 0.618;
        const [random, share] = [seeded(Math.floor(pass) * 17 + gust), pass % 1];
        const [x, y, far] = [between(random, 60, 1860), between(random, 150, 1000), (share - 0.5) * 420];
        const at = (along: number, side: number): Spot => [x + Math.cos(angle) * (far + along) - Math.sin(angle) * side, y + Math.sin(angle) * (far + along) + Math.cos(angle) * side];
        line(context, alpha("#ffffff", 0.34 * Math.sin(share * Math.PI)), strokes.ring, [at(-90, 0), at(-30, -10), at(30, 10), at(90, 0)]);
    }
};

const drawMeadow = (context: Paint, mirrored: boolean, now: number) => {
    for (const [index, [home, y]] of burners.entries()) {
        const x = mirrored ? boardWidth - home : home;
        const puff = Math.sin(now / 700 + index * 2.4);
        if (puff > 0) flame(context, x, y + 6, now, 0.6 + puff * 0.9);
    }
    const drift = (now / 26) % 2700;
    shade(context, drift - 380, 900 - drift * 0.22, 190, 150, 0, 0.16);
    for (let wing = 0; wing < 5; wing++) {
        const time = now / 1500 + wing * 4.1;
        const [x, y] = [240 + wing * 370 + Math.sin(time) * 110 + Math.sin(time * 2.7) * 24, 300 + ((wing * 271) % 560) + Math.cos(time * 1.3) * 60];
        const open = 2 + Math.abs(Math.sin(now / 110 + wing)) * 5;
        for (const side of [-1, 1]) disc(context, wing % 2 ? terrain.sail : terrain.gold, x + side * open * 0.8, y, open, 6, side * 0.4);
    }
};

const feastOf = (plan: Plan): Feast => {
    const { ground, light, wide } = meadows[plan.meadow];
    const solids = solidsOf(plan);
    return { ground, light, solids, trail: plan.meadow, turn: plan.turn, isSmall: Boolean(wide), isBare: !touchesAny(middle, 170, solids) };
};
const drawPlace = (context: Paint, plan: Plan, turnOf: number): boolean => {
    const feast = feastOf(plan);
    const { light } = feast;
    return drawToyLayer(context, `balloonBash ${light}`, "land", (toys) => layLand(toys, light), lights[light]) && drawToyLayer(context, `balloonBash ${turnOf % 2}`, `${plan.meadow} ${plan.turn}`, (toys) => layFeast(toys, feast), lights[light]);
};

const soarAt = (now: number): Point => ({ x: 960 + Math.cos(now / 1700) * 790, y: 567 + Math.sin(now / 1700) * 385 });

const flownFor = (view: BalloonBashView, now: number): number => now - (view.goAt + birdFrom - birdWarn * 2);

const drawBird = (context: Paint, view: BalloonBashView, wakes: Wakes, now: number, wind: Spot, isToy: boolean) => {
    const since = flownFor(view, now);
    if (since < 0) return;
    const placeAt = (time: number): Point & { low: number } => {
        const soar = isToy ? falconFrom(soarAt(time), smooth(0, 1500, since + time - now)) : soarAt(time);
        if (!view.bird) return { ...soar, low: 0 };
        const prey = view.bird.x === undefined ? balloonAt(wakes, view.bird.slot, view.balloons[view.bird.slot]?.at(-1) ?? 0, now, wind) : { x: view.bird.x, y: view.bird.y! };
        const gone = clamp((time - view.bird.at) / birdBack, 0, 1);
        const low = time < view.bird.at ? Math.max(0, 1 - (view.bird.at - time) / birdWarn) ** 2.2 : 1 - smooth(0, 1, gone);
        const from = soarAt(view.bird.at);
        const far = Math.max(1, apart(prey, from));
        const [towardsX, towardsY] = [(prey.x - from.x) / far, (prey.y - from.y) / far];
        const [on, aside] = [150 * Math.sin(Math.PI * gone), 120 * Math.sin(Math.PI * gone) ** 2];
        return { x: soar.x + (prey.x - soar.x) * low + towardsX * on - towardsY * aside, y: soar.y + (prey.y - soar.y) * low + towardsY * on + towardsX * aside, low };
    };
    const [{ x, y, low }, before, ahead] = [placeAt(now), placeAt(now - 120), placeAt(now + 120)];
    const angle = Math.atan2(ahead.y - before.y, ahead.x - before.x);
    const size = (1.45 - low * 0.45) * (isToy ? 0.5 + 0.5 * smooth(0, 1200, since) : 1);
    const beat = Math.sin(phaseOf("falcon", 1 / (view.bird && now < view.bird.at ? 70 : 190), now));
    if (isToy && drawFalcon(context, x, y, angle, beat, size, 26 + (1 - low) * 74 * smooth(0, 1200, since), meadows[view.meadow].light)) return;
    const at = (forth: number, side: number): Spot => [x + (Math.cos(angle) * forth - Math.sin(angle) * side) * size, y + (Math.sin(angle) * forth + Math.cos(angle) * side) * size];
    context.globalAlpha = isToy ? 1 : ease(since / (fadeFor * 4));
    shade(context, x + 16 + (1 - low) * 46, y + 22 + (1 - low) * 66, 46, 26, angle, 0.34);
    shape(context, terrain.timber, [at(-22, -5), at(-48, -14), at(-52, 0), at(-48, 14), at(-22, 5)], 6);
    for (const side of [-1, 1]) {
        const span = side * (0.86 + beat * 0.16);
        shape(context, terrain.trunk, [at(16, 6 * side), at(20, 34 * span), at(2, 66 * span), at(-14, 62 * span), at(-12, 34 * span), at(-18, 6 * side)], 12);
        shape(context, terrain.timber, [at(2, 40 * span), at(-2, 64 * span), at(-14, 61 * span), at(-12, 38 * span)], 7);
    }
    disc(context, domed(context, terrain.plank, ...at(0, 0), 26 * size), ...at(0, 0), 27 * size, 12 * size, angle);
    disc(context, domed(context, terrain.sail, ...at(27, 0), 11 * size), ...at(27, 0), 11 * size, 10 * size, angle);
    shape(context, colours.warning, [at(34, -5), at(46, 0), at(34, 5)], 4);
    for (const side of [-1, 1]) disc(context, colours.chrome, ...at(31, side * 5), 1.9 * size);
    context.globalAlpha = 1;
};

const drawScraps = (context: Paint, { slot, by, x, y, at }: Pop, now: number) => {
    const share = (now - at) / popFor;
    if (share < 0 || share >= 1) return;
    const { colour } = lookOf(slot);
    context.globalAlpha = 1 - ease(share);
    ring(context, "#ffffff", strokes.bold * (1 - share), x, y, balloonRadius + ease(share) * 46);
    context.globalAlpha = 1 - share;
    for (let scrap = 0; scrap < 7; scrap++) {
        const [angle, far] = [scrap * 0.9 + slot, balloonRadius + ease(share) * (34 + (scrap % 3) * 16)];
        disc(context, colour, x + Math.cos(angle) * far, y + Math.sin(angle) * far + share ** 2 * 30, 8, 4, angle + share * 7);
    }
    context.globalAlpha = 1;
    drawBurst(context, x, y, 96, colour, share);
    if (by !== null) drawPop(context, "+1", x, y - balloonRadius, now - at, lookOf(by).colour);
};

export default {
    id: "balloonBash",
    title: "Balloon Bash",
    rules: ["Dash to pop a balloon", "Keep one of yours to stay in", "A bird hunts the leader"],
    blurb: "Pop the balloons behind your rivals",
    track: "circus",
    mouse: "run",
    air: "petals",
    twists: "all",
    level: true,
    luckySpots: (game, now) => {
        const plan = game.plans[game.round - 1];
        const { wide = widest, high = highest } = meadows[plan.meadow];
        const spots = [-0.9, -0.5, 0, 0.5, 0.9].flatMap((across) => [-0.8, 0, 0.8].map((down) => ({ x: middle.x + across * wide, y: middle.y + down * high })));
        return now < game.goAt || game.endedAt !== null ? [] : spots.filter((spot) => !touchesAny(spot, runnerRadius + balloonRadius, solidsOf(plan)));
    },

    start: (slots, random, goAt): BalloonBashGame => {
        const plans = plansFor(random);
        return { slots, random, round: 1, plans, points: zeros(slots), popped: zeros(slots), ...freshRound(random, slots, plans[0], goAt) };
    },

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            if (game.round < rounds && now >= game.endedAt + revealFor) nextRound(game, effects);
            return;
        }
        if (now < game.goAt) return;
        const seen = now - mostBehind(lags, game.slots, judgeMost);
        const present = stillIn(game).filter((slot) => positions[slot]);
        const [plan, hit] = [game.plans[game.round - 1], (slot: number) => seen >= (game.safe[slot] ?? 0)];
        const [wind, prickly] = [windOf(plan), solidsOf(plan).filter((solid) => solid.kind === "thorns")];
        follow(game.wakes, positions, wakeKept);
        game.pops = game.pops.filter((each) => now < each.at + popFor);
        for (const { victim } of bump(present, positions, game.pauses, now, effects)) game.knocked[victim] = now + shoveStun;
        const reached = present.flatMap((by) => {
            if (!positions[by]!.dashing || now < (game.spent[by] ?? 0)) return [];
            return present.filter((slot) => slot !== by && hit(slot)).flatMap((slot) =>
                game.balloons[slot].flatMap((place) => {
                    const spot = balloonAt(game.wakes, slot, place, seen, wind);
                    const off = apart(contactOf(positions[by]!, spot), spot);
                    return off < reach ? [{ by, slot, place, spot, off }] : [];
                }),
            );
        });
        for (const { by, slot, place, spot } of reached.sort((one, other) => one.off - other.off)) {
            if (now < (game.spent[by] ?? 0) || !hit(slot)) continue;
            game.spent[by] = now + spentFor;
            pop(game, slot, place, spot, by, now, effects);
        }
        for (const slot of prickly.length ? present : []) {
            const [pricked] = game.balloons[slot].flatMap((place) => {
                const spot = balloonAt(game.wakes, slot, place, seen, wind);
                return hit(slot) && prickly.some((thorn) => apart(thorn, spot) < thorn.radius! + prickle) ? [{ place, spot }] : [];
            });
            if (pricked) pop(game, slot, pricked.place, pricked.spot, null, now, effects);
        }
        tickBird(game, seen, now, wind, effects);
        if (stillIn(game).length <= 1 || now >= game.goAt + roundFor) finish(game, now, effects);
    },

    view: ({ round, goAt, endedAt, winner, plans, starts, balloons, safe, out, points, pops, bird }, now) => ({
        endsAt: endedAt !== null ? endedAt + (round < rounds ? roundBreak : revealFor) : now < goAt ? goAt : goAt + roundFor,
        round,
        goAt,
        endedAt,
        winner,
        ...plans[round - 1],
        next: endedAt === null ? null : (plans[round] ?? null),
        starts,
        balloons,
        safe,
        out,
        points,
        pops,
        bird,
    }),

    marks: knockedMarks,

    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], walls: [...ropes, ...solidsOf(view)], frozen: now < view.goAt || view.endedAt !== null }),

    bot: (view, page) => nowAndThen(page, () => {
        const { slot, now, at, positions, luck, noticed } = page;
        if (now < view.goAt) noticed?.set("wakes", new Map());
        if (now < view.goAt || view.endedAt !== null || view.out[slot] !== undefined) return null;
        const wakes = (noticed?.get("wakes") ?? new Map()) as Wakes;
        noticed?.set("wakes", wakes);
        follow(wakes, positions, wakeKept);
        const [wind, beat] = [windOf(view), Math.floor(now / 700)];
        const { wide = widest, high = highest } = meadows[view.meadow];
        const solids = solidsOf(view).map((solid) => (solid.kind === "thorns" ? { ...solid, radius: solid.radius! + balloonRadius } : solid));
        const roundTo = (target: Point, dash?: boolean) => ({ ...wayRound(at, target, solids, ropes), dash });
        const rivals = Object.keys(view.balloons).map(Number).filter((other) => other !== slot && view.out[other] === undefined && positions[other]);
        const wander = { x: middle.x + (luck(`x ${beat}`) - 0.5) * wide * 1.7, y: middle.y + (luck(`y ${beat}`) - 0.5) * high * 1.7 };
        const hunter = now >= (view.safe[slot] ?? 0) ? nearestTo(balloonAt(wakes, slot, 1, now, wind), rivals, positions, 170) : null;
        if (hunter !== null && luck(`flee ${beat}`) < 0.55) {
            const angle = Math.atan2(at.y - positions[hunter]!.y, at.x - positions[hunter]!.x) + (luck(`turn ${beat}`) - 0.5) * 1.6;
            const flee = { x: at.x + Math.cos(angle) * 320, y: at.y + Math.sin(angle) * 320 };
            const cornered = Math.abs(flee.x - middle.x) > wide + 100 || Math.abs(flee.y - middle.y) > high + 60 || touchesAny(flee, runnerRadius, solids);
            return roundTo(cornered ? wander : flee, luck(`dash ${beat}`) < 0.35);
        }
        const open = rivals.filter((other) => now > (view.safe[other] ?? 0) - 250 && luck(`skip ${beat} ${other}`) > 0.25);
        const prey = nearestTo(at, open, positions, Infinity);
        if (prey === null || luck(`rest ${beat}`) < 0.16) return roundTo(wander);
        const places = view.balloons[prey];
        const spot = balloonAt(wakes, prey, places[Math.floor(luck(`pick ${beat}`) * places.length)] ?? 0, now, wind);
        const miss = { x: spot.x + (luck(`aim ${beat}`) - 0.5) * 70, y: spot.y + (luck(`off ${beat}`) - 0.5) * 70 };
        return roundTo(miss, apart(spot, at) < 220 && luck(`dash ${beat}`) < 0.4);
    }),

    draw: (context, view, page) => {
        const { now } = page;
        const wind = windOf(view);
        const wakes = followSeen(now < view.goAt ? -now : view.goAt, page.positions, wakeKept);
        const { next } = view;
        if (next) layAhead(`balloonBash ${view.round + 1} ${view.goAt}`, () => {
            drawPlace(context, next, view.round + 1);
            drawFeast(context, feastOf(next), now, true, []);
        });
        const isToy = drawPlace(context, view, view.round);
        if (isToy) drawFeast(context, feastOf(view), now, flownFor(view, now) < 0, view.pops);
        else {
            drawLayer(context, "balloonBash", `${view.meadow} ${view.turn}`, (layer) => paintMeadow(layer, view), 1.5);
            drawMeadow(context, view.turn % 2 > 0, now);
            drawFloats(context, now);
        }
        for (const [key, places] of yoursLast(view.balloons, page.you)) {
            const slot = Number(key);
            if (!page.positions?.[slot] || !places.length) continue;
            const strength = page.players?.find((player) => player.slot === slot)?.away ? alphas.faded : 1;
            context.globalAlpha = strength;
            drawString(context, wakes, slot, places.at(-1)!, now, wind);
            for (const place of places.toReversed()) {
                const balloon = balloonAt(wakes, slot, place, now, wind);
                drawBalloon(context, slot, balloon, headingAt(wakes, slot, backs[place]), 1 + Math.sin(now / 300 + place) * 0.025);
                context.globalAlpha = strength * (0.7 + 0.3 * Math.sin(now / 90 + place * 2));
                drawShield(context, `${slot} ${place}`, view.safe[slot] ?? 0, now, balloon.x, balloon.y, balloonRadius + 6);
                context.globalAlpha = strength;
            }
            context.globalAlpha = 1;
            if (view.bird?.slot !== slot || now >= view.bird.at) continue;
            const doomed = balloonAt(wakes, slot, places.at(-1)!, now, wind);
            drawProgressRing(context, doomed.x, doomed.y, balloonRadius + ringGap / 2, (view.bird.at - now) / birdWarn, colours.danger);
        }
        for (const each of view.pops) drawScraps(context, each, now);
        drawWind(context, wind, now);
        drawBird(context, view, wakes, now, wind, isToy);
        drawBetweenRounds(context, view, page, rounds);
        const { word } = meadows[view.meadow];
        const between = ease(glideOf("between", view.endedAt !== null || (view.round > 1 && now < view.goAt), now));
        const hunted = ease(glideOf("hunted", view.bird !== null && view.endedAt === null && now < view.bird.at, now));
        context.globalAlpha = (1 - hunted) * (1 - between);
        drawRound(context, view.round, rounds, isToy);
        context.globalAlpha = 1 - hunted;
        if (word) drawPlate(context, word, boardWidth / 2, mix(belowRound, belowCue, between) + tagHeight / 2);
        context.globalAlpha = hunted;
        if (hunted && view.bird) {
            const { slot, at } = view.bird;
            const prey = slot === page.you ? "you" : named(slot, page.players?.find((player) => player.slot === slot)?.name ?? "someone");
            drawSoon(context, `The bird is after ${prey}`, at - now, birdWarn, slot === page.you ? colours.dangerTonal : undefined);
        }
        context.globalAlpha = 1;
    },

    outs: (view) => Object.keys(view.out).map(Number),

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + revealFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Needle",
        lines: ["Nothing round is safe near them", "Sharp from start to finish"],
        lowest: false,
        entries: game.slots.filter((slot) => game.popped[slot] > 0).map((slot) => ({ slot, value: game.popped[slot], text: countText(game.popped[slot], "Balloon") })),
    }),
} satisfies MiniGame<BalloonBashGame, BalloonBashView>;

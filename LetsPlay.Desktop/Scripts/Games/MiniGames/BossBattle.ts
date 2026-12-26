import type { BySlot, Effect, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { angleBetween, apart, clamp, inBand, mix } from "../Geometry.ts";
import { mostBehind } from "../Lag.ts";
import { lookOf } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { nearestTo, runnerRadius } from "../Runner.ts";
import { block, bush, disc, dust, flame, glint, line, type Paint, pillar, pine, rocks, shadow, shape, type Spot, torch, tuft, vignette, shade, flood, ring } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, castShadows, colours, countText, cueTop, drawBoxes, drawGlow, drawLayer, drawPop, drawShield, drawText, ease, fadeFor, gap, hudHeight, popFor, radii, ringGap, sizes, strokes, terrain, drawZone, tagHeight, phaseOf } from "../Theme.ts";
import { drawBurst, drawConfetti } from "../Toon.ts";
import { drawBurning, drawGlare, drawGolem, drawHeart, drawLand, drawRolling, drawShard } from "../Toy/Places/BossBattle.ts";
import { lead, zeros } from "../Rounds.ts";
import { drawPuff } from "../Toy/Smoke.ts";
import { hasToys } from "../Toy/Toys.ts";

const areas = ["stomp", "beam", "slices", "slam"] as const;
const extras = ["rocks", "hunter"] as const;
type AttackKind = (typeof areas)[number] | (typeof extras)[number] | "storm";

export interface Attack {
    id: number;
    kind: AttackKind;
    from: number;
    strikes: number;
    until: number;
    turn: number;
    speed: number;
    power: number;
}

interface Crystal {
    id: number;
    turn: number;
    born: number;
}

interface Rock extends Point {
    id: number;
    shows: number;
    lands: number;
}

interface Leg extends Point {
    at: number;
    alongX: number;
    alongY: number;
}

interface Hunter {
    id: number;
    until: number;
    legs: Leg[];
}

interface Blow extends Point {
    slot: number;
    at: number;
    worth: number;
}

export interface BossBattleGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    starts: { [slot: number]: Point };
    golem: number;
    most: number;
    health: number;
    stage: number;
    stageAt: number;
    nextId: number;
    crystals: Crystal[];
    kinds: AttackKind[];
    attacks: Attack[];
    nextAt: number;
    order: AttackKind[];
    thrown: number;
    rocks: Rock[];
    hunters: Hunter[];
    judged: number[];
    points: BySlot;
    smashes: BySlot;
    struck: { [slot: number]: number | undefined };
    blows: Blow[];
    fell: { slot: number; at: number } | null;
    broken: Dangers & { at: number };
}

type ById<Thing> = { [id: string]: Thing };

interface Dangers {
    crystals: ById<Crystal>;
    attacks: ById<Attack>;
    rocks: ById<Rock>;
    hunters: ById<Hunter>;
}

type BossBattleView = Dangers & Pick<BossBattleGame, "goAt" | "endsAt" | "starts" | "golem" | "most" | "health" | "stage" | "stageAt" | "points" | "struck" | "blows" | "fell" | "broken">;

export const length = 120000;
export const middle = { x: boardWidth / 2, y: boardHeight / 2 + 8 };
export const bossRadius = 150;
export const crystalRadius = 34;
export const healthFor = (players: number): number => 10 + players * 30;
export const crystalsFor = (players: number): number => Math.max(2, 1 + Math.floor(players / 3));
export const smashWorth = 3;
export const lastWorth = 3;
export const stages = 5;
export const stageFor = 1800;
export const stunFor = 800;
export const safeFor = 1500;
export const fallFor = 2600;
export const hopAfter = 650;
export const firstAfter = 3000;
export const rockRadius = 84;
const hunterRadius = 48;
export const waveHalf = 14;
const beamHalf = 24;
export const gapHalf = 0.32;
const gaps = 3;
const spinRate = 0.00026;
const bounceSpeed = 1500;
const roarSpeed = 900;
const levelMost = 100;
const spotTries = 8;
const volleyEvery = 550;
const farthest = 1080;
const beamFor = 3200;
const waveEvery = 950;
export const slices = 8;
export const sliceEvery = 950;
export const slamReach = 400;
export const stormReach = 340;
export const strikeFor = 140;
const hunterFor = 5200;
const legFor = 450;
const burstFor = 360;

export const paces = [
    { rest: 1500, falls: 950, warns: 1, speeds: 1 },
    { rest: 1200, falls: 880, warns: 0.94, speeds: 1.08 },
    { rest: 900, falls: 820, warns: 0.88, speeds: 1.16 },
    { rest: 600, falls: 780, warns: 0.82, speeds: 1.24 },
    { rest: 450, falls: 760, warns: 0.8, speeds: 1.28 },
];
export const moves: { [kind in AttackKind]: { warning: number; speed: number } } = {
    stomp: { warning: 1100, speed: 560 },
    beam: { warning: 1200, speed: 0.8 },
    slices: { warning: 1200, speed: 0 },
    slam: { warning: 1200, speed: 0 },
    storm: { warning: 1700, speed: 0 },
    rocks: { warning: 700, speed: 0 },
    hunter: { warning: 700, speed: 380 },
};

const walls = [{ ...middle, radius: bossRadius }, { x: 0, y: boardHeight - hudHeight, width: boardWidth, height: hudHeight }];

const upTo = (count: number) => [...Array(count).keys()];
const turnTo = (spot: Point) => Math.atan2(spot.y - middle.y, spot.x - middle.x);
const around = (turn: number, reach: number): Point => ({ x: middle.x + Math.cos(turn) * reach, y: middle.y + Math.sin(turn) * reach });

export const crystalAt = (crystal: Pick<Crystal, "turn">, goAt: number, time: number): Point => around(crystal.turn + (time - goAt) * spinRate, bossRadius + 6);
export const waveAt = (attack: Attack, time: number, wave = 0): number => bossRadius + (attack.speed * (time - attack.strikes - wave * waveEvery)) / 1000;
export const gapsOf = (attack: Attack, wave = 0): number[] => upTo(gaps).map((index) => attack.turn + wave * 0.7 + (index * Math.PI * 2) / gaps);
export const armsOf = (attack: Attack, time: number): number[] => upTo(attack.power + 1).map((arm) => attack.turn + (arm * Math.PI * 2) / (attack.power + 1) + (attack.speed * Math.max(0, time - attack.strikes)) / 1000);
const beatOf = (attack: Attack, time: number): number => Math.max(0, Math.ceil((time - attack.strikes - strikeFor) / sliceEvery));
const sliceWide = (Math.PI * 2) / slices;
const sliceOf = (attack: Attack, turn: number): number => ((turn - attack.turn + Math.PI * 6) % (Math.PI * 2)) / sliceWide;
const inSlice = (attack: Attack, beat: number, turn: number): boolean => (Math.floor(sliceOf(attack, turn)) + beat) % 2 === 0;
const isNear = (beat: number) => beat % 2 === 1;
const isExtra = (kind: AttackKind) => (extras as readonly AttackKind[]).includes(kind);
export const hunterAt = ({ legs }: Hunter, time: number): Point => {
    const leg = legs.findLast((each) => each.at <= time) ?? legs[0];
    const since = Math.max(0, time - leg.at) / 1000;
    return { x: leg.x + leg.alongX * since, y: leg.y + leg.alongY * since };
};

export const catches = (attack: Attack, spot: Point, time: number): boolean => {
    if (time < attack.strikes || time >= attack.until) return false;
    const [off, turn] = [apart(spot, middle), turnTo(spot)];
    if (attack.kind === "stomp") return upTo(attack.power).some((wave) => time >= attack.strikes + wave * waveEvery && Math.abs(off - waveAt(attack, time, wave)) < waveHalf + runnerRadius && gapsOf(attack, wave).every((open) => Math.abs(angleBetween(open, turn)) * off > gapHalf * off - runnerRadius));
    if (attack.kind === "beam") return armsOf(attack, time).some((arm) => Math.cos(turn - arm) > 0 && Math.abs(Math.sin(turn - arm)) * off < beamHalf + runnerRadius);
    if (attack.kind === "slam") return time < attack.strikes + strikeFor && off < slamReach;
    const beat = beatOf(attack, time);
    if (isExtra(attack.kind) || time < attack.strikes + beat * sliceEvery) return false;
    return attack.kind === "slices" ? inSlice(attack, beat, turn) : isNear(beat) ? off < slamReach : off > stormReach;
};

export const floorOf = ({ most, stage }: Pick<BossBattleGame, "most" | "stage">): number => Math.round((most * (stages - 1 - stage)) / stages);
const safeUntil = (struck: number | undefined) => (struck ?? -Infinity) + stunFor + safeFor;

const grow = (game: BossBattleGame, positions: Positions, born: number) => {
    const taken = [...game.crystals.map((crystal) => crystalAt(crystal, game.goAt, born)), ...game.slots.flatMap((slot) => positions[slot] ?? [])];
    const turns = Array.from({ length: spotTries }, () => between(game.random, 0, Math.PI * 2));
    const roomAt = (turn: number) => Math.min(farthest, ...taken.map((spot) => apart(spot, crystalAt({ turn }, game.goAt, born))));
    game.crystals.push({ id: game.nextId++, turn: Number(turns.reduce((best, turn) => (roomAt(turn) > roomAt(best) ? turn : best)).toFixed(3)), born });
};

const lastsFor = (kind: AttackKind, power: number, speed: number, falls: number): number =>
    ({ stomp: (power - 1) * waveEvery + ((farthest - bossRadius) / speed) * 1000, beam: beamFor, slices: (power + 1) * sliceEvery + burstFor, slam: strikeFor * 3, storm: (power - 1) * sliceEvery + burstFor, rocks: (power + 2) * volleyEvery + falls, hunter: hunterFor })[kind];

const plan = (game: BossBattleGame, now: number, effects: Effect[]) => {
    if (!game.order.length) game.order = shuffle(game.random, game.kinds.slice(0, 2 + game.stage));
    const busy = game.attacks.map((attack) => attack.kind);
    const next = game.order.findLastIndex((kind) => !busy.includes(kind) && (isExtra(kind) || busy.every(isExtra)));
    if (next < 0) return;
    const [kind] = game.order.splice(next, 1);
    const { rest, falls, warns, speeds } = paces[game.stage];
    const power = 1 + Math.floor((game.stage + 1) / 2);
    const speed = moves[kind].speed * speeds;
    const from = Math.round(now) + lead;
    const strikes = Math.round(from + moves[kind].warning * warns);
    game.attacks.push({ id: game.nextId++, kind, from, strikes, until: Math.round(strikes + lastsFor(kind, power, speed, falls)), turn: Number(between(game.random, 0, Math.PI * 2).toFixed(3)), speed: kind === "beam" && game.random() < 0.5 ? -speed : speed, power });
    if (kind === "rocks") game.thrown = 0;
    game.nextAt = game.stage < 2 ? Infinity : strikes + rest;
    const sound = ({ stomp: "boom", beam: "glide", slices: "crash", slam: "boom", storm: "boom", rocks: "sling", hunter: "land" } as const)[kind];
    effects.push({ kind: "sound", name: isExtra(kind) ? "slow" : "signal", at: from }, ...upTo(kind === "storm" ? power : 1).map((beat): Effect => ({ kind: "sound", name: sound, at: strikes + beat * sliceEvery })));
};

const hurl = (game: BossBattleGame, now: number, runners: readonly Point[]) => {
    const shows = Math.round(now) + lead;
    for (const spot of [...runners, { x: between(game.random, 0, boardWidth), y: between(game.random, 0, boardHeight) }]) game.rocks.push({ id: game.nextId++, ...inBand({ x: spot.x + between(game.random, -40, 40), y: spot.y + between(game.random, -40, 40) }, rockRadius), shows, lands: shows + paces[game.stage].falls });
    game.thrown += 1;
};

const wayOut = (turn: number, speed: number) => ({ alongX: Math.round(Math.cos(turn) * speed), alongY: Math.round(Math.sin(turn) * speed) });

const loose = (game: BossBattleGame, { turn, strikes, until, speed }: Attack, runners: number) => {
    for (const side of runners > 5 ? [0, Math.PI] : [0]) game.hunters.push({ id: game.nextId++, until, legs: [{ ...around(turn + side, bossRadius), at: strikes, ...wayOut(turn + side, speed) }] });
};

const steerHunter = (hunter: Hunter, speed: number, now: number, runners: readonly Point[]) => {
    const at = Math.round(now) + lead;
    const from = hunterAt(hunter, at);
    const [prey] = [...runners].sort((one, other) => apart(one, from) - apart(other, from));
    const last = hunter.legs.at(-1)!;
    const turn = prey ? Math.atan2(prey.y - from.y, prey.x - from.x) : Math.atan2(last.alongY, last.alongX);
    hunter.legs = [last, { x: Math.round(from.x), y: Math.round(from.y), at, ...wayOut(turn, speed) }];
};

const hurt = (game: BossBattleGame, slot: number, now: number, effects: Effect[]) => {
    if (now < safeUntil(game.struck[slot])) return;
    const at = Math.round(now);
    game.points[slot] = Math.max(0, game.points[slot] - 1);
    game.struck[slot] = at;
    effects.push({ slot, kind: "stun", until: at + stunFor }, { kind: "sound", name: "drop", slot });
};

const land = (game: BossBattleGame, crystal: Crystal, slot: number, dashing: boolean, now: number, seenAt: number, positions: Positions, effects: Effect[]) => {
    const spot = crystalAt(crystal, game.goAt, seenAt);
    const hit = dashing ? smashWorth : 1;
    game.health = Math.max(floorOf(game), game.health - hit);
    const worth = hit + (game.health ? 0 : lastWorth);
    const at = Math.round(now);
    game.points[slot] += worth;
    if (dashing) game.smashes[slot] += 1;
    game.blows.push({ slot, x: Math.round(spot.x), y: Math.round(spot.y), at, worth });
    game.crystals = game.crystals.filter((other) => other !== crystal);
    const broken = { at, ...dangersOf(game) };
    const turn = turnTo(positions[slot]!);
    effects.push({ slot, kind: "push", x: Math.cos(turn) * bounceSpeed, y: Math.sin(turn) * bounceSpeed }, { kind: "sound", name: "hit", slot });
    if (dashing) effects.push({ kind: "sound", name: "perfect", slot });
    if (!game.health) {
        Object.assign(game, { fell: { slot, at }, endsAt: at + fallFor, broken, crystals: [], rocks: [], hunters: [], attacks: [] });
        return effects.push({ kind: "sound", name: "crash" }, { kind: "sound", name: "win", at: at + 400 });
    }
    if (game.health > floorOf(game)) return grow(game, positions, at + hopAfter);
    const lit = game.crystals.length + 1;
    Object.assign(game, { stage: game.stage + 1, stageAt: at, broken, crystals: [], rocks: [], hunters: [], attacks: [], order: game.stage === stages - 2 ? ["storm"] : [], nextAt: at + stageFor });
    for (let crystal = 0; crystal < lit; crystal++) grow(game, positions, at + stageFor);
    for (const other of game.slots) {
        const spot = positions[other];
        if (!spot || other === slot) continue;
        const away = turnTo(spot);
        effects.push({ slot: other, kind: "push", x: Math.cos(away) * roarSpeed, y: Math.sin(away) * roarSpeed });
    }
    effects.push({ kind: "sound", name: "thunder" });
};

const golems = [
    { name: "Grumpy Golem", dark: "#625f55", body: "#7f7b6d", light: "#99947f", pale: "#b3ad95", moss: "#5f8a4c", sprout: "#82b061", eye: "#f6f0dd", ember: "#ff8a3c", haze: null },
    { name: "Molten Golem", dark: "#3d2b2b", body: "#56393a", light: "#704a47", pale: "#8c5f55", moss: "#c2410c", sprout: "#fb923c", eye: "#ffe9b8", ember: "#ffb02e", haze: "#c2410c" },
    { name: "Frozen Golem", dark: "#46647c", body: "#6a8ea8", light: "#8fb4cb", pale: "#bcdcec", moss: "#dff2fb", sprout: "#ffffff", eye: "#f4fbff", ember: "#5fd4ff", haze: "#3b82c4" },
    { name: "Sandy Golem", dark: "#7a5a34", body: "#a27c48", light: "#c19a5f", pale: "#dcba80", moss: "#3f8f5f", sprout: "#63b981", eye: "#fff6dd", ember: "#ff7a3c", haze: "#b5832f" },
] as const;

type Stone = (typeof golems)[number];
const stoneOf = (view: Pick<BossBattleView, "golem">): Stone => golems[view.golem];
const isFurious = (view: Pick<BossBattleView, "stage">) => view.stage >= stages - 2;
const isLast = (view: Pick<BossBattleView, "stage" | "fell">) => view.stage === stages - 1 && !view.fell;
const moods = ["Awake", "Angry", "Wild", "Furious", "Last Stand"];
const moodColours = [terrain.gold, colours.warning, terrain.lava, colours.danger, "#ffd98a"];

const paintArena = (context: Paint, { haze }: Stone) => {
    const random = seeded(61);
    flood(context, terrain.grass);
    for (let patch = 0; patch < 90; patch++) disc(context, alpha(pick(random, [terrain.meadow, terrain.moss, terrain.canopy]), 0.35), random() * boardWidth, random() * boardHeight, between(random, 50, 190), between(random, 24, 70), between(random, -0.3, 0.3));
    for (const [reach, colour] of [[508, terrain.canopy], [492, terrain.wall], [470, terrain.floor]] as const) disc(context, colour, middle.x, middle.y, reach * 1.32, reach);
    context.save();
    context.translate(middle.x, middle.y);
    context.scale(1.32, 1);
    for (const [ring, [inner, outer, slabs]] of ([[126, 210, 14], [216, 300, 20], [306, 388, 27], [394, 464, 34]] as const).entries()) {
        for (let slab = 0; slab < slabs; slab++) {
            const [from, to] = [((slab + ring * 0.4) * Math.PI * 2) / slabs, ((slab + ring * 0.4 + 1) * Math.PI * 2) / slabs - 0.018 * (4 - ring * 0.6)];
            const corners = [0, 0.25, 0.5, 0.75, 1].map((share) => from + (to - from) * share);
            const tone = pick(random, [terrain.stone, terrain.wall, terrain.ruin, terrain.stone]);
            shape(context, alpha(tone, 0.72), [...corners.map((turn): Spot => [Math.cos(turn) * outer, Math.sin(turn) * outer]), ...corners.toReversed().map((turn): Spot => [Math.cos(turn) * inner, Math.sin(turn) * inner])], 9);
            if (random() < 0.3) disc(context, alpha(terrain.moss, 0.6), Math.cos(to) * between(random, inner, outer), Math.sin(to) * between(random, inner, outer), between(random, 8, 24), between(random, 5, 12), random());
        }
    }
    for (let rune = 0; rune < 12; rune++) {
        context.save();
        context.rotate((rune * Math.PI) / 6 + 0.2);
        context.translate(348, 0);
        context.globalAlpha = 0.5;
        const marks: Spot[][] = [[[-14, -10], [0, 12], [14, -10]], [[-14, 0], [14, 0]], [[0, -14], [12, 4], [-12, 4], [0, -14]], [[-12, -10], [12, -10], [-12, 10], [12, 10]]];
        line(context, terrain.lichen, 5, marks[rune % marks.length]);
        context.restore();
    }
    context.restore();
    shade(context, middle.x, middle.y, 196, 176);
    for (let blade = 0; blade < 120; blade++) {
        const [x, y] = [random() * boardWidth, between(random, 110, boardHeight - 10)];
        if (((x - middle.x) / 670) ** 2 + ((y - middle.y) / 508) ** 2 > 1) tuft(context, pick(random, [terrain.frond, terrain.tuft]), x, y, between(random, 0.6, 1.1));
    }
    block(context, terrain.jungle, 0, 0, boardWidth, 70, 0);
    for (let x = -10; x < boardWidth; x += 46) pine(context, x + between(random, -10, 10), between(random, 84, 104), between(random, 1.1, 1.7));
    for (const x of [300, 520, 1400, 1620]) pillar(context, x, 146, x % 200 ? 96 : 70);
    block(context, terrain.slab, 286, 40, 250, 14, 5);
    block(context, terrain.moss, 320, 34, 90, 10, 5);
    for (const [x, y] of fires) torch(context, x, y);
    for (const [x, y, size] of [[60, 300, 2.2], [118, 340, 1.3], [1860, 250, 2.3], [1800, 300, 1.2], [44, 880, 1.9], [1876, 840, 2], [1810, 900, 1.2], [420, 1060, 1.7], [1500, 1064, 1.9], [960, 1072, 1.3]]) rocks(context, x, y, size);
    for (const [x, y] of [[150, 200], [1740, 180], [70, 640], [1850, 560], [160, 1010], [1720, 1020], [660, 1070], [1240, 1070]]) bush(context, random, x, y, between(random, 1, 1.5));
    shadow(context, 96, 480, 26);
    shape(context, terrain.slab, [[70, 480], [64, 420], [82, 384], [112, 384], [128, 420], [122, 480]], 12);
    for (const side of [-1, 1]) disc(context, terrain.wall, 96 + side * 13, 424, 6, 8);
    line(context, terrain.wall, 5, [[84, 452], [96, 447], [108, 452]]);
    if (haze) {
        castShadows(context, 0);
        context.save();
        context.globalCompositeOperation = "color";
        flood(context, alpha(haze, 0.3));
        context.restore();
    }
    vignette(context, 0.5);
};

const fires: Spot[] = [[410, 150], [1510, 150], [40, 520], [1880, 480], [270, 1050], [1650, 1050]];

const blinkEvery = 3900;
const blinkFor = 130;
const cracks: Spot[][] = [[[-120, -60], [-84, -78], [-70, -112]], [[128, 26], [92, 40], [80, 78], [52, 96]], [[-128, 44], [-92, 52], [-82, 92]], [[60, -124], [70, -88], [104, -72]], [[-20, 142], [-8, 112], [14, 104]], [[-40, -128], [-22, -98], [8, -92]]];

const drawFace = (context: Paint, view: BossBattleView, now: number, look: Point, sore: boolean) => {
    const [stone, raging] = [stoneOf(view), isFurious(view)];
    const mouth = (corners: Spot[]) => line(context, colours.chrome, 11, corners);
    if (view.fell || sore) {
        for (const side of [-1, 1]) {
            if (view.fell) {
                const swirl = [...Array(16).keys()].map((step): Spot => [side * 50 + Math.cos(now / 160 + step * 0.75) * step * 1.8, -12 + Math.sin(now / 160 + step * 0.75) * step * 1.8]);
                disc(context, stone.eye, side * 50, -12, 33);
                line(context, colours.chrome, 5, swirl);
            } else line(context, colours.chrome, 11, [[side * 76, -34], [side * 36, -12], [side * 76, 10]]);
        }
        if (view.fell) return mouth([[-34, 56], [-12, 70], [12, 70], [34, 56]]);
        return disc(context, colours.chrome, 0, 66, 24, 28);
    }
    const blink = now % blinkEvery < blinkFor ? 0.12 : 1;
    for (const side of [-1, 1]) {
        disc(context, raging ? "#ffd9a0" : stone.eye, side * 50, -10, 33, 33 * blink);
        if (blink === 1) disc(context, raging ? colours.danger : colours.chrome, side * 50 + look.x * 13, -8 + look.y * 13, 14);
        line(context, stone.dark, 18, [[side * 88, raging ? -62 : -48], [side * 24, raging ? -26 : -36]]);
    }
    if (!raging) return mouth([[-44, 74], [-22, 60], [22, 60], [44, 74]]);
    shape(context, colours.chrome, [[-58, 48], [58, 48], [46, 92], [-46, 92]], 18);
    for (const tooth of [-34, -11, 12, 35]) block(context, stone.eye, tooth - 9, 48, 17, 15, 5);
    for (const tooth of [-22, 2, 24]) block(context, stone.eye, tooth - 9, 79, 16, 13, 5);
};

const paintGolem = (context: Paint, view: BossBattleView, now: number, look: Point, sore: number, isSore: boolean, glowOf: (crack: number) => number) => {
    const { fell } = view;
    const [stone, raging] = [stoneOf(view), isFurious(view)];
    disc(context, stone.dark, 0, 0, bossRadius);
    context.beginPath();
    context.arc(0, 0, bossRadius, 0, Math.PI * 2);
    context.clip();
    disc(context, stone.body, -6, -12, bossRadius * 0.97);
    for (const [x, y, wide, high, tilt] of [[-84, 34, 56, 40, 0.5], [84, 26, 54, 42, -0.5], [0, 100, 74, 40, 0], [-64, -70, 60, 42, -0.6], [66, -72, 58, 40, 0.6], [0, 8, 92, 66, 0]]) {
        disc(context, stone.dark, x + 2, y + 5, wide, high, tilt);
        disc(context, stone.light, x, y, wide, high, tilt);
        disc(context, stone.pale, x - wide * 0.2, y - high * 0.28, wide * 0.62, high * 0.5, tilt);
    }
    for (const [index, crack] of cracks.entries()) {
        line(context, stone.dark, 7, crack);
        if (glowOf(index) > 0 && !fell) line(context, alpha(stone.ember, glowOf(index)), 5, crack);
    }
    for (const [x, y, size] of [[-92, -104, 40], [-44, -132, 46], [10, -140, 48], [62, -128, 42], [104, -96, 34], [-124, -62, 24], [-112, 92, 26], [120, 78, 24]]) {
        disc(context, stone.moss, x, y, size, size * 0.72);
        disc(context, stone.sprout, x - size * 0.2, y - size * 0.2, size * 0.6, size * 0.36);
    }
    for (const [x, y] of [[-58, -122], [34, -128], [84, -108]]) for (let petal = 0; petal < 6; petal++) disc(context, petal ? colours.text : colours.warning, x + (petal ? Math.cos(petal * 1.26) * 7 : 0), y + (petal ? Math.sin(petal * 1.26) * 7 : 0), petal ? 5 : 4);
    if (raging && !fell) disc(context, alpha(colours.danger, 0.14 + 0.06 * Math.sin(now / 120)), 0, 0, bossRadius);
    drawFace(context, view, now, look, isSore);
    if (sore < 120) disc(context, alpha("#ffffff", 0.4 * (1 - sore / 120)), 0, 0, bossRadius);
};

const roarOf = (view: BossBattleView, now: number): number => Math.max(0, 1 - (now - view.stageAt) / stageFor);
const furyOf = (view: BossBattleView, now: number): number => (isLast(view) ? ease((now - view.stageAt) / stageFor) : 0);

const drawFury = (context: Paint, view: BossBattleView, now: number, lift: number, isBehind: boolean) => {
    const { ember, pale } = stoneOf(view);
    const [fury, y] = [furyOf(view, now), middle.y - lift];
    context.save();
    if (isBehind) {
        context.globalAlpha = fury * (0.85 + 0.15 * Math.sin(now / 130));
        drawGlow(context, middle.x, y, bossRadius * 1.9, ember);
    }
    for (let shard = 0; shard < 9; shard++) {
        const turn = now / 620 + (shard * Math.PI * 2) / 9;
        if (Math.sin(turn) < 0 !== isBehind) continue;
        const spot = { x: middle.x + Math.cos(turn) * bossRadius * 0.98, y: y - bossRadius * 0.86 + Math.sin(turn) * 40 - (1 - fury) * 160 };
        const size = (1 + 0.16 * Math.sin(turn)) * fury;
        context.globalAlpha = fury;
        drawGlow(context, spot.x, spot.y - 20, 74, ember);
        context.save();
        context.translate(spot.x, spot.y);
        context.rotate(Math.cos(turn) * 0.5);
        if (!drawBurning(context, view.golem, now, shard, size)) shape(context, pale, [[-13 * size, 12 * size], [0, -44 * size], [13 * size, 12 * size]], 6);
        context.restore();
    }
    context.globalAlpha = fury * (0.7 + 0.3 * Math.sin(now / 110));
    if (!isBehind) for (const side of [-1, 1]) drawGlow(context, middle.x + side * 50, y - 10, 62, ember);
    if (!isBehind) for (let spark = 0; spark < 16; spark++) {
        const rise = (now / 1300 + spark * 0.618) % 1;
        context.globalAlpha = fury * Math.sin(rise * Math.PI);
        disc(context, spark % 3 ? ember : "#ffd98a", middle.x + Math.cos(spark * 2.4) * bossRadius * 1.04 + 14 * Math.sin(rise * 6 + spark), y + 60 - rise * 250 + 30 * Math.sin(spark), 5 - rise * 3);
    }
    context.restore();
};

const drawBoss = (context: Paint, view: BossBattleView, now: number, watched: Point | undefined) => {
    const sore = now - (view.blows.at(-1)?.at ?? -Infinity);
    const { fell } = view;
    const raging = isFurious(view);
    const attack = Object.values(view.attacks).find((each) => !isExtra(each.kind));
    const leaps = attack?.kind === "stomp" || attack?.kind === "slam" || attack?.kind === "storm";
    const roar = roarOf(view, now);
    const since = attack ? now - attack.strikes : 0;
    const beat = attack?.kind === "storm" ? clamp(Math.floor(since / sliceEvery), 0, attack.power - 1) * sliceEvery : 0;
    const again = attack?.kind === "storm" && since >= 0 && beat < (attack.power - 1) * sliceEvery && since - beat > strikeFor ? (since - beat - strikeFor) / (sliceEvery - strikeFor) : null;
    const winding = attack && now >= attack.from && since < 0 ? (now - attack.from) / (attack.strikes - attack.from) : again;
    const lift = winding !== null && leaps ? Math.sin(winding ** 1.6 * Math.PI) * 60 : 0;
    const landed = attack && leaps && since >= 0 ? Math.max(0, 1 - (since - beat) / 320) : 0;
    const shake = roar ? Math.sin(now / 13) * 9 * roar : winding !== null && !leaps ? Math.sin(now / 17) * 4 * winding : sore < 260 ? Math.sin(now / 14) * 5 : 0;
    const breath = Math.sin(phaseOf("boss breath", 1 / (raging ? 190 : 620), now)) * 0.008;
    const turn = watched ? turnTo(watched) : Math.PI / 2;
    const look = { x: Math.cos(turn), y: Math.sin(turn) };
    const glowOf = (crack: number) => clamp((1 - view.health / view.most) * cracks.length - crack + (raging ? 1 : 0), 0, 1) * (0.75 + 0.25 * Math.sin(now / 160 + crack));
    shade(context, middle.x + 36, middle.y + 66, bossRadius * (1.04 - lift / 500), bossRadius * (0.84 - lift / 500), 0, 0.8);
    if (isLast(view)) drawFury(context, view, now, lift, true);
    context.save();
    context.translate(middle.x + shake, middle.y - lift);
    if (fell) context.rotate(Math.sin(now / 260) * 0.08);
    context.scale(1 + breath + landed * 0.06, 1 - breath - landed * 0.08);
    const isSore = sore < 260 || roar > 0;
    if (!drawGolem(context, view.golem, { face: fell ? "fell" : isSore ? "sore" : raging ? "raging" : "calm", look, isBlinking: now % blinkEvery < blinkFor, flash: 1 - sore / 120, glowOf }, now)) paintGolem(context, view, now, look, sore, isSore, glowOf);
    context.restore();
    if (isLast(view)) drawFury(context, view, now, lift, false);
    if (fell) for (let star = 0; star < 5; star++) glint(context, colours.warning, middle.x + Math.cos(now / 420 + star * 1.257) * 120, middle.y - 128 + Math.sin(now / 420 + star * 1.257) * 30, 20);
};

const paintHeart = (context: Paint, pulse: number) => {
    disc(context, colours.chrome, 0, 0, crystalRadius);
    disc(context, alpha(colours.warning, 0.24 + pulse * 0.16), 0, 0, crystalRadius);
    for (const [along, wide, high, tilt] of [[-13, 8, 19, -0.4], [13, 8, 19, 0.4], [0, 11, 28, 0]]) {
        context.save();
        context.translate(along, 14);
        context.rotate(tilt);
        shape(context, "#d98a1c", [[-wide, 0], [-wide, -high * 0.7], [0, -high - 8], [wide, -high * 0.7], [wide, 0]], 4);
        shape(context, "#ffd98a", [[-wide + 2, -2], [-wide + 2, -high * 0.7], [0, -high - 4], [0, -2]], 3);
        context.restore();
    }
};

const drawCrystal = (context: Paint, view: BossBattleView, crystal: Crystal, now: number, share: number) => {
    const grown = share * ease((now - crystal.born) / 260);
    if (grown <= 0) return;
    const { x, y } = crystalAt(crystal, view.goAt, now);
    const pulse = 0.5 + 0.5 * Math.sin(now / 190 + crystal.id);
    drawGlow(context, x, y, (84 + pulse * 18) * grown, colours.warning);
    context.save();
    context.translate(x, y);
    context.rotate(turnTo({ x, y }) + Math.PI / 2);
    context.scale(grown, grown);
    if (!drawHeart(context)) paintHeart(context, pulse);
    ring(context, colours.warning, strokes.thin, 0, 0, crystalRadius);
    context.restore();
    glint(context, "#ffffff", x + 10, y - 12, 12 * pulse ** 3);
};

const drawWave = (context: Paint, attack: Attack, now: number, wave: number, { pale }: Stone) => {
    const open = gapsOf(attack, wave);
    const strikes = attack.strikes + wave * waveEvery;
    const warnedAt = Math.max(attack.from, strikes - moves.stomp.warning);
    const reach = waveAt(attack, now, wave);
    if (reach > farthest || now < warnedAt) return;
    context.save();
    context.globalAlpha *= ease((now - warnedAt) / fadeFor) * ease((farthest - reach) / 120) * mix(0.8 + 0.2 * Math.sin(now / 90), 1, ease((now - strikes) / fadeFor));
    for (const turn of open) {
        const lane = context.createRadialGradient(middle.x, middle.y, bossRadius, middle.x, middle.y, farthest);
        lane.addColorStop(0, alpha(colours.good, 0.6));
        lane.addColorStop(1, alpha(colours.good, 0.2));
        context.fillStyle = lane;
        context.beginPath();
        context.arc(middle.x, middle.y, farthest, turn - gapHalf, turn + gapHalf);
        context.arc(middle.x, middle.y, bossRadius, turn + gapHalf, turn - gapHalf, true);
        context.fill();
    }
    if (now < strikes) return context.restore();
    for (const [width, colour] of [[waveHalf * 2, terrain.timber], [waveHalf * 1.3, colours.danger], [waveHalf * 0.5, "#ffd98a"]] as const) {
        const cap = waveHalf / reach;
        context.lineWidth = width;
        context.strokeStyle = colour;
        for (const turn of open) {
            context.beginPath();
            context.arc(middle.x, middle.y, reach, turn + gapHalf + cap, turn + (Math.PI * 2) / gaps - gapHalf - cap);
            context.stroke();
        }
    }
    for (let puff = 0; puff < 60; puff++) {
        const turn = (puff * Math.PI) / 30;
        if (open.some((gapTurn) => Math.abs(angleBetween(gapTurn, turn)) < gapHalf + 0.08)) continue;
        const spot = around(turn, reach - 26 - (puff % 3) * 9);
        if (hasToys()) drawPuff(context, pale, puff, spot.x, spot.y, 34 + (puff % 4) * 13, 0.5 * Math.sin(puff * 2));
        else drawGlow(context, spot.x, spot.y, 24 + (puff % 4) * 10, pale);
    }
    context.restore();
};

const drawSpike = (context: Paint, golem: number, { x, y }: Point, size: number, age: number) => {
    if (!drawShard(context, golem, x, y + 8, size * ease(age / 90) * ease((burstFor - age) / 120))) shape(context, golems[golem].pale, [[x - 15, y + 8], [x, y - 46 * ease(age / 90)], [x + 15, y + 8]], 8);
};

const beatNow = (attack: Attack, now: number) => {
    const beat = beatOf(attack, now);
    const strikes = attack.strikes + beat * sliceEvery;
    const warnedAt = beat ? strikes - sliceEvery + strikeFor : attack.from;
    const hit = now >= strikes ? beat : beat - 1;
    return { beat, strikes, near: clamp((now - warnedAt) / (strikes - warnedAt), 0, 1), came: ease((now - warnedAt) / fadeFor), hit, age: now - attack.strikes - hit * sliceEvery };
};

const drawSlices = (context: Paint, attack: Attack, now: number, golem: number) => {
    const { ember } = golems[golem];
    const { beat, strikes, near, came, hit, age } = beatNow(attack, now);
    const base = context.globalAlpha;
    const fillOf = (place: number, reach: number, colour: string) => {
        const turn = attack.turn + place * sliceWide;
        context.fillStyle = colour;
        context.beginPath();
        context.arc(middle.x, middle.y, reach, turn + 0.02, turn + sliceWide - 0.02);
        context.arc(middle.x, middle.y, bossRadius - 10, turn + sliceWide - 0.02, turn + 0.02, true);
        context.fill();
    };
    const warn = (first: number, share: number, strength: number) => {
        context.globalAlpha = base * strength;
        for (let place = first; place < slices; place += 2) {
            fillOf(place, farthest, alpha(colours.danger, 0.2 + 0.08 * Math.sin(now / 80)));
            fillOf(place, bossRadius + (farthest - bossRadius) * share, alpha(colours.danger, 0.22));
        }
    };
    context.save();
    if (beat && came < 1) warn((beat + 1) % 2, 1, 1 - came);
    if (strikes < attack.until) warn(beat % 2, near, came);
    if (hit >= 0 && age <= burstFor) for (let place = hit % 2; place < slices; place += 2) {
        context.globalAlpha = base * (1 - ease(age / burstFor));
        fillOf(place, farthest, alpha(ember, 0.6));
        context.globalAlpha = base * clamp(2.4 * (1 - age / burstFor), 0, 1);
        for (let shard = 0; shard < 12; shard++) {
            const spot = around(attack.turn + (place + 0.14 + ((shard * 0.37) % 0.74)) * sliceWide, 210 + shard * 62);
            drawSpike(context, golem, spot, 1.2 + 0.1 * (shard % 5), age);
        }
    }
    context.restore();
};

const drawSlam = (context: Paint, attack: Attack, now: number, { pale }: Stone) => {
    const near = clamp((now - attack.from) / (attack.strikes - attack.from), 0, 1);
    context.save();
    context.globalAlpha *= ease((now - attack.from) / fadeFor) * ease((attack.until - now) / fadeFor);
    drawZone(context, middle.x, middle.y, slamReach, colours.danger, colours.dangerTonal, strokes.ring);
    disc(context, alpha(colours.danger, 0.28), middle.x, middle.y, bossRadius + (slamReach - bossRadius) * near);
    context.restore();
    dust(context, pale, middle.x, middle.y, slamReach, (now - attack.strikes) / 600);
};

const drawStorm = (context: Paint, attack: Attack, now: number, golem: number) => {
    const { ember } = golems[golem];
    const { beat, near, came, hit, age } = beatNow(attack, now);
    const base = context.globalAlpha;
    const [inner, outer] = [bossRadius - 10, farthest * 1.1];
    const band = (from: number, to: number, colour: string) => {
        context.fillStyle = colour;
        context.beginPath();
        context.arc(middle.x, middle.y, to, 0, Math.PI * 2);
        context.arc(middle.x, middle.y, from, Math.PI * 2, 0, true);
        context.fill();
    };
    const warn = (isInside: boolean, share: number, strength: number) => {
        const glow = 0.24 + 0.08 * Math.sin(now / 80);
        context.globalAlpha = base * strength;
        if (isInside) {
            band(inner, slamReach, alpha(colours.danger, glow));
            band(inner, inner + (slamReach - inner) * share, alpha(colours.danger, 0.22));
            for (let step = 0; step < 4; step++) band(slamReach + step * 40, slamReach + (step + 1) * 40, alpha(colours.good, 0.4 - step * 0.1));
        } else {
            band(stormReach, outer, alpha(colours.danger, glow));
            band(farthest - (farthest - stormReach) * share, outer, alpha(colours.danger, 0.22));
            band(inner, stormReach, alpha(colours.good, 0.4));
        }
        ring(context, colours.good, strokes.bold, middle.x, middle.y, isInside ? slamReach : stormReach);
    };
    context.save();
    if (beat && came < 1) warn(isNear(beat - 1), 1, 1 - came);
    if (beat < attack.power) warn(isNear(beat), near, came);
    if (hit >= 0 && hit < attack.power && age <= burstFor) {
        const [from, step, rows] = isNear(hit) ? [220, 74, 3] : [stormReach + 60, 150, 5];
        context.globalAlpha = base * (1 - ease(age / burstFor));
        band(isNear(hit) ? inner : stormReach, isNear(hit) ? slamReach : outer, alpha(ember, 0.6));
        context.globalAlpha = base * clamp(2.4 * (1 - age / burstFor), 0, 1);
        for (let shard = 0; shard < rows * 14; shard++) {
            const spot = around(shard * 2.39996, from + (shard % rows) * step + 34 * Math.sin(shard * 1.7));
            drawSpike(context, golem, spot, 1.3 + 0.12 * (shard % 5), age);
        }
    }
    context.restore();
};

const boulderOf = (reach: number): Spot[] => upTo(7).map((corner) => [Math.cos(corner * 0.9) * reach * (corner % 2 ? 0.86 : 1), Math.sin(corner * 0.9) * reach * (corner % 2 ? 1 : 0.88)]);
const drawBoulder = (context: Paint, size: number, golem: number, turn: number, rolled: number) => {
    if (drawRolling(context, golem, size, turn, rolled)) return;
    const stone = golems[golem];
    context.rotate(rolled);
    shape(context, stone.dark, boulderOf(size), 16);
    shape(context, stone.light, boulderOf(size * 0.84), 14);
    disc(context, stone.pale, -size * 0.2, -size * 0.28, size * 0.4, size * 0.26, -0.4);
    disc(context, stone.moss, size * 0.2, size * 0.3, size * 0.3, size * 0.2, 0.5);
};

const drawHunter = (context: Paint, hunter: Hunter, now: number, golem: number) => {
    if (now < hunter.legs[0].at) return;
    const stone = golems[golem];
    const { x, y } = hunterAt(hunter, now);
    const { alongX, alongY } = hunter.legs.at(-1)!;
    context.save();
    context.globalAlpha *= ease((hunter.until - now) / (fadeFor * 2));
    for (let puff = 1; puff < 5; puff++) {
        const [backX, backY] = [x - alongX * puff * 0.08, y - alongY * puff * 0.08 + 20];
        if (hasToys()) drawPuff(context, stone.pale, puff, backX, backY, 62 - puff * 7, 0.5 * Math.sin(puff * 2));
        else drawGlow(context, backX, backY, 48 - puff * 6, stone.pale);
    }
    drawGlow(context, x, y, hunterRadius * 2, colours.danger);
    shade(context, x + 9, y + 15, hunterRadius, hunterRadius * 0.9, 0, 0.6);
    context.translate(x, y);
    const turn = Math.atan2(alongY, alongX);
    context.save();
    drawBoulder(context, hunterRadius, golem, turn, (x * Math.cos(turn) + y * Math.sin(turn)) / hunterRadius);
    context.restore();
    const [lookX, lookY] = [Math.sign(alongX) * 10, Math.sign(alongY) * 6];
    if (!drawGlare(context, golem, [Math.cos(turn), Math.sin(turn)])) for (const side of [-1, 1]) {
        disc(context, stone.eye, side * 15 + lookX, lookY - 4, 11);
        disc(context, colours.danger, side * 15 + lookX * 1.4, lookY * 1.4 - 4, 5);
    }
    context.restore();
};

const drawBeam = (context: Paint, attack: Attack, now: number, { ember }: Stone) => {
    const warned = now < attack.strikes;
    const strength = ease((now - attack.from) / fadeFor) * ease((attack.until - now) / fadeFor);
    for (const arm of armsOf(attack, now)) {
        context.save();
        context.globalAlpha *= strength;
        context.translate(middle.x, middle.y);
        context.rotate(arm);
        if (warned) {
            block(context, alpha(colours.danger, 0.26 + 0.12 * Math.sin(now / 80)), bossRadius - 20, -beamHalf, farthest, beamHalf * 2, beamHalf);
            for (let arrow = 0; arrow < 5; arrow++) {
                const [x, side] = [bossRadius + 80 + arrow * 170, Math.sign(attack.speed)];
                const slide = ((now / 14) % 26) * side;
                line(context, colours.danger, 7, [[x - 16, side * 34 + slide], [x, side * 50 + slide], [x + 16, side * 34 + slide]]);
            }
        } else {
            const beat = 1 + 0.06 * Math.sin(now / 30);
            const half = beamHalf * 1.6 * beat;
            const heat = context.createLinearGradient(0, -half, 0, half);
            for (const [share, tone] of [[0, alpha(ember, 0)], [0.17, alpha(ember, 0.36)], [0.19, colours.danger], [0.3, colours.danger], [0.36, ember], [0.44, "#ffe3a6"], [0.5, "#fff6e0"]] as const) for (const at of [share, 1 - share]) heat.addColorStop(at, tone);
            context.fillStyle = heat;
            context.fillRect(bossRadius - 34, -half, farthest, half * 2);
            for (let spark = 0; spark < 14; spark++) {
                const along = bossRadius + ((spark * 137 + now * 0.9) % (farthest - bossRadius));
                drawGlow(context, along, Math.sin(spark * 2.4 + now / 70) * beamHalf * 0.8, 13, "#fff3cf");
            }
        }
        context.restore();
    }
};

const drawTarget = (context: Paint, { x, y, shows, lands }: Rock, now: number) => {
    if (now < shows || now >= lands) return;
    context.globalAlpha *= ease((now - shows) / fadeFor);
    shade(context, x, y, rockRadius);
    drawZone(context, x, y, rockRadius, colours.danger, colours.dangerTonal, strokes.ring);
    disc(context, alpha(colours.danger, alphas.faded), x, y, (rockRadius * (now - shows)) / (lands - shows));
    context.globalAlpha = 1;
};

const drawRock = (context: Paint, rock: Rock, now: number, golem: number) => {
    const left = rock.lands - now;
    const high = Math.max(0, left) * 1.7;
    if (now < rock.shows || left < -700 || left > 520) return;
    context.save();
    context.globalAlpha *= left > 0 ? ease((520 - left) / fadeFor) : 1 - ease((-left - 300) / 400);
    shade(context, rock.x + 9, rock.y + 15, rockRadius * 0.62, rockRadius * 0.56, 0, 0.55 * (1 - high / 900));
    context.translate(rock.x, rock.y - high);
    drawBoulder(context, rockRadius * 0.62, golem, rock.id, Math.min(now, rock.lands) / 260 + rock.id);
    context.restore();
    dust(context, golems[golem].pale, rock.x, rock.y, rockRadius, -left / 600);
};

const barWidth = 760;
const noticeTop = cueTop + tagHeight + gap;

const drawHealth = (context: Paint, view: BossBattleView, now: number) => {
    const box = { x: (boardWidth - barWidth) / 2, y: cueTop, width: barWidth, height: tagHeight, radius: radii.pill };
    drawBoxes(context, [box], { fill: colours.popover });
    const recent = now - (view.blows.at(-1)?.at ?? -Infinity);
    const left = view.health / view.most;
    const height = tagHeight - 12;
    const longOf = (share: number) => Math.max(height, (barWidth - 12) * share);
    const bar = (fill: string, from: number, width: number, radius: number) => drawBoxes(context, [{ x: box.x + 6 + from, y: box.y + 6, width, height, radius }], { fill, depth: null });
    if (left > 0 && recent < popFor) bar(colours.text, longOf(left) - height, longOf(left + (view.blows.at(-1)!.worth / view.most) * (1 - ease(recent / popFor))) - longOf(left) + height, height / 2);
    if (left > 0) bar(moodColours[view.stage], 0, longOf(left), height / 2);
    for (let stage = 1; stage < stages; stage++) bar(colours.chrome, ((barWidth - 12) * stage) / stages - 2, 4, 2);
    drawText(context, stoneOf(view).name, box.x - gap, box.y + tagHeight / 2, { size: sizes.title, weight: 700, align: "right" });
    drawText(context, view.fell ? "Beaten" : moods[view.stage], box.x + barWidth + gap, box.y + tagHeight / 2, { size: sizes.title, weight: 700 });
};

const byId = <Thing extends { id: number }>(things: readonly Thing[]): ById<Thing> => Object.fromEntries(things.map((thing) => [thing.id, thing]));
const dangersOf = ({ crystals, attacks, rocks, hunters }: Pick<BossBattleGame, "crystals" | "attacks" | "rocks" | "hunters">): Dangers => ({ crystals: byId(crystals), attacks: byId(attacks), rocks: byId(rocks), hunters: byId(hunters) });

export default {
    id: "bossBattle",
    title: "Boss Battle",
    rules: ["Hit the glowing crystals together", "Right click smashes for 3"],
    blurb: "Beat the golem together",
    track: "chase",
    mouse: "run",
    air: "embers",
    teamed: true,
    noticeTop,
    level: true,

    start: (slots, random, goAt, spots, away) => {
        const present = slots.filter((slot) => !away?.has(slot)).length;
        const most = healthFor(present);
        const [area, other, third] = shuffle(random, areas);
        const [extra, late] = shuffle(random, extras);
        const game: BossBattleGame = {
            random,
            golem: Math.floor(random() * golems.length),
            stage: 0,
            stageAt: goAt - stageFor,
            kinds: [area, ...shuffle<AttackKind>(random, [other, third, extra]), late, "storm"],
            slots,
            goAt,
            endsAt: goAt + length,
            starts: spots,
            most,
            health: most,
            nextId: 1,
            crystals: [],
            attacks: [],
            nextAt: goAt + firstAfter,
            order: [],
            thrown: 0,
            rocks: [],
            hunters: [],
            judged: [],
            points: zeros(slots),
            smashes: zeros(slots),
            struck: {},
            blows: [],
            fell: null,
            broken: { at: 0, crystals: {}, attacks: {}, rocks: {}, hunters: {} },
        };
        for (let crystal = 0; crystal < crystalsFor(present); crystal++) grow(game, {}, goAt);
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        game.blows = game.blows.filter((blow) => now < blow.at + popFor);
        if (game.fell) return;
        const here = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot));
        const seenAt = now - mostBehind(lags, here, levelMost);
        const steady = here.filter((slot) => now >= (game.struck[slot] ?? -Infinity) + stunFor);
        for (const crystal of game.crystals) {
            if (seenAt < crystal.born) continue;
            const slot = nearestTo(crystalAt(crystal, game.goAt, seenAt), steady, positions, crystalRadius + runnerRadius);
            if (slot !== null) land(game, crystal, slot, Boolean(positions[slot]!.dashing), now, seenAt, positions, effects);
            if (game.fell) return;
        }
        const runners = here.map((slot) => positions[slot]!);
        if (now >= game.nextAt) plan(game, now, effects);
        for (const attack of game.attacks) {
            if (attack.kind === "rocks" && game.thrown < attack.power + 2 && now >= attack.strikes + game.thrown * volleyEvery) hurl(game, now, runners);
            if (attack.kind === "hunter" && !game.hunters.length) loose(game, attack, here.length);
            for (const slot of here) if (catches(attack, positions[slot]!, seenAt)) hurt(game, slot, now, effects);
        }
        for (const hunter of game.hunters) {
            if (now >= hunter.legs.at(-1)!.at + legFor) steerHunter(hunter, moves.hunter.speed * paces[game.stage].speeds, now, runners);
            if (seenAt >= hunter.legs[0].at) for (const slot of here) if (apart(positions[slot]!, hunterAt(hunter, seenAt)) < hunterRadius + runnerRadius) hurt(game, slot, now, effects);
        }
        game.hunters = game.hunters.filter((hunter) => seenAt < hunter.until);
        for (const rock of game.rocks) {
            if (seenAt < rock.lands || game.judged.includes(rock.id)) continue;
            game.judged.push(rock.id);
            effects.push({ kind: "sound", name: "land" });
            for (const slot of here) if (apart(positions[slot]!, rock) < rockRadius + runnerRadius) hurt(game, slot, now, effects);
        }
        game.rocks = game.rocks.filter((rock) => now < rock.lands + 700);
        const going = game.attacks.filter((attack) => seenAt < attack.until);
        if (going.length < game.attacks.length) Object.assign(game, { attacks: going, nextAt: Math.min(game.nextAt, now + paces[game.stage].rest) });
    },

    view: (game) => ({
        goAt: game.goAt,
        endsAt: game.endsAt,
        starts: game.starts,
        golem: game.golem,
        most: game.most,
        health: game.health,
        stage: game.stage,
        stageAt: game.stageAt,
        points: game.points,
        struck: game.struck,
        blows: game.blows,
        fell: game.fell,
        broken: game.broken,
        ...dangersOf(game),
    }),

    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.struck[slot] ?? -Infinity) + stunFor).map((slot) => [slot, { stunned: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls }),

    bot: (view, { now, at, luck, slot }) => {
        if (view.fell) return null;
        const [off, turn] = [apart(at, middle), turnTo(at)];
        const along = (to: number, reach: number) => around(Math.abs(angleBetween(turn, to)) > 0.5 ? turn + Math.sign(angleBetween(turn, to)) * 0.5 : to, reach);
        const fleeFrom = (from: Point, id: number) => {
            const away = Math.atan2(at.y - from.y, at.x - from.x) + (luck(`side ${id}`) < 0.5 ? 1 : -1) * 0.9;
            return inBand({ x: at.x + Math.cos(away) * 260, y: at.y + Math.sin(away) * 260 }, 40);
        };
        const falling = Object.values(view.rocks).find((rock) => now >= rock.shows + 200 + luck(`rock ${rock.id}`) * 350 && now < rock.lands + 60 && apart(rock, at) < rockRadius + runnerRadius + 20);
        if (falling) return fleeFrom(falling, falling.id);
        const hunter = Object.values(view.hunters).find((each) => apart(hunterAt(each, now), at) < 170);
        if (hunter) return fleeFrom(hunterAt(hunter, now), hunter.id);
        const attack = Object.values(view.attacks).find((each) => !isExtra(each.kind) && luck(`asleep ${each.from}`) > 0.2 && now >= each.from + 300 + luck(`late ${each.from}`) * 300);
        if (attack?.kind === "stomp") {
            const wave = upTo(attack.power).find((each) => now < attack.strikes + each * waveEvery || waveAt(attack, now, each) < off + 60);
            if (wave !== undefined) return along(gapsOf(attack, wave).reduce((best, each) => (Math.abs(angleBetween(turn, each)) < Math.abs(angleBetween(turn, best)) ? each : best)), Math.max(off, 280));
        }
        if (attack?.kind === "beam") {
            const spin = Math.sign(attack.speed);
            const behind = Math.min(...armsOf(attack, now).map((arm) => (angleBetween(arm, turn) * spin + Math.PI * 2) % (Math.PI * 2)));
            if (behind < 0.8) return around(turn + spin * 0.6, 300);
        }
        if (attack?.kind === "slam" && now < attack.strikes + strikeFor) return around(turn, slamReach + 60);
        if (attack?.kind === "storm" && beatOf(attack, now) < attack.power) return around(turn, isNear(beatOf(attack, now)) ? slamReach + 60 : stormReach - 60);
        if (attack?.kind === "slices" && inSlice(attack, beatOf(attack, now), turn)) {
            const inside = sliceOf(attack, turn) % 1;
            return around(turn + (inside < 0.5 ? -inside - 0.3 : 1.3 - inside) * sliceWide, Math.max(off, 260));
        }
        const wanted = Object.values(view.crystals).filter((crystal) => now >= crystal.born + 150 + luck(`seen ${crystal.id}`) * 900);
        if (!wanted.length) return around(turn, 330);
        const spots = wanted.map((crystal) => crystalAt(crystal, view.goAt, now));
        const spot = spots.reduce((best, each) => (apart(each, at) < apart(best, at) ? each : best));
        if (Math.abs(angleBetween(turn, turnTo(spot))) > 0.45) return along(turnTo(spot), 290);
        return { ...spot, dash: apart(spot, at) < 260 && luck(`dash ${slot} ${Math.floor(now / 500)}`) < 0.5 };
    },

    draw: (context, view, page) => {
        const { now } = page;
        const stone = stoneOf(view);
        const stomps = Object.values(view.attacks).flatMap(({ kind, strikes, power }) => (["slam", "stomp", "storm"].includes(kind) ? upTo(kind === "slam" ? 1 : power).map((wave) => now - strikes - wave * waveEvery) : []));
        if (!drawLand(context, view.golem, now, view.fell ? 0 : roarOf(view, now), Math.min(Infinity, ...stomps.filter((since) => since >= 0)), furyOf(view, now))) {
            drawLayer(context, "bossBattle", stone.name, (layer) => paintArena(layer, stone), 1.45);
            for (const [x, y] of fires) flame(context, x, y - 30, now, 1.3);
        }
        const left = 1 - ease((now - view.broken.at) / fadeFor);
        const layers: (readonly [Dangers, number])[] = left ? [[view.broken, left], [view, 1]] : [[view, 1]];
        for (const [{ attacks }, share] of layers) for (const attack of Object.values(attacks)) {
            if (now < attack.from || now >= attack.until) continue;
            context.globalAlpha = share;
            if (attack.kind === "stomp") for (const wave of upTo(attack.power)) drawWave(context, attack, now, wave, stone);
            if (attack.kind === "beam") drawBeam(context, attack, now, stone);
            if (attack.kind === "slices") drawSlices(context, attack, now, view.golem);
            if (attack.kind === "slam") drawSlam(context, attack, now, stone);
            if (attack.kind === "storm") drawStorm(context, attack, now, view.golem);
        }
        for (const [{ rocks }, share] of layers) for (const rock of Object.values(rocks)) {
            context.globalAlpha = share;
            drawTarget(context, rock, now);
        }
        for (const [{ hunters }, share] of layers) for (const hunter of Object.values(hunters)) {
            context.globalAlpha = share;
            drawHunter(context, hunter, now, view.golem);
        }
        context.globalAlpha = 1;
        drawBoss(context, view, now, page.you === undefined ? undefined : page.positions?.[page.you]);
        for (const [{ crystals }, share] of layers) for (const crystal of Object.values(crystals)) drawCrystal(context, view, crystal, now, share);
        for (const [{ rocks }, share] of layers) for (const rock of Object.values(rocks)) {
            context.globalAlpha = share;
            drawRock(context, rock, now, view.golem);
        }
        context.globalAlpha = 1;
        for (const [key, spot] of Object.entries(page.positions ?? {})) {
            if (!spot) continue;
            const struck = view.struck[Number(key)];
            drawShield(context, key, safeUntil(struck), now, spot.x, spot.y, runnerRadius + ringGap);
            if (struck !== undefined && Number(key) === page.you) drawPop(context, "-1", spot.x, spot.y - runnerRadius - gap, now - struck, colours.danger);
        }
        for (const { slot, x, y, at, worth } of view.blows) {
            drawBurst(context, x, y, 60 + worth * 26, lookOf(slot).colour, (now - at) / popFor, 8 + worth * 3);
            drawPop(context, `+${worth}`, x, y - crystalRadius - gap, now - at, lookOf(slot).colour);
        }
        drawHealth(context, view, now);
        if (view.fell) drawConfetti(context, [lookOf(view.fell.slot).colour, colours.warning, colours.accent, "#ffffff"], now - view.fell.at);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Giant Slayer",
        lines: ["Knocks very hard before entering", "The golem asked for a break"],
        lowest: false,
        entries: game.slots.filter((slot) => game.smashes[slot] > 1).map((slot) => ({ slot, value: game.smashes[slot], text: countText(game.smashes[slot], "Smash", "Smashes") })),
    }),

    bonus: (game) => (game.fell ? 1 : 0),
} satisfies MiniGame<BossBattleGame, BossBattleView>;

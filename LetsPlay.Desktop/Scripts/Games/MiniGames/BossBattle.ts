import type { BySlot, Effect, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { apart, clamp, inBand } from "../Geometry.ts";
import { behindHost } from "../Lag.ts";
import { lookOf } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { nearestTo, runnerRadius } from "../Runner.ts";
import { block, bush, disc, dust, flame, glint, line, type Paint, pillar, pine, rocks, shadow, shape, type Spot, torch, tuft, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawBoxes, drawGlow, drawLayer, drawPop, drawShield, drawText, ease, fadeFor, gap, hudHeight, popFor, radii, ringGap, sizes, strokes, terrain } from "../Theme.ts";
import { drawBurst, drawConfetti } from "../Toon.ts";

type AttackKind = "stomp" | "beam" | "rocks";

export interface Attack {
    kind: AttackKind;
    from: number;
    strikes: number;
    until: number;
    turn: number;
    speed: number;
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
    most: number;
    health: number;
    nextId: number;
    crystals: Crystal[];
    attack: Attack | null;
    nextAt: number;
    order: AttackKind[];
    thrown: number;
    rocks: Rock[];
    judged: number[];
    points: BySlot;
    smashes: BySlot;
    struck: { [slot: number]: number | undefined };
    blows: Blow[];
    raging: boolean;
    fell: { slot: number; at: number } | null;
}

interface BossBattleView extends Pick<BossBattleGame, "goAt" | "endsAt" | "starts" | "most" | "health" | "attack" | "points" | "struck" | "blows" | "raging" | "fell"> {
    crystals: { [id: string]: Crystal };
    rocks: { [id: string]: Rock };
}

export const length = 60000;
export const middle = { x: boardWidth / 2, y: boardHeight / 2 + 8 };
export const bossRadius = 150;
export const crystalRadius = 34;
export const healthFor = (players: number): number => players * 20;
export const crystalsFor = (players: number): number => 1 + Math.floor(players / 3);
export const smashWorth = 3;
export const lastWorth = 3;
export const rageShare = 1 / 3;
export const stunFor = 800;
export const safeFor = 1500;
export const fallFor = 2600;
export const hopAfter = 650;
export const firstAfter = 3000;
export const rockRadius = 84;
export const waveHalf = 14;
const beamHalf = 24;
export const gapHalf = 0.32;
const gaps = 3;
const spinRate = 0.00026;
const bounceSpeed = 1500;
const levelMost = 100;
const spawnLead = 150;
const spotTries = 8;
const volleys = 3;
const volleyEvery = 550;
const farthest = 1080;

export const paces = {
    calm: { rest: 1600, falls: 950, stomp: { warning: 1100, speed: 560 }, beam: { warning: 1200, speed: 0.8 }, rocks: { warning: 700, speed: 0 } },
    raging: { rest: 700, falls: 780, stomp: { warning: 850, speed: 660 }, beam: { warning: 950, speed: 1 }, rocks: { warning: 500, speed: 0 } },
};
const beamFor = 3200;

const walls = [{ ...middle, radius: bossRadius }, { x: 0, y: boardHeight - hudHeight, width: boardWidth, height: hudHeight }];

const turnTo = (spot: Point) => Math.atan2(spot.y - middle.y, spot.x - middle.x);
const turnOff = (one: number, other: number) => Math.atan2(Math.sin(one - other), Math.cos(one - other));
const around = (turn: number, reach: number): Point => ({ x: middle.x + Math.cos(turn) * reach, y: middle.y + Math.sin(turn) * reach });

export const crystalAt = (crystal: Pick<Crystal, "turn">, goAt: number, time: number): Point => around(crystal.turn + (time - goAt) * spinRate, bossRadius + 6);
export const waveAt = (attack: Attack, time: number): number => bossRadius + (attack.speed * (time - attack.strikes)) / 1000;
export const gapsOf = (attack: Attack): number[] => [...Array(gaps).keys()].map((index) => attack.turn + (index * Math.PI * 2) / gaps);
export const armsOf = (attack: Attack, time: number): number[] => [0, Math.PI].map((arm) => attack.turn + arm + (attack.speed * Math.max(0, time - attack.strikes)) / 1000);

export const catches = (attack: Attack, spot: Point, time: number): boolean => {
    if (time < attack.strikes || time >= attack.until || attack.kind === "rocks") return false;
    const [off, turn] = [apart(spot, middle), turnTo(spot)];
    if (attack.kind === "stomp") return Math.abs(off - waveAt(attack, time)) < waveHalf + runnerRadius && gapsOf(attack).every((open) => Math.abs(turnOff(turn, open)) * off > gapHalf * off - runnerRadius);
    return armsOf(attack, time).some((arm) => Math.cos(turn - arm) > 0 && Math.abs(Math.sin(turn - arm)) * off < beamHalf + runnerRadius);
};

const paceOf = (game: BossBattleGame) => paces[game.raging ? "raging" : "calm"];
const safeUntil = (struck: number | undefined) => (struck ?? -Infinity) + stunFor + safeFor;

const grow = (game: BossBattleGame, positions: Positions, born: number) => {
    const taken = [...game.crystals.map((crystal) => crystalAt(crystal, game.goAt, born)), ...game.slots.flatMap((slot) => positions[slot] ?? [])];
    const turns = Array.from({ length: spotTries }, () => between(game.random, 0, Math.PI * 2));
    const roomAt = (turn: number) => Math.min(farthest, ...taken.map((spot) => apart(spot, crystalAt({ turn }, game.goAt, born))));
    game.crystals.push({ id: game.nextId++, turn: Number(turns.reduce((best, turn) => (roomAt(turn) > roomAt(best) ? turn : best)).toFixed(3)), born });
};

const plan = (game: BossBattleGame, now: number, effects: Effect[]) => {
    if (!game.order.length) game.order = shuffle(game.random, ["stomp", "beam", "rocks"]);
    const kind = game.order.pop()!;
    const pace = paceOf(game);
    const { warning, speed } = pace[kind];
    const from = Math.round(now) + spawnLead;
    const strikes = from + warning;
    const lasts = { stomp: ((farthest - bossRadius) / speed) * 1000, beam: beamFor, rocks: volleys * volleyEvery + pace.falls }[kind];
    game.attack = { kind, from, strikes, until: Math.round(strikes + lasts), turn: Number(between(game.random, 0, Math.PI * 2).toFixed(3)), speed: kind === "beam" && game.random() < 0.5 ? -speed : speed };
    game.thrown = 0;
    effects.push({ kind: "sound", name: kind === "rocks" ? "slow" : "signal", at: from }, { kind: "sound", name: { stomp: "boom", beam: "glide", rocks: "sling" }[kind], at: strikes });
};

const hurl = (game: BossBattleGame, now: number, positions: Positions) => {
    const runners = game.slots.flatMap((slot) => positions[slot] ?? []);
    const shows = Math.round(now) + spawnLead;
    for (const spot of [...runners, { x: between(game.random, 0, boardWidth), y: between(game.random, 0, boardHeight) }]) game.rocks.push({ id: game.nextId++, ...inBand({ x: spot.x + between(game.random, -40, 40), y: spot.y + between(game.random, -40, 40) }, rockRadius), shows, lands: shows + paceOf(game).falls });
    game.thrown += 1;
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
    game.health = Math.max(0, game.health - hit);
    const worth = hit + (game.health ? 0 : lastWorth);
    const at = Math.round(now);
    game.points[slot] += worth;
    if (dashing) game.smashes[slot] += 1;
    game.blows.push({ slot, x: Math.round(spot.x), y: Math.round(spot.y), at, worth });
    game.crystals = game.crystals.filter((other) => other !== crystal);
    const turn = turnTo(positions[slot]!);
    effects.push({ slot, kind: "push", x: Math.cos(turn) * bounceSpeed, y: Math.sin(turn) * bounceSpeed }, { kind: "sound", name: "hit", slot });
    if (dashing) effects.push({ kind: "sound", name: "perfect", slot });
    if (!game.health) {
        Object.assign(game, { fell: { slot, at }, endsAt: at + fallFor, crystals: [], rocks: [], attack: null });
        return effects.push({ kind: "sound", name: "crash" }, { kind: "sound", name: "win", at: at + 400 });
    }
    if (!game.raging && game.health <= game.most * rageShare) {
        game.raging = true;
        effects.push({ kind: "sound", name: "thunder" });
    }
    grow(game, positions, at + hopAfter);
};

const stone = { dark: "#625f55", body: "#7f7b6d", light: "#99947f", pale: "#b3ad95", moss: "#5f8a4c", sprout: "#82b061", eye: "#f6f0dd", ember: "#ff8a3c" };

const paintArena = (context: Paint) => {
    const random = seeded(61);
    context.fillStyle = terrain.grass;
    context.fillRect(0, 0, boardWidth, boardHeight);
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
    disc(context, alpha("#000000", 0.2), middle.x, middle.y, 196, 176);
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
    vignette(context, 0.5);
};

const fires: Spot[] = [[410, 150], [1510, 150], [40, 520], [1880, 480], [270, 1050], [1650, 1050]];

const cracks: Spot[][] = [[[-120, -60], [-84, -78], [-70, -112]], [[128, 26], [92, 40], [80, 78], [52, 96]], [[-128, 44], [-92, 52], [-82, 92]], [[60, -124], [70, -88], [104, -72]], [[-20, 142], [-8, 112], [14, 104]], [[-40, -128], [-22, -98], [8, -92]]];

const drawFace = (context: Paint, view: BossBattleView, now: number, look: Point, sore: boolean) => {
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
    const blink = now % 3900 < 130 ? 0.12 : 1;
    for (const side of [-1, 1]) {
        disc(context, view.raging ? "#ffd9a0" : stone.eye, side * 50, -10, 33, 33 * blink);
        if (blink === 1) disc(context, view.raging ? colours.danger : colours.chrome, side * 50 + look.x * 13, -8 + look.y * 13, 14);
        line(context, stone.dark, 18, [[side * 88, view.raging ? -62 : -48], [side * 24, view.raging ? -26 : -36]]);
    }
    if (!view.raging) return mouth([[-44, 74], [-22, 60], [22, 60], [44, 74]]);
    shape(context, colours.chrome, [[-58, 48], [58, 48], [46, 92], [-46, 92]], 18);
    for (const tooth of [-34, -11, 12, 35]) block(context, stone.eye, tooth - 9, 48, 17, 15, 5);
    for (const tooth of [-22, 2, 24]) block(context, stone.eye, tooth - 9, 79, 16, 13, 5);
};

const drawBoss = (context: Paint, view: BossBattleView, now: number, watched: Point | undefined) => {
    const sore = now - (view.blows.at(-1)?.at ?? -Infinity);
    const { attack, fell } = view;
    const winding = attack && now >= attack.from && now < attack.strikes ? (now - attack.from) / (attack.strikes - attack.from) : null;
    const lift = winding !== null && attack?.kind === "stomp" ? Math.sin(winding ** 1.6 * Math.PI) * 60 : 0;
    const landed = attack?.kind === "stomp" && now >= attack.strikes ? Math.max(0, 1 - (now - attack.strikes) / 320) : 0;
    const shake = winding !== null && attack?.kind !== "stomp" ? Math.sin(now / 17) * 4 * winding : sore < 260 ? Math.sin(now / 14) * 5 : 0;
    const breath = Math.sin(now / (view.raging ? 190 : 620)) * 0.008;
    const hurtShare = 1 - view.health / view.most;
    const turn = watched ? turnTo(watched) : Math.PI / 2;
    for (const reach of [1.16, 1.08, 1.02]) disc(context, "rgba(0, 0, 0, 0.16)", middle.x, middle.y + 10, bossRadius * reach * (1 - lift / 500));
    context.save();
    context.translate(middle.x + shake, middle.y - lift);
    if (fell) context.rotate(Math.sin(now / 260) * 0.08);
    context.scale(1 + breath + landed * 0.06, 1 - breath - landed * 0.08);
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
        const glow = clamp(hurtShare * cracks.length - index + (view.raging ? 1 : 0), 0, 1) * (0.75 + 0.25 * Math.sin(now / 160 + index));
        if (glow > 0 && !fell) line(context, alpha(stone.ember, glow), 5, crack);
    }
    for (const [x, y, size] of [[-92, -104, 40], [-44, -132, 46], [10, -140, 48], [62, -128, 42], [104, -96, 34], [-124, -62, 24], [-112, 92, 26], [120, 78, 24]]) {
        disc(context, stone.moss, x, y, size, size * 0.72);
        disc(context, stone.sprout, x - size * 0.2, y - size * 0.2, size * 0.6, size * 0.36);
    }
    for (const [x, y] of [[-58, -122], [34, -128], [84, -108]]) for (let petal = 0; petal < 6; petal++) disc(context, petal ? colours.text : colours.warning, x + (petal ? Math.cos(petal * 1.26) * 7 : 0), y + (petal ? Math.sin(petal * 1.26) * 7 : 0), petal ? 5 : 4);
    if (view.raging && !fell) disc(context, alpha(colours.danger, 0.14 + 0.06 * Math.sin(now / 120)), 0, 0, bossRadius);
    drawFace(context, view, now, { x: Math.cos(turn), y: Math.sin(turn) }, sore < 260);
    if (sore < 120) disc(context, alpha("#ffffff", 0.4 * (1 - sore / 120)), 0, 0, bossRadius);
    context.restore();
    if (fell) for (let star = 0; star < 5; star++) glint(context, colours.warning, middle.x + Math.cos(now / 420 + star * 1.257) * 120, middle.y - 128 + Math.sin(now / 420 + star * 1.257) * 30, 20);
};

const drawCrystal = (context: Paint, view: BossBattleView, crystal: Crystal, now: number) => {
    const grown = ease((now - crystal.born) / 260);
    if (grown <= 0) return;
    const { x, y } = crystalAt(crystal, view.goAt, now);
    const pulse = 0.5 + 0.5 * Math.sin(now / 190 + crystal.id);
    drawGlow(context, x, y, (84 + pulse * 18) * grown, colours.warning);
    context.save();
    context.translate(x, y);
    context.rotate(turnTo({ x, y }) + Math.PI / 2);
    context.scale(grown, grown);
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
    context.strokeStyle = colours.warning;
    context.lineWidth = strokes.thin;
    context.beginPath();
    context.arc(0, 0, crystalRadius, 0, Math.PI * 2);
    context.stroke();
    context.restore();
    glint(context, "#ffffff", x + 10, y - 12, 12 * pulse ** 3);
};

const drawStomp = (context: Paint, attack: Attack, now: number) => {
    const open = gapsOf(attack);
    context.save();
    context.globalAlpha = ease((now - attack.from) / fadeFor) * ease((attack.until - now) / (fadeFor * 2)) * (now < attack.strikes ? 0.8 + 0.2 * Math.sin(now / 90) : 1);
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
    context.restore();
    if (now < attack.strikes) return;
    const reach = waveAt(attack, now);
    context.save();
    context.globalAlpha = ease((attack.until - now) / fadeFor);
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
        if (open.some((gapTurn) => Math.abs(turnOff(turn, gapTurn)) < gapHalf + 0.08)) continue;
        const spot = around(turn, reach - 26 - (puff % 3) * 9);
        disc(context, alpha(stone.pale, 0.3), spot.x, spot.y, 9 + (puff % 4) * 4);
    }
    context.restore();
};

const drawBeam = (context: Paint, attack: Attack, now: number) => {
    const warned = now < attack.strikes;
    const strength = ease((now - attack.from) / fadeFor) * ease((attack.until - now) / fadeFor);
    for (const arm of armsOf(attack, now)) {
        context.save();
        context.globalAlpha = strength;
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
            block(context, alpha(stone.ember, 0.3), bossRadius - 20, -beamHalf * 1.5 * beat, farthest, beamHalf * 3 * beat, beamHalf);
            block(context, colours.danger, bossRadius - 20, -beamHalf, farthest, beamHalf * 2, beamHalf);
            block(context, stone.ember, bossRadius - 20, -beamHalf * 0.66, farthest, beamHalf * 1.32, beamHalf);
            block(context, "#fff0c8", bossRadius - 20, -beamHalf * 0.28 * beat, farthest, beamHalf * 0.56 * beat, beamHalf);
            for (let spark = 0; spark < 14; spark++) {
                const along = bossRadius + ((spark * 137 + now * 0.9) % (farthest - bossRadius));
                disc(context, "#ffd98a", along, Math.sin(spark * 2.4 + now / 70) * beamHalf * 0.8, 4);
            }
        }
        context.restore();
    }
};

const drawRock = (context: Paint, rock: Rock, now: number) => {
    const left = rock.lands - now;
    if (now < rock.shows) return;
    if (left > 0) {
        const nearing = 1 - left / (rock.lands - rock.shows);
        context.globalAlpha = ease((now - rock.shows) / fadeFor);
        disc(context, "rgba(0, 0, 0, 0.24)", rock.x, rock.y, rockRadius);
        disc(context, colours.dangerTonal, rock.x, rock.y, rockRadius);
        context.lineWidth = strokes.ring;
        context.strokeStyle = colours.danger;
        context.stroke();
        disc(context, alpha(colours.danger, alphas.faded), rock.x, rock.y, rockRadius * nearing);
        context.globalAlpha = 1;
    }
    const [high, size, spin] = [Math.max(0, left) * 1.7, rockRadius * 0.62, now / 260 + rock.id];
    if (left < -700 || left > 520) return;
    context.save();
    context.globalAlpha = left > 0 ? ease((520 - left) / fadeFor) : 1 - ease((-left - 300) / 400);
    context.translate(rock.x, rock.y - high);
    if (left > 0) context.rotate(spin);
    const boulder = (reach: number): Spot[] => [...Array(7).keys()].map((corner) => [Math.cos(corner * 0.9) * reach * (corner % 2 ? 0.86 : 1), Math.sin(corner * 0.9) * reach * (corner % 2 ? 1 : 0.88)]);
    shape(context, stone.dark, boulder(size), 16);
    shape(context, stone.light, boulder(size * 0.84), 14);
    disc(context, stone.pale, -size * 0.2, -size * 0.28, size * 0.4, size * 0.26, -0.4);
    disc(context, stone.moss, size * 0.2, size * 0.3, size * 0.3, size * 0.2, 0.5);
    context.restore();
    dust(context, stone.pale, rock.x, rock.y, rockRadius, -left / 600);
};

const barWidth = 760;
const barHeight = 40;
const barTop = hudHeight + gap;
const noticeTop = barTop + barHeight + gap;

const drawHealth = (context: Paint, view: BossBattleView, now: number) => {
    const box = { x: (boardWidth - barWidth) / 2, y: barTop, width: barWidth, height: barHeight, radius: radii.pill };
    drawBoxes(context, [box], { fill: colours.popover });
    const recent = now - (view.blows.at(-1)?.at ?? -Infinity);
    const left = view.health / view.most;
    const fill = (share: number, colour: string) => share > 0 && block(context, colour, box.x + 6, box.y + 6, Math.max(barHeight - 12, (barWidth - 12) * share), barHeight - 12, radii.inner);
    if (recent < popFor) fill(left + ((view.blows.at(-1)!.worth / view.most) * (1 - ease(recent / popFor))), colours.text);
    fill(left, view.raging ? colours.danger : "#c97a1e");
    drawText(context, view.fell ? "Beaten" : view.raging ? "The Golem Is Furious" : "Grumpy Golem", boardWidth / 2, box.y + barHeight / 2 + 1, { size: sizes.label, weight: 700, align: "center" });
};

export default {
    id: "bossBattle",
    title: "Boss Battle",
    rules: ["Hit the glowing crystals together", "Right click smashes for 3"],
    blurb: "Beat the golem together",
    track: "chase",
    mouse: "run",
    teamed: true,
    air: "embers",
    level: true,
    noticeTop,

    start: (slots, random, goAt, spots, away) => {
        const present = slots.filter((slot) => !away?.has(slot)).length;
        const most = healthFor(present);
        const game: BossBattleGame = {
            random,
            slots,
            goAt,
            endsAt: goAt + length,
            starts: spots,
            most,
            health: most,
            nextId: 1,
            crystals: [],
            attack: null,
            nextAt: goAt + firstAfter,
            order: [],
            thrown: 0,
            rocks: [],
            judged: [],
            points: Object.fromEntries(slots.map((slot) => [slot, 0])),
            smashes: Object.fromEntries(slots.map((slot) => [slot, 0])),
            struck: {},
            blows: [],
            raging: false,
            fell: null,
        };
        for (let crystal = 0; crystal < crystalsFor(present); crystal++) grow(game, {}, goAt);
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        game.blows = game.blows.filter((blow) => now < blow.at + popFor);
        if (game.fell) return;
        const here = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot));
        const seenAt = now - Math.max(0, ...here.map((slot) => behindHost(lags, slot, levelMost)));
        const steady = here.filter((slot) => now >= (game.struck[slot] ?? -Infinity) + stunFor);
        for (const crystal of game.crystals) {
            if (seenAt < crystal.born) continue;
            const slot = nearestTo(crystalAt(crystal, game.goAt, seenAt), steady, positions, crystalRadius + runnerRadius);
            if (slot !== null) land(game, crystal, slot, Boolean(positions[slot]!.dashing), now, seenAt, positions, effects);
            if (game.fell) return;
        }
        const { attack } = game;
        if (!attack && now >= game.nextAt) plan(game, now, effects);
        if (attack?.kind === "rocks" && game.thrown < volleys && now >= attack.strikes + game.thrown * volleyEvery) hurl(game, now, Object.fromEntries(here.map((slot) => [slot, positions[slot]])));
        if (attack) for (const slot of here) if (catches(attack, positions[slot]!, seenAt)) hurt(game, slot, now, effects);
        for (const rock of game.rocks) {
            if (seenAt < rock.lands || game.judged.includes(rock.id)) continue;
            game.judged.push(rock.id);
            effects.push({ kind: "sound", name: "land" });
            for (const slot of here) if (apart(positions[slot]!, rock) < rockRadius + runnerRadius) hurt(game, slot, now, effects);
        }
        game.rocks = game.rocks.filter((rock) => now < rock.lands + 700);
        if (attack && seenAt >= attack.until) Object.assign(game, { attack: null, nextAt: now + paceOf(game).rest });
    },

    view: (game) => ({
        goAt: game.goAt,
        endsAt: game.endsAt,
        starts: game.starts,
        most: game.most,
        health: game.health,
        attack: game.attack,
        points: game.points,
        struck: game.struck,
        blows: game.blows,
        raging: game.raging,
        fell: game.fell,
        crystals: Object.fromEntries(game.crystals.map((crystal) => [crystal.id, crystal])),
        rocks: Object.fromEntries(game.rocks.map((rock) => [rock.id, rock])),
    }),

    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.struck[slot] ?? -Infinity) + stunFor).map((slot) => [slot, { stunned: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls }),

    bot: (view, { now, at, luck, slot }) => {
        if (view.fell) return null;
        const { attack } = view;
        const [off, turn] = [apart(at, middle), turnTo(at)];
        const along = (to: number, reach: number) => around(Math.abs(turnOff(to, turn)) > 0.5 ? turn + Math.sign(turnOff(to, turn)) * 0.5 : to, reach);
        const falling = Object.values(view.rocks).find((rock) => now >= rock.shows + 200 + luck(`rock ${rock.id}`) * 350 && now < rock.lands + 60 && apart(rock, at) < rockRadius + runnerRadius + 20);
        if (falling) {
            const away = turnTo(at) + (luck(`side ${falling.id}`) < 0.5 ? 1 : -1) * 1.3;
            return inBand({ x: at.x + Math.cos(away) * 260, y: at.y + Math.sin(away) * 260 }, 40);
        }
        const awake = attack && luck(`asleep ${attack.from}`) > 0.2 && now >= attack.from + 300 + luck(`late ${attack.from}`) * 300;
        if (awake && attack.kind === "stomp" && (now < attack.strikes || waveAt(attack, now) < off + 60)) {
            const open = gapsOf(attack).reduce((best, each) => (Math.abs(turnOff(each, turn)) < Math.abs(turnOff(best, turn)) ? each : best));
            return along(open, Math.max(off, 280));
        }
        if (awake && attack.kind === "beam") {
            const spin = Math.sign(attack.speed);
            const behind = Math.min(...armsOf(attack, now).map((arm) => (turnOff(turn, arm) * spin + Math.PI * 2) % (Math.PI * 2)));
            if (behind < 0.8) return around(turn + spin * 0.6, 300);
        }
        const wanted = Object.values(view.crystals).filter((crystal) => now >= crystal.born + 150 + luck(`seen ${crystal.id}`) * 900);
        if (!wanted.length) return around(turn, 330);
        const spots = wanted.map((crystal) => crystalAt(crystal, view.goAt, now));
        const spot = spots.reduce((best, each) => (apart(each, at) < apart(best, at) ? each : best));
        if (Math.abs(turnOff(turnTo(spot), turn)) > 0.45) return along(turnTo(spot), 290);
        return { ...spot, dash: apart(spot, at) < 260 && luck(`dash ${slot} ${Math.floor(now / 500)}`) < 0.5 };
    },

    draw: (context, view, page) => {
        const { now } = page;
        drawLayer(context, "bossBattle", "arena", paintArena, 1.45);
        for (const [x, y] of fires) flame(context, x, y - 30, now, 1.3);
        const { attack } = view;
        if (attack && now >= attack.from && now < attack.until) {
            if (attack.kind === "stomp") drawStomp(context, attack, now);
            if (attack.kind === "beam") drawBeam(context, attack, now);
        }
        const fallen = Object.values(view.rocks);
        drawBoss(context, view, now, page.you === undefined ? undefined : page.positions?.[page.you]);
        for (const crystal of Object.values(view.crystals)) drawCrystal(context, view, crystal, now);
        for (const rock of fallen) drawRock(context, rock, now);
        for (const [key, struck] of Object.entries(view.struck)) {
            const spot = page.positions?.[Number(key)];
            if (struck === undefined || !spot || now < struck || now >= safeUntil(struck)) continue;
            context.globalAlpha = Math.min(ease((now - struck) / fadeFor), ease((safeUntil(struck) - now) / fadeFor));
            drawShield(context, spot.x, spot.y, runnerRadius + ringGap);
            context.globalAlpha = 1;
            if (Number(key) === page.you) drawPop(context, "-1", spot.x, spot.y - runnerRadius - gap, now - struck, colours.danger);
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

    bonus: (game) => (game.fell ? 1 : 0),

    award: (game) => ({
        title: "Giant Slayer",
        lines: ["Knocks very hard before entering", "The golem asked for a break"],
        lowest: false,
        entries: game.slots.filter((slot) => game.smashes[slot] > 1).map((slot) => ({ slot, value: game.smashes[slot], text: countText(game.smashes[slot], "Smash", "Smashes") })),
    }),
} satisfies MiniGame<BossBattleGame, BossBattleView>;

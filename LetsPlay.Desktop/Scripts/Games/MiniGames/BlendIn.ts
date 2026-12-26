import type { DrawPage, Effect, Lags, MiniGame, MiniGameState, Point, Position, Positions, Random, BySlot, SomeSlots } from "../Contract.ts";
import { mostBehind } from "../Lag.ts";
import { apart, clamp, fenceOf, mix, roomiest } from "../Geometry.ts";
import { drawMarker, drawShape, lookOf, trace } from "../Players.ts";
import { between, pick, seeded, whole } from "../Random.ts";
import { contactOf, dashCooldown, dashMilliseconds, nearestTo, runnerRadius } from "../Runner.ts";
import { type Paint, block, bulbs, disc, fountain, lamp, litOnce, nightfall, shade, shadow, shape, shine, spray, vignette, flood, ring } from "../Scenery.ts";
import { alpha, alphas, boardWidth, colours, countText, depths, drawBoxes, drawGlow, drawLayer, drawPop, drawProgressRing, drawRim, drawShadowOf, drawShadows, drawStill, drawText, ease, fadeFor, fitText, gap, hitFor, hitGrowth, hudHeight, popFor, radii, ringGap, shownFor, sizes, strokes, tagHeight, terrain, textWidth } from "../Theme.ts";
import { lead, zeros, allHidden } from "../Rounds.ts";
import { drawPlinth, drawSquare, drawSquareLife, drawWalker } from "../Toy/Places/BlendIn.ts";

export type Walk = readonly [x: number, y: number, toX: number, toY: number, leaves: number];

interface Star extends Point {
    lit: number;
}

interface Pop extends Point {
    slot: number;
    at: number;
    points: number;
}

export interface BlendInGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    crowd: { [index: number]: Walk };
    rests: number[];
    starts: { [slot: number]: Point };
    stars: Star[];
    relights: number[];
    used: Point[];
    points: BySlot;
    catches: BySlot;
    tackledUntil: SomeSlots;
    struck: SomeSlots;
    stunned: SomeSlots;
    revealed: SomeSlots;
    immune: SomeSlots;
    pops: Pop[];
}

export interface BlendInView {
    endsAt: number;
    goAt: number;
    crowd: { [index: number]: Walk };
    starts: { [slot: number]: Point };
    stars: Star[];
    points: BySlot;
    struck: SomeSlots;
    revealed: SomeSlots;
    pops: Pop[];
    away: number[];
}

export const length = 60000;

export const room = { left: 80, right: 1840, top: 130, bottom: 980 };
export const walkSpeed = 220;

const crowdBase = 12;
const crowdEach = 3;
const crowdMost = 36;

export const pauses: [number, number] = [400, 2600];
export const firstPause: [number, number] = [300, 2000];
export const tellFor = 300;

export const starCount = 3;
export const starReach = 34;
export const starShare = 0.4;
export const starDrift = 30;
export const starInset = 64;
export const relightAfter = 600;
export const startGap = 120;
export const starGaps = [startGap * 2, startGap * 1.5, startGap];
const starChoices = 4;
export const parts = { across: 4, down: 3 };

export const tackleReach = runnerRadius * 2;
export const tacklePause = 550;
export const catchPoints = 2;
export const caughtStun = 1200;
export const caughtReveal = 2500;
export const immuneFor = 6000;
export const botCost = 1;
export const missStun = 1000;
export const missReveal = 3000;

export const levelMost = 100;

const spotTries = 200;
const startTries = 12;
const starSize = 18;
const nameWidth = 240;

const fence = fenceOf(room.top - runnerRadius, room.bottom + runnerRadius, room.left - runnerRadius, room.right + runnerRadius);

export const crowdOf = (players: number) => Math.min(crowdMost, crowdBase + crowdEach * players);

const spotIn = (random: Random, inset: number): Point => ({ x: whole(random, room.left + inset, room.right - inset), y: whole(random, room.top + inset, room.bottom - inset) });

const clearanceOf = (spot: Point, others: readonly Point[]) => Math.min(Infinity, ...others.map((other) => apart(spot, other)));

export const partOf = ({ x, y }: Point) => Math.floor(((x - room.left) / (room.right - room.left)) * parts.across) + parts.across * Math.floor(((y - room.top) / (room.bottom - room.top)) * parts.down);

const lightStar = (game: BlendInGame, runners: readonly Point[], lit: number) => {
    const others = [...runners, ...game.stars, ...game.used.slice(-starCount)];
    const spots = Array.from({ length: spotTries }, () => spotIn(game.random, starInset));
    const free = starGaps.map((gap) => spots.filter((spot) => clearanceOf(spot, others) >= gap)).find(({ length }) => length >= starChoices) ?? spots;
    const usedBy = (spot: Point) => game.used.filter((other) => partOf(other) === partOf(spot)).length;
    const { x, y } = free.slice(0, starChoices).reduce((best, spot) => (usedBy(spot) < usedBy(best) ? spot : best));
    game.stars.push({ x, y, lit });
    game.used.push({ x, y });
};

const arrivesAt = ([x, y, toX, toY, leaves]: Walk) => leaves + Math.ceil((Math.hypot(toX - x, toY - y) / walkSpeed) * 1000);

export const botAt = (walk: Walk, now: number): Point => {
    const [x, y, toX, toY, leaves] = walk;
    const share = clamp((now - leaves) / (arrivesAt(walk) - leaves || 1), 0, 1);
    return { x: mix(x, toX, share), y: mix(y, toY, share) };
};

export const botsAt = ({ crowd, endsAt }: Pick<BlendInView, "crowd" | "endsAt">, now: number): Point[] => Object.values(crowd).map((walk) => botAt(walk, Math.min(now, endsAt)));

const walkOn = (game: BlendInGame, index: number, from: Point, leaves: number) => {
    const { random, stars } = game;
    const star = stars.length && random() < starShare ? pick(random, stars) : null;
    const to = star ? { x: star.x + whole(random, -starDrift, starDrift), y: star.y + whole(random, -starDrift, starDrift) } : spotIn(random, 0);
    const walk: Walk = [from.x, from.y, to.x, to.y, leaves];
    game.crowd[index] = walk;
    game.rests[index] = arrivesAt(walk) + whole(random, ...pauses);
};

const reachOf = (dasher: Position, spot: Point) => apart(contactOf(dasher, spot), spot);

const relight = (game: BlendInGame, runners: readonly Point[], now: number) => {
    while (game.relights.length && now >= game.relights[0] - lead) {
        const lit = Math.round(Math.max(game.relights.shift()!, now));
        if (lit < game.endsAt) lightStar(game, runners, lit);
    }
};

const takeStars = (game: BlendInGame, present: readonly number[], positions: Positions, now: number, effects: Effect[]) => {
    for (const star of [...game.stars]) {
        const taker = now >= star.lit ? nearestTo(star, present, positions, starReach) : null;
        if (taker === null) continue;
        game.stars = game.stars.filter((other) => other !== star);
        game.points[taker] += 1;
        game.relights.push(Math.round(now) + relightAfter);
        game.pops.push({ slot: taker, x: star.x, y: star.y, at: Math.round(now), points: 1 });
        effects.push({ kind: "sound", name: "coin", slot: taker });
    }
};

const strike = (game: BlendInGame, slot: number, at: number, stunFor: number, showFor: number, effects: Effect[]) => {
    const until = Math.max(game.stunned[slot] ?? 0, at + stunFor);
    game.struck[slot] = at;
    game.stunned[slot] = until;
    game.revealed[slot] = Math.max(game.revealed[slot] ?? 0, at + showFor);
    effects.push({ kind: "stun", slot, until });
};

const tackle = (game: BlendInGame, present: readonly number[], positions: Positions, lags: Lags, now: number, effects: Effect[]) => {
    const tackles: { by: number; rival: number | null }[] = [];
    let bots: Point[] | null = null;
    for (const by of present) {
        const dasher = positions[by]!;
        if (!dasher.dashing || now < (game.tackledUntil[by] ?? 0) || now < (game.stunned[by] ?? 0)) continue;
        let rival: number | null = null;
        let nearest = tackleReach;
        for (const other of present) {
            if (other === by || now < (game.immune[other] ?? 0)) continue;
            const distance = reachOf(dasher, positions[other]!);
            if (distance >= nearest) continue;
            rival = other;
            nearest = distance;
        }
        if (rival === null) {
            bots ??= botsAt(game, now - mostBehind(lags, present, levelMost));
            if (!bots.some((bot) => reachOf(dasher, bot) < tackleReach)) continue;
        }
        tackles.push({ by, rival });
    }
    const at = Math.round(now);
    for (const { by, rival } of tackles) {
        game.tackledUntil[by] = at + tacklePause;
        if (rival === null) {
            const cost = Math.min(botCost, game.points[by]);
            game.points[by] -= cost;
            strike(game, by, at, missStun, missReveal, effects);
            if (cost) game.pops.push({ slot: by, x: Math.round(positions[by]!.x), y: Math.round(positions[by]!.y), at, points: -cost });
            effects.push({ kind: "sound", name: "miss", slot: by });
            continue;
        }
        game.points[by] += catchPoints;
        game.catches[by] += 1;
        strike(game, rival, at, caughtStun, caughtReveal, effects);
        game.immune[rival] = at + immuneFor;
        game.pops.push({ slot: by, x: Math.round(positions[rival]!.x), y: Math.round(positions[rival]!.y), at, points: catchPoints });
        effects.push({ kind: "sound", name: "hit", slot: by }, { kind: "sound", name: "bump", slot: rival });
    }
};

const revealOf = (view: BlendInView, slot: number, now: number) => {
    const since = view.struck[slot];
    const until = view.revealed[slot];
    return since === undefined || until === undefined ? 0 : Math.min(ease((now - since) / fadeFor), ease((until - now) / fadeFor));
};

const walking = (view: BlendInView, page: DrawPage) =>
    Object.keys(view.starts).flatMap((key) => {
        const position = page.positions?.[Number(key)];
        return position && !view.away.includes(Number(key)) ? [{ slot: Number(key), position }] : [];
    });

const lamps: readonly (readonly [x: number, y: number])[] = [[30, 250], [30, 900], [1890, 190], [1890, 620], [1890, 1004], [226, 112], [628, 112], [1292, 112], [1694, 112]];

const front = (context: Paint, left: number, width: number, wall: string, roof: string, lit: number) => {
    block(context, wall, left, -10, width, 96, 0);
    block(context, terrain.shadow, left + width - 14, -10, 14, 96, 0);
    block(context, roof, left - 4, -10, width + 8, 22, 2);
    const windows = Math.floor(width / 58);
    for (let place = 0; place < windows; place++) {
        const x = left + ((place + 0.5) * width) / windows;
        block(context, terrain.timber, x - 18, 26, 36, 30);
        block(context, (place + lit) % 3 ? terrain.water : colours.warning, x - 10, 29, 20, 25, 1);
        block(context, wall, x - 1.5, 29, 3, 25, 0);
        if ((place + lit) % 3 === 0) drawGlow(context, x, 42, 52, colours.warning);
    }
};

const stall = (context: Paint, x: number, cloth: string, goods: string) => {
    shadow(context, x, 110, 74);
    block(context, terrain.timber, x - 62, 72, 124, 36, 3);
    for (const side of [-60, 56]) block(context, terrain.trunk, x + side, 40, 5, 68, 1);
    for (let crate = 0; crate < 3; crate++) {
        block(context, terrain.plank, x - 54 + crate * 38, 78, 32, 22, 3);
        for (let piece = 0; piece < 5; piece++) disc(context, crate === 1 ? terrain.leaf : goods, x - 48 + crate * 38 + piece * 5.5, 80 - (piece % 2) * 4, 4.5);
    }
    for (let stripe = 0; stripe < 8; stripe++) {
        const left = x - 72 + stripe * 18;
        block(context, stripe % 2 ? terrain.sail : cloth, left, 30, 18, 34, 0);
        disc(context, stripe % 2 ? terrain.sail : cloth, left + 9, 64, 9, 7);
    }
    block(context, terrain.shadow, x - 72, 52, 144, 12, 0);
};

const parasol = (context: Paint, x: number, y: number, cloth: string) => {
    for (const [alongX, alongY] of [[-36, -16], [-36, 18], [8, 40], [8, -40]]) block(context, terrain.trunk, x + alongX - 8, y + alongY - 8, 16, 16, 5);
    disc(context, terrain.shadow, x + 6, y + 8, 34);
    for (let panel = 0; panel < 8; panel++) {
        context.fillStyle = panel % 2 ? terrain.sail : cloth;
        context.beginPath();
        context.moveTo(x, y);
        context.arc(x, y, 33, (panel * Math.PI) / 4, ((panel + 1) * Math.PI) / 4);
        context.fill();
    }
    disc(context, terrain.trunk, x, y, 4);
};

const planter = (context: Paint, seed: number, left: number, y: number, width: number) => {
    const random = seeded(seed);
    block(context, terrain.stone, left, y, width, 22, 4);
    for (let flower = 0; flower < width / 7; flower++) {
        const x = left + 5 + random() * (width - 10);
        disc(context, random() < 0.5 ? terrain.frond : terrain.leaf, x, y - random() * 5, 8, 6);
        if (random() < 0.4) disc(context, pick(random, [terrain.bloom, terrain.gold, terrain.sail]), x, y - 3 - random() * 5, 3.5);
    }
};

const paintSquare = (context: Paint) => {
    const random = seeded(29);
    flood(context, terrain.floor);
    context.save();
    context.translate(960, 555);
    for (let ring = 1; ring < 56; ring++) {
        const [count, banded] = [Math.round((ring * 20 * Math.PI * 2) / 31), ring === 2 || ring % 11 === 0];
        for (let cobble = 0; cobble < count; cobble++) {
            const turn = ((cobble + (ring % 2) / 2) * Math.PI * 2) / count;
            const [x, y] = [Math.cos(turn) * ring * 20, Math.sin(turn) * ring * 20];
            if (Math.abs(x) > 990 || Math.abs(y) > 570) continue;
            context.rotate(turn);
            block(context, alpha(banded ? terrain.slab : random() < 0.75 ? terrain.stone : terrain.ruin, between(random, 0.5, 0.85)), ring * 20 - 8.5, -between(random, 12.5, 14), 17, between(random, 25, 28), 6);
            context.rotate(-turn);
        }
    }
    context.restore();
    context.strokeStyle = alpha(terrain.sail, 0.32);
    context.lineWidth = strokes.ring;
    context.lineCap = "round";
    context.beginPath();
    for (let square = 0; square < 7; square++) context.roundRect(330 + square * 44, 830 - (square % 3 === 1 ? 22 : 0), 42, square % 3 === 1 ? 88 : 44, 8);
    context.moveTo(1580, 290);
    context.arc(1545, 290, 35, 0, Math.PI * 2);
    for (let ray = 0; ray < 10; ray++) {
        const turn = (ray * Math.PI) / 5;
        context.moveTo(1545 + Math.cos(turn) * 48, 290 + Math.sin(turn) * 48);
        context.lineTo(1545 + Math.cos(turn) * 68, 290 + Math.sin(turn) * 68);
    }
    context.moveTo(1400, 880);
    context.lineTo(1400, 810);
    context.lineTo(1445, 770);
    context.lineTo(1490, 810);
    context.lineTo(1490, 880);
    context.lineTo(1400, 880);
    context.roundRect(1434, 840, 22, 40, 6);
    context.stroke();
    for (const [x, y, wide] of [[520, 320, 92], [1230, 420, 70], [820, 900, 80]]) {
        disc(context, alpha(terrain.slate, 0.4), x, y, wide, wide * 0.42, 0.1);
        disc(context, alpha(terrain.shallows, 0.45), x - wide * 0.12, y - 4, wide * 0.7, wide * 0.24, 0.1);
    }
    for (let leaf = 0; leaf < 80; leaf++) disc(context, alpha([terrain.tile, terrain.gold, terrain.crop][leaf % 3], 0.55), random() * boardWidth, between(random, 130, 1000), 7, 3.5, random() * 3);
    context.strokeStyle = terrain.slab;
    context.lineWidth = strokes.bold;
    context.beginPath();
    context.roundRect(room.left - runnerRadius, room.top - runnerRadius, room.right - room.left + runnerRadius * 2, room.bottom - room.top + runnerRadius * 2, radii.panel);
    context.stroke();
    for (const [left, width, wall, roof, lit] of [[-10, 230, terrain.plaster, terrain.tile, 0], [220, 190, terrain.sand, terrain.slate, 1], [410, 210, terrain.plaster, terrain.tile, 2], [620, 340, terrain.slab, terrain.slate, 0], [960, 330, terrain.plaster, terrain.tile, 1], [1290, 200, terrain.sand, terrain.slate, 0], [1490, 210, terrain.plaster, terrain.tile, 2], [1700, 230, terrain.slab, terrain.slate, 1]] as const) front(context, left, width, wall, roof, lit);
    for (const [x, cloth, goods] of [[340, terrain.tile, terrain.lava], [514, terrain.slate, terrain.gold], [1404, terrain.moss, terrain.bloom], [1578, terrain.tile, terrain.crop]] as const) stall(context, x, cloth, goods);
    fountain(context, 0, 560, 1);
    for (const [x, y, cloth] of [[1888, 330, terrain.tile], [1888, 470, terrain.slate], [1888, 800, terrain.tile]] as const) parasol(context, x, y, cloth);
    for (const [seed, left] of [[61, 64], [62, 380], [63, 700], [64, 1020], [65, 1340], [66, 1660]]) planter(context, seed, left, 1006, 200);
    for (const [x, y] of [[24, 130], [40, 152], [20, 396], [26, 760]]) {
        shadow(context, x, y + 6, 18);
        block(context, terrain.trunk, x - 15, y - 22, 30, 28, 8);
        for (const band of [-16, -2]) block(context, terrain.crag, x - 16, y + band, 32, 3, 1);
        disc(context, terrain.plank, x, y - 22, 14, 6);
    }
    nightfall(context, 0.22, 0.22);
    for (const [x, y] of lamps) {
        lamp(context, x, y, 58);
        context.save();
        context.translate(x, y + 10);
        context.scale(1, 0.6);
        context.globalAlpha = alphas.soft;
        drawGlow(context, 0, 0, 340, colours.warning);
        context.restore();
    }
    for (const [from, to] of [[226, 628], [1292, 1694]]) bulbs(context, [from, 50], [to, 50], 26, 9);
    vignette(context, 0.35);
};

const podium = (context: Paint) => {
    disc(context, terrain.shadow, 4, 7, starReach + 2);
    disc(context, terrain.ruin, 0, 0, starReach);
    disc(context, terrain.slab, -1, -2, starReach - 3);
    disc(context, terrain.stone, 1, -1, 25);
    disc(context, terrain.plaster, -0.5, -4, 23.5);
    disc(context, terrain.slab, 0.5, -3, 21.5);
};

const drawLife = (context: Paint, now: number) => {
    spray(context, 0, 560, 1, now);
    for (const [index, [x, y]] of [[34, 486], [52, 636], [24, 660], [1876, 720], [1902, 896], [50, 330]].entries()) {
        const peck = Math.max(0, Math.sin(now / 260 + index * 2)) * Math.max(0, Math.sin(now / 1900 + index)) * 5;
        const way = index % 2 ? -1 : 1;
        shade(context, x + 3, y + 3, 10, 4, 0, 0.5);
        shape(context, terrain.crag, [[x - way * 5, y - 5], [x - way * 14, y - 3], [x - way * 5, y - 1]]);
        disc(context, terrain.rock, x, y - 4, 8, 5);
        disc(context, terrain.slate, x + way * 7, y - 9 + peck, 3.5);
    }
    for (let leaf = 0; leaf < 12; leaf++) {
        const blown = (now / (17000 + leaf * 1300) + leaf * 0.381) % 1;
        disc(context, alpha(leaf % 2 ? terrain.lava : terrain.gold, 0.5 * Math.sin(blown * Math.PI)), blown * boardWidth, 150 + ((leaf * 311) % 800) + Math.sin(now / 900 + leaf) * 30, 5, 2.5, now / 500 + leaf);
    }
};

interface Shown extends Point {
    alpha: number;
    lit: number;
}

const starsAt = (view: BlendInView, now: number): Shown[] =>
    [
        ...view.stars.map(({ x, y, lit }) => ({ x, y, lit, alpha: ease((now - lit) / fadeFor) })),
        ...view.pops.filter((pop) => pop.points === 1).map(({ x, y, at }) => ({ x, y, lit: 0, alpha: 1 - ease((now - at) / fadeFor) })),
    ].filter(({ alpha }) => alpha > 0);

const drawPlinths = (context: CanvasRenderingContext2D, stars: readonly Shown[]) => {
    for (const { x, y, alpha } of stars) {
        context.globalAlpha = alpha;
        if (!drawPlinth(context, x, y)) drawStill(context, "podium", [x, y, starReach * 2 + 16, starReach * 2 + 16], podium);
    }
    context.globalAlpha = 1;
};

const drawStars = (context: CanvasRenderingContext2D, stars: readonly Shown[], now: number) => {
    for (const { x, y, lit, alpha } of stars) {
        context.globalAlpha = alpha;
        drawGlow(context, x, y, starReach * 2.4, colours.warning);
        drawShadowOf(context, depths.slight, () => trace(context, "star", x, y, starSize));
        drawShape(context, "star", x, y, starSize, colours.warning);
        shine(context, x, y, starSize, litOnce(now - lit - fadeFor));
    }
    context.globalAlpha = 1;
};

const drawCrowd = (context: CanvasRenderingContext2D, view: BlendInView, page: DrawPage) => {
    const walkers = botsAt(view, page.now).map((bot) => ({ ...bot, alpha: 1 }));
    for (const { slot, position } of walking(view, page)) walkers.push({ x: position.x, y: position.y, alpha: 1 - revealOf(view, slot, page.now) });
    walkers.sort((first, second) => first.y - second.y || first.x - second.x);
    for (const { x, y } of walkers) drawShadows(context, [{ x: x - runnerRadius, y: y - runnerRadius, width: runnerRadius * 2, height: runnerRadius * 2, radius: runnerRadius }]);
    for (const walker of walkers) {
        if (walker.alpha <= 0) continue;
        context.globalAlpha = walker.alpha;
        if (!drawWalker(context, walker.x, walker.y)) drawStill(context, "walker", [walker.x, walker.y, runnerRadius * 2 + 12, runnerRadius * 2 + 12], (still) => {
            disc(still, terrain.wall, 0, 0, runnerRadius + strokes.hair);
            disc(still, terrain.drift, 0, 0, runnerRadius);
            disc(still, terrain.capShade, -1.5, -1.5, runnerRadius - 2.5);
            disc(still, terrain.slate, 0.5, 0.5, 11);
            disc(still, terrain.cap, -0.5, -1.5, 9.5);
            disc(still, terrain.capShade, 1.5, 0.5, 6);
            disc(still, terrain.cap, -0.5, -1, 5.5);
        });
    }
    context.globalAlpha = 1;
};

const drawRevealed = (context: CanvasRenderingContext2D, view: BlendInView, page: DrawPage) => {
    for (const { slot, position } of walking(view, page).sort((one, other) => Number(one.slot === page.you) - Number(other.slot === page.you))) {
        const shown = revealOf(view, slot, page.now);
        if (shown <= 0) continue;
        const burst = ease((page.now - (view.struck[slot] ?? page.now)) / hitFor);
        if (burst < 1) {
            context.globalAlpha = 1 - burst;
            ring(context, colours.warning, strokes.ring, position.x, position.y, runnerRadius + ringGap + hitGrowth * burst);
        }
        context.globalAlpha = shown;
        drawMarker(context, slot, position.x, position.y, runnerRadius);
        const name = fitText(context, page.players?.find((player) => player.slot === slot)?.name ?? "", nameWidth, sizes.label, 500);
        if (!name) continue;
        const width = textWidth(context, name, sizes.label, 500) + gap * 2;
        const above = position.y - runnerRadius - ringGap - tagHeight;
        const box = { x: clamp(position.x - width / 2, gap, boardWidth - gap - width), y: above < hudHeight ? position.y + runnerRadius + ringGap : above, width, height: tagHeight, radius: radii.pill, tint: slot === page.you ? colours.tonal : null };
        drawBoxes(context, [box]);
        drawText(context, name, box.x + width / 2, box.y + tagHeight / 2, { size: sizes.label, weight: 500, colour: slot === page.you ? colours.text : colours.textSoft, align: "center" });
    }
    context.globalAlpha = 1;
};

const drawYou = (context: CanvasRenderingContext2D, view: BlendInView, page: DrawPage) => {
    const you = page.you;
    const position = you === undefined ? undefined : page.positions?.[you];
    if (you === undefined || !position || !(you in view.starts) || view.away.includes(you)) return;
    const rested = shownFor("blendInDash", position.dashing ? "dash" : "rest", page.now) + (position.dashing ? 0 : dashMilliseconds);
    drawProgressRing(context, position.x, position.y, runnerRadius, page.now < view.goAt ? 1 : rested / dashCooldown, colours.accent);
    const struck = view.struck[you];
    if (struck !== undefined && page.now >= struck) drawRim(context, colours.danger, 1 - ease((page.now - struck) / hitFor));
};

export default {
    id: "blendIn",
    title: "Blend In",
    rules: ["Hide in the crowd and grab stars", "Dash to tackle a rival you spot"],
    blurb: "Hide in the crowd and catch rivals",
    track: "sneak",
    mouse: "run",
    level: true,

    start: (slots, random, goAt) => {
        const game: BlendInGame = {
            random,
            slots,
            goAt,
            endsAt: goAt + length,
            crowd: {},
            rests: [],
            starts: {},
            stars: [],
            relights: [],
            used: [],
            points: zeros(slots),
            catches: zeros(slots),
            tackledUntil: {},
            struck: {},
            stunned: {},
            revealed: {},
            immune: {},
            pops: [],
        };
        for (let index = 0; index < crowdOf(slots.length); index++) {
            const { x, y } = spotIn(random, 0);
            game.crowd[index] = [x, y, x, y, goAt];
            game.rests[index] = goAt + whole(random, ...firstPause);
        }
        while (game.stars.length < starCount) lightStar(game, [], goAt);
        for (const slot of slots) game.starts[slot] = roomiest(startTries, [...game.stars, ...Object.values(game.starts)], () => spotIn(random, 0));
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        const present = game.slots.filter((slot) => positions[slot] && !game.away?.has(slot));
        for (const [index, leaves] of game.rests.entries()) if (now >= leaves - tellFor) walkOn(game, index, botAt(game.crowd[index], now), leaves);
        relight(game, present.map((slot) => positions[slot]!), now);
        takeStars(game, present, positions, now, effects);
        tackle(game, present, positions, lags, now, effects);
        for (const slot of game.slots) {
            if (now < (game.revealed[slot] ?? Infinity)) continue;
            delete game.revealed[slot];
            delete game.struck[slot];
        }
        if (game.pops.length) game.pops = game.pops.filter((pop) => now < pop.at + popFor);
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        crowd: { ...game.crowd },
        starts: game.starts,
        stars: game.stars.filter(({ lit }) => now >= lit - lead),
        points: game.points,
        struck: game.struck,
        revealed: game.revealed,
        pops: game.pops,
        away: [...(game.away ?? [])],
    }),

    marks: allHidden,

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], speed: walkSpeed, walls: fence }),

    bot: (view, page) => {
        if (page.now < view.goAt) return null;
        const clumsy = Object.keys(view.revealed).map(Number).find((slot) => slot !== page.slot && page.positions[slot] && view.pops.some((pop) => pop.slot === slot && pop.points < 0));
        if (clumsy !== undefined && page.luck(`hunt ${clumsy} ${view.struck[clumsy]}`) < 0.6) {
            const prey = page.positions[clumsy]!;
            return { x: prey.x, y: prey.y, dash: apart(prey, page.at) < 170 && page.now > (view.struck[clumsy] ?? 0) + 300 + page.luck(`strike ${clumsy}`) * 400 };
        }
        const wanted = view.stars.filter(({ x, lit }) => page.now >= lit + 300 + page.luck(`star ${x} ${lit}`) * 500 && page.luck(`want ${x} ${lit}`) < 0.5).sort((first, second) => apart(first, page.at) - apart(second, page.at));
        if (wanted.length) return { x: wanted[0].x, y: wanted[0].y };
        const [, , x, y] = pick(() => page.luck(`mimic ${Math.floor((page.now - view.goAt) / 7000)}`), Object.values(view.crowd));
        return { x, y };
    },

    draw: (context, view, page) => {
        const stars = starsAt(view, page.now);
        if (drawSquare(context)) drawSquareLife(context, page.now);
        else {
            drawLayer(context, "blendIn", "square", paintSquare, 1.8);
            drawLife(context, page.now);
        }
        drawPlinths(context, stars);
        drawCrowd(context, view, page);
        drawStars(context, stars, page.now);
        drawRevealed(context, view, page);
        drawYou(context, view, page);
        for (const pop of view.pops) drawPop(context, pop.points > 0 ? `+${pop.points}` : String(pop.points), pop.x, pop.y - runnerRadius - gap, page.now - pop.at, pop.points > 0 ? lookOf(pop.slot).colour : colours.textSoft);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Sherlock",
        lines: ["Knew exactly who was who", "Nobody fooled them"],
        lowest: false,
        entries: game.slots.filter((slot) => game.catches[slot] > 0).map((slot) => ({ slot, value: game.catches[slot], text: countText(game.catches[slot], "Catch", "Catches") })),
    }),
} satisfies MiniGame<BlendInGame, BlendInView>;

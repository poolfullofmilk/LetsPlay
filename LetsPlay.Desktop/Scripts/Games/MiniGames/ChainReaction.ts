import type { DrawPage, Effect, MiniGame, MiniGameState, Point, Random, BySlot } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { isClick, pointing } from "../Contract.ts";
import { drawMarkers, lookOf, type Shape, trace } from "../Players.ts";
import { between, pick, seeded } from "../Random.ts";
import { type Paint, type Spot, beam, block, church, disc, fadeDown, house, line, shape, stars, thread, traceCurve, vignette, wash, flood } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, cardsTop, colours, countText, drawGlow, drawLayer, drawNotice, drawPop, drawResultCards, drawRound, drawStill, drawZone, ease, fadeFor, gap, markers, pointerSize, strokes, swell, terrain } from "../Theme.ts";
import { grace, lead, answerFor, zeros, allHidden } from "../Rounds.ts";
import type { Blaze } from "../Toy/Places/ChainReaction.ts";
import { drawFeastLife, lanternToy, layFeast, river } from "../Toy/Places/ChainReaction.ts";
import { drawPuff } from "../Toy/Smoke.ts";
import { smooth } from "../Toy/Isle.ts";
import { hasToys } from "../Toy/Toys.ts";

export type Lantern = [x: number, y: number, driftX: number, driftY: number];

export interface Sky {
    at: number;
    until: number;
    lanterns: Lantern[];
}

export interface Spark extends Point {
    slot: number;
    at: number;
}

interface Burst extends Spark {
    from: Burst | null;
    place: number;
}

interface Fire {
    at: number;
    bursts: Burst[];
    gone: Set<number>;
    counts: BySlot;
}

export interface ChainReactionGame extends MiniGameState {
    random: Random;
    round: number;
    sky: Sky | null;
    sparks: Spark[];
    fire: Fire | null;
    heard: BySlot;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    longest: BySlot;
}

interface ChainReactionView {
    endsAt: number | null;
    round: number;
    sky: Sky | null;
    sparks: Spark[];
    counts: BySlot;
    endedAt: number | null;
    points: BySlot;
}

export const rounds = 7;
export const roundFor = 8000;
const lanternsFirst = 34;
const lanternsEach = 2;
export const slowest = 50;
export const fastest = 120;

export const bounds = { left: 40, right: 1880, top: belowRound + 18, bottom: 880 };

export const burstRadius = 104;
export const lanternRadius = 16;
export const openFor = 350;
export const holdFor = 900;
export const burstFor = openFor + holdFor + 250;

export const riseFor = 700;
export const revealFor = 2000;
const chainLeast = 3;
const luckyPlaces = [250, 350, 450, 540].flatMap((y) => Array.from({ length: 10 }, (_, column) => ({ x: 340 + column * 160 - (y % 100 ? 0 : 60), y })));

const step = 20;

const mirrored = (way: number, low: number, high: number) => {
    if (way >= low && way <= high) return way;
    const span = high - low;
    const along = Math.abs(way - low) % (span * 2);
    return low + (along > span ? span * 2 - along : along);
};

export const lanternAt = (sky: Sky, lantern: number, now: number): Point => {
    const [x, y, driftX, driftY] = sky.lanterns[lantern];
    const seconds = (now - sky.at) / 1000;
    return { x: mirrored(x + driftX * seconds, bounds.left, bounds.right), y: mirrored(y + driftY * seconds, bounds.top, bounds.bottom) };
};

export const skyOf = (random: Random, players: number, at: number): Sky => ({
    at,
    until: at + roundFor,
    lanterns: Array.from({ length: lanternsFirst + lanternsEach * players }, () => {
        const [angle, speed] = [random() * Math.PI * 2, between(random, slowest, fastest)];
        return [between(random, bounds.left, bounds.right), between(random, bounds.top, bounds.bottom), Math.cos(angle) * speed, Math.sin(angle) * speed].map((value) => Math.round(value) + 0) as Lantern;
    }),
});

export const radiusAt = (age: number): number => {
    const left = 1 - Math.min(1, age / openFor);
    return burstRadius * (1 - left * left * left);
};

export const aimed = ({ x, y }: Point): Point => ({ x: Math.round(clamp(x, bounds.left, bounds.right)), y: Math.round(clamp(y, bounds.top, bounds.bottom)) });

export const burn = (sky: Sky, sparks: readonly Spark[], until: number, fire: Fire = { at: sky.at, bursts: [], gone: new Set(), counts: {} }): Fire => {
    while (fire.at + step <= until) {
        const from = fire.at;
        fire.at += step;
        for (const spark of sparks) if (spark.at >= from && spark.at < fire.at) fire.bursts.push({ ...spark, from: null, place: 0 });
        const burning = fire.bursts.filter((burst) => fire.at - burst.at <= openFor + holdFor).map((burst) => ({ burst, reach: radiusAt(fire.at - burst.at) + lanternRadius }));
        if (!burning.length) continue;
        for (let lantern = 0; lantern < sky.lanterns.length; lantern++) {
            if (fire.gone.has(lantern)) continue;
            const { x, y } = lanternAt(sky, lantern, fire.at);
            let nearest: Burst | undefined;
            let least = Infinity;
            for (const { burst, reach } of burning) {
                const apart = (burst.x - x) * (burst.x - x) + (burst.y - y) * (burst.y - y);
                if (apart > reach * reach || apart >= least) continue;
                nearest = burst;
                least = apart;
            }
            if (!nearest) continue;
            const place = (fire.counts[nearest.slot] ?? 0) + 1;
            fire.gone.add(lantern);
            fire.counts[nearest.slot] = place;
            fire.bursts.push({ slot: nearest.slot, x, y, at: fire.at, from: nearest, place });
        }
    }
    return fire;
};

const waiting = (game: ChainReactionGame) => game.slots.some((slot) => !game.away?.has(slot) && !game.sparks.some((spark) => spark.slot === slot));

const startRound = (game: ChainReactionGame, effects: Effect[]) => {
    game.round += 1;
    const sky = skyOf(game.random, game.slots.length, game.nextAt + riseFor);
    Object.assign(game, { sky, sparks: [], fire: null, heard: {}, endedAt: null });
    effects.push({ kind: "note", text: `Started Round ${game.round}, ${sky.lanterns.length} Lanterns` });
};

const settle = (game: ChainReactionGame, counts: BySlot, now: number, effects: Effect[]) => {
    for (const { slot } of game.sparks) {
        const count = counts[slot] ?? 0;
        game.points[slot] += count;
        game.longest[slot] = Math.max(game.longest[slot], count);
    }
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + revealFor;
    effects.push({ kind: "sound", name: "award" }, { kind: "note", text: `Finished Round ${game.round}, Longest Chain ${Math.max(0, ...Object.values(counts))}` });
};

let tap: { key: string; clicked: number; spark: Spark | null } = { key: "", clicked: 0, spark: null };
export const sparksOn = (view: ChainReactionView, page: DrawPage): Spark[] => {
    const { sky, sparks, endedAt } = view;
    const { you, clickedAt, now } = page;
    const spot = you === undefined ? undefined : page.positions?.[you];
    if (!sky || you === undefined || endedAt !== null || view.points[you] === undefined || sparks.some((spark) => spark.slot === you)) return sparks;
    const key = `${you} ${sky.at} ${sky.lanterns[0]}`;
    if (tap.key !== key) tap = { key, clicked: 0, spark: null };
    if (tap.spark && now - tap.spark.at >= answerFor) tap.spark = null;
    if (!tap.spark && spot && clickedAt !== undefined && clickedAt !== tap.clicked && clickedAt >= sky.at && clickedAt < sky.until) tap.spark = { slot: you, ...aimed(spot), at: Math.round(clickedAt) };
    tap.clicked = clickedAt ?? 0;
    return tap.spark ? [...sparks, tap.spark] : sparks;
};

let kept: { key: string; fire: Fire | undefined } = { key: "", fire: undefined };
const fireOn = (sky: Sky, sparks: readonly Spark[], now: number) => {
    const key = [sky.at, sky.lanterns[0], ...sparks.map((spark) => [spark.slot, spark.at, spark.x, spark.y])].join(" ");
    if (kept.key !== key) kept = { key, fire: undefined };
    return (kept.fire = burn(sky, sparks, now, kept.fire));
};

const blazesOf = (fire: Fire | null, now: number): Blaze[] => (fire?.bursts ?? []).flatMap(({ x, y, slot, at }) => {
    const age = now - at;
    return age > 0 && age < burstFor ? [{ x, y, age, colour: lookOf(slot).colour, strength: Math.min(1, age / 160, (burstFor - age) / 400) }] : [];
});

const waterline = 900;
const light = { x: 1784, y: 602 };

const ridge = (context: Paint, colour: string, corners: readonly Spot[]) => {
    traceCurve(context, corners);
    context.lineTo(corners.at(-1)![0], waterline);
    context.lineTo(corners[0][0], waterline);
    context.fillStyle = colour;
    context.fill();
};

const paintBridge = (context: Paint) => {
    const [middle, half, deck, top] = [1050, 224, 842, 706];
    const cableAt = (x: number) => {
        const aside = Math.abs(x - middle);
        return aside < half ? deck - 14 - (deck - 14 - top) * (aside / half) ** 2 : deck - (deck - top) * (1 - (aside - half) / (half * 2)) ** 2;
    };
    for (let x = 560; x <= 1708; x += 28) line(context, alpha(terrain.drift, alphas.faded), 1.5, [[x, cableAt(x)], [x, deck]], "butt");
    line(context, terrain.cliff, 4, Array.from({ length: 58 }, (_, index): Spot => [560 + index * 20, cableAt(560 + index * 20)]));
    for (const x of [middle - half, middle + half]) {
        for (const side of [-13, 7]) block(context, terrain.cliff, x + side, top - 10, 6, waterline - top + 10, 1);
        for (const y of [top - 4, top + 52, top + 106]) block(context, terrain.cliff, x - 13, y, 26, 6, 1);
        block(context, terrain.crag, x - 24, waterline - 12, 48, 14, 3);
    }
    block(context, terrain.cliff, 540, deck, 1180, 9, 1);
    block(context, terrain.shadow, 540, deck + 6, 1180, 5, 0);
};

const town = [
    [40, 792, 1.45], [128, 786, 1.35], [214, 800, 1.5], [430, 812, 1.35], [516, 828, 1.3],
    [16, 846, 1.6], [110, 842, 1.5], [204, 850, 1.65], [304, 846, 1.5], [400, 856, 1.6], [494, 860, 1.4], [574, 868, 1.3],
    [62, 896, 1.7], [164, 896, 1.6], [262, 896, 1.75], [366, 896, 1.6], [466, 896, 1.7], [562, 896, 1.5],
] as const;

const paintTown = (context: Paint) => {
    const random = seeded(19);
    ridge(context, terrain.shade, [[-20, 730], [180, 726], [420, 770], [600, 830], [700, waterline]]);
    church(context, 322, 800, 1.35, terrain.plaster, terrain.slate, true);
    for (const [x, y, size] of town) house(context, x, y, size, pick(random, [terrain.plaster, terrain.sand, terrain.sail, terrain.bloom]), pick(random, [terrain.tile, terrain.slate, terrain.timber]), true);
};

const paintHeadland = (context: Paint) => {
    ridge(context, terrain.shade, [[1470, waterline], [1600, 868], [1690, 820], [1800, 812], [1940, 780]]);
    ridge(context, terrain.snow, [[1540, waterline], [1660, 880], [1760, 846], [1860, 850], [1940, 830]]);
    house(context, 1866, 858, 1.5, terrain.plaster, terrain.tile, true);
    const [foot, head, base, crown] = [852, light.y + 20, 30, 19];
    const widthAt = (y: number) => crown + ((base - crown) * (y - head)) / (foot - head);
    for (let band = 0; band < 6; band++) {
        const [from, to] = [head + ((foot - head) * band) / 6, head + ((foot - head) * (band + 1)) / 6];
        shape(context, band % 2 ? terrain.plaster : terrain.tile, [[light.x - widthAt(from), from], [light.x + widthAt(from), from], [light.x + widthAt(to), to], [light.x - widthAt(to), to]], 0);
    }
    shape(context, terrain.shadow, [[light.x + 4, head], [light.x + crown, head], [light.x + base, foot], [light.x + 6, foot]]);
    for (const y of [head + 52, head + 130]) block(context, colours.warning, light.x - 5, y, 9, 14, 4);
    block(context, terrain.timber, light.x - 26, head - 5, 52, 8, 2);
    block(context, terrain.cap, light.x - 13, light.y - 14, 26, 30, 2);
    shape(context, terrain.tile, [[light.x - 20, light.y - 13], [light.x, light.y - 36], [light.x + 20, light.y - 13]]);
};

const paintHarbour = (context: Paint) => {
    const random = seeded(71);
    flood(context, colours.chrome);
    wash(context, [alpha(colours.accentBlue, 0.08), alpha(colours.accentBlue, 0.2), alpha(colours.accentBlue, 0.26)], 0, 0, boardWidth, waterline);
    stars(context, 12, 0, 60, boardWidth, 720, 320);
    wash(context, [alpha(terrain.lava, 0), alpha(terrain.lava, 0.26)], 0, 500, boardWidth, waterline - 500);
    ridge(context, alpha(terrain.snow, alphas.soft), [[560, waterline], [760, 846], [960, 862], [1160, 834], [1400, 858], [1620, waterline]]);
    paintBridge(context);
    paintTown(context);
    paintHeadland(context);
    wash(context, [alpha(colours.chrome, 0), alpha(colours.chrome, 0.4), alpha(colours.chrome, 0.5)], 0, 560, boardWidth, waterline - 560);
    for (const [x, y, size] of town) drawGlow(context, x, y - 14 * size, 32 * size, colours.warning);
    context.fillStyle = colours.chrome;
    context.fillRect(0, waterline, boardWidth, boardHeight);
    wash(context, [alpha(colours.accentBlue, 0.3), alpha(colours.accentBlue, 0.08)], 0, waterline, boardWidth, boardHeight - waterline);
    wash(context, [alpha(terrain.lava, 0.16), alpha(terrain.lava, 0)], 0, waterline, boardWidth, 70);
    for (let x = 574; x < 1660; x += 46) {
        drawGlow(context, x, 832, 20, colours.warning);
        disc(context, alpha(colours.warning, alphas.others), x, 833, 2.6);
    }
    for (let x = 40; x < 1660; x += 46) for (let ripple = 0; ripple < 5; ripple++) block(context, alpha(colours.warning, 0.22 - ripple * 0.035), x - 5 + between(random, -4, 4), waterline + (x < 570 ? 24 : 8) + ripple * 9, 10, 3, 2);
    for (let post = 24; post < 640; post += 68) block(context, terrain.shade, post, waterline - 6, 10, 42, 3);
    block(context, terrain.snow, -10, waterline - 4, 650, 18, 3);
    block(context, terrain.cliff, -10, waterline - 4, 650, 4, 2);
    vignette(context, 0.32);
};

const boats = [[746, 946, 1], [1096, 972, 1.3], [1452, 940, 0.9]] as const;

const drawBoat = (context: Paint, x: number, y: number, size: number, now: number) => {
    context.save();
    context.translate(x, y + 2.5 * Math.sin(now / 900 + x));
    context.rotate(0.025 * Math.sin(now / 1300 + x));
    context.scale(size, size);
    drawStill(context, "boat", [0, 0, 170, 260, 40], (still) => {
        disc(still, terrain.shadow, 0, 10, 66, 7);
        shape(still, terrain.shade, [[-58, -10], [62, -14], [44, 10], [-46, 10]]);
        block(still, terrain.tile, -58, -12, 118, 5, 2);
        block(still, terrain.slate, -34, -34, 38, 24, 4);
        block(still, alpha(colours.warning, alphas.soft), -27, -28, 10, 10, 2);
        block(still, alpha(colours.warning, alphas.soft), -11, -28, 10, 10, 2);
        line(still, terrain.trunk, 3, [[16, -12], [16, -70]]);
        line(still, terrain.drift, 1.2, [[16, -68], [58, -14]]);
        drawGlow(still, 16, -66, 44, colours.warning);
        disc(still, colours.warning, 16, -66, 4.5, 6);
    });
    context.restore();
};

const drawHarbour = (context: Paint, now: number) => {
    drawLayer(context, "chainReaction", "harbour", paintHarbour, 2.5);
    const turn = now / 2300;
    const aside = Math.cos(turn);
    if (Math.abs(aside) > 0.08) beam(context, terrain.cap, 0.34 * Math.abs(aside), [light.x, light.y], [light.x + aside * 1250, light.y - 90 * Math.abs(aside)], 12, 300);
    drawGlow(context, light.x, light.y, 46 + 130 * Math.max(0, Math.sin(turn)) ** 6, terrain.cap);
    const random = seeded(5);
    for (let glint = 0; glint < 34; glint++) {
        const [x, y, wide] = [660 + random() * 1240, between(random, waterline + 14, 1010), between(random, 16, 52)];
        block(context, alpha(terrain.cap, 0.1 * Math.max(0, Math.sin(now / 1100 + glint * 1.9))), x + 8 * Math.sin(now / 1700 + glint), y, wide, 2, 1);
    }
    for (const [x, y, size] of boats) drawBoat(context, x, y, size, now);
};

const drawShine = (context: Paint, colour: string, x: number, y: number, wide: number, strength: number, now: number) => {
    const from = waterline + 12 + (waterline - y) * 0.06;
    for (let streak = 0; streak < 4; streak++) block(context, alpha(colour, strength * (1 - streak / 5)), x - wide / 2 + 5 * Math.sin(now / 260 + streak * 1.8 + x), from + streak * 8, wide * (1 - streak * 0.14), 3, 2);
};

const drawLantern = (context: Paint, paper: CanvasGradient, { x, y }: Point, index: number, now: number, near: number) => {
    const size = 1 + 0.16 * near;
    drawGlow(context, x, y + 3, 46 + 16 * near + 4 * Math.sin(now / 140 + index * 2.3), colours.warning);
    if (lanternToy(context, x, y, 0.1 * Math.sin(now / 820 + index * 1.7), size)) return;
    context.save();
    context.translate(x, y);
    context.rotate(0.1 * Math.sin(now / 820 + index * 1.7));
    context.scale(size, size);
    drawStill(context, "lantern", [0, 0, 50, 60], (still) => {
        still.fillStyle = paper;
        still.beginPath();
        still.moveTo(-9, 15);
        still.quadraticCurveTo(-18, 0, -14, -9);
        still.quadraticCurveTo(0, -24, 14, -9);
        still.quadraticCurveTo(18, 0, 9, 15);
        still.fill();
        for (const side of [-5, 5]) line(still, alpha(terrain.timber, alphas.faded), 1.2, [[side * 0.9, -14], [side * 1.5, 0], [side * 0.8, 14]]);
        disc(still, terrain.cap, 0, 11, 3.5, 5);
        block(still, terrain.timber, -9, 14, 18, 2.5, 1);
    });
    context.restore();
};

const flashFor = 240;
const fireRoom = [0, 0, burstRadius * 2.7, burstRadius * 2.7] as const;
const bloomOf = (still: Paint, x: number, y: number, reach: number, colour: string, shares: readonly (readonly [at: number, share: number])[]) => {
    const light = still.createRadialGradient(x, y, 0, x, y, reach);
    for (const [at, share] of shares) light.addColorStop(at, alpha(colour, share));
    still.fillStyle = light;
    still.beginPath();
    still.arc(x, y, reach, 0, Math.PI * 2);
    still.fill();
};
const paintBloom = (still: Paint, colour: string) => {
    bloomOf(still, 0, 0, burstRadius * 1.35, colour, [[0, 0.42], [0.3, 0.24], [0.66, 0.15], [0.74, 0.13], [0.8, 0.05], [1, 0]]);
    for (const [width, share] of [[9, 0.05], [5, 0.09], [2, 0.17]]) {
        still.strokeStyle = alpha(colour, share);
        still.lineWidth = width;
        still.beginPath();
        still.arc(0, 0, burstRadius, 0, Math.PI * 2);
        still.stroke();
    }
};
const paintFire = (still: Paint, colour: string, look: Shape, kind: number) => {
    const random = seeded(97 + kind);
    const bright = `color-mix(in srgb, ${colour} 60%, #ffffff)`;
    const rays = 24;
    const tips = Array.from({ length: rays }, (_, ray) => ({ angle: ((ray + 0.4 * random()) * Math.PI * 2) / rays, far: burstRadius * ([0.93, 0.56, 0.78][ray % 3] - 0.06 * random()) }));
    const trail = still.createRadialGradient(0, 0, 0, 0, 0, burstRadius);
    for (const [at, share] of [[0.06, 0], [0.3, 0.2], [0.6, 0.55], [1, 0.95]]) trail.addColorStop(at, alpha(colour, share));
    still.globalCompositeOperation = "lighter";
    still.fillStyle = trail;
    still.beginPath();
    for (const { angle, far } of tips) {
        const [wayX, wayY] = [Math.cos(angle), Math.sin(angle)];
        still.moveTo(0, 0);
        still.lineTo(wayX * far - wayY * 2, wayY * far + wayX * 2);
        still.lineTo(wayX * far + wayY * 2, wayY * far - wayX * 2);
    }
    still.fill();
    for (const { angle, far } of tips) bloomOf(still, Math.cos(angle) * far, Math.sin(angle) * far, 17, colour, [[0, 0.75], [0.4, 0.3], [1, 0]]);
    still.globalCompositeOperation = "source-over";
    for (const [tone, size] of [[bright, 6.4], ["#ffffff", 3.2]] as const) {
        still.fillStyle = tone;
        still.beginPath();
        for (const { angle, far } of tips) trace(still, look, Math.cos(angle) * far, Math.sin(angle) * far, size);
        still.fill();
    }
};
const paintGlitter = (still: Paint, kind: number) => {
    const random = seeded(41 + kind);
    for (let speck = 0; speck < 9; speck++) {
        const [angle, far] = [random() * Math.PI * 2, burstRadius * Math.sqrt(random()) * 0.94];
        bloomOf(still, Math.cos(angle) * far, Math.sin(angle) * far, 4.5, "#ffffff", [[0, 1], [0.3, 0.9], [0.5, 0.25], [1, 0]]);
    }
};
const drawBurst = (context: Paint, { x, y, slot, at }: Burst, now: number, strength: number) => {
    const age = now - at;
    if (age < 0 || age >= burstFor) return;
    const { colour, shape: look } = lookOf(slot);
    const random = seeded(at * 31 + Math.round(x));
    const [kind, turn] = [Math.floor(random() * 2), random() * Math.PI * 2];
    const base = context.globalAlpha;
    const left = base * strength * Math.min(1, (burstFor - age) / (burstFor - openFor - holdFor));
    const show = (key: string, share: number, down: number, size: number, paint: (still: Paint) => void) => {
        if (share <= 0) return;
        context.globalAlpha = share;
        swell(context, x, y + down, size, () => drawStill(context, `halo ${key}`, fireRoom, paint, 1.25), turn);
    };
    const [opened, droop] = [radiusAt(age) / burstRadius, 14 * (age / burstFor) ** 2];
    show(`bloom ${colour}`, left, 0, opened, (still) => paintBloom(still, colour));
    show(`firework ${colour} ${kind}`, left, droop, opened, (still) => paintFire(still, colour, look, kind));
    for (const beat of [0, 1]) show(`glitter ${beat}`, left * Math.sin(now / 90 + kind + beat * Math.PI), droop, opened, (still) => paintGlitter(still, beat));
    show("flash", base * strength * (1 - age / flashFor), 0, 1, (still) => bloomOf(still, 0, 0, burstRadius * 1.3, "#ffffff", [[0, 1], [0.08, 0.95], [0.16, 0.55], [0.4, 0.24], [0.7, 0.07], [1, 0]]));
    context.globalAlpha = base;
};

const smokeFor = 4200;
const drawSmoke = (context: Paint, { at, x, y }: Burst, now: number) => {
    const share = (now - at - openFor) / smokeFor;
    if (share <= 0 || share >= 1) return;
    const base = context.globalAlpha;
    context.globalAlpha = base * 0.45 * Math.sin(share * Math.PI) * (1 - share / 2);
    for (const side of [-1, 1]) {
        context.save();
        context.translate(x + side * 30 + share * 80, y + side * 10 - share * 24);
        context.scale(0.56 + share * 0.44, 0.56 + share * 0.44);
        if (hasToys()) drawPuff(context, terrain.drift, Math.round(at) + side + 1, 0, 0, 104, share * side * 0.4);
        else drawStill(context, "halo smoke", [0, 0, 200, 200], (still) => drawGlow(still, 0, 0, 100, terrain.drift), 1);
        context.restore();
    }
    context.globalAlpha = base;
};

const drawChains = (context: Paint, fire: Fire, page: DrawPage, settled: number) => {
    const bursts = fire.bursts.filter((burst) => burst.at <= page.now).sort((one, other) => Number(one.slot === page.you) - Number(other.slot === page.you));
    const base = context.globalAlpha;
    for (const { slot, from, x, y } of bursts) {
        if (!from) continue;
        context.globalAlpha = base * Math.max(settled * alphas.others, slot === page.you ? alphas.soft : alphas.faded);
        thread(context, lookOf(slot).colour, strokes.thin, 1, [from.x, from.y], [x, y]);
    }
    context.globalAlpha = base;
    drawMarkers(
        context,
        bursts.map(({ slot, from, x, y, at }) => ({ slot, x, y, size: from ? markers.small * 0.8 : markers.card, alpha: Math.max(settled, ease((page.now - at - openFor - holdFor) / fadeFor)) })),
    );
};

export default {
    id: "chainReaction",
    title: "Chain Reaction",
    rules: ["You get one click a round", "Every lantern your chain sets off scores"],
    blurb: "One click sets off the sky",
    track: "space",
    mouse: "point",
    noticeTop: belowRound,
    luckySpots: () => luckyPlaces,

    start: (slots, random, goAt) => ({
        random,
        slots,
        round: 0,
        sky: null,
        sparks: [],
        fire: null,
        heard: {},
        endedAt: null,
        nextAt: Math.round(goAt) + lead,
        points: zeros(slots),
        longest: zeros(slots),
    }),

    tick: (game, now, positions, lags, effects) => {
        const { sky } = game;
        if (!sky || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        if (now < sky.at) return;
        const { bursts, gone, counts } = (game.fire = burn(sky, game.sparks, now, game.fire ?? undefined));
        for (const { slot } of game.sparks) {
            const count = counts[slot] ?? 0;
            if (count > (game.heard[slot] ?? 0)) effects.push({ kind: "sound", name: `pad${Math.min(5, count - 1)}`, slot });
            game.heard[slot] = Math.max(count, game.heard[slot] ?? 0);
        }
        const burning = [...game.sparks, ...bursts].some((burst) => now < burst.at + burstFor);
        if (!burning && (!waiting(game) || gone.size === sky.lanterns.length || now >= sky.until + grace)) settle(game, counts, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const { sky, sparks } = game;
        if (!sky || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.away?.has(slot) || sparks.some((spark) => spark.slot === slot)) return;
        const at = Math.round(now - message.lag);
        if (at < sky.at || at >= sky.until) return;
        game.sparks = [...sparks, { slot, ...aimed(message), at }];
        game.fire = burn(sky, game.sparks, now);
        effects.push({ kind: "sound", name: "boom", slot });
    },

    view: (game, now) => ({
        endsAt: game.sky && game.endedAt === null && now >= game.sky.at && waiting(game) ? game.sky.until : null,
        round: game.round,
        sky: game.sky,
        sparks: game.sparks,
        counts: game.fire?.counts ?? {},
        endedAt: game.endedAt,
        points: game.points,
    }),

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, luck }) => {
        const { sky, sparks, round } = view;
        if (!sky || view.endedAt !== null || sparks.some((spark) => spark.slot === slot)) return null;
        const clickAt = sky.at + 700 + 3600 * luck(`wait ${round}`);
        if (now < clickAt - 500) return null;
        const { gone } = burn(sky, sparks, now);
        const lit = sky.lanterns.map((_, lantern) => ({ lantern, ...lanternAt(sky, lantern, now + 250) })).filter(({ lantern }) => !gone.has(lantern));
        const crowds = lit.map(({ lantern, x, y }) => {
            const crowd = lit.filter((other) => Math.hypot(other.x - x, other.y - y) < burstRadius * 1.5);
            return { crowd, worth: crowd.length + 3 * luck(`${round} ${lantern}`) };
        });
        if (!crowds.length) return null;
        const { crowd } = crowds.reduce((best, each) => (each.worth > best.worth ? each : best));
        const middleOf = (read: (spot: Point) => number) => crowd.reduce((sum, spot) => sum + read(spot), 0) / crowd.length;
        return { x: middleOf((spot) => spot.x), y: middleOf((spot) => spot.y), click: now >= clickAt };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const { sky, endedAt, counts } = view;
        const sparks = sparksOn(view, page);
        const fire = sky && now >= sky.at - riseFor ? fireOn(sky, sparks, now) : null;
        const blazes = blazesOf(fire, now);
        const isFeast = river.layer(context, "chainReaction", "feast", layFeast, undefined, true);
        if (isFeast) drawFeastLife(context, now, blazes);
        else {
            drawHarbour(context, now);
            for (const { x, y, age, colour, strength } of blazes) drawShine(context, colour, x, y, radiusAt(age) * 0.9, 0.4 * strength, now);
        }
        const base = context.globalAlpha;
        const spot = you === undefined ? undefined : page.positions?.[you];
        const aiming = spot && endedAt === null && view.points[you!] !== undefined && !sparks.some((spark) => spark.slot === you) ? aimed(spot) : null;
        if (sky && fire) {
            const left = endedAt === null || view.round === rounds ? 1 : ease((endedAt + revealFor - lead - now) / fadeFor);
            const settled = endedAt === null ? 0 : ease((now - endedAt) / fadeFor);
            const risen = ease((now - sky.at + riseFor) / riseFor);
            context.globalAlpha = base * left;
            for (const burst of fire.bursts) drawSmoke(context, burst, now);
            drawChains(context, fire, page, settled);
            context.globalAlpha = base * left * risen * (1 - (1 - alphas.faded) * settled);
            const paper = fadeDown(context, -17, 15, terrain.lava, colours.warning);
            for (let lantern = 0; lantern < sky.lanterns.length; lantern++) {
                if (fire.gone.has(lantern)) continue;
                const { x, y } = lanternAt(sky, lantern, now);
                const high = waterline + (y - waterline) * risen;
                if (!isFeast) drawShine(context, colours.warning, x, high, 12, 0.14, now);
                drawLantern(context, paper, { x, y: high }, lantern, now, aiming ? smooth(burstRadius + lanternRadius + 7, burstRadius + lanternRadius - 7, Math.hypot(aiming.x - x, aiming.y - high)) : 0);
            }
            context.globalAlpha = base * left;
            for (const burst of fire.bursts) drawBurst(context, burst, now, burst.slot === you ? 1 : alphas.others);
            for (const { slot, x, y, at, place } of fire.bursts) if (slot === you && place) drawPop(context, String(place), x, y - markers.card - gap, now - at, colours.text);
            if (endedAt !== null) {
                const slots = view.sparks.map((spark) => spark.slot).sort((first, second) => (counts[second] ?? 0) - (counts[first] ?? 0));
                drawResultCards(
                    context,
                    slots.map((slot) => ({ slot, value: countText(counts[slot] ?? 0, "Lantern"), scored: Boolean(counts[slot]), since: endedAt })),
                    page,
                );
                context.globalAlpha = base * left * settled;
                if (!slots.length) drawNotice(context, { text: "Nobody lit a firework", soft: true, top: cardsTop });
            }
            context.globalAlpha = base;
        }
        drawRound(context, Math.max(view.round, 1), rounds);
        if (you === undefined || !spot) return;
        const ready = aiming && sky ? alphas.faded + (1 - alphas.faded) * ease((now - sky.at) / fadeFor) : alphas.faded;
        if (aiming) {
            const { colour } = lookOf(you);
            context.globalAlpha = base * ready;
            drawZone(context, aiming.x, aiming.y, burstRadius, alpha(colour, alphas.soft), alpha(colour, 0.08), strokes.thin);
            context.globalAlpha = base;
        }
        const at = aiming ?? spot;
        drawMarkers(context, [{ slot: you, x: at.x, y: at.y, size: pointerSize, alpha: ready }]);
    },

    scoreOf: (view, slot) => String((view.points[slot] ?? 0) + (view.endedAt === null ? (view.counts[slot] ?? 0) : 0)),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Lantern"),

    award: (game) => ({
        title: "Pyromaniac",
        lines: ["One match was plenty", "The whole sky was in on it"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] >= chainLeast).map((slot) => ({ slot, value: game.longest[slot], text: `${game.longest[slot]} in One Chain` })),
    }),
} satisfies MiniGame<ChainReactionGame, ChainReactionView>;

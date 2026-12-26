import type { DrawPage, MiniGame, MiniGameState, Random, BySlot } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, pick, seeded } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { block, cloud, disc, fadeDown, line, moon, shadow, shape, stars, vignette, flood } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawCross, drawLayer, drawText, ease, edge, fadeFor, fitText, gap, glideOf, hudHeight, markers, namedPills, radii, sizes, strokes, terrain, textWidth } from "../Theme.ts";
import { grace, zeros, allHidden, inRounds } from "../Rounds.ts";
import { drawBurst } from "../Toon.ts";
import type { Storey } from "../Toy/Places/TowerStack.ts";
import { drawCarrier, drawFloors, drawFooting, drawHaze, drawLobby, drawManhattan, drawSettling, keepTowers } from "../Toy/Places/TowerStack.ts";

type Block = [centre: number, width: number];

interface Slide {
    spawnAt: number;
    width: number;
    height: number;
}

interface Drop {
    kind: "perfect" | "cut" | "miss";
    centre: number;
    width: number;
    at: number;
    cut?: { centre: number; width: number };
}

interface Tower {
    blocks: Block[];
    height: number;
    slide: Slide | null;
    drop: Drop | null;
}

export interface Lane {
    left: number;
    width: number;
}

interface Site {
    share: number;
    swings: boolean;
}

export interface TowerStackGame extends MiniGameState {
    goAt: number;
    endsAt: number;
    order: number[];
    site: Site;
    towers: { [slot: number]: Tower };
    perfects: BySlot;
}

interface TowerStackView {
    endsAt: number;
    order: number[];
    site: Site;
    towers: { [slot: number]: Tower };
}

export const rounds = 3;
export const length = 35000;

export const armFor = 150;
export const nextAfter = 250;
const perfectWithin = 5;
export const narrowest = 6;

const slowestSweep = 900;
const sweepStep = 24;
const fastestSweep = 420;

export const laneMost = 300;
const shares = [0.3, 0.37, 0.45, 0.53, 0.62];
const swingSlower = 1.4;
const baseTop = 940;
const blockHeight = 30;
export const keptBlocks = 16;

const visibleMost = 14;
const baseBottom = baseTop + blockHeight;
const laneTop = hudHeight + gap;
const nameY = 992;
const laneBottom = nameY + markers.small + 2;
const windowEvery = 18;
const dustFor = 420;
const perfectFlash = 300;
const fallFor = 400;
const fallBy = 200;

export const fallenFor = 1200;

const holdFor = 1000;
export const laneOf = (count: number, index: number): Lane => {
    const width = Math.min(laneMost, (boardWidth - edge * 2 - gap * (count - 1)) / count);
    return { left: (boardWidth - (count * width + (count - 1) * gap)) / 2 + index * (width + gap), width };
};

export const baseOf = (lane: Lane, { share }: Site): Block => [Math.round(lane.left + lane.width / 2), Math.round(lane.width * share)];

export const sweepFor = (height: number): number => Math.max(fastestSweep, slowestSweep - sweepStep * height);

export const blockAt = ({ spawnAt, height, width }: Slide, lane: Lane, { swings }: Site, now: number): number => {
    const travelled = Math.max(0, now - spawnAt) / sweepFor(height) / (swings ? swingSlower : 1);
    const glide = 1 - Math.abs((travelled % 2) - 1);
    const share = swings ? (1 - Math.cos(Math.PI * glide)) / 2 : glide;
    const span = lane.width - width;
    return lane.left + width / 2 + span * (height % 2 === 0 ? share : 1 - share);
};

const scrollOf = (height: number) => Math.max(0, height - visibleMost) * blockHeight;

const beamTop = laneTop + 10;
const beamBottom = beamTop + 24;

const paintSkyline = (context: Paint, random: Random, colour: string, foot: number, low: number, high: number, lights: number) => {
    for (let x = -30; x < boardWidth; ) {
        const [width, height] = [between(random, 62, 150), between(random, low, high)];
        const top = foot - height;
        block(context, colour, x, top, width, height, 0);
        const roof = random();
        if (roof < 0.2) shape(context, colour, [[x, top + 1], [x + width / 2, top - width * 0.4], [x + width, top + 1]]);
        else if (roof < 0.45) block(context, colour, x + width * 0.2, top - 22, width * 0.6, 24, 0);
        else if (roof < 0.65) line(context, colour, strokes.thin, [[x + width / 2, top], [x + width / 2, top - 52]]);
        else if (roof < 0.8) {
            for (const leg of [0.3, 0.7]) line(context, colour, strokes.thin, [[x + width * leg, top], [x + width * leg, top - 18]]);
            block(context, colour, x + width * 0.24, top - 42, width * 0.52, 26, 4);
        }
        for (let windowY = top + 14; windowY < foot - 12; windowY += 17) for (let windowX = x + 9; windowX < x + width - 12; windowX += 14) if (random() < lights) block(context, alpha(colours.warning, between(random, 0.16, 0.42)), windowX, windowY, 6, 8, 0);
        x += width + between(random, -6, 10);
    }
};

const paintCity = (context: Paint) => {
    const random = seeded(33);
    flood(context, terrain.water);
    flood(context, fadeDown(context, 0, baseTop, alpha(colours.chrome, 0.78), alpha(colours.chrome, 0.4), alpha(terrain.slate, 0.5)));
    stars(context, 41, 0, 0, boardWidth, 560, 200);
    moon(context, 1510, 270, 58);
    paintSkyline(context, random, terrain.snow, baseBottom, 230, 450, 0.05);
    context.fillStyle = fadeDown(context, 560, baseBottom, alpha(terrain.slate, 0), alpha(terrain.slate, 0.32));
    context.fillRect(0, 560, boardWidth, baseBottom - 560);
    paintSkyline(context, random, terrain.shade, baseBottom, 130, 320, 0.12);
    context.fillStyle = fadeDown(context, 720, baseBottom, alpha(terrain.slate, 0), alpha(terrain.slate, 0.26));
    context.fillRect(0, 720, boardWidth, baseBottom - 720);
    paintSkyline(context, random, colours.page, baseBottom, 50, 150, 0.16);
    context.fillStyle = alpha(terrain.water, 0.24);
    context.fillRect(0, 0, boardWidth, baseBottom);
    context.fillStyle = fadeDown(context, baseTop + 14, boardHeight, terrain.timber, terrain.shade);
    context.fillRect(0, baseTop + 14, boardWidth, boardHeight);
    context.fillStyle = alpha(colours.chrome, 0.4);
    context.fillRect(0, baseTop + 14, boardWidth, boardHeight);
    for (let x = 0; x < boardWidth; x += 96) {
        block(context, terrain.crag, x + 8, baseTop - 12, 5, 34, 1);
        block(context, terrain.plaster, x, baseTop - 6, 92, 11, 1);
        for (let stripe = 0; stripe < 4; stripe++) shape(context, terrain.tile, [[x + 4 + stripe * 24, baseTop + 5], [x + 14 + stripe * 24, baseTop - 6], [x + 25 + stripe * 24, baseTop - 6], [x + 15 + stripe * 24, baseTop + 5]]);
        block(context, alpha(colours.chrome, 0.42), x, baseTop - 12, 96, 34, 0);
    }
    for (let stone = 0; stone < 120; stone++) disc(context, random() < 0.5 ? terrain.shadow : colours.line, random() * boardWidth, between(random, baseTop + 24, boardHeight), between(random, 3, 12), 2.5);
    vignette(context, 0.3);
};

const paintCrane = (context: Paint, count: number, site: Site) => {
    const [first, last] = [laneOf(count, 0), laneOf(count, count - 1)];
    const [left, right] = [first.left - 27, last.left + last.width + 27];
    for (const x of [left, right]) {
        shadow(context, x, baseBottom + 4, 34);
        for (const side of [-12, 8]) block(context, terrain.gold, x + side, beamTop, 4, baseBottom + 4 - beamTop, 0);
        for (let y = beamBottom; y < baseBottom - 20; y += 26) line(context, terrain.gold, strokes.hair, [[x - 10, y + (Math.round((y - beamBottom) / 26) % 2 ? 26 : 0)], [x + 10, y + (Math.round((y - beamBottom) / 26) % 2 ? 0 : 26)]]);
        block(context, terrain.crag, x - 24, baseBottom - 8, 48, 14, 2);
    }
    for (const y of [beamTop, beamBottom - 4]) block(context, terrain.gold, left - 24, y, right - left + 48, 4, 0);
    for (let x = left - 24; x < right + 10; x += 24) {
        line(context, terrain.gold, strokes.hair, [[x, beamBottom - 2], [x + 12, beamTop + 2]]);
        line(context, terrain.gold, strokes.hair, [[x + 12, beamTop + 2], [x + 24, beamBottom - 2]]);
    }
    context.fillStyle = alpha(colours.chrome, 0.3);
    context.fillRect(left - 24, beamTop, right - left + 48, beamBottom - beamTop);
    for (const x of [left, right]) context.fillRect(x - 12, beamBottom, 24, baseBottom - beamBottom - 8);
    for (let index = 0; index < count; index++) {
        const [centre, width] = baseOf(laneOf(count, index), site);
        disc(context, terrain.shadow, centre + 6, baseBottom + 2, width * 0.66, 11);
        block(context, terrain.crag, centre - width / 2 - 10, baseBottom - 4, width + 20, 11, 2);
    }
};

const drawStoreys = (context: Paint, storeys: readonly Storey[], wall: string, glass: string, lit: boolean) => {
    const boxes = (colour: string, down: number, high: number) => {
        context.fillStyle = colour;
        context.beginPath();
        for (const { centre, width, top } of storeys) context.roundRect(centre - width / 2, top + down, width, high, Math.min(high / 2, 5));
        context.fill();
    };
    boxes(wall, 0, blockHeight);
    for (const bright of [true, false]) {
        context.beginPath();
        for (const { centre, width, top, level } of storeys) {
            const count = Math.floor((width - 6) / windowEvery);
            for (let window = 0; window < count; window++) if ((lit && (level * 5 + window * 3) % 7 > 1) === bright) context.roundRect(centre + (window - (count - 1) / 2) * windowEvery - 5.5, top + 10, 11, 13, 3.5);
        }
        context.fillStyle = bright ? glass : alpha(colours.chrome, 0.5);
        context.fill();
    }
    boxes("rgba(0, 0, 0, 0.28)", blockHeight - 3, 3);
    boxes("rgba(255, 255, 255, 0.34)", 0, 4);
};

const drawHoist = (context: Paint, pivot: number, x: number, top: number, width: number, isBuilt: boolean, isLoaded: boolean) => {
    const hook = top - Math.min(30, 12 + width / 6);
    line(context, terrain.drift, strokes.hair, [[pivot, beamBottom + 6], [x, hook]]);
    if (isLoaded) for (const side of [-1, 1]) line(context, terrain.drift, strokes.hair, [[x + side * (width / 2 - 3), top], [x, hook]]);
    if (isBuilt && drawCarrier(context, pivot, x, hook)) return;
    block(context, terrain.crag, pivot - 15, beamBottom - 2, 30, 9, 3);
    for (const side of [-9, 9]) disc(context, terrain.rock, pivot + side, beamBottom, 4);
    disc(context, terrain.gold, x, hook, 5);
};

const drawDust = (context: Paint, centre: number, width: number, y: number, age: number, isBuilt: boolean) => {
    const share = age / dustFor;
    if (share < 0 || share >= 1) return;
    if (isBuilt) for (const side of [-1, 1]) for (let puff = 0; puff < 3; puff++) drawSettling(context, puff + (side > 0 ? 2 : 0), centre + side * (width / 2 + (6 + puff * 11) * ease(share)), y - puff * 5 * share, 0.12 + (0.32 - puff * 0.06) * ease(share), 0.8 * (1 - share));
    else for (const side of [-1, 1]) for (let puff = 0; puff < 3; puff++) disc(context, alpha(terrain.capShade, 0.4 * (1 - share)), centre + side * (width / 2 + (6 + puff * 11) * ease(share)), y - puff * 5 * share, 3 + (9 - puff * 2) * ease(share), 2 + (6 - puff) * ease(share));
};

const drawTower = (context: Paint, tower: Tower, lane: Lane, site: Site, slot: number, page: DrawPage, isBuilt: boolean) => {
    const mine = slot === page.you;
    const colour = lookOf(slot).colour;
    const now = page.now;
    const drop = tower.drop;
    const target = scrollOf(tower.height);
    const before = drop && drop.kind !== "miss" ? scrollOf(tower.height - 1) : target;
    const scroll = before + (target - before) * ease(drop ? (now - drop.at) / fadeFor : 1);
    const topOf = (height: number) => baseTop - height * blockHeight + scroll;
    const slideAlpha = mine ? 1 : alphas.others;
    const [baseCentre, baseWidth] = baseOf(lane, site);
    const glass = `color-mix(in srgb, ${colour} 55%, #ffffff)`;
    const floors = (storeys: readonly Storey[], wall: string, isLit: boolean) => {
        if (!isBuilt || !drawFloors(context, storeys, colour, isLit)) drawStoreys(context, storeys, wall, glass, isLit);
    };
    const wisp = (tone: string, share: number, x: number, y: number, size: number) => (isBuilt ? drawHaze(context, x, y - 20 * size, 2.4 * size, share) : cloud(context, alpha(tone, share), x, y, size));
    if (isBuilt && scroll < blockHeight) drawFooting(context, baseCentre, baseWidth, (tower.height + 1) * blockHeight);
    const grown = tower.height - 1 + ease(drop ? (now - drop.at) / fadeFor : 1);
    if (isBuilt) for (let height = 16 + ((slot * 5) % 8); height < grown; height += 8) wisp(terrain.drift, 0.4 * Math.min(1, (grown - height) / 2, Math.max(0, (baseBottom - 40 - topOf(height)) / 90)), lane.left + lane.width * (0.36 + ((height * 7 + slot * 3) % 10) / 32) + Math.sin(now / 2600 + height + slot) * 9, topOf(height), (lane.width / 300) * (0.8 + (height % 3) * 0.2));
    context.save();
    context.beginPath();
    context.rect(lane.left - gap / 2, hudHeight, lane.width + gap, baseBottom - hudHeight);
    context.clip();
    if (!isBuilt) for (let height = 16 + ((slot * 5) % 8); height < tower.height + 18; height += 8) wisp(terrain.drift, 0.17, lane.left + lane.width * (0.36 + ((height * 7 + slot * 3) % 10) / 32) + Math.sin(now / 2600 + height + slot) * 9, topOf(height), (lane.width / 300) * (0.8 + (height % 3) * 0.2));
    const ground = topOf(0);
    if (ground < baseBottom && !(isBuilt && drawLobby(context, baseCentre, ground, baseWidth))) {
        block(context, terrain.crag, baseCentre - baseWidth / 2, ground, baseWidth, blockHeight, 0);
        block(context, alpha("#ffffff", alphas.tint), baseCentre - baseWidth / 2, ground, baseWidth, 4, 0);
        block(context, terrain.shade, baseCentre - 8, ground + 9, 16, blockHeight - 9, 0);
        for (const side of [-1, 1]) block(context, alpha(colours.warning, alphas.soft), baseCentre + side * baseWidth * 0.29 - baseWidth * 0.12, ground + 10, baseWidth * 0.24, 13, 1);
    }
    const first = tower.height - tower.blocks.length + 1;
    const lit = glideOf(`tower ${slot}`, tower.slide !== null, now, fadeFor * 2);
    for (const [isLit, share] of [[true, Number(lit > 0)], [false, 1 - lit]] as const) {
        if (!share) continue;
        context.globalAlpha = share;
        floors(tower.blocks.map(([centre, width], index) => ({ centre, width, top: topOf(first + index), level: first + index })), alpha(colour, alphas.soft), isLit);
    }
    context.globalAlpha = 1;
    if (drop && drop.kind !== "miss") {
        const age = now - drop.at;
        drawDust(context, drop.centre, drop.width, topOf(tower.height) + blockHeight, age, isBuilt);
        const flash = drop.kind === "perfect" ? age / perfectFlash : -1;
        if (flash >= 0 && flash < 1) block(context, alpha("#ffffff", 0.7 * (1 - ease(flash))), drop.centre - drop.width / 2, topOf(tower.height), drop.width, blockHeight, 5);
    }
    const free = drop ? (now - drop.at) / nextAfter : 1;
    if (drop && free >= 0 && free < 1) {
        const { centre, width, cut = { centre, width: 0 } } = drop;
        const hung = (centre * width + cut.centre * cut.width) / (width + cut.width);
        context.globalAlpha = slideAlpha * (1 - ease(free));
        drawHoist(context, site.swings ? baseCentre : hung, hung, topOf(drop.kind === "miss" ? tower.height + 1 : tower.height) - 36 * ease(free), width + cut.width, isBuilt, false);
        context.globalAlpha = 1;
    }
    const falling = drop?.kind === "cut" ? drop.cut : drop?.kind === "miss" ? drop : undefined;
    const fall = drop && falling ? (now - drop.at) / fallFor : -1;
    if (drop && falling && fall >= 0 && fall < 1) {
        const top = topOf(drop.kind === "miss" ? tower.height + 1 : tower.height) + fallBy * fall * fall;
        context.save();
        context.globalAlpha = slideAlpha * Math.min(1, 2.4 * (1 - fall));
        context.translate(falling.centre, top + blockHeight / 2);
        context.rotate(Math.sign(falling.centre - drop.centre || 1) * fall * 0.7);
        floors([{ centre: 0, width: falling.width, top: -blockHeight / 2, level: tower.height }], colour, true);
        context.restore();
    }
    const slide = tower.slide;
    const clickedAt = page.clickedAt;
    if (!slide) {
        context.globalAlpha = ease((now - drop!.at - fallFor) / fadeFor);
        drawText(context, "Fell", baseCentre, topOf(tower.height + 1) - gap, { size: sizes.label, weight: 700, align: "center" });
    } else if (now >= slide.spawnAt) {
        const heldAt = mine && clickedAt !== undefined && clickedAt >= slide.spawnAt + armFor && clickedAt > (drop?.at ?? -Infinity) && now - clickedAt < holdFor ? clickedAt : now;
        context.globalAlpha = slideAlpha * ease((now - slide.spawnAt) / fadeFor);
        const centre = blockAt(slide, lane, site, heldAt);
        const top = topOf(slide.height + 1);
        drawHoist(context, site.swings ? baseCentre : centre, centre, top, slide.width, isBuilt, true);
        floors([{ centre, width: slide.width, top, level: slide.height + 1 }], colour, true);
    }
    context.globalAlpha = 1;
    context.restore();
    if (scroll > 0) {
        const thick = ease(scroll / (blockHeight * 3));
        for (const [along, size] of [[0.29, 0.8], [0.71, 0.85], [0.5, 1.1]]) wisp(terrain.slate, 0.8 * thick, lane.left + lane.width * along + Math.sin(now / 2100 + along * 9 + slot) * 6, baseBottom - 8, (lane.width / 300) * size);
    }
    if (drop?.kind === "perfect") drawBurst(context, drop.centre, topOf(tower.height) + blockHeight / 2, 40 + drop.width / 2, colour, (now - drop.at) / dustFor, 8, drop.width * 0.42);
};

export const oneTower = {
    id: "towerStack",
    title: "Tower Stack",
    rules: ["Click to drop a block", "What hangs over is cut off", "A miss puts you out"],
    blurb: "Stack the tallest tower",
    track: "clockwork",
    mouse: "point",

    start: (slots, random, goAt) => {
        const site = { share: pick(random, shares), swings: random() < 0.5 };
        return {
            slots,
            goAt,
            endsAt: goAt + length,
            order: [...slots],
            site,
            towers: Object.fromEntries(slots.map((slot, index) => [slot, { blocks: [], height: 0, slide: { spawnAt: goAt, width: baseOf(laneOf(slots.length, index), site)[1], height: 0 }, drop: null }])),
            perfects: zeros(slots),
        };
    },

    tick: () => {},

    click: (game, slot, message, now, effects) => {
        const tower = game.towers[slot];
        if (!tower?.slide || !isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
        const seen = now - message.lag;
        const slide = tower.slide;
        if (seen < slide.spawnAt + armFor || seen > game.endsAt) return;
        const lane = laneOf(game.order.length, game.order.indexOf(slot));
        const [underCentre, underWidth] = tower.blocks.at(-1) ?? baseOf(lane, game.site);
        const centre = Math.round(blockAt(slide, lane, game.site, seen));
        const low = Math.max(centre - slide.width / 2, underCentre - underWidth / 2);
        const high = Math.min(centre + slide.width / 2, underCentre + underWidth / 2);
        const at = Math.round(now);
        const perfect = Math.abs(centre - underCentre) <= perfectWithin;
        if (!perfect && high - low < narrowest) {
            tower.drop = { kind: "miss", centre, width: slide.width, at };
            tower.slide = null;
            effects.push({ kind: "sound", name: "miss", slot });
            return;
        }
        const landed: Block = perfect ? [underCentre, underWidth] : [(low + high) / 2, high - low];
        const cutEdge = centre > underCentre ? centre + slide.width / 2 : centre - slide.width / 2;
        const cutFrom = centre > underCentre ? high : low;
        tower.drop = perfect ? { kind: "perfect", centre: landed[0], width: landed[1], at } : { kind: "cut", centre: landed[0], width: landed[1], at, cut: { centre: (cutEdge + cutFrom) / 2, width: slide.width - landed[1] } };
        tower.blocks = [...tower.blocks, landed].slice(-keptBlocks);
        tower.height += 1;
        tower.slide = { spawnAt: at + nextAfter, width: landed[1], height: tower.height };
        if (perfect) game.perfects[slot] += 1;
        effects.push({ kind: "sound", name: perfect ? "perfect" : "stack", slot });
    },

    view: (game) => ({ endsAt: game.endsAt, order: game.order, site: game.site, towers: game.towers }),

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, luck }) => {
        const tower = view.towers[slot];
        if (!tower?.slide || now < tower.slide.spawnAt + armFor + luck(`wait ${tower.height}`) * 900) return null;
        const lane = laneOf(view.order.length, view.order.indexOf(slot));
        const [underCentre, underWidth] = tower.blocks.at(-1) ?? baseOf(lane, view.site);
        const off = Math.abs(blockAt(tower.slide, lane, view.site, now) - underCentre);
        const slips = tower.height > 4 && luck(`slip ${tower.height}`) < 0.06;
        return { click: slips ? off > underWidth : off <= 3 + luck(`off ${tower.height}`) * 13 };
    },

    draw: (context, view, page) => {
        const now = page.now;
        const count = view.order.length;
        const lanes = view.order.map((slot, index) => ({ slot, lane: laneOf(count, index), tower: view.towers[slot] }));
        const isBuilt = keepTowers(context, view.order.map((slot) => lookOf(slot).colour), shares.map((share) => baseOf(laneOf(count, 0), { ...view.site, share })[1])) && drawManhattan(context, now, now - view.endsAt + length, lanes.map(({ lane }) => lane));
        if (!isBuilt) drawLayer(context, "towerStack", "city", paintCity, 2.5);
        if (!isBuilt) for (let drift = 0; drift < 5; drift++) cloud(context, alpha(terrain.slate, 0.16), ((drift * 530 + now / (70 + drift * 12)) % (boardWidth + 500)) - 250, 250 + ((drift * 137) % 260), 1.5 + (drift % 3) * 0.5);
        const yours = lanes.find((entry) => entry.slot === page.you);
        if (yours) {
            context.fillStyle = fadeDown(context, laneTop, baseBottom, alpha(colours.accentBlue, 0.06), alpha(colours.accentBlue, 0.28));
            context.beginPath();
            context.roundRect(yours.lane.left, laneTop, yours.lane.width, laneBottom - laneTop, radii.panel);
            context.fill();
        }
        if (!isBuilt) drawLayer(context, "towerStackCrane", `${count} ${view.site.share}`, (layer) => paintCrane(layer, count, view.site), 2.5);
        for (const { slot, lane, tower } of lanes) if (tower) drawTower(context, tower, lane, view.site, slot, page, isBuilt);
        const named = lanes.map(({ slot, lane }) => {
            const name = count <= namedPills ? fitText(context, page.players?.find((player) => player.slot === slot)?.name ?? "", lane.width - gap * 2 - markers.small * 2 - gap / 2, sizes.label, 500) : "";
            const width = markers.small * 2 + (name ? gap / 2 + textWidth(context, name, sizes.label, 500) : 0);
            return { slot, name, left: lane.left + (lane.width - width) / 2 };
        });
        drawMarkers(
            context,
            named.map(({ slot, left }) => ({ slot, x: left + markers.small, y: nameY, size: markers.small })),
        );
        for (const { slot, left } of named) if (view.towers[slot] && !view.towers[slot].slide) drawCross(context, left + markers.small, nameY, markers.small * 1.2);
        for (const { slot, name, left } of named) if (name) drawText(context, name, left + markers.small * 2 + gap / 2, nameY, { size: sizes.label, weight: 500, colour: slot === page.you ? colours.text : colours.textSoft });
    },

    outs: (view) => view.order.filter((slot) => view.towers[slot] && !view.towers[slot].slide),

    scoreOf: (view, slot) => String(view.towers[slot]?.height ?? 0),

    done: (game, now) => {
        if (now >= game.endsAt + grace) return true;
        const standing = game.slots.filter((slot) => game.towers[slot].slide && !game.away?.has(slot));
        const fellAt = Math.max(0, ...game.slots.map((slot) => (game.towers[slot].slide ? 0 : game.towers[slot].drop!.at)));
        if (!fellAt || now < fellAt + fallenFor) return false;
        return !standing.length || (standing.length === 1 && game.slots.every((slot) => slot === standing[0] || game.towers[slot].height < game.towers[standing[0]].height));
    },

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.towers[slot].height })),

    resultOf: (game, slot) => countText(game.towers[slot].height, "Block"),

    award: (game) => ({
        title: "Architect",
        lines: ["Not a pixel out of place", "Measured twice and dropped once"],
        lowest: false,
        entries: game.slots.filter((slot) => game.perfects[slot] > 0).map((slot) => ({ slot, value: game.perfects[slot], text: `${game.perfects[slot]} Perfect` })),
    }),
} satisfies MiniGame<TowerStackGame, TowerStackView>;

export default {
    ...inRounds<TowerStackGame, TowerStackView>(oneTower, rounds, "perfects", (blocks) => countText(blocks, "Block"), (heights, slot) => heights[slot]),
    luckySpots: () => [[420, 290], [880, 290], [1160, 270], [1440, 290], [1780, 290]].map(([x, y]) => ({ x, y })),
};

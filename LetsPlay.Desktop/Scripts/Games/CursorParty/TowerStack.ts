import type { Control, DrawPage, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { block, cloud, disc, fadeDown, line, moon, shadow, shape, stars, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawCross, drawLayer, drawText, ease, edge, fadeFor, fitText, gap, hudHeight, markers, namedPills, radii, sizes, strokes, terrain, textWidth } from "../Theme.ts";

// A Block By Its Centre And Width
export type Block = [centre: number, width: number];

// The Block Sliding Above A Tower, Placed From These Alone
export interface Slide {
    spawnAt: number;
    width: number;
    height: number;
}

// The Last Drop, For The Page's Effects
export interface Drop {
    kind: "perfect" | "cut" | "miss";
    centre: number;
    width: number;
    at: number;
    cut?: { centre: number; width: number };
}

export interface Tower {
    // The Last 16 Stacked, The Base Never Among Them
    blocks: Block[];
    height: number;

    // Null Once A Block Missed The Whole Tower
    slide: Slide | null;
    drop: Drop | null;
}

// A Lane's Left Side And Width On The Board
export interface Lane {
    left: number;
    width: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface TowerStackGame extends MiniGameState {
    goAt: number;
    endsAt: number;

    // Every Lane From The Start, A Leaver Moves Nothing
    order: number[];
    towers: { [slot: number]: Tower };
    perfects: BySlot;
}

export interface TowerStackView {
    endsAt: number;
    order: number[];
    towers: { [slot: number]: Tower };
}

export const length = 40000;

// Clicks Seen Before The End Count, 150 Ms Later
export const grace = 150;

// A Click Sooner Than This After The Spawn Is Nothing
export const armFor = 150;
export const nextAfter = 250;
export const perfectWithin = 5;
export const narrowest = 6;

// 900 Ms A Sweep, 24 Less A Block, 420 Least
export const slowestSweep = 900;
export const sweepStep = 24;
export const fastestSweep = 420;

// Lanes 300 Px At Most, The Base 45% Of One
export const laneMost = 300;
export const baseShare = 0.45;
export const baseTop = 940;
export const blockHeight = 30;
export const keptBlocks = 16;

// Past 14 Blocks A Lane Scrolls, Its Top In Sight
export const visibleMost = 14;
const baseBottom = baseTop + blockHeight;
const laneTop = hudHeight + gap;
const nameY = 992;
const laneBottom = nameY + markers.small + 2;
const windowEvery = 18;
const dustFor = 420;
const perfectFlash = 300;
const fallFor = 400;
const fallBy = 200;

// Everyone Fell, The Last Miss Still In Sight
export const fallenFor = 1200;

// Your Click Holds Your Block This Long At Most
const holdFor = 1000;
const pointer: Control = { mode: "point" };

export const laneOf = (count: number, index: number): Lane => {
    const width = Math.min(laneMost, (boardWidth - edge * 2 - gap * (count - 1)) / count);
    return { left: (boardWidth - (count * width + (count - 1) * gap)) / 2 + index * (width + gap), width };
};

export const baseOf = (lane: Lane): Block => [Math.round(lane.left + lane.width / 2), Math.round(lane.width * baseShare)];

export const sweepFor = (height: number): number => Math.max(fastestSweep, slowestSweep - sweepStep * height);

// A Triangle Wave In The Lane, Left First When Even
export const blockAt = (spawnAt: number, height: number, width: number, lane: Lane, now: number): number => {
    const travelled = Math.max(0, now - spawnAt) / sweepFor(height);
    const share = 1 - Math.abs((travelled % 2) - 1);
    const span = lane.width - width;
    return lane.left + width / 2 + span * (height % 2 === 0 ? share : 1 - share);
};

const scrollOf = (height: number) => Math.max(0, height - visibleMost) * blockHeight;

// The Crane's Beam Over Every Lane
const beamTop = laneTop + 10;
const beamBottom = beamTop + 24;

// Towers Far Off, A Few Windows Still Lit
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

// The Night City And The Site, All That Stands Still
const paintCity = (context: Paint) => {
    const random = seeded(33);
    context.fillStyle = terrain.water;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.fillStyle = fadeDown(context, 0, baseTop, alpha(colours.chrome, 0.78), alpha(colours.chrome, 0.4), alpha(terrain.slate, 0.5));
    context.fillRect(0, 0, boardWidth, boardHeight);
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
    // The Site: Trodden Earth Behind A Striped Fence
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

// The Crane Over Every Lane, A Footing Under Each Tower
const paintCrane = (context: Paint, count: number) => {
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
    // Night On The Steel, So It Stays Behind The Blocks
    context.fillStyle = alpha(colours.chrome, 0.3);
    context.fillRect(left - 24, beamTop, right - left + 48, beamBottom - beamTop);
    for (const x of [left, right]) context.fillRect(x - 12, beamBottom, 24, baseBottom - beamBottom - 8);
    for (let index = 0; index < count; index++) {
        const [centre, width] = baseOf(laneOf(count, index));
        disc(context, terrain.shadow, centre + 6, baseBottom + 2, width * 0.66, 11);
        block(context, terrain.crag, centre - width / 2 - 10, baseBottom - 4, width + 20, 11, 2);
    }
};

// Storeys By Their Exact Walls, Lit While The Tower Grows
const drawStoreys = (context: Paint, storeys: readonly { centre: number; width: number; top: number; level: number }[], wall: string, glass: string, lit: boolean) => {
    const boxes = (colour: string, down: number, high: number) => {
        context.fillStyle = colour;
        context.beginPath();
        for (const { centre, width, top } of storeys) context.rect(centre - width / 2, top + down, width, high);
        context.fill();
    };
    boxes(terrain.shade, 0, blockHeight);
    boxes(wall, 0, blockHeight);
    for (const bright of [true, false]) {
        context.beginPath();
        for (const { centre, width, top, level } of storeys) {
            const count = Math.floor((width - 6) / windowEvery);
            for (let window = 0; window < count; window++) if ((lit && (level * 5 + window * 3) % 7 > 1) === bright) context.rect(centre + (window - (count - 1) / 2) * windowEvery - 5.5, top + 10, 11, 13);
        }
        context.fillStyle = bright ? glass : alpha(colours.chrome, 0.5);
        context.fill();
    }
    boxes("rgba(0, 0, 0, 0.28)", blockHeight - 3, 3);
    boxes("rgba(255, 255, 255, 0.34)", 0, 4);
};

// A Trolley On The Beam, Its Cable To The Block
const drawHoist = (context: Paint, x: number, top: number, width: number) => {
    block(context, terrain.crag, x - 15, beamBottom - 2, 30, 9, 3);
    for (const side of [-9, 9]) disc(context, terrain.rock, x + side, beamBottom, 4);
    const hook = top - Math.min(30, 12 + width / 6);
    line(context, terrain.drift, strokes.hair, [[x, beamBottom + 6], [x, hook]]);
    line(context, terrain.drift, strokes.hair, [[x - width / 2 + 3, top], [x, hook]]);
    line(context, terrain.drift, strokes.hair, [[x + width / 2 - 3, top], [x, hook]]);
    disc(context, terrain.gold, x, hook, 5);
};

// Dust Puffs Out On Both Sides As A Block Lands
const drawDust = (context: Paint, centre: number, width: number, y: number, age: number) => {
    const share = age / dustFor;
    if (share < 0 || share >= 1) return;
    for (const side of [-1, 1]) for (let puff = 0; puff < 3; puff++) disc(context, alpha(terrain.capShade, 0.4 * (1 - share)), centre + side * (width / 2 + (6 + puff * 11) * ease(share)), y - puff * 5 * share, 3 + (9 - puff * 2) * ease(share), 2 + (6 - puff) * ease(share));
};

// Each Tower In Its Player's Colour, Its Sliding Block Solid
const drawTower = (context: Paint, tower: Tower, lane: Lane, slot: number, page: DrawPage) => {
    const mine = slot === page.you;
    const colour = lookOf(slot).colour;
    const now = page.now;
    const drop = tower.drop;
    // Scrolls A Block As It Lands, Easing Over 150 Ms
    const target = scrollOf(tower.height);
    const before = drop && drop.kind !== "miss" ? scrollOf(tower.height - 1) : target;
    const scroll = before + (target - before) * ease(drop ? (now - drop.at) / fadeFor : 1);
    const topOf = (height: number) => baseTop - height * blockHeight + scroll;
    const slideAlpha = mine ? 1 : alphas.others;
    const [baseCentre, baseWidth] = baseOf(lane);
    context.save();
    context.beginPath();
    context.rect(lane.left - gap / 2, hudHeight, lane.width + gap, baseBottom - hudHeight);
    context.clip();
    // Clouds Hang At Set Heights, Sinking Past A Climbing Tower
    for (let height = 16 + ((slot * 5) % 8); height < tower.height + 18; height += 8) cloud(context, alpha(terrain.drift, 0.17), lane.left + lane.width * (0.36 + ((height * 7 + slot * 3) % 10) / 32) + Math.sin(now / 2600 + height + slot) * 9, topOf(height), (lane.width / 300) * (0.8 + (height % 3) * 0.2));
    // The Ground Floor, Its Door Between Two Shop Windows
    const ground = topOf(0);
    if (ground < baseBottom) {
        block(context, terrain.crag, baseCentre - baseWidth / 2, ground, baseWidth, blockHeight, 0);
        block(context, alpha("#ffffff", alphas.tint), baseCentre - baseWidth / 2, ground, baseWidth, 4, 0);
        block(context, terrain.shade, baseCentre - 8, ground + 9, 16, blockHeight - 9, 0);
        for (const side of [-1, 1]) block(context, alpha(colours.warning, alphas.soft), baseCentre + side * baseWidth * 0.29 - baseWidth * 0.12, ground + 10, baseWidth * 0.24, 13, 1);
    }
    const first = tower.height - tower.blocks.length + 1;
    const glass = `color-mix(in srgb, ${colour} 55%, #ffffff)`;
    drawStoreys(
        context,
        tower.blocks.map(([centre, width], index) => ({ centre, width, top: topOf(first + index), level: first + index })),
        alpha(colour, alphas.soft),
        glass,
        tower.slide !== null,
    );
    // Past The Ground It Rises Out Of The Clouds
    if (scroll > 0) {
        const thick = ease(scroll / (blockHeight * 3));
        for (const [along, size] of [[0.29, 0.8], [0.71, 0.85], [0.5, 1.1]]) cloud(context, alpha(terrain.slate, 0.8 * thick), lane.left + lane.width * along + Math.sin(now / 2100 + along * 9 + slot) * 6, baseBottom + 5, (lane.width / 300) * size);
    }
    if (drop && drop.kind !== "miss") {
        const age = now - drop.at;
        drawDust(context, drop.centre, drop.width, topOf(tower.height) + blockHeight, age);
        // A Perfect Flashes White, Sparks Rising Off Its Corners
        const flash = drop.kind === "perfect" ? age / perfectFlash : -1;
        if (flash >= 0 && flash < 1) {
            const top = topOf(tower.height);
            block(context, alpha("#ffffff", 0.85 * (1 - ease(flash))), drop.centre - drop.width / 2, top, drop.width, blockHeight, 0);
            for (let spark = 0; spark < 6; spark++) disc(context, alpha("#ffffff", 1 - flash), drop.centre + (spark / 5 - 0.5) * (drop.width + 24), top - (14 + (spark % 3) * 12) * ease(flash), 3 * (1 - flash));
        }
    }
    // The Cut Piece Or A Missed Block Tumbles Away
    const falling = drop?.kind === "cut" ? drop.cut : drop?.kind === "miss" ? drop : undefined;
    const fall = drop && falling ? (now - drop.at) / fallFor : -1;
    if (drop && falling && fall >= 0 && fall < 1) {
        const top = topOf(drop.kind === "miss" ? tower.height + 1 : tower.height) + fallBy * fall * fall;
        context.save();
        context.globalAlpha = slideAlpha * (1 - ease(fall));
        context.translate(falling.centre, top + blockHeight / 2);
        context.rotate(Math.sign(falling.centre - drop.centre || 1) * fall * 0.7);
        drawStoreys(context, [{ centre: 0, width: falling.width, top: -blockHeight / 2, level: tower.height }], colour, glass, true);
        context.restore();
    }
    // Your Click Holds Your Block Until The View Answers
    const slide = tower.slide;
    const clickedAt = page.clickedAt;
    if (!slide) {
        context.globalAlpha = ease((now - drop!.at - fallFor) / fadeFor);
        drawText(context, "Fell", baseCentre, topOf(tower.height + 1) - gap, { size: sizes.label, weight: 700, colour: colours.danger, align: "center" });
        context.globalAlpha = 1;
        context.restore();
        return;
    }
    const heldAt = mine && clickedAt !== undefined && clickedAt >= slide.spawnAt + armFor && clickedAt > (drop?.at ?? -Infinity) && now - clickedAt < holdFor ? clickedAt : now;
    if (now >= slide.spawnAt) {
        context.globalAlpha = slideAlpha * ease((now - slide.spawnAt) / fadeFor);
        const centre = blockAt(slide.spawnAt, slide.height, slide.width, lane, heldAt);
        const top = topOf(slide.height + 1);
        drawHoist(context, centre, top, slide.width);
        drawStoreys(context, [{ centre, width: slide.width, top, level: slide.height + 1 }], colour, glass, true);
    }
    context.globalAlpha = 1;
    context.restore();
};

export default {
    id: "towerStack",
    title: "Tower Stack",
    rule: "Click to drop, the overhang is cut off, miss the tower and you are out",
    blurb: "Stack the tallest tower",
    track: "tense",
    mouse: "point",

    start: (slots, random, goAt) => ({
        slots,
        goAt,
        endsAt: goAt + length,
        order: [...slots],
        towers: Object.fromEntries(slots.map((slot, index) => [slot, { blocks: [], height: 0, slide: { spawnAt: goAt, width: baseOf(laneOf(slots.length, index))[1], height: 0 }, drop: null }])),
        perfects: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    // Every Drop Is Judged As Its Click Arrives
    tick: () => {},

    click: (game, slot, message, now, effects) => {
        const tower = game.towers[slot];
        if (!tower?.slide || !isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
        // Where The Block Was When That Player Clicked
        const seen = now - message.lag;
        const slide = tower.slide;
        if (seen < slide.spawnAt + armFor || seen > game.endsAt) return;
        const lane = laneOf(game.order.length, game.order.indexOf(slot));
        const [underCentre, underWidth] = tower.blocks.at(-1) ?? baseOf(lane);
        const centre = Math.round(blockAt(slide.spawnAt, slide.height, slide.width, lane, seen));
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
        // The Overhang On The Side The Block Was Off
        const cutEdge = centre > underCentre ? centre + slide.width / 2 : centre - slide.width / 2;
        const cutFrom = centre > underCentre ? high : low;
        tower.drop = perfect ? { kind: "perfect", centre: landed[0], width: landed[1], at } : { kind: "cut", centre: landed[0], width: landed[1], at, cut: { centre: (cutEdge + cutFrom) / 2, width: slide.width - landed[1] } };
        tower.blocks = [...tower.blocks, landed].slice(-keptBlocks);
        tower.height += 1;
        tower.slide = { spawnAt: at + nextAfter, width: landed[1], height: tower.height };
        if (perfect) game.perfects[slot] += 1;
        effects.push({ kind: "sound", name: perfect ? "coin" : "tick", slot });
    },

    view: (game) => ({ endsAt: game.endsAt, order: game.order, towers: game.towers }),

    // A Click Anywhere Drops, So No Pointer Shows
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Drops Near Middle, Sometimes Off, Rarely Far Too Late
    bot: (view, { slot, now, luck }) => {
        const tower = view.towers[slot];
        if (!tower?.slide || now < tower.slide.spawnAt + armFor + luck(`wait ${tower.height}`) * 900) return null;
        const lane = laneOf(view.order.length, view.order.indexOf(slot));
        const [underCentre, underWidth] = tower.blocks.at(-1) ?? baseOf(lane);
        const off = Math.abs(blockAt(tower.slide.spawnAt, tower.slide.height, tower.slide.width, lane, now) - underCentre);
        const slips = tower.height > 4 && luck(`slip ${tower.height}`) < 0.06;
        return { click: slips ? off > underWidth : off <= 3 + luck(`off ${tower.height}`) * 13 };
    },

    draw: (context, view, page) => {
        const now = page.now;
        const count = view.order.length;
        const lanes = view.order.map((slot, index) => ({ slot, lane: laneOf(count, index), tower: view.towers[slot] }));
        drawLayer(context, "towerStack", "city", paintCity);
        for (let drift = 0; drift < 5; drift++) cloud(context, alpha(terrain.slate, 0.16), ((drift * 530 + now / (70 + drift * 12)) % (boardWidth + 500)) - 250, 250 + ((drift * 137) % 260), 1.5 + (drift % 3) * 0.5);
        // Your Lane In A Floodlight From The Ground
        const yours = lanes.find((entry) => entry.slot === page.you);
        if (yours) {
            context.fillStyle = fadeDown(context, laneTop, baseBottom, alpha(colours.accentBlue, 0.06), alpha(colours.accentBlue, 0.28));
            context.beginPath();
            context.roundRect(yours.lane.left, laneTop, yours.lane.width, laneBottom - laneTop, radii.panel);
            context.fill();
        }
        drawLayer(context, "towerStackCrane", String(count), (layer) => paintCrane(layer, count));
        for (const { slot, lane, tower } of lanes) if (tower) drawTower(context, tower, lane, slot, page);
        // Each Player's Marker Under Their Lane, Named Up To 8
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
        for (const { slot, name, left } of named) if (name) drawText(context, name, left + markers.small * 2 + gap / 2, nameY, { size: sizes.label, weight: 500, colour: slot === page.you ? colours.accent : colours.textSoft });
    },

    outs: (view) => view.order.filter((slot) => view.towers[slot] && !view.towers[slot].slide),

    scoreOf: (view, slot) => String(view.towers[slot]?.height ?? 0),

    // Nobody Left To Stack, Or Last Standing Is Tallest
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
        lines: ["Not a pixel out of place", "Measured twice, dropped once"],
        lowest: false,
        entries: game.slots.filter((slot) => game.perfects[slot] > 0).map((slot) => ({ slot, value: game.perfects[slot], text: `${game.perfects[slot]} Perfect` })),
    }),
} satisfies MiniGame<TowerStackGame, TowerStackView>;

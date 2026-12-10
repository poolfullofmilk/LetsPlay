import type { Control, DrawPage, MiniGame, MiniGameState } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { alpha, alphas, boardWidth, colours, countText, depths, drawShadowOf, drawText, ease, edge, fadeFor, fitText, gap, hudHeight, markers, namedPills, radii, sizes, textWidth } from "../Theme.ts";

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
    slide: Slide;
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
export const missAfter = 800;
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
const lean = 10;
const footHeight = 8;
const perfectFlash = 300;
const fallFor = 400;
const fallBy = 200;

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

const traceTop = (context: CanvasRenderingContext2D, left: number, right: number, top: number) => {
    context.beginPath();
    context.moveTo(left, top);
    context.lineTo(right, top);
    context.lineTo(right + lean, top - lean);
    context.lineTo(left + lean, top - lean);
    context.closePath();
};

// A Box From Above: Front, Lighter Top, Darker Side
const drawBlock = (context: CanvasRenderingContext2D, centre: number, top: number, width: number, colour: string) => {
    const left = centre - width / 2;
    const right = centre + width / 2;
    const paint = () => {
        context.fillStyle = colours.lifted;
        context.fill();
        context.fillStyle = colour;
        context.fill();
    };
    context.beginPath();
    context.rect(left, top, width, blockHeight);
    paint();
    traceTop(context, left, right, top);
    paint();
    context.fillStyle = colours.lineStrong;
    context.fill();
    context.beginPath();
    context.moveTo(right, top);
    context.lineTo(right + lean, top - lean);
    context.lineTo(right + lean, top - lean + blockHeight);
    context.lineTo(right, top + blockHeight);
    context.closePath();
    paint();
    context.fillStyle = alpha(colours.chrome, alphas.faded);
    context.fill();
};

// Each Tower In Its Player's Colour, Its Sliding Block Solid
const drawTower = (context: CanvasRenderingContext2D, tower: Tower, lane: Lane, slot: number, page: DrawPage) => {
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
    context.save();
    context.beginPath();
    context.rect(lane.left - gap / 2, hudHeight, lane.width + gap / 2 + lean, baseBottom - hudHeight);
    context.clip();
    const [baseCentre, baseWidth] = baseOf(lane);
    drawBlock(context, baseCentre, topOf(0), baseWidth, colours.lifted);
    const first = tower.height - tower.blocks.length + 1;
    tower.blocks.forEach(([centre, width], index) => drawBlock(context, centre, topOf(first + index), width, alpha(colour, alphas.soft)));
    // A Perfect Flashes The Top White
    const flash = drop?.kind === "perfect" ? (now - drop.at) / perfectFlash : -1;
    if (drop && flash >= 0 && flash < 1) {
        context.globalAlpha = 1 - ease(flash);
        traceTop(context, drop.centre - drop.width / 2, drop.centre + drop.width / 2, topOf(tower.height));
        context.fillStyle = colours.text;
        context.fill();
    }
    // The Cut Piece Or A Missed Block Falls Away
    const falling = drop?.kind === "cut" ? drop.cut : drop?.kind === "miss" ? drop : undefined;
    const fall = drop && falling ? (now - drop.at) / fallFor : -1;
    if (falling && fall >= 0 && fall < 1) {
        context.globalAlpha = slideAlpha * (1 - ease(fall));
        drawBlock(context, falling.centre, topOf(drop?.kind === "miss" ? tower.height + 1 : tower.height) + fallBy * fall * fall, falling.width, colour);
    }
    // Your Click Holds Your Block Until The View Answers
    const slide = tower.slide;
    const clickedAt = page.clickedAt;
    const heldAt = mine && clickedAt !== undefined && clickedAt >= slide.spawnAt + armFor && clickedAt > (drop?.at ?? -Infinity) && now - clickedAt < holdFor ? clickedAt : now;
    if (now >= slide.spawnAt) {
        context.globalAlpha = slideAlpha * ease((now - slide.spawnAt) / fadeFor);
        drawBlock(context, blockAt(slide.spawnAt, slide.height, slide.width, lane, heldAt), topOf(slide.height + 1), slide.width, colour);
    }
    context.globalAlpha = 1;
    context.restore();
};

export default {
    id: "towerStack",
    title: "Tower Stack",
    rule: "Click to drop the block, what hangs over is cut off",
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
        if (!tower || !isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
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
            tower.slide = { ...slide, spawnAt: at + missAfter };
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

    draw: (context, view, page) => {
        const count = view.order.length;
        const lanes = view.order.map((slot, index) => ({ slot, lane: laneOf(count, index), tower: view.towers[slot] }));
        // Your Lane Tinted
        const yours = lanes.find((entry) => entry.slot === page.you);
        if (yours) {
            context.fillStyle = colours.tonal;
            context.beginPath();
            context.roundRect(yours.lane.left, laneTop, yours.lane.width, laneBottom - laneTop, radii.panel);
            context.fill();
        }
        // One Soft Shadow At Each Tower's Foot, Before Any Block
        drawShadowOf(context, depths.slight, () => {
            for (const { lane } of lanes) {
                const [centre, width] = baseOf(lane);
                context.moveTo(centre + width / 2, baseBottom);
                context.ellipse(centre, baseBottom, width / 2, footHeight, 0, 0, Math.PI * 2);
            }
        });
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
        for (const { slot, name, left } of named) if (name) drawText(context, name, left + markers.small * 2 + gap / 2, nameY, { size: sizes.label, weight: 500, colour: slot === page.you ? colours.accent : colours.textSoft });
    },

    scoreOf: (view, slot) => String(view.towers[slot]?.height ?? 0),

    done: (game, now) => now >= game.endsAt + grace,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.towers[slot].height })),

    resultOf: (game, slot) => countText(game.towers[slot].height, "Block"),

    award: (game) => ({
        title: "Architect",
        lines: ["Not a pixel out of place", "Measured twice, dropped once"],
        lowest: false,
        entries: game.slots.filter((slot) => game.perfects[slot] > 0).map((slot) => ({ slot, value: game.perfects[slot], text: `${game.perfects[slot]} Perfect` })),
    }),
} satisfies MiniGame<TowerStackGame, TowerStackView>;

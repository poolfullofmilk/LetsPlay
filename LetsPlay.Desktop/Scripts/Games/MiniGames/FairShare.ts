import type { DrawPage, Effect, MiniGame, MiniGameState, Point, Random, BySlot } from "../Contract.ts";
import { apart } from "../Geometry.ts";
import { isClick, pointing } from "../Contract.ts";
import { traceSoft } from "../Outline.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, seeded, freshOf } from "../Random.ts";
import { type Paint, type Spot, block, disc, line, nightfall, pool, shade, shape, vignette, flood } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, cardsTop, colours, countText, depths, drawFinds, drawGlow, drawLayer, drawResultCards, drawRound, drawShadowOf, drawText, ease, fadeFor, gap, markers, pointerSize, shownFor, sizes, strokes, terrain, drawShadows, drawPlate } from "../Theme.ts";
import { curveOf, curveSteps } from "./Drawings.ts";
import { pointsOf } from "./QuickDraw.ts";
import { type Knot, treats } from "./Treats.ts";
import { firstAfter, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { drawBakery, keepTreat, showTreat, treatToy } from "../Toy/Places/FairShare.ts";
import { drawPlume, steam } from "../Toy/Smoke.ts";
import { hasToys, layAhead } from "../Toy/Toys.ts";

export interface Cake {
    round: number;
    treat: number;
    turn: number;
    mirrored: boolean;
    pin: Point;
    at: number;
    until: number;
}

export interface Cut {
    angle: number;
    share: number;
}

type Cuts = { [slot: number]: Cut };

export interface FairShareGame extends MiniGameState {
    random: Random;
    round: number;
    cake: Cake | null;
    next: Cake | null;
    cuts: Cuts;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    best: BySlot;
}

interface FairShareView {
    endsAt: number | null;
    round: number;
    cake: Cake | null;
    next: Cake | null;
    done: number[];
    cuts: Cuts | null;
    endedAt: number | null;
    points: BySlot;
}

export const rounds = treats.length;
export const cutFor = 7000;
export const revealFor = 3200;

export const aimLeast = 20;

export const swingLeast = 0.35;
const swingMost = 0.8;

export const slip = Math.PI / 36;
export const slipCosts = 0.01;
const pinClear = 46;
export const middle = { x: boardWidth / 2, y: 490 };
export const reach = 280;

type Lies = Pick<Cake, "round" | "treat" | "turn" | "mirrored">;

const turnsRight = (loop: readonly Point[]) => loop.reduce((sum, { x, y }, index) => sum + x * loop[(index + 1) % loop.length].y - loop[(index + 1) % loop.length].x * y, 0) > 0;
const isInside = (outline: readonly Point[], spot: Point) =>
    outline.reduce((inside, corner, index) => {
        const next = outline[(index + 1) % outline.length];
        return corner.y > spot.y !== next.y > spot.y && spot.x < corner.x + ((next.x - corner.x) * (spot.y - corner.y)) / (next.y - corner.y) ? !inside : inside;
    }, false);

const softened = (knots: readonly Knot[]): Point[] => {
    const curve = curveOf([knots.at(-1)!, ...knots, knots[0], knots[1]]).slice(curveSteps, -curveSteps - 1);
    const corners = knots.map(([, , sharp], index) => {
        const corner = curve[index * curveSteps];
        if (!sharp) return { corner, cut: 0, bend: [corner] };
        const [before, after] = [-1, 1].map((way) => {
            const next = curve.at((index * curveSteps + way * 4) % curve.length)!;
            return { x: (next.x - corner.x) / apart(next, corner), y: (next.y - corner.y) / apart(next, corner) };
        });
        const half = Math.acos(before.x * after.x + before.y * after.y) / 2;
        const cut = Math.min(3.2 / Math.tan(half), 4.5 / Math.max(0.01, 1 / Math.sin(half) - 1) / Math.tan(half), ...[-1, 1].map((way) => 0.45 * apart(corner, curve.at(((index + way) * curveSteps) % curve.length)!)));
        const bend = Array.from({ length: 7 }, (_, step) => {
            const [near, far] = [(1 - step / 6) ** 2 * cut, (step / 6) ** 2 * cut];
            return { x: corner.x + before.x * near + after.x * far, y: corner.y + before.y * near + after.y * far };
        });
        return { corner, cut, bend };
    });
    return corners.flatMap(({ corner, cut, bend }, index) => {
        const next = corners[(index + 1) % corners.length];
        return [...bend, ...curve.slice(index * curveSteps + 1, (index + 1) * curveSteps).filter((spot) => apart(spot, corner) > cut && apart(spot, next.corner) > next.cut)];
    });
};

const shapes = treats.map((pair) =>
    pair.map(({ knots, more = [] }) => {
        const [first, ...others] = [knots, ...more].map(softened);
        const loops = [first, ...others.map((loop) => ((turnsRight(loop) === turnsRight(first)) === isInside(first, loop[0]) ? loop.toReversed() : loop))];
        const [across, down] = [loops.flat().map((spot) => spot.x), loops.flat().map((spot) => spot.y)];
        const heart = { x: (Math.min(...across) + Math.max(...across)) / 2, y: (Math.min(...down) + Math.max(...down)) / 2 };
        return { loops, heart, scale: reach / Math.max(...loops.flat().map((spot) => apart(spot, heart))) };
    }),
);

const loopsOf = ({ round, treat, turn, mirrored }: Lies): Point[][] => {
    const { loops, heart, scale } = shapes[round - 1][treat];
    const angle = (turn * Math.PI) / 180;
    return loops.map((loop) =>
        loop.map((spot) => {
            const [across, down] = [(spot.x - heart.x) * scale * (mirrored ? -1 : 1), (spot.y - heart.y) * scale];
            return { x: middle.x + across * Math.cos(angle) - down * Math.sin(angle), y: middle.y + across * Math.sin(angle) + down * Math.cos(angle) };
        }),
    );
};

export const outlineOf = (lies: Lies): Point[] => {
    const [first, ...others] = loopsOf(lies);
    return [...first, ...others.flatMap((loop) => [first[0], ...loop, loop[0]])];
};

const measure = (corners: readonly Point[]) => {
    let [area, x, y] = [0, 0, 0];
    for (const [index, corner] of corners.entries()) {
        const next = corners[(index + 1) % corners.length];
        const part = (corner.x * next.y - next.x * corner.y) / 2;
        area += part;
        x += ((corner.x + next.x) / 3) * part;
        y += ((corner.y + next.y) / 3) * part;
    }
    return { area: Math.abs(area), x: x / area, y: y / area };
};

const sideOf = (outline: readonly Point[], pin: Point, angle: number): Point[] => {
    const across = (spot: Point) => (spot.y - pin.y) * Math.cos(angle) - (spot.x - pin.x) * Math.sin(angle);
    return outline.flatMap((corner, index) => {
        const next = outline[(index + 1) % outline.length];
        const [here, there] = [across(corner), across(next)];
        const kept = here >= 0 ? [corner] : [];
        if (here >= 0 === there >= 0) return kept;
        const share = here / (here - there);
        return [...kept, { x: corner.x + (next.x - corner.x) * share, y: corner.y + (next.y - corner.y) * share }];
    });
};

export const shareOf = (outline: readonly Point[], pin: Point, angle: number): number => measure(sideOf(outline, pin, angle)).area / measure(outline).area;

export const swingOf = (outline: readonly Point[], pin: Point): number => {
    const shares = Array.from({ length: 36 }, (_, step) => shareOf(outline, pin, (step * Math.PI) / 36));
    return 2 * Math.max(...shares.map((share) => Math.abs(share - 0.5)));
};

export const halvingOf = (outline: readonly Point[], pin: Point): number => {
    let [low, high] = [0, Math.PI];
    const rises = shareOf(outline, pin, 0) < 0.5;
    for (let step = 0; step < 24; step++) {
        const angle = (low + high) / 2;
        if (shareOf(outline, pin, angle) < 0.5 === rises) low = angle;
        else high = angle;
    }
    return low;
};

export const pinOf = (random: Random, outline: readonly Point[]): Point => {
    let best = { ...middle, swing: 0 };
    for (let attempt = 0; attempt < 400 && best.swing < swingLeast; attempt++) {
        const spot = { x: Math.round(middle.x + between(random, -reach, reach)), y: Math.round(middle.y + between(random, -reach, reach)) };
        if (!isInside(outline, spot) || outline.some((corner) => apart(corner, spot) < pinClear)) continue;
        const swing = swingOf(outline, spot);
        if (swing <= best.swing || swing > swingMost) continue;
        if (swing < swingLeast || Math.abs(shareOf(outline, spot, halvingOf(outline, spot) + slip) - 0.5) >= slipCosts) best = { ...spot, swing };
    }
    return { x: best.x, y: best.y };
};

export const missOf = ({ share }: Cut): number => Math.abs(share - 500);
const percentText = (thousandths: number) => `${(thousandths / 10).toFixed(1)}%`;
const missesOf = (cuts: Cuts): BySlot => Object.fromEntries(Object.entries(cuts).map(([slot, cut]) => [slot, missOf(cut)]));

const cakeOf = (random: Random, round: number, at: number, before?: number): Cake => {
    const lies = { round, treat: freshOf(random, treats, round, before), turn: Math.floor(random() * 360), mirrored: random() < 0.5 };
    return { ...lies, pin: pinOf(random, outlineOf(lies)), at, until: at + cutFor };
};

const startRound = (game: FairShareGame, effects: Effect[]) => {
    game.round += 1;
    Object.assign(game, { cake: game.next, next: null, cuts: {}, endedAt: null });
    effects.push({ kind: "sound", name: "ready", at: game.nextAt }, { kind: "note", text: `Started Round ${game.round}` });
};

const settle = (game: FairShareGame, now: number, effects: Effect[]) => {
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + revealFor;
    game.next = game.round < rounds ? cakeOf(game.random, game.round + 1, game.nextAt, game.cake?.treat) : null;
    game.cuts = Object.fromEntries(Object.entries(game.cuts).filter(([slot]) => game.slots.includes(Number(slot))));
    const misses = missesOf(game.cuts);
    for (const slot of Object.keys(misses).map(Number)) {
        game.points[slot] += pointsOf(misses, slot);
        game.best[slot] = Math.min(game.best[slot] ?? Infinity, misses[slot]);
    }
    if (Object.keys(misses).length) effects.push({ kind: "sound", name: "cut", at: game.endedAt + openAfter });
    effects.push({ kind: "note", text: `Settled Round ${game.round}, ${Object.keys(misses).length ? `Closest ${percentText(Math.min(...Object.values(misses)))} Off` : "Nobody Cut"}` });
};

const angleTo = (pin: Point, spot: Point) => (apart(spot, pin) < aimLeast ? null : Math.round(Math.atan2(spot.y - pin.y, spot.x - pin.x) * 1000) / 1000);

const openAfter = 1000;
const openFor = 450;

const trace = (context: Paint, loops: readonly (readonly Point[])[]) => {
    context.beginPath();
    for (const [place, loop] of loops.entries()) traceSoft(context, loop.map(({ x, y }) => [x, y]), place && turnsRight(loop) !== turnsRight(loops[0]) ? 1 : 9);
};

const paintFilling = (context: Paint | OffscreenCanvasRenderingContext2D, { round, treat, turn, mirrored }: Cake) => {
    const { top, finish } = treats[round - 1][treat];
    const { heart, scale } = shapes[round - 1][treat];
    context.rotate((turn * Math.PI) / 180);
    context.scale(mirrored ? -scale : scale, scale);
    context.translate(-heart.x, -heart.y);
    context.fillStyle = top;
    context.fillRect(-20, -20, 140, 140);
    finish(context as Paint);
};
const toyOf = (cake: Cake) => treatToy(`${cake.round} ${cake.treat} ${cake.turn} ${cake.mirrored}`, loopsOf(cake).map((loop) => loop.map(({ x, y }) => [x - middle.x, y - middle.y])), treats[cake.round - 1][cake.treat], (print) => paintFilling(print, cake));

const paintTreat = (context: Paint, cake: Cake, loops: readonly (readonly Point[])[]) => {
    const { crust, edge, piped } = treats[cake.round - 1][cake.treat];
    const plain = shapes[cake.round - 1][cake.treat].loops;
    context.save();
    trace(context, loops);
    context.clip();
    context.save();
    context.translate(middle.x, middle.y);
    paintFilling(context, cake);
    trace(context, plain);
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const [colour, wide, apart] of [[piped, 9.4, 7.6], [edge, 7], [crust, 4]] as const) {
        if (!colour) continue;
        context.setLineDash(apart ? [0, apart] : []);
        context.lineWidth = wide;
        context.strokeStyle = colour;
        context.stroke();
    }
    context.restore();
    const light = context.createLinearGradient(middle.x - reach, middle.y - reach, middle.x + reach, middle.y + reach);
    for (const [share, tone] of [[0, alpha("#fff2d6", 0.3)], [0.45, alpha("#fff2d6", 0)], [0.6, alpha("#1c0f08", 0)], [1, alpha("#1c0f08", 0.34)]] as const) light.addColorStop(share, tone);
    context.fillStyle = light;
    context.fillRect(middle.x - reach, middle.y - reach, reach * 2, reach * 2);
    context.restore();
};

const ring = reach + 18;
const endsOf = (pin: Point, angle: number): [Spot, Spot] => {
    const [x, y] = [pin.x - middle.x, pin.y - middle.y];
    const along = x * Math.cos(angle) + y * Math.sin(angle);
    const half = Math.sqrt(along ** 2 - x ** 2 - y ** 2 + ring ** 2);
    const at = (far: number): Spot => [pin.x + Math.cos(angle) * far, pin.y + Math.sin(angle) * far];
    return [at(-half - along), at(half - along)];
};

const drawCut = (context: Paint, pin: Point, angle: number, colour: string, wide: number, dashes: number[] = []) => {
    context.setLineDash(dashes);
    line(context, alpha(colours.chrome, 0.55), wide + 4, endsOf(pin, angle));
    line(context, colour, wide, endsOf(pin, angle));
    context.setLineDash([]);
};

const drawPin = (context: Paint, { x, y }: Point) => {
    shade(context, x + 6, y + 9, 15, 14, 0, 0.6);
    disc(context, colours.chrome, x, y, 14);
    disc(context, colours.text, x, y, 12);
    disc(context, colours.danger, x, y, 9);
    disc(context, alpha("#ffffff", 0.7), x - 3, y - 3.5, 2.6);
};

const wood = { plank: "#7a5c3e", pale: "#8a6a49", seam: "#4b3524" };
const steel = { dark: "#3a424b", body: "#5d6873", lit: "#93a0ac" };
const sheet = { paper: "#b7a684", fold: "#c6b797", under: "#958564" };

const rollingPin = (context: Paint, x: number, y: number, turn: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    for (const side of [-1, 1]) {
        block(context, "#8c5a35", side > 0 ? 158 : -216, -13, 58, 26, 13);
        disc(context, "#a36f45", side * 214, 0, 12, 14);
    }
    block(context, "#b98a59", -164, -33, 328, 66, 14);
    block(context, "#cfa473", -160, -27, 320, 18, 9);
    block(context, "#97693f", -160, 14, 320, 14, 7);
    for (const along of [-120, -40, 60, 110]) line(context, alpha("#8c5a35", 0.35), 2, [[along, -20], [along + 46, -16], [along + 90, -21]]);
    context.restore();
};

const egg = (context: Paint, x: number, y: number, colour: string, turn: number) => {
    disc(context, terrain.shadow, x + 5, y + 8, 25, 29, turn);
    disc(context, colour, x, y, 23, 29, turn);
    disc(context, alpha("#ffffff", 0.35), x - 6, y - 9, 9, 11, turn);
};

const whisk = (context: Paint, x: number, y: number, turn: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, steel.dark, -206, -14, 170, 28, 13);
    block(context, steel.body, -200, -10, 150, 8, 4);
    for (const bulge of [64, 42, 18, -18, -42, -64]) line(context, bulge > 0 ? steel.lit : steel.body, 4, [[-36, bulge * 0.12], [60, bulge * 1.7], [166, bulge * 1.2], [172, 0]]);
    context.restore();
};

const jam = (context: Paint, x: number, y: number) => {
    disc(context, terrain.shadow, x + 10, y + 14, 78, 74);
    disc(context, "#7f97a0", x, y, 74, 70);
    disc(context, "#a9bcc2", x - 2, y - 3, 69, 65);
    disc(context, "#6d1a2b", x, y, 58, 54);
    disc(context, "#8c2740", x - 5, y - 5, 48, 43);
    for (const [alongX, alongY, size] of [[-22, 10, 8], [14, -16, 10], [22, 16, 7], [-8, -24, 6]]) disc(context, "#a93650", x + alongX, y + alongY, size, size * 0.8);
    disc(context, alpha("#ffffff", 0.4), x - 24, y - 22, 17, 6, -0.7);
    line(context, terrain.shadow, 13, [[x + 16, y + 16], [x + 106, y + 74]]);
    line(context, steel.lit, 11, [[x + 10, y + 6], [x + 104, y + 64]]);
    line(context, "#c5d0d8", 3, [[x + 14, y + 5], [x + 100, y + 58]]);
};

const bowl = (context: Paint, x: number, y: number) => {
    disc(context, terrain.shadow, x + 14, y + 20, 128, 122);
    disc(context, "#4c6474", x, y, 122, 116);
    disc(context, "#6d8899", x - 2, y - 4, 115, 109);
    disc(context, "#35495a", x, y, 103, 97);
    pool(context, "#cdb68b", [[x - 84, y - 8], [x - 56, y - 66], [x + 12, y - 78], [x + 74, y - 40], [x + 82, y + 26], [x + 30, y + 74], [x - 44, y + 66]]);
    pool(context, "#dfcba3", [[x - 66, y - 18], [x - 36, y - 58], [x + 18, y - 62], [x + 46, y - 26], [x + 12, y + 8], [x - 40, y + 14]]);
    for (const [fromX, fromY, toX, toY] of [[-30, 34, 26, 44], [22, 12, 58, 2]]) line(context, "#b39a6d", 4, [[x + fromX, y + fromY], [x + (fromX + toX) / 2, y + (fromY + toY) / 2 + 9], [x + toX, y + toY]]);
};

const paintTable = (context: Paint) => {
    const random = seeded(64);
    flood(context, wood.plank);
    const wide = 160;
    for (let plank = 0; plank < boardWidth / wide; plank++) {
        const left = plank * wide;
        block(context, alpha(plank % 2 ? wood.pale : wood.seam, between(random, 0.15, 0.5)), left, 0, wide, boardHeight, 0);
        for (let grain = 0; grain < 12; grain++) {
            const [x, y, long] = [left + between(random, 10, wide - 10), random() * boardHeight, between(random, 160, 620)];
            line(context, alpha(random() < 0.6 ? wood.seam : "#a58460", between(random, 0.12, 0.3)), between(random, 1.2, 3.4), [[x, y - long / 2], [x + between(random, -7, 7), y - long / 6], [x + between(random, -7, 7), y + long / 6], [x, y + long / 2]]);
        }
        block(context, alpha(wood.seam, 0.8), left - 2, 0, 4, boardHeight, 0);
        block(context, alpha(wood.seam, 0.6), left, (plank * 617) % 1000, wide, 3, 0);
    }
    for (let cloud = 0; cloud < 130; cloud++) {
        const [turn, far] = [random() * Math.PI * 2, 330 + random() ** 2 * 620];
        disc(context, alpha("#efe4cf", between(random, 0.02, 0.07)), middle.x + Math.cos(turn) * far * 1.25, middle.y + 60 + Math.sin(turn) * far * 0.72, between(random, 30, 130), between(random, 16, 60), turn + 1.4);
    }
    for (let speck = 0; speck < 420; speck++) disc(context, alpha("#f4ead8", between(random, 0.15, 0.5)), random() * boardWidth, random() * boardHeight, between(random, 0.8, 2.6));
    context.save();
    context.translate(170, 890);
    context.rotate(-0.16);
    block(context, "#c9bfa9", -268, -156, 520, 420, 6);
    for (let stripe = 0; stripe < 13; stripe++) {
        block(context, alpha("#5b7f8f", 0.5), -268 + stripe * 40, -156, 20, 420, 0);
        block(context, alpha("#5b7f8f", 0.5), -268, -156 + stripe * 40, 520, 20, 0);
    }
    context.restore();
    bowl(context, 196, 846);
    rollingPin(context, 330, 480, -1.02);
    context.save();
    context.translate(206, 210);
    context.rotate(0.1);
    block(context, "#66707a", -152, -100, 304, 206, 16);
    for (let place = 0; place < 6; place++) {
        const [x, y] = [-96 + (place % 3) * 96, -48 + Math.floor(place / 3) * 98];
        disc(context, "#4a545f", x, y, 40, 42);
        if (place !== 4) egg(context, x, y, place % 2 ? "#d3b08c" : "#e6dac4", place * 0.7 - 1);
    }
    context.restore();
    for (const [x, y, turn] of [[456, 250, 0.6], [500, 224, -0.4]]) {
        disc(context, terrain.shadow, x + 4, y + 6, 21, 17, turn);
        disc(context, "#e6dac4", x, y, 21, 17, turn);
        disc(context, "#bda98a", x + 2, y + 2, 15, 11, turn);
    }
    jam(context, 1560, 214);
    whisk(context, 1610, 560, 1.18);
    context.strokeStyle = steel.lit;
    context.lineWidth = 6;
    context.beginPath();
    for (let corner = 0; corner <= 10; corner++) context.lineTo(1500 + Math.cos(corner * 0.628 - 1.2) * (corner % 2 ? 25 : 56), 880 + Math.sin(corner * 0.628 - 1.2) * (corner % 2 ? 25 : 56));
    context.stroke();
    context.beginPath();
    context.arc(1636, 930, 44, 0, Math.PI * 2);
    context.stroke();
    for (const [x, y] of [[1440, 370], [1468, 396], [1432, 402], [470, 760], [452, 730]]) {
        disc(context, terrain.shadow, x + 3, y + 5, 13);
        disc(context, "#454f7d", x, y, 13);
        disc(context, "#6a76a8", x - 3, y - 4, 5);
    }
    block(context, terrain.shadow, 1780, -20, 160, 1120, 0);
    block(context, steel.dark, 1796, -20, 140, 1120, 0);
    block(context, steel.body, 1796, -20, 8, 1120, 0);
    block(context, colours.chrome, 1826, 260, 110, 520, 18);
    block(context, steel.lit, 1812, 300, 9, 440, 4);
    for (const y of [150, 210, 850, 910]) {
        disc(context, colours.chrome, 1862, y, 23);
        disc(context, steel.body, 1860, y - 2, 18);
        line(context, steel.lit, 4, [[1860, y - 2], [1870, y - 14]]);
    }
    nightfall(context, 0.12, 0.34);
    for (const size of [760, 520]) drawGlow(context, middle.x, middle.y, size, "#f2c88c");
    vignette(context, 0.5);
};

const paintPaper = (context: Paint) => {
    const random = seeded(12);
    const [left, top, wide, high] = [middle.x - 356, middle.y - 296, 712, 592];
    const rim = (grow: number): Spot[] =>
        Array.from({ length: 44 }, (_, step) => {
            const along = step < 12 ? [step / 12, 0] : step < 22 ? [1, (step - 12) / 10] : step < 34 ? [1 - (step - 22) / 12, 1] : [0, 1 - (step - 34) / 10];
            return [left - grow + along[0] * (wide + grow * 2) + Math.sin(step * 2.1) * 4, top - grow + along[1] * (high + grow * 2) + Math.cos(step * 1.7) * 4];
        });
    context.save();
    context.translate(middle.x, middle.y);
    context.rotate(0.035);
    context.translate(-middle.x, -middle.y);
    shape(context, terrain.shadow, rim(8).map(([x, y]) => [x + 8, y + 13]));
    shape(context, sheet.under, rim(3));
    shape(context, sheet.paper, rim(0));
    for (const [fromX, fromY, toX, toY] of [[0.02, 0.3, 0.98, 0.26], [0.34, 0.01, 0.31, 0.99], [0.7, 0.02, 0.73, 0.98]]) {
        line(context, alpha(sheet.fold, 0.8), 5, [[left + wide * fromX, top + high * fromY], [left + wide * toX, top + high * toY]]);
        line(context, alpha(sheet.under, 0.7), 2.5, [[left + wide * fromX + 3, top + high * fromY + 4], [left + wide * toX + 3, top + high * toY + 4]]);
    }
    for (let stain = 0; stain < 7; stain++) disc(context, alpha(sheet.under, 0.3), left + between(random, 60, wide - 60), top + between(random, 60, high - 60), between(random, 20, 60), between(random, 16, 44));
    for (let crumb = 0; crumb < 60; crumb++) disc(context, alpha("#8a6238", 0.8), left + between(random, 20, wide - 20), top + between(random, 20, high - 20), between(random, 1.4, 4), between(random, 1.2, 3));
    trace(context, [rim(3).map(([x, y]) => ({ x, y }))]);
    context.clip();
    const dim = context.createRadialGradient(middle.x, middle.y, reach * 0.8, middle.x, middle.y, reach * 1.7);
    dim.addColorStop(0, alpha(colours.chrome, 0.08));
    dim.addColorStop(1, alpha(colours.chrome, 0.5));
    context.fillStyle = dim;
    context.fillRect(left - 20, top - 20, wide + 40, high + 40);
    context.restore();
};

const drawLife = (context: Paint, now: number) => {
    const flicker = 0.86 + 0.08 * Math.sin(now / 130) + 0.06 * Math.sin(now / 57);
    drawGlow(context, 1890, 520, 470 * flicker, terrain.lava);
    block(context, alpha(terrain.lava, 0.5 * flicker), 1836, 272, 100, 496, 12);
    block(context, alpha(colours.warning, 0.45 * flicker), 1850, 400, 90, 340, 12);
    for (const y of [400, 520, 640]) block(context, alpha(colours.chrome, alphas.soft), 1836, y, 100, 5, 0);
    if (hasToys()) drawPlume(context, steam, 1816, 338, now, 1.35, { wind: -2, strong: 0.5, takes: 6400 });
    else for (let puff = 0; puff < 5; puff++) {
        const rise = (now / 5200 + puff / 5) % 1;
        context.globalAlpha = 0.75 * Math.sin(rise * Math.PI);
        drawGlow(context, 1812 - rise * 150 + Math.sin(rise * 7 + puff) * 16, 330 - rise * 190, 46 + rise * 70, "#ffffff");
    }
    context.globalAlpha = 1;
    for (let mote = 0; mote < 14; mote++) {
        const [turn, far] = [now / (5200 + mote * 310) + mote * 2.4, 300 + (mote % 5) * 46];
        disc(context, alpha("#fff2d6", 0.14 + 0.12 * Math.sin(now / 900 + mote)), middle.x + Math.cos(turn) * far * 1.2, middle.y + Math.sin(turn * 1.3) * far * 0.8, 2.2);
    }
};

const drawKnife = (context: Paint, x: number, y: number, angle: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    drawShadows(context, [{ x: -206, y: -14, width: 190, height: 28, radius: 12 }]);
    shape(context, steel.lit, [[0, 4], [-28, -9], [-206, -15], [-206, 12], [-60, 12]]);
    shape(context, "#c5d0d8", [[0, 4], [-206, 3], [-206, 12], [-60, 12]]);
    block(context, steel.dark, -220, -16, 18, 30, 4);
    block(context, "#5b3a24", -334, -15, 118, 28, 12);
    for (const rivet of [-306, -276, -246]) disc(context, "#b8a06c", rivet, -1, 4);
    context.restore();
};

const markersOf = (pin: Point, cuts: Cuts) => {
    const apart = (markers.small * 2 + 8) / (ring + 34);
    const ends = Object.entries(cuts).map(([slot, { angle }]) => {
        const [, from] = endsOf(pin, angle);
        return { slot: Number(slot), from, turn: Math.atan2(from[1] - middle.y, from[0] - middle.x) };
    });
    ends.sort((first, second) => first.turn - second.turn);
    for (let pass = 0; pass < 60 && ends.length > 1; pass++)
        for (const [place, end] of ends.entries()) {
            const next = ends[(place + 1) % ends.length];
            const short = apart - (next.turn - end.turn + (place === ends.length - 1 ? Math.PI * 2 : 0));
            if (short <= 0) continue;
            end.turn -= short / 2;
            next.turn += short / 2;
        }
    return ends.map(({ slot, from, turn }) => ({ slot, from, x: middle.x + Math.cos(turn) * (ring + 34), y: middle.y + Math.sin(turn) * (ring + 34) }));
};

const drawTreat = (context: Paint, cake: Cake) => {
    if (showTreat(context, toyOf(cake), middle)) return;
    drawLayer(context, "fairShareTreat", String(cake.at), (layer) => {
        const loops = loopsOf(cake);
        drawShadowOf(layer, depths.panel, () => trace(layer, loops));
        paintTreat(layer, cake, loops);
    }, 1.22);
};

const drawReveal = (context: Paint, cake: Cake, cuts: Cuts, age: number, you: number | undefined) => {
    const base = context.globalAlpha;
    const outline = outlineOf(cake);
    const order = Object.keys(cuts).map(Number).sort((first, second) => missOf(cuts[first]) - missOf(cuts[second]));
    const opened = order.length ? ease((age - openAfter) / openFor) : 0;
    const best = cuts[order[0]];
    if (!opened) drawTreat(context, cake);
    else
        for (const [side, share] of [[best.angle, best.share], [best.angle + Math.PI, 1000 - best.share]]) {
            const half = loopsOf(cake).map((loop) => sideOf(loop, cake.pin, side)).filter((loop) => loop.length > 2);
            const [alongX, alongY] = [-Math.sin(side) * 34 * opened, Math.cos(side) * 34 * opened];
            context.save();
            context.translate(alongX, alongY);
            drawShadowOf(context, depths.panel, () => {
                context.translate(9, 13);
                trace(context, half);
            });
            trace(context, half);
            context.clip();
            drawTreat(context, cake);
            line(context, "#e8cf9f", 18, endsOf(cake.pin, side));
            line(context, "#a93650", 6, endsOf(cake.pin, side));
            context.restore();
            const heart = measure(sideOf(outline, cake.pin, side));
            context.globalAlpha = base * opened;
            drawPlate(context, percentText(share), heart.x + alongX, heart.y + alongY, sizes.heading);
            context.globalAlpha = base;
        }
    for (const { slot, from, x, y } of markersOf(cake.pin, cuts)) {
        const place = order.indexOf(slot);
        const shown = ease((age - 60 * (order.length - 1 - place)) / fadeFor);
        const isOwn = slot === you;
        context.globalAlpha = base * (isOwn ? 1 : shown) * (1 - opened);
        if (opened < 1) drawCut(context, cake.pin, cuts[slot].angle, lookOf(slot).colour, place ? strokes.thin + (isOwn ? (strokes.bold - strokes.thin) * (1 - shown) : 0) : strokes.bold);
        context.globalAlpha = base * shown;
        line(context, alpha(lookOf(slot).colour, alphas.soft), strokes.thin, [from, [x, y]]);
        drawMarkers(context, [{ slot, x, y, size: markers.small }]);
    }
    context.globalAlpha = base * (1 - opened);
    drawPin(context, cake.pin);
    context.globalAlpha = base;
    const cutting = (age - openAfter + 330) / 330;
    if (!order.length || cutting <= 0 || cutting >= 1.8) return;
    const [[fromX, fromY], [toX, toY]] = endsOf(cake.pin, best.angle);
    const along = 1.2 * ease(cutting) - 0.1;
    context.globalAlpha = base * Math.min(1, cutting * 4, (1.8 - cutting) * 2);
    drawKnife(context, fromX + (toX - fromX) * along, fromY + (toY - fromY) * along, best.angle);
    context.globalAlpha = base;
};

const unansweredFor = 600;
let own: { key: string; clickedAt?: number; angle: number | null } = { key: "", angle: null };
const cutBy = (cake: Cake, page: DrawPage, spot: Point): number | null => {
    if (typeof page.secret === "number") return page.secret;
    const key = `${page.you} ${cake.at}`;
    if (own.key !== key) own = { key, angle: null };
    const clickedAt = page.clickedAt;
    if (own.clickedAt !== undefined && page.now - own.clickedAt >= unansweredFor) own.angle = null;
    if (clickedAt !== undefined && clickedAt !== own.clickedAt && clickedAt >= cake.at && clickedAt < cake.until) own = { key, clickedAt, angle: own.angle ?? angleTo(cake.pin, spot) };
    return own.angle;
};

export default {
    id: "fairShare",
    title: "Fair Share",
    rules: ["Make both halves equal", "One click cuts through the pin"],
    blurb: "One cut and two equal halves",
    track: "kitchen",
    mouse: "point",
    air: "steam",
    noticeTop: belowRound,
    luckySpots: () => [[95, 640], [405, 325], [1665, 690], [1860, 640]].map(([x, y]) => ({ x, y })),

    start: (slots, random, goAt) => ({
        random,
        slots,
        round: 0,
        cake: null,
        next: cakeOf(random, 1, Math.round(goAt) + firstAfter),
        cuts: {},
        endedAt: null,
        nextAt: Math.round(goAt) + firstAfter,
        points: zeros(slots),
        best: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const cake = game.cake;
        if (!cake || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        const everyone = now >= cake.at && game.slots.every((slot) => game.away?.has(slot) || game.cuts[slot]);
        if (everyone || now >= cake.until + grace) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const cake = game.cake;
        if (!cake || !isClick(message) || game.endedAt !== null || game.cuts[slot] || !game.slots.includes(slot)) return;
        const seen = now - message.lag;
        const angle = angleTo(cake.pin, message);
        if (angle === null || seen < cake.at || seen >= cake.until) return;
        game.cuts[slot] = { angle, share: Math.round(shareOf(outlineOf(cake), cake.pin, angle) * 1000) };
        effects.push({ kind: "sound", name: "hit", slot });
    },

    view: (game) => ({
        endsAt: game.endedAt === null && game.cake ? game.cake.until : game.nextAt,
        round: game.round,
        cake: game.cake,
        next: game.next,
        done: game.slots.filter((slot) => game.cuts[slot]),
        cuts: game.endedAt === null ? null : game.cuts,
        endedAt: game.endedAt,
        points: Object.fromEntries(game.slots.map((slot) => [slot, game.points[slot]])),
    }),

    secret: (game, slot): number | null => game.cuts[slot]?.angle ?? null,

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, luck }) => {
        const cake = view.cake;
        if (!cake || view.cuts || view.done.includes(slot) || now < cake.at + 1500 + 3500 * luck(`think ${cake.round}`)) return null;
        const off = luck(`far ${cake.round}`) < 0.12 ? 1.4 * (luck(`wild ${cake.round}`) - 0.5) : 0.27 * (luck(`one ${cake.round}`) + luck(`other ${cake.round}`) - 1);
        const angle = halvingOf(outlineOf(cake), cake.pin) + off;
        return { x: cake.pin.x + Math.cos(angle) * reach, y: cake.pin.y + Math.sin(angle) * reach, click: true };
    },

    draw: (context, view, page) => {
        const now = page.now;
        if (!drawBakery(context, middle, now)) {
            drawLayer(context, "fairShare", "table", (layer) => {
                paintTable(layer);
                paintPaper(layer);
            });
            drawLife(context, now);
        }
        drawRound(context, Math.max(view.round, 1), rounds);
        const { cake, next, cuts, endedAt } = view;
        if (cake) keepTreat(context, toyOf(cake));
        if (next) layAhead(`fairShare ${next.round}`, () => keepTreat(context, toyOf(next)));
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (cake && cuts && endedAt !== null) {
            context.globalAlpha = view.round === rounds ? 1 : ease((endedAt + revealFor - lead - now) / fadeFor);
            drawReveal(context, cake, cuts, now - endedAt, you);
            const misses = missesOf(cuts);
            const order = Object.keys(view.points).map(Number).sort((first, second) => (misses[first] ?? Infinity) - (misses[second] ?? Infinity) || first - second);
            context.save();
            context.translate(0, 856 - cardsTop);
            drawResultCards(
                context,
                order.map((slot, place) => {
                    const scored = slot in misses && pointsOf(misses, slot) > 0;
                    return { slot, value: slot in misses ? `${percentText(misses[slot])} Off` : "No Cut", scored, since: endedAt + 250 + place * 50 };
                }),
                page,
            );
            context.restore();
            context.globalAlpha = 1;
        } else if (cake && now >= cake.at) {
            context.globalAlpha = ease((now - cake.at) / fadeFor);
            drawTreat(context, cake);
            if (you !== undefined && spot) {
                const cut = cutBy(cake, page, spot);
                const aim = now < cake.until ? angleTo(cake.pin, spot) : null;
                if (cut !== null) drawCut(context, cake.pin, cut, lookOf(you).colour, strokes.bold);
                else if (aim !== null) drawCut(context, cake.pin, aim, colours.text, strokes.thin, [16, 14]);
            }
            drawPin(context, cake.pin);
        }
        const asked = cake ? ease((now - cake.at) / fadeFor) * (1 - ease((now - (endedAt ?? now)) / fadeFor)) : 0;
        if (cake && asked) {
            if (you !== undefined && spot) {
                const hint = cutBy(cake, page, spot) === null ? "Click to cut" : "Done";
                context.globalAlpha = asked * ease(shownFor("fairShareHint", hint, now) / fadeFor);
                drawText(context, hint, middle.x, 836, { size: sizes.title, weight: 700, align: "center" });
            }
            context.globalAlpha = asked;
            drawFinds(context, view.done.map((slot) => ({ slot })), middle.x, 836 + gap * 2);
        }
        context.globalAlpha = 1;
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Even Steven",
        lines: ["Nobody argues over these halves", "A ruler for an eye"],
        lowest: true,
        entries: game.slots.filter((slot) => game.best[slot] !== undefined).map((slot) => ({ slot, value: game.best[slot], text: `${percentText(game.best[slot])} Off` })),
    }),
} satisfies MiniGame<FairShareGame, FairShareView>;

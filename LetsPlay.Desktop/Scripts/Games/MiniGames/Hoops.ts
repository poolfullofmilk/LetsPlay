import { type BySlot, type DrawPage, type MiniGame, type MiniGameState, type Point, type Random, isClick, pointing } from "../Contract.ts";
import { clamp, mix, smooth } from "../Geometry.ts";
import { traceSoft } from "../Outline.ts";
import { drawMarker, drawMarkers, lookOf } from "../Players.ts";
import { between, pick, seeded, whole } from "../Random.ts";
import { beam, block, disc, frame, line, shadow, shape, type Paint, type Spot, vignette, wash, flood, ring } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, domed, drawGlow, drawLayer, drawPop, drawSoon, drawText, ease, fadeFor, glideOf, pointerSize, shiverOf, sizes, strokes, terrain, toldAhead, drawShadows } from "../Theme.ts";
import { grace, lead, zeros, allHidden } from "../Rounds.ts";
import { drawToyBall, drawToyBoard, drawToyNet } from "../Toy/Basketball.ts";
import { alfama, drawLisbon } from "../Toy/Places/Hoops.ts";
import { hasToys } from "../Toy/Toys.ts";

interface Shot {
    spot: number;
    tries: number;
    speedX: number;
    speedY: number;
    at: number;
}

interface Shooter {
    points: number;
    shot: Shot | null;
}

interface HoopsView {
    endsAt: number;
    spots: number[];
    golds: number[];
    shooters: { [slot: number]: Shooter };
}

export interface HoopsGame extends MiniGameState, HoopsView {
    readyAt: BySlot;
    due: { [slot: number]: { at: number; worth: number; clean: boolean } | undefined };
    swishes: BySlot;
    told: boolean;
}

export const playFor = 45000;

const showFor = 700;

export const pageAhead = 40;

const floorY = 902;

export const handsY = 790;
export const ballRadius = 24;

export const hoop = { x: 1560, y: 430, half: 50, rim: 5 };

export const board = { x: 1626, width: 14, up: 150, down: 24 };

export const gravity = 1500;
export const pull = 2.4;
export const quickest = 2000;

const ringKeeps = 0.35;
const boardKeeps = 0.5;
const floorKeeps = 0.55;
const hardFrom = 80;

export const threeFrom = 700;
export const nearest = 1250;
export const furthest = 240;
export const apart = 160;

export const armFor = 200;

export const mostTries = 3;
export const leastFor = 600;

export const slideFor = 15000;
export const slideBy = 90;
const slideTurn = 5000;

export const ringAt = (endsAt: number, time: number) => {
    const turns = Math.max(0, time - endsAt + slideFor) / slideTurn;
    const part = (turns % 0.5) * 2;
    return hoop.y - (turns % 1 < 0.5 ? 1 : -1) * slideBy * 4 * part * (1 - part);
};

export const spotsOf = (random: Random) => {
    const spots = [whole(random, furthest, nearest)];
    while (spots.length < 60) {
        const next = whole(random, furthest, nearest);
        if (Math.abs(next - spots.at(-1)!) >= apart) spots.push(next);
    }
    return spots;
};

export const goldsOf = (random: Random, spots: number[]) => {
    const golds: number[] = [];
    for (const [spot, x] of spots.entries()) if (x >= threeFrom && golds.at(-1) !== spot - 1 && random() < 0.45) golds.push(spot);
    return golds;
};

const worthOf = (view: Pick<HoopsView, "golds" | "spots">, spot: number) => (view.spots[spot] < threeFrom || view.golds.includes(spot) ? 3 : 2);

export const shotOf = (spot: number, tries: number, x: number, aim: Point, at: number): Shot => {
    const [toX, toY] = [aim.x - x, aim.y - handsY];
    const held = Math.min(pull, quickest / (Math.hypot(toX, toY) || 1));
    return { spot, tries, speedX: Math.round(toX * held) + 0, speedY: Math.round(toY * held) + 0, at };
};

interface Flight {
    in: number | null;
    ready: number;
    movesAt: number;
    hits: { at: number; on: "ring" | "board" | "floor" }[];
    path: Point[];
}

const hitSounds = { ring: "tick", board: "bump", floor: "kick" } as const;

const stepFor = 1000 / 120;
const stepSeconds = 1 / 120;

const restFor = 900;
export const flightMost = 5000;

export const flightOf = (x: number, shot: Shot, endsAt: number): Flight => {
    const flight: Flight = { in: null, ready: 0, movesAt: Infinity, hits: [], path: [{ x, y: handsY }] };
    let [y, speedX, speedY, downAt] = [handsY, shot.speedX, shot.speedY, Infinity];
    for (let time = shot.at + stepFor; time < Math.min(downAt + restFor, shot.at + flightMost) && x > -ballRadius * 2 && x < boardWidth + ballRadius * 2; time += stepFor) {
        const wasY = y;
        x += speedX * stepSeconds;
        y += speedY * stepSeconds + (gravity * stepSeconds * stepSeconds) / 2;
        speedY += gravity * stepSeconds;
        if (flight.in === null && downAt === Infinity && x > hoop.x - hoop.half - ballRadius * 2) {
            const [wasRing, ring] = [ringAt(endsAt, time - stepFor), ringAt(endsAt, time)];
            const sliding = (ring - wasRing) / stepSeconds;
            const bounce = (spotX: number, spotY: number, reach: number, keeps: number, on: "ring" | "board") => {
                const [offX, offY] = [x - spotX, y - spotY];
                const away = Math.sqrt(offX * offX + offY * offY);
                if (away === 0 || away >= reach) return;
                [x, y] = [spotX + (offX / away) * reach, spotY + (offY / away) * reach];
                const into = (speedX * offX + (speedY - sliding) * offY) / away;
                if (into >= 0) return;
                speedX -= (into * (1 + keeps) * offX) / away;
                speedY -= (into * (1 + keeps) * offY) / away;
                if (!flight.hits.length || into < -hardFrom) flight.hits.push({ at: Math.round(time), on });
            };
            for (const side of [-1, 1]) bounce(hoop.x + side * hoop.half, ring, ballRadius + hoop.rim, ringKeeps, "ring");
            bounce(clamp(x, board.x, board.x + board.width), clamp(y, ring - board.up, ring + board.down), ballRadius, boardKeeps, "board");
            const within = Math.abs(x - hoop.x) < hoop.half;
            if (within && wasY < wasRing && y >= ring) {
                flight.in = Math.round(time);
                flight.ready = flight.in + armFor;
                [speedX, speedY] = [(hoop.x - x) * 3, Math.min(speedY, 420)];
            } else if (within && wasY >= wasRing && y < ring) {
                [y, speedY] = [ring, sliding + Math.abs(speedY - sliding) * ringKeeps];
                flight.hits.push({ at: Math.round(time), on: "ring" });
            }
        }
        if (y > floorY - ballRadius) {
            if (flight.in === null && downAt === Infinity) flight.hits.push({ at: Math.round(time), on: "floor" });
            [y, speedX, speedY] = [floorY - ballRadius, speedX * 0.8, -speedY * floorKeeps];
            downAt = Math.min(downAt, time);
        }
        flight.path.push({ x, y });
    }
    flight.ready ||= Math.max(shot.at + leastFor, Math.round(Math.min(downAt, shot.at + (flight.path.length - 1) * stepFor)));
    flight.movesAt = flight.in ?? (shot.tries === mostTries ? flight.ready : Infinity);
    return flight;
};

const flights = new Map<string, Flight>();
const knownFlight = (x: number, shot: Shot, endsAt: number): Flight => {
    const key = `${x} ${endsAt} ${JSON.stringify(shot)}`;
    const flight = flights.get(key) ?? flightOf(x, shot, endsAt);
    if (flights.size > 64) flights.clear();
    flights.set(key, flight);
    return flight;
};

export const standing = (view: Pick<HoopsView, "endsAt" | "spots">, shot: Shot | null, now: number) => {
    if (!shot) return { spot: 0, tries: 1, readyAt: view.endsAt - playFor, flight: null };
    const flight = knownFlight(view.spots[shot.spot], shot, view.endsAt);
    return { ...(now >= flight.movesAt ? { spot: shot.spot + 1, tries: 1 } : { spot: shot.spot, tries: shot.tries + 1 }), readyAt: flight.ready, flight };
};

const land = (game: HoopsGame, slot: number, now: number) => {
    const due = game.due[slot];
    if (!due || now < due.at) return;
    game.shooters[slot].points += due.worth;
    if (due.clean) game.swishes[slot] += 1;
    game.due[slot] = undefined;
};

const backY = 868;
const wallTop = 486;
const fenceFrom = 1188;
const lampAt = { x: 1838, y: 236 };

const roofs = (() => {
    const random = seeded(71);
    const row = (left: number, low: number, high: number) => {
        const blocks: { x: number; y: number; width: number; height: number }[] = [];
        for (let x = left; x < boardWidth; x += blocks.at(-1)!.width + between(random, -4, 16)) {
            const height = between(random, low, high);
            blocks.push({ x, y: backY - height, width: between(random, 84, 176), height });
        }
        return blocks;
    };
    return { far: row(-40, 400, 610), near: row(-60, 210, 372) };
})();
const panes = (() => {
    const random = seeded(19);
    const paneIn = ({ x, y, width }: (typeof roofs.far)[number]) => Array.from({ length: 6 }, () => ({ x: x + 14 + Math.floor(random() * ((width - 34) / 22)) * 22, y: y + 18 + Math.floor(random() * 6) * 30, lit: random() }));
    const shows = ({ x, y }: Point) => (x < fenceFrom - 20 ? y < wallTop - 30 : x > fenceFrom + 16);
    const covered = ({ x, y }: Point) => roofs.near.some((roof) => x > roof.x - 10 && x < roof.x + roof.width && y > roof.y - 30);
    return [...roofs.far.flatMap(paneIn).filter((pane) => !covered(pane)), ...roofs.near.flatMap(paneIn)].filter(shows);
})();

const waterTower = (context: Paint, colour: string, x: number, foot: number, size: number) => {
    const at = (across: number, up: number): Spot => [x + across * size, foot - up * size];
    for (const leg of [-24, -8, 8, 24]) line(context, colour, 3 * size, [at(leg, 0), at(leg * 0.86, 52)]);
    for (const way of [-1, 1]) line(context, colour, 2 * size, [at(way * 24, 6), at(way * -21, 48)]);
    block(context, colour, ...at(-31, 100), 62 * size, 50 * size, 4 * size);
    shape(context, colour, [at(-36, 98), at(0, 126), at(36, 98)]);
    for (const hoopUp of [60, 74, 88]) block(context, terrain.shadow, ...at(-31, hoopUp), 62 * size, 2 * size, 0);
};

const paintWall = (context: Paint, random: Random) => {
    context.save();
    context.beginPath();
    context.rect(0, wallTop, fenceFrom, backY - wallTop);
    context.clip();
    block(context, terrain.timber, 0, wallTop, fenceFrom, backY - wallTop, 0);
    for (let course = 0; wallTop + course * 19 < backY; course++) for (let x = (course % 2) * -24; x < fenceFrom; x += 48) block(context, alpha(pick(random, [terrain.tile, terrain.tile, terrain.trunk, terrain.cliff]), between(random, 0.35, 0.6)), x + 1.5, wallTop + course * 19 + 1.5, 45, 16, 1);
    const heart = { x: 610, y: 742 };
    for (let ray = 0; ray < 17; ray++) {
        const [from, to] = [Math.PI + (ray * Math.PI) / 17, Math.PI + ((ray + 0.55) * Math.PI) / 17];
        shape(context, alpha(ray % 2 ? terrain.gold : terrain.tile, 0.5), [[heart.x + Math.cos(from) * 150, heart.y + Math.sin(from) * 150], [heart.x + Math.cos(from) * 460, heart.y + Math.sin(from) * 460], [heart.x + Math.cos(to) * 460, heart.y + Math.sin(to) * 460], [heart.x + Math.cos(to) * 150, heart.y + Math.sin(to) * 150]]);
    }
    for (const [colour, radius] of [[terrain.sail, 146], [terrain.tile, 136]] as const) disc(context, alpha(colour, 0.6), heart.x, heart.y, radius);
    context.strokeStyle = alpha(terrain.timber, 0.9);
    context.lineWidth = 7;
    for (const [x, y, radius, from, to] of [[heart.x - 190, heart.y, 130, -0.84, 0.84], [heart.x + 190, heart.y, 130, Math.PI - 0.84, Math.PI + 0.84]]) {
        context.beginPath();
        context.arc(x, y, radius, from, to);
        context.stroke();
    }
    line(context, alpha(terrain.timber, 0.9), 7, [[heart.x, heart.y - 136], [heart.x, heart.y + 136]]);
    line(context, alpha(terrain.timber, 0.9), 7, [[heart.x - 136, heart.y], [heart.x + 136, heart.y]]);
    for (const [colour, lift, sway] of [[terrain.slate, 96, 0], [terrain.water, 54, 1.7], [terrain.jungle, 22, 3.1]] as const) {
        context.fillStyle = alpha(colour, 0.85);
        context.beginPath();
        context.moveTo(0, backY);
        for (let x = 0; x <= fenceFrom; x += 24) context.lineTo(x, backY - lift - Math.sin(x / 130 + sway) * 16);
        context.lineTo(fenceFrom, backY);
        context.fill();
    }
    for (const [x, y, size] of [[236, 590, 1], [292, 560, 0.7], [960, 574, 0.9], [1014, 604, 0.6]]) line(context, alpha(terrain.sail, 0.5), 5 * size, [[x - 24 * size, y - 10 * size], [x - 8 * size, y - 14 * size], [x, y], [x + 8 * size, y - 14 * size], [x + 24 * size, y - 10 * size]]);
    context.restore();
    block(context, terrain.slab, -10, wallTop - 10, fenceFrom + 18, 12, 2);
    block(context, terrain.crag, fenceFrom - 6, wallTop - 18, 18, backY - wallTop + 18, 2);
};

const paintFence = (context: Paint) => {
    const top = 424;
    context.save();
    context.beginPath();
    context.rect(fenceFrom + 12, top, boardWidth - fenceFrom, backY - top);
    context.clip();
    context.strokeStyle = alpha(terrain.capShade, 0.26);
    context.lineWidth = 1.6;
    context.beginPath();
    for (let x = fenceFrom - 460; x < boardWidth + 460; x += 21) {
        context.moveTo(x, top);
        context.lineTo(x + 444, backY);
        context.moveTo(x, backY);
        context.lineTo(x + 444, top);
    }
    context.stroke();
    context.restore();
    line(context, terrain.crag, 7, [[fenceFrom, top], [boardWidth, top]], "butt");
    for (let x = fenceFrom + 3; x < boardWidth; x += 182) {
        block(context, terrain.crag, x, top - 12, 8, backY - top + 14, 2);
        block(context, terrain.rock, x, top - 12, 3, backY - top + 14, 1);
    }
};

const chalk = (context: Paint, x: number, y: number, paint: () => void) => {
    context.save();
    context.translate(x, y);
    context.scale(1, 0.42);
    context.globalAlpha = 0.55;
    paint();
    context.restore();
};

const paintCourt = (context: Paint) => {
    const random = seeded(37);
    flood(context, colours.chrome);
    wash(context, [alpha(terrain.water, 0.75), alpha(terrain.slate, 0.85), alpha(terrain.tile, 0.85), alpha(terrain.lava, 0.75)], 0, 0, boardWidth, 620);
    drawGlow(context, 1010, 620, 620, terrain.lava);
    for (let streak = 0; streak < 30; streak++) disc(context, alpha(pick(random, [terrain.tile, terrain.bloom, terrain.slate]), 0.16), between(random, 0, boardWidth), 130 + (streak % 5) * 62 + between(random, -14, 14), between(random, 120, 320), between(random, 5, 15), between(random, -0.03, 0.03));
    for (const [place, { x, y, width, height }] of roofs.far.entries()) {
        block(context, terrain.cliff, x, y, width, height, 8);
        if (place % 3 === 0) line(context, terrain.cliff, 3, [[x + width * 0.7, y], [x + width * 0.7, y - 46]]);
        else block(context, terrain.cliff, x + width * 0.2, y - 18, width * 0.34, 28, 6);
    }
    for (const place of [2, 10]) waterTower(context, terrain.cliff, roofs.far[place].x + roofs.far[place].width / 2, roofs.far[place].y + 4, 0.9);
    wash(context, [alpha(terrain.tile, 0), alpha(terrain.tile, 0.45)], 0, 320, boardWidth, backY - 320);
    for (const { x, y, width, height } of roofs.near) {
        block(context, terrain.shade, x, y, width, height, 8);
        block(context, terrain.shade, x + width * 0.18, y - 16, width * 0.3, 26, 6);
    }
    waterTower(context, terrain.shade, 1066, wallTop - 4, 1.2);
    for (const { x, y } of panes) block(context, alpha(colours.chrome, 0.5), x, y, 10, 14, 1);
    paintFence(context);
    paintWall(context, random);
    wash(context, [alpha(colours.chrome, 0.1), alpha(colours.chrome, 0.16), alpha(colours.chrome, 0.46)], 0, 0, boardWidth, backY);
    wash(context, [terrain.shade, terrain.snow, colours.page], 0, backY, boardWidth, boardHeight - backY);
    for (let grain = 0; grain < 1400; grain++) disc(context, alpha(random() < 0.5 ? colours.chrome : terrain.drift, 0.22), random() * boardWidth, between(random, backY + 4, boardHeight), between(random, 0.8, 2.4));
    for (const x of [130, 520, 1130, 1500]) line(context, alpha(colours.chrome, 0.4), 2, [[x, backY + 10], [x + 26, backY + 46], [x + 8, backY + 78], [x + 44, backY + 120]]);
    shape(context, alpha(terrain.tile, 0.42), [[1296, backY + 8], [1700, backY + 8], [1742, 994], [1238, 994]]);
    context.strokeStyle = alpha(terrain.cap, 0.62);
    context.lineWidth = 4;
    context.beginPath();
    traceSoft(context, [[1296, backY + 8], [1700, backY + 8], [1742, 994], [1238, 994]], 14);
    context.stroke();
    line(context, alpha(terrain.cap, 0.62), 9, [[threeFrom + 46, backY + 9], [threeFrom - 4, floorY - 6], [threeFrom - 16, 948], [threeFrom + 12, 996]]);
    for (const [text, x] of [["3", 470], ["2", 975]] as const) chalk(context, x, 960, () => drawText(context, text, 0, 0, { size: sizes.huge, weight: 700, colour: terrain.cap, align: "center" }));
    chalk(context, 196, 958, () => {
        context.strokeStyle = terrain.cap;
        context.lineWidth = 4;
        for (const [x, y] of [[-96, 0], [-36, -30], [-36, 30], [24, 0], [84, -30], [84, 30]]) frame(context, x, y - 30, 56, 58, 8);
    });
    shadow(context, 1236, backY + 8, 44);
    line(context, terrain.crag, 5, [[1206, backY - 40], [1206, backY - 58], [1266, backY - 58], [1266, backY - 40]]);
    block(context, terrain.shade, 1190, backY - 44, 92, 50, 7);
    for (const x of [1211, 1261]) for (const [colour, radius] of [[terrain.drift, 16], [colours.chrome, 13], [terrain.crag, 5]] as const) disc(context, colour, x, backY - 18, radius);
    block(context, terrain.gold, 1229, backY - 36, 14, 8, 1);
    shadow(context, 1712, 884, 46);
    block(context, terrain.crag, 1684, 874, 64, 14, 4);
    block(context, terrain.cliff, 1706, 168, 18, 712, 3);
    block(context, terrain.drift, 1706, 168, 5, 712, 2);
    block(context, terrain.shade, lampAt.x + 34, lampAt.y + 10, 9, backY - lampAt.y, 3);
    line(context, terrain.shade, 7, [[lampAt.x + 38, lampAt.y + 18], [lampAt.x + 34, lampAt.y - 14], [lampAt.x, lampAt.y - 8]]);
    block(context, colours.chrome, lampAt.x - 26, lampAt.y - 12, 46, 12, 6);
    vignette(context, 0.3);
};

const drawCat = (context: Paint, now: number) => {
    const [x, y] = [936, wallTop - 10];
    const sway = Math.sin(now / 640);
    line(context, colours.chrome, 6, [[x + 12, y - 4], [x + 26, y + 10], [x + 24 + sway * 8, y + 30], [x + 34 + sway * 12, y + 44]]);
    disc(context, colours.chrome, x, y - 14, 15, 17);
    disc(context, colours.chrome, x - 8, y - 36, 12, 11);
    for (const ear of [-17, -2]) shape(context, colours.chrome, [[x + ear - 2, y - 40], [x + ear + 2, y - 55], [x + ear + 9, y - 43]]);
    if (now % 5200 > 190) for (const eye of [-12, -3]) disc(context, terrain.gold, x + eye, y - 37, 2.2, 2.8);
};

const drawEvening = (context: Paint, view: HoopsView, now: number) => {
    const played = now - view.endsAt + playFor;
    for (const { x, y, lit } of panes) if (played > lit * playFor * 1.3 - 12000) block(context, alpha(colours.warning, 0.62), x, y, 10, 14, 1);
    drawCat(context, now);
    disc(context, warmAt(played) ? colours.warning : terrain.slab, lampAt.x - 4, lampAt.y + 2, 17, 6);
};

const warmAt = (played: number) => {
    const up = clamp((played - 2600) / 1400, 0, 1);
    return smooth(up) * (0.85 + 0.15 * Math.cos(up * Math.PI * 6));
};
const drawLamplight = (context: Paint, warm: number, isLisbon: boolean) => {
    if (!warm) return;
    context.save();
    context.globalAlpha = warm;
    if (isLisbon) drawGlow(context, lampAt.x - 4, lampAt.y + 4, 260, colours.warning);
    else beam(context, colours.warning, 0.26, [lampAt.x - 4, lampAt.y + 2], [lampAt.x - 250, floorY + 30], 34, 760);
    drawGlow(context, lampAt.x - 4, lampAt.y + 4, 120, colours.warning);
    context.translate(lampAt.x - (isLisbon ? 120 : 250), floorY + 26);
    context.scale(1, 0.13);
    context.globalAlpha = warm * 0.5;
    drawGlow(context, 0, 0, 480, colours.warning);
    context.restore();
};

const netDeep = 84;
const drawNet = (context: Paint, ring: number, age: number) => {
    const [swing, wide] = age < 1400 ? [Math.sin(age / 62) * Math.exp(-age / 330), Math.exp(-(((age - 110) / 90) ** 2))] : [0, 0];
    context.strokeStyle = alpha(terrain.cap, 0.6);
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (let cord = 0; cord < 12; cord++) for (const way of [-1, 1]) for (let knot = 0; knot <= 8; knot++) {
        const down = knot / 8;
        const angle = ((cord + way * knot * 0.5) * Math.PI) / 6;
        const reach = hoop.half - 2 - 20 * Math.sqrt(down) + wide * 12 * Math.sin(down * Math.PI);
        const spot: Spot = [hoop.x + Math.cos(angle) * reach + swing * 16 * down * down, ring + Math.sin(angle) * 9 * (1 - down * 0.4) + netDeep * down * (1 - Math.abs(swing) * 0.16)];
        if (knot) context.lineTo(...spot);
        else context.moveTo(...spot);
    }
    context.stroke();
};

const drawRing = (context: Paint, ring: number, front: boolean) => {
    context.strokeStyle = front ? terrain.lava : terrain.tile;
    context.lineWidth = hoop.rim * 2;
    context.lineCap = "round";
    context.beginPath();
    context.ellipse(hoop.x, ring, hoop.half, 9, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    context.stroke();
};

const drawBoard = (context: Paint, ring: number) => {
    block(context, terrain.crag, board.x + board.width - 2, ring - 84, 1706 - board.x - board.width + 4, 10, 2);
    line(context, terrain.crag, 6, [[board.x + board.width, ring - 6], [1708, ring - 76]]);
    block(context, terrain.rock, 1698, ring - 104, 34, 48, 5);
    drawShadows(context, [{ x: board.x, y: ring - board.up, width: board.width, height: board.up + board.down, radius: 4 }]);
    block(context, terrain.cap, board.x, ring - board.up, board.width, board.up + board.down, 4);
    block(context, terrain.lava, board.x, ring - 74, 4, 52, 1);
    block(context, terrain.tile, hoop.x + hoop.half, ring - 4, board.x - hoop.x - hoop.half + 2, 10, 2);
};

const drawBasketball = (context: Paint, x: number, y: number, turn: number, strength: number, slot: number | null, golden: boolean) => {
    const base = context.globalAlpha;
    context.globalAlpha = base * strength;
    if (golden) for (const reach of [2, 3.6]) drawGlow(context, x, y, ballRadius * reach, colours.warning);
    if (!drawToyBall(context, x, y, turn, golden)) paintBall(context, x, y, turn, golden);
    if (slot !== null) {
        disc(context, colours.chrome, x, y, 14);
        drawMarker(context, slot, x, y, 8);
    } else if (golden) {
        disc(context, colours.warning, x, y, 15);
        drawText(context, "3", x, y, { size: sizes.body, weight: 700, colour: colours.chrome, align: "center" });
    }
    context.globalAlpha = base;
};
const paintBall = (context: Paint, x: number, y: number, turn: number, golden: boolean) => {
    context.save();
    context.translate(x, y);
    disc(context, golden ? colours.warning : terrain.lava, 0, 0, ballRadius);
    context.beginPath();
    context.arc(0, 0, ballRadius, 0, Math.PI * 2);
    context.clip();
    context.rotate(turn);
    context.strokeStyle = alpha(colours.chrome, golden ? 0.35 : 0.8);
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(-ballRadius, 0);
    context.lineTo(ballRadius, 0);
    context.moveTo(0, -ballRadius);
    context.lineTo(0, ballRadius);
    for (const way of [-1, 1]) {
        context.moveTo(way * 33 + 21, 0);
        context.arc(way * 33, 0, 21, 0, Math.PI * 2);
    }
    context.stroke();
    context.rotate(-turn);
    const light = context.createRadialGradient(-9, -11, 2, 0, 0, ballRadius);
    light.addColorStop(0, "rgba(255, 255, 255, 0.45)");
    light.addColorStop(0.5, "rgba(255, 255, 255, 0)");
    light.addColorStop(0.8, "rgba(0, 0, 0, 0.2)");
    light.addColorStop(1, `rgba(0, 0, 0, ${golden ? 0.3 : 0.6})`);
    context.fillStyle = light;
    context.fillRect(-ballRadius, -ballRadius, ballRadius * 2, ballRadius * 2);
    context.restore();
};

const drawShooter = (context: Paint, slot: number, x: number, lift: number, up: number) => {
    const { colour } = lookOf(slot);
    const hip = floorY - 34 - lift;
    if (hasToys()) alfama.cast(context, x, floorY, 40, 78, { up: lift });
    else shadow(context, x, floorY, 26 - lift * 0.2);
    for (const side of [-1, 1]) {
        line(context, colour, 6, [[x + side * 9, hip], [x + side * (10 + lift * 0.12), hip + 28]]);
        block(context, terrain.cap, x + side * (10 + lift * 0.12) - (side > 0 ? 6 : 10), hip + 25, 16, 8, 4);
        const swing = Math.sin(up * Math.PI);
        line(context, colour, 6, [[x + side * 19, hip - 22], [x + side * (mix(29, 31, up) + 5 * swing), mix(hip - 8, hip - 48, up)], [x + side * (mix(24, 17, up) + 24 * swing), mix(hip + 8, handsY + 14 - lift, up)]]);
    }
    drawMarkers(context, [{ slot, x, y: hip - 20, size: 24 }]);
};

let thrown: { clickedAt: number; shot: Shot | null } | null = null;
const holdFor = 500;
export const yourThrow = (view: HoopsView, { now, you, clickedAt, pointer }: Pick<DrawPage, "now" | "you" | "clickedAt" | "pointer">) => {
    const said = view.shooters[you ?? -1]?.shot ?? null;
    if (clickedAt !== undefined && pointer && clickedAt !== thrown?.clickedAt) {
        const at = Math.round(clickedAt);
        const last = thrown?.shot && thrown.shot.at > (said?.at ?? 0) + grace && at < thrown.shot.at + holdFor ? thrown.shot : said;
        const { spot, tries, readyAt } = standing(view, last, at);
        thrown = { clickedAt, shot: at >= readyAt && at < view.endsAt ? shotOf(spot, tries, view.spots[spot], pointer, at) : null };
    }
    const guess = thrown?.shot;
    if (!guess) return { shot: said, early: 0 };
    if (!said || said.at < guess.at - grace) return { shot: now >= guess.at && now < guess.at + holdFor ? guess : said, early: 0 };
    return { shot: said, early: said.at < guess.at + grace ? (said.at - guess.at) * (1 - ease((now - said.at - 350) / 500)) : 0 };
};

const tailFor = 100;
const drawThrown = (context: Paint, path: Point[], steps: number, aside: number, tail: number, slot: number | null, golden: boolean) => {
    if (steps < 0 || steps >= path.length - 1) return;
    const spotAt = (step: number): Spot => {
        const [before, after] = [path[Math.floor(step)], path[Math.floor(step) + 1]];
        return [mix(before.x, after.x, step % 1) + aside, mix(before.y, after.y, step % 1)];
    };
    const [spot, from] = [spotAt(steps), spotAt(Math.max(0, steps - Math.max(0, tail) / stepFor))];
    if (Math.hypot(spot[0] - from[0], spot[1] - from[1]) > 4) beam(context, golden ? colours.warning : terrain.lava, 0.5, spot, from, ballRadius * 1.7, 4);
    drawBasketball(context, ...spot, steps / 18, ease((path.length - steps) / 60), slot, golden);
};

const drawSpots = (context: Paint, view: HoopsView, at: number, tries: number, now: number) => {
    for (const stand of [at - 1, at]) {
        const share = smooth(glideOf(`stand ${stand}`, stand === at, now, fadeFor, fadeFor, Number(!at)));
        if (!share || stand < 0) continue;
        context.globalAlpha = share;
        for (const [spot, strength] of [[stand + 1, alphas.faded], [stand, alphas.others]]) ring(context, alpha(view.golds.includes(spot) ? colours.warning : terrain.cap, strength), strokes.thin, view.spots[spot], floorY + 2, 40, 13);
        for (let ball = 1; ball <= mostTries; ball++) {
            const x = view.spots[stand] + (ball - 2) * 20;
            context.globalAlpha = share * mix(0.2, 1, smooth(glideOf(`ball ${stand} ${ball}`, stand === at && ball >= tries, now)));
            disc(context, domed(context, view.golds.includes(stand) ? colours.warning : terrain.lava, x, floorY + 30, 6), x, floorY + 30, 6);
        }
    }
    context.globalAlpha = 1;
};

const dotsFor = 500;
const drawAim = (context: Paint, x: number, aim: Point, missed: Shot | null) => {
    const { speedX, speedY } = shotOf(0, 1, x, aim, 0);
    for (let after = 50; after <= dotsFor; after += 50) {
        const seconds = after / 1000;
        disc(context, alpha("#ffffff", 0.85 - after / 700), x + speedX * seconds, handsY + speedY * seconds + (gravity * seconds * seconds) / 2, 6 - after / 140);
    }
    if (!missed) return;
    const last = { x: x + missed.speedX / pull, y: handsY + missed.speedY / pull };
    for (const way of [-1, 1]) line(context, alpha(terrain.cap, 0.5), strokes.thin, [[last.x - 9, last.y - 9 * way], [last.x + 9, last.y + 9 * way]]);
};

export default {
    id: "hoops",
    title: "Hoops",
    rules: ["Aim and click to shoot", "Long shots and golden balls score 3"],
    blurb: "Aim for the swish",
    track: "stadium",
    mouse: "point",
    air: "paper",
    luckySpots: () => [[130, 300], [130, 420], [130, 540]].map(([x, y]) => ({ x, y })),

    start: (slots, random, goAt) => {
        const spots = spotsOf(random);
        return { slots, endsAt: goAt + playFor, spots, golds: goldsOf(random, spots), shooters: Object.fromEntries(slots.map((slot) => [slot, { points: 0, shot: null }])), readyAt: Object.fromEntries(slots.map((slot) => [slot, goAt])), due: {}, swishes: zeros(slots), told: false };
    },

    tick: (game, now, _positions, _lags, effects) => {
        for (const slot of game.slots) land(game, slot, now);
        const slideAt = game.endsAt - slideFor;
        if (game.told || now < slideAt - toldAhead - lead) return;
        game.told = true;
        effects.push({ kind: "sound", name: "whistle", at: slideAt - toldAhead });
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || !game.slots.includes(slot)) return;
        land(game, slot, now);
        const seenAt = Math.round(now - message.lag);
        if (seenAt < game.readyAt[slot] - pageAhead || seenAt >= game.endsAt) return;
        const at = Math.max(seenAt, game.readyAt[slot]);
        const { spot, tries } = standing(game, game.shooters[slot].shot, at);
        const x = game.spots[spot];
        const shot = shotOf(spot, tries, x, message, at);
        const flight = knownFlight(x, shot, game.endsAt);
        game.shooters[slot].shot = shot;
        game.readyAt[slot] = flight.ready;
        const worth = worthOf(game, spot);
        effects.push({ kind: "sound", name: "flap", slot, at });
        for (const hit of flight.hits) effects.push({ kind: "sound", name: hitSounds[hit.on], slot, at: hit.at });
        if (flight.in === null) return;
        game.due[slot] = { at: flight.in, worth, clean: !flight.hits.length };
        effects.push({ kind: "sound", name: worth === 3 ? "gem" : "swish", slot, at: flight.in });
    },

    view: (game) => {
        const shown = Math.max(0, ...game.slots.map((slot) => game.shooters[slot].shot?.spot ?? 0)) + 3;
        return { endsAt: game.endsAt, spots: game.spots.slice(0, shown), golds: game.golds.filter((spot) => spot < shown), shooters: Object.fromEntries(game.slots.map((slot) => [slot, game.shooters[slot]])) };
    },

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, luck }) => {
        const shooter = view.shooters[slot];
        if (!shooter) return null;
        const { spot, readyAt } = standing(view, shooter.shot, now);
        const x = view.spots[spot];
        const key = `${spot} ${shooter.shot?.at}`;
        const over = 130 + luck(`over ${key}`) * 90;
        let [speedY, seconds] = [0, 1.3];
        for (let guess = 0; guess < 3; guess++) {
            speedY = -Math.sqrt(2 * gravity * (handsY - ringAt(view.endsAt, now + seconds * 1000) + over));
            seconds = -speedY / gravity + Math.sqrt((2 * over) / gravity);
        }
        const off = 25 + (hoop.x - x) / 21;
        const turn = luck(`turn ${key}`) * Math.PI * 2;
        const far = Math.sqrt(luck(`far ${key}`)) * off;
        return { x: x + (hoop.x - x) / seconds / pull + Math.cos(turn) * far, y: handsY + speedY / pull + Math.sin(turn) * far, click: now >= readyAt + 450 + luck(`wait ${key}`) * 900 && now < view.endsAt };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const slidesIn = view.endsAt - slideFor - now;
        const ring = ringAt(view.endsAt, now) + shiverOf(slidesIn);
        const played = now - view.endsAt + playFor;
        const shooters = Object.entries(view.shooters)
            .map(([key, { shot: said }]) => {
                const slot = Number(key);
                const yours = slot === you;
                const { shot, early } = yours ? yourThrow(view, page) : { shot: said, early: 0 };
                const stands = standing(view, shot, now);
                const since = now - (stands.flight?.movesAt ?? 0);
                return { slot, yours, shot, early, ...stands, landed: since < 0 ? 1 : ease(since / armFor) };
            })
            .sort((one, other) => Number(other.yours) - Number(one.yours));
        const lineOn = (spot: number, place: number) => {
            const ahead = shooters.slice(0, place).reduce((sum, shooter) => sum + (shooter.spot === spot ? shooter.landed : shooter.spot === spot + 1 ? 1 - shooter.landed : 0), 0);
            return view.spots[spot] - 42 * Math.min(1, ahead) - 24 * Math.max(0, ahead - 1);
        };
        const mine = shooters.find((shooter) => shooter.yours);
        const dropped = Math.max(...shooters.map(({ flight }) => (flight?.in && now >= flight.in ? flight.in : -Infinity)));
        const isLisbon = drawLisbon(context, now, played, now - dropped, warmAt(played), shooters.some(({ shot, readyAt }) => shot && now < readyAt));
        if (!isLisbon) {
            drawLayer(context, "hoops", "court", paintCourt, 2.0);
            drawEvening(context, view, now);
        }
        drawLamplight(context, warmAt(played), isLisbon);
        if (mine) drawSpots(context, view, mine.spot, mine.tries, now);
        if (!drawToyBoard(context, hoop.x, ring)) {
            drawBoard(context, ring);
            drawRing(context, ring, false);
        }
        for (const [place, { slot, yours, shot, early, spot, readyAt, flight, landed }] of [...shooters.entries()].reverse()) {
            const from = lineOn(Math.max(0, spot - 1), place);
            const x = from + (lineOn(spot, place) - from) * landed;
            const lift = Math.sin(landed * Math.PI) * 60 + (yours ? 0 : (slot % 3) * 7);
            const holds = (!shot || now >= readyAt) && now < view.endsAt;
            const worn = yours ? null : slot;
            context.globalAlpha = yours ? 1 : mine ? alphas.ghost : alphas.others;
            drawShooter(context, slot, x, lift, ease(glideOf(`hands ${slot}`, holds, now, fadeFor, armFor)));
            if (holds) drawBasketball(context, x, handsY - lift, 0, shot ? ease((now - readyAt) / fadeFor) : 1, worn, view.golds.includes(spot));
            if (shot && flight) {
                const steps = (now + early - shot.at) / stepFor;
                const flown = now + early - (flight.hits.findLast((hit) => hit.at <= now)?.at ?? shot.at);
                drawThrown(context, flight.path, steps, (x - view.spots[shot.spot]) * (1 - ease(steps / 40)), yours ? Math.min(tailFor, flown, tailFor + (flight.in ?? flight.ready) - now) : 0, worn, view.golds.includes(shot.spot));
            }
            if (!shot || !flight?.in) continue;
            const age = (now - flight.in) / 2;
            drawPop(context, `+${worthOf(view, shot.spot)}`, yours ? hoop.x : x, yours ? ring - 74 : handsY - 46, age, yours ? colours.good : lookOf(slot).colour);
            if (yours && !flight.hits.length) drawPop(context, "Swish", hoop.x - 110, ring - 30, age, colours.accent);
        }
        context.globalAlpha = 1;
        if (!drawToyNet(context, hoop.x, ring, now - dropped)) {
            drawNet(context, ring, now - dropped);
            drawRing(context, ring, true);
        }
        if (mine) drawSoon(context, "The Hoop Starts to Slide", slidesIn);
        if (!mine || !page.pointer) return;
        const canThrow = now < view.endsAt && (!mine.shot || now >= mine.readyAt);
        context.globalAlpha = glideOf("aim", canThrow, now, fadeFor, 1);
        if (canThrow) drawAim(context, view.spots[mine.spot], page.pointer, mine.shot?.spot === mine.spot ? mine.shot : null);
        context.globalAlpha = 1;
        drawMarkers(context, [{ slot: mine.slot, ...page.pointer, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.shooters[slot]?.points ?? 0),

    done: (game, now) => now >= game.endsAt + grace && game.slots.every((slot) => now >= game.readyAt[slot] + showFor),

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.shooters[slot].points })),

    resultOf: (game, slot) => countText(game.shooters[slot].points, "Point"),

    award: (game) => ({
        title: "Nothing But Net",
        lines: ["The ring never felt a thing", "All net every time"],
        lowest: false,
        entries: game.slots.filter((slot) => game.swishes[slot] > 1).map((slot) => ({ slot, value: game.swishes[slot], text: countText(game.swishes[slot], "Swish", "Swishes") })),
    }),
} satisfies MiniGame<HoopsGame, HoopsView>;

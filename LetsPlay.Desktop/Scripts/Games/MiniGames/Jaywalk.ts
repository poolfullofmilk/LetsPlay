import type { DrawPage, Effect, MiniGame, MiniGameState, Point, Random, Rectangle, BySlot } from "../Contract.ts";
import { behindHost } from "../Lag.ts";
import { lookOf } from "../Players.ts";
import { between, seeded, shuffle, whole } from "../Random.ts";
import { runnerRadius, touches } from "../Runner.ts";
import { type Paint, block, disc, lamp, line, nightfall, oak, pool, shadow, shape, smoke, vignette, flood } from "../Scenery.ts";
import { type Box, alpha, alphas, boardHeight, boardWidth, colours, countText, depths, drawGlow, drawLayer, drawPop, drawShadows, drawShield, drawStill, ease, fadeFor, gap, popFor, radii, ringGap, shownFor, strokes, terrain } from "../Theme.ts";
import { zeros } from "../Rounds.ts";
import { drawLights, drawRain, drawStreet, drawStreetLife, drawTraffic, puddles, readyTraffic } from "../Toy/Places/Jaywalk.ts";

interface Car {
    offset: number;
    length: number;
}

interface Lane {
    direction: 1 | -1;
    speed: number;
    cars: Car[];
}

export interface CarBody extends Rectangle {
    lane: number;
    car: number;
}

export type Kerb = "top" | "bottom";

export interface Crossing extends Point {
    slot: number;
    at: number;
}

export interface JaywalkGame extends MiniGameState {
    goAt: number;
    endsAt: number;
    starts: { [slot: number]: Point };
    lanes: Lane[];
    goal: { [slot: number]: Kerb };
    crossings: BySlot;
    hits: BySlot;
    knocked: { [slot: number]: number | undefined };
    scored: Crossing[];
}

export interface JaywalkView {
    endsAt: number;
    goAt: number;
    starts: { [slot: number]: Point };
    lanes: Lane[];
    goal: { [slot: number]: Kerb };
    crossings: BySlot;
    knocked: { [slot: number]: number | undefined };
    scored: Crossing[];
}

export const length = 45000;

export const road = { top: 250, bottom: 850 };
export const laneCount = 6;
export const laneHeight = (road.bottom - road.top) / laneCount;
export const kerbs = { top: 104, bottom: 1000 };

export const kerbY = { top: 170, bottom: 930 };
export const startSpan: [number, number] = [360, 1560];

export const reached = { top: road.top - runnerRadius, bottom: road.bottom + runnerRadius };

export const speeds: [number, number] = [260, 520];
export const speedGap = 60;

export const loop = 2880;
export const carLengths: [number, number] = [130, 280];
export const gaps: [number, number] = [260, 520];
export const carHeight = 72;

export const quicken = 0.004;
export const stunFor = 600;
export const safeFor = 1000;

export const rewindMost = 100;
const carCount = 5;
const laneTries = 60;

const lightReach = 260;
const margin = carLengths[1] + lightReach + 20;

const walls: Rectangle[] = [{ x: 0, y: kerbs.bottom, width: boardWidth, height: boardHeight - kerbs.bottom }];

const kerbNames: Kerb[] = ["top", "bottom"];
const kerbBox: { [kerb in Kerb]: Box } = {
    top: { x: 0, y: kerbs.top, width: boardWidth, height: road.top - kerbs.top, radius: 0 },
    bottom: { x: 0, y: road.bottom, width: boardWidth, height: kerbs.bottom - road.bottom, radius: 0 },
};

const dash = { length: 48, gap: 72 };

const paints = [terrain.slate, terrain.lane, terrain.tile, terrain.drift, terrain.moss, terrain.slab, terrain.timber];

const vanFrom = 180;
const busFrom = 228;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const speedOf = (random: Random, before?: number) => {
    if (before === undefined) return whole(random, ...speeds);
    const below = Math.max(0, before - speedGap - speeds[0] + 1);
    const above = Math.max(0, speeds[1] - before - speedGap + 1);
    const drawn = whole(random, 0, below + above - 1);
    return drawn < below ? speeds[0] + drawn : before + speedGap + drawn - below;
};

const carsOf = (random: Random): Car[] => {
    const first = whole(random, 0, loop - 1);
    for (let attempt = 0; attempt < laneTries; attempt++) {
        const lengths = [...Array(carCount).keys()].map(() => whole(random, ...carLengths));
        const spaces = [...Array(carCount - 1).keys()].map(() => whole(random, ...gaps));
        const closing = loop - sum(lengths) - sum(spaces);
        if (closing < gaps[0] || closing > gaps[1]) continue;
        return lengths.map((carLength, index) => ({ offset: (first + sum(lengths.slice(0, index)) + sum(spaces.slice(0, index))) % loop, length: carLength }));
    }
    return [...Array(carCount).keys()].map((index) => ({ offset: (first + (index * loop) / carCount) % loop, length: (carLengths[0] + carLengths[1]) / 2 }));
};

export const lanesOf = (random: Random): Lane[] => {
    const first = whole(random, 0, 1);
    const lanes: Lane[] = [];
    for (let index = 0; index < laneCount; index++) lanes.push({ direction: (index + first) % 2 ? -1 : 1, speed: speedOf(random, lanes.at(-1)?.speed), cars: carsOf(random) });
    return lanes;
};

export const pacedAt = (goAt: number, time: number) => {
    const seconds = (time - goAt) / 1000;
    return seconds > 0 ? seconds + quicken * seconds ** 2 : seconds;
};

export const carsAt = (lanes: readonly Lane[], goAt: number, time: number): CarBody[] => {
    const paced = pacedAt(goAt, time);
    return lanes.flatMap((lane, index) =>
        lane.cars.map((car, place) => ({
            x: ((((car.offset + lane.direction * lane.speed * paced) % loop) + loop) % loop) - margin,
            y: road.top + index * laneHeight + (laneHeight - carHeight) / 2,
            width: car.length,
            height: carHeight,
            lane: index,
            car: place,
        })),
    );
};

const startsOf = (slots: number[]): { [slot: number]: Point } =>
    Object.fromEntries(slots.map((slot, place) => [slot, { x: Math.round(startSpan[0] + ((place + 0.5) * (startSpan[1] - startSpan[0])) / slots.length), y: kerbY.bottom }]));

const safeUntil = (knocked: number | undefined) => (knocked ?? -Infinity) + safeFor;

const knock = (game: JaywalkGame, slot: number, position: Point, now: number, effects: Effect[]) => {
    const at = Math.round(now);
    game.hits[slot] += 1;
    game.knocked[slot] = at;
    effects.push({ kind: "stun", slot, until: at + stunFor }, { kind: "snap", slot, x: Math.round(position.x), y: kerbY[game.goal[slot] === "top" ? "bottom" : "top"] }, { kind: "sound", name: "boom", slot });
};

const shop = (context: Paint, left: number, width: number, wall: string, cloth: string, lit: boolean) => {
    const glass = width - 78;
    block(context, wall, left, -10, width, 112, 8);
    block(context, terrain.timber, left + 10, 30, glass + 8, 66, 3);
    block(context, lit ? colours.warning : terrain.water, left + 14, 34, glass, 58, 2);
    for (let shelf = 0; shelf < glass / 22 - 1; shelf++) block(context, alpha(colours.chrome, lit ? 0.5 : alphas.tint), left + 20 + shelf * 22, 92 - (14 + ((shelf * 7 + left) % 17)), 14, 14 + ((shelf * 7 + left) % 17), 4);
    block(context, terrain.timber, left + width - 52, 38, 34, 64, 3);
    block(context, lit ? terrain.gold : terrain.water, left + width - 46, 44, 22, 26, 2);
    for (let stripe = 0; stripe < (glass + 20) / 16 - 1; stripe++) {
        block(context, stripe % 2 ? terrain.sail : cloth, left + 6 + stripe * 16, 26, 16, 22, 0);
        disc(context, stripe % 2 ? terrain.sail : cloth, left + 14 + stripe * 16, 48, 8, 6);
    }
};

const busStop = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 92);
    block(context, alpha(terrain.shallows, alphas.soft), x - 78, y - 76, 156, 66, 3);
    for (const side of [-80, -4, 74]) block(context, terrain.crag, x + side, y - 78, 6, 78, 1);
    for (const along of [-50, 28]) line(context, alpha(terrain.cap, alphas.tint), 7, [[x + along, y - 18], [x + along + 26, y - 70]], "butt");
    block(context, terrain.plank, x - 58, y - 28, 116, 7, 2);
    for (const leg of [-48, 42]) block(context, terrain.crag, x + leg, y - 22, 5, 20, 1);
    block(context, terrain.slate, x - 92, y - 92, 184, 18, 5);
    block(context, terrain.drift, x - 92, y - 92, 184, 6, 3);
    block(context, terrain.crag, x + 106, y - 96, 5, 96, 1);
    disc(context, terrain.slate, x + 108, y - 98, 17);
    disc(context, terrain.sail, x + 108, y - 98, 13);
    block(context, terrain.slate, x + 100, y - 103, 16, 10, 2);
};

const hydrant = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 14);
    block(context, terrain.tile, x - 8, y - 30, 16, 30, 3);
    block(context, terrain.tile, x - 14, y - 23, 28, 8, 3);
    disc(context, terrain.tile, x, y - 30, 9, 7);
    block(context, terrain.sail, x - 10, y - 13, 20, 3, 1);
};

const bench = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 46);
    for (const slat of [-34, -26, -15]) block(context, slat === -15 ? terrain.plank : terrain.trunk, x - 42, y + slat, 84, 6, 2);
    for (const leg of [-36, 31]) block(context, terrain.crag, x + leg, y - 34, 5, 34, 1);
};

const streetLamps = [150, 620, 1180, 1660];

const paintStreet = (context: Paint) => {
    const random = seeded(37);
    flood(context, terrain.cliff);
    for (const { y, height } of [{ ...kerbBox.top, height: 160 }, { ...kerbBox.bottom, height: 230 }]) {
        context.fillStyle = terrain.slab;
        context.fillRect(0, y, boardWidth, height);
        for (let row = 0; row < height / 40; row++)
            for (let x = (row % 2) * -38; x < boardWidth; x += 76) block(context, alpha(random() < 0.5 ? terrain.ruin : terrain.rock, between(random, 0.3, 0.75)), x + 1, y + row * 40 + 1, 74, 38, 3);
    }
    for (const [left, width, wall, cloth, lit] of [[-20, 250, terrain.tile, terrain.sand, 0], [230, 200, terrain.plaster, terrain.moss, 1], [430, 210, terrain.slate, terrain.tile, 1], [640, 220, terrain.sand, terrain.slate, 0], [860, 230, terrain.tile, terrain.moss, 1], [1090, 230, terrain.plaster, terrain.slate, 0], [1320, 200, terrain.slate, terrain.gold, 1], [1520, 210, terrain.sand, terrain.tile, 1], [1730, 210, terrain.plaster, terrain.moss, 0]] as const) shop(context, left, width, wall, cloth, lit === 1);
    context.fillStyle = terrain.shade;
    context.fillRect(0, road.top, boardWidth, road.bottom - road.top);
    for (let speck = 0; speck < 1300; speck++) disc(context, alpha(random() < 0.5 ? terrain.cliff : colours.chrome, 0.45), random() * boardWidth, between(random, road.top + 4, road.bottom - 4), between(random, 1, 2.4));
    for (let lane = 0; lane < laneCount; lane++) for (const track of [26, 74]) block(context, alpha(colours.chrome, alphas.tint), 0, road.top + lane * laneHeight + track - 8, boardWidth, 16, 0);
    for (const [x, y, size] of puddles) pool(context, alpha(terrain.shallows, alphas.soft), [[x - 70 * size, y], [x - 30 * size, y - 20 * size], [x + 34 * size, y - 15 * size], [x + 76 * size, y + 3 * size], [x + 22 * size, y + 20 * size], [x - 40 * size, y + 17 * size]]);
    for (const [x, y] of [[480, 350], [1280, 650], [1800, 450]]) {
        disc(context, colours.chrome, x, y, 27, 22);
        disc(context, terrain.cliff, x, y - 1, 24, 19);
        for (const slot of [-9, 0, 9]) block(context, colours.chrome, x - 13, y + slot - 2, 26, 3, 1);
    }
    context.fillStyle = alpha(terrain.sail, alphas.soft);
    context.beginPath();
    for (let lane = 1; lane < laneCount; lane++) for (let x = dash.gap / 2; x < boardWidth; x += dash.length + dash.gap) context.roundRect(x, road.top + lane * laneHeight - strokes.ring / 2, dash.length, strokes.ring, strokes.hair);
    context.fill();
    for (const [y, shade] of [[road.top - 12, road.top], [road.bottom, road.bottom - 10]]) {
        block(context, alpha(colours.chrome, 0.4), 0, shade, boardWidth, 10, 0);
        for (let x = -20; x < boardWidth; x += 60) block(context, terrain.capShade, x + 1, y, 58, 12, 2);
    }
    for (let x = 90; x < boardWidth; x += 560) for (const y of [road.top + 2, road.bottom - 14]) for (let slot = 0; slot < 5; slot++) block(context, colours.chrome, x + slot * 9, y, 5, 12, 1);
    block(context, terrain.tile, 0, 1034, boardWidth, 60, 0);
    block(context, terrain.slab, 0, 1026, boardWidth, 12, 2);
    for (const x of [40, 424, 846, 1310, 1890]) oak(context, x, 158, 1.3);
    for (const [x, y, size] of [[1880, 1010, 1.3], [330, 1030, 0.8]]) oak(context, x, y, size);
    nightfall(context, 0.34, 0.2);
    for (const [x, width] of [[244, 122], [444, 132], [874, 152], [1334, 122], [1534, 132]]) {
        block(context, alpha(colours.warning, alphas.faded), x, 52, width, 40, 2);
        shape(context, alpha(colours.warning, 0.12), [[x, 102], [x + width, 102], [x + width + 34, 190], [x - 34, 190]]);
    }
    for (const x of streetLamps) {
        lamp(context, x, 236, 116);
        context.save();
        context.translate(x, 250);
        context.scale(1, 0.5);
        context.globalAlpha = alphas.soft;
        drawGlow(context, 0, 0, 250, colours.warning);
        context.restore();
    }
    busStop(context, 130, 1004);
    hydrant(context, 1640, 996);
    bench(context, 1760, 1004);
    vignette(context, 0.35);
};

const drawWet = (context: Paint, now: number, isStreet: boolean) => {
    context.lineWidth = strokes.hair;
    for (const [index, [x, y, size]] of puddles.entries()) {
        for (let drop = 0; drop < 2; drop++) {
            const fallen = now / 900 + index * 0.37 + drop * 0.5;
            const grown = fallen % 1;
            const which = Math.floor(fallen) * 7 + drop;
            context.strokeStyle = alpha(terrain.cap, 0.3 * (1 - grown));
            const [dropX, dropY] = [x + Math.sin(which * 2.1) * 38 * size, y + Math.sin(which * 3.7) * 7 * size];
            context.beginPath();
            for (const reach of [3 + grown * 14, 1 + grown * 8]) {
                context.moveTo(dropX + reach, dropY);
                context.ellipse(dropX, dropY, reach, reach / 2, 0, 0, Math.PI * 2);
            }
            context.stroke();
        }
    }
    if (!isStreet) smoke(context, 1800, 440, now, 1.1);
};

const drawGoal = (context: CanvasRenderingContext2D, view: JaywalkView, page: DrawPage) => {
    const goal = page.you === undefined ? undefined : view.goal[page.you];
    if (page.you === undefined || !goal) return;
    const shown = ease(shownFor("jaywalkGoal", `${view.goAt} ${goal}`, page.now) / fadeFor);
    const flipped = (view.crossings[page.you] ?? 0) > 0;
    for (const kerb of kerbNames) {
        const strength = kerb === goal ? shown : flipped ? 1 - shown : 0;
        if (strength <= 0) continue;
        const box = kerbBox[kerb];
        context.globalAlpha = strength;
        context.fillStyle = colours.tonal;
        context.fillRect(box.x, box.y, box.width, box.height);
        context.fillStyle = colours.accent;
        context.fillRect(box.x, kerb === "top" ? road.top - strokes.thin : road.bottom, box.width, strokes.thin);
    }
    context.globalAlpha = 1;
};

const drawCar = (context: Paint, car: CarBody) => {
    const { width, height } = car;
    const body = paints[(car.lane * 5 + car.car * 2) % paints.length];
    drawStill(context, `car ${body} ${width} ${height}`, [width / 2, height / 2, width + 8, height + 8], (still) => {
        still.translate(-width / 2, -height / 2);
        const roof = alpha(terrain.cap, 0.26);
        block(still, body, 0, 0, width, height, radii.inner);
        block(still, terrain.shadow, 0, height * 0.68, width, height * 0.32, radii.inner);
        block(still, alpha(terrain.cap, alphas.tint), 6, 2, width - 14, 4, 2);
        if (width >= busFrom) {
            for (let x = 14; x < width - 40; x += 25) for (const y of [4, height - 11]) block(still, terrain.water, x, y, 19, 7, 2);
            block(still, roof, 8, 14, width - 34, height - 28, 6);
            for (const x of [0.18, 0.56]) block(still, terrain.shadow, width * x, height / 2 - 12, 34, 24, 4);
            block(still, terrain.water, width - 22, 9, 13, height - 18, 4);
        } else if (width >= vanFrom) {
            block(still, roof, 5, 6, width * 0.66, height - 12, 5);
            for (let rib = 1; rib < 5; rib++) block(still, terrain.shadow, 5 + (width * 0.66 * rib) / 5, 8, 3, height - 16, 0);
            block(still, terrain.water, width * 0.74, 8, width * 0.1, height - 16, 5);
        } else {
            block(still, terrain.water, width * 0.15, 9, width * 0.56, height - 18, 9);
            block(still, body, width * 0.25, 11, width * 0.32, height - 22, 6);
            block(still, roof, width * 0.25, 11, width * 0.32, height - 22, 6);
            for (const y of [height * 0.3, height * 0.7]) line(still, terrain.shadow, 2, [[width * 0.75, y], [width - 10, y]]);
        }
        for (const y of [5, height - 19]) {
            block(still, colours.warning, width - 10, y, 8, 14, 3);
            block(still, terrain.cap, width - 6, y + 3, 4, 8, 2);
            block(still, colours.danger, 2, y, 6, 14, 2);
        }
    });
};

const drawCars = (context: Paint, view: JaywalkView, cars: readonly CarBody[], isStreet: boolean) => {
    const facing = (car: CarBody, paint: () => void) => {
        const forward = view.lanes[car.lane].direction === 1;
        context.save();
        context.translate(forward ? car.x : car.x + car.width, car.y);
        context.scale(forward ? 1 : -1, 1);
        paint();
        context.restore();
    };
    const thrown = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    thrown.addColorStop(0, "rgba(255, 244, 214, 0.34)");
    thrown.addColorStop(0.5, "rgba(255, 244, 214, 0.13)");
    thrown.addColorStop(1, "rgba(255, 244, 214, 0)");
    context.fillStyle = thrown;
    if (isStreet) drawLights(context, cars, view.lanes);
    else for (const car of cars)
        facing(car, () => {
            context.translate(car.width + 70, car.height / 2);
            context.scale(lightReach - 80, car.height * 0.62);
            context.beginPath();
            context.arc(0, 0, 1, 0, Math.PI * 2);
            context.fill();
        });
    for (const car of cars) {
        if (drawTraffic(context, car, view.lanes[car.lane].direction)) continue;
        drawShadows(context, [{ x: car.x, y: car.y, width: car.width, height: car.height, radius: radii.inner }], depths.panel);
        facing(car, () => drawCar(context, car));
    }
};

export default {
    id: "jaywalk",
    title: "Jaywalk",
    rules: ["Cross the road and back", "A car knocks you back to the curb"],
    blurb: "Dash across the traffic",
    track: "arcade",
    mouse: "run",
    twists: "all",

    start: (slots, random, goAt) => ({
        slots,
        goAt,
        endsAt: goAt + length,
        starts: startsOf(shuffle(random, slots)),
        lanes: lanesOf(random),
        goal: Object.fromEntries(slots.map((slot): [number, Kerb] => [slot, "top"])),
        crossings: zeros(slots),
        hits: zeros(slots),
        knocked: {},
        scored: [],
    }),

    tick: (game, now, positions, lags, effects) => {
        for (const slot of game.slots) {
            const position = positions[slot];
            if (!position || game.away?.has(slot)) continue;
            if (now >= safeUntil(game.knocked[slot]) && carsAt(game.lanes, game.goAt, now - behindHost(lags, slot, rewindMost)).some((car) => touches(position, runnerRadius, car))) {
                knock(game, slot, position, now, effects);
                continue;
            }
            const goal = game.goal[slot];
            if (goal === "top" ? position.y > reached.top : position.y < reached.bottom) continue;
            game.goal[slot] = goal === "top" ? "bottom" : "top";
            game.crossings[slot] += 1;
            game.scored.push({ slot, x: Math.round(position.x), y: Math.round(position.y), at: Math.round(now) });
            effects.push({ kind: "sound", name: "coin", slot });
        }
        if (game.scored.length) game.scored = game.scored.filter((crossing) => now < crossing.at + popFor);
    },

    view: (game) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        starts: game.starts,
        lanes: game.lanes,
        goal: game.goal,
        crossings: game.crossings,
        knocked: game.knocked,
        scored: game.scored,
    }),

    marks: (game, now) => Object.fromEntries(game.slots.map((slot) => [slot, { ghost: true, stunned: now < (game.knocked[slot] ?? -Infinity) + stunFor }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls }),

    bot: (view, page) => {
        if (page.now < view.goAt || page.luck(`pause ${Math.floor(page.now / 350)}`) < 0.12) return null;
        const goal = view.goal[page.slot];
        const way = goal === "top" ? -1 : 1;
        const finish = kerbY[goal] + way * 60;
        const onKerb = page.at.y < reached.top || page.at.y > reached.bottom;
        const bold = page.luck(`bold ${Math.floor(page.now / 500)}`) < 0.08;
        const blocked = [...Array(18).keys()].some((sample) => {
            const spot = { x: page.at.x, y: page.at.y + way * Math.min(sample * 45, Math.abs(finish - page.at.y)) };
            return carsAt(view.lanes, view.goAt, page.now + sample * 50).some((car) => touches(spot, runnerRadius + 12, car));
        });
        return onKerb && blocked && !bold ? null : { x: page.at.x, y: finish };
    },

    draw: (context, view, page) => {
        const now = page.now;
        const cars = carsAt(view.lanes, view.goAt, now).filter((car) => car.x < boardWidth + lightReach && car.x + car.width > -lightReach);
        const isStreet = drawStreet(context);
        if (!isStreet) drawLayer(context, "jaywalk", "street", paintStreet, 2.0);
        if (now < view.goAt) readyTraffic(context, view.lanes);
        drawWet(context, now, isStreet);
        if (isStreet) drawStreetLife(context, now);
        drawGoal(context, view, page);
        drawCars(context, view, cars, isStreet);
        if (isStreet) drawRain(context, now);
        const strengthOf = (slot: number) => (page.you === undefined || !view.goal[page.you] || slot === page.you ? 1 : alphas.ghost);
        for (const [key, position] of Object.entries(page.positions ?? {})) {
            context.globalAlpha = strengthOf(Number(key));
            if (position) drawShield(context, key, safeUntil(view.knocked[Number(key)]), now, position.x, position.y, runnerRadius + ringGap);
        }
        for (const crossing of view.scored) {
            context.globalAlpha = strengthOf(crossing.slot);
            drawPop(context, "+1", crossing.x, crossing.y - runnerRadius - gap, now - crossing.at, lookOf(crossing.slot).colour);
        }
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => String(view.crossings[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.crossings[slot] })),

    resultOf: (game, slot) => countText(game.crossings[slot], "Crossing"),

    award: (game) => ({
        title: "Speed Bump",
        lines: ["The traffic barely noticed", "Looked the wrong way every time"],
        lowest: false,
        entries: game.slots.filter((slot) => game.hits[slot] > 0).map((slot) => ({ slot, value: game.hits[slot], text: countText(game.hits[slot], "Hit") })),
    }),
} satisfies MiniGame<JaywalkGame, JaywalkView>;

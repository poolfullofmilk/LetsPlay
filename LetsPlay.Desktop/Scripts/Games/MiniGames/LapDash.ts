import type { DrawPage, Effect, MiniGame, MiniGameState, Pillar, Point, Positions, Random, BySlot, SomeSlots } from "../Contract.ts";
import { behindHost } from "../Lag.ts";
import { angleBetween, apart, clamp } from "../Geometry.ts";
import { traceSoft } from "../Outline.ts";
import { drawShape, lookOf, yoursLast } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { runnerRadius } from "../Runner.ts";
import { block, disc, lamp, line, mountain, oak, pine, pool, shade, shadow, shape, rocks, type Paint, type Spot, vignette, tent, flood, ring } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawBoxes, drawGlow, drawLayer, drawShield, drawProgressRing, drawText, ease, fadeFor, fadeOutFor, glideOf, namedPills, radii, ringGap, shownFor, sizes, strokes, swell, terrain } from "../Theme.ts";
import { zeros } from "../Rounds.ts";
import { lightUp } from "../Toy/Light.ts";
import type { Lane } from "../Toy/RaceTrack.ts";
import { drawCrown, drawItemBox, drawSlick, drawTrack, keepSlicks, slickDiscs } from "../Toy/Places/LapDash.ts";
import { layAhead } from "../Toy/Toys.ts";
import { drawStill } from "../Toy/TrailProps.ts";
import { blast } from "../TreasureTrail/Bursts.ts";
import { drawFlame, drawProp } from "../TreasureTrail/Props.ts";

const oilColour = "#a78bfa";

export type Item = "oil" | "turbo" | "shield" | "bubble" | "magnet" | "rocket" | "storm";

interface Slick extends Point {
    by: number;
    at: number;
}

interface Bubble {
    by: number;
    at: number;
    from: number;
    across: number;
}

interface Rocket {
    by: number;
    to: number;
    at: number;
    from: number;
    across: number;
    burst?: Point & { at: number };
}

interface Strike {
    at: number;
    hit?: boolean;
}

interface Boost {
    speed: number;
    until: number;
    to?: number;
}

export interface LapDashGame extends MiniGameState {
    random: Random;
    endsAt: number;
    starts: { [slot: number]: Point };
    track: number;
    progress: BySlot;
    last: SomeSlots;
    laps: BySlot;
    held: { [slot: number]: Item | undefined };
    boosts: { [slot: number]: Boost | undefined };
    shields: SomeSlots;
    spins: SomeSlots;
    caught: SomeSlots;
    tucked: SomeSlots;
    slips: SomeSlots;
    taken: { [box: number]: number };
    slicks: { [id: number]: Slick | undefined };
    bubbles: { [id: number]: Bubble | undefined };
    rockets: { [id: number]: Rocket | undefined };
    strikes: { [slot: number]: Strike | undefined };
    nextId: number;
    signalled: { [slot: number]: boolean | undefined };
    pauses: { [pair: string]: number | undefined };
    tricks: BySlot;
}

interface LapDashView {
    endsAt: number;
    starts: { [slot: number]: Point };
    track: number;
    laps: BySlot;
    held: { [slot: number]: Item | undefined };
    boosts: { [slot: number]: Boost | undefined };
    shields: SomeSlots;
    spins: SomeSlots;
    caught: SomeSlots;
    slips: SomeSlots;
    taken: { [box: number]: number };
    slicks: { [id: number]: Slick | undefined };
    bubbles: { [id: number]: Bubble | undefined };
    rockets: { [id: number]: Rocket | undefined };
    strikes: { [slot: number]: Strike | undefined };
}

export const length = 50000;

export const speed = 560;
export const slipSpeed = 640;
export const padSpeed = 760;
export const turboSpeed = 860;
export const spinSpeed = 280;
export const turn = 5;
const slippery = 1.6;

export const roadHalf = 84;
const barrierRadius = 20;
const barrierEvery = 24;

const gridAcross = [-54, -18, 18, 54];
const gridApart = 44;

const padReach = 56;
export const padFor = 600;
export const padBehindFor = 1100;
export const behindFull = 1600;

const boxAcross = [-46, 0, 46];
const boxReach = 34;
export const boxRest = 2000;
export const turboFor = 1100;
export const shieldFor = 8000;

const slickReach = 34;
export const slickBack = 50;
export const slickLead = 150;
export const slickOwn = 1000;
export const slickFor = 10000;
export const spinFor = 800;

export const spinRest = 1000;
const spinPush = 260;

export const bubbleSpeed = 1100;
export const bubbleFor = 1400;
export const bubbleRadius = 24;
export const caughtSpeed = 380;
export const caughtFor = 900;

export const pullSpeed = 820;
const pullFor = 2200;
export const pullLeast = 800;
const pullUntil = 64;

const rocketSpeed = 1100;
const rocketFor = 3000;
export const rocketLead = 900;
const rocketReach = 38;
const burstFor = 1000;

export const strikeLead = 1000;
export const strikeFor = 2000;
export const strikeSpeed = 400;

export const slipReach = 180;
const slipAcross = 44;
export const slipAfter = 500;
export const slipFor = 900;

export const nudge = 240;
const nudgePause = 400;

export const lagMost = 100;

const snapReach = 200;

type Corner = readonly [x: number, y: number, radius: number];

interface Sample extends Point {
    heading: number;
}

interface Plan {
    id: string;
    corners: readonly Corner[];
    line: Point;
    pads: readonly (readonly [share: number, across: number])[];
    rows: readonly number[];
}

const plans: Plan[] = [
    {
        id: "forest",
        corners: [[250, 900, 170], [128, 540, 200], [270, 180, 170], [760, 180, 125], [760, 650, 130], [1020, 650, 130], [1020, 180, 125], [1790, 180, 130], [1790, 350, 110], [1665, 530, 130], [1790, 710, 110], [1790, 900, 130]],
        line: { x: 1240, y: 900 },
        pads: [[0.12, 0], [0.5, 34], [0.93, -34]],
        rows: [0.24, 0.56, 0.83],
    },
    {
        id: "harbour",
        corners: [[480, 180, 120], [480, 470, 120], [125, 540, 125], [125, 905, 125], [880, 905, 120], [880, 540, 120], [1340, 470, 120], [1340, 905, 120], [1790, 905, 125], [1790, 180, 125]],
        line: { x: 1180, y: 180 },
        pads: [[0.1, 30], [0.4, -30], [0.82, 0]],
        rows: [0.2, 0.52, 0.94],
    },
    {
        id: "canyon",
        corners: [[300, 905, 230], [110, 560, 230], [230, 178, 190], [720, 178, 260], [960, 560, 170], [1240, 178, 260], [1800, 178, 190], [1800, 600, 170], [1435, 650, 120], [1380, 905, 150], [850, 838, 600]],
        line: { x: 900, y: 845 },
        pads: [[0.27, 30], [0.56, 0], [0.8, -30]],
        rows: [0.14, 0.42, 0.68],
    },
    {
        id: "summit",
        corners: [[125, 905, 120], [125, 665, 112], [850, 650, 110], [850, 420, 112], [300, 415, 112], [300, 178, 112], [1500, 178, 170], [1800, 400, 190], [1490, 660, 180], [1510, 905, 120]],
        line: { x: 1000, y: 905 },
        pads: [[0.09, 0], [0.53, 30], [0.78, -30]],
        rows: [0.2, 0.46, 0.88],
    },
    {
        id: "candy",
        corners: [[330, 905, 190], [105, 540, 230], [330, 178, 190], [720, 178, 170], [840, 425, 130], [1080, 425, 130], [1200, 178, 170], [1590, 178, 190], [1815, 540, 230], [1590, 905, 190], [1200, 905, 170], [1080, 658, 130], [840, 658, 130], [720, 905, 170]],
        line: { x: 450, y: 905 },
        pads: [[0.16, 0], [0.5, 30], [0.83, -30]],
        rows: [0.26, 0.6, 0.94],
    },
];

const stepLength = 10;
const samplesOf = ({ corners, line }: Plan): Sample[] => {
    const bends = corners.map(([x, y, radius], index) => {
        const [beforeX, beforeY] = corners.at(index - 1)!;
        const [afterX, afterY] = corners[(index + 1) % corners.length];
        const into = Math.atan2(y - beforeY, x - beforeX);
        const turned = angleBetween(into, Math.atan2(afterY - y, afterX - x));
        const cut = radius * Math.tan(Math.abs(turned) / 2);
        return { radius, into, turned, x: x - Math.cos(into) * cut, y: y - Math.sin(into) * cut };
    });
    const walked: Sample[] = [];
    for (const [index, bend] of bends.entries()) {
        const side = Math.sign(bend.turned);
        const steps = Math.ceil(Math.abs(bend.turned) * bend.radius);
        for (let step = 0; step <= steps; step++) {
            const heading = bend.into + (bend.turned * step) / steps;
            walked.push({ x: bend.x + (Math.sin(heading) - Math.sin(bend.into)) * bend.radius * side, y: bend.y - (Math.cos(heading) - Math.cos(bend.into)) * bend.radius * side, heading });
        }
        const last = walked.at(-1)!;
        const next = bends[(index + 1) % bends.length];
        const straight = apart(next, last);
        for (let along = 1; along < straight; along++) walked.push({ x: last.x + Math.cos(last.heading) * along, y: last.y + Math.sin(last.heading) * along, heading: last.heading });
    }
    const count = Math.round(walked.length / stepLength);
    const even = [...Array(count).keys()].map((index) => walked[Math.floor((index * walked.length) / count)]);
    const first = even.reduce((best, sample, index) => (apart(sample, line) < apart(even[best], line) ? index : best), 0);
    return [...even.slice(first), ...even.slice(0, first)];
};

interface Place {
    along: number;
    across: number;
    heading: number;
}

interface Track extends Plan {
    samples: Sample[];
    lap: number;
    walls: Pillar[];
    flow: number[];
    boosters: Sample[];
    boxes: Point[];
    open: Point[];
    steer: { turn: number; heading: number };
    sliding: { turn: number; heading: number };
}

type Line = Pick<Track, "samples" | "lap">;

const placeIndex = ({ samples, lap }: Line, along: number) => Math.floor((((along % lap) + lap) % lap) / (lap / samples.length)) % samples.length;

export const spotAt = (line: Line, along: number, across = 0): Sample => {
    const { x, y, heading } = line.samples[placeIndex(line, along)];
    const rest = (((along % line.lap) + line.lap) % line.lap) % (line.lap / line.samples.length);
    return { x: x + Math.cos(heading) * rest - Math.sin(heading) * across, y: y + Math.sin(heading) * rest + Math.cos(heading) * across, heading };
};

export const placeOf = ({ samples, lap }: Line, point: Point): Place => {
    let nearest = Infinity;
    let found = 0;
    for (let index = 0; index < samples.length; index++) {
        const distance = (samples[index].x - point.x) ** 2 + (samples[index].y - point.y) ** 2;
        if (distance >= nearest) continue;
        nearest = distance;
        found = index;
    }
    const { x, y, heading } = samples[found];
    const ahead = (point.x - x) * Math.cos(heading) + (point.y - y) * Math.sin(heading);
    return { along: (found * lap) / samples.length + ahead, across: (point.y - y) * Math.cos(heading) - (point.x - x) * Math.sin(heading), heading };
};

export const gapAlong = (lap: number, from: number, to: number): number => ((((to - from) % lap) + lap * 1.5) % lap) - lap / 2;

const trackOf = (plan: Plan): Track => {
    const samples = samplesOf(plan);
    const lap = samples.reduce((sum, sample, index) => sum + Math.hypot(sample.x - samples.at(index - 1)!.x, sample.y - samples.at(index - 1)!.y), 0);
    const line = { samples, lap };
    const edge = roadHalf + barrierRadius;
    const walls: Pillar[] = [];
    for (const across of [-edge, edge]) {
        let last: Point | null = null;
        for (let along = lap; along > 0; along -= 2) {
            const { x, y } = spotAt(line, along, across);
            if ((last && Math.hypot(x - last.x, y - last.y) < barrierEvery) || samples.some((sample) => Math.hypot(sample.x - x, sample.y - y) < edge - 1)) continue;
            last = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
            walls.push({ ...last, radius: barrierRadius });
        }
    }
    const pull = samples.map((_, index) => {
        const bend = angleBetween(samples.at(index - 3)!.heading, samples[(index + 3) % samples.length].heading);
        return Math.sign(bend) * Math.min(46, Math.abs(bend) * 140);
    });
    const flow = pull.map((_, index) => Array.from({ length: 33 }, (_, near) => pull[(index + near - 16 + pull.length) % pull.length]).reduce((sum, each) => sum + each / 33, 0));
    const heading = samples[0].heading;
    const boosters = plan.pads.map(([share, across]) => spotAt(line, share * lap, across));
    const boxes = plan.rows.flatMap((share) => boxAcross.map((across) => spotAt(line, share * lap, across)));
    return {
        ...plan,
        ...line,
        walls,
        flow,
        boosters,
        boxes,
        open: samples.filter((spot) => [...boosters, ...boxes].every((other) => apart(spot, other) > 110)),
        steer: { turn, heading },
        sliding: { turn: slippery, heading },
    };
};

export const tracks: Track[] = plans.map(trackOf);

const decimal = (laps: number) => (Math.round(laps * 10) / 10 || 0).toFixed(1);
export const lapsText = (laps: number): string => `${decimal(laps)} ${decimal(laps) === "1.0" ? "Lap" : "Laps"}`;

const ordinals = ["th", "st", "nd", "rd"];
export const placeText = (place: number): string => `${place}${ordinals[place] ?? "th"}`;
const placeIn = (laps: BySlot, slot: number) => 1 + Object.values(laps).filter((other) => other > (laps[slot] ?? 0)).length;

const behindOf = (game: LapDashGame, slot: number) => Math.min(1, (Math.max(...game.slots.map((other) => game.progress[other])) - game.progress[slot]) / behindFull);

const rollItem = (random: Random, behind: number): Item => {
    const chances: [item: Item, chance: number][] = behind
        ? [["oil", 0.2 - 0.18 * behind], ["shield", 0.22 - 0.18 * behind], ["turbo", 0.13 + 0.2 * behind], ["bubble", 0.2], ["rocket", 0.24], ["magnet", 0.22 + 0.12 * behind], ["storm", 0.05 + 0.35 * behind]]
        : [["oil", 0.5], ["shield", 0.38], ["turbo", 0.12]];
    let left = random() * chances.reduce((sum, [, chance]) => sum + chance, 0);
    return (chances.find(([, chance]) => (left -= chance) < 0) ?? chances[0])[0];
};

export const bubbleAt = (track: Line, { from, across, at }: Bubble, now: number) => spotAt(track, from + ((now - at) * bubbleSpeed) / 1000, across);

const rocketLeft = (track: Line, { at, from }: Rocket, now: number, target: Place) => ((((target.along - from + 90) % track.lap) + track.lap) % track.lap) - 90 - rocketReach - ((now - at) * rocketSpeed) / 1000;

const rocketAt = (track: Line, rocket: Rocket, now: number, target?: Place): Sample => {
    const { at, from, across } = rocket;
    const left = target ? rocketLeft(track, rocket, now, target) : Infinity;
    return spotAt(track, from + ((now - at) * rocketSpeed) / 1000 + Math.min(0, left), across + ((target?.across ?? 0) - across) * ease(1 - left / 500));
};

const isStruck = ({ strikes, shields }: Pick<LapDashView, "strikes" | "shields">, slot: number, now: number): boolean => {
    const strike = strikes[slot];
    return Boolean(strike && now >= strike.at && now < strike.at + strikeFor && (strike.hit ?? (shields[slot] ?? 0) <= strike.at));
};

const isResting = (game: LapDashGame, slot: number, now: number): boolean => game.spins[slot] !== undefined || game.caught[slot] !== undefined || now >= (game.strikes[slot]?.at ?? Infinity);

const boost = (game: LapDashGame, slot: number, to: number, until: number, now: number) => {
    const running = game.boosts[slot];
    if (running && running.until > now && running.speed > to) return;
    game.boosts[slot] = { speed: to, until: Math.round(until) };
};

const needsRival: readonly Item[] = ["magnet", "rocket", "storm"];

const useItem = (game: LapDashGame, slot: number, at: Place, present: readonly number[], now: number, late: number, effects: Effect[]) => {
    const item = game.held[slot];
    if (!item) return;
    const ahead = present.filter((other) => game.progress[other] > game.progress[slot]).sort((one, other) => game.progress[one] - game.progress[other]);
    if (needsRival.includes(item) && !ahead.length) return void effects.push({ kind: "sound", name: "miss", slot });
    delete game.held[slot];
    if ((item === "turbo" || item === "magnet") && isStruck(game, slot, now)) delete game.strikes[slot];
    if (item === "turbo") boost(game, slot, turboSpeed, now + turboFor + late, now);
    else if (item === "magnet") game.boosts[slot] = { speed: pullSpeed, until: Math.round(now + pullFor + late), to: ahead[0] };
    else if (item === "rocket") game.rockets[game.nextId++] = { by: slot, to: ahead[0], at: Math.round(now), from: Math.round(at.along + runnerRadius), across: Math.round(at.across) };
    else if (item === "storm") for (const other of ahead) game.strikes[other] ??= { at: Math.round(now + strikeLead) };
    else if (item === "shield") game.shields[slot] = Math.round(now + shieldFor);
    else if (item === "bubble") game.bubbles[game.nextId++] = { by: slot, at: Math.round(now), from: Math.round(at.along + runnerRadius), across: Math.round(clamp(at.across, bubbleRadius - roadHalf, roadHalf - bubbleRadius)) };
    else {
        const spot = spotAt(tracks[game.track], at.along - slickBack, clamp(at.across, slickReach - roadHalf, roadHalf - slickReach));
        game.slicks[game.nextId++] = { x: Math.round(spot.x), y: Math.round(spot.y), by: slot, at: Math.round(now + slickLead) };
    }
    if (item === "storm") return void effects.push({ kind: "sound", name: "quake" }, { kind: "sound", name: "thunder", at: Math.round(now + strikeLead) });
    effects.push({ kind: "sound", name: item === "oil" ? "splash" : item === "bubble" ? "balloon" : item, ...(needsRival.includes(item) ? {} : { slot }) });
};

const spin = (game: LapDashGame, slot: number, at: Place, now: number, late: number, effects: Effect[]) => {
    game.spins[slot] = Math.round(now + spinFor + late);
    delete game.boosts[slot];
    delete game.slips[slot];
    const side = at.across < 0 ? 1 : -1;
    effects.push({ slot, kind: "push", x: -Math.sin(at.heading) * spinPush * side, y: Math.cos(at.heading) * spinPush * side }, { kind: "sound", name: "out", slot });
};

const nudgeApart = (game: LapDashGame, present: readonly number[], positions: Positions, places: { [slot: number]: Place }, now: number, effects: Effect[]) => {
    for (const [index, first] of present.entries()) {
        for (const second of present.slice(index + 1)) {
            const pair = `${first}:${second}`;
            if (now < (game.pauses[pair] ?? 0) || apart(positions[first]!, positions[second]!) >= runnerRadius * 2) continue;
            game.pauses[pair] = now + nudgePause;
            const { heading } = places[first];
            const side = places[second].across < places[first].across ? -1 : 1;
            for (const [slot, way] of [
                [first, -side],
                [second, side],
            ]) effects.push({ slot, kind: "push", x: -Math.sin(heading) * nudge * way, y: Math.cos(heading) * nudge * way });
        }
    }
};

const signal = { factor: 1, cooldown: 400 };

const strokeRoad = (context: Paint, track: Track, colour: string, width: number, across = 0, from = 0, to = track.lap, dash: number[] = [], cap: CanvasLineCap = "butt") => {
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.lineCap = cap;
    context.lineJoin = "round";
    context.setLineDash(dash);
    context.beginPath();
    for (let along = from; along < to; along += stepLength) {
        const { x, y } = spotAt(track, along, across);
        context.lineTo(x, y);
    }
    if (from === 0 && to === track.lap) context.closePath();
    context.stroke();
    context.setLineDash([]);
};

const offRoad = (track: Track, x: number, y: number) => Math.abs(placeOf(track, { x, y }).across) - roadHalf;

interface Bend {
    from: number;
    to: number;
    side: number;
}

const bendsOf = (track: Track): Bend[] => {
    const bends: Bend[] = [];
    for (let along = 0; along < track.lap; along += stepLength) {
        const turned = angleBetween(spotAt(track, along - 20).heading, spotAt(track, along + 20).heading);
        if (Math.abs(turned) < 0.14) continue;
        const last = bends.at(-1);
        if (last && last.side === Math.sign(turned) && along - last.to <= stepLength) last.to = along;
        else bends.push({ from: along, to: along, side: Math.sign(turned) });
    }
    return bends.filter((bend) => bend.to - bend.from > 60);
};

interface Tones {
    ground: string;
    patches: readonly string[];
    verge: string;
    trap: string | null;
    rail: string;
    railDash: number[];
}

const paintStart = (context: Paint, track: Track) => {
    const square = 14;
    const start = track.samples[0];
    context.save();
    context.translate(start.x, start.y);
    context.rotate(start.heading);
    for (let column = 0; column < 3; column++) for (let row = 0; row * square < roadHalf * 2; row++) block(context, (row + column) % 2 ? colours.chrome : terrain.sail, (column - 1.5) * square, row * square - roadHalf, square, square, 0);
    context.restore();
    context.strokeStyle = colours.textFaint;
    context.lineWidth = strokes.thin;
    context.beginPath();
    for (let row = 1; row <= 3; row++) {
        for (const across of gridAcross) {
            for (const [index, [ahead, right]] of [[-8, -15], [20, -15], [20, 15], [-8, 15]].entries()) {
                const corner = spotAt(track, ahead - row * gridApart, across + right);
                if (index) context.lineTo(corner.x, corner.y);
                else context.moveTo(corner.x, corner.y);
            }
        }
    }
    context.stroke();
};

const paintTarmac = (context: Paint, track: Track, bends: readonly Bend[]) => {
    const random = seeded(31);
    context.globalAlpha = 0.05;
    for (let patch = 0; patch < 46; patch++) {
        const from = random() * track.lap;
        strokeRoad(context, track, random() < 0.5 ? "#ffffff" : "#000000", between(random, 26, 70), between(random, -44, 44), from, from + between(random, 40, 190));
    }
    const driven = track.flow.map((across, index) => {
        const { x, y } = spotAt(track, (index * track.lap) / track.flow.length, across);
        return [x, y] as const;
    });
    for (const [width, strength] of [[78, 0.07], [48, 0.1], [20, 0.09]]) {
        context.globalAlpha = strength;
        line(context, "#000000", width, [...driven, driven[0]]);
    }
    context.globalAlpha = 0.24;
    for (const { from, side } of bends) {
        for (let skid = 0; skid < 3; skid++) {
            const [at, drift, start, reach] = [from - between(random, 40, 150), between(random, 14, 46) * side, between(random, -44, 44), between(random, 90, 190)];
            for (const tyre of [-6, 6]) {
                const marks = [...Array(12).keys()].map((step) => {
                    const { x, y } = spotAt(track, at + (reach * step) / 11, clamp(start + tyre - drift * (step / 11) ** 2, -66, 66));
                    return [x, y] as const;
                });
                line(context, "#000000", 3.5, marks);
            }
        }
    }
    context.globalAlpha = 1;
    strokeRoad(context, track, colours.line, 4, 0, 0, track.lap, [34, 46]);
    for (const side of [-1, 1]) strokeRoad(context, track, colours.textFaint, strokes.hair, side * (roadHalf - 4));
};

const laneOf = (track: Track): Lane => {
    const bends = bendsOf(track);
    return { id: track.id, lap: track.lap, steps: track.samples.length, at: (along, across) => spotAt(track, along, across), bends, pads: track.boosters, paint: (print) => {
        paintTarmac(print, track, bends);
        paintStart(print, track);
    } };
};

const paintRoad = (context: Paint, track: Track, tones: Tones) => {
    const bends = bendsOf(track);
    strokeRoad(context, track, tones.verge, roadHalf * 2 + 92);
    for (const { from, to, side } of bends) {
        if (!tones.trap) continue;
        strokeRoad(context, track, tones.trap, 66, -side * (roadHalf + 46), from - 50, to + 50, [], "round");
        for (const across of [30, 46, 62]) strokeRoad(context, track, terrain.deep, strokes.hair, -side * (roadHalf + across), from - 50, to + 50);
    }
    strokeRoad(context, track, terrain.shadow, roadHalf * 2 + 44);
    strokeRoad(context, track, colours.chrome, roadHalf * 2 + 24);
    for (const side of [-1, 1]) strokeRoad(context, track, tones.rail, 7, side * (roadHalf + 7), 0, track.lap, tones.railDash);
    strokeRoad(context, track, colours.lifted, roadHalf * 2);
    paintTarmac(context, track, bends);
    for (const { from, to, side } of bends) {
        context.globalAlpha = alphas.others;
        for (const edge of [-1, 1]) {
            const reach = edge === side ? 46 : 14;
            strokeRoad(context, track, terrain.sail, 12, edge * (roadHalf - 6), from - reach, to + reach);
            strokeRoad(context, track, colours.danger, 12, edge * (roadHalf - 6), from - reach, to + reach, [17, 17]);
        }
        context.globalAlpha = 1;
        for (let along = from - 34; along < to + 34; along += 22) {
            const { x, y } = spotAt(track, along, -side * (roadHalf + 17));
            disc(context, terrain.shadow, x + 2, y + 5, 13);
            disc(context, colours.chrome, x, y, 12.5);
            disc(context, Math.round((along - from) / 22) % 4 ? colours.lifted : terrain.sail, x, y, 9);
            disc(context, colours.chrome, x, y, 5);
        }
    }
    paintStart(context, track);
};

const crowdTones = [terrain.tile, terrain.macaw, terrain.gold, terrain.plaster, terrain.bloom, terrain.field, terrain.slate, terrain.drift];

const grandstand = (context: Paint, x: number, y: number, width: number, rows: number, roof: string) => {
    const random = seeded(Math.round(x + width));
    const high = rows * 15;
    block(context, terrain.shade, x, y - high - 34, width, high + 34, 3);
    for (let row = 0; row < rows; row++) {
        const top = y - 16 - row * 15;
        block(context, row % 2 ? terrain.cliff : terrain.bank, x, top, width, 15, 0);
        for (let seat = x + 9; seat < x + width - 6; seat += 11.5) {
            if (random() < 0.14) continue;
            context.globalAlpha = alphas.soft;
            disc(context, pick(random, crowdTones), seat, top + 9, 5);
            context.globalAlpha = alphas.others;
            disc(context, terrain.trunk, seat + between(random, -1, 1), top + 2, 3);
        }
    }
    context.globalAlpha = 1;
    block(context, terrain.slab, x - 4, y - 5, width + 8, 6, 2);
    for (const aisle of [0.25, 0.5, 0.75]) block(context, terrain.shade, x + width * aisle - 5, y - high - 2, 10, high - 3);
    for (const post of [0.01, 0.33, 0.67, 0.99]) block(context, terrain.drift, x + width * post - 2, y - high - 34, 4, 36);
    shape(context, roof, [[x - 16, y - high - 22], [x - 4, y - high - 46], [x + width + 4, y - high - 46], [x + width + 16, y - high - 22]]);
    shape(context, terrain.shadow, [[x - 16, y - high - 22], [x - 13, y - high - 28], [x + width + 13, y - high - 28], [x + width + 16, y - high - 22]]);
    for (let flag = 0; flag < 5; flag++) {
        const pole = x + 6 + (flag * (width - 12)) / 4;
        block(context, terrain.drift, pole - 1, y - high - 70, 2, 25);
        shape(context, flag % 2 ? terrain.sail : colours.danger, [[pole + 1, y - high - 70], [pole + 17, y - high - 65], [pole + 1, y - high - 60]]);
    }
};

const floodlight = (context: Paint, x: number, y: number, glow = 110) => {
    shadow(context, x, y, 10);
    shape(context, terrain.crag, [[x - 4, y], [x - 2, y - 92], [x + 2, y - 92], [x + 4, y]]);
    context.globalAlpha = alphas.soft;
    drawGlow(context, x, y - 100, glow, terrain.cap);
    context.globalAlpha = 1;
    block(context, colours.chrome, x - 19, y - 112, 38, 21, 3);
    for (const across of [-12, 0, 12]) for (const up of [106, 97]) disc(context, terrain.cap, x + across, y - up, 3.6);
};

const car = (context: Paint, x: number, y: number, colour: string) => {
    disc(context, terrain.shadow, x, y + 1, 21, 5);
    block(context, colour, x - 19, y - 11, 38, 9, 4);
    block(context, colour, x - 9, y - 18, 18, 9, 4);
    block(context, terrain.water, x - 6, y - 16, 12, 5, 2);
    for (const wheel of [-11, 11]) disc(context, colours.chrome, x + wheel, y - 2, 4.6);
};

const truck = (context: Paint, x: number, y: number, colour: string) => {
    disc(context, terrain.shadow, x, y + 2, 46, 7);
    block(context, colour, x - 42, y - 38, 62, 32, 3);
    block(context, terrain.shadow, x - 42, y - 14, 62, 8);
    block(context, terrain.slab, x + 22, y - 28, 20, 22, 4);
    block(context, terrain.water, x + 30, y - 25, 10, 9, 2);
    for (const wheel of [-30, -18, 10, 32]) disc(context, colours.chrome, x + wheel, y - 4, 6);
};

const stall = (context: Paint, x: number, y: number, colour: string) => {
    shadow(context, x, y, 28);
    block(context, terrain.timber, x - 20, y - 20, 40, 20);
    block(context, terrain.plank, x - 22, y - 12, 44, 5);
    for (let stripe = 0; stripe < 6; stripe++) block(context, stripe % 2 ? terrain.sail : colour, x - 24 + stripe * 8, y - 34, 8, 15, 2);
};

interface Standing {
    x: number;
    y: number;
    paint: (context: Paint, x: number, y: number) => void;
}

type Taken = readonly (readonly [x: number, y: number, radius: number])[];

const scattered = (track: Track, seed: number, count: number, high: number, taken: Taken, paint: (context: Paint, x: number, y: number, size: number) => void): Standing[] => {
    const random = seeded(seed);
    const found: Standing[] = [];
    for (let tries = 0; found.length < count && tries < count * 12; tries++) {
        const [x, y, size] = [random() * boardWidth, between(random, 60, boardHeight), between(random, 0.75, 1.15)];
        const blocked = taken.some(([takenX, takenY, radius]) => Math.hypot(takenX - x, takenY - y) < radius) || found.some((other) => Math.hypot(other.x - x, other.y - y) < 26) || offRoad(track, x, y) < 34 || offRoad(track, x, y - high) < 22;
        if (!blocked) found.push({ x, y, paint: (onto, atX, atY) => paint(onto, atX, atY, size) });
    }
    return found;
};

const paintStanding = (context: Paint, standing: readonly Standing[]) => {
    for (const thing of [...standing].sort((one, other) => one.y - other.y)) thing.paint(context, thing.x, thing.y);
};

const paintGround = (context: Paint, tones: Tones) => {
    const random = seeded(47);
    flood(context, tones.ground);
    context.globalAlpha = alphas.faded;
    for (let patch = 0; patch < 90; patch++) disc(context, pick(random, tones.patches), random() * boardWidth, random() * boardHeight, between(random, 40, 150), between(random, 16, 46), between(random, -0.2, 0.2));
    context.globalAlpha = 1;
};

const pits = (context: Paint, x: number, y: number) => {
    block(context, terrain.slab, x, y - 62, 416, 62, 4);
    block(context, terrain.cliff, x, y - 62, 416, 20, 4);
    crowdTones.forEach((colour, bay) => {
        const left = x + 6 + bay * 51;
        block(context, colours.chrome, left, y - 34, 43, 34, 3);
        drawGlow(context, left + 21, y - 14, 30, colours.warning);
        block(context, colour, left, y - 42, 43, 7, 2);
        block(context, terrain.water, left + 6, y - 58, 31, 9, 2);
    });
};

const boathouse = (context: Paint, x: number, y: number) => {
    line(context, terrain.plank, 9, [[x - 14, y - 34], [x - 44, y - 86]]);
    shadow(context, x, y, 30);
    block(context, terrain.timber, x - 26, y - 30, 52, 30);
    shape(context, terrain.tile, [[x - 34, y - 26], [x - 18, y - 52], [x + 18, y - 52], [x + 34, y - 26]]);
    block(context, colours.warning, x - 16, y - 20, 9, 9);
    block(context, terrain.trunk, x + 2, y - 20, 12, 20);
};

const forestTones: Tones = { ground: terrain.grass, patches: [terrain.meadow, terrain.crown, terrain.moss], verge: terrain.meadow, trap: terrain.sand, rail: terrain.drift, railDash: [56, 5] };

const paintForest = (context: Paint, track: Track) => {
    paintGround(context, forestTones);
    const shore: Spot[] = [[330, 380], [440, 330], [560, 360], [630, 440], [610, 560], [520, 620], [430, 600], [340, 640], [290, 560], [300, 460]];
    for (const [share, colour] of [[1.08, terrain.sand], [1, terrain.shallows], [0.86, terrain.shoal], [0.66, terrain.water]] as const) pool(context, colour, shore.map(([x, y]) => [460 + (x - 460) * share, 480 + (y - 480) * share]));
    for (const [x, y, size] of [[370, 560, 1], [392, 574, 0.8], [560, 420, 0.9], [350, 440, 0.8]]) {
        disc(context, terrain.frond, x, y, 11 * size, 6 * size);
        disc(context, terrain.bloom, x + 2, y - 3, 3 * size);
    }
    line(context, terrain.lane, 18, [[560, 690], [470, 712], [400, 760]]);
    paintRoad(context, track, forestTones);
    block(context, colours.lifted, 1122, 738, 450, 46, 18);
    for (let bay = 0; bay < 8; bay++) block(context, colours.lineStrong, 1150 + bay * 52, 742, 3, 22);
    const taken: Taken = [[460, 490, 205], [1340, 620, 270], [1340, 380, 190], [1200, 500, 120], [440, 740, 70]];
    paintStanding(context, [
        ...scattered(track, 3, 74, 74, taken, pine),
        ...scattered(track, 8, 54, 60, taken, oak),
        ...scattered(track, 9, 16, 10, taken, (onto, x, y, size) => rocks(onto, x, y, size)),
        { x: 1132, y: 736, paint: pits },
        { x: 1180, y: 566, paint: (onto, x, y) => grandstand(onto, x, y, 356, 6, terrain.tile) },
        { x: 1166, y: 782, paint: (onto, x, y) => car(onto, x, y, terrain.macaw) },
        { x: 1322, y: 782, paint: (onto, x, y) => car(onto, x, y, terrain.gold) },
        { x: 1480, y: 782, paint: (onto, x, y) => car(onto, x, y, terrain.tile) },
        { x: 1190, y: 350, paint: (onto, x, y) => truck(onto, x, y, terrain.slate) },
        { x: 1300, y: 342, paint: (onto, x, y) => truck(onto, x, y, terrain.tile) },
        { x: 1400, y: 350, paint: (onto, x, y) => stall(onto, x, y, colours.danger) },
        { x: 1462, y: 346, paint: (onto, x, y) => stall(onto, x, y, terrain.macaw) },
        { x: 1528, y: 352, paint: (onto, x, y) => stall(onto, x, y, terrain.gold) },
        { x: 1116, y: 722, paint: (onto, x, y) => floodlight(onto, x, y) },
        { x: 1566, y: 722, paint: (onto, x, y) => floodlight(onto, x, y) },
        { x: 566, y: 678, paint: boathouse },
    ]);
};

const tower = (context: Paint, x: number, y: number, width: number, high: number, wall: string, sign?: string) => {
    const random = seeded(Math.round(x * 3 + high));
    block(context, wall, x, y - high, width, high, 2);
    block(context, terrain.shadow, x, y - high, width, high, 2);
    block(context, terrain.shadow, x + width * 0.72, y - high, width * 0.28, high, 2);
    block(context, terrain.rock, x - 2, y - high - 4, width + 4, 6, 2);
    const columns = Math.floor((width - 8) / 13);
    const left = x + (width - columns * 13 + 5) / 2;
    for (let row = 0; row < Math.floor((high - 24) / 17); row++) {
        for (let column = 0; column < columns; column++) {
            const lit = random() < 0.42;
            context.globalAlpha = lit ? between(random, 0.4, 0.85) : 1;
            block(context, lit ? colours.warning : terrain.water, left + column * 13, y - high + 9 + row * 17, 8, 10, 1);
        }
    }
    context.globalAlpha = 1;
    block(context, terrain.timber, x + width / 2 - 6, y - 15, 12, 15, 1);
    if (!sign) return block(context, terrain.crag, x + width * 0.3, y - high - 13, 12, 10);
    drawGlow(context, x + width / 2, y - high - 14, 46, sign);
    block(context, colours.chrome, x + width / 2 - 23, y - high - 23, 46, 16, 4);
    block(context, sign, x + width / 2 - 18, y - high - 17, 36, 4, 2);
};

const yacht = (context: Paint, x: number, y: number) => {
    disc(context, terrain.foam, x, y + 4, 46, 7);
    shape(context, terrain.sail, [[x - 42, y - 10], [x + 48, y - 12], [x + 31, y + 5], [x - 35, y + 5]]);
    shape(context, terrain.shadow, [[x - 39, y - 3], [x + 40, y - 3], [x + 31, y + 5], [x - 35, y + 5]]);
    block(context, terrain.plaster, x - 24, y - 24, 40, 14, 4);
    for (let light = 0; light < 4; light++) block(context, colours.warning, x - 19 + light * 9, y - 20, 5, 5, 1);
    line(context, terrain.drift, strokes.hair, [[x - 4, y - 24], [x - 4, y - 46]]);
};

const freighter = (context: Paint, x: number, y: number) => {
    const random = seeded(12);
    disc(context, terrain.foam, x, y + 8, 160, 11);
    shape(context, terrain.tile, [[x - 156, y - 16], [x + 148, y - 16], [x + 126, y + 10], [x - 140, y + 10]]);
    shape(context, terrain.slate, [[x - 160, y - 34], [x + 162, y - 38], [x + 146, y - 14], [x - 154, y - 14]]);
    for (let column = 0; column < 7; column++) for (let row = 0; row < (column % 3 ? 3 : 2); row++) block(context, pick(random, [terrain.tile, terrain.gold, terrain.moss, terrain.macaw]), x - 96 + column * 30, y - 50 - row * 15, 28, 13, 1);
    block(context, terrain.plaster, x - 148, y - 82, 40, 48, 3);
    for (let light = 0; light < 3; light++) block(context, colours.warning, x - 143 + light * 12, y - 75, 8, 7, 1);
    block(context, colours.danger, x - 136, y - 98, 14, 16, 2);
};

const crane = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 30);
    for (const leg of [-20, 20]) line(context, terrain.gold, 6, [[x + leg, y], [x + leg * 0.5, y - 118]]);
    line(context, terrain.gold, 4, [[x - 18, y - 40], [x + 16, y - 78]]);
    line(context, terrain.gold, 7, [[x + 46, y - 112], [x - 118, y - 130]]);
    line(context, terrain.gold, 3, [[x, y - 118], [x, y - 150]]);
    line(context, terrain.gold, 3, [[x, y - 150], [x - 108, y - 130]]);
    block(context, terrain.slate, x + 26, y - 122, 22, 20, 2);
    line(context, terrain.drift, strokes.hair, [[x - 96, y - 128], [x - 96, y - 92]]);
    block(context, terrain.tile, x - 110, y - 92, 28, 13, 1);
    disc(context, colours.danger, x, y - 152, 3);
};

const harbourTones: Tones = { ground: terrain.shade, patches: [terrain.snow, terrain.bank, terrain.shade], verge: terrain.bank, trap: null, rail: terrain.slab, railDash: [40, 6] };

const harbourWater: Spot[][] = [
    [[-20, -20], [376, -20], [376, 300], [250, 352], [250, 420], [-20, 430]],
    [[996, 664], [1226, 664], [1226, 1100], [996, 1100]],
];

const towers: [x: number, y: number, width: number, high: number, wall: string, sign?: string][] = [
    [612, 404, 74, 112, terrain.slate, terrain.macaw], [700, 412, 92, 92, terrain.ruin], [806, 400, 66, 118, terrain.cliff], [886, 412, 88, 84, terrain.slate, terrain.bloom],
    [986, 396, 78, 110, terrain.crag], [1078, 372, 92, 88, terrain.ruin, colours.good], [1184, 364, 70, 80, terrain.slate], [1268, 366, 84, 84, terrain.cliff],
    [1472, 440, 88, 150, terrain.slate, terrain.gold], [1574, 448, 90, 122, terrain.ruin], [1470, 596, 70, 108, terrain.cliff], [1556, 604, 106, 92, terrain.crag, terrain.lava], [1474, 770, 96, 118, terrain.ruin], [1584, 776, 82, 98, terrain.slate],
    [226, 742, 70, 100, terrain.ruin], [306, 704, 60, 92, terrain.slate],
];

const paintHarbour = (context: Paint, track: Track) => {
    paintGround(context, harbourTones);
    for (let x = 0; x <= boardWidth; x += 48) block(context, terrain.deep, x, 0, strokes.hair, boardHeight);
    for (let y = 0; y <= boardHeight; y += 48) block(context, terrain.deep, 0, y, boardWidth, strokes.hair);
    for (const water of harbourWater) {
        const sides = water.map((corner, index) => [corner, water[(index + 1) % water.length]]);
        for (const side of sides) line(context, terrain.slab, 20, side);
        shape(context, terrain.water, water);
        for (const side of sides) line(context, terrain.deep, 12, side);
    }
    paintRoad(context, track, harbourTones);
    const lamps = [...Array(Math.floor(track.lap / 300)).keys()].map((index) => spotAt(track, 60 + index * 300, (index % 2 ? 1 : -1) * (roadHalf + 34)));
    context.globalAlpha = alphas.soft;
    for (const spot of lamps) drawGlow(context, spot.x, spot.y, 170, terrain.gold);
    context.globalAlpha = 1;
    paintStanding(context, [
        ...lamps.filter((spot) => offRoad(track, spot.x, spot.y) > 24 && offRoad(track, spot.x, spot.y - 44) > 8).map(({ x, y }) => ({ x, y, paint: (onto: Paint) => lamp(onto, x, y, 44) })),
        ...towers.map(([x, y, ...look]) => ({ x, y, paint: (onto: Paint) => tower(onto, x, y, ...look) })),
        { x: 186, y: 226, paint: freighter },
        { x: 312, y: 398, paint: crane },
        { x: 410, y: 796, paint: (onto, x, y) => grandstand(onto, x, y, 340, 5, terrain.slate) },
        ...[[1056, 742], [1168, 806], [1070, 880], [1160, 968], [100, 372]].map(([x, y]) => ({ x, y, paint: yacht })),
        { x: 394, y: 690, paint: (onto, x, y) => floodlight(onto, x, y, 150) },
        { x: 770, y: 700, paint: (onto, x, y) => floodlight(onto, x, y, 150) },
    ]);
};

const mesa = (context: Paint, x: number, y: number, width: number, high: number) => {
    const random = seeded(Math.round(x + y));
    disc(context, terrain.shadow, x + 18, y, width * 0.62, high * 0.14 + 8);
    const layers = [terrain.tile, terrain.trunk, terrain.tile, terrain.lane, terrain.trunk];
    layers.forEach((colour, index) => {
        const half = (share: number) => (width / 2) * (1 - share * 0.34);
        const [low, top, jag] = [index / layers.length, (index + 1) / layers.length, between(random, -5, 5)];
        shape(context, colour, [[x - half(low) + jag, y - high * low], [x - half(top) + jag, y - high * top - 1], [x + half(top) + jag, y - high * top - 1], [x + half(low) + jag, y - high * low]]);
    });
    shape(context, terrain.shadow, [[x + width * 0.16, y], [x + width * 0.1, y - high], [x + width * 0.33, y - high], [x + width * 0.5, y]]);
    for (let crack = 0; crack < 6; crack++) {
        const at = x - width * 0.3 + (crack * width * 0.6) / 5;
        line(context, terrain.shadow, 3, [[at, y - high * 0.92], [at + between(random, -6, 6), y - high * between(random, 0.3, 0.6)]]);
    }
    disc(context, terrain.sand, x, y - high, width * 0.33, 7);
    for (let stone = 0; stone < 9; stone++) disc(context, pick(random, [terrain.tile, terrain.trunk]), x + between(random, -0.56, 0.56) * width, y + between(random, -3, 8), between(random, 5, 13), between(random, 4, 7));
};

const cactus = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 12 * size);
    line(context, terrain.crown, 10 * size, [[x, y - 3], [x, y - 42 * size]]);
    line(context, terrain.crown, 7 * size, [[x, y - 18 * size], [x - 14 * size, y - 20 * size], [x - 14 * size, y - 33 * size]]);
    line(context, terrain.crown, 7 * size, [[x, y - 24 * size], [x + 13 * size, y - 27 * size], [x + 13 * size, y - 38 * size]]);
    line(context, terrain.frond, 2 * size, [[x - 2 * size, y - 5], [x - 2 * size, y - 42 * size]]);
};

const shrub = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 12 * size);
    for (const [across, up] of [[-7, 5], [7, 5], [0, 9]]) disc(context, terrain.moss, x + across * size, y - up * size, 8 * size, 6 * size);
    disc(context, terrain.lichen, x - 2 * size, y - 11 * size, 4 * size, 3 * size);
};

const redRock = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 15 * size);
    disc(context, terrain.trunk, x, y - 6 * size, 14 * size, 9 * size);
    disc(context, terrain.tile, x - 3 * size, y - 9 * size, 9 * size, 5 * size);
};

const diner = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 74);
    block(context, terrain.plaster, x - 66, y - 40, 132, 40, 5);
    block(context, colours.danger, x - 66, y - 46, 132, 10, 4);
    block(context, terrain.shadow, x - 66, y - 9, 132, 9);
    for (let pane = 0; pane < 5; pane++) block(context, colours.warning, x - 58 + pane * 20, y - 30, 16, 14, 2);
    block(context, terrain.timber, x + 45, y - 30, 14, 30, 1);
    block(context, terrain.crag, x - 90, y - 92, 5, 92);
    drawGlow(context, x - 88, y - 103, 56, colours.danger);
    block(context, colours.chrome, x - 116, y - 118, 56, 30, 6);
    block(context, colours.danger, x - 109, y - 111, 42, 6, 3);
    block(context, colours.warning, x - 109, y - 101, 28, 5, 2);
};

const waterTower = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 26);
    for (const side of [-1, 1]) {
        line(context, terrain.timber, 5, [[x + side * 18, y], [x + side * 13, y - 56]]);
        line(context, terrain.timber, 3, [[x - side * 17, y - 8], [x + side * 14, y - 46]]);
    }
    block(context, terrain.plank, x - 23, y - 92, 46, 38, 4);
    for (const hoop of [84, 70]) block(context, terrain.timber, x - 23, y - hoop, 46, 3);
    shape(context, terrain.tile, [[x - 28, y - 90], [x, y - 110], [x + 28, y - 90]]);
};

const canyonTones: Tones = { ground: terrain.lane, patches: [terrain.sand, terrain.trunk, terrain.ruin], verge: terrain.sand, trap: terrain.thatch, rail: terrain.plank, railDash: [30, 10] };

const gorge = (wide: number): Spot[] => [[1500 - wide, 1140], [1560 - wide, 1000], [1660 - wide * 0.6, 900 - wide], [1800, 830 - wide], [1980, 790 - wide], [1980, 850 + wide], [1830, 900 + wide], [1720 + wide * 0.6, 960 + wide], [1640 + wide, 1140]];

const paintCanyon = (context: Paint, track: Track) => {
    paintGround(context, canyonTones);
    const random = seeded(5);
    for (let ripple = 0; ripple < 130; ripple++) {
        const [x, y, wide] = [random() * boardWidth, random() * boardHeight, between(random, 18, 50)];
        line(context, terrain.deep, strokes.thin, [[x - wide, y], [x - wide * 0.4, y - 4], [x + wide * 0.4, y - 4], [x + wide, y]]);
    }
    for (const [wide, colour] of [[44, terrain.tile], [26, terrain.trunk], [8, terrain.timber], [-10, terrain.pool], [-26, terrain.cascade]] as const) pool(context, colour, gorge(wide));
    paintRoad(context, track, canyonTones);
    const taken: Taken = [[600, 500, 200], [1390, 420, 190], [962, 200, 120], [420, 640, 130], [700, 690, 150], [1740, 880, 190], [1230, 560, 110], [40, 300, 70], [40, 860, 110]];
    paintStanding(context, [
        ...scattered(track, 4, 26, 46, taken, cactus),
        ...scattered(track, 14, 44, 12, taken, shrub),
        ...scattered(track, 24, 34, 12, taken, redRock),
        ...[[962, 262, 130, 138], [560, 500, 250, 150], [430, 560, 130, 92], [1440, 470, 260, 160], [1590, 500, 120, 84], [20, 344, 120, 150], [30, 880, 150, 130]].map(([x, y, width, high]) => ({ x, y, paint: (onto: Paint) => mesa(onto, x, y, width, high) })),
        { x: 520, y: 716, paint: (onto, x, y) => grandstand(onto, x, y, 290, 4, terrain.thatch) },
        { x: 1226, y: 566, paint: diner },
        { x: 1150, y: 610, paint: (onto, x, y) => car(onto, x, y, terrain.macaw) },
        { x: 1262, y: 600, paint: (onto, x, y) => car(onto, x, y, terrain.gold) },
        { x: 380, y: 690, paint: waterTower },
        { x: 440, y: 730, paint: (onto, x, y) => tent(onto, x, y, colours.danger) },
        { x: 330, y: 420, paint: (onto, x, y) => tent(onto, x, y, terrain.macaw) },
        { x: 846, y: 716, paint: (onto, x, y) => floodlight(onto, x, y) },
        { x: 496, y: 740, paint: (onto, x, y) => floodlight(onto, x, y) },
    ]);
};

const snowman = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 18);
    for (const [up, radius] of [[12, 15], [33, 11], [49, 8]]) {
        disc(context, terrain.drift, x, y - up, radius);
        disc(context, terrain.sail, x - 2, y - up - 2, radius - 3);
    }
    for (const side of [-1, 1]) line(context, terrain.timber, 2.5, [[x + side * 9, y - 35], [x + side * 24, y - 46]]);
    line(context, colours.danger, 5, [[x - 8, y - 42], [x + 8, y - 41], [x + 12, y - 30]]);
    line(context, terrain.lava, 3, [[x + 1, y - 50], [x + 9, y - 48]]);
    for (const eye of [-3, 4]) disc(context, colours.chrome, x + eye, y - 53, 1.4);
    block(context, colours.chrome, x - 10, y - 59, 20, 4);
    block(context, colours.chrome, x - 6, y - 71, 12, 13);
};

const peak = (context: Paint, x: number, y: number, size: number) => {
    mountain(context, x, y, size);
    for (const [across, wide, deep] of [[-70, 54, 18], [0, 76, 24], [72, 56, 19]]) disc(context, terrain.cap, x + across * size, y + 5 * size, wide * size, deep * size);
};

const chalet = (context: Paint, x: number, y: number, size: number) => {
    const at = (across: number, up: number): Spot => [x + across * size, y - up * size];
    shadow(context, x, y, 62 * size);
    block(context, terrain.trunk, ...at(-52, 42), 104 * size, 42 * size);
    for (const up of [10, 20, 30]) block(context, terrain.shadow, ...at(-52, up), 104 * size, 2 * size, 0);
    shape(context, terrain.timber, [at(-52, 38), at(0, 84), at(52, 38)], 4);
    shape(context, terrain.cap, [at(-70, 36), at(-4, 98), at(4, 98), at(70, 36), at(60, 31), at(0, 84), at(-60, 31)], 6);
    block(context, terrain.crag, ...at(24, 96), 13 * size, 30 * size);
    block(context, terrain.cap, ...at(22, 99), 17 * size, 6 * size);
    drawGlow(context, ...at(0, 24), 80 * size, colours.warning);
    for (const across of [-42, -20, 24]) block(context, colours.warning, ...at(across, 31), 15 * size, 14 * size);
    disc(context, colours.warning, ...at(0, 58), 7 * size);
    block(context, terrain.shade, ...at(1, 28), 15 * size, 28 * size);
};

const liftPost = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 14);
    shape(context, terrain.crag, [[x - 8, y], [x - 4, y - 104], [x + 4, y - 104], [x + 8, y]], 3);
    block(context, terrain.slate, x - 26, y - 110, 52, 9, 4);
};

const lift: { from: Spot; to: Spot } = { from: [1046, 430], to: [1430, 356] };

const summitTones: Tones = { ground: terrain.drift, patches: [terrain.capShade, terrain.powder, terrain.capShade], verge: terrain.capShade, trap: terrain.cap, rail: colours.danger, railDash: [46, 46] };

const frozen: Spot[] = [[1040, 520], [1120, 470], [1230, 478], [1320, 520], [1336, 600], [1280, 672], [1170, 694], [1070, 676], [1020, 600]];

const paintSummit = (context: Paint, track: Track) => {
    paintGround(context, summitTones);
    const random = seeded(61);
    for (let drift = 0; drift < 90; drift++) {
        const [x, y, wide] = [random() * boardWidth, random() * boardHeight, between(random, 24, 70)];
        line(context, terrain.foam, strokes.ring, [[x - wide, y], [x - wide * 0.3, y - 6], [x + wide * 0.4, y - 5], [x + wide, y + 1]]);
    }
    for (const [share, colour] of [[1.1, terrain.cap], [1, terrain.glaze], [0.9, terrain.cascade], [0.6, terrain.surf]] as const) pool(context, colour, frozen.map(([x, y]) => [1180 + (x - 1180) * share, 582 + (y - 582) * share]));
    for (const trace of [0, 1, 2]) line(context, terrain.foam, strokes.thin, [...Array(18).keys()].map((step): Spot => [1178 + Math.cos(step / 2.7 + trace) * (50 + trace * 30), 582 + Math.sin(step / 2.7 + trace) * (26 + trace * 16)]));
    paintRoad(context, track, summitTones);
    const taken: Taken = [[1180, 590, 215], [1780, 780, 170], [60, 350, 120], [1240, 350, 230], [1830, 620, 110]];
    paintStanding(context, [
        ...scattered(track, 6, 90, 80, taken, (onto, x, y, size) => pine(onto, x, y, size, true)),
        ...scattered(track, 16, 22, 10, taken, (onto, x, y, size) => rocks(onto, x, y, size)),
        ...[[70, 396, 1], [1176, 410, 0.8], [1304, 412, 1], [1830, 660, 0.8]].map(([x, y, size]) => ({ x, y, paint: (onto: Paint) => peak(onto, x, y, size) })),
        { x: 1752, y: 834, paint: (onto, x, y) => chalet(onto, x, y, 1.2) },
        { x: 1868, y: 868, paint: (onto, x, y) => chalet(onto, x, y, 0.7) },
        { x: 1660, y: 850, paint: snowman },
        { x: 1364, y: 690, paint: snowman },
        { x: 1700, y: 960, paint: (onto, x, y) => truck(onto, x, y, terrain.macaw) },
        { x: 1810, y: 950, paint: (onto, x, y) => car(onto, x, y, colours.danger) },
        { x: 1090, y: 802, paint: (onto, x, y) => grandstand(onto, x, y, 270, 2, terrain.slate) },
        { x: lift.from[0], y: lift.from[1], paint: liftPost },
        { x: lift.to[0], y: lift.to[1], paint: liftPost },
        { x: 1062, y: 800, paint: (onto, x, y) => floodlight(onto, x, y, 150) },
    ]);
    line(context, colours.chrome, strokes.thin, [[lift.from[0], lift.from[1] - 108], [lift.to[0], lift.to[1] - 108]]);
};

const icing = "#a27789";

const lollipop = (context: Paint, x: number, y: number, size: number) => {
    const random = seeded(Math.round(x * 7 + y));
    const [colour, high, radius] = [pick(random, [terrain.tile, terrain.macaw, terrain.gold, terrain.leaf, oilColour]), between(random, 52, 78) * size, between(random, 17, 24) * size];
    shadow(context, x, y, 14 * size);
    line(context, terrain.sail, 5 * size, [[x, y], [x, y - high]]);
    disc(context, colour, x, y - high, radius);
    line(context, terrain.sail, 4 * size, [...Array(22).keys()].map((step): Spot => [x + Math.cos(step / 2.1) * radius * (step / 25), y - high + Math.sin(step / 2.1) * radius * (step / 25)]));
    disc(context, terrain.foam, x - radius * 0.35, y - high - radius * 0.4, radius * 0.3, radius * 0.2, -0.6);
};

const gumdrop = (context: Paint, x: number, y: number, size: number) => {
    const random = seeded(Math.round(x * 5 + y));
    const wide = between(random, 12, 20) * size;
    shadow(context, x, y, wide);
    context.fillStyle = pick(random, [terrain.leaf, terrain.lava, terrain.gold, terrain.macaw, terrain.tile]);
    context.beginPath();
    context.roundRect(x - wide, y - wide * 1.7, wide * 2, wide * 1.8, [wide, wide, wide * 0.4, wide * 0.4]);
    context.fill();
    disc(context, terrain.foam, x - wide * 0.35, y - wide * 1.1, wide * 0.26, wide * 0.4, 0.4);
    for (let grain = 0; grain < 7; grain++) disc(context, terrain.sail, x + between(random, -0.75, 0.75) * wide, y - between(random, 0.1, 1.2) * wide, 1.4);
};

const candyCane = (context: Paint, x: number, y: number, size: number) => {
    const way = x % 2 ? 1 : -1;
    const bent = [...Array(9).keys()].map((step): Spot => [x + way * size * (17 - Math.cos((step * Math.PI) / 8) * 17), y - size * (64 + Math.sin((step * Math.PI) / 8) * 17)]);
    shadow(context, x, y, 12 * size);
    line(context, terrain.sail, 10 * size, [[x, y - 4], ...bent, [x + way * 34 * size, y - 54 * size]]);
    context.setLineDash([8 * size, 9 * size]);
    line(context, colours.danger, 10 * size, [[x, y - 4], ...bent, [x + way * 34 * size, y - 54 * size]], "butt");
    context.setLineDash([]);
};

const cupcake = (context: Paint, x: number, y: number, size: number, colour: string) => {
    const at = (across: number, up: number): Spot => [x + across * size, y - up * size];
    shadow(context, x, y, 52 * size);
    shape(context, terrain.gold, [at(-36, 0), at(-50, 48), at(50, 48), at(36, 0)], 6);
    for (let fold = -3; fold <= 3; fold++) line(context, terrain.shadow, 4 * size, [at(fold * 10, 3), at(fold * 14, 46)], "butt");
    for (const [across, up, radius] of [[-34, 56, 22], [34, 56, 22], [0, 58, 30], [-20, 80, 21], [20, 80, 21], [0, 102, 17]]) disc(context, colour, ...at(across, up), radius * size);
    for (const [across, up, radius] of [[-38, 62, 8], [-24, 87, 7], [-5, 107, 6]]) disc(context, terrain.foam, ...at(across, up), radius * size, radius * 0.6 * size, -0.5);
    sprinkle(context, seeded(Math.round(x + y)), 26, () => at(0, 74), 38 * size, 24 * size);
    disc(context, colours.danger, ...at(0, 124), 11 * size);
    line(context, terrain.crown, 3 * size, [at(1, 132), at(10, 148)]);
};

const sprinkle = (context: Paint, random: Random, count: number, around: () => Spot, wide: number, high: number) => {
    for (let each = 0; each < count; each++) {
        const [[x, y], angle] = [around(), random() * Math.PI];
        const [left, top] = [x + between(random, -1, 1) * wide, y + between(random, -1, 1) * high];
        line(context, pick(random, [terrain.sail, terrain.macaw, terrain.leaf, colours.warning, colours.danger]), 3.5, [[left, top], [left + Math.cos(angle) * 8, top + Math.sin(angle) * 8]]);
    }
};

const donut = (context: Paint, x: number, y: number, size: number) => {
    disc(context, terrain.shadow, x + 4 * size, y + 10 * size, 58 * size, 40 * size);
    for (const [colour, radius, wide, up] of [[terrain.thatch, 38, 34, 0], [terrain.bloom, 38, 25, 5]] as const) ring(context, colour, wide * size, x, y - up * size, radius * size, radius * 0.68 * size);
    const random = seeded(Math.round(x));
    sprinkle(context, random, 20, () => { const angle = random() * Math.PI * 2; return [x + Math.cos(angle) * 38 * size, y - 5 * size + Math.sin(angle) * 26 * size]; }, 5 * size, 4 * size);
};

const flossTree = (context: Paint, x: number, y: number, size: number) => {
    const random = seeded(Math.round(x * 3 + y));
    const colour = pick(random, [terrain.bloom, terrain.bloom, terrain.cascade]);
    shadow(context, x, y, 18 * size);
    line(context, terrain.sail, 5 * size, [[x, y], [x, y - 34 * size]]);
    for (const [across, up, radius] of [[-13, 42, 15], [13, 42, 15], [0, 56, 18], [0, 40, 17]]) disc(context, colour, x + across * size, y - up * size, radius * size);
    for (const [across, up] of [[-12, 50], [3, 64]]) disc(context, terrain.foam, x + across * size, y - up * size, 9 * size, 5 * size, -0.4);
};

const candyTones: Tones = { ground: icing, patches: [terrain.bloom, terrain.tile, terrain.bloom], verge: terrain.bloom, trap: terrain.trunk, rail: colours.danger, railDash: [26, 22] };

const fondue: Spot[] = [[1330, 470], [1440, 400], [1580, 410], [1650, 500], [1640, 610], [1540, 690], [1420, 680], [1330, 590]];

const paintCandy = (context: Paint, track: Track) => {
    paintGround(context, candyTones);
    sprinkle(context, seeded(8), 520, () => [boardWidth / 2, boardHeight / 2], boardWidth / 2, boardHeight / 2);
    for (const [share, colour] of [[1.12, terrain.sail], [1, terrain.trunk], [0.86, terrain.timber]] as const) pool(context, colour, fondue.map(([x, y]) => [1490 + (x - 1490) * share, 545 + (y - 545) * share]));
    paintRoad(context, track, candyTones);
    const taken: Taken = [[1490, 545, 215], [430, 540, 205], [960, 190, 130], [960, 880, 150]];
    paintStanding(context, [
        ...scattered(track, 5, 34, 80, taken, lollipop),
        ...scattered(track, 15, 22, 70, taken, candyCane),
        ...scattered(track, 25, 46, 60, taken, flossTree),
        ...scattered(track, 35, 44, 26, taken, gumdrop),
        { x: 960, y: 270, paint: (onto, x, y) => cupcake(onto, x, y, 1.15, terrain.bloom) },
        { x: 860, y: 190, paint: (onto, x, y) => cupcake(onto, x, y, 0.7, terrain.cascade) },
        { x: 1062, y: 194, paint: (onto, x, y) => cupcake(onto, x, y, 0.75, terrain.plaster) },
        { x: 900, y: 900, paint: (onto, x, y) => donut(onto, x, y, 1) },
        { x: 1030, y: 936, paint: (onto, x, y) => donut(onto, x, y, 0.8) },
        { x: 290, y: 600, paint: (onto, x, y) => grandstand(onto, x, y, 300, 5, terrain.bloom) },
        { x: 300, y: 690, paint: (onto, x, y) => stall(onto, x, y, colours.danger) },
        { x: 372, y: 704, paint: (onto, x, y) => stall(onto, x, y, terrain.macaw) },
        { x: 444, y: 700, paint: (onto, x, y) => stall(onto, x, y, terrain.gold) },
        { x: 560, y: 690, paint: (onto, x, y) => cupcake(onto, x, y, 0.8, terrain.macaw) },
    ]);
};

const scenes: { [id: string]: (context: Paint, track: Track) => void } = { forest: paintForest, harbour: paintHarbour, canyon: paintCanyon, summit: paintSummit, candy: paintCandy };

const drawMoving = (context: Paint, track: Track, now: number) => {
    if (track.id === "forest") {
        context.globalAlpha = alphas.soft;
        for (let ripple = 0; ripple < 5; ripple++) line(context, terrain.foam, strokes.hair, [[390 + ripple * 34 + Math.sin(now / 1500 + ripple) * 8, 440 + (ripple % 3) * 38], [412 + ripple * 34 + Math.sin(now / 1500 + ripple) * 8, 440 + (ripple % 3) * 38]]);
        context.globalAlpha = 1;
        const [x, y] = [460 + Math.cos(now / 9000) * 70, 490 + Math.sin(now / 9000) * 30];
        const facing = Math.sin(now / 9000) > 0 ? -1 : 1;
        disc(context, terrain.foam, x, y + 4, 17, 5);
        disc(context, terrain.sail, x, y, 11, 6);
        line(context, terrain.sail, 4, [[x + facing * 8, y - 2], [x + facing * 11, y - 13], [x + facing * 15, y - 13]]);
    } else if (track.id === "harbour") {
        for (const [index, [x, y]] of ([[40, 270], [120, 130], [200, 330], [330, 120], [1030, 800], [1120, 700], [1190, 900], [1040, 960], [1130, 1000]] as const).entries()) {
            context.globalAlpha = 0.2 + 0.14 * Math.sin(now / 700 + index * 2);
            for (let glint = 0; glint < 3; glint++) line(context, index % 2 ? terrain.cap : colours.warning, strokes.hair, [[x - 8 + Math.sin(now / 900 + index + glint) * 5, y + glint * 7], [x + 8 + Math.sin(now / 900 + index + glint) * 5, y + glint * 7]]);
        }
        context.globalAlpha = 1;
    } else if (track.id === "summit") {
        for (const way of [0, 1]) {
            const share = 0.5 - Math.cos(now / 5200 + way * Math.PI) / 2;
            const [x, y] = [lift.from[0] + (lift.to[0] - lift.from[0]) * share, lift.from[1] - 108 + (lift.to[1] - lift.from[1]) * share];
            line(context, colours.chrome, strokes.thin, [[x, y], [x, y + 16]]);
            block(context, way ? colours.danger : terrain.macaw, x - 15, y + 14, 30, 24, 7);
            block(context, colours.warning, x - 10, y + 19, 20, 9, 3);
        }
        const turn = now / 1500;
        const [x, y] = [1178 + Math.cos(turn) * 92, 582 + Math.sin(turn) * 48];
        line(context, terrain.foam, strokes.thin, [...Array(9).keys()].map((back): Spot => [1178 + Math.cos(turn - back / 9) * 92, 582 + Math.sin(turn - back / 9) * 48]));
        shadow(context, x, y, 8);
        line(context, colours.danger, 9, [[x, y - 7], [x + Math.sin(turn) * 3, y - 19]]);
        disc(context, terrain.sail, x + Math.sin(turn) * 4, y - 28, 6);
    } else if (track.id === "candy") {
        for (let sweet = 0; sweet < 4; sweet++) {
            const turn = now / 8000 + (sweet * Math.PI) / 2;
            const [x, y] = [1490 + Math.cos(turn) * (64 + sweet * 12), 545 + Math.sin(turn) * (54 + sweet * 10)];
            const bob = Math.sin(now / 600 + sweet * 2);
            ring(context, terrain.foam, strokes.hair, x, y + 6, 24 + bob * 3, 12 + bob * 2);
            block(context, sweet % 2 ? terrain.bloom : terrain.sail, x - 13, y - 12 + bob * 2, 26, 20, 7);
            disc(context, "#ffffff", x, y - 10 + bob * 2, 12, 4);
        }
    } else {
        const share = (now / 16000) % 1;
        const [x, y] = [1110 + share * 520, 350 - Math.abs(Math.sin(now / 320)) * 14];
        context.globalAlpha = Math.min(1, share * 8, (1 - share) * 8);
        disc(context, terrain.shadow, x, 362, 12, 4);
        for (const turned of [0, 1, 2]) ring(context, terrain.thatch, strokes.hair, x, y, 12, 6, now / 260 + turned * 1.05);
        context.globalAlpha = 1;
        const turn = now / 3400;
        const [eagleX, eagleY] = [700 + Math.cos(turn) * 210, 420 + Math.sin(turn) * 90];
        line(context, terrain.shadow, 5, [[eagleX - 17, eagleY - 6], [eagleX, eagleY], [eagleX + 17, eagleY - 6]]);
    }
};

const drawPads = (context: Paint, track: Track, now: number, isLaid: boolean) => {
    for (const pad of track.boosters) {
        context.save();
        context.translate(pad.x, pad.y);
        context.rotate(pad.heading);
        if (!isLaid) drawBoxes(context, [{ x: -46, y: -32, width: 92, height: 64, radius: radii.inner, tint: colours.tonal }]);
        context.lineCap = "round";
        context.lineJoin = "round";
        context.lineWidth = strokes.bold;
        context.strokeStyle = colours.accent;
        for (let arrow = 0; arrow < 3; arrow++) {
            const x = -24 + arrow * 24;
            context.globalAlpha = alphas.faded + (1 - alphas.faded) * Math.max(0, Math.sin(now / 140 - arrow * 1.2));
            context.beginPath();
            context.moveTo(x - 7, -16);
            context.lineTo(x + 7, 0);
            context.lineTo(x - 7, 16);
            context.stroke();
        }
        context.restore();
    }
};

const heldSizes = [24, 15];
const heldShare = 0.66;

const drawBubble = (context: Paint, x: number, y: number, radius: number, now: number) => {
    const sway = Math.sin(now / 110) * 1.5;
    context.beginPath();
    context.ellipse(x, y, radius + sway, radius - sway, 0, 0, Math.PI * 2);
    const skin = context.createRadialGradient(x - radius * 0.2, y - radius * 0.26, radius * 0.1, x, y, radius);
    for (const [share, strength] of [[0, 0.06], [0.6, 0.18], [0.86, 0.46], [1, 0.8]] as const) skin.addColorStop(share, alpha(terrain.bloom, strength));
    context.fillStyle = skin;
    context.fill();
    context.strokeStyle = terrain.bloom;
    context.lineWidth = strokes.thin;
    context.stroke();
    context.strokeStyle = colours.text;
    context.lineCap = "round";
    context.beginPath();
    context.arc(x, y, radius * 0.7, Math.PI * 1.05, Math.PI * 1.4);
    context.stroke();
    context.lineCap = "butt";
    disc(context, colours.text, x + radius * 0.42, y + radius * 0.42, radius * 0.12);
};

const drawBolt = (context: Paint, x: number, y: number, size: number) => {
    context.save();
    context.translate(x, y);
    context.scale(size / 21, size / 21);
    drawStill(context, "item bolt #ffdc4a", [0, 0, 36, 50], (still) => shape(still, "#ffdc4a", [[3, -21], [-13, 5], [-3, 5], [-7, 21], [13, -6], [3, -6], [10, -21]], 2));
    context.restore();
};

const drawItem = (context: Paint, item: Item, size: number) => {
    if (item === "turbo") drawBolt(context, 0, 0, size * 1.1);
    else if (item === "magnet") drawProp(context, "magnet", 0, -size * 0.06, { size: size / 34, turn: 0.5 });
    else if (item === "rocket") drawProp(context, "rocket", -size * 0.06, size * 0.1, { size: size / 44, turn: 0.75 });
    else if (item === "storm") {
        drawBolt(context, size * 0.1, size * 0.6, size * 0.68);
        drawProp(context, "cloud", 0, -size * 0.32, { size: size / 88 });
    } else if (item === "bubble") drawBubble(context, 0, 0, size * 0.9, 0);
    else {
        context.fillStyle = item === "oil" ? oilColour : colours.accent;
        context.beginPath();
        if (item === "oil") {
            context.moveTo(-size * 0.16, -size * 0.8);
            context.quadraticCurveTo(0, -size * 1.04, size * 0.16, -size * 0.8);
            context.quadraticCurveTo(size * 0.8, size * 0.1, size * 0.62, size * 0.5);
            context.arc(0, size * 0.35, size * 0.64, 0.24, Math.PI - 0.24);
            context.quadraticCurveTo(-size * 0.8, size * 0.1, -size * 0.16, -size * 0.8);
        } else {
            traceSoft(context, [[0, -1], [0.82, -0.66], [0.76, 0.34], [0, 1.02], [-0.76, 0.34], [-0.82, -0.66]].map(([across, down]) => [across * size, down * size]), size * 0.34);
        }
        context.fill();
    }
};

const drawBubbles = (context: Paint, view: LapDashView, track: Track, now: number) => {
    for (const bubble of Object.values(view.bubbles)) {
        if (!bubble) continue;
        const { x, y } = bubbleAt(track, bubble, now);
        context.globalAlpha = ease((bubble.at + bubbleFor - now) / fadeFor);
        drawBubble(context, x, y, bubbleRadius, now);
    }
    context.globalAlpha = 1;
};

const drawRockets = (context: Paint, view: LapDashView, track: Track, page: DrawPage) => {
    for (const rocket of Object.values(view.rockets)) {
        if (!rocket) continue;
        const spot = page.positions?.[rocket.to];
        if (rocket.burst) {
            blast(context, rocket.burst, 48, page.now - rocket.burst.at, rocket.by);
            continue;
        }
        const { x, y, heading } = rocketAt(track, rocket, page.now, spot && placeOf(track, spot));
        drawFlame(context, x - Math.cos(heading) * 24, y - Math.sin(heading) * 24, heading + Math.PI / 2, page.now, 0.62);
        drawProp(context, "rocket", x, y, { size: 0.52, turn: heading + Math.PI / 2 });
        if (!spot) continue;
        const reach = runnerRadius + ringGap + 22 * (1 - ease((page.now - rocket.at) / rocketLead));
        ring(context, colours.warning, strokes.thin, spot.x, spot.y, reach);
        for (let mark = 0; mark < 4; mark++) {
            const [ahead, down] = [Math.cos((mark * Math.PI) / 2), Math.sin((mark * Math.PI) / 2)];
            line(context, colours.warning, strokes.thin, [[spot.x + ahead * (reach - 7), spot.y + down * (reach - 7)], [spot.x + ahead * (reach + 7), spot.y + down * (reach + 7)]]);
        }
    }
};

const drawPull = (context: Paint, track: Track, from: Place, to: Place, now: number) => {
    const gap = gapAlong(track.lap, from.along, to.along) - 76;
    const count = Math.floor(gap / 34);
    for (let arc = 0; arc < count; arc++) {
        const share = ((((arc - now / 130) % count) + count) % count) / count;
        const { x, y, heading } = spotAt(track, from.along + 54 + share * gap, from.across + (to.across - from.across) * share);
        context.globalAlpha = Math.min(1, share * 5, (1 - share) * 5);
        line(context, arc % 2 ? colours.text : colours.danger, strokes.ring, [-1.1, -0.55, 0, 0.55, 1.1].map((side): Spot => [x + Math.cos(heading + side) * (12 + 8 * share), y + Math.sin(heading + side) * (12 + 8 * share)]));
    }
    context.globalAlpha = 1;
};

const drawStorms = (context: Paint, view: LapDashView, { now, positions }: DrawPage) => {
    for (const [key, strike] of Object.entries(view.strikes)) {
        const [slot, spot] = [Number(key), positions?.[Number(key)]];
        if (!spot || !strike) continue;
        const since = now - strike.at;
        const isHit = isStruck(view, slot, now);
        const shown = ease((since + strikeLead) / 400) * ease(((strike.hit === false ? 500 : strikeFor + 200) - since) / 300);
        if (shown <= 0) continue;
        const [x, y] = [spot.x + 3 * Math.sin(now / 90 + slot), spot.y - 62];
        if (since < 0) drawProgressRing(context, spot.x, spot.y, runnerRadius + ringGap / 2, -since / strikeLead, colours.warning);
        else if (since < 260) drawGlow(context, spot.x, spot.y, 90, colours.warning);
        if (since >= 0 && since < 420) {
            context.globalAlpha = 1 - ease((since - 220) / 200);
            swell(context, x + 5, y + 36, 1.9 - 0.6 * ease(since / 160), () => drawBolt(context, 0, 0, 24));
            context.globalAlpha = 1;
        }
        for (let spark = 0; isHit && spark < 3; spark++) {
            const turn = spark * 2.1 + Math.floor(now / 110) * 1.3;
            line(context, spark ? colours.warning : colours.text, strokes.thin, [[15, -0.16], [21, 0.14], [25, -0.1], [32, 0.12]].map(([far, bent]): Spot => [spot.x + Math.cos(turn + bent) * far, spot.y + Math.sin(turn + bent) * far]));
        }
        swell(context, x, y, shown, () => drawProp(context, "cloud", 0, 0, { size: 0.32 }));
    }
};

const keepItems = (context: Paint) => layAhead("lapDash items", () => {
    for (const item of ["turbo", "magnet", "rocket", "storm"] as const) for (const size of heldSizes) drawItem(context, item, size * heldShare);
    drawProp(context, "rocket", 0, 0, { size: 0.52 });
    drawProp(context, "magnet", 0, 0, { size: 0.5 });
    drawProp(context, "cloud", 0, 0, { size: 0.32 });
});

const drawItemBoxes = (context: Paint, view: LapDashView, track: Track, now: number) => {
    track.boxes.forEach((box, index) => {
        const backAt = view.taken[index];
        const shown = backAt === undefined ? 1 : ease((now - backAt + fadeFor) / fadeFor);
        if (shown <= 0) return;
        context.save();
        context.globalAlpha = shown;
        context.translate(box.x, box.y + Math.sin(now / 300 + index) * 2);
        shade(context, 3, 19, 17, 6);
        context.rotate(Math.sin(now / 700 + index * 2) * 0.12);
        const isToy = drawItemBox(context);
        if (!isToy) {
            drawBoxes(context, [{ x: -17, y: -17, width: 34, height: 34, radius: radii.small, tint: colours.warningTonal }], { fill: colours.surface });
            context.strokeStyle = colours.warning;
            context.lineWidth = strokes.thin;
            context.beginPath();
            context.roundRect(-17, -17, 34, 34, radii.small);
            context.stroke();
        }
        drawText(context, "?", 0, 1, { size: sizes.label, weight: 700, colour: isToy ? "#4a2c0c" : colours.warning, align: "center" });
        context.restore();
    });
};

const drawSlicks = (context: Paint, view: LapDashView, now: number) => {
    for (const [id, slick] of Object.entries(view.slicks)) {
        if (!slick) continue;
        const shown = ease((now - slick.at + slickLead) / fadeFor) * ease((slick.at + slickFor - now) / fadeOutFor);
        if (shown <= 0) continue;
        const turned = (Number(id) % 4) * 1.3;
        context.globalAlpha = shown;
        if (drawSlick(context, slick.x, slick.y, Number(id) % 4, 0.6 + 0.4 * shown)) continue;
        for (const [across, down, radius] of slickDiscs) disc(context, "#0c0c0f", slick.x + across * Math.cos(turned) - down * Math.sin(turned), slick.y + across * Math.sin(turned) + down * Math.cos(turned), radius * (0.6 + 0.4 * shown));
        context.lineWidth = strokes.thin;
        context.lineCap = "round";
        for (const [radius, colour, from] of [[15, oilColour, 0.4], [10, colours.accent, 0.8], [19, colours.danger, 1]] as const) {
            context.globalAlpha = shown * alphas.soft;
            context.strokeStyle = colour;
            context.beginPath();
            context.ellipse(slick.x, slick.y, radius, radius * 0.75, turned, from + Math.sin(now / 900) * 0.2, from + 1.7);
            context.stroke();
        }
    }
    context.globalAlpha = 1;
};

const drawRunners = (context: Paint, view: LapDashView, track: Track, page: DrawPage) => {
    const now = page.now;
    const beams: Spot[] = [];
    for (const [key, spot] of yoursLast(page.positions, page.you)) {
        const slot = Number(key);
        if (!spot || view.laps[slot] === undefined) continue;
        const place = placeOf(track, spot);
        const { heading } = place;
        const [ahead, down] = [Math.cos(heading), Math.sin(heading)];
        const at = (along: number, across: number): Spot => [spot.x + ahead * along - down * across, spot.y + down * along + ahead * across];
        if (track.id === "harbour") {
            const [x, y] = at(20, 0);
            const near = Math.min(...beams.map((beam) => Math.hypot(beam[0] - x, beam[1] - y)));
            lightUp(context, [x, y, 70], 420, "#ffe0a8", 2.2 * clamp((near - 14) / 40, 0, 1), [heading, 0.42]);
            beams.push([x, y]);
        }
        const running = view.boosts[slot];
        const puller = running?.to === undefined ? undefined : page.positions?.[running.to];
        const boosted = glideOf(`lap boost ${slot}`, running !== undefined && now < running.until, now, 120);
        const drafted = glideOf(`lap slip ${slot}`, now < (view.slips[slot] ?? 0), now);
        if (running && now < running.until && puller) {
            drawPull(context, track, place, placeOf(track, puller), now);
            ring(context, colours.danger, strokes.thin, puller.x, puller.y, runnerRadius + ringGap);
            drawProp(context, "magnet", ...at(36, 0), { size: 0.5, turn: heading - Math.PI / 2 });
        } else if (running && now < running.until) {
            const strength = ease(Math.min(boosted, (running.until - now) / fadeFor));
            const turbo = running.speed === turboSpeed;
            const look = lookOf(slot);
            context.globalAlpha = strength;
            drawGlow(context, spot.x, spot.y, runnerRadius * 3, turbo ? colours.warning : colours.accent);
            for (const [back, share] of [[54, 0.1], [36, 0.2], [18, 0.35]]) drawShape(context, look.shape, ...at(-back, 0), runnerRadius, look.colour, share);
            if (turbo) drawFlame(context, ...at(-18, 0), heading + Math.PI / 2, now + slot * 700, 1.25);
        } else if (drafted) {
            for (let streak = 0; streak < 4; streak++) {
                const run = (now / 260 + streak * 0.31) % 1;
                const across = [-25, 25, -18, 18][streak];
                context.globalAlpha = alphas.others * drafted * Math.sin(run * Math.PI);
                line(context, colours.text, strokes.thin, [at(30 - run * 66, across), at(6 - run * 66, across)]);
            }
        }
        context.globalAlpha = 1;
        const guarded = view.shields[slot];
        context.globalAlpha = guarded === undefined ? 1 : ease((guarded - now) / fadeOutFor);
        drawShield(context, slot, guarded ?? 0, now, spot.x, spot.y, runnerRadius + ringGap);
        context.globalAlpha = 1;
        const caught = view.caught[slot];
        if (caught !== undefined && now < caught) {
            context.globalAlpha = ease((caught - now) / fadeFor);
            drawBubble(context, spot.x, spot.y, bubbleRadius + (runnerRadius + ringGap - bubbleRadius) * ease(shownFor(`lap caught ${slot}`, caught, now) / fadeFor), now);
            context.globalAlpha = 1;
        }
        const you = slot === page.you;
        const held = view.held[slot];
        const since = shownFor(`lap item ${slot}`, held ?? null, now);
        if (held) {
            const size = heldSizes[you ? 0 : 1];
            swell(context, spot.x + runnerRadius + size, spot.y - runnerRadius - size * 0.6, 0.3 + 0.7 * ease(since / fadeFor), () => {
                drawBoxes(context, [{ x: -size, y: -size, width: size * 2, height: size * 2, radius: size, tint: you ? colours.tonal : null }], { fill: colours.popover });
                drawItem(context, held, size * heldShare);
            });
        }
        const leads = ease(glideOf(`lap crown ${slot}`, placeIn(view.laps, slot) === 1 && view.laps[slot] > 0.1, now));
        if (leads) swell(context, spot.x - 1, spot.y - runnerRadius - 18, leads, () => void (drawCrown(context) || shape(context, colours.warning, [[-12, 8], [-14, -5], [-6, 2], [0, -8], [6, 2], [14, -5], [12, 8]])));
    }
};

export default {
    id: "lapDash",
    title: "Lap Dash",
    rules: ["Drive the most laps", "Draft behind rivals", "Right click uses your item"],
    blurb: "Race a real track with items",
    track: "race",
    mouse: "run",
    air: "paper",
    level: true,
    luckySpots: ({ track }) => tracks[track].open,

    start: (slots, random, goAt) => {
        const track = Math.floor(random() * tracks.length);
        const grid = shuffle(random, slots).map((slot, place) => ({ slot, back: gridApart * (Math.floor(place / gridAcross.length) + 1), across: gridAcross[place % gridAcross.length] }));
        return {
            slots,
            random,
            endsAt: goAt + length,
            starts: Object.fromEntries(
                grid.map(({ slot, back, across }) => {
                    const { x, y } = spotAt(tracks[track], -back, across);
                    return [slot, { x: Math.round(x), y: Math.round(y) }];
                }),
            ),
            track,
            progress: Object.fromEntries(grid.map(({ slot, back }) => [slot, -back])),
            last: {},
            laps: zeros(slots),
            held: {},
            boosts: {},
            shields: {},
            spins: {},
            caught: {},
            tucked: {},
            slips: {},
            taken: {},
            slicks: {},
            bubbles: {},
            rockets: {},
            strikes: {},
            nextId: 1,
            signalled: {},
            pauses: {},
            tricks: zeros(slots),
        };
    },

    tick: (game, now, positions, lags, effects) => {
        const track = tracks[game.track];
        const present = game.slots.filter((slot) => !game.away?.has(slot) && positions[slot]);
        const places: { [slot: number]: Place } = Object.fromEntries(present.map((slot) => [slot, placeOf(track, positions[slot]!)]));
        for (const slot of game.slots) if (!places[slot]) delete game.last[slot];
        for (const slot of Object.keys(game.laps).map(Number)) if (!game.slots.includes(slot)) delete game.laps[slot];
        for (const [timers, rest] of [[game.shields, 0], [game.slips, 0], [game.spins, spinRest], [game.caught, spinRest]] as const) for (const slot of Object.keys(timers).map(Number)) if (now >= timers[slot]! + rest) delete timers[slot];
        for (const [slot, running] of Object.entries(game.boosts)) if (running && now >= running.until) delete game.boosts[Number(slot)];
        for (const [box, backAt] of Object.entries(game.taken)) if (now >= backAt) delete game.taken[Number(box)];
        for (const [id, slick] of Object.entries(game.slicks)) if (slick && now >= slick.at + slickFor) delete game.slicks[Number(id)];
        for (const [id, bubble] of Object.entries(game.bubbles)) if (bubble && now >= bubble.at + bubbleFor) delete game.bubbles[Number(id)];
        for (const [slot, strike] of Object.entries(game.strikes)) if (strike && now >= strike.at + strikeFor + spinRest) delete game.strikes[Number(slot)];

        nudgeApart(game, present, positions, places, now, effects);
        for (const slot of present) {
            const place = places[slot];
            const late = behindHost(lags, slot, lagMost);
            const moved = gapAlong(track.lap, game.last[slot] ?? place.along, place.along);
            game.last[slot] = place.along;
            if (Math.abs(moved) <= snapReach) game.progress[slot] += moved;
            game.laps[slot] = Math.round((game.progress[slot] / track.lap) * 1000) / 1000 || 0;

            const dashing = Boolean(positions[slot]!.dashing);
            if (dashing && !game.signalled[slot]) useItem(game, slot, place, present, now, late, effects);
            game.signalled[slot] = dashing;

            const strike = game.strikes[slot];
            if (strike && strike.hit === undefined && now >= strike.at) {
                strike.hit = game.shields[slot] === undefined;
                delete game[strike.hit ? "boosts" : "shields"][slot];
                if (!strike.hit) effects.push({ kind: "sound", name: "miss", slot });
            }
            const pull = game.boosts[slot];
            if (pull?.to !== undefined && (!places[pull.to] || (now > pull.until - pullFor + pullLeast && game.progress[pull.to] - game.progress[slot] < pullUntil))) delete game.boosts[slot];

            const spinning = (game.spins[slot] ?? 0) > now;
            const near = (spot: Point, reach: number) => apart(spot, positions[slot]!) <= reach;
            if (!spinning && track.boosters.some((pad) => near(pad, padReach))) {
                if (!game.boosts[slot]) effects.push({ kind: "sound", name: "dash", slot });
                boost(game, slot, padSpeed, now + padFor + padBehindFor * behindOf(game, slot) + late, now);
            }

            const box = game.held[slot] ? -1 : track.boxes.findIndex((spot, index) => game.taken[index] === undefined && near(spot, boxReach));
            if (box >= 0) {
                game.taken[box] = Math.round(now + boxRest);
                game.held[slot] = rollItem(game.random, behindOf(game, slot));
                effects.push({ kind: "sound", name: "coin", slot });
            }

            const oil = Object.entries(game.slicks).find(([, slick]) => slick && now >= slick.at + (slick.by === slot ? slickOwn : 0) && near(slick, slickReach));
            const bubble = Object.entries(game.bubbles).find(([, each]) => each && each.by !== slot && near(bubbleAt(track, each, now), bubbleRadius + runnerRadius));
            if ((oil || bubble) && !isResting(game, slot, now)) {
                if (oil) delete game.slicks[Number(oil[0])];
                else delete game.bubbles[Number(bubble![0])];
                if (game.shields[slot] !== undefined) {
                    delete game.shields[slot];
                    effects.push({ kind: "sound", name: "miss", slot });
                } else if (oil) {
                    const by = oil[1]!.by;
                    spin(game, slot, place, now, late, effects);
                    if (by !== slot && game.tricks[by] !== undefined) game.tricks[by] += 1;
                } else {
                    game.caught[slot] = Math.round(now + caughtFor + late);
                    effects.push({ kind: "sound", name: "slow", slot });
                }
            }

            const tucked = moved > 0 && present.some((other) => other !== slot && Math.abs(places[other].across - place.across) <= slipAcross && gapAlong(track.lap, place.along, places[other].along) > runnerRadius && gapAlong(track.lap, place.along, places[other].along) <= slipReach);
            if (!tucked) delete game.tucked[slot];
            else if (now - (game.tucked[slot] ??= now) >= slipAfter && (game.slips[slot] ?? 0) < now + slipFor / 2) game.slips[slot] = Math.round(now + slipFor);
        }

        for (const [id, rocket] of Object.entries(game.rockets)) {
            if (!rocket) continue;
            if (rocket.burst) {
                if (now >= rocket.burst.at + burstFor) delete game.rockets[Number(id)];
                continue;
            }
            const target = places[rocket.to];
            const isThere = target && now >= rocket.at + rocketLead && rocketLeft(track, rocket, now, target) <= 0 && !isResting(game, rocket.to, now);
            if (!isThere && now < rocket.at + rocketFor) continue;
            const { x, y } = isThere ? positions[rocket.to]! : rocketAt(track, rocket, now, target);
            rocket.burst = { x: Math.round(x), y: Math.round(y), at: Math.round(now) };
            if (!isThere) continue;
            effects.push({ kind: "sound", name: "burst" });
            if (game.shields[rocket.to] !== undefined) {
                delete game.shields[rocket.to];
                effects.push({ kind: "sound", name: "miss", slot: rocket.to });
            } else {
                spin(game, rocket.to, target, now, behindHost(lags, rocket.to, lagMost), effects);
                effects.push({ kind: "sound", name: "boom", slot: rocket.to });
            }
        }
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        track: game.track,
        laps: game.laps,
        held: game.held,
        boosts: game.boosts,
        shields: game.shields,
        spins: game.spins,
        caught: game.caught,
        slips: game.slips,
        taken: game.taken,
        slicks: game.slicks,
        bubbles: game.bubbles,
        rockets: game.rockets,
        strikes: game.strikes,
    }),

    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.spins[slot] ?? 0)).map((slot) => [slot, { knocked: true }])),

    control: (view, slot, now) => {
        const track = tracks[view.track];
        const spinning = now < (view.spins[slot] ?? 0);
        const running = view.boosts[slot];
        const pace = running && now < running.until ? running.speed : now < (view.slips[slot] ?? 0) ? slipSpeed : speed;
        return { mode: "run", at: view.starts[slot], speed: spinning ? spinSpeed : now < (view.caught[slot] ?? 0) ? caughtSpeed : isStruck(view, slot, now) ? strikeSpeed : pace, steer: spinning ? track.sliding : track.steer, walls: track.walls, dash: signal };
    },

    bot: (view, page) => {
        const track = tracks[view.track];
        const at = placeOf(track, page.at);
        const stretch = Math.floor(at.along / 420);
        const look = 150;
        let across = track.flow[placeIndex(track, at.along + look)] + (page.luck(`line ${stretch}`) - 0.5) * 60;
        const oil = Object.entries(view.slicks).find(([id, slick]) => {
            if (!slick || page.luck(`oil ${id}`) < 0.3) return false;
            const spot = placeOf(track, slick);
            const gap = gapAlong(track.lap, at.along, spot.along);
            return gap > 0 && gap < 260 && Math.abs(spot.across - across) < slickReach + 14;
        })?.[1];
        if (oil) {
            const spot = placeOf(track, oil);
            across = spot.across + (spot.across > 0 ? -1 : 1) * (slickReach + 22);
        }
        const target = spotAt(track, at.along + look, clamp(across, 30 - roadHalf, roadHalf - 30));
        const gaps = Object.entries(page.positions).flatMap(([key, spot]) => (spot && Number(key) !== page.slot ? [gapAlong(track.lap, at.along, placeOf(track, spot).along)] : []));
        const item = view.held[page.slot];
        const straight = Math.abs(angleBetween(at.heading, spotAt(track, at.along + 380).heading)) < 0.35;
        const leads = Object.entries(view.laps).flatMap(([other, laps]) => (Number(other) !== page.slot && laps > view.laps[page.slot] ? [(laps - view.laps[page.slot]) * track.lap] : [])).sort((one, other) => one - other);
        const wanted = item === "turbo" ? straight : item === "oil" ? gaps.some((gap) => gap < -70 && gap > -420) : item === "bubble" ? gaps.some((gap) => gap > 60 && gap < 500) : item === "rocket" ? leads[0] < 1000 : item === "magnet" ? leads.some((gap) => gap > 160 && gap < 700) : item === "storm" ? leads.at(-1)! > 300 : Object.keys(view.slicks).length > 0 || view.strikes[page.slot] !== undefined;
        return { x: target.x, y: target.y, dash: item !== undefined && !(needsRival.includes(item) && !leads.length) && page.luck(`use ${Math.floor(page.now / 400)}`) < (wanted ? 0.3 : 0.05) };
    },

    draw: (context, view, page) => {
        const track = tracks[view.track];
        const isLaid = drawTrack(context, () => laneOf(track), track.id, page.now);
        keepSlicks(context);
        keepItems(context);
        if (!isLaid) {
            drawLayer(context, "lapDash", track.id, (layer) => {
                scenes[track.id](layer, track);
                vignette(layer, 0.3);
            });
            drawMoving(context, track, page.now);
        }
        drawPads(context, track, page.now, isLaid);
        drawSlicks(context, view, page.now);
        drawItemBoxes(context, view, track, page.now);
        drawRunners(context, view, track, page);
        drawBubbles(context, view, track, page.now);
        drawStorms(context, view, page);
        drawRockets(context, view, track, page);
    },

    scoreOf: (view, slot) => {
        const place = placeText(placeIn(view.laps, slot));
        return Object.keys(view.laps).length > namedPills ? place : `${place} · ${decimal(view.laps[slot] ?? 0)}`;
    },

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.progress[slot] })),

    resultOf: (game, slot) => lapsText(game.laps[slot]),

    award: (game) => ({
        title: "Slick Operator",
        lines: ["Left a little something on the road", "Nobody saw the puddle"],
        lowest: false,
        entries: game.slots.filter((slot) => game.tricks[slot] > 0).map((slot) => ({ slot, value: game.tricks[slot], text: countText(game.tricks[slot], "Spin") })),
    }),
} satisfies MiniGame<LapDashGame, LapDashView>;

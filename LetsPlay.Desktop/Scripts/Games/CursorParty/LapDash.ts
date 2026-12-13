import type { DrawPage, Effect, MiniGame, MiniGameState, Pillar, Point, Positions, Random } from "../Contract.ts";
import { drawShape, lookOf } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { runnerRadius } from "../Runner.ts";
import { block, disc, lamp, line, oak, type Paint, pool, shadow, shape, type Spot, stone, vignette } from "../Scenery.ts";
import { alphas, boardHeight, boardWidth, colours, countText, drawBoxes, drawGlow, drawLayer, drawShield, drawText, ease, fadeFor, fadeOutFor, namedPills, radii, ringGap, sizes, strokes, terrain } from "../Theme.ts";

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export type Item = "oil" | "turbo" | "shield";

// Oil On The Road, Slippery From at On
interface Slick extends Point {
    by: number;
    at: number;
}

// A Pad's Or A Turbo's Speed Until It Wears Off
interface Boost {
    speed: number;
    until: number;
}

export interface LapDashGame extends MiniGameState {
    random: Random;
    endsAt: number;
    starts: { [slot: number]: Point };
    track: number;

    // Px From Line, Negative On Grid, Plus Last Lap Spot
    progress: BySlot;
    last: SomeSlots;
    laps: BySlot;
    held: { [slot: number]: Item | undefined };
    boosts: { [slot: number]: Boost | undefined };
    shields: SomeSlots;
    spins: SomeSlots;

    // Slipstream Start Per Runner And How Long It Pulls
    tucked: SomeSlots;
    slips: SomeSlots;

    // Taken Boxes By Number, Back At That Time
    taken: { [box: number]: number };
    slicks: { [id: number]: Slick | undefined };
    nextId: number;
    signalled: { [slot: number]: boolean | undefined };
    pauses: { [pair: string]: number | undefined };
    tricks: BySlot;
}

export interface LapDashView {
    endsAt: number;
    starts: { [slot: number]: Point };
    track: number;
    laps: BySlot;
    held: { [slot: number]: Item | undefined };
    boosts: { [slot: number]: Boost | undefined };
    shields: SomeSlots;
    spins: SomeSlots;
    slips: SomeSlots;
    taken: { [box: number]: number };
    slicks: { [id: number]: Slick | undefined };
}

export const length = 50000;

// Turns 5 Rad/s; Oil Halves Speed And Takes Most Steering
export const speed = 560;
export const slipSpeed = 640;
export const padSpeed = 760;
export const turboSpeed = 860;
export const spinSpeed = 280;
export const turn = 5;
const slippery = 1.6;

// Road 168 Px Wide, Barriers Are Pillars Just Outside
export const roadHalf = 84;
const barrierRadius = 20;
const barrierEvery = 24;

// Runners Start Four Abreast Behind The Line
const gridAcross = [-54, -18, 18, 54];
const gridApart = 44;

// Pad Lasts Longer Further Behind, Full From A Third Lap
const padReach = 56;
export const padFor = 600;
export const padBehindFor = 1100;
export const behindFull = 1600;

// Three Boxes A Row, Each Returns 2 S After Taken
const boxAcross = [-46, 0, 46];
const boxReach = 34;
export const boxRest = 2000;
export const turboFor = 1100;
export const shieldFor = 8000;

// Oil Slippery After 150 Ms, For Owner After 1 S
const slickReach = 34;
export const slickBack = 50;
export const slickLead = 150;
export const slickOwn = 1000;
export const slickFor = 10000;
export const spinFor = 800;

// No Second Spin Until 1 S After The Last
export const spinRest = 1000;
const spinPush = 260;

// 180 Px Behind Someone For 0.5 S Pulls You Along
export const slipReach = 180;
const slipAcross = 44;
export const slipAfter = 500;
export const slipFor = 900;

// Touch Nudges Both 60 Px, Each Pair Every 0.4 S
export const nudge = 240;
const nudgePause = 400;

// Late Learned Effects Last Longer, Up To 100 Ms
export const lagMost = 100;

// A Jump Over 200 Px Was A Snap, Adding Nothing
const snapReach = 200;

// Where The Road Turns, How Round
type Corner = readonly [x: number, y: number, radius: number];

// A Spot On The Centre Line
interface Sample extends Point {
    heading: number;
}

interface Plan {
    id: string;
    corners: readonly Corner[];
    line: Point;

    // Shares Of A Lap, Pads With How Far Across
    pads: readonly (readonly [share: number, across: number])[];
    rows: readonly number[];
}

const plans: Plan[] = [
    {
        // Through The Woods: Sweeps, A Hairpin And A Chicane
        id: "forest",
        corners: [[250, 900, 170], [128, 540, 200], [270, 180, 170], [760, 180, 125], [760, 650, 130], [1020, 650, 130], [1020, 180, 125], [1790, 180, 130], [1790, 350, 110], [1665, 530, 110], [1790, 710, 110], [1790, 900, 130]],
        line: { x: 1240, y: 900 },
        pads: [[0.12, 0], [0.5, 34], [0.93, -34]],
        rows: [0.24, 0.56, 0.83],
    },
    {
        // Round The Harbour At Night: Straights And Tight Corners
        id: "harbour",
        corners: [[480, 180, 120], [480, 470, 120], [125, 540, 125], [125, 905, 125], [880, 905, 120], [880, 540, 120], [1340, 470, 120], [1340, 905, 120], [1790, 905, 125], [1790, 180, 125]],
        line: { x: 1180, y: 180 },
        pads: [[0.1, 30], [0.4, -30], [0.82, 0]],
        rows: [0.2, 0.52, 0.94],
    },
    {
        // Down The Canyon: Long Sweeps, Hardly A Straight
        id: "canyon",
        corners: [[300, 905, 230], [110, 560, 230], [230, 178, 190], [720, 178, 260], [960, 560, 170], [1240, 178, 260], [1800, 178, 190], [1800, 600, 170], [1435, 650, 120], [1380, 905, 150], [850, 838, 600]],
        line: { x: 900, y: 845 },
        pads: [[0.27, 30], [0.56, 0], [0.8, -30]],
        rows: [0.14, 0.42, 0.68],
    },
];

const stepLength = 10;
const angleBetween = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// Centre Line As Even Steps Along Straights And Arcs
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
        const straight = Math.hypot(next.x - last.x, next.y - last.y);
        for (let along = 1; along < straight; along++) walked.push({ x: last.x + Math.cos(last.heading) * along, y: last.y + Math.sin(last.heading) * along, heading: last.heading });
    }
    const count = Math.round(walked.length / stepLength);
    const even = [...Array(count).keys()].map((index) => walked[Math.floor((index * walked.length) / count)]);
    const first = even.reduce((best, sample, index) => (Math.hypot(sample.x - line.x, sample.y - line.y) < Math.hypot(even[best].x - line.x, even[best].y - line.y) ? index : best), 0);
    return [...even.slice(first), ...even.slice(0, first)];
};

// Road Spot: Distance Along The Lap, Offset Right Of Centre
export interface Place {
    along: number;
    across: number;
    heading: number;
}

export interface Track extends Plan {
    samples: Sample[];

    // One Lap In Px
    lap: number;
    walls: Pillar[];

    // How Far Across The Quickest Line Runs At Each Sample
    flow: number[];
    boosters: Sample[];
    boxes: Point[];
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

// Nearest Centre Line Spot, Always On The Runner's Stretch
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

// Shorter Way Between Spots, Negative When Behind
export const gapAlong = (lap: number, from: number, to: number): number => ((((to - from) % lap) + lap * 1.5) % lap) - lap / 2;

const trackOf = (plan: Plan): Track => {
    const samples = samplesOf(plan);
    const lap = samples.reduce((sum, sample, index) => sum + Math.hypot(sample.x - samples.at(index - 1)!.x, sample.y - samples.at(index - 1)!.y), 0);
    const line = { samples, lap };
    // Pillars Down Both Sides, Evenly However The Road Bends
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
    // Toward The Inside Of Each Bend, Smoothed Over 320 Px
    const pull = samples.map((_, index) => {
        const bend = angleBetween(samples.at(index - 3)!.heading, samples[(index + 3) % samples.length].heading);
        return Math.sign(bend) * Math.min(46, Math.abs(bend) * 140);
    });
    const flow = pull.map((_, index) => Array.from({ length: 33 }, (_, near) => pull[(index + near - 16 + pull.length) % pull.length]).reduce((sum, each) => sum + each / 33, 0));
    const heading = samples[0].heading;
    return {
        ...plan,
        ...line,
        walls,
        flow,
        boosters: plan.pads.map(([share, across]) => spotAt(line, share * lap, across)),
        boxes: plan.rows.flatMap((share) => boxAcross.map((across) => spotAt(line, share * lap, across))),
        steer: { turn, heading },
        sliding: { turn: slippery, heading },
    };
};

export const tracks: Track[] = plans.map(trackOf);

// Laps With One Decimal, Never Minus Zero
const decimal = (laps: number) => (Math.round(laps * 10) / 10 || 0).toFixed(1);
export const lapsText = (laps: number): string => `${decimal(laps)} ${decimal(laps) === "1.0" ? "Lap" : "Laps"}`;

// 1st, 2nd, 3rd, 4th
const ordinals = ["th", "st", "nd", "rd"];
export const placeText = (place: number): string => `${place}${ordinals[place] ?? "th"}`;
const placeIn = (laps: BySlot, slot: number) => 1 + Object.values(laps).filter((other) => other > (laps[slot] ?? 0)).length;

// 0 For Leader, 1 From A Third Lap Behind
const behindOf = (game: LapDashGame, slot: number) => Math.min(1, (Math.max(...game.slots.map((other) => game.progress[other])) - game.progress[slot]) / behindFull);

// Further Back Likelier Turbo, Leader Mostly Guards
const rollItem = (random: Random, behind: number): Item => {
    if (random() < 0.15 + 0.6 * behind) return "turbo";
    return random() < 0.55 ? "oil" : "shield";
};

// A Slower Boost Never Cuts A Faster One Short
const boost = (game: LapDashGame, slot: number, to: number, until: number, now: number) => {
    const running = game.boosts[slot];
    if (running && running.until > now && running.speed > to) return;
    game.boosts[slot] = { speed: to, until: Math.round(until) };
};

const useItem = (game: LapDashGame, slot: number, at: Place, now: number, late: number, effects: Effect[]) => {
    const item = game.held[slot];
    if (!item) return;
    delete game.held[slot];
    if (item === "turbo") boost(game, slot, turboSpeed, now + turboFor + late, now);
    else if (item === "shield") game.shields[slot] = Math.round(now + shieldFor);
    else {
        const spot = spotAt(tracks[game.track], at.along - slickBack, Math.min(roadHalf - slickReach, Math.max(slickReach - roadHalf, at.across)));
        game.slicks[game.nextId++] = { x: Math.round(spot.x), y: Math.round(spot.y), by: slot, at: Math.round(now + slickLead) };
    }
    effects.push({ kind: "sound", name: item === "oil" ? "splash" : "bank", slot });
};

// Slips Off The Pace Briefly, Never Stops
const spin = (game: LapDashGame, slot: number, at: Place, now: number, late: number, effects: Effect[]) => {
    game.spins[slot] = Math.round(now + spinFor + late);
    delete game.boosts[slot];
    delete game.slips[slot];
    const side = at.across < 0 ? 1 : -1;
    effects.push({ slot, kind: "push", x: -Math.sin(at.heading) * spinPush * side, y: Math.cos(at.heading) * spinPush * side }, { kind: "sound", name: "out", slot });
};

// Touching Runners Slide Apart, Nobody Is Rammed Or Pushed
const nudgeApart = (game: LapDashGame, present: readonly number[], positions: Positions, places: { [slot: number]: Place }, now: number, effects: Effect[]) => {
    for (const [index, first] of present.entries()) {
        for (const second of present.slice(index + 1)) {
            const pair = `${first}:${second}`;
            if (now < (game.pauses[pair] ?? 0) || Math.hypot(positions[first]!.x - positions[second]!.x, positions[first]!.y - positions[second]!.y) >= runnerRadius * 2) continue;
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

// Right Click Here Is Only A Signal
const signal = { factor: 1, cooldown: 400 };

// A Stroke Along The Road Or A Part Of It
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

// How Far A Spot Lies From The Road's Edge
const offRoad = (track: Track, x: number, y: number) => Math.abs(placeOf(track, { x, y }).across) - roadHalf;

// Stretches Where The Road Bends, Side 1 To The Right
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

// What Each Setting Paints Its Road With
interface Tones {
    ground: string;
    patches: readonly string[];
    verge: string;
    trap: string | null;
    rail: string;
    railDash: number[];
}

// Two Chequer Rows At The Line, Grid Boxes Behind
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

// Verge, Traps, Barrier, Tarmac, Rubber, Skids, Kerbs And Tyres
const paintRoad = (context: Paint, track: Track, tones: Tones) => {
    const random = seeded(31);
    const bends = bendsOf(track);
    strokeRoad(context, track, tones.verge, roadHalf * 2 + 92);
    for (const { from, to, side } of bends) {
        if (!tones.trap) continue;
        strokeRoad(context, track, tones.trap, 66, -side * (roadHalf + 46), from - 50, to + 50, [], "round");
        // Raked Into Furrows
        for (const across of [30, 46, 62]) strokeRoad(context, track, terrain.deep, strokes.hair, -side * (roadHalf + across), from - 50, to + 50);
    }
    strokeRoad(context, track, terrain.shadow, roadHalf * 2 + 44);
    strokeRoad(context, track, colours.chrome, roadHalf * 2 + 24);
    for (const side of [-1, 1]) strokeRoad(context, track, tones.rail, 7, side * (roadHalf + 7), 0, track.lap, tones.railDash);
    strokeRoad(context, track, colours.lifted, roadHalf * 2);
    // Mended Patches
    context.globalAlpha = 0.05;
    for (let patch = 0; patch < 46; patch++) {
        const from = random() * track.lap;
        strokeRoad(context, track, random() < 0.5 ? "#ffffff" : "#000000", between(random, 26, 70), between(random, -44, 44), from, from + between(random, 40, 190));
    }
    // Rubber Laid Where Everyone Drives
    const driven = track.flow.map((across, index) => {
        const { x, y } = spotAt(track, (index * track.lap) / track.flow.length, across);
        return [x, y] as const;
    });
    for (const [width, strength] of [[78, 0.07], [48, 0.1], [20, 0.09]]) {
        context.globalAlpha = strength;
        line(context, "#000000", width, [...driven, driven[0]]);
    }
    // Skids Into The Bends, Two Tyres Each
    context.globalAlpha = 0.24;
    for (const { from, side } of bends) {
        for (let skid = 0; skid < 3; skid++) {
            const [at, drift, start, reach] = [from - between(random, 40, 150), between(random, 14, 46) * side, between(random, -44, 44), between(random, 90, 190)];
            for (const tyre of [-6, 6]) {
                const marks = [...Array(12).keys()].map((step) => {
                    const { x, y } = spotAt(track, at + (reach * step) / 11, Math.max(-66, Math.min(66, start + tyre - drift * (step / 11) ** 2)));
                    return [x, y] as const;
                });
                line(context, "#000000", 3.5, marks);
            }
        }
    }
    context.globalAlpha = 1;
    strokeRoad(context, track, colours.line, 4, 0, 0, track.lap, [34, 46]);
    for (const side of [-1, 1]) strokeRoad(context, track, colours.textFaint, strokes.hair, side * (roadHalf - 4));
    for (const { from, to, side } of bends) {
        context.globalAlpha = alphas.others;
        for (const edge of [-1, 1]) {
            // Longer On The Inside, Where The Line Clips Them
            const reach = edge === side ? 46 : 14;
            strokeRoad(context, track, terrain.sail, 12, edge * (roadHalf - 6), from - reach, to + reach);
            strokeRoad(context, track, colours.danger, 12, edge * (roadHalf - 6), from - reach, to + reach, [17, 17]);
        }
        context.globalAlpha = 1;
        // Tyre Stacks Guard The Outside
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

// Rows Of Dim Faces Under A Roof, Flags On Top
const grandstand = (context: Paint, x: number, y: number, width: number, rows: number, roof: string) => {
    const random = seeded(Math.round(x + width));
    const high = rows * 15;
    block(context, terrain.shadow, x - 6, y - 6, width + 20, 16, 6);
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
    // Posts Hold The Roof Up
    for (const post of [0.01, 0.33, 0.67, 0.99]) block(context, terrain.drift, x + width * post - 2, y - high - 34, 4, 36);
    shape(context, roof, [[x - 16, y - high - 22], [x - 4, y - high - 46], [x + width + 4, y - high - 46], [x + width + 16, y - high - 22]]);
    shape(context, terrain.shadow, [[x - 16, y - high - 22], [x - 13, y - high - 28], [x + width + 13, y - high - 28], [x + width + 16, y - high - 22]]);
    for (let flag = 0; flag < 5; flag++) {
        const pole = x + 6 + (flag * (width - 12)) / 4;
        block(context, terrain.drift, pole - 1, y - high - 70, 2, 25);
        shape(context, flag % 2 ? terrain.sail : colours.danger, [[pole + 1, y - high - 70], [pole + 17, y - high - 65], [pole + 1, y - high - 60]]);
    }
};

// A Mast With A Bank Of Lamps And Their Glow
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

// A Striped Awning Over A Stall
const stall = (context: Paint, x: number, y: number, colour: string) => {
    shadow(context, x, y, 28);
    block(context, terrain.timber, x - 20, y - 20, 40, 20);
    block(context, terrain.plank, x - 22, y - 12, 44, 5);
    for (let stripe = 0; stripe < 6; stripe++) block(context, stripe % 2 ? terrain.sail : colour, x - 24 + stripe * 8, y - 34, 8, 15, 2);
};

const tent = (context: Paint, x: number, y: number, colour: string) => {
    shadow(context, x, y, 26);
    shape(context, colour, [[x - 27, y], [x, y - 38], [x + 27, y]]);
    shape(context, terrain.shadow, [[x, y], [x, y - 38], [x + 27, y]]);
    shape(context, colours.chrome, [[x - 8, y], [x, y - 22], [x + 8, y]]);
};

// Something Standing, Painted From The Back To The Front
interface Standing {
    x: number;
    y: number;
    paint: (context: Paint, x: number, y: number) => void;
}

type Taken = readonly (readonly [x: number, y: number, radius: number])[];

// Scatters One Thing Where Road And Landmarks Leave Room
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
    context.fillStyle = tones.ground;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.globalAlpha = alphas.faded;
    for (let patch = 0; patch < 90; patch++) disc(context, pick(random, tones.patches), random() * boardWidth, random() * boardHeight, between(random, 40, 150), between(random, 16, 46), between(random, -0.2, 0.2));
    context.globalAlpha = 1;
};

const pine = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 17 * size);
    block(context, terrain.trunk, x - 3 * size, y - 10 * size, 6 * size, 10 * size);
    for (const [top, half, base, colour] of [
        [-40, 24, -6, terrain.canopy],
        [-58, 19, -24, terrain.crown],
        [-74, 13, -43, terrain.pine],
    ] as const) {
        shape(context, colour, [[x, y + top * size], [x + half * size, y + base * size], [x - half * size, y + base * size]]);
        shape(context, terrain.shadow, [[x, y + top * size], [x + half * size, y + base * size], [x + 2 * size, y + base * size]]);
    }
};

// The Garages, Their Doors Open On Lit Bays
const pits = (context: Paint, x: number, y: number) => {
    block(context, terrain.shadow, x - 4, y - 6, 428, 14, 6);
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

// Woodland Circuit: Lake, Pits, Full Stand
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
    // The Pit Lane Beside The Start Straight
    block(context, terrain.shadow, 1126, 742, 450, 48, 20);
    block(context, colours.lifted, 1122, 738, 450, 46, 18);
    for (let bay = 0; bay < 8; bay++) block(context, colours.lineStrong, 1150 + bay * 52, 742, 3, 22);
    const taken: Taken = [[460, 490, 205], [1340, 620, 270], [1340, 380, 190], [1200, 500, 120], [440, 740, 70]];
    paintStanding(context, [
        ...scattered(track, 3, 74, 74, taken, pine),
        ...scattered(track, 8, 54, 60, taken, oak),
        ...scattered(track, 9, 16, 10, taken, (onto, x, y, size) => stone(onto, "cove", x, y, size)),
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

// House With Some Lit Windows, Occasional Roof Sign
const tower = (context: Paint, x: number, y: number, width: number, high: number, wall: string, sign?: string) => {
    const random = seeded(Math.round(x * 3 + high));
    block(context, terrain.shadow, x - 2, y - 5, width + 14, 12, 4);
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

// A Freighter Stacked With Boxes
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

// The Docks Top Left And The Marina Below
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

// Night Harbour: Lit Windows, Street Lamps, Boats
const paintHarbour = (context: Paint, track: Track) => {
    paintGround(context, harbourTones);
    // Paving Stones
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
    // Each Lamp Lights Its Stretch Of Road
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

// A Table Mountain In Layers, Lit From The Left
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
    // Fallen Scree Round The Foot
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

// A Roadside Diner, Its Sign Lit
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

// The Gorge's Edge, Wider Or Narrower
const gorge = (wide: number): Spot[] => [[1500 - wide, 1140], [1560 - wide, 1000], [1660 - wide * 0.6, 900 - wide], [1800, 830 - wide], [1980, 790 - wide], [1980, 850 + wide], [1830, 900 + wide], [1720 + wide * 0.6, 960 + wide], [1640 + wide, 1140]];

// Canyon: Red Mesas, Gorge River, Diner
const paintCanyon = (context: Paint, track: Track) => {
    paintGround(context, canyonTones);
    // Ripples In The Sand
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

const scenes: { [id: string]: (context: Paint, track: Track) => void } = { forest: paintForest, harbour: paintHarbour, canyon: paintCanyon };

// Per Track Motion: Swan Ripples, Water Lights, Dust And Eagle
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
        // Lamps Mirrored On The Water, Swaying
        for (const [index, [x, y]] of ([[40, 270], [120, 130], [200, 330], [330, 120], [1030, 800], [1120, 700], [1190, 900], [1040, 960], [1130, 1000]] as const).entries()) {
            context.globalAlpha = 0.2 + 0.14 * Math.sin(now / 700 + index * 2);
            for (let glint = 0; glint < 3; glint++) line(context, index % 2 ? terrain.cap : colours.warning, strokes.hair, [[x - 8 + Math.sin(now / 900 + index + glint) * 5, y + glint * 7], [x + 8 + Math.sin(now / 900 + index + glint) * 5, y + glint * 7]]);
        }
        context.globalAlpha = 1;
    } else {
        // A Tumbleweed Rolls Over The Sand Between The Roads
        const share = (now / 16000) % 1;
        const [x, y] = [1110 + share * 520, 350 - Math.abs(Math.sin(now / 320)) * 14];
        context.globalAlpha = Math.min(1, share * 8, (1 - share) * 8);
        disc(context, terrain.shadow, x, 362, 12, 4);
        for (const turned of [0, 1, 2]) {
            context.strokeStyle = terrain.thatch;
            context.lineWidth = strokes.hair;
            context.beginPath();
            context.ellipse(x, y, 12, 6, now / 260 + turned * 1.05, 0, Math.PI * 2);
            context.stroke();
        }
        // An Eagle's Shadow Circles
        context.globalAlpha = 1;
        const turn = now / 3400;
        const [eagleX, eagleY] = [700 + Math.cos(turn) * 210, 420 + Math.sin(turn) * 90];
        line(context, terrain.shadow, 5, [[eagleX - 17, eagleY - 6], [eagleX, eagleY], [eagleX + 17, eagleY - 6]]);
    }
};

// Arrows Running Over A Light Strip In The Road
const drawPads = (context: Paint, track: Track, now: number) => {
    for (const pad of track.boosters) {
        context.save();
        context.translate(pad.x, pad.y);
        context.rotate(pad.heading);
        drawBoxes(context, [{ x: -46, y: -32, width: 92, height: 64, radius: radii.inner, tint: colours.tonal }]);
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

// An Item's Sign: A Drop, A Bolt, A Shield
const drawItem = (context: Paint, item: Item, x: number, y: number, size: number) => {
    if (item === "turbo") shape(context, colours.warning, [[x + size * 0.25, y - size], [x - size * 0.6, y + size * 0.2], [x - size * 0.05, y + size * 0.2], [x - size * 0.25, y + size], [x + size * 0.6, y - size * 0.2], [x + size * 0.05, y - size * 0.2]]);
    else {
        context.fillStyle = item === "oil" ? "#a78bfa" : colours.accent;
        context.beginPath();
        if (item === "oil") {
            context.moveTo(x, y - size);
            context.quadraticCurveTo(x + size * 0.85, y + size * 0.1, x + size * 0.62, y + size * 0.5);
            context.arc(x, y + size * 0.35, size * 0.64, 0.24, Math.PI - 0.24);
            context.quadraticCurveTo(x - size * 0.85, y + size * 0.1, x, y - size);
        } else {
            context.moveTo(x, y - size);
            context.lineTo(x + size * 0.8, y - size * 0.62);
            context.quadraticCurveTo(x + size * 0.8, y + size * 0.5, x, y + size);
            context.quadraticCurveTo(x - size * 0.8, y + size * 0.5, x - size * 0.8, y - size * 0.62);
            context.closePath();
        }
        context.fill();
    }
};

// Boxes Bob, Fading Back In After Being Taken
const drawItemBoxes = (context: Paint, view: LapDashView, track: Track, now: number) => {
    track.boxes.forEach((box, index) => {
        const backAt = view.taken[index];
        const shown = backAt === undefined ? 1 : ease((now - backAt + fadeFor) / fadeFor);
        if (shown <= 0) return;
        context.save();
        context.globalAlpha = shown;
        context.translate(box.x, box.y + Math.sin(now / 300 + index) * 2);
        context.rotate(Math.sin(now / 700 + index * 2) * 0.12);
        drawBoxes(context, [{ x: -17, y: -17, width: 34, height: 34, radius: radii.small, tint: colours.warningTonal }], { fill: colours.surface });
        context.strokeStyle = colours.warning;
        context.lineWidth = strokes.thin;
        context.beginPath();
        context.roundRect(-17, -17, 34, 34, radii.small);
        context.stroke();
        drawText(context, "?", 0, 1, { size: sizes.label, weight: 700, colour: colours.warning, align: "center" });
        context.restore();
    });
};

// A Black Pool With A Rainbow Sheen
const drawSlicks = (context: Paint, view: LapDashView, now: number) => {
    for (const [id, slick] of Object.entries(view.slicks)) {
        if (!slick) continue;
        const shown = ease((now - slick.at + slickLead) / fadeFor) * ease((slick.at + slickFor - now) / fadeOutFor);
        if (shown <= 0) continue;
        const turned = Number(id) * 1.3;
        context.globalAlpha = shown;
        for (const [across, down, radius] of [[0, 0, 22], [13, 7, 13], [-14, 5, 12], [4, -13, 12]]) disc(context, "#0c0c0f", slick.x + across * Math.cos(turned) - down * Math.sin(turned), slick.y + across * Math.sin(turned) + down * Math.cos(turned), radius * (0.6 + 0.4 * shown));
        context.lineWidth = strokes.thin;
        context.lineCap = "round";
        for (const [radius, colour, from] of [[15, "#a78bfa", 0.4], [10, colours.accent, 0.8], [19, colours.danger, 1]] as const) {
            context.globalAlpha = shown * alphas.soft;
            context.strokeStyle = colour;
            context.beginPath();
            context.ellipse(slick.x, slick.y, radius, radius * 0.75, turned, from + Math.sin(now / 900) * 0.2, from + 1.7);
            context.stroke();
        }
    }
    context.globalAlpha = 1;
};

// Boosts, Slipstreams, Shields, Items In Hand And The Leader's Crown
const drawRunners = (context: Paint, view: LapDashView, track: Track, page: DrawPage) => {
    const now = page.now;
    for (const [key, spot] of Object.entries(page.positions ?? {})) {
        const slot = Number(key);
        if (!spot || view.laps[slot] === undefined) continue;
        const { heading } = placeOf(track, spot);
        const [ahead, down] = [Math.cos(heading), Math.sin(heading)];
        const at = (along: number, across: number): Spot => [spot.x + ahead * along - down * across, spot.y + down * along + ahead * across];
        const running = view.boosts[slot];
        if (running && now < running.until) {
            const strength = ease((running.until - now) / fadeFor);
            const turbo = running.speed === turboSpeed;
            const look = lookOf(slot);
            context.globalAlpha = strength;
            drawGlow(context, spot.x, spot.y, runnerRadius * 3, turbo ? colours.warning : colours.accent);
            for (const [back, share] of [[54, 0.1], [36, 0.2], [18, 0.35]]) drawShape(context, look.shape, ...at(-back, 0), runnerRadius, look.colour, share);
            const flicker = 1 + 0.25 * Math.sin(now / 35 + slot);
            for (const [width, long, colour] of turbo ? ([[12, 50, colours.danger], [8, 34, colours.warning], [4, 18, colours.text]] as const) : []) pool(context, colour, [at(-10, -width), at(-22, -width), at(-18 - long * flicker, 0), at(-18 - long * flicker, 0), at(-22, width), at(-10, width)]);
        } else if (now < (view.slips[slot] ?? 0)) {
            // Streaks Run Back Past The Runner
            for (let streak = 0; streak < 4; streak++) {
                const run = (now / 260 + streak * 0.31) % 1;
                const across = [-25, 25, -18, 18][streak];
                context.globalAlpha = alphas.others * Math.sin(run * Math.PI);
                line(context, colours.text, strokes.thin, [at(30 - run * 66, across), at(6 - run * 66, across)]);
            }
        }
        context.globalAlpha = 1;
        const guarded = view.shields[slot];
        if (guarded !== undefined && now < guarded) {
            context.globalAlpha = ease((guarded - now) / fadeOutFor);
            drawShield(context, spot.x, spot.y, runnerRadius + ringGap);
            context.globalAlpha = 1;
        }
        const you = slot === page.you;
        const held = view.held[slot];
        if (held) {
            const size = you ? 20 : 13;
            const [x, y] = [spot.x + runnerRadius + size, spot.y - runnerRadius - size * 0.6];
            drawBoxes(context, [{ x: x - size, y: y - size, width: size * 2, height: size * 2, radius: size, tint: you ? colours.tonal : null }], { fill: colours.popover });
            drawItem(context, held, x, y, size * 0.62);
        }
        if (placeIn(view.laps, slot) === 1 && view.laps[slot] > 0.1) {
            const [x, y] = [spot.x - 1, spot.y - runnerRadius - 11];
            shape(context, colours.warning, [[x - 12, y], [x - 14, y - 13], [x - 6, y - 6], [x, y - 16], [x + 6, y - 6], [x + 14, y - 13], [x + 12, y]]);
        }
    }
};

export default {
    id: "lapDash",
    title: "Lap Dash",
    rule: "Most laps wins, draft behind rivals, right click uses your item",
    blurb: "Race a real track with items",
    track: "chase",
    mouse: "run",
    level: true,

    start: (slots, random, goAt) => {
        const track = Math.floor(random() * tracks.length);
        // Grid Drawn By Lot, Front Row 40 Px Behind Line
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
            laps: Object.fromEntries(slots.map((slot) => [slot, 0])),
            held: {},
            boosts: {},
            shields: {},
            spins: {},
            tucked: {},
            slips: {},
            taken: {},
            slicks: {},
            nextId: 1,
            signalled: {},
            pauses: {},
            tricks: Object.fromEntries(slots.map((slot) => [slot, 0])),
        };
    },

    tick: (game, now, positions, lags, effects) => {
        const track = tracks[game.track];
        // Away Runners Make No Progress And Touch Nothing
        const present = game.slots.filter((slot) => !game.away?.has(slot) && positions[slot]);
        const places: { [slot: number]: Place } = Object.fromEntries(present.map((slot) => [slot, placeOf(track, positions[slot]!)]));
        for (const slot of game.slots) if (!places[slot]) delete game.last[slot];
        // A Leaver Leaves The Race, So The Places Close Up
        for (const slot of Object.keys(game.laps).map(Number)) if (!game.slots.includes(slot)) delete game.laps[slot];
        for (const timers of [game.shields, game.spins, game.slips]) for (const slot of Object.keys(timers).map(Number)) if (now >= timers[slot]! + (timers === game.spins ? spinRest : 0)) delete timers[slot];
        for (const [slot, running] of Object.entries(game.boosts)) if (running && now >= running.until) delete game.boosts[Number(slot)];
        for (const [box, backAt] of Object.entries(game.taken)) if (now >= backAt) delete game.taken[Number(box)];
        for (const [id, slick] of Object.entries(game.slicks)) if (slick && now >= slick.at + slickFor) delete game.slicks[Number(id)];

        nudgeApart(game, present, positions, places, now, effects);
        for (const slot of present) {
            const place = places[slot];
            const late = Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), lagMost);
            const moved = gapAlong(track.lap, game.last[slot] ?? place.along, place.along);
            game.last[slot] = place.along;
            if (Math.abs(moved) <= snapReach) game.progress[slot] += moved;
            game.laps[slot] = Math.round((game.progress[slot] / track.lap) * 1000) / 1000 || 0;

            // One Right Click Is One Item
            const dashing = Boolean(positions[slot]!.dashing);
            if (dashing && !game.signalled[slot]) useItem(game, slot, place, now, late, effects);
            game.signalled[slot] = dashing;

            // The Further Behind The Longer A Pad Lasts
            const spinning = (game.spins[slot] ?? 0) > now;
            const near = (spot: Point, reach: number) => Math.hypot(spot.x - positions[slot]!.x, spot.y - positions[slot]!.y) <= reach;
            if (!spinning && track.boosters.some((pad) => near(pad, padReach))) {
                if (!game.boosts[slot]) effects.push({ kind: "sound", name: "dash", slot });
                boost(game, slot, padSpeed, now + padFor + padBehindFor * behindOf(game, slot) + late, now);
            }

            // The Nearest Full Box, When Nothing Is Held
            const box = game.held[slot] ? -1 : track.boxes.findIndex((spot, index) => game.taken[index] === undefined && near(spot, boxReach));
            if (box >= 0) {
                game.taken[box] = Math.round(now + boxRest);
                game.held[slot] = rollItem(game.random, behindOf(game, slot));
                effects.push({ kind: "sound", name: "coin", slot });
            }

            const oil = Object.entries(game.slicks).find(([, slick]) => slick && now >= slick.at + (slick.by === slot ? slickOwn : 0) && near(slick, slickReach));
            if (oil && game.spins[slot] === undefined) {
                const by = oil[1]!.by;
                delete game.slicks[Number(oil[0])];
                if (game.shields[slot] !== undefined) {
                    delete game.shields[slot];
                    effects.push({ kind: "sound", name: "miss", slot });
                } else {
                    spin(game, slot, place, now, late, effects);
                    if (by !== slot && game.tricks[by] !== undefined) game.tricks[by] += 1;
                }
            }

            // Close Behind Same Way Runner For 0.5 S Holds Pull
            const tucked = moved > 0 && present.some((other) => other !== slot && Math.abs(places[other].across - place.across) <= slipAcross && gapAlong(track.lap, place.along, places[other].along) > runnerRadius && gapAlong(track.lap, place.along, places[other].along) <= slipReach);
            if (!tucked) delete game.tucked[slot];
            else if (now - (game.tucked[slot] ??= now) >= slipAfter && (game.slips[slot] ?? 0) < now + slipFor / 2) game.slips[slot] = Math.round(now + slipFor);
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
        slips: game.slips,
        taken: game.taken,
        slicks: game.slicks,
    }),

    // Stars Circle A Runner Spinning On Oil
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.spins[slot] ?? 0)).map((slot) => [slot, { knocked: true }])),

    // Always Moving, Mouse Only Steers; Right Click Only Signals
    control: (view, slot, now) => {
        const track = tracks[view.track];
        const spinning = now < (view.spins[slot] ?? 0);
        const running = view.boosts[slot];
        const pace = running && now < running.until ? running.speed : now < (view.slips[slot] ?? 0) ? slipSpeed : speed;
        return { mode: "run", at: view.starts[slot], speed: spinning ? spinSpeed : pace, steer: spinning ? track.sliding : track.steer, walls: track.walls, dash: signal };
    },

    // Own Line Down Road, Avoids Noticed Oil, Uses Items Smartly
    bot: (view, page) => {
        const track = tracks[view.track];
        const at = placeOf(track, page.at);
        const stretch = Math.floor(at.along / 420);
        const look = 150;
        // The Line Everyone Drives, Give Or Take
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
        const target = spotAt(track, at.along + look, Math.max(30 - roadHalf, Math.min(roadHalf - 30, across)));
        const gaps = Object.entries(page.positions).flatMap(([key, spot]) => (spot && Number(key) !== page.slot ? [gapAlong(track.lap, at.along, placeOf(track, spot).along)] : []));
        const item = view.held[page.slot];
        const straight = Math.abs(angleBetween(at.heading, spotAt(track, at.along + 380).heading)) < 0.35;
        const wanted = item === "turbo" ? straight : item === "oil" ? gaps.some((gap) => gap < -70 && gap > -420) : item === "shield" && Object.keys(view.slicks).length > 0;
        // Thinks Every 0.4 S, Sometimes Just Reuses The Thought
        return { x: target.x, y: target.y, dash: item !== undefined && page.luck(`use ${Math.floor(page.now / 400)}`) < (wanted ? 0.3 : 0.05) };
    },

    draw: (context, view, page) => {
        const track = tracks[view.track];
        drawLayer(context, "lapDash", track.id, (layer) => {
            scenes[track.id](layer, track);
            vignette(layer, 0.3);
        });
        drawMoving(context, track, page.now);
        drawPads(context, track, page.now);
        drawSlicks(context, view, page.now);
        drawItemBoxes(context, view, track, page.now);
        drawRunners(context, view, track, page);
    },

    // The Place, And The Laps While The Pill Has Room
    scoreOf: (view, slot) => {
        const place = placeText(placeIn(view.laps, slot));
        return Object.keys(view.laps).length > namedPills ? place : `${place} · ${decimal(view.laps[slot] ?? 0)}`;
    },

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.progress[slot] })),

    resultOf: (game, slot) => lapsText(game.progress[slot] / tracks[game.track].lap),

    award: (game) => ({
        title: "Slick Operator",
        lines: ["Left a little something on the road", "Nobody saw the puddle"],
        lowest: false,
        entries: game.slots.filter((slot) => game.tricks[slot] > 0).map((slot) => ({ slot, value: game.tricks[slot], text: countText(game.tricks[slot], "Spin") })),
    }),
} satisfies MiniGame<LapDashGame, LapDashView>;

import type { Control, DrawPage, Effect, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarker, lookOf } from "../Players.ts";
import { between } from "../Random.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countFrom, countText, drawBetweenRounds, drawGlow, drawRim, ease, fadeFor, fadeOutFor, hitFor, hitGrowth, revealFor, strokes, terrain } from "../Theme.ts";

// A Flap From This Height, At Ms After Go
export type Flap = [at: number, height: number];

// Rock From The Roof (-1) Or Floor (1)
export type Spike = [x: number, side: number, tip: number];

// The Air Every 320 Px, Then The Spikes In It
export interface Cave {
    air: [middle: number, half: number][];
    spikes: Spike[];
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export interface CaveFlightGame extends MiniGameState {
    random: Random;
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    cave: Cave;

    // The Last Six Flaps, Enough For Every Page
    flaps: { [slot: number]: Flap[] };
    out: SomeSlots;

    // Crashed Together So Far, Not Yet Scored
    fallen: number[];
    points: BySlot;
    beats: BySlot;
}

export interface CaveFlightView {
    endsAt: number;
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    cave: Cave;
    flaps: { [slot: number]: Flap[] | undefined };
    out: SomeSlots;
    points: BySlot;
}

export const rounds = 3;
export const roundFor = 16000;

// Each Moment Is Judged Once Late Clicks Are In
export const grace = 150;

// The Result Shows, Then A Count Like The Party's
export const showFor = revealFor;
export const breakFor = showFor + countFrom * 1000;

// A Flap Rises 80 Px In 0.26 S
export const gravity = 2400;
export const lift = 620;
export const restFor = 100;
export const bodyRadius = 14;
const keptFlaps = 6;

// Px A Second At Go, And What Each Second Adds
const firstPace = 380;
const quicker = 16;
export const travelled = (milliseconds: number): number => {
    const seconds = Math.max(0, milliseconds) / 1000;
    return firstPace * seconds + (quicker / 2) * seconds * seconds;
};
const paceAt = (x: number) => Math.sqrt(firstPace * firstPace + 2 * quicker * Math.max(0, x));
export const exitAt = travelled(roundFor);

// The Cave Runs Past Both Ends Of The Flight
const airEvery = 320;
const airFrom = -960;
const airCount = Math.ceil((exitAt + boardWidth - airFrom) / airEvery) + 1;
const middle = boardHeight / 2;
const roof = 130;
const floor = 950;

// Nothing To Dodge For The First 900 Px
export const openUntil = 900;

// Easy To Hard, Each Round Starting Harder
const hardOf = (x: number, round: number) => Math.min(1, (paceAt(x) - firstPace) / (paceAt(exitAt) - firstPace) + (round - 1) * 0.12);
const from = (easy: number, hard: number, share: number) => easy + (hard - easy) * share;
export const widest = 250;
export const narrowest = 150;
export const clearest = 150;
export const tightest = 74;

// How Fast The Air Bends, And The Seconds Between Spikes
const bends: [number, number] = [90, 200];
const spikeEvery: [number, number] = [1.3, 0.62];

const steepness = 4;
const bluntness = 7;

const smooth = (share: number) => share * share * (3 - 2 * share);

// Rough Edges, The Same On Every Page
const rough = (x: number) => 5 * Math.sin(x * 0.043) + 3 * Math.sin(x * 0.117);

const airAt = (cave: Cave, x: number): [middle: number, half: number] => {
    const place = Math.min(cave.air.length - 1.001, Math.max(0, (x - airFrom) / airEvery));
    const index = Math.floor(place);
    const share = smooth(place - index);
    return [from(cave.air[index][0], cave.air[index + 1][0], share), from(cave.air[index][1], cave.air[index + 1][1], share)];
};

// Where The Rock Ends Above And Below
export const edgesAt = (cave: Cave, x: number, spikes: readonly Spike[] = cave.spikes): [top: number, bottom: number] => {
    const [centre, half] = airAt(cave, x);
    let top = centre - half + rough(x);
    let bottom = centre + half + rough(x + 400);
    for (const [spikeX, side, tip] of spikes) {
        const slope = steepness * Math.max(0, Math.abs(x - spikeX) - bluntness);
        if (side < 0) top = Math.max(top, tip - slope);
        else bottom = Math.min(bottom, tip + slope);
    }
    return [top, bottom];
};

// Bends And Spikes Round A Line Always Left Free
export const caveOf = (random: Random, round: number): Cave => {
    const cave: Cave = { air: [], spikes: [] };
    let centre = middle;
    for (let index = 0; index < airCount; index++) {
        const x = airFrom + index * airEvery;
        const hard = hardOf(x, round);
        const half = Math.round(x > exitAt ? widest : from(widest, narrowest, hard));
        if (x > openUntil && x <= exitAt) {
            const reach = between(random, 0.4, 1) * from(...bends, hard) * (airEvery / paceAt(x));
            const side = random() < 0.5 ? -1 : 1;
            // No Room That Way Turns It Back
            const fits = centre + side * reach > roof + half && centre + side * reach < floor - half;
            centre += (fits ? side : -side) * reach;
        }
        centre = Math.min(floor - half, Math.max(roof + half, centre));
        cave.air.push([Math.round(centre), half]);
    }
    for (let x = openUntil + between(random, 100, 300); x < exitAt - 100; ) {
        const hard = hardOf(x, round);
        const clear = from(clearest, tightest, hard);
        const [line] = airAt(cave, x);
        const side = random() < 0.5 ? -1 : 1;
        // A Pillar With A Gap, Or One Longer Spike
        if (random() < from(0.2, 0.65, hard)) cave.spikes.push([Math.round(x), -1, Math.round(line - clear)], [Math.round(x), 1, Math.round(line + clear)]);
        else cave.spikes.push([Math.round(x), side, Math.round(line + side * clear * between(random, 0.3, 1))]);
        x += from(...spikeEvery, hard) * between(random, 0.85, 1.15) * paceAt(x);
    }
    return cave;
};

// The Flap Under Way Then, Else The Oldest Kept
const flapAt = (flaps: readonly Flap[], time: number) => flaps.findLast(([at]) => at <= time) ?? flaps[0];

// A Flyer's Height, Times In Ms After Go
export const heightAt = (flaps: readonly Flap[], time: number): number => {
    const [at, height] = flapAt(flaps, time);
    const seconds = Math.max(0, time - at) / 1000;
    return height - lift * seconds + (gravity / 2) * seconds * seconds;
};

// One More Flap, Unless Too Soon After The Last
export const flapped = (flaps: Flap[], time: number): Flap[] => (time < flaps[flaps.length - 1][0] + restFor ? flaps : [...flaps.slice(1 - keptFlaps), [Math.round(time), Math.round(heightAt(flaps, time))]]);

// Whether A Body There Touches Rock
export const touches = (cave: Cave, x: number, y: number): boolean =>
    [-12, -6, 0, 6, 12].some((across) => {
        const up = Math.sqrt(bodyRadius * bodyRadius - across * across);
        const [top, bottom] = edgesAt(cave, x + across);
        return y - up < top || y + up > bottom;
    });

// Everyone In The Middle, The First Flap Theirs At Go
const freshRound = (random: Random, slots: readonly number[], round: number): Pick<CaveFlightGame, "round" | "endedAt" | "winner" | "cave" | "flaps" | "out" | "fallen"> => ({
    round,
    endedAt: null,
    winner: null,
    cave: caveOf(random, round),
    flaps: Object.fromEntries(slots.map((slot) => [slot, [[0, middle]]])),
    out: {},
    fallen: [],
});

const endRound = (game: CaveFlightGame, left: number[], now: number, effects: Effect[]) => {
    game.endedAt = Math.round(now);
    game.winner = left.length === 1 ? left[0] : null;
    effects.push({ kind: "sound", name: "finish" });
    if (game.round === rounds) return;
    // The Next Count, Heard Together On Every Page
    const next = game.endedAt + breakFor;
    for (let count = countFrom; count > 0; count--) effects.push({ kind: "sound", name: "count", at: next - count * 1000 });
    effects.push({ kind: "sound", name: "go", at: next });
};

// Rivals Show This Far In The Past, Their Flaps Known
const behindFirst = 220;
const behindEach = 40;

// Crashes Closer Than That Look Swapped, So They Tie
export const togetherFor = (flyers: number): number => behindFirst + Math.max(0, flyers - 2) * behindEach;

// Before Go They Wait Further Apart, 44 Px Each
const rowFirst = 90;
const rowSpread = 1.1;
const closeUpFor = 900;

// Where Every Flyer Sits Across The Board
const flyerX = 640;
const flyerSize = 18;
const wingLength = 26;
const sampleEvery = 12;

// The Cave Coasts To A Stop Once A Round Ends
const coastAfter = 150;
const coastFor = 900;
const clockOf = (view: CaveFlightView, now: number) => {
    const time = now - view.goAt;
    const stop = view.endedAt === null ? Infinity : view.endedAt + coastAfter - view.goAt;
    return time <= stop ? time : stop + (coastFor / 3) * ease((time - stop) / coastFor);
};

// Your Unanswered Clicks, And The Px Still To Glide
const answeredWithin = 60;
const holdFor = 600;
const glideHalf = 35;
const foreseeFor = 700;
const own: { goAt: number; clicks: number[]; flaps: Flap[]; glide: number; at: number } = { goAt: 0, clicks: [], flaps: [], glide: 0, at: 0 };

const ownFlaps = (view: CaveFlightView, known: Flap[], time: number, page: DrawPage): Flap[] => {
    if (own.goAt !== view.goAt || !own.flaps.length) Object.assign(own, { goAt: view.goAt, clicks: [], flaps: known, glide: 0, at: time });
    const clickedAt = page.clickedAt === undefined ? -Infinity : page.clickedAt - view.goAt;
    if (clickedAt >= 0 && clickedAt !== own.clicks.at(-1)) own.clicks.push(clickedAt);
    const answered = known[known.length - 1][0] + answeredWithin;
    own.clicks = own.clicks.filter((click) => click > answered && time - click < holdFor);
    const flaps = own.clicks.reduce(flapped, known);
    own.glide = (own.glide + heightAt(own.flaps, time) - heightAt(flaps, time)) * 0.5 ** (Math.max(0, time - own.at) / glideHalf);
    if (Math.abs(own.glide) > 200) own.glide = 0;
    own.flaps = flaps;
    own.at = time;
    return flaps;
};

// Your Own Crash Shows Before The Host Says So
const crashSeen = (cave: Cave, flaps: readonly Flap[], time: number): number | undefined => {
    for (let moment = Math.max(flaps[0][0], time - foreseeFor); moment <= time; moment += 1000 / 60) if (touches(cave, travelled(moment), heightAt(flaps, moment))) return moment;
    return undefined;
};

// 0 To 1 For Scenery, Alike On Every Page
export const scatter = (index: number): number => {
    const wave = Math.sin(index * 127.1) * 43758.5453;
    return wave - Math.floor(wave);
};

const crystalColours = [terrain.cascade, terrain.bloom, terrain.macaw];

// Each Round Its Own Cave: Slate, Earth, Then Ice
const looksOf = [
    { rock: terrain.cliff, rim: terrain.drift, air: terrain.ice },
    { rock: terrain.ruin, rim: terrain.slab, air: terrain.timber },
    { rock: terrain.glaze, rim: terrain.cascade, air: terrain.water },
];

// How Deep In The Rock Each Darker Layer Starts
const depthsIn = [26, 64, 120, 200, 300];

// Three Prisms From One Foot, Up (-1) Or Down (1)
const drawCrystal = (context: CanvasRenderingContext2D, x: number, y: number, size: number, up: number, colour: string) => {
    for (const [lean, length] of [
        [-0.55, 0.7],
        [0.5, 0.6],
        [-0.02, 1],
    ]) {
        const tipX = x + Math.sin(lean) * size * length;
        const tipY = y + up * Math.cos(lean) * size * length;
        const width = size * 0.17;
        context.beginPath();
        context.moveTo(x - width, y);
        context.lineTo(tipX - width, tipY - up * width * 1.6);
        context.lineTo(tipX, tipY);
        context.lineTo(tipX + width, tipY - up * width * 1.6);
        context.lineTo(x + width, y);
        context.closePath();
        context.fillStyle = colour;
        context.fill();
        // Its Lit Side
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(tipX, tipY);
        context.lineTo(tipX + width, tipY - up * width * 1.6);
        context.lineTo(x + width, y);
        context.closePath();
        context.fillStyle = colours.line;
        context.fill();
    }
};

// Far Walls Slide Slower, Never Mistaken For Rock
const farHeight = (x: number, side: number, pace: number, reach: number) => {
    const at = x * 0.01 + side * 40 + pace * 90;
    return reach + 60 * Math.sin(at * 0.42) + 46 * Math.abs(Math.sin(at * 0.9)) + 60 * Math.abs(Math.sin(at * 1.7)) ** 6;
};

const drawFar = (context: CanvasRenderingContext2D, left: number, pace: number, reach: number, colour: string) => {
    for (const side of [-1, 1]) {
        context.beginPath();
        context.moveTo(0, side < 0 ? 0 : boardHeight);
        for (let x = 0; x <= boardWidth; x += 24) {
            const height = farHeight(left + x, side, pace, reach);
            context.lineTo(x, side < 0 ? height : boardHeight - height);
        }
        context.lineTo(boardWidth, side < 0 ? 0 : boardHeight);
        context.closePath();
        context.fillStyle = colour;
        context.fill();
    }
};

const drawCave = (context: CanvasRenderingContext2D, view: CaveFlightView, camera: number, now: number) => {
    const left = camera - flyerX;
    const look = looksOf[(view.round - 1) % looksOf.length];
    const chance = (index: number) => scatter(index + view.round * 137);
    context.fillStyle = colours.chrome;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.fillStyle = alpha(look.air, alphas.faded);
    context.fillRect(0, 0, boardWidth, boardHeight);
    drawFar(context, camera * 0.25, 0.25, 270, alpha(look.rock, alphas.tint));
    // Glowing Crystals On The Far Walls
    const farLeft = camera * 0.5;
    for (let index = Math.floor((farLeft - 200) / 430); index * 430 < farLeft + boardWidth + 200; index++) {
        const up = chance(index) < 0.5 ? -1 : 1;
        const worldX = index * 430 + chance(index + 0.3) * 240;
        const height = farHeight(worldX, up < 0 ? 1 : -1, 0.5, 190) - 14;
        const y = up < 0 ? boardHeight - height : height;
        const colour = crystalColours[Math.floor(chance(index + 0.9) * crystalColours.length)];
        drawGlow(context, worldX - farLeft, y + up * 40, 210 + 16 * Math.sin(now / 900 + index), colour);
        context.globalAlpha = alphas.soft;
        drawCrystal(context, worldX - farLeft, y, 70 + 40 * chance(index + 0.6), up, colour);
        context.globalAlpha = 1;
    }
    drawFar(context, farLeft, 0.5, 190, alpha(look.rock, alphas.faded));
    // Daylight Where The Cave Ends
    const exit = exitAt - left;
    if (exit < boardWidth + 500) {
        const light = context.createLinearGradient(exit - 500, 0, exit + 300, 0);
        light.addColorStop(0, alpha(terrain.cap, 0));
        light.addColorStop(1, alpha(terrain.cap, alphas.soft));
        context.fillStyle = light;
        context.fillRect(0, 0, boardWidth, boardHeight);
    }
    // Dust Drifting By
    context.fillStyle = colours.textFaint;
    context.beginPath();
    for (let mote = 0; mote < 26; mote++) {
        const x = boardWidth - ((camera * (0.7 + 0.2 * scatter(mote)) + scatter(mote + 0.5) * boardWidth + now * 0.02) % boardWidth);
        const y = 200 + scatter(mote + 0.2) * 680 + 12 * Math.sin(now / 700 + mote);
        const radius = 1 + scatter(mote + 0.7) * 1.5;
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, Math.PI * 2);
    }
    context.fill();
    // The Rock, Darker Layer By Layer
    const spikes = view.cave.spikes.filter(([x]) => x > left - 100 && x < left + boardWidth + 100);
    const edges: { x: number; top: number; bottom: number }[] = [];
    for (let x = Math.floor(left / sampleEvery) * sampleEvery; x <= left + boardWidth + sampleEvery; x += sampleEvery) {
        const [top, bottom] = edgesAt(view.cave, x, spikes);
        edges.push({ x: x - left, top, bottom });
    }
    const fillRock = (depth: number, colour: string) => {
        context.beginPath();
        context.moveTo(0, 0);
        for (const { x, top } of edges) context.lineTo(x, top - depth * (1 + 0.22 * Math.sin((x + left) * 0.009 + depth)));
        context.lineTo(boardWidth, 0);
        context.closePath();
        context.moveTo(0, boardHeight);
        for (const { x, bottom } of edges) context.lineTo(x, bottom + depth * (1 + 0.22 * Math.sin((x + left) * 0.008 - depth)));
        context.lineTo(boardWidth, boardHeight);
        context.closePath();
        context.fillStyle = colour;
        context.fill();
    };
    fillRock(0, look.rock);
    for (const depth of depthsIn) fillRock(depth, terrain.deep);
    // Stones, Then Gems, Set In The Rock
    const inRock = (index: number, every: number, depth: number) => {
        const worldX = (index + chance(index + every)) * every;
        const up = chance(index + every + 0.45) < 0.5 ? -1 : 1;
        const [top, bottom] = edgesAt(view.cave, worldX, spikes);
        return { x: worldX - left, y: up < 0 ? bottom + depth : top - depth, up };
    };
    context.fillStyle = colours.line;
    context.beginPath();
    for (let index = Math.floor(left / 70) - 1; index * 70 < left + boardWidth; index++) {
        const { x, y } = inRock(index, 70, 44 + 300 * chance(index + 0.35));
        const size = 5 + 11 * chance(index + 0.65);
        context.moveTo(x + size * 1.4, y);
        context.ellipse(x, y, size * 1.4, size * 0.8, 0, 0, Math.PI * 2);
    }
    context.fill();
    for (let index = Math.floor(left / 290) - 1; index * 290 < left + boardWidth + 60; index++) {
        const { x, y, up } = inRock(index, 290, 62 + 120 * chance(index + 0.35));
        const colour = crystalColours[Math.floor(chance(index + 0.75) * crystalColours.length)];
        drawGlow(context, x, y + up * 14, 76, colour);
        drawCrystal(context, x, y, 36, up, colour);
    }
    // Lit Edges
    context.beginPath();
    for (const side of ["top", "bottom"] as const) edges.forEach((edge, index) => (index ? context.lineTo(edge.x, edge[side]) : context.moveTo(edge.x, edge[side])));
    context.lineWidth = strokes.ring;
    context.lineJoin = "round";
    context.strokeStyle = look.rim;
    context.stroke();
};

// Down Hard As It Flaps, Then Slowly Up Again
const wingOf = (age: number) => (age < 90 ? from(-0.8, 0.65, ease(age / 90)) : from(0.65, -0.75, ease((age - 90) / 420)));

const drawFlyer = (context: CanvasRenderingContext2D, slot: number, x: number, y: number, sinceFlap: number) => {
    const angle = wingOf(sinceFlap);
    context.fillStyle = terrain.cap;
    for (const side of [-1, 1]) {
        const rootX = x + side * flyerSize * 0.6;
        const tipX = rootX + side * Math.cos(angle) * wingLength;
        const tipY = y + Math.sin(angle) * wingLength;
        context.beginPath();
        context.moveTo(rootX, y - 7);
        context.quadraticCurveTo(rootX + side * wingLength * 0.5, y - 12 + Math.sin(angle) * wingLength * 0.4, tipX, tipY);
        context.quadraticCurveTo(rootX + side * wingLength * 0.55, y + 9 + Math.sin(angle) * wingLength * 0.6, rootX, y + 8);
        context.closePath();
        context.fill();
    }
    drawMarker(context, slot, x, y, flyerSize);
};

// Out: A Ring Bursts, The Flyer Drops And Fades
const drawCrash = (context: CanvasRenderingContext2D, slot: number, x: number, y: number, age: number, strength: number) => {
    if (age >= fadeOutFor) return;
    const seconds = age / 1000;
    context.globalAlpha = strength * (1 - ease(age / fadeOutFor));
    drawMarker(context, slot, x, y + 260 * seconds * seconds, flyerSize);
    context.fillStyle = lookOf(slot).colour;
    for (let shard = 0; shard < 8; shard++) {
        const angle = (shard * Math.PI) / 4 + slot;
        context.beginPath();
        context.arc(x + Math.cos(angle) * 190 * ease(seconds), y + Math.sin(angle) * 190 * ease(seconds) + 500 * seconds * seconds, 4, 0, Math.PI * 2);
        context.fill();
    }
    if (age < hitFor) {
        context.globalAlpha = strength * (1 - ease(age / hitFor));
        context.beginPath();
        context.arc(x, y, flyerSize + hitGrowth * ease(age / hitFor), 0, Math.PI * 2);
        context.lineWidth = strokes.ring;
        context.strokeStyle = colours.warning;
        context.stroke();
    }
};

const pointer: Control = { mode: "point" };

export default {
    id: "caveFlight",
    title: "Cave Flight",
    rule: "Click to flap, touch the rock and you are out, outlast the rest",
    blurb: "Flap through the cave the longest",
    track: "space",
    mouse: "point",

    start: (slots, random, goAt) => ({
        slots,
        random,
        goAt,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        beats: Object.fromEntries(slots.map((slot) => [slot, 0])),
        ...freshRound(random, slots, 1),
    }),

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            // The Next Round's Count Starts After The Result
            if (game.round === rounds || now < game.endedAt + showFor) return;
            Object.assign(game, { goAt: game.endedAt + breakFor }, freshRound(game.random, game.slots, game.round + 1));
            effects.push({ kind: "note", text: `Started Round ${game.round}` });
            return;
        }
        // Every Click From Before This Moment Has Arrived
        const time = now - game.goAt - grace;
        if (time < 0) return;
        const x = travelled(time);
        let fell = false;
        for (const slot of game.slots) {
            if (game.out[slot] !== undefined) continue;
            // Away Players Are Out Silently, Nobody Outlasts Them
            const away = game.away?.has(slot);
            if (!away && !touches(game.cave, x, heightAt(game.flaps[slot], time))) continue;
            game.out[slot] = Math.round(game.goAt + time);
            if (away) continue;
            game.fallen.push(slot);
            fell = true;
            effects.push({ kind: "sound", name: "boom", slot });
        }
        if (fell) effects.push({ kind: "sound", name: "out" });
        const left = game.slots.filter((slot) => game.out[slot] === undefined);
        // Anyone Crashing Just After Shares That Moment
        const last = Math.max(0, ...game.fallen.map((slot) => game.out[slot]!));
        if (left.length && time < roundFor && game.goAt + time < last + togetherFor(game.slots.length)) return;
        // Everyone Still In Outlasted Each Rival Who Went Out
        for (const slot of left) game.points[slot] += game.fallen.length;
        game.fallen = [];
        if (left.length <= 1 || time >= roundFor) endRound(game, left, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || !game.slots.includes(slot) || game.away?.has(slot) || game.endedAt !== null || game.out[slot] !== undefined) return;
        // A Flap Starts When They Clicked
        const time = now - message.lag - game.goAt;
        if (time < 0) return;
        const flaps = flapped(game.flaps[slot], time);
        if (flaps === game.flaps[slot]) return;
        game.flaps[slot] = flaps;
        game.beats[slot] += 1;
        effects.push({ kind: "sound", name: "flap", slot });
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.round < rounds ? breakFor : showFor) : now < game.goAt ? game.goAt : game.goAt + roundFor,
        round: game.round,
        goAt: game.goAt,
        endedAt: game.endedAt,
        winner: game.winner,
        cave: game.cave,
        flaps: Object.fromEntries(game.slots.map((slot) => [slot, game.flaps[slot]])),
        out: game.out,
        points: game.points,
    }),

    // A Click Anywhere Flaps, So No Pointer Shows
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Flaps Below The Middle Of The Air Ahead
    bot: (view, page) => {
        const flaps = view.flaps[page.slot];
        const time = page.now - view.goAt;
        if (!flaps || time < 0 || view.endedAt !== null || view.out[page.slot] !== undefined) return null;
        const [lastAt] = flaps[flaps.length - 1];
        if (time < lastAt + 150) return null;
        const x = travelled(time);
        // The Gap That Clears All Just Ahead
        const ahead = [20, 60, 100, 140, 180, 220].map((distance) => edgesAt(view.cave, x + distance));
        const gap = (Math.max(...ahead.map(([top]) => top)) + Math.min(...ahead.map(([, bottom]) => bottom))) / 2;
        const slip = (page.luck(`${view.round} ${lastAt}`) - 0.5) * (110 + (80 * time) / roundFor);
        return { click: heightAt(flaps, time) > gap + 36 + slip };
    },

    draw: (context, view, page) => {
        const clock = clockOf(view, page.now);
        const camera = travelled(clock);
        drawCave(context, view, camera, page.now);
        const rivals = Object.keys(view.flaps)
            .map(Number)
            .filter((slot) => slot !== page.you);
        const resting = page.now < view.goAt;
        const flyers = rivals.map((slot, place) => ({ slot, behind: behindFirst + place * behindEach, flaps: view.flaps[slot]! })).reverse();
        const mine = page.you === undefined ? undefined : view.flaps[page.you];
        if (mine) flyers.push({ slot: page.you!, behind: 0, flaps: ownFlaps(view, mine, clock, page) });
        for (const { slot, behind, flaps } of flyers) {
            const you = slot === page.you;
            const strength = you ? 1 : alphas.others;
            // They Wait In A Row, Then Close Up
            const time = resting ? clock : clock - behind;
            const waiting = behind && (behind - behindFirst) * rowSpread + rowFirst;
            const x = from(flyerX - waiting, flyerX - camera + travelled(time), ease(clock / closeUpFor));
            // Your Crash Stays, Even One After The Round Was Won
            const outAt = view.out[slot] === undefined ? (you ? crashSeen(view.cave, flaps, Math.min(time, (view.endedAt ?? Infinity) - view.goAt)) : undefined) : view.out[slot]! - view.goAt;
            if (outAt !== undefined && time >= outAt) {
                const age = page.now - view.goAt - behind - outAt;
                drawCrash(context, slot, flyerX - (camera - travelled(outAt)), heightAt(flaps, outAt), age, strength);
                if (you) drawRim(context, colours.danger, 1 - ease(age / hitFor));
                context.globalAlpha = 1;
                continue;
            }
            // Waiting Or Through, They Hover With Easy Beats
            const through = view.endedAt === null ? 0 : ease((page.now - view.endedAt - coastAfter) / coastFor);
            const [top, bottom] = edgesAt(view.cave, travelled(time));
            const hover = 8 * Math.sin(page.now / 260 + slot);
            const flown = heightAt(flaps, time) + (you ? own.glide : 0) + hover * (1 - ease(clock / fadeFor));
            const y = from(flown, (top + bottom) / 2 + hover, through);
            const sinceFlap = resting || through > 0 ? (page.now + slot * 90) % 520 : time - flapAt(flaps, time)[0];
            if (you || slot === view.winner) drawGlow(context, x, y, 70 + 50 * (slot === view.winner ? through : 0), colours.accent);
            context.globalAlpha = strength;
            drawFlyer(context, slot, x, y, sinceFlap);
            context.globalAlpha = 1;
        }
        // Each New Cave Fades In
        const since = page.now - (view.goAt - countFrom * 1000);
        if (view.round > 1 && since < fadeFor) {
            context.globalAlpha = 1 - ease(since / fadeFor);
            context.fillStyle = colours.chrome;
            context.fillRect(0, 0, boardWidth, boardHeight);
            context.globalAlpha = 1;
        }
        drawBetweenRounds(context, view, page, rounds);
    },

    outs: (view) => Object.keys(view.out).map(Number),

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + showFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => `${game.points[slot]} Outlasted`,

    award: (game) => ({
        title: "Hummingbird",
        lines: ["Wings never got a rest", "Flapped like the rent was due"],
        lowest: false,
        entries: game.slots.filter((slot) => game.beats[slot] > 0).map((slot) => ({ slot, value: game.beats[slot], text: countText(game.beats[slot], "Flap") })),
    }),
} satisfies MiniGame<CaveFlightGame, CaveFlightView>;

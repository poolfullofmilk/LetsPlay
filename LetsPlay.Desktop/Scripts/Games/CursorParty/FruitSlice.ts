import type { Control, DrawPage, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, pick, seeded } from "../Random.ts";
import { type Paint, type Spot, block, disc, dust, fadeDown, glint, line, nightfall, pool, shadow, shape, stars, tuft, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawBoxes, drawGlow, drawLayer, drawPop, drawProgressRing, drawRim, drawText, ease, edge, fadeFor, font, gap, hitFor, hudHeight, pointerSize, radii, sizes, strokes, tagHeight, terrain, textWidth } from "../Theme.ts";

// What Flies, Its Radius As Drawn And As Judged
export const kinds = { melon: 80, orange: 58, apple: 56, peach: 54, lime: 46, gold: 38, bomb: 50 };
export type Kind = keyof typeof kinds;
const fruits = ["melon", "orange", "apple", "peach", "lime"] as const;

// One Launch, Its Place From The Clock Alone
export interface Flight {
    kind: Kind;
    at: number;
    lasts: number;
    x: number;
    to: number;

    // Where It Turns Back Down
    top: number;
}

// A Bit In by For Each Slot That Cut It
export interface Flying extends Flight {
    by: number;
}

// By Their Place In The Game's List
type Flights = { [id: number]: Flying };

// A Pointer's Spot And When It Came There
export interface Step extends Point {
    at: number;
}

// Cuts In One Go, The Last One's Moment
interface Swipe {
    count: number;
    at: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface FruitSliceGame extends MiniGameState {
    goAt: number;
    endsAt: number;
    flights: Flying[];

    // Launches Heard So Far
    heard: number;

    // On Each Player's Own Clock
    blades: { [slot: number]: (Step & { before?: Step }) | undefined };
    swipes: { [slot: number]: Swipe | undefined };
    bluntUntil: BySlot;
    points: BySlot;
    longest: BySlot;
}

export interface FruitSliceView {
    endsAt: number;

    // Only What Is Up Or About To Be
    flights: Flights;
    points: BySlot;
}

export const length = 65000;
export const sliceSpeed = 600;
export const swipeGap = 250;
export const doubleFrom = 3;
export const bombCost = 3;
export const goldPays = 5;
export const bluntFor = 1000;
export const bombsFrom = 6000;

// Flights Reach Every Page Before They Leave The Ground
export const lead = 150;
export const mostRewind = 150;

// The Host's Kindness, So What Your Page Cut Counts
export const spare = { reach: 8, speed: 100 };

// A Pointer Silent Longer Than This Was Resting
const longestStep = 50;

// Launched From Below The Board, So Nothing Shows Early
const ground = boardHeight + 100;
const waves = 30;

// Every Fruit Has This Long Away From Bombs
const clearFor = 700;
const pointer: Control = { mode: "point" };

export const placeOf = (flight: Flight, time: number): Point => {
    const share = (time - flight.at) / flight.lasts;
    return { x: flight.x + (flight.to - flight.x) * share, y: ground - (ground - flight.top) * 4 * share * (1 - share) };
};

// How Long A Fruit Flies Clear Of Every Bomb
export const clearOf = (flight: Flight, flights: readonly Flight[]): number => {
    const bombs = flights.filter((other) => other.kind === "bomb");
    let clear = 0;
    for (let time = flight.at; time < flight.at + flight.lasts; time += 50) {
        const place = placeOf(flight, time);
        const free = bombs.every((bomb) => {
            const other = placeOf(bomb, time);
            return Math.hypot(place.x - other.x, place.y - other.y) > kinds[flight.kind] + kinds.bomb + 30;
        });
        if (place.y < boardHeight - hudHeight && free) clear += 50;
    }
    return clear;
};

// A Fan, A Row, Two Sides Crossing Or A Stream
const waveOf = (random: Random, at: number, share: number): Flight[] => {
    const count = Math.round(2 + 5 * share + random());
    const form = pick(random, ["fan", "row", "cross", "stream"] as const);
    const way = random() < 0.5 ? 1 : -1;
    const [middle, top, lasts] = [between(random, 620, 1300), between(random, 190, 400), 2350 - 600 * share];
    return Array.from({ length: count }, (value, place) => {
        const aside = place - (count - 1) / 2;
        const side = place % 2 ? way : -way;
        const [x, to, after] = {
            fan: [middle + aside * 46, middle + aside * 300, place * 45],
            row: [middle + aside * 150, middle + aside * 150 + way * 70, (way > 0 ? place : count - 1 - place) * 80],
            cross: [boardWidth / 2 - side * between(random, 420, 760), boardWidth / 2 + side * between(random, 120, 560), place * 90],
            stream: [middle + side * between(random, 40, 120), middle + way * 200 + side * between(random, 40, 200), place * 140],
        }[form];
        const inside = (spot: number) => Math.round(Math.min(Math.max(spot, 170), boardWidth - 170));
        const kind = at >= bombsFrom && random() < 1 / 6 ? "bomb" : pick(random, fruits);
        return { kind, at: Math.round(at + after), lasts: Math.round(lasts), x: inside(x), to: inside(to), top: Math.round(Math.max(top + between(random, -40, 40), hudHeight + 20 + kinds[kind])) };
    });
};

// More And Quicker Every Wave, The Same For Everyone
export const flightsOf = (random: Random): Flight[] => {
    const flights: Flight[] = [];
    for (let wave = 0; wave < waves; wave++) {
        const share = wave / (waves - 1);
        const at = 300 + 78000 * share - 16200 * share ** 2;
        let launches = waveOf(random, at, share);
        // Drawn Again Until No Bomb Covers A Fruit
        const fair = () => [...flights.slice(-12), ...launches].every((flight, place, near) => flight.kind === "bomb" || clearOf(flight, near) >= clearFor);
        for (let attempt = 0; attempt < 20 && !fair(); attempt++) launches = waveOf(random, at, share);
        flights.push(...launches);
    }
    // A Small Quick Golden One About Every 10 S
    for (let at = between(random, 8000, 10500); at < length - 2000; at += between(random, 9000, 11000)) {
        const way = random() < 0.5 ? 1 : -1;
        flights.push({ kind: "gold", at: Math.round(at), lasts: 1350, x: Math.round(boardWidth / 2 - way * between(random, 480, 720)), to: Math.round(boardWidth / 2 + way * between(random, 200, 620)), top: Math.round(between(random, 170, 300)) });
    }
    return flights.sort((first, second) => first.at - second.at);
};

// How Near A Straight Way Passes A Spot, And Where
const passing = (spot: Point, from: Point, to: Point) => {
    const [alongX, alongY] = [to.x - from.x, to.y - from.y];
    const share = Math.min(1, Math.max(0, ((spot.x - from.x) * alongX + (spot.y - from.y) * alongY) / Math.max(1, alongX ** 2 + alongY ** 2)));
    return { share, apart: Math.hypot(from.x + alongX * share - spot.x, from.y + alongY * share - spot.y) };
};

// Quick Enough To Slice, A Pause Before It Left Out
const isQuick = (from: Step, to: Step, spared = 0) => Math.hypot(to.x - from.x, to.y - from.y) >= ((sliceSpeed - spared) * Math.max(1, Math.min(to.at - from.at, longestStep))) / 1000;

// What A Swipe Went Through, First Met First
export const crossed = (flights: Flights, slot: number, from: Step, to: Step, slack = { reach: 0, speed: 0 }): number[] => {
    if (!isQuick(from, to, slack.speed)) return [];
    const since = Math.max(from.at, to.at - longestStep);
    const met = Object.entries(flights).flatMap(([id, flight]) => {
        if (flight.by & (1 << slot) || to.at < flight.at || to.at >= flight.at + flight.lasts) return [];
        // Both Move Meanwhile, So Measured As The Fruit Sees It
        const [start, end] = [placeOf(flight, since), placeOf(flight, to.at)];
        const { share, apart } = passing({ x: 0, y: 0 }, { x: from.x - start.x, y: from.y - start.y }, { x: to.x - end.x, y: to.y - end.y });
        return apart <= kinds[flight.kind] + (flight.kind === "bomb" ? 0 : slack.reach) ? [{ id: Number(id), share }] : [];
    });
    return met.sort((first, second) => first.share - second.share).map(({ id }) => id);
};

// A Swipe Goes On While Cuts Follow Within 250 Ms
const swipeOn = (swipe: Swipe | undefined, at: number): Swipe => ({ count: swipe && at - swipe.at <= swipeGap ? swipe.count + 1 : 1, at });

// From The Third In One Swipe Every Fruit Counts 2
export const gainOf = (kind: Kind, count: number): number => (kind === "bomb" ? -bombCost : kind === "gold" ? goldPays : count >= doubleFrom ? 2 : 1);

const slice = (game: FruitSliceGame, slot: number, flight: Flying, at: number, effects: Effect[]) => {
    flight.by |= 1 << slot;
    const swipe = flight.kind === "bomb" ? undefined : swipeOn(game.swipes[slot], at);
    game.swipes[slot] = swipe;
    game.points[slot] = Math.max(0, (game.points[slot] ?? 0) + gainOf(flight.kind, swipe?.count ?? 0));
    if (swipe) game.longest[slot] = Math.max(game.longest[slot] ?? 0, swipe.count);
    else game.bluntUntil[slot] = at + bluntFor;
    // Every Cut In A Swipe Sounds A Note Higher
    effects.push({ kind: "sound", name: flight.kind === "bomb" ? "boom" : flight.kind === "gold" ? "gem" : `pad${Math.min(swipe!.count, 6) - 1}`, slot });
};

// Skin, Pith And Flesh Of Each Kind
const tones: { [kind in Kind]: readonly [skin: string, pith: string, flesh: string] } = {
    melon: ["#2f6b3a", "#cfe0b0", "#d9515b"],
    orange: ["#e5892b", "#f6ddb0", "#f2a23c"],
    apple: ["#b83a3c", "#f5ead0", "#efdcae"],
    peach: ["#e79c76", "#f9d39c", "#f3b565"],
    lime: ["#74a540", "#e2edc0", "#b2d268"],
    gold: [colours.warning, "#fff0c4", "#ffd987"],
    bomb: ["#1b1b21", "#33333c", "#5b5b66"],
};

const leaf = (context: Paint, colour: string, x: number, y: number, long: number, turn: number, wide = long * 0.16) => {
    const [alongX, alongY] = [Math.cos(turn), Math.sin(turn)];
    context.fillStyle = colour;
    context.beginPath();
    context.moveTo(x, y);
    for (const side of [-1, 1]) {
        const far = side < 0 ? long : 0;
        context.quadraticCurveTo(x + alongX * long * 0.45 + alongY * wide * side, y + alongY * long * 0.45 - alongX * wide * side, x + alongX * far, y + alongY * far);
    }
    context.fill();
};

// What Turns With A Fruit, Drawn 100 Each Way
const drawSkin = (context: Paint, kind: Kind) => {
    if (kind === "melon")
        for (const aside of [-64, -33, 0, 33, 64]) {
            const reach = Math.sqrt(1 - (aside / 100) ** 2) * 92;
            for (const [colour, wide] of [["#5f9c56", 15], ["#86b56c", 4]] as const) line(context, colour, wide, [[aside * 0.7, -reach], [aside * 1.3 + 7, -reach * 0.4], [aside * 1.1 - 7, reach * 0.35], [aside * 0.7, reach]]);
        }
    else if (kind === "peach") {
        for (const size of [1, 0.8, 0.6, 0.4]) disc(context, alpha("#d0584f", 0.22), 32, 10, 64 * size, 80 * size);
        line(context, alpha("#8e3f35", 0.5), 6, [[6, -92], [-34, -30], [-20, 50], [12, 92]]);
    } else if (kind === "orange" || kind === "lime") for (let dimple = 1; dimple < 15; dimple++) disc(context, terrain.shadow, Math.cos(dimple * 2.4) * Math.sqrt(dimple) * 23, Math.sin(dimple * 2.4) * Math.sqrt(dimple) * 23, 4);
};

// A Star, A Stalk With Its Leaf, Or A Fuse
const drawStalk = (context: Paint, kind: Kind, now: number) => {
    if (kind === "orange" || kind === "lime") for (let point = 0; point < 5; point++) leaf(context, terrain.frond, 10, -72, 24, point * 1.257, 9);
    else if (kind === "bomb") {
        for (const turn of [-0.78, 0.78]) line(context, colours.warning, 12, [[-Math.sin(turn) * 40, 8 - Math.cos(turn) * 40], [Math.sin(turn) * 40, 8 + Math.cos(turn) * 40]]);
        block(context, tones.bomb[2], -24, -118, 48, 30, 7);
        line(context, terrain.plank, 10, [[0, -116], [8, -150], [38, -156]]);
        for (let spark = 0; spark < 7; spark++) {
            const turn = spark * 0.9 + now / 60;
            const reach = 16 + 22 * Math.abs(Math.sin(now / 43 + spark * 2));
            line(context, spark % 2 ? colours.warning : "#fff1c9", 5, [[40, -156], [40 + Math.cos(turn) * reach, -156 + Math.sin(turn) * reach]]);
        }
        disc(context, "#ffffff", 40, -156, 9);
    } else if (kind !== "melon") {
        disc(context, alpha("#5a1f1c", 0.5), 2, -84, 26, 9);
        line(context, terrain.timber, 9, [[2, -84], [0, -108], [12, -126]]);
        leaf(context, kind === "gold" ? "#ffe3a1" : terrain.leaf, 4, -106, 62, -0.45, 24);
    }
};

const drawFlight = (context: Paint, flight: Flight, now: number) => {
    const { kind, at } = flight;
    const { x, y } = placeOf(flight, now);
    const size = kinds[kind] / 100;
    const turn = ((at % 9) - 4) * 0.00035 * (now - at);
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    if (kind === "bomb") drawGlow(context, 0, 0, 165 + 14 * Math.sin(now / 90), colours.warning);
    if (kind === "gold") drawGlow(context, 0, 0, 230, colours.warning);
    disc(context, terrain.shadow, 0, 5, 106);
    disc(context, kind === "bomb" ? colours.warning : tones[kind][0], 0, 0, 100);
    if (kind === "bomb") disc(context, tones.bomb[0], 0, 0, 90);
    context.rotate(turn);
    drawSkin(context, kind);
    context.rotate(-turn);
    // Light From The Upper Left, However It Turns
    const light = context.createRadialGradient(-34, -38, 8, -14, -16, 118);
    for (const [share, tone] of [[0, alpha("#ffffff", 0.36)], [0.45, alpha("#ffffff", 0.07)], [0.68, alpha("#000000", 0.05)], [1, alpha("#000000", 0.5)]] as const) light.addColorStop(share, tone);
    context.fillStyle = light;
    context.beginPath();
    context.arc(0, 0, kind === "bomb" ? 90 : 100, 0, Math.PI * 2);
    context.fill();
    disc(context, alpha("#ffffff", 0.55), -46, -50, 18, 9, -0.75);
    context.rotate(turn);
    drawStalk(context, kind, now);
    context.restore();
    if (kind === "gold") for (const [alongX, alongY, beat] of [[-38, -30, 0], [40, -14, 2], [24, 36, 4]]) glint(context, "#fff6dc", x + alongX, y + alongY, 13 * Math.abs(Math.sin(now / 260 + beat)));
};

// The Same Fruit Inside, Cut Across Its Middle
const drawInside = (context: Paint, kind: Kind) => {
    const [skin, pith, flesh] = tones[kind];
    disc(context, skin, 0, 0, 100);
    disc(context, pith, 0, 0, 90);
    if (kind === "melon") {
        disc(context, flesh, 0, 0, 80);
        disc(context, "#e56d72", 0, 0, 50);
        for (let seed = 0; seed < 17; seed++) {
            const [turn, reach] = seed < 11 ? [(seed * Math.PI) / 5.5 + 0.28, 60] : [(seed * Math.PI) / 3 + 0.5, 30];
            disc(context, "#33242a", Math.cos(turn) * reach, Math.sin(turn) * reach, 8, 4.5, turn);
        }
    } else if (kind === "orange" || kind === "lime" || kind === "gold") {
        context.fillStyle = flesh;
        context.beginPath();
        for (let wedge = 0; wedge < 10; wedge++) {
            const turn = (wedge * Math.PI) / 5 + 0.31;
            context.moveTo(Math.cos(turn) * 12, Math.sin(turn) * 12);
            context.arc(0, 0, 80, turn - 0.25, turn + 0.25);
        }
        context.fill();
    } else if (kind === "apple") {
        for (let seed = 0; seed < 5; seed++) {
            const turn = seed * 1.257 + 0.6;
            disc(context, flesh, Math.cos(turn) * 24, Math.sin(turn) * 24, 24, 15, turn);
            disc(context, "#5a3a24", Math.cos(turn) * 26, Math.sin(turn) * 26, 10, 5.5, turn);
        }
    } else {
        disc(context, flesh, 0, 0, 80);
        disc(context, "#cf5a4c", 0, 0, 46);
        disc(context, "#7a4630", 0, 0, 36);
        for (const turn of [0.3, 1.4, 2.5]) line(context, "#5c3323", 5, [[-Math.cos(turn) * 24, -Math.sin(turn) * 24], [6, -4], [Math.cos(turn) * 24, Math.sin(turn) * 24]]);
    }
};

// One Cut As This Page Shows It
interface Cut extends Point {
    flight: Flight;
    at: number;
    angle: number;
    count: number;
}

const juiceFor = 1100;

// Both Halves Turn Apart As They Fall
const drawHalves = (context: Paint, { flight, at, angle }: Cut, now: number) => {
    const seconds = (now - at) / 1000;
    const place = placeOf(flight, now);
    const radius = kinds[flight.kind];
    for (const side of [-1, 1]) {
        const apart = side * (radius * 0.1 + 200 * seconds);
        context.save();
        context.translate(place.x - Math.sin(angle) * apart, place.y + Math.cos(angle) * apart + 340 * seconds ** 2);
        context.rotate(angle + side * 2.4 * seconds);
        context.scale(radius / 100, radius / 100);
        context.beginPath();
        context.arc(0, 0, 101, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : Math.PI * 2);
        context.clip();
        drawInside(context, flight.kind);
        context.restore();
    }
};

const drawJuice = (context: Paint, { flight, at, angle, x, y }: Cut, now: number) => {
    const share = (now - at) / juiceFor;
    if (share >= 1) return;
    const random = seeded(flight.at);
    const [, , flesh] = tones[flight.kind];
    const radius = kinds[flight.kind];
    context.globalAlpha = 1 - share;
    drawGlow(context, x, y, radius * 2.2, flesh);
    context.globalAlpha = 1;
    // Drops Fly Out Long And Thin, Most Along The Cut
    for (let drop = 0; drop < 22; drop++) {
        const turn = angle + (drop % 2 ? Math.PI : 0) + between(random, -1, 1) * between(random, 0.2, 1.1);
        const [far, size] = [radius * 0.4 + between(random, 60, 330) * ease(share * 1.6), between(random, 3, 9) * (1 - share * 0.7)];
        disc(context, alpha(flesh, Math.min(1, 1.6 * (1 - share))), x + Math.cos(turn) * far, y + Math.sin(turn) * far + 330 * share ** 2, size * (1 + 1.6 * (1 - share) ** 3), size, turn);
    }
    const flash = (now - at) / fadeFor;
    if (flash < 1) leaf(context, alpha("#ffffff", 1 - flash ** 2), x - Math.cos(angle) * radius * 2.1, y - Math.sin(angle) * radius * 2.1, radius * 4.2, angle, 11 * (1 - flash));
};

const drawBlast = (context: Paint, { at, x, y }: Cut, now: number) => {
    const share = (now - at) / juiceFor;
    if (share >= 1) return;
    const burst = ease((now - at) / 260);
    dust(context, terrain.drift, x, y, 150, share);
    drawGlow(context, x, y, 260 * burst + 1, colours.warning);
    if (burst >= 1) return;
    disc(context, alpha(colours.warning, 1 - burst), x, y, 130 * burst);
    disc(context, alpha("#fff1c9", 1 - burst), x, y, 84 * burst);
    glint(context, alpha("#ffffff", 1 - burst), x, y, 210 * burst);
};

// The Garden's Own Tones At Dusk
const dusk = ["#151a2c", "#262440", "#43314f", "#6a4357", "#8a5a56"];
const hills = ["#4c3a53", "#37324b", "#252b3d"];
const water = ["#73505d", "#3a3c54", "#1b2c3c"];
const bank = ["#1d352d", "#11211c"];
const vermilion = "#8f3d35";
const stems = { far: ["#2a4243", "#35514e", "#1f3335"], near: ["#3f6b45", "#6b9556", "#264632"] };

// A Bamboo Stem, Jointed, Lit From The Left
const stem = (context: Paint, random: Random, x: number, foot: number, wide: number, [body, lit, dark]: readonly string[]) => {
    const lean = between(random, -46, 46);
    const joint = wide * between(random, 3.6, 4.6);
    const at = (up: number, aside = 0): Spot => [x + aside * wide + lean * (up / 1000) ** 1.6, foot - up];
    for (let up = random() * joint - joint; up < foot + joint; up += joint) {
        for (const [colour, aside, share] of [[body, 0, 1], [dark, 0.33, 0.34], [lit, -0.24, 0.2]] as const) line(context, colour, wide * share, [at(Math.max(up, 0), aside), at(Math.max(up + joint, 0), aside)], "butt");
        if (up < 0) continue;
        line(context, dark, wide * 0.16, [at(up, -0.5), at(up, 0.5)]);
        line(context, lit, wide * 0.1, [at(up + wide * 0.14, -0.5), at(up + wide * 0.14, 0.3)]);
    }
};

// Slender Leaves Hanging In A Spray
const spray = (context: Paint, random: Random, colour: string, x: number, y: number, size: number, way: number) => {
    for (let blade = 0; blade < 7; blade++) leaf(context, colour, x + way * blade * 5 * size, y + blade * 3 * size, between(random, 46, 84) * size, (way > 0 ? 0 : Math.PI) + way * between(random, -0.35, 1.5), between(random, 9, 14) * size);
};

const ridge = (context: Paint, colour: string, foot: number, high: number, phase: number) => {
    const corners: Spot[] = [[0, boardHeight], [0, foot]];
    for (let x = 0; x <= boardWidth; x += 40) corners.push([x, foot - high * (0.5 + 0.3 * Math.sin(x / 290 + phase) + 0.2 * Math.sin(x / 123 + phase * 2.3))]);
    shape(context, colour, [...corners, [boardWidth, boardHeight]]);
};

// A Five Roofed Pagoda Far Off, Its Windows Lit
const pagoda = (context: Paint, x: number, foot: number, size: number) => {
    const at = (along: number, up: number): Spot => [x + along * size, foot - up * size];
    for (let floor = 0; floor < 5; floor++) {
        const [half, up] = [34 - floor * 5, floor * 27];
        shape(context, hills[2], [at(-half * 0.62, up), at(-half * 0.62, up + 20), at(half * 0.62, up + 20), at(half * 0.62, up)]);
        shape(context, "#1c2031", [at(-half - 7, up + 22), at(-half * 0.6, up + 20), at(half * 0.6, up + 20), at(half + 7, up + 22), at(half * 0.56, up + 31), at(-half * 0.56, up + 31)]);
        for (const side of [-0.28, 0.28]) block(context, alpha(colours.warning, 0.7), ...at(side * half - 2, up + 14), 4 * size, 7 * size, 1);
    }
    line(context, "#1c2031", 3 * size, [at(0, 138), at(0, 176)]);
};

// The Red Gate Standing In The Stream
const gate = (context: Paint, x: number, foot: number, size: number) => {
    const at = (along: number, up: number): Spot => [x + along * size, foot - up * size];
    for (const side of [-1, 1]) {
        shape(context, vermilion, [at(side * 106, 0), at(side * 92, 206), at(side * 76, 206), at(side * 86, 0)]);
        shape(context, terrain.shadow, [at(side * 94 + 8, 0), at(side * 83 + 7, 206), at(side * 83 - 1, 206), at(side * 95 - 2, 0)]);
        block(context, "#2a2329", ...at(side * 96 - 14, 18), 28 * size, 20 * size, 4);
    }
    block(context, vermilion, ...at(-118, 168), 236 * size, 15 * size, 2);
    block(context, terrain.shadow, ...at(-118, 159), 236 * size, 6 * size, 2);
    block(context, vermilion, ...at(-9, 206), 18 * size, 38 * size, 1);
    line(context, vermilion, 18 * size, [at(-134, 218), at(0, 198), at(134, 218)], "butt");
    line(context, "#2a2329", 13 * size, [at(-146, 235), at(0, 211), at(146, 235)], "butt");
    // A Straw Rope With Folded Papers
    line(context, terrain.thatch, 7 * size, [at(-80, 148), at(0, 116), at(80, 148)]);
    for (const along of [-50, -17, 17, 50]) {
        const up = 137 - (1 - (along / 80) ** 2) * 13;
        shape(context, terrain.sail, [at(along - 5, up), at(along + 5, up), at(along + 1, up - 11), at(along + 8, up - 13), at(along + 2, up - 27), at(along - 4, up - 14)]);
    }
};

// A Stone Lantern, Its Light Pooling On The Moss
const stoneLantern = (context: Paint, x: number, foot: number, size: number) => {
    const at = (along: number, up: number): Spot => [x + along * size, foot - up * size];
    shadow(context, x, foot, 44 * size);
    shape(context, "#4a5150", [at(-30, 0), at(-24, 16), at(24, 16), at(30, 0)]);
    shape(context, "#5c6462", [at(-11, 14), at(-9, 70), at(9, 70), at(11, 14)]);
    shape(context, "#4a5150", [at(-28, 78), at(-18, 66), at(18, 66), at(28, 78)]);
    block(context, "#5c6462", ...at(-20, 112), 40 * size, 35 * size, 2);
    block(context, colours.warning, ...at(-11, 107), 22 * size, 24 * size, 3);
    block(context, "#4a5150", ...at(-2, 108), 4 * size, 26 * size, 0);
    shape(context, "#6a7370", [at(-46, 108), at(-30, 120), at(-9, 138), at(9, 138), at(30, 120), at(46, 108), at(38, 106), at(-38, 106)]);
    disc(context, "#6a7370", ...at(0, 145), 9 * size, 10 * size);
    disc(context, alpha(terrain.moss, alphas.others), ...at(-20, 122), 13 * size, 4 * size, -0.5);
    drawGlow(context, ...at(0, 95), 150 * size, colours.warning);
};

// The Bamboo Garden At Dusk, Everything Still In It
const paintGarden = (context: Paint) => {
    const random = seeded(23);
    wash(context, dusk, 0, 0, boardWidth, 640);
    stars(context, 41, 0, 90, boardWidth, 230, 70);
    // The Low Sun Behind Bands Of Mist
    drawGlow(context, 960, 420, 460, "#c9705c");
    disc(context, alpha("#c97a63", 0.55), 960, 430, 148);
    for (const [y, wide, high] of [[378, 210, 7], [428, 250, 10], [484, 290, 14]]) disc(context, "#5c3f56", 960 + (y % 7) * 9, y, wide, high);
    ridge(context, hills[0], 600, 150, 0.6);
    ridge(context, hills[1], 632, 130, 2.9);
    pagoda(context, 660, 572, 1);
    ridge(context, hills[2], 662, 90, 4.4);
    context.fillStyle = fadeDown(context, 500, 690, alpha("#a6808a", 0), alpha("#a6808a", 0.3), alpha("#a6808a", 0));
    context.fillRect(0, 500, boardWidth, 190);
    // The Grove Thins Out Toward The Water
    for (let place = 0; place < 46; place++) {
        const aside = random() ** 1.4 * 620;
        stem(context, random, place % 2 ? aside : boardWidth - aside, between(random, 640, 700), between(random, 9, 17), stems.far);
    }
    for (let place = 0; place < 34; place++) spray(context, random, random() < 0.5 ? stems.far[1] : stems.far[0], place % 2 ? between(random, 0, 560) : boardWidth - between(random, 0, 560), between(random, 90, 420), between(random, 0.6, 1), place % 4 < 2 ? 1 : -1);
    wash(context, water, 0, 640, boardWidth, boardHeight - 640);
    for (let streak = 0; streak < 18; streak++) disc(context, alpha("#e0a184", 0.2), 960 + between(random, -26, 26), 664 + streak * 19, between(random, 34, 92), 2.6);
    // The Far Shore, Bushes Along It
    for (let place = 0; place < 120; place++) {
        const aside = (place / 120) ** 1.2 * 970;
        disc(context, "#202739", place % 2 ? aside : boardWidth - aside, 641, between(random, 14, 34), between(random, 3, 22) * (1 - aside / 1000) + 3);
    }
    for (const side of [-1, 1]) {
        context.fillStyle = fadeDown(context, 716, 900, alpha(vermilion, 0.5), alpha(vermilion, 0));
        context.fillRect(960 + side * 127 - 13, 716, 26, 184);
    }
    // Mossy Banks Reach In From Both Sides
    for (const side of [-1, 1]) {
        const at = (along: number, y: number): Spot => [960 + side * along, y];
        const edgeOf: Spot[] = [at(1100, 600), at(700, 652), at(480, 676), at(330, 742), at(372, 830), at(470, 910), at(560, 1000), at(600, 1200), at(1100, 1200)];
        pool(context, alpha(colours.chrome, 0.5), edgeOf.map(([x, y]) => [x - side * 12, y + 9]));
        pool(context, bank[0], edgeOf);
        context.save();
        context.clip();
        wash(context, bank, 0, 640, boardWidth, boardHeight - 640);
        context.restore();
    }
    gate(context, 960, 720, 1.34);
    // Stones To Step Across, Moss On Their Edges
    for (const [x, y, wide] of [[640, 946, 62], [778, 962, 56], [912, 944, 64], [1052, 960, 58], [1190, 942, 66], [1326, 956, 60]]) {
        disc(context, alpha(colours.chrome, 0.45), x + 4, y + 15, wide + 8, 21);
        disc(context, "#434b4c", x, y + 8, wide, 20);
        disc(context, "#626b69", x, y, wide, 19);
        disc(context, alpha(terrain.moss, 0.8), x - wide * 0.5, y + 3, wide * 0.36, 8);
        disc(context, alpha("#ffffff", 0.07), x + wide * 0.14, y - 4, wide * 0.6, 9);
    }
    for (let blade = 0; blade < 130; blade++) {
        const [x, y] = [random() * boardWidth, between(random, 690, 1070)];
        const inWater = Math.abs(x - 960) < (y < 780 ? 380 : 320 + (y - 780) * 0.7);
        if (!inWater) tuft(context, alpha(random() < 0.4 ? terrain.tuft : terrain.crown, alphas.others), x, y, between(random, 0.8, 1.7));
    }
    for (const [x, y, wide] of [[330, 800, 70], [1610, 742, 62], [520, 1010, 48], [1760, 930, 84], [140, 960, 92]]) {
        shadow(context, x, y + 8, wide);
        disc(context, "#274436", x, y - wide * 0.16, wide, wide * 0.4);
        disc(context, "#34573f", x - wide * 0.2, y - wide * 0.28, wide * 0.62, wide * 0.26);
    }
    stoneLantern(context, 1500, 850, 1.25);
    stoneLantern(context, 408, 744, 0.8);
    // The Nearest Stems Frame It All
    for (const [x, foot, wide] of [[196, 1100, 30], [108, 1130, 44], [24, 1130, 52], [1718, 1100, 30], [1812, 1130, 46], [1900, 1130, 50]]) stem(context, random, x, foot, wide, stems.near);
    for (const [x, y, size, way] of [[0, 120, 1.9, 1], [90, 250, 1.5, 1], [210, 110, 1.6, 1], [20, 480, 1.4, 1], [1920, 130, 1.9, -1], [1830, 290, 1.5, -1], [1716, 110, 1.6, -1], [1900, 520, 1.4, -1]]) for (const colour of [stems.near[2], stems.near[0]]) spray(context, random, colour, x, y, size, way);
    nightfall(context, 0.1, 0.16);
    vignette(context, 0.5);
};

// Paper Lanterns Hung From The Bamboo, Far From The Fruit
const lanterns: readonly (readonly [x: number, y: number, size: number])[] = [[66, 236, 1.1], [158, 178, 0.9], [1762, 178, 0.9], [1858, 246, 1.1]];
const drawLantern = (context: Paint, [x, y, size]: (typeof lanterns)[number], now: number) => {
    context.save();
    context.translate(x, 60);
    context.rotate(Math.sin(now / 1300 + x) * 0.045);
    line(context, colours.chrome, strokes.hair, [[0, 0], [0, y - 60]]);
    context.translate(0, y - 60);
    context.scale(size, size);
    drawGlow(context, 0, 46, 120, colours.warning);
    block(context, "#c9a878", -24, 4, 48, 84, 16);
    block(context, "#ecd3a2", -15, 8, 22, 76, 12);
    for (let rib = 14; rib < 84; rib += 10) block(context, alpha(terrain.timber, alphas.faded), -24, rib, 48, 2, 0);
    for (const cap of [0, 84]) block(context, "#2a2329", -16, cap, 32, 8, 2);
    line(context, vermilion, 4, [[0, 92], [0, 116]]);
    context.restore();
};

// Lanterns Sway, Leaves Drift Down, Fireflies Wake By The Water
const drawLife = (context: Paint, now: number) => {
    for (const lantern of lanterns) drawLantern(context, lantern, now);
    for (let ripple = 0; ripple < 5; ripple++) {
        const grown = (now / 5200 + ripple * 0.2) % 1;
        disc(context, alpha("#e0a184", 0.16 * Math.sin(grown * Math.PI)), 960 + Math.sin(ripple * 2.6) * 190, 760 + ripple * 56 + grown * 18, 30 + grown * 90, 2.4);
    }
    for (let fallen = 0; fallen < 7; fallen++) {
        const share = (now / (11000 + fallen * 900) + fallen * 0.37) % 1;
        const side = fallen % 2 ? boardWidth - 90 - fallen * 46 : 90 + fallen * 46;
        leaf(context, alpha(stems.near[1], alphas.soft * Math.sin(share * Math.PI)), side + Math.sin(now / 900 + fallen) * 46, 110 + share * 860, 30, Math.sin(now / 620 + fallen * 2) * 1.1, 8);
    }
    for (let firefly = 0; firefly < 16; firefly++) {
        const glow = Math.max(0, Math.sin(now / 640 + firefly * 2.4));
        const home = firefly % 2 ? 330 : 1590;
        disc(context, alpha("#d8e08a", glow), home + Math.sin(now / 2500 + firefly * 1.9) * 260, 830 + Math.sin(now / 1900 + firefly * 3.1) * 130, 3);
    }
};

// Your Own Blade On This Page, Ahead Of The Host
let own: { key: string; steps: Step[]; angle: number; cuts: Map<number, Cut>; swipe: Swipe | undefined } = { key: "", steps: [], angle: 0, cuts: new Map(), swipe: undefined };
const bladeFor = 140;

// Then A Cut The Host Never Saw Is Taken Back
const answerWithin = 500;

const bluntLeft = (now: number) => Math.max(0, ...[...own.cuts.values()].map((cut) => (cut.flight.kind === "bomb" ? cut.at + bluntFor - now : 0)));

// Your Cuts Show At Once, To A Watcher Anyone's
const follow = (view: FruitSliceView, page: DrawPage, you: number | undefined) => {
    const now = page.now;
    const key = `${you} ${view.endsAt}`;
    if (own.key !== key) own = { key, steps: [], angle: 0, cuts: new Map(), swipe: undefined };
    const bits = you === undefined ? ~0 : 1 << you;
    const take = (id: number) => {
        const flight = view.flights[id];
        own.swipe = flight.kind === "bomb" ? undefined : swipeOn(own.swipe, now);
        own.cuts.set(id, { ...placeOf(flight, now), flight, at: now, angle: you === undefined ? id * 2.4 : own.angle, count: own.swipe?.count ?? 0 });
    };
    for (const [id, { at }] of own.cuts) {
        const flight = view.flights[id];
        if (flight ? now - at > answerWithin && !(flight.by & bits) : now - at > juiceFor) own.cuts.delete(id);
    }
    const spot = you === undefined ? undefined : page.positions?.[you];
    const last = own.steps.at(-1);
    if (you !== undefined && spot && (!last || Math.hypot(spot.x - last.x, spot.y - last.y) >= 1)) {
        const step = { x: spot.x, y: spot.y, at: now };
        if (last) own.angle = Math.atan2(step.y - last.y, step.x - last.x);
        for (const id of last ? crossed(view.flights, you, last, step) : []) if (!own.cuts.has(id) && !bluntLeft(now)) take(id);
        own.steps.push(step);
    }
    while (own.steps.length > 1 && now - own.steps[0].at > bladeFor) own.steps.shift();
    for (const [id, flight] of Object.entries(view.flights)) if (flight.by & bits && !own.cuts.has(Number(id))) take(Number(id));
};

// Tapers Back Along Your Swipe, Bright Once It Cuts
const drawBlade = (context: CanvasRenderingContext2D, you: number, now: number) => {
    const steps = own.steps.filter((step) => now - step.at < bladeFor);
    const tip = own.steps.at(-1);
    if (!tip) return;
    const blunt = bluntLeft(now);
    const way = steps.reduce((sum, step, index) => sum + (index ? Math.hypot(step.x - steps[index - 1].x, step.y - steps[index - 1].y) : 0), 0);
    const sharp = !blunt && way * 1000 >= sliceSpeed * Math.max(1, now - (steps[0]?.at ?? now));
    const colour = blunt ? terrain.drift : lookOf(you).colour;
    if (steps.length > 1)
        for (const [paint, wide] of sharp ? [[alpha(colour, alphas.faded), 17], [alpha(colour, alphas.others), 10], ["#ffffff", 5]] as const : [[alpha(colour, alphas.faded), 6]] as const) {
            const sides = [1, -1].map((side) =>
                steps.map((step, index): Spot => {
                    const [before, after] = [steps[Math.max(0, index - 1)], steps[Math.min(steps.length - 1, index + 1)]];
                    const far = Math.hypot(after.x - before.x, after.y - before.y) || 1;
                    const half = side * wide * Math.min(1 - (now - step.at) / bladeFor, index / (steps.length - 1));
                    return [step.x - ((after.y - before.y) / far) * half, step.y + ((after.x - before.x) / far) * half];
                }),
            );
            shape(context, paint, [...sides[0], ...sides[1].reverse()]);
        }
    drawMarkers(context, [{ slot: you, x: tip.x, y: tip.y, size: pointerSize, alpha: blunt ? alphas.soft : 1 }]);
    if (!blunt) return;
    drawProgressRing(context, tip.x, tip.y, pointerSize, 1 - blunt / bluntFor, colours.warning);
    const width = textWidth(context, "Blunt", sizes.label, 700) + gap * 2;
    drawBoxes(context, [{ x: tip.x - width / 2, y: tip.y + 26, width, height: tagHeight, radius: radii.pill }]);
    drawText(context, "Blunt", tip.x, tip.y + 26 + tagHeight / 2, { size: sizes.label, weight: 700, colour: colours.warning, align: "center" });
};

// What Each Cut Paid, And The Swipe's Count
const drawGains = (context: CanvasRenderingContext2D, now: number) => {
    const cuts = [...own.cuts.values()];
    for (const { flight, at, count, x, y } of cuts) {
        const gain = gainOf(flight.kind, count);
        drawPop(context, gain > 0 ? `+${gain}` : String(gain), x, y - kinds[flight.kind] - 14, now - at, gain < 0 ? colours.danger : gain > 1 ? colours.warning : colours.text);
    }
    const longest = cuts.filter((cut) => cut.count >= doubleFrom).at(-1);
    const age = now - (longest?.at ?? -Infinity);
    if (!longest || age > 900) return;
    const text = `${longest.count} in One Swipe`;
    const half = textWidth(context, text, sizes.heading, 700) / 2;
    const [x, y] = [Math.min(Math.max(longest.x, edge + half), boardWidth - edge - half), Math.max(longest.y - 120, hudHeight + 50)];
    const size = Math.round(sizes.heading * (1 + 0.35 * (1 - ease(age / fadeFor))));
    context.globalAlpha = Math.min(1, (900 - age) / fadeFor);
    // Edged Dark, So It Reads Over Any Fruit
    context.lineWidth = strokes.bold * 1.5;
    context.lineJoin = "round";
    context.strokeStyle = colours.chrome;
    Object.assign(context, { font: font(size, 700), textAlign: "center", textBaseline: "middle" });
    context.strokeText(text, x, y);
    drawText(context, text, x, y, { size, weight: 700, colour: colours.warning, align: "center" });
    context.globalAlpha = 1;
};

export default {
    id: "fruitSlice",
    title: "Fruit Slice",
    rule: "Swipe through the fruit, never through a bomb",
    blurb: "Swipe the fruit, spare the bombs",
    track: "jungle",
    mouse: "point",

    start: (slots, random, goAt) => ({
        slots,
        goAt,
        endsAt: goAt + length,
        flights: flightsOf(random).map((flight) => ({ ...flight, at: Math.round(goAt) + flight.at, by: 0 })),
        heard: 0,
        blades: {},
        swipes: {},
        bluntUntil: {},
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        longest: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        for (; game.heard < game.flights.length && now >= game.flights[game.heard].at - lead; game.heard++) {
            const { kind, at } = game.flights[game.heard];
            if (kind === "gold" || at - (game.flights[game.heard - 1]?.at ?? 0) > 400) effects.push({ kind: "sound", name: kind === "gold" ? "signal" : "flap", at });
        }
        for (const slot of game.slots) {
            const spot = positions[slot];
            if (!spot || game.away?.has(slot)) {
                delete game.blades[slot];
                continue;
            }
            // Judged Where They Saw It, Their Trip Past The Host's
            const at = now - Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), mostRewind);
            const last = game.blades[slot];
            if (last && Math.hypot(spot.x - last.x, spot.y - last.y) < 1) continue;
            const step = { x: spot.x, y: spot.y, at };
            game.blades[slot] = { ...step, before: last && { x: last.x, y: last.y, at: last.at } };
            if (!last) continue;
            // One Step Alone Measures Rough, So A Bomb Takes Two
            const bombs = isQuick(last, step) && isQuick(last.before ?? last, step);
            for (const id of crossed(game.flights, slot, last, step, spare)) if (at >= (game.bluntUntil[slot] ?? 0) && (bombs || game.flights[id].kind !== "bomb")) slice(game, slot, game.flights[id], at, effects);
        }
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        flights: Object.fromEntries(Object.entries(game.flights).filter(([, flight]) => now >= flight.at - lead && now < flight.at + flight.lasts + mostRewind)),
        points: game.points,
    }),

    // Your Blade Is Yours Alone To See
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Swipes Through The Nearest Fruit It Noticed, Mostly Round Bombs
    bot: (view, { slot, now, at, luck }) => {
        const up = Object.entries(view.flights).filter(([id, flight]) => !(flight.by & (1 << slot)) && now > flight.at + 450 + 450 * luck(`see ${id}`) && placeOf(flight, now).y < boardHeight - hudHeight);
        const isSpared = ([id, flight]: [string, Flight]) => flight.kind === "bomb" && luck(`bomb ${id}`) > 0.2;
        const bombs = up.filter(isSpared).map(([, flight]) => placeOf(flight, now + 80));
        const aims = up
            .filter((entry) => !isSpared(entry) && luck(`miss ${entry[0]}`) > 0.3)
            .map(([, flight]) => {
                const place = placeOf(flight, now + 100);
                const far = Math.hypot(place.x - at.x, place.y - at.y) || 1;
                // Through It And Out The Other Side
                return { far, x: place.x + ((place.x - at.x) / far) * 150, y: place.y + ((place.y - at.y) / far) * 150 };
            })
            .filter((aim) => bombs.every((bomb) => passing(bomb, at, aim).apart > kinds.bomb + 20))
            .sort((first, second) => first.far - second.far);
        return aims.length ? { x: aims[0].x, y: aims[0].y } : null;
    },

    draw: (context, view, page) => {
        const now = page.now;
        // Whoever Has No Pointer Here Only Watches
        const you = page.you !== undefined && page.positions?.[page.you] ? page.you : undefined;
        drawLayer(context, "fruitSlice", "garden", paintGarden);
        drawLife(context, now);
        follow(view, page, you);
        const cuts = [...own.cuts.values()];
        for (const cut of cuts) if (cut.flight.kind !== "bomb") drawHalves(context, cut, now);
        for (const [id, flight] of Object.entries(view.flights)) if (!own.cuts.has(Number(id))) drawFlight(context, flight, now);
        for (const cut of cuts) (cut.flight.kind === "bomb" ? drawBlast : drawJuice)(context, cut, now);
        if (you === undefined) return;
        drawBlade(context, you, now);
        drawGains(context, now);
        drawRim(context, colours.danger, 1 - ease((bluntFor - bluntLeft(now)) / hitFor));
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    // The Slowest Friend Sees The End 150 Ms Late
    done: (game, now) => now >= game.endsAt + mostRewind,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "One Clean Swipe",
        lines: ["Dinner and a show in one move", "The whole bowl never saw it coming"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.longest[slot] ?? 0) >= doubleFrom).map((slot) => ({ slot, value: game.longest[slot], text: `${game.longest[slot]} in One Swipe` })),
    }),
} satisfies MiniGame<FruitSliceGame, FruitSliceView>;

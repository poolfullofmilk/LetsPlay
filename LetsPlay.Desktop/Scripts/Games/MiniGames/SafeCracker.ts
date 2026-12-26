import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point, Random, SomeSlots } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { apart, clamp } from "../Geometry.ts";
import { drawMarkers } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { answerFor, answerSlack, firstAfter, grace, lead, zeros, allHidden, placePoints } from "../Rounds.ts";
import { pointsOf } from "./QuickDraw.ts";
import { type Paint, beam, block, disc, fadeDown, flame, flood, glint, line, pool, ring, shade, shadow, shape, vignette } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, cardsTop, colours, countText, domed, drawGlow, drawLayer, drawPlate, drawPop, drawResultCards, drawRound, drawStill, drawText, durationText, ease, fadeFor, glideOf, pointerSize, popFor, shownFor, sizes, strokes, terrain } from "../Theme.ts";
import { bounceIn, drawBurst } from "../Toon.ts";
import { showToy } from "../Toy/Front.ts";
import * as toy from "../Toy/Places/SafeCracker.ts";
import { puffedToy } from "../Toy/Puffed.ts";
import { hasToys, layAhead } from "../Toy/Toys.ts";
import { drawPicture, drawSign, pictureWords } from "./Pictures.ts";

export type Kind = "plain" | "slow" | "turning" | "creeping" | "compass" | "warm" | "lying" | "shy" | "rings" | "any" | "dark";

export interface Safe {
    round: number;
    kind: Kind;
    numbers: number[];
    lies: number[];
    rings: number[];
    loot: string;
    at: number;
    until: number;
}

interface Crack {
    found: number[];
    heard: number;
    since: number;
    jammed: number | null;
    tries: number;
}

export interface SafeCrackerGame extends MiniGameState {
    random: Random;
    kinds: Kind[];
    loot: string[];
    round: number;
    safe: Safe | null;
    cracks: { [slot: number]: Crack };
    times: BySlot;
    ticks: { [slot: number]: { mark: number; at: number } | undefined };
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    fastest: SomeSlots;
}

interface Coming {
    kind: Kind;
    loot: string;
    bolts: number;
}

interface SafeCrackerView {
    endsAt: number;
    round: number;
    safe: Safe | null;
    next: Coming | null;
    open: BySlot;
    times: BySlot;
    endedAt: number | null;
    points: BySlot;
}

export const safes = [
    { bolts: 2, time: 14000 },
    { bolts: 2, time: 14000 },
    { bolts: 3, time: 18000 },
    { bolts: 3, time: 18000 },
    { bolts: 3, time: 18000 },
    { bolts: 4, time: 22000 },
];
export const rounds = safes.length;
export const marks = 100;
export const trembleFrom = 18;
export const within = 2;
export const numbersApart = 15;
export const jamFor = 800;
export const showFor = 2600;
const lieShare = 0.5;
const lieCount = 2;
const turnsBy = 3;
const creepsBy = 1.8;
const tickEvery = 5;
const tickWait = 90;

export const dial = { x: 960, y: 546 };
const doorReach = 344;
const deadReach = 40;

export const gapOf = (one: number, other: number): number => {
    const gap = Math.abs(one - other) % marks;
    return Math.min(gap, marks - gap);
};

export const numberAt = ({ x, y }: Point): number => ((Math.atan2(x - dial.x, dial.y - y) / (Math.PI * 2)) * marks + marks) % marks;

export const spotOf = (number: number, reach = 250): Point => ({ x: dial.x + Math.sin((number / marks) * Math.PI * 2) * reach, y: dial.y - Math.cos((number / marks) * Math.PI * 2) * reach });

export const numbersOf = (random: Random, count: number): number[] => {
    const turn = whole(random, 0, marks - 1);
    const cuts = Array.from({ length: count }, () => whole(random, 0, marks - count * numbersApart)).sort((one, other) => one - other);
    return shuffle(
        random,
        cuts.map((extra, place) => (turn + extra + place * numbersApart) % marks),
    );
};

export const ringReach = [163, 217, 271];
const ringAt = (spot: Point): number => clamp(Math.floor((apart(spot, dial) - 136) / 54), 0, 2);

const spinOf = ({ kind, at }: Safe, now: number): number => (kind === "turning" ? (Math.max(0, now - at) / 1000) * turnsBy : 0);

export const targetOf = (safe: Safe, bolt: number, now: number): number => {
    const crept = safe.kind === "creeping" ? (Math.max(0, now - safe.at) / 1000) * creepsBy * (bolt % 2 ? 1 : -1) : 0;
    return (((safe.numbers[bolt] + crept + spinOf(safe, now)) % marks) + marks) % marks;
};

const boltsLeft = ({ kind, numbers }: Safe, { found }: Crack): number[] => {
    const left = [...numbers.keys()].filter((bolt) => !found.includes(bolt));
    return kind === "any" ? left : left.slice(0, 1);
};

const gapTo = (safe: Safe, bolt: number, spot: Point, now: number): number => (safe.kind === "rings" && ringAt(spot) !== safe.rings[bolt] ? marks : gapOf(numberAt(spot), targetOf(safe, bolt, now)));

export const nearness = (safe: Safe, crack: Crack, spot: Point, now: number): number => {
    const left = boltsLeft(safe, crack);
    const near = left.map((bolt) => gapTo(safe, bolt, spot, now)).map((gap) => (safe.kind === "warm" ? 1 - Math.sqrt(gap / (marks / 2)) : 1 - gap / trembleFrom));
    const lies = left.length ? safe.lies.map((lie) => lieShare * (1 - gapOf(numberAt(spot), lie) / trembleFrom)) : [];
    return Math.max(0, ...near, ...lies);
};

export const tried = (crack: Crack, safe: Safe, spot: Point, at: number): Crack => {
    const left = boltsLeft(safe, crack);
    if (!left.length || (crack.jammed !== null && at < crack.since + jamFor)) return { ...crack, heard: at };
    const hit = left.find((bolt) => gapTo(safe, bolt, spot, at) <= within + 0.5);
    return hit === undefined ? { found: crack.found, heard: at, since: at, jammed: Math.round(numberAt(spot)), tries: crack.tries + 1 } : { found: [...crack.found, hit], heard: at, since: at, jammed: null, tries: 0 };
};

export const fresh = (at: number): Crack => ({ found: [], heard: at, since: at, jammed: null, tries: 0 });

const startRound = (game: SafeCrackerGame, effects: Effect[]) => {
    const { bolts, time } = safes[game.round];
    const [kind, loot] = [game.kinds[game.round], game.loot[game.round]];
    const numbers = numbersOf(game.random, bolts + (kind === "lying" ? lieCount : 0));
    const ring = whole(game.random, 0, 2);
    game.round += 1;
    const safe: Safe = { round: game.round, kind, numbers: numbers.slice(0, bolts), lies: numbers.slice(bolts), rings: kind === "rings" ? numbers.map((_, bolt) => (ring + bolt) % 3) : [], loot, at: game.nextAt, until: game.nextAt + time };
    Object.assign(game, { safe, cracks: {}, times: {}, endedAt: null });
    effects.push({ kind: "note", text: `Started Safe ${game.round}, ${bolts} Bolts` });
};

const settle = (game: SafeCrackerGame, now: number, effects: Effect[]) => {
    for (const slot of game.slots) {
        const time = game.times[slot];
        if (time === undefined) continue;
        game.points[slot] = (game.points[slot] ?? 0) + pointsOf(game.times, slot);
        game.fastest[slot] = Math.min(game.fastest[slot] ?? time, time);
    }
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + showFor;
    effects.push({ kind: "sound", name: "award" }, { kind: "note", text: `Finished Safe ${game.round}, ${Object.keys(game.times).length} Open` });
};

const isCrack = (value: unknown): value is Crack => typeof value === "object" && value !== null && "found" in value && Array.isArray(value.found) && value.found.every((bolt) => typeof bolt === "number") && "heard" in value && typeof value.heard === "number" && "since" in value && typeof value.since === "number" && "jammed" in value && (value.jammed === null || typeof value.jammed === "number") && "tries" in value && typeof value.tries === "number";

let turns: { key: string; last: number; list: { spot: Point; at: number }[] } = { key: "", last: 0, list: [] };

export const crackOn = (safe: Safe, { you, now, secret, clickedAt, pointer }: Pick<DrawPage, "you" | "now" | "secret" | "clickedAt" | "pointer">): Crack => {
    const said = isCrack(secret) ? secret : fresh(safe.at);
    const key = `${you} ${safe.at}`;
    if (turns.key !== key) turns = { key, last: 0, list: [] };
    if (pointer && clickedAt !== undefined && clickedAt !== turns.last) {
        turns.last = clickedAt;
        if (clickedAt >= safe.at && clickedAt < safe.until && apart(pointer, dial) > deadReach) turns.list.push({ spot: { x: pointer.x, y: pointer.y }, at: Math.round(clickedAt) });
    }
    turns.list = turns.list.filter((turn) => turn.at > said.heard + (said.heard > safe.at ? answerSlack : 0) && now - turn.at < answerFor);
    return turns.list.reduce((crack, turn) => tried(crack, safe, turn.spot, turn.at), said);
};

const boxOf = (place: number): Point => ({ x: place % 2 ? 1612 : 62, y: 168 + Math.floor(place / 2) * 146 });
const boxSize = { width: 246, height: 124 };

const paintBoxes = (context: Paint) => {
    for (const left of [0, 1]) {
        const { x, y } = boxOf(left);
        block(context, terrain.shade, x - 18, y - 18, boxSize.width + 36, 750, 20);
        block(context, terrain.cliff, x - 11, y - 11, boxSize.width + 22, 736, 16);
        for (let row = 0; row < 5; row++) {
            const top = y + row * 146;
            block(context, terrain.slate, x, top, boxSize.width, boxSize.height, 14);
            block(context, terrain.bank, x + 6, top + 6, boxSize.width - 12, boxSize.height - 12, 10);
            for (const along of [16, boxSize.width - 16]) for (const down of [16, boxSize.height - 16]) disc(context, terrain.gold, x + along, top + down, 4);
            line(context, alpha(terrain.drift, alphas.faded), 3, [[x + 14, top + 9], [x + boxSize.width - 14, top + 9]]);
        }
    }
};

const paintGoods = (context: Paint) => {
    disc(context, colours.chrome, dial.x, dial.y, doorReach + 30);
    context.save();
    context.beginPath();
    context.arc(dial.x, dial.y, doorReach, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = fadeDown(context, dial.y - doorReach, dial.y + doorReach, colours.chrome, terrain.timber, terrain.trunk);
    context.fillRect(dial.x - doorReach, dial.y - doorReach, doorReach * 2, doorReach * 2);
    for (const glow of [380, 260]) drawGlow(context, dial.x + 60, dial.y + 120, glow, colours.warning);
    for (const [row, count] of [[0, 6], [1, 5], [2, 4], [3, 3]]) {
        for (let bar = 0; bar < count; bar++) {
            const [x, y] = [dial.x - count * 50 + bar * 100 + 70, dial.y + 236 - row * 50];
            shape(context, "#8c6826", [[x + 14, y], [x + 80, y], [x + 94, y + 46], [x, y + 46]], 7);
            shape(context, "#a88a4a", [[x + 14, y], [x + 80, y], [x + 76, y + 14], [x + 18, y + 14]], 5);
        }
    }
    context.restore();
};

const paintRoom = (context: Paint) => {
    const random = seeded(77);
    flood(context, terrain.shade);
    for (let row = 0; row < 15; row++) {
        for (let column = -1; column < 17; column++) {
            const [x, y] = [column * 124 + (row % 2 ? 62 : 0), row * 62];
            block(context, alpha(pick(random, [terrain.cliff, terrain.bank, terrain.slate, terrain.snow]), between(random, 0.4, 0.8)), x + 3, y + 3, 118, 56, 12);
            if (random() < 0.3) line(context, alpha(colours.chrome, alphas.faded), strokes.thin, [[x + 30, y + 14], [x + 44, y + 28], [x + 40, y + 46]]);
        }
    }
    context.fillStyle = fadeDown(context, 0, 910, alpha(colours.chrome, 0.62), alpha(colours.chrome, 0.2), alpha(colours.chrome, 0.35));
    context.fillRect(0, 0, boardWidth, 910);
    block(context, terrain.cliff, 356, 836, 80, 110, 40);
    block(context, colours.chrome, 365, 846, 62, 100, 31);
    context.fillStyle = fadeDown(context, 900, boardHeight, terrain.cliff, terrain.shade);
    context.fillRect(0, 900, boardWidth, 180);
    for (let seam = -9; seam <= 9; seam++) line(context, alpha(colours.chrome, 0.4), 4, [[960 + seam * 128, 900], [960 + seam * 180, boardHeight]]);
    for (const y of [948, 1012]) line(context, alpha(colours.chrome, 0.4), 4, [[0, y], [boardWidth, y]]);
    shade(context, 960, 902, 1100, 24, 0, 0.5);
    for (const x of [470, 1450]) for (const reach of [420, 250]) drawGlow(context, x, 330, reach, terrain.lava);
    paintBoxes(context);
    shade(context, dial.x, dial.y + 16, doorReach + 96, doorReach + 96, 0, 0.5);
    paintGoods(context);
    for (const x of [470, 1450]) {
        block(context, terrain.timber, x - 9, 356, 18, 96, 8);
        shape(context, terrain.gold, [[x - 24, 338], [x + 24, 338], [x + 13, 372], [x - 13, 372]], 8);
        block(context, terrain.crag, x - 20, 440, 40, 16, 7);
    }
    const sack = { x: 1430, y: 946 };
    shadow(context, sack.x, sack.y, 88);
    pool(context, "#6d5738", [[sack.x - 84, sack.y + 12], [sack.x - 92, sack.y - 60], [sack.x - 34, sack.y - 122], [sack.x + 34, sack.y - 122], [sack.x + 92, sack.y - 60], [sack.x + 84, sack.y + 12]]);
    shape(context, "#7d6542", [[sack.x - 24, sack.y - 104], [sack.x - 42, sack.y - 146], [sack.x, sack.y - 132], [sack.x + 42, sack.y - 146], [sack.x + 24, sack.y - 104]], 12);
    line(context, terrain.tile, 9, [[sack.x - 28, sack.y - 106], [sack.x, sack.y - 100], [sack.x + 28, sack.y - 106]]);
    disc(context, colours.chrome, sack.x - 56, sack.y - 18, 15, 11, 0.3);
    for (const [along, down] of [[-74, -6], [-96, 6], [-122, 2], [-150, 12], [-188, 6], [-232, 14]]) {
        disc(context, "#8c6826", sack.x + along, sack.y + down, 13, 8);
        disc(context, "#a88a4a", sack.x + along - 2, sack.y + down - 2, 8, 4.5);
    }
    vignette(context, 0.6);
};

const drawLantern = (context: Paint, now: number) => {
    const [x, y] = [500, 950];
    shade(context, x, y + 4, 54, 15, 0, 0.5);
    drawGlow(context, x, y - 50, 200 + 12 * Math.sin(now / 190), colours.warning);
    ring(context, "#8d9096", 5, x, y - 104, 24, 22);
    block(context, "#6d7076", x - 30, y - 96, 60, 14, 7);
    block(context, alpha("#ffe7a8", 0.75), x - 24, y - 84, 48, 66, 12);
    shape(context, colours.warning, [[x - 10, y - 28], [x + Math.sin(now / 160) * 2, y - 72 - 6 * Math.sin(now / 130)], [x + 10, y - 28]], 8);
    for (const side of [-26, 26]) line(context, "#6d7076", 6, [[x + side, y - 86], [x + side, y - 18]]);
    block(context, "#6d7076", x - 34, y - 20, 68, 22, 8);
};

const drawMouse = (context: Paint, now: number) => {
    const out = ease(clamp(Math.sin(now / 2600) * 2.4, 0, 1));
    const [x, y] = [384 + out * 20, 910];
    context.save();
    context.globalAlpha = out;
    line(context, "#d99a9a", 4, [[x - 24, y - 4], [x - 44, y - 2]]);
    disc(context, "#9a9ca3", x - 6, y - 12, 22, 15);
    disc(context, "#9a9ca3", x + 14, y - 18, 13, 11);
    for (const along of [8, 18]) {
        disc(context, "#9a9ca3", x + along, y - 29, 7);
        disc(context, "#d99a9a", x + along, y - 29, 4);
    }
    disc(context, colours.chrome, x + 18, y - 20, 2.4);
    disc(context, "#d99a9a", x + 27, y - 16, 2.6);
    context.restore();
};

const boltAngle = (count: number, bolt: number): number => (bolt - (count - 1) / 2) * 0.42;

const drawBolts = (context: Paint, { kind, bolts }: Omit<Coming, "loot">, open: number, since: number, now: number) => {
    for (let bolt = 0; bolt < bolts; bolt++) {
        const back = bolt < open - 1 ? 1 : bolt === open - 1 ? bounceIn((now - since) / 260) : 0;
        const colour = bolt < open ? colours.good : bolt === open ? colours.warning : "#5a5f66";
        const [x, y] = [dial.x + Math.cos(boltAngle(bolts, bolt)) * (doorReach + 92), dial.y + Math.sin(boltAngle(bolts, bolt)) * (doorReach + 92)];
        if (bolt <= open) drawGlow(context, x, y, 46, colour);
        if (toy.boltToy(context, doors[kind], kind, boltAngle(bolts, bolt), back) && toy.bulbToy(context, x, y, colour, bolt <= open)) continue;
        context.save();
        context.translate(dial.x, dial.y);
        context.rotate(boltAngle(bolts, bolt));
        block(context, colours.chrome, doorReach - 4, -27, 66, 54, 10);
        context.beginPath();
        context.rect(doorReach - 60, -40, 124, 80);
        context.clip();
        const from = doorReach - 44 - back * 58;
        block(context, "#9aa3ad", from, -20, 98, 40, 10);
        block(context, "#c9d1d8", from + 4, -16, 88, 12, 6);
        for (const groove of [58, 72]) block(context, "#7a838d", from + groove, -20, 5, 40, 0);
        context.restore();
        disc(context, colours.chrome, x, y, 17);
        disc(context, domed(context, colour, x, y, 12), x, y, 12);
    }
};

const needle = { key: "", now: 0, near: 0, phase: 0, number: 0, fast: 0 };

const swungTo = (key: string, kind: Kind, near: number, number: number, now: number): number => {
    const passed = clamp(now - needle.now, 0, 100);
    if (needle.key !== key) Object.assign(needle, { key, near: 0, phase: 0, number, fast: 0 });
    if (passed) needle.fast += (Math.min(1, gapOf(number, needle.number) / passed / 0.008) - needle.fast) * (1 - Math.exp(-passed / 160));
    needle.near += ((kind === "shy" ? near * needle.fast : near) - needle.near) * (1 - Math.exp(-passed / (kind === "slow" ? 600 : 70)));
    needle.phase += (passed / 1000) * (1.6 + 5.4 * needle.near) * Math.PI * 2;
    Object.assign(needle, { now, number });
    return Math.sin(needle.phase) * (needle.near > 0.004 ? 0.1 + 1.05 * needle.near : 0) * Math.min(1, needle.near * 12);
};

const gaugeReach = 124;

export interface Door {
    sign: string | null;
    frame: string;
    steel: string;
    knob: string;
    spokes: number;
    drips?: string;
}

export const doors: { [kind in Kind]: Door } = {
    plain: { sign: null, frame: "#d9a23a", steel: "#6c7783", knob: "#a4afba", spokes: 0 },
    slow: { sign: "Slow Needle", frame: "#8fc7e6", steel: "#5f8fb0", knob: "#c4e4f3", spokes: 0, drips: "#d6f0fb" },
    turning: { sign: "The Dial Turns", frame: "#c47a45", steel: "#7a5540", knob: "#d99a62", spokes: 5 },
    creeping: { sign: "The Number Creeps", frame: "#6fa65a", steel: "#566b4a", knob: "#9cc27c", spokes: 3, drips: "#a5d86e" },
    compass: { sign: "Follow the Needle", frame: "#3f74b5", steel: "#4a5f80", knob: "#8fb0d9", spokes: 4 },
    warm: { sign: "Warmer is Nearer", frame: "#d9694f", steel: "#80493f", knob: "#e0a08a", spokes: 0 },
    lying: { sign: "Small Swings Lie", frame: "#9a78c9", steel: "#594a78", knob: "#c2a8e6", spokes: 6 },
    shy: { sign: "Keep It Turning", frame: "#e08fb0", steel: "#86566c", knob: "#f0b8cd", spokes: 8 },
    rings: { sign: "Three Rings", frame: "#e6cf8a", steel: "#454b57", knob: "#e6cf8a", spokes: 0 },
    any: { sign: "Any Order", frame: "#e4e9ec", steel: "#8a97a3", knob: "#f0f3f5", spokes: 4 },
    dark: { sign: "Lights Out", frame: "#5c6372", steel: "#3a404c", knob: "#7d8798", spokes: 3 },
};

const darker = (colour: string, share = 35): string => `color-mix(in srgb, ${colour}, black ${share}%)`;

const drawFrame = (context: Paint, door: Door, kind: Kind, now: number) => {
    if (toy.ringToy(context, door, kind) && (kind !== "turning" || toy.gearToys(context, now))) return;
    const { x, y } = dial;
    const { frame } = door;
    ring(context, darker(frame, 50), 68, x, y, doorReach + 34);
    ring(context, frame, 40, x, y, doorReach + 40);
    for (let rivet = 0; rivet < 24; rivet++) {
        const angle = (rivet * Math.PI) / 12 + 0.13;
        if (Math.abs(Math.sin(angle)) < 0.8 || Math.cos(angle) < 0) disc(context, `color-mix(in srgb, ${frame}, white 45%)`, x + Math.cos(angle) * (doorReach + 40), y + Math.sin(angle) * (doorReach + 40), 8);
    }
    if (kind === "turning") for (const [along, down, size, way] of [[-330, 250, 62, 1], [-262, 330, 42, -1.5], [268, -316, 50, 1]]) drawGear(context, x + along, y + down, size, (now / 1600) * way);
};

const drawDrips = (context: Paint, colour: string, slimy: boolean, now: number) => {
    if (toy.dripToys(context, slimy, now)) return;
    for (let drip = -5; drip <= 5; drip++) {
        const along = drip * 58 + (drip % 2) * 12;
        const [x, top] = [dial.x + along, dial.y - Math.sqrt((doorReach + 44) ** 2 - along ** 2)];
        const long = 44 + ((drip * 37 + 200) % 5) * 11 + (slimy ? Math.sin(now / 900 + drip) * 9 : 0);
        const tip = slimy ? 10 : 3;
        shape(context, colour, [[x - 19, top - 6], [x + 19, top - 6], [x + tip, top + long], [x - tip, top + long]], tip + 1);
    }
};

const drawGear = (context: Paint, x: number, y: number, size: number, turn: number) => {
    for (let tooth = 0; tooth < 10; tooth++) {
        const angle = turn + (tooth * Math.PI) / 5;
        line(context, "#8f5a35", size * 0.3, [[x + Math.cos(angle) * size * 0.8, y + Math.sin(angle) * size * 0.8], [x + Math.cos(angle) * size, y + Math.sin(angle) * size]]);
    }
    disc(context, domed(context, "#c98a55", x, y, size * 0.88), x, y, size * 0.88);
    ring(context, "#8f5a35", size * 0.12, x, y, size * 0.5);
    disc(context, "#5f3a24", x, y, size * 0.2);
};

const heatOf = (near: number): string => `#${([[95, 233], [159, 88], [224, 79]] as const).map(([cold, hot]) => Math.round(cold + (hot - cold) * (Math.round(near * 24) / 24)).toString(16).padStart(2, "0")).join("")}`;

const inTube = (context: Paint, heat: string, x: number): CanvasGradient => {
    const light = context.createLinearGradient(x - 32, 0, x + 32, 0);
    for (const [at, tone] of [darker(heat, 28), heat, `color-mix(in srgb, ${heat}, white 20%)`, darker(heat, 24)].entries()) light.addColorStop([0, 0.26, 0.4, 1][at], tone);
    return light;
};

const drawGauge = (context: Paint, door: Door, kind: Kind, lean: number, near: number, text: string) => {
    const { x, y } = dial;
    const heat = heatOf(near);
    const isToy = toy.gaugeToy(context, door, kind);
    if (!isToy) {
        disc(context, darker(door.frame, 50), x, y, gaugeReach + 12);
        ring(context, kind === "warm" ? heat : door.frame, kind === "warm" ? 14 : 7, x, y, gaugeReach + 6);
        disc(context, "#1d2530", x, y, gaugeReach);
    }
    if (kind === "warm") {
        drawGlow(context, x, y, gaugeReach * 1.3, heat);
        if (!isToy) {
            block(context, colours.textSoft, x - 24, y - 100, 48, 150, 24);
            disc(context, colours.textSoft, x, y + 58, 42);
        }
        const high = 16 + near * 116;
        context.fillStyle = inTube(context, heat, x);
        context.beginPath();
        context.roundRect(x - 14, y + 44 - high, 28, high + 20, 14);
        context.moveTo(x + 32, y + 58);
        context.arc(x, y + 58, 32, 0, Math.PI * 2);
        context.fill();
        disc(context, alpha("#ffffff", 0.3), x - 12, y + 46, 9, 6, -0.7);
        if (!isToy) for (let mark = 0; mark < 5; mark++) line(context, colours.textSoft, 4, [[x + 36, y - 78 + mark * 26], [x + (mark % 2 ? 48 : 58), y - 78 + mark * 26]]);
        return;
    }
    if (near > 0) drawGlow(context, x, y + 24, gaugeReach * (0.7 + 0.5 * near), colours.warning);
    drawText(context, text, x, y + 84, { size: sizes.heading, weight: 700, align: "center" });
    if (isToy && toy.needleToy(context, lean)) return;
    for (let mark = -6; mark <= 6; mark++) {
        const angle = mark * 0.19;
        const from = mark % 3 ? 98 : 90;
        line(context, mark ? colours.textSoft : colours.warning, mark % 3 ? 3 : 5, [[x + Math.sin(angle) * from, y + 34 - Math.cos(angle) * from], [x + Math.sin(angle) * 110, y + 34 - Math.cos(angle) * 110]]);
    }
    const tip: [number, number] = [x + Math.sin(lean) * 104, y + 34 - Math.cos(lean) * 104];
    line(context, "#e9584f", 8, [[x - Math.sin(lean) * 16, y + 34 + Math.cos(lean) * 16], tip]);
    disc(context, domed(context, "#d9b04a", x, y + 34, 13), x, y + 34, 13);
    disc(context, alpha("#ffffff", 0.07), x - 34, y - 46, 60, 40, -0.6);
};

const drawMarks = (context: Paint, spin: number) => {
    const { x, y } = dial;
    for (let mark = 0; mark < marks; mark++) {
        const angle = ((mark + spin) / marks) * Math.PI * 2;
        const from = mark % 10 ? (mark % 5 ? 284 : 278) : 272;
        line(context, mark % 10 ? colours.textFaint : colours.text, mark % 5 ? 2 : 4, [[x + Math.sin(angle) * from, y - Math.cos(angle) * from], [x + Math.sin(angle) * 291, y - Math.cos(angle) * 291]], "butt");
        if (mark % 10 === 0) drawText(context, String(mark), x + Math.sin(angle) * 250, y - Math.cos(angle) * 250, { size: sizes.body, weight: 700, align: "center" });
    }
};

const drawKnob = (context: Paint, { knob, spokes }: Door, lit: string) => {
    shape(context, lit, [[-15, -206], [0, -234], [15, -206]], 7);
    if (spokes) {
        for (let spoke = 0; spoke < spokes; spoke++) {
            const angle = (spoke / spokes) * Math.PI * 2;
            line(context, darker(knob, 30), 30, [[0, 0], [Math.sin(angle) * 190, -Math.cos(angle) * 190]]);
            line(context, knob, 18, [[0, 0], [Math.sin(angle) * 190, -Math.cos(angle) * 190]]);
        }
        ring(context, darker(knob, 30), 34, 0, 0, 190);
        ring(context, knob, 22, 0, 0, 190);
        for (let spoke = 0; spoke < spokes; spoke++) disc(context, darker(knob, 20), Math.sin((spoke / spokes) * Math.PI * 2) * 190, -Math.cos((spoke / spokes) * Math.PI * 2) * 190, 20);
    } else {
        disc(context, darker(knob, 25), 0, 0, 214);
        disc(context, domed(context, knob, 0, 0, 205), 0, 0, 205);
        for (let grip = 0; grip < 36; grip++) {
            const angle = (grip * Math.PI) / 18;
            line(context, darker(knob, 25), 7, [[Math.sin(angle) * 188, -Math.cos(angle) * 188], [Math.sin(angle) * 201, -Math.cos(angle) * 201]]);
        }
        for (let hole = 1; hole < 4; hole++) disc(context, darker(knob, 18), Math.sin(hole * (Math.PI / 2)) * 164, -Math.cos(hole * (Math.PI / 2)) * 164, 13);
    }
    block(context, lit, -6, -202, 12, 44, 6);
};

const drawDial = (context: Paint, door: Door, kind: Kind, spot: Point | undefined, turn: number, spin: number, jam: number, isToy: boolean) => {
    const { x, y } = dial;
    const lit = jam > 0 ? colours.danger : colours.warning;
    if (!isToy) {
        disc(context, darker(door.steel, 25), x, y, 312);
        ring(context, door.frame, 5, x, y, 309);
        disc(context, "#232b35", x, y, 298);
    }
    if (kind === "rings") {
        const on = spot ? ringAt(spot) : -1;
        if (!isToy || !toy.bandsToy(context, on)) for (const [band, reach] of ringReach.entries()) {
            ring(context, band === on ? "#5d6a80" : "#343d4b", 48, x, y, reach);
            for (let mark = 0; mark < 20; mark++) disc(context, band === on ? colours.textSoft : colours.textFaint, x + Math.sin(mark * 0.31416) * reach, y - Math.cos(mark * 0.31416) * reach, mark % 5 ? 3 : 6);
        }
        const at = spotOf(turn, ringReach[Math.max(0, on)]);
        disc(context, lit, at.x, at.y, 20);
        disc(context, "#343d4b", at.x, at.y, 12);
    } else {
        drawMarks(context, spin);
        context.save();
        context.translate(x, y);
        if (!isToy || !toy.knobToy(context, door, kind, turn) || !toy.arrowToy(context, lit, turn)) {
            context.rotate((turn / marks) * Math.PI * 2);
            drawKnob(context, door, lit);
        }
        context.restore();
    }
    if (kind === "dark") {
        const light = spotOf(turn, 240);
        const shadeOf = context.createRadialGradient(light.x, light.y, 80, light.x, light.y, 230);
        shadeOf.addColorStop(0, "rgba(10, 12, 18, 0)");
        shadeOf.addColorStop(1, "rgba(10, 12, 18, 0.95)");
        disc(context, shadeOf, x, y, doorReach);
    }
    if (jam > 0) {
        context.globalAlpha *= jam;
        ring(context, colours.danger, strokes.bold + 4, x, y, 303);
        context.globalAlpha = 1;
    }
};

const drawDoor = (context: Paint, door: Door, kind: Kind, opened: number, paint: (isToy: boolean) => void) => {
    const { steel, frame } = door;
    const hinge = dial.x - doorReach - 10;
    context.save();
    context.translate(hinge, 0);
    context.scale(1 - 0.86 * opened, 1);
    context.translate(-hinge, 0);
    if (opened) toy.sideToys(context, door, kind, (88 * Math.sin(opened * 1.45)) / (1 - 0.86 * opened));
    const isToy = toy.doorToy(context, door, kind);
    if (isToy) paint(true);
    context.restore();
    if (isToy && toy.hingeToys(context, door, kind)) return;
    context.save();
    context.translate(hinge, 0);
    context.scale(1 - 0.86 * opened, 1);
    context.translate(-hinge, 0);
    disc(context, darker(steel), dial.x, dial.y, doorReach);
    disc(context, domed(context, steel, dial.x, dial.y, doorReach), dial.x, dial.y, doorReach - 7);
    for (let rivet = 0; rivet < 20; rivet++) disc(context, `color-mix(in srgb, ${steel}, white 35%)`, dial.x + Math.cos(rivet * 0.31416 + 0.157) * 328, dial.y + Math.sin(rivet * 0.31416 + 0.157) * 328, 6);
    paint(false);
    context.restore();
    for (const down of [-150, 150]) {
        block(context, darker(frame, 65), hinge - 46, dial.y + down - 38, 66, 76, 14);
        block(context, darker(frame, 25), hinge - 40, dial.y + down - 32, 22, 64, 10);
    }
};

const drawLoot = (context: CanvasRenderingContext2D, loot: string) => (hasToys() ? showToy(context, puffedToy(loot, 240), dial.x + 40, dial.y - 18) : drawStill(context, `safe loot ${loot}`, [dial.x + 40, dial.y - 18, 270, 298, -14], (still) => drawPicture(still, loot, 0, 0, 240)));

const drawAhead = (context: CanvasRenderingContext2D, next: Coming, now: number) => {
    const { kind, loot } = next;
    const door = doors[kind];
    drawLoot(context, loot);
    drawFrame(context, door, kind, now);
    drawDoor(context, door, kind, 0.001, (isToy) => {
        for (const jam of [0, 1]) drawDial(context, door, kind, undefined, 0, 0, jam, isToy);
        drawGauge(context, door, kind, 0, 0, "");
    });
    if (door.drips) drawDrips(context, door.drips, kind === "creeping", now);
    for (const open of [0, 1]) drawBolts(context, next, open, 0, now);
    drawBurst(context, dial.x, dial.y, 360, colours.warning, 0.5, 22);
    if (door.sign) drawSign(context, door.sign, dial.x, dial.y - doorReach - 24, 1000);
};

const drawBoxes = (context: CanvasRenderingContext2D, view: SafeCrackerView, page: DrawPage, open: number | null) => {
    Object.keys(view.points).map(Number).forEach((slot, place) => {
        const { x, y } = boxOf(place);
        const name = page.players?.find((player) => player.slot === slot)?.name ?? "";
        const bolts = view.safe?.numbers.length ?? safes[0].bolts;
        const found = slot === page.you && open !== null ? open : (view.open[slot] ?? 0);
        const done = found >= bolts && view.safe !== null;
        toy.plateToy(context, place, x, y);
        const lit = ease(glideOf(`safeCrackerDone ${slot}`, done, page.now));
        if (lit) {
            context.globalAlpha = lit;
            drawGlow(context, x + boxSize.width / 2, y + boxSize.height / 2, 150, colours.good);
            context.globalAlpha = 1;
        }
        drawMarkers(context, [{ slot, x: x + 44, y: y + 44, size: 18, mood: done ? "win" : undefined }]);
        if (name) drawPlate(context, name, x + 152, y + 42);
        const mark = ease(shownFor(`safeCrackerFound ${slot}`, `${view.round} ${found}`, page.now) / fadeFor);
        for (let bolt = 0; bolt < bolts; bolt++) {
            const boltX = x + boxSize.width / 2 + (bolt - (bolts - 1) / 2) * 48;
            block(context, colours.chrome, boltX - 19, y + 78, 38, 26, 9);
            if (bolt < found) block(context, done ? colours.good : colours.warning, boltX - 15, y + 82, 30 * (bolt === found - 1 ? mark : 1), 18, 7);
        }
    });
};

export default {
    id: "safeCracker",
    title: "Safe Cracker",
    rules: ["Turn until the needle swings", "Click where it swings most"],
    blurb: "Feel for the number on the dial",
    track: "sneak",
    mouse: "point",
    air: "fireflies",
    noticeTop: belowRound,
    luckySpots: () => [[400, 190], [400, 700], [1540, 190], [1540, 700]].map(([x, y]) => ({ x, y })),

    start: (slots, random, goAt) => ({
        random,
        slots,
        kinds: ["plain", ...shuffle(random, (Object.keys(doors) as Kind[]).slice(1)).slice(0, rounds - 1)],
        loot: shuffle(random, pictureWords).slice(0, rounds),
        round: 0,
        safe: null,
        cracks: {},
        times: {},
        ticks: {},
        endedAt: null,
        nextAt: Math.round(goAt) + firstAfter,
        points: zeros(slots),
        fastest: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const safe = game.safe;
        if (!safe || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        for (const slot of now >= safe.at ? game.slots : []) {
            const spot = positions[slot];
            if (!spot || slot in game.times || game.away?.has(slot)) continue;
            const last = game.ticks[slot];
            const mark = Math.floor(numberAt(spot) / tickEvery);
            if (last && (mark === last.mark || now < last.at + tickWait)) continue;
            game.ticks[slot] = { mark, at: now };
            if (last) effects.push({ kind: "sound", name: nearness(safe, game.cracks[slot] ?? fresh(safe.at), spot, now) > 0.2 ? "tick" : "hat", slot });
        }
        const third = Object.values(game.times).sort((one, other) => one - other)[placePoints.length - 1] ?? Infinity;
        const everyone = now >= safe.at && game.slots.every((slot) => game.away?.has(slot) || slot in game.times);
        if (everyone || now >= safe.at + third + grace || now >= safe.until + grace) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const safe = game.safe;
        if (!safe || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || slot in game.times) return;
        const seen = Math.round(now - message.lag);
        if (seen < safe.at || seen >= safe.until || apart(message, dial) <= deadReach) return;
        const before = game.cracks[slot] ?? fresh(safe.at);
        const crack = tried(before, safe, message, seen);
        game.cracks[slot] = crack;
        if (crack.since !== seen) return;
        const slid = crack.found.length > before.found.length;
        if (slid) game.points[slot] = (game.points[slot] ?? 0) + 1;
        if (crack.found.length === safe.numbers.length) game.times[slot] = seen - safe.at;
        effects.push({ kind: "sound", name: slot in game.times ? "perfect" : slid ? "ding" : "bump", slot });
    },

    view: (game) => ({
        endsAt: game.endedAt === null && game.safe ? game.safe.until : game.nextAt,
        round: game.round,
        safe: game.safe,
        next: game.round < rounds && (!game.safe || game.endedAt !== null) ? { kind: game.kinds[game.round], loot: game.loot[game.round], bolts: safes[game.round].bolts } : null,
        open: Object.fromEntries(Object.entries(game.cracks).map(([slot, crack]) => [slot, crack.found.length])),
        times: game.times,
        endedAt: game.endedAt,
        points: game.points,
    }),

    secret: (game, slot): Crack | null => game.cracks[slot] ?? null,

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, secret, luck }) => {
        const safe = view.safe;
        const crack = isCrack(secret) ? secret : fresh(safe?.at ?? 0);
        if (!safe || view.endedAt !== null || now < safe.at) return null;
        const [bolt] = boltsLeft(safe, crack);
        if (bolt === undefined) return null;
        const key = `${safe.round} ${bolt} ${crack.tries}`;
        const found = crack.since + (crack.tries ? 1100 : 1700) + luck(`find ${key}`) * 3200;
        const number = now < found ? luck(`from ${key}`) * marks + ((now - crack.since) / 1000) * 16 * (luck(`way ${key}`) < 0.5 ? -1 : 1) : targetOf(safe, bolt, now) + (luck(`off ${key}`) - 0.5) * 6.4;
        return { ...spotOf(number, safe.kind === "rings" ? ringReach[now < found - 600 ? Math.floor(luck(`ring ${key}`) * 3) : safe.rings[bolt]] : 250), click: now >= found + 200 };
    },

    draw: (context, view, page) => {
        const { now, you, pointer } = page;
        const { safe, next, endedAt } = view;
        if (next) layAhead(`safeCracker ${view.round + 1} ${next.loot}`, () => drawAhead(context, next, now));
        const plays = you !== undefined && view.points[you] !== undefined;
        const started = safe && now >= safe.at ? safe : null;
        const crack = started && plays ? crackOn(started, page) : null;
        const kind = safe?.kind ?? "plain";
        const door = doors[kind];
        const open = crack?.found.length ?? 0;
        const opened = crack && started && open >= started.numbers.length ? now - crack.since : -1;
        const jam = crack && crack.jammed !== null && now < crack.since + jamFor ? Math.min(1, (crack.since + jamFor - now) / fadeFor) : 0;
        const turning = pointer && apart(pointer, dial) > deadReach ? pointer : undefined;
        const number = jam > 0 && crack?.jammed !== null && crack ? crack.jammed : turning ? numberAt(turning) : 0;
        const playing = started && crack && jam <= 0 && endedAt === null && turning && opened < 0;
        const near = playing ? nearness(started, crack, turning, now) : 0;
        const swing = swungTo(`${you} ${safe?.at}`, kind, near, number, now);
        const side = playing && kind === "compass" ? clamp((((targetOf(started, open, now) - number + marks * 1.5) % marks) - marks / 2) / 9, -1, 1) * 1.1 : 0;
        const spin = started ? spinOf(started, now) : 0;
        const leaving = endedAt === null || view.round === rounds ? 1 : ease((endedAt + showFor - lead - now) / fadeFor);
        const staying = endedAt === null || view.round === rounds ? 1 : clamp((endedAt + showFor - lead - now) / 320, 0, 1);
        const swung = opened >= 0 ? bounceIn((opened - 160) / 620) * (1 - (1 - staying) ** 2) : 0;
        if (toy.roomLayer(context)) toy.lifeToys(context, now, started && kind === "dark" ? ease((now - started.at) / fadeFor) * leaving : 0, (x, y, reach) => drawGlow(context, x, y, reach, colours.warning));
        else {
            drawLayer(context, "safeCracker", "room", paintRoom, 1.7);
            for (const x of [470, 1450]) flame(context, x, 340, now + x, 2.6);
            beam(context, terrain.cap, 0.12, [470, 300], [960, 560], 30, 420);
            drawLantern(context, now);
            drawMouse(context, now);
        }
        drawBoxes(context, view, page, crack ? open : null);
        if (started) drawLoot(context, started.loot);
        drawFrame(context, door, kind, now);
        drawDoor(context, door, kind, swung, (isToy) => {
            drawDial(context, door, kind, turning, number, spin, jam, isToy);
            drawGauge(context, door, kind, kind === "compass" ? side : swing, kind === "compass" ? 0 : needle.near, safe && kind !== "dark" ? String(Math.floor((number - spin + marks * 50) % marks)) : "");
        });
        if (door.drips) drawDrips(context, door.drips, kind === "creeping", now);
        drawBolts(context, { kind, bolts: safe?.numbers.length ?? safes[0].bolts }, open, crack?.since ?? 0, now);
        drawRound(context, Math.max(view.round, 1), rounds, hasToys());
        if (started && door.sign) {
            context.globalAlpha = leaving;
            drawSign(context, door.sign, dial.x, dial.y - doorReach - 24, now - started.at);
            context.globalAlpha = 1;
        }
        if (started && crack && open > 0) {
            const spot = spotOf(25 + (boltAngle(started.numbers.length, open - 1) / (Math.PI * 2)) * marks, doorReach + 92);
            drawPop(context, "+1", spot.x + 34, spot.y - 24, ((now - crack.since) * popFor) / 900, colours.warning);
        }
        if (started && crack && opened >= 0) {
            for (const [index, [along, down]] of [[-90, 130], [30, 90], [150, 160], [70, 200]].entries()) glint(context, alpha(terrain.cap, 0.9 * clamp(swung * 2 - 1, 0, 1) * staying * Math.max(0, Math.sin(now / 260 + index * 1.7))), dial.x + along, dial.y + down, 22);
            drawBurst(context, dial.x, dial.y, 360, colours.warning, (opened - 200) / 1000, 22);
            context.globalAlpha = ease((opened - 500) / fadeFor) * staying;
            drawText(context, `Open in ${durationText(crack.since - started.at)}`, dial.x + 30, dial.y - 196, { size: sizes.display, weight: 700, align: "center" });
            context.globalAlpha = 1;
        } else if (jam > 0) {
            context.globalAlpha = jam;
            drawText(context, "Jammed", dial.x, dial.y - 150, { size: sizes.heading, weight: 700, align: "center" });
            context.globalAlpha = 1;
        }
        if (endedAt !== null) {
            const slots = Object.keys(view.times).map(Number).sort((one, other) => view.times[one] - view.times[other]);
            context.save();
            context.globalAlpha = leaving;
            context.translate(0, 856 - cardsTop);
            drawResultCards(
                context,
                slots.map((slot, place) => {
                    const prize = pointsOf(view.times, slot);
                    return { slot, value: `${durationText(view.times[slot])}${prize ? ` +${prize}` : ""}`, scored: prize > 0, since: endedAt + 150 + place * 60 };
                }),
                page,
            );
            context.restore();
        }
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Light Fingers",
        lines: ["The safe never felt a thing", "Banks change their locks for this one"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const fastest = game.fastest[slot];
            return fastest === undefined ? [] : [{ slot, value: fastest, text: durationText(fastest) }];
        }),
    }),
} satisfies MiniGame<SafeCrackerGame, SafeCrackerView>;

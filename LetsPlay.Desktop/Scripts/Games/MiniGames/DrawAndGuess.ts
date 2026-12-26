import type { BotMove, BotPage, BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { apart, clamp, isIn, mix } from "../Geometry.ts";
import { behindHost } from "../Lag.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { type Paint, beam, block, disc, line, shadow, vignette, wash } from "../Scenery.ts";
import type { Box } from "../Theme.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawBoxes, drawFinds, drawLayer, drawProgressRing, drawRound, drawText, durationText, ease, fadeFor, fitText, gap, glideOf, named, padding, pointerSize, radii, ringGap, shownFor, sizes, tagHeight, terrain, drawOutline } from "../Theme.ts";
import { closeness, curveOf, doodles, drawChalk, evenly, extend, finish, mostInk, upTo } from "./Drawings.ts";
import { strokesOf as pictureOf } from "./Pictures.ts";
import { firstAfter, grace, lead, zeros, allHidden, placePoints } from "../Rounds.ts";
import { drawClass, slate as drawSlate, stirClass } from "../Toy/Places/DrawAndGuess.ts";

interface Turn {
    artists: number[];
    answers: string[];
    at: number;
    until: number;
}

interface Pen {
    down: boolean;
    at: number;
    strokes: Point[][];
}

interface Guess {
    slot: number;
    answer: number;
    seen: number;
}

interface Reveal {
    right: number;
    picks: BySlot;
    gains: BySlot;
}

type Ink = { [chunk: number]: number[] };

interface ArtistSecret {
    word: string;
    down: boolean;
    at: number;
    strokes: number;
}

interface GuesserSecret {
    guess: number | null;
}

export interface DrawAndGuessGame extends MiniGameState {
    random: Random;
    teams: number[][];
    kinds: string[];
    drawn: string[];
    round: number;
    turn: Turn | null;
    word: string;
    pens: { [slot: number]: Pen };
    guesses: Guess[];
    reveal: Reveal | null;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    fastest: BySlot;
}

interface DrawAndGuessView {
    endsAt: number | null;
    round: number;
    rounds: number;
    turn: Turn | null;
    inks: { [slot: number]: Ink };
    guessed: number[];
    reveal: Reveal | null;
    endedAt: number | null;
    points: BySlot;
}

const aloneUpTo = 4;
export const drawFor = 15000;
export const revealFor = 4000;

export const holdLeast = 80;

export const chunkSize = 10;
const chalkWidth = 11;
const answerFor = 600;
const growFor = 90;

const sheetTop = belowRound + tagHeight + gap + 24;
const sheetHeight = 560;
const sheetBoxes: Box[][] = [[[410, 1100]], [[72, 858], [990, 858]]].map((sheets) => sheets.map(([x, width]) => ({ x, y: sheetTop, width, height: sheetHeight, radius: radii.inner })));
export const sheetOf = ({ artists }: Pick<Turn, "artists">, slot: number): Box => sheetBoxes[artists.length - 1][artists.indexOf(slot)];

const padTop = 846;
const padWidth = 330;
const padHeight = 84;
const padGap = gap * 1.5;
const findsTop = padTop + padHeight + ringGap;
export const padBoxes: Box[] = [0, 1, 2, 3].map((index) => ({ x: boardWidth / 2 + (index - 2) * (padWidth + padGap) + padGap / 2, y: padTop, width: padWidth, height: padHeight, radius: radii.panel }));
const wordBox: Box = { x: 410, y: padTop, width: 890, height: padHeight, radius: radii.panel };
export const clearBox: Box = { x: 1330, y: padTop, width: 180, height: padHeight, radius: radii.panel };
const onSheet = (sheet: Box, { x, y }: Point): Point => ({ x: Math.round(clamp(x - sheet.x, 0, sheet.width)), y: Math.round(clamp(y - sheet.y, 0, sheet.height)) });
const pressOf = (sheet: Box, spot: Point, down: boolean) => (isIn(clearBox, spot) ? "clear" : down ? "up" : isIn(sheet, spot) ? "down" : null);
const spotsIn = (strokes: readonly Point[][]) => strokes.reduce((sum, stroke) => sum + stroke.length, 0);

const teamsOf = (order: readonly number[]): number[][] => {
    const size = order.length > aloneUpTo ? 2 : 1;
    const turns = Array.from({ length: order.length < 3 ? 3 : 2 }, (_, time) => (order.length % 2 ? order : [...order.slice(time), ...order.slice(0, time)])).flat();
    return Array.from({ length: Math.ceil(turns.length / size) }, (_, round) => turns.slice(round * size, (round + 1) * size));
};

const pictured: { [kind: string]: string[] } = {
    animals: ["Frog", "Bear", "Jellyfish", "Whale", "Shark", "Sheep", "Elephant", "Lion"],
    food: ["Sausage", "Cheese", "Fried Egg", "Watermelon", "Cherries", "Pineapple", "Broccoli", "Taco", "Cookie", "Potato", "Pickle", "Noodles", "Sushi", "Milkshake"],
    travel: ["UFO", "Submarine", "Helicopter", "Skateboard"],
    places: ["Volcano", "Pyramid"],
    things: ["Sock", "Underpants", "Boot", "Top Hat"],
    home: ["Toilet", "Toilet Paper", "Frying Pan", "Teapot", "Chair", "Bathtub", "Trash Can", "Toaster", "Broom", "Plunger", "Pillow", "Television", "Toothbrush"],
    body: ["Skull", "Alien", "Lips", "Tooth", "Mustache", "Foot", "Bone", "Garden Gnome"],
    fun: ["Balloon", "Trophy", "Guitar", "Bomb", "Bowling Ball", "Magic Wand", "Crystal Ball", "Magnet", "Sword", "Phone", "Scissors"],
};
export const wordsOf: { [kind: string]: string[] } = { ...pictured, ...Object.fromEntries(Object.entries(doodles).map(([kind, known]) => [kind, [...Object.keys(known), ...(pictured[kind] ?? [])]])) };

export const turnOf = (random: Random, artists: number[], kind: string, at: number, drawn: readonly string[] = []): Turn & { word: string } => {
    const fresh = wordsOf[kind].filter((word) => !drawn.includes(word));
    const answers = shuffle(random, fresh).slice(0, padBoxes.length);
    return { artists, answers, word: pick(random, answers), at, until: at + drawFor };
};

const isHere = (game: DrawAndGuessGame, slot: number) => game.slots.includes(slot) && !game.away?.has(slot);

const startRound = (game: DrawAndGuessGame, now: number, effects: Effect[]) => {
    let artists: number[] = [];
    while (!artists.length && game.round < game.teams.length) artists = game.teams[game.round++].filter((slot) => isHere(game, slot));
    game.endedAt = null;
    game.reveal = null;
    game.guesses = [];
    game.pens = Object.fromEntries(artists.map((slot) => [slot, { down: false, at: 0, strokes: [] }]));
    if (!artists.length) {
        game.turn = null;
        game.endedAt = game.nextAt = Math.round(now);
        return;
    }
    const { word, ...turn } = turnOf(game.random, artists, game.kinds[(game.round - 1) % game.kinds.length], game.nextAt, game.drawn);
    game.drawn.push(word);
    game.turn = turn;
    game.word = word;
    effects.push({ kind: "sound", name: "ready", at: turn.at }, { kind: "note", text: `Started Round ${game.round}, ${word} Out Of ${turn.answers.join(", ")}` });
};

const settle = (game: DrawAndGuessGame, turn: Turn, now: number, effects: Effect[]) => {
    const right = turn.answers.indexOf(game.word);
    const rights = game.guesses.filter((guess) => guess.answer === right).sort((first, second) => first.seen - second.seen);
    const gains: BySlot = {};
    for (const [place, { slot, seen }] of rights.entries()) {
        gains[slot] = placePoints[place] ?? 1;
        game.fastest[slot] = Math.min(game.fastest[slot] ?? Infinity, seen - turn.at);
    }
    for (const artist of turn.artists) if (rights.length && game.pens[artist].strokes.length) gains[artist] = Math.min(placePoints[0], rights.length);
    for (const [slot, gain] of Object.entries(gains)) game.points[Number(slot)] += gain;
    game.reveal = { right, picks: Object.fromEntries(game.guesses.map(({ slot, answer }) => [slot, answer])), gains };
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + revealFor;
    effects.push({ kind: "sound", name: "award" }, { kind: "note", text: `Settled Round ${game.round}, ${rights.length} Of ${game.guesses.length} Right` });
    for (const { slot, answer } of game.guesses) effects.push({ kind: "sound", name: answer === right ? "match" : "miss", slot });
};

export const inkOf = (strokes: readonly Point[][]): Ink => {
    const chunks: number[][] = [];
    for (const stroke of strokes) for (let from = 0; from === 0 || from < stroke.length - 1; from += chunkSize - 1) chunks.push(stroke.slice(from, from + chunkSize).flatMap(({ x, y }) => [x, y]));
    return { ...chunks };
};

export const strokesOf = (ink: Ink): Point[][] => {
    const strokes: Point[][] = [];
    for (const chunk of Object.values(ink)) {
        const spots = Array.from({ length: chunk.length / 2 }, (_, index) => ({ x: chunk[index * 2], y: chunk[index * 2 + 1] }));
        const end = strokes.at(-1)?.at(-1);
        if (end && apart(end, spots[0]) === 0) strokes.at(-1)!.push(...spots.slice(1));
        else strokes.push(spots);
    }
    return strokes;
};

const isArtist = (value: unknown): value is ArtistSecret => typeof value === "object" && value !== null && "word" in value;
const isGuesser = (value: unknown): value is GuesserSecret => typeof value === "object" && value !== null && "guess" in value;

export const doodleOf = (word: string): Point[][] => Object.values(doodles).find((kind) => word in kind)?.[word].map((knots) => curveOf(knots, 6)) ?? pictureOf(word).map(({ spots }) => spots);

const fitted = (spots: readonly Point[]): Point[] => {
    const [left, top] = [Math.min(...spots.map((spot) => spot.x)), Math.min(...spots.map((spot) => spot.y))];
    const size = 500 / Math.max(1, ...spots.flatMap((spot) => [spot.x - left, spot.y - top]));
    return spots.map((spot) => ({ x: (spot.x - left) * size, y: (spot.y - top) * size }));
};

export const likeness = (word: string, strokes: readonly Point[][]): number => {
    if (spotsIn(strokes) < 2) return 0;
    const [ink, doodle] = [fitted(strokes.flat()), fitted(doodleOf(word).flat())];
    return Math.min(closeness(ink, doodle), closeness(doodle, ink));
};

const botArtist = (sheet: Box, secret: ArtistSecret, now: number): BotMove | null => {
    const size = (sheet.height - 90) / 100;
    const stroke = doodleOf(secret.word)[secret.strokes - (secret.down ? 1 : 0)]?.map(({ x, y }) => ({ x: sheet.x + sheet.width / 2 + (x - 50) * size, y: sheet.y + sheet.height / 2 + (y - 50) * size }));
    if (!stroke) return null;
    const path = evenly(stroke);
    const share = secret.down ? (now - secret.at) / (300 + path.length * 36) : 0;
    return { ...path[clamp(Math.floor(share * path.length), 0, path.length - 1)], click: !secret.down || share > 1.2 };
};

const botGuesser = ({ turn, inks, round }: DrawAndGuessView, page: BotPage): BotMove | null => {
    if (!turn || page.now < turn.at + 5000 + 7000 * page.luck(`late ${round}`)) return null;
    const key = `drawAndGuess ${turn.at}`;
    const likes = (word: string) => Math.max(0, ...Object.values(inks).map((ink) => likeness(word, strokesOf(ink))));
    const guess = (): string => (page.luck(`fooled ${round}`) < 0.25 ? turn.answers[Math.floor(page.luck(`answer ${round}`) * turn.answers.length)] : turn.answers.map((word) => ({ word, like: likes(word) })).reduce((best, each) => (each.like > best.like ? each : best)).word);
    const answer = page.noticed?.get(key) ?? guess();
    page.noticed?.set(key, answer);
    const pad = padBoxes[turn.answers.findIndex((word) => word === answer)];
    return { x: pad.x + pad.width * between(() => page.luck(`x ${round}`), 0.25, 0.75), y: pad.y + pad.height / 2, click: true };
};

const globe = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 56);
    block(context, terrain.timber, x - 44, y - 14, 88, 14, 7);
    block(context, terrain.gold, x - 5, y - 40, 10, 30, 4);
    context.strokeStyle = terrain.gold;
    context.lineWidth = 7;
    context.beginPath();
    context.arc(x, y - 108, 76, -1.2, 1.9);
    context.stroke();
    disc(context, terrain.glaze, x, y - 108, 66);
    for (const [acrossX, acrossY, wide, high, tilt] of [[-24, -26, 26, 20, 0.4], [-14, 22, 16, 24, -0.3], [28, -14, 22, 30, 0.2], [34, 34, 14, 9, 0.5]]) disc(context, terrain.leaf, x + acrossX, y - 108 + acrossY, wide, high, tilt);
    disc(context, alpha(terrain.cap, alphas.tint), x - 24, y - 134, 20, 13, -0.6);
};

const books = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 92);
    for (const [place, [paint, aside, wide]] of ([[terrain.tile, 0, 176], [terrain.macaw, 10, 154], [terrain.gold, -8, 162]] as const).entries()) {
        const top = y - 30 * (place + 1);
        block(context, paint, x - wide / 2 + aside, top, wide, 28, 6);
        block(context, terrain.sail, x - wide / 2 + aside + 14, top + 5, wide - 14, 17, 3);
        block(context, paint, x - wide / 2 + aside, top, 22, 28, 6);
    }
    disc(context, terrain.tile, x - 14, y - 114, 22, 24);
    disc(context, terrain.tile, x + 6, y - 114, 22, 24);
    disc(context, alpha(terrain.cap, alphas.faded), x - 20, y - 122, 6, 8, 0.4);
    line(context, terrain.timber, 5, [[x - 4, y - 132], [x + 2, y - 150]]);
    disc(context, terrain.leaf, x + 14, y - 146, 12, 6, -0.4);
};

const poster = (context: Paint, x: number, y: number, turn: number, paint: string, doodle: string) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, terrain.plaster, -88, -108, 176, 216, 10);
    block(context, alpha(paint, alphas.faded), -76, -96, 152, 192, 8);
    for (const stroke of doodleOf(doodle)) line(context, paint, 7, stroke.map((spot) => [(spot.x - 50) * 1.25, (spot.y - 50) * 1.25]));
    disc(context, terrain.tile, 0, -96, 7);
    context.restore();
};

const floorTop = 826;
const paintClassroom = (context: Paint, sheets: readonly Box[]) => {
    const random = seeded(29);
    wash(context, ["#4b4330", "#5f553c"], 0, 0, boardWidth, floorTop);
    for (let stripe = 0; stripe < boardWidth; stripe += 96) block(context, alpha(terrain.plaster, 0.06), stripe, 0, 48, floorTop, 0);
    beam(context, terrain.cap, 0.5, [boardWidth + 60, 40], [260, floorTop + 240], 260, 900);
    wash(context, [terrain.timber, "#41331f"], 0, floorTop, boardWidth, boardHeight - floorTop);
    for (let grain = 0; grain < 46; grain++) {
        const [x, y, wide] = [random() * boardWidth, between(random, floorTop + 24, boardHeight), between(random, 160, 620)];
        line(context, alpha(random() < 0.5 ? colours.chrome : terrain.plank, 0.16), 2.5, [[x - wide / 2, y], [x, y + between(random, -5, 5)], [x + wide / 2, y]]);
    }
    block(context, terrain.trunk, 0, floorTop - 8, boardWidth, 20, 0);
    if (sheets.length === 1) {
        poster(context, 190, 330, -0.05, terrain.macaw, "Rocket");
        poster(context, 178, 590, 0.04, terrain.tile, "Snail");
        poster(context, 1738, 590, -0.04, terrain.moss, "Cactus");
    }
    for (const { x, y, width, height } of sheets) {
        block(context, terrain.plank, x - 24, y - 24, width + 48, height + 48, 24);
        block(context, terrain.trunk, x - 16, y - 16, width + 32, height + 32, 18);
        wash(context, ["#12211b", "#182b22"], x, y, width, height, radii.inner);
        context.save();
        context.beginPath();
        context.roundRect(x, y, width, height, radii.inner);
        context.clip();
        for (let wipe = 0; wipe < 9; wipe++) {
            const [left, top] = [x + random() * width, y + random() * height];
            line(context, alpha(terrain.cap, 0.018), between(random, 50, 90), [[left - 190, top + 40], [left, top - 30], [left + 190, top + 20]]);
        }
        context.restore();
        block(context, terrain.plank, x + 60, y + height + 18, width - 120, 16, 8);
        for (const [aside, paint] of [[110, terrain.cap], [152, terrain.gold], [194, terrain.bloom]] as const) block(context, paint, x + aside, y + height + 9, 34, 10, 5);
        block(context, terrain.slate, x + width - 190, y + height - 2, 74, 20, 6);
        block(context, terrain.sail, x + width - 190, y + height + 11, 74, 9, 4);
    }
    books(context, 138, 968);
    globe(context, 1800, 968);
    vignette(context, 0.34);
};

const drawClock = (context: Paint, now: number) => {
    const [x, y, size] = [1738, 330, 74];
    disc(context, terrain.shadow, x + 4, y + 8, size + 8);
    disc(context, terrain.plank, x, y, size + 8);
    disc(context, terrain.cap, x, y, size);
    const hand = (colour: string, width: number, turn: number, reach: number) => line(context, colour, width, [[x, y], [x + Math.sin(turn) * reach, y - Math.cos(turn) * reach]]);
    for (let hour = 0; hour < 12; hour++) disc(context, colours.lifted, x + Math.sin((hour * Math.PI) / 6) * 60, y - Math.cos((hour * Math.PI) / 6) * 60, hour % 3 ? 2.5 : 5);
    hand(colours.lifted, 7, 5.1, 34);
    hand(colours.lifted, 5, 1.3, 50);
    hand(colours.danger, 3, (Math.floor(now / 1000) * Math.PI) / 30 + 0.1 * ease((now % 1000) / fadeFor), 54);
    disc(context, colours.lifted, x, y, 6);
};

const grown = new Map<number, { turn: number; spots: number; at: number }>();
const growing = (slot: number, turn: Turn, strokes: Point[][], now: number): Point[][] => {
    const all = spotsIn(strokes);
    const last = grown.get(slot);
    const spots = last?.turn === turn.at && now >= last.at ? all - Math.max(0, all - last.spots) * Math.exp((last.at - now) / growFor) : all;
    grown.set(slot, { turn: turn.at, spots, at: now });
    return upTo(strokes, spots);
};

interface Hand {
    key: string;
    clicked?: number;
    down: boolean;
    strokes: Point[][];
}
let hand: Hand = { key: "", down: false, strokes: [] };

export const ownStrokes = (turn: Turn, page: DrawPage, you: number, secret: ArtistSecret, strokes: Point[][]): Point[][] => {
    const key = `${you} ${turn.at}`;
    const copied = () => strokes.map((stroke) => [...stroke]);
    if (hand.key !== key) hand = { key, clicked: page.clickedAt, down: secret.down, strokes: copied() };
    const clicked = page.clickedAt !== hand.clicked;
    hand.clicked = page.clickedAt;
    if (page.now - (hand.clicked ?? -Infinity) > answerFor) {
        hand.down = secret.down;
        if (hand.strokes.length !== strokes.length) hand.strokes = copied();
    }
    const position = page.positions?.[you];
    if (!position || page.now < turn.at || page.now >= turn.until) return hand.strokes;
    const sheet = sheetOf(turn, you);
    const spot = onSheet(sheet, position);
    const press = clicked ? pressOf(sheet, position, hand.down) : null;
    if (press === "up" && hand.strokes.length) finish(hand.strokes.at(-1)!, spot);
    if (press === "down") hand.strokes.push([spot]);
    if (press === "clear") hand.strokes = [];
    if (press) hand.down = press === "down";
    const own = hand.down && spotsIn(hand.strokes) < mostInk ? hand.strokes.at(-1) : null;
    return own ? [...hand.strokes.slice(0, -1), [...extend(own, spot), spot]] : hand.strokes;
};

const toldOf = ({ reveal, endedAt }: DrawAndGuessView, { now }: DrawPage) => (reveal && endedAt !== null ? ease((now - endedAt) / fadeFor) : 0);

const drawSheets = (context: Paint, view: DrawAndGuessView, turn: Turn, page: DrawPage) => {
    for (const slot of turn.artists) {
        const sheet = sheetOf(turn, slot);
        const own = slot === page.you && !view.reveal && isArtist(page.secret) ? page.secret : null;
        const ink = strokesOf(view.inks[slot] ?? {});
        const strokes = own ? ownStrokes(turn, page, slot, own, ink) : growing(slot, turn, ink, page.now);
        context.save();
        context.beginPath();
        context.roundRect(sheet.x, sheet.y, sheet.width, sheet.height, sheet.radius);
        context.clip();
        context.translate(sheet.x, sheet.y);
        drawChalk(context, strokes, lookOf(slot).colour, chalkWidth, own ? hand.down : !view.reveal);
        if (own) {
            context.globalAlpha *= ease(glideOf("word to draw", !strokes.length, page.now));
            drawText(context, own.word, sheet.width / 2, sheet.height / 2, { size: sizes.display, weight: 700, colour: colours.textSoft, align: "center" });
        }
        context.restore();
        const name = slot === page.you ? named(slot, "You") : (page.players?.find((player) => player.slot === slot)?.name ?? "");
        const gain = view.reveal?.gains[slot];
        const told = gain ? toldOf(view, page) : 0;
        const base = context.globalAlpha;
        context.globalAlpha = base * (1 - told);
        drawFinds(context, [{ slot, text: name }], sheet.x + sheet.width / 2, belowRound);
        context.globalAlpha = base * told;
        if (told) drawFinds(context, [{ slot, text: `${name} +${gain}` }], sheet.x + sheet.width / 2, belowRound, colours.goodTonal);
        context.globalAlpha = base;
    }
};

const slate = (context: Paint, box: Box) => {
    if (drawSlate(context, box)) return;
    drawBoxes(context, [box], { fill: "#f2b070" });
    drawBoxes(context, [{ x: box.x + 8, y: box.y + 8, width: box.width - 16, height: box.height - 16, radius: box.radius - 8 }], { fill: "#1d4634", depth: null });
};

const drawAnswers = (context: Paint, view: DrawAndGuessView, turn: Turn, page: DrawPage) => {
    const { reveal } = view;
    const base = context.globalAlpha;
    const mine = reveal && page.you !== undefined ? reveal.picks[page.you] : isGuesser(page.secret) ? page.secret.guess : null;
    const chosen = reveal?.right ?? mine;
    const shown = ease(shownFor("drawAndGuess", typeof chosen === "number" ? `${turn.at} ${chosen} ${Boolean(reveal)}` : null, page.now) / fadeFor);
    const picked = ease(shownFor("drawAndGuessPick", typeof mine === "number" ? `${turn.at} ${mine}` : null, page.now) / fadeFor);
    turn.answers.forEach((word, index) => {
        const box = padBoxes[index];
        const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        const [from, to] = [[mine, picked] as const, [chosen, 1] as const].map(([pick, share]) => (typeof pick === "number" && pick !== index ? mix(1, alphas.faded, share) : 1));
        context.globalAlpha = base * mix(from, to, shown);
        slate(context, box);
        drawText(context, fitText(context, word, box.width - padding * 2, sizes.title, 700), middle.x, middle.y, { size: sizes.title, weight: 700, align: "center" });
        context.globalAlpha = base * (1 - shown);
        if (reveal && mine === index) drawOutline(context, box, colours.accent);
        context.globalAlpha = base * shown;
        if (chosen === index) drawOutline(context, box, reveal ? colours.good : colours.accent);
        if (!reveal) return;
        const finds = Object.keys(reveal.picks).map(Number).filter((slot) => reveal.picks[slot] === index).sort((first, second) => (reveal.gains[second] ?? 0) - (reveal.gains[first] ?? 0));
        drawFinds(context, finds.map((slot) => ({ slot, text: reveal.gains[slot] ? `+${reveal.gains[slot]}` : undefined })), middle.x, findsTop, null, padWidth);
    });
    context.globalAlpha = base;
};

const drawWord = (context: Paint, view: DrawAndGuessView, { word }: ArtistSecret, you: number) => {
    const full = spotsIn(strokesOf(view.inks[you] ?? {})) >= mostInk;
    const box = wordBox;
    if (!drawSlate(context, box)) drawBoxes(context, [box], { fill: colours.popover });
    drawText(context, "Draw This", box.x + padding * 1.5, padTop + padHeight / 2, { size: sizes.body, weight: 700, colour: colours.textSoft });
    drawText(context, word, box.x + box.width / 2, padTop + padHeight / 2, { size: sizes.heading, weight: 700, align: "center" });
    drawText(context, full ? "Out of Chalk" : hand.down ? "Click to lift" : "Click to draw", box.x + box.width - padding * 1.5, padTop + padHeight / 2, { size: sizes.body, weight: 700, colour: hand.down && !full ? colours.textSoft : colours.text, align: "right" });
    slate(context, clearBox);
    drawText(context, "Clear", clearBox.x + clearBox.width / 2, padTop + padHeight / 2, { size: sizes.title, weight: 700, align: "center" });
};

export default {
    id: "drawAndGuess",
    title: "Draw and Guess",
    rules: ["Draw your word in chalk", "Guess the others' words fast"],
    blurb: "Say it in chalk and not in words",
    track: "mystery",
    mouse: "point",
    teamed: true,
    noticeTop: belowRound,
    luckySpots: () => [],

    start: (slots, random, goAt) => {
        return {
            random,
            slots,
            teams: teamsOf(shuffle(random, slots)),
            kinds: shuffle(random, Object.keys(wordsOf)),
            drawn: [],
            round: 0,
            turn: null,
            word: "",
            pens: {},
            guesses: [],
            reveal: null,
            endedAt: null,
            nextAt: goAt + firstAfter,
            points: zeros(slots),
            fastest: {},
        };
    },

    tick: (game, now, positions, lags, effects) => {
        const turn = game.turn;
        if (!turn || game.endedAt !== null) {
            if (game.round < game.teams.length && now >= game.nextAt - lead) startRound(game, now, effects);
            return;
        }
        for (const artist of turn.artists) {
            const pen = game.pens[artist];
            const position = positions[artist];
            if (!pen.down || !position || now - behindHost(lags, artist, grace) >= turn.until) continue;
            extend(pen.strokes.at(-1)!, onSheet(sheetOf(turn, artist), position));
            pen.down = spotsIn(pen.strokes) < mostInk;
        }
        const guessed = game.slots.every((slot) => !isHere(game, slot) || turn.artists.includes(slot) || game.guesses.some((guess) => guess.slot === slot));
        if (now >= turn.at && (guessed || !turn.artists.some((slot) => isHere(game, slot)) || now >= turn.until + grace)) settle(game, turn, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const turn = game.turn;
        if (!turn || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot)) return;
        const seen = Math.round(now - message.lag);
        if (seen < turn.at || seen >= turn.until) return;
        if (!turn.artists.includes(slot)) {
            const answer = padBoxes.findIndex((pad) => isIn(pad, message));
            if (answer < 0 || game.guesses.some((guess) => guess.slot === slot)) return;
            game.guesses.push({ slot, answer, seen });
            effects.push({ kind: "sound", name: "flip", slot });
            return;
        }
        const pen = game.pens[slot];
        const sheet = sheetOf(turn, slot);
        const press = pressOf(sheet, message, pen.down);
        if (!press || seen < pen.at + holdLeast || (press === "down" && spotsIn(pen.strokes) >= mostInk)) return;
        if (press === "clear") pen.strokes = [];
        else if (press === "down") pen.strokes.push([onSheet(sheet, message)]);
        else finish(pen.strokes.at(-1)!, onSheet(sheet, message));
        pen.down = press === "down";
        pen.at = seen;
        effects.push({ kind: "sound", name: press === "clear" ? "swish" : "tick", slot });
    },

    view: (game) => ({
        endsAt: game.turn && game.endedAt === null ? game.turn.until : game.nextAt,
        round: game.round,
        rounds: game.teams.length,
        turn: game.turn,
        inks: Object.fromEntries(Object.entries(game.pens).map(([slot, pen]) => [slot, inkOf(pen.strokes)])),
        guessed: game.guesses.map((guess) => guess.slot),
        reveal: game.reveal,
        endedAt: game.endedAt,
        points: game.points,
    }),

    secret: (game, slot): ArtistSecret | GuesserSecret => {
        const pen = game.pens[slot];
        return pen ? { word: game.word, down: pen.down, at: pen.at, strokes: pen.strokes.length } : { guess: game.guesses.find((guess) => guess.slot === slot)?.answer ?? null };
    },

    marks: allHidden,

    control: () => pointing,

    bot: (view, page) => {
        const { turn } = view;
        if (!turn || view.reveal || view.guessed.includes(page.slot) || page.now < turn.at + 500) return null;
        if (!turn.artists.includes(page.slot)) return botGuesser(view, page);
        return isArtist(page.secret) ? botArtist(sheetOf(turn, page.slot), page.secret, page.now) : null;
    },

    draw: (context, view, page) => {
        const { turn } = view;
        const { you } = page;
        const alone = view.turn ? view.turn.artists.length === 1 : Object.keys(view.points).length <= aloneUpTo;
        const sheets = sheetBoxes[alone ? 0 : 1];
        if (drawClass(context, sheets)) stirClass(context, page.now, alone, turn !== null && !view.reveal && page.now >= turn.at, view.endedAt, [padBoxes[0], clearBox, wordBox]);
        else {
            drawLayer(context, "drawAndGuess", alone ? "one" : "two", (layer) => paintClassroom(layer, sheets), 1.9);
            if (alone) drawClock(context, page.now);
        }
        drawRound(context, Math.max(view.round, 1), view.rounds);
        const artist = you !== undefined && turn?.artists.includes(you) && isArtist(page.secret) ? page.secret : null;
        if (turn) {
            const base = context.globalAlpha;
            const shown = base * Math.min(ease((page.now - turn.at) / fadeFor), view.endedAt === null || view.round === view.rounds ? 1 : ease((view.endedAt + revealFor - lead - page.now) / fadeFor));
            const told = toldOf(view, page);
            context.globalAlpha = shown;
            drawSheets(context, view, turn, page);
            context.globalAlpha = shown * (artist ? told : 1);
            if (context.globalAlpha) drawAnswers(context, view, turn, page);
            context.globalAlpha = shown * (1 - told);
            if (artist && told < 1) drawWord(context, view, artist, you!);
            if (told < 1) drawFinds(context, view.guessed.map((slot) => ({ slot })), boardWidth / 2, findsTop);
            context.globalAlpha = base;
        }
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you === undefined || !spot) return;
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
        if (turn && artist && !view.reveal && hand.down) drawProgressRing(context, spot.x, spot.y, pointerSize, (turn.until - page.now) / drawFor, colours.accent);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === game.teams.length && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Crystal Ball",
        lines: ["Knew it from the first squiggle", "Guessed it before the chalk was warm"],
        lowest: true,
        entries: game.slots.filter((slot) => game.fastest[slot] !== undefined).map((slot) => ({ slot, value: game.fastest[slot], text: durationText(game.fastest[slot]) })),
    }),
} satisfies MiniGame<DrawAndGuessGame, DrawAndGuessView>;

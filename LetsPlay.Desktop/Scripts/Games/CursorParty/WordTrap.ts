import type { Control, Effect, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import type { Shape } from "../Players.ts";
import { drawMarkers, drawShape } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { beam, block, crowd, disc, line, shape, stars, vignette, wash } from "../Scenery.ts";
import type { Box } from "../Theme.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawFinds, drawGlow, drawLayer, drawRound, drawShadows, drawText, ease, fadeFor, gap, pointerSize, radii, revealFor, ringGap, shownFor, sizes, strokes, terrain, textWidth } from "../Theme.ts";

export type Task = "see" | "says";

// One Round: A Shape With A Word In It, And Which One To Click
export interface Field {
    round: number;
    task: Task;
    shape: Shape;
    word: Shape;
    pads: Shape[];
    at: number;
    until: number;
}

// An Answer Waiting Until Its Place Is Sure
interface Claim {
    slot: number;
    seen: number;
    right: boolean;
}

export interface Find {
    slot: number;
    points: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export interface WordTrapGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    field: Field | null;

    // Who Answered This Round, Right Or Wrong
    found: number[];
    out: number[];
    claims: Claim[];
    finds: Find[];
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    fastest: SomeSlots;
}

export interface WordTrapView {
    endsAt: null;
    round: number;
    field: Field | null;
    found: number[];
    out: number[];
    finds: Find[];
    endedAt: number | null;
    points: BySlot;
}

export const rounds = 10;
export const shapes: Shape[] = ["circle", "square", "triangle", "star"];
export const names: { [shape: string]: string } = { circle: "Circle", square: "Square", triangle: "Triangle", star: "Star" };

// The Word Names Another Shape Most Rounds, The First Three Ask What You See
export const trapShare = 0.75;
export const seeFirst = 3;
export const roundFor = 5000;
export { revealFor };
export const placePoints = [3, 2, 1];

// Fields Announced Ahead, So Pages Show Them With The Host
export const lead = 150;
export const claimWindow = 150;

// The First Field Waits Until The Go Has Gone
export const firstAfter = 600;

// Four Answer Pads In A Row Under The Shape
const padWidth = 260;
const padHeight = 150;
const padGap = gap * 2;
const padsLeft = (boardWidth - 4 * padWidth - 3 * padGap) / 2;
export const padTop = 740;
export const padBoxes: Box[] = shapes.map((_, index) => ({ x: padsLeft + index * (padWidth + padGap), y: padTop, width: padWidth, height: padHeight, radius: radii.panel }));

const shapeY = 520;
const shapeSize = 140;
const iconSize = 26;
const pointer: Control = { mode: "point" };

export const answerOf = (field: Field): Shape => (field.task === "see" ? field.shape : field.word);

export const fieldOf = (random: Random, round: number, at: number): Field => {
    const shape = pick(random, shapes);
    const word = random() < trapShare ? pick(random, shapes.filter((other) => other !== shape)) : shape;
    const task = round <= seeFirst || random() < 0.5 ? "see" : "says";
    return { round, task, shape, word, pads: shuffle(random, shapes), at, until: at + roundFor };
};

// Made 150 Ms Before The Field Shows
const startRound = (game: WordTrapGame, effects: Effect[]) => {
    game.round += 1;
    const field = fieldOf(game.random, game.round, game.nextAt);
    game.field = field;
    game.found = [];
    game.out = [];
    game.claims = [];
    game.finds = [];
    game.endedAt = null;
    effects.push({ kind: "note", text: `Started Round ${game.round}, Click What ${field.task === "see" ? "You See" : "It Says"}, ${names[field.shape]} Reads ${names[field.word]}` });
};

// Earliest First, Each Place Final Once Nothing Earlier Can Arrive
const judge = (game: WordTrapGame, field: Field, now: number) => {
    game.claims.sort((first, second) => first.seen - second.seen);
    while (game.claims.length && now >= game.claims[0].seen + claimWindow) {
        const { slot, seen, right } = game.claims.shift()!;
        if (!right) continue;
        const time = Math.round(seen - field.at);
        game.fastest[slot] = Math.min(game.fastest[slot] ?? time, time);
        if (game.finds.length >= placePoints.length) continue;
        const points = placePoints[game.finds.length];
        game.finds.push({ slot, points });
        game.points[slot] += points;
    }
};

const screen = { x: 560, y: 338, width: 800, height: 372 };
const sign = { x: 480, y: 210, width: 960, height: 118 };
const stageY = 690;
const stageFoot = 906;

// A Heavy Curtain, Gathered By A Golden Rope
const curtain = (context: Paint, side: number) => {
    const at = (along: number) => (side < 0 ? along : boardWidth - along);
    const folds = 9;
    for (let fold = folds - 1; fold >= 0; fold--) {
        const [top, waist, foot] = [(fold + 1) * 46, (fold + 1) * 25, (fold + 1) * 36];
        context.fillStyle = fold % 2 ? "#4a2529" : "#5c2d31";
        context.beginPath();
        context.moveTo(at(-10), 0);
        context.lineTo(at(top), 0);
        context.quadraticCurveTo(at(top), 420, at(waist), 560);
        context.quadraticCurveTo(at(foot), 680, at(foot), stageY + 78);
        context.lineTo(at(-10), stageY + 78);
        context.fill();
        // Each Fold Catches Light Along Its Edge
        context.strokeStyle = alpha(terrain.tile, alphas.faded);
        context.lineWidth = strokes.ring;
        context.beginPath();
        context.moveTo(at(top - 14), 0);
        context.quadraticCurveTo(at(top - 14), 420, at(waist - 7), 560);
        context.quadraticCurveTo(at(foot - 10), 680, at(foot - 10), stageY + 70);
        context.stroke();
    }
    line(context, terrain.gold, 13, [
        [at(-6), 536],
        [at(120), 580],
        [at(238), 552],
    ]);
    line(context, terrain.gold, 9, [
        [at(222), 558],
        [at(236), 600],
        [at(230), 640],
    ]);
};

// The Stage: Curtains, Boards, Footlights, The Screen And The Crowd
const paintStage = (context: Paint) => {
    wash(context, ["#12131c", "#1f2233"], 0, 0, boardWidth, stageY);
    stars(context, 77, 420, 110, 1080, 560, 130);
    for (let post = 430; post < 1500; post += 118) block(context, alpha("#ffffff", 0.018), post, 0, 60, stageY, 0);

    // Boards Run Toward The Wall
    wash(context, ["#33291f", terrain.timber], 0, stageY, boardWidth, stageFoot - stageY);
    for (let board = -16; board <= 16; board++)
        line(context, terrain.shadow, strokes.thin, [
            [boardWidth / 2 + board * 66, stageY],
            [boardWidth / 2 + board * 108, stageFoot],
        ]);
    context.fillStyle = terrain.shadow;
    context.fillRect(0, stageY, boardWidth, 12);

    curtain(context, -1);
    curtain(context, 1);
    // The Valance In Swags, Gold Along Its Hem
    for (const [drop, colour] of [
        [8, terrain.gold],
        [0, "#55292d"],
    ] as const) {
        block(context, colour, 0, 0, boardWidth, 44, 0);
        context.beginPath();
        for (let swag = 0; swag < 8; swag++) {
            context.moveTo(swag * 240, 40);
            context.quadraticCurveTo(swag * 240 + 120, 118 + drop * 2, swag * 240 + 240, 40);
        }
        context.fill();
    }
    for (let swag = 0; swag <= 8; swag++) disc(context, terrain.gold, swag * 240, 46, 9, 13);

    // The Screen On Its Arm, Grilles Beside It
    for (const x of [screen.x - 96, screen.x + screen.width + 36]) {
        block(context, colours.chrome, x, screen.y + 20, 60, 270, 12);
        for (let hole = 0; hole < 33; hole++) disc(context, colours.lifted, x + 14 + (hole % 3) * 16, screen.y + 42 + Math.floor(hole / 3) * 23, 5);
    }
    drawShadows(context, [{ ...screen, radius: 26 }], { drop: 10, blur: 40, alpha: 0.5 });
    block(context, terrain.slate, screen.x, screen.y, screen.width, screen.height, 26);
    block(context, colours.chrome, screen.x + 4, screen.y + 4, screen.width - 8, screen.height - 8, 23);
    wash(context, ["#1a1d27", "#12141b"], screen.x + 18, screen.y + 16, screen.width - 36, screen.height - 32);
    context.fillStyle = alpha("#ffffff", 0.02);
    for (let row = screen.y + 18; row < screen.y + screen.height - 18; row += 6) context.fillRect(screen.x + 18, row, screen.width - 36, 2);

    // The Edge Of The Stage, Its Footlights, Then The Crowd
    block(context, terrain.trunk, 0, stageFoot - 8, boardWidth, 12, 0);
    wash(context, ["#1b1a20", "#0f0f13"], 0, stageFoot + 4, boardWidth, boardHeight - stageFoot);
    for (let x = 60; x < boardWidth; x += 120) {
        disc(context, alpha(colours.warning, alphas.tint), x, stageFoot - 8, 26, 12);
        disc(context, colours.warning, x, stageFoot - 6, 9, 5);
    }
    crowd(context, 15, -20, 962, boardWidth + 40, 3, 34);
    vignette(context, 0.42);
};

// Two Spots Sway Over The Stage
const drawSpots = (context: Paint, now: number) => {
    for (const side of [-1, 1]) {
        const from = boardWidth / 2 + side * 700;
        const to = boardWidth / 2 + side * 220 + Math.sin(now / 2600 + side) * 190;
        beam(context, terrain.cap, 0.16, [from, 40], [to, stageFoot - 40], 18, 330);
        disc(context, alpha(terrain.cap, 0.05), to, stageFoot - 70, 190, 44);
    }
};

// An Eye For See, A Speech Bubble For Says
const drawTaskIcon = (context: Paint, task: Task, x: number, y: number) => {
    context.fillStyle = colours.chrome;
    context.beginPath();
    if (task === "see") {
        context.moveTo(x - 30, y);
        context.quadraticCurveTo(x, y - 38, x + 30, y);
        context.quadraticCurveTo(x, y + 38, x - 30, y);
        context.fill();
        disc(context, colours.accent, x, y, 13);
        disc(context, colours.chrome, x, y, 7);
        return;
    }
    context.roundRect(x - 29, y - 25, 58, 40, 12);
    context.moveTo(x - 16, y + 12);
    context.lineTo(x - 18, y + 29);
    context.lineTo(x + 4, y + 12);
    context.fill();
    for (const along of [-14, 0, 14]) disc(context, colours.accent, x + along, y - 5, 4.5);
};

// The Task On A Sign, Its Last Word Lit
const drawTask = (context: Paint, task: Task, age: number, now: number) => {
    const base = context.globalAlpha;
    drawShadows(context, [{ ...sign, radius: radii.panel }]);
    block(context, terrain.gold, sign.x, sign.y, sign.width, sign.height, radii.panel);
    block(context, colours.chrome, sign.x + 5, sign.y + 5, sign.width - 10, sign.height - 10, radii.panel - 4);
    const across = 24;
    for (let bulb = 0; bulb <= across; bulb++) {
        for (const [index, y] of [sign.y + 15, sign.y + sign.height - 15].entries()) {
            const lit = (bulb + index + Math.floor(now / 260)) % 3 === 0;
            disc(context, alpha(colours.warning, lit ? 0.95 : 0.3), sign.x + 20 + (bulb * (sign.width - 40)) / across, y, lit ? 4.5 : 3.5);
        }
    }
    const [start, key] = task === "see" ? ["Click what you", "see"] : ["Click what it", "says"];
    const style = { size: 64, weight: 700 };
    const [startWide, keyWide] = [textWidth(context, start, style.size, style.weight), textWidth(context, key, style.size, style.weight)];
    const keyBox = { width: keyWide + 130, height: 78 };
    const left = boardWidth / 2 - (startWide + 22 + keyBox.width) / 2;
    const middle = sign.y + sign.height / 2;
    drawText(context, start, left, middle, style);
    const centre = left + startWide + 22 + keyBox.width / 2;
    context.save();
    context.translate(centre, middle);
    // It Pops Up As The Field Shows
    const size = 1 + 0.16 * (1 - ease(age / (fadeFor * 2)));
    context.scale(size, size);
    drawGlow(context, 0, 0, keyBox.width * 0.6, colours.accent);
    block(context, colours.accent, -keyBox.width / 2, -keyBox.height / 2, keyBox.width, keyBox.height, radii.pill);
    drawTaskIcon(context, task, -keyBox.width / 2 + 50, 0);
    drawText(context, key, -keyBox.width / 2 + 94, 1, { ...style, colour: colours.chrome });
    context.restore();
    context.globalAlpha = base;
};

// Four Buzzers Alike, So Only Reading Tells Them Apart
const drawBuzzers = (context: Paint, pads: readonly Shape[]) => {
    for (const pad of padBoxes) disc(context, alpha("#ffffff", 0.06), pad.x + pad.width / 2, pad.y + pad.height + 4, pad.width * 0.62, 26);
    drawShadows(context, padBoxes, { drop: 8, blur: 26, alpha: 0.5 });
    pads.forEach((answer, index) => {
        const pad = padBoxes[index];
        block(context, colours.chrome, pad.x, pad.y, pad.width, pad.height, pad.radius);
        block(context, colours.textFaint, pad.x + 4, pad.y + 4, pad.width - 8, pad.height - 20, pad.radius - 3);
        block(context, colours.surface, pad.x + 7, pad.y + 7, pad.width - 14, pad.height - 26, pad.radius - 5);
        block(context, colours.line, pad.x + 7, pad.y + 7, pad.width - 14, 52, pad.radius - 5);
        drawShape(context, answer, pad.x + pad.width / 2, pad.y + 50, iconSize, colours.text);
        drawText(context, names[answer], pad.x + pad.width / 2, pad.y + 105, { size: sizes.body, weight: 700, align: "center" });
    });
};

// Paper Flutters Down At The Reveal, Where Someone Was Right
const confettiRandom = seeded(91);
const confetti = Array.from({ length: 70 }, () => ({ x: between(confettiRandom, 300, 1620), drop: between(confettiRandom, 0, 340), pace: between(confettiRandom, 260, 480), turn: confettiRandom() * 6, colour: pick(confettiRandom, [terrain.gold, terrain.bloom, terrain.glaze, terrain.sail, terrain.leaf]) }));
const drawConfetti = (context: Paint, age: number) => {
    for (const paper of confetti) {
        const y = 60 - paper.drop + (paper.pace * age) / 1000 + (age / 1000) ** 2 * 120;
        if (y < 40) continue;
        const turn = paper.turn + age / 260;
        const x = paper.x + Math.sin(turn) * 22;
        const [alongX, alongY, flat] = [Math.cos(turn) * 7, Math.sin(turn) * 7, Math.sin(turn * 1.7)];
        shape(context, paper.colour, [
            [x - alongX, y - alongY],
            [x - alongY * flat, y + alongX * flat],
            [x + alongX, y + alongY],
            [x + alongY * flat, y - alongX * flat],
        ]);
    }
};

const drawField = (context: Paint, view: WordTrapView, field: Field, now: number, you: number | undefined) => {
    // Fades In As It Shows, Out Before The Next
    const fade = Math.min(ease((now - field.at) / fadeFor), view.endedAt === null ? 1 : ease((view.endedAt + revealFor - lead - now) / fadeFor));
    if (fade <= 0) return;
    const settled = view.endedAt === null ? 0 : ease((now - view.endedAt) / fadeFor);
    context.globalAlpha = fade;
    if (view.endedAt !== null && view.finds.length) drawConfetti(context, now - view.endedAt);
    drawTask(context, field.task, now - field.at, now);
    // One Grey Shape, Its Word Placed To Sit Inside
    drawShape(context, field.shape, boardWidth / 2, shapeY, shapeSize, terrain.crag);
    const wordY = shapeY + (field.shape === "triangle" ? shapeSize * 0.35 : field.shape === "star" ? -shapeSize * 0.06 : 0);
    drawText(context, names[field.word], boardWidth / 2, wordY, { size: sizes.heading, weight: 700, align: "center" });
    // Pads Dim For You Once A Wrong One Locked You Out
    const locked = you !== undefined && view.out.includes(you);
    context.globalAlpha = fade * (locked ? alphas.faded : 1);
    drawBuzzers(context, field.pads);
    // Your Right Pad Rings Green At Once, For Everyone At The Reveal
    const right = padBoxes[field.pads.indexOf(answerOf(field))];
    const mine = you !== undefined && view.found.includes(you);
    const found = ease(shownFor("wordTrap", mine ? field.round : null, now) / fadeFor);
    context.globalAlpha = fade * (mine ? found : settled);
    drawGlow(context, right.x + right.width / 2, right.y + right.height / 2, 270, colours.good);
    context.beginPath();
    context.roundRect(right.x - ringGap, right.y - ringGap, right.width + ringGap * 2, right.height + ringGap * 2, right.radius + ringGap);
    context.lineWidth = strokes.ring;
    context.strokeStyle = colours.good;
    context.stroke();
    // Who Found It In Order, Under The Ring
    context.globalAlpha = fade * settled;
    if (settled > 0)
        drawFinds(
            context,
            view.finds.map((find) => ({ slot: find.slot, text: `+${find.points}` })),
            right.x + right.width / 2,
            right.y + right.height + ringGap + gap,
        );
    context.globalAlpha = 1;
};

export default {
    id: "wordTrap",
    title: "Word Trap",
    rule: "Click what you see or what it says, the first three score",
    blurb: "Don't fall for the word",
    track: "think",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        round: 0,
        field: null,
        found: [],
        out: [],
        claims: [],
        finds: [],
        endedAt: null,
        nextAt: goAt + firstAfter,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        fastest: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const field = game.field;
        if (!field || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        judge(game, field, now);
        // After 3 Right, Everyone Present Answered And Judged, Or 5 S
        const everyone = !game.claims.length && game.slots.every((slot) => game.away?.has(slot) || game.found.includes(slot) || game.out.includes(slot));
        if (game.finds.length < placePoints.length && !everyone && now < field.until + claimWindow) return;
        game.endedAt = Math.round(now);
        game.nextAt = game.endedAt + revealFor;
    },

    click: (game, slot, message, now, effects) => {
        const field = game.field;
        if (!field || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.found.includes(slot) || game.out.includes(slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - message.lag;
        if (seen < field.at || seen >= field.until) return;
        const index = padBoxes.findIndex((pad) => message.x >= pad.x && message.x <= pad.x + pad.width && message.y >= pad.y && message.y <= pad.y + pad.height);
        if (index < 0) return;
        // One Answer A Round, A Wrong One Locks You Out
        const right = field.pads[index] === answerOf(field);
        (right ? game.found : game.out).push(slot);
        game.claims.push({ slot, seen, right });
        effects.push({ kind: "sound", name: right ? "hit" : "miss", slot });
    },

    // Each Field Shows Only From Its Announcement, 150 Ms Ahead
    view: (game) => ({
        endsAt: null,
        round: game.round,
        field: game.field,
        found: game.found,
        out: game.out,
        finds: game.finds,
        endedAt: game.endedAt,
        points: game.points,
    }),

    // Nobody Follows A Rival To The Answer
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Answers After A Pause, Slower On Traps, Sometimes Fooled
    bot: (view, page) => {
        const field = view.field;
        if (!field || view.endedAt !== null || view.found.includes(page.slot) || view.out.includes(page.slot) || page.now < field.at) return null;
        const trap = field.shape !== field.word;
        if (page.now < field.at + 900 + page.luck(`late ${field.round}`) * 1800 + (trap ? 500 : 0)) return null;
        const fooled = page.luck(`fooled ${field.round}`) < (trap ? 0.3 : 0.1);
        const answer = fooled ? (field.task === "see" ? field.word : field.shape) : answerOf(field);
        const pad = padBoxes[field.pads.indexOf(answer)];
        return { x: pad.x + pad.width * (0.25 + page.luck(`x ${field.round}`) * 0.5), y: pad.y + pad.height * (0.25 + page.luck(`y ${field.round}`) * 0.5), click: true };
    },

    draw: (context, view, page) => {
        drawLayer(context, "wordTrap", "stage", paintStage);
        drawSpots(context, page.now);
        drawRound(context, Math.max(view.round, 1), rounds);
        const you = page.you;
        if (view.field) drawField(context, view, view.field, page.now, you);
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you === undefined || !spot) return;
        // Every Pointer Hidden, Yours Drawn Here, Faded Once Locked Out
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize, alpha: view.endedAt === null && view.out.includes(you) ? alphas.faded : 1 }]);
    },

    outs: (view) => view.out,

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Quick Wit",
        lines: ["Read it right, first", "The word never fooled them"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const fastest = game.fastest[slot];
            return fastest === undefined ? [] : [{ slot, value: fastest, text: `${fastest}ms` }];
        }),
    }),
} satisfies MiniGame<WordTrapGame, WordTrapView>;

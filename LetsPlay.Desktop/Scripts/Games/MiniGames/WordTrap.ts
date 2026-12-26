import type { Effect, MiniGame, MiniGameState, Random, BySlot, SomeSlots } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { isIn } from "../Geometry.ts";
import type { Shape } from "../Players.ts";
import { drawIcon } from "../Icons.ts";
import { drawMarkers, drawShape } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { beam, block, crowd, disc, line, stars, vignette, wash } from "../Scenery.ts";
import type { Box } from "../Theme.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawFinds, drawGlow, drawLayer, drawRound, drawShadows, drawText, ease, fadeFor, gap, glideOf, pointerSize, radii, revealFor, ringGap, shownFor, sizes, strokes, terrain, textWidth, depths, drawOutline } from "../Theme.ts";
import { firstAfter, lead, zeros, allHidden, placePoints } from "../Rounds.ts";
import { slipAt } from "../Toon.ts";
import { drawStudio, stirStudio } from "../Toy/Places/WordTrap.ts";

type Task = "see" | "says";

export interface Field {
    round: number;
    task: Task;
    shape: Shape;
    word: Shape;
    pads: Shape[];
    at: number;
    until: number;
}

interface Claim {
    slot: number;
    seen: number;
    right: boolean;
}

interface Find {
    slot: number;
    points: number;
}

export interface WordTrapGame extends MiniGameState {
    random: Random;
    goAt: number;
    round: number;
    field: Field | null;
    found: number[];
    out: number[];
    claims: Claim[];
    finds: Find[];
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    fastest: SomeSlots;
}

interface WordTrapView {
    endsAt: null;
    round: number;
    field: Field | null;
    found: number[];
    out: number[];
    finds: Find[];
    endedAt: number | null;
    points: BySlot;
}

export const rounds = 14;
export const shapes: Shape[] = ["circle", "square", "triangle", "star", "diamond", "hexagon", "heart", "plus"];
const padCount = 4;
const names: { [shape: string]: string } = { circle: "Circle", square: "Square", triangle: "Triangle", star: "Star", diamond: "Diamond", hexagon: "Hexagon", heart: "Heart", plus: "Plus" };

const trapShare = 0.75;
export const seeFirst = 3;
export const roundFor = 5000;

export const claimWindow = 150;

const padWidth = 260;
const padHeight = 150;
const padGap = gap * 2;
const padsLeft = (boardWidth - padCount * padWidth - (padCount - 1) * padGap) / 2;
const padTop = 740;
export const padBoxes: Box[] = Array.from({ length: padCount }, (_, index) => ({ x: padsLeft + index * (padWidth + padGap), y: padTop, width: padWidth, height: padHeight, radius: radii.panel }));

const shapeY = 520;
const shapeSize = 140;
const iconSize = 26;
export const answerOf = (field: Field): Shape => (field.task === "see" ? field.shape : field.word);

export const fieldOf = (random: Random, round: number, at: number, before?: Shape): Field => {
    const shape = pick(random, shapes.filter((other) => other !== before));
    const word = random() < trapShare ? pick(random, shapes.filter((other) => other !== shape)) : shape;
    const task = round <= seeFirst || random() < 0.5 ? "see" : "says";
    const pads = [...new Set([shape, word, ...shuffle(random, shapes)])].slice(0, padCount);
    return { round, task, shape, word, pads: shuffle(random, pads), at, until: at + roundFor };
};

const startRound = (game: WordTrapGame, effects: Effect[]) => {
    game.round += 1;
    const field = fieldOf(game.random, game.round, game.nextAt, game.field?.shape);
    game.field = field;
    game.found = [];
    game.out = [];
    game.claims = [];
    game.finds = [];
    game.endedAt = null;
    effects.push({ kind: "note", text: `Started Round ${game.round}, Click What ${field.task === "see" ? "You See" : "It Says"}, ${names[field.shape]} Reads ${names[field.word]}` });
};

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

const paintStage = (context: Paint) => {
    wash(context, ["#12131c", "#1f2233"], 0, 0, boardWidth, stageY);
    stars(context, 77, 420, 110, 1080, 560, 130);
    for (let post = 430; post < 1500; post += 118) block(context, alpha("#ffffff", 0.018), post, 0, 60, stageY, 0);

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

    for (const x of [screen.x - 96, screen.x + screen.width + 36]) {
        block(context, colours.chrome, x, screen.y + 20, 60, 270, 12);
        for (let hole = 0; hole < 33; hole++) disc(context, colours.lifted, x + 14 + (hole % 3) * 16, screen.y + 42 + Math.floor(hole / 3) * 23, 5);
    }
    drawShadows(context, [{ ...screen, radius: 26 }], depths.panel);
    block(context, terrain.slate, screen.x, screen.y, screen.width, screen.height, 26);
    block(context, colours.chrome, screen.x + 4, screen.y + 4, screen.width - 8, screen.height - 8, 23);
    wash(context, ["#1a1d27", "#12141b"], screen.x + 18, screen.y + 16, screen.width - 36, screen.height - 32, 14);
    context.fillStyle = alpha("#ffffff", 0.02);
    for (let row = screen.y + 18; row < screen.y + screen.height - 18; row += 6) context.fillRect(screen.x + 18, row, screen.width - 36, 2);

    block(context, terrain.trunk, 0, stageFoot - 8, boardWidth, 12, 0);
    wash(context, ["#1b1a20", "#0f0f13"], 0, stageFoot + 4, boardWidth, boardHeight - stageFoot);
    for (let x = 60; x < boardWidth; x += 120) {
        disc(context, alpha(colours.warning, alphas.tint), x, stageFoot - 8, 26, 12);
        disc(context, colours.warning, x, stageFoot - 6, 9, 5);
    }
    crowd(context, 15, -20, 962, boardWidth + 40, 3, 34);
    vignette(context, 0.42);
};

const drawSpots = (context: Paint, now: number, isBuilt: boolean) => {
    for (const side of [-1, 1]) {
        const from = boardWidth / 2 + side * 700;
        const to = boardWidth / 2 + side * 220 + Math.sin(now / 2600 + side) * 190;
        beam(context, terrain.cap, 0.16, isBuilt ? [from + (side < 0 ? -18 : 32), 122] : [from, 40], [to, stageFoot - 40], isBuilt ? 40 : 18, 330);
        if (!isBuilt) disc(context, alpha(terrain.cap, 0.05), to, stageFoot - 70, 190, 44);
    }
};

const drawSign = (context: Paint, now: number) => {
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
};

const drawTask = (context: Paint, task: Task, age: number) => {
    const base = context.globalAlpha;
    const [start, icon, key] = task === "see" ? (["Click what you", "eye", "See"] as const) : (["Click what it", "says", "Says"] as const);
    const style = { size: sizes.display, weight: 700 };
    const [startWide, keyWide] = [textWidth(context, start, style.size, style.weight), textWidth(context, key, style.size, style.weight)];
    const keyBox = { width: keyWide + 126, height: 74 };
    const left = boardWidth / 2 - (startWide + 22 + keyBox.width) / 2;
    const middle = sign.y + sign.height / 2;
    drawText(context, start, left, middle, style);
    const centre = left + startWide + 22 + keyBox.width / 2;
    context.save();
    context.translate(centre, middle);
    const size = 1 + 0.16 * (1 - ease(age / (fadeFor * 2)));
    context.scale(size, size);
    drawGlow(context, 0, 0, keyBox.width * 0.6, colours.accent);
    block(context, colours.accent, -keyBox.width / 2, -keyBox.height / 2, keyBox.width, keyBox.height, radii.pill);
    drawIcon(context, icon, -keyBox.width / 2 + 56, 0, 30, colours.chrome);
    drawText(context, key, -keyBox.width / 2 + 98, 0, { ...style, colour: colours.chrome });
    context.restore();
    context.globalAlpha = base;
};

const drawBuzzers = (context: Paint, pads: readonly Shape[]) => {
    for (const pad of padBoxes) disc(context, alpha("#ffffff", 0.06), pad.x + pad.width / 2, pad.y + pad.height + 4, pad.width * 0.62, 26);
    drawShadows(context, padBoxes, depths.panel);
    pads.forEach((answer, index) => {
        const pad = padBoxes[index];
        block(context, colours.chrome, pad.x, pad.y, pad.width, pad.height, pad.radius);
        block(context, colours.textFaint, pad.x + 4, pad.y + 4, pad.width - 8, pad.height - 20, pad.radius - 3);
        block(context, colours.surface, pad.x + 7, pad.y + 7, pad.width - 14, pad.height - 26, pad.radius - 5);
        drawShape(context, answer, pad.x + pad.width / 2, pad.y + 50, iconSize, colours.text);
        drawText(context, names[answer], pad.x + pad.width / 2, pad.y + 105, { size: sizes.body, weight: 700, align: "center" });
    });
};

const confettiRandom = seeded(91);
const confetti = Array.from({ length: 70 }, () => ({ x: between(confettiRandom, 300, 1620), drop: between(confettiRandom, 0, 340), pace: between(confettiRandom, 260, 480), turn: confettiRandom() * 6, colour: pick(confettiRandom, [terrain.gold, terrain.bloom, terrain.glaze, terrain.sail, terrain.leaf]) }));
const drawConfetti = (context: Paint, age: number) => {
    for (const paper of confetti) {
        const y = 60 - paper.drop + (paper.pace * age) / 1000 + (age / 1000) ** 2 * 120;
        if (y < 40) continue;
        const turn = paper.turn + age / 260;
        const x = paper.x + Math.sin(turn) * 22;
        slipAt(context, paper.colour, x, y, 0.64, turn * 1.7, turn);
    }
};

const drawField = (context: Paint, view: WordTrapView, field: Field, now: number, you: number | undefined, isBuilt: boolean) => {
    const fade = Math.min(ease((now - field.at) / fadeFor), view.endedAt === null || view.round === rounds ? 1 : ease((view.endedAt + revealFor - lead - now) / fadeFor));
    const settled = view.endedAt === null ? 0 : ease((now - view.endedAt) / fadeFor);
    context.globalAlpha = fade;
    if (view.endedAt !== null && view.finds.length) drawConfetti(context, now - view.endedAt);
    if (!isBuilt) drawSign(context, now);
    drawTask(context, field.task, now - field.at);
    drawShape(context, field.shape, boardWidth / 2, shapeY, shapeSize, terrain.crag);
    const wordY = shapeY + (field.shape === "triangle" ? shapeSize * 0.35 : field.shape === "star" ? -shapeSize * 0.06 : field.shape === "heart" ? -shapeSize * 0.16 : 0);
    drawText(context, names[field.word], boardWidth / 2, wordY, { size: sizes.heading, weight: 700, align: "center" });
    const locked = glideOf("dull pads", you !== undefined && view.out.includes(you), now);
    context.globalAlpha = fade * (1 - (1 - alphas.faded) * locked);
    drawBuzzers(context, field.pads);
    const right = padBoxes[field.pads.indexOf(answerOf(field))];
    const mine = you !== undefined && view.found.includes(you);
    const found = ease(shownFor("wordTrap", mine ? field.round : null, now) / fadeFor);
    context.globalAlpha = fade * (mine ? found : settled);
    drawGlow(context, right.x + right.width / 2, right.y + right.height / 2, 210, colours.good);
    drawOutline(context, right, colours.good);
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
    rules: ["Click what you see or what it says", "The first three score"],
    blurb: "Don't fall for the word",
    track: "mystery",
    mouse: "point",
    air: "notes",
    noticeTop: belowRound,
    luckySpots: () => [[430, 440], [130, 640], [1475, 480], [1790, 200], [1790, 480]].map(([x, y]) => ({ x, y })),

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
        points: zeros(slots),
        fastest: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const field = game.field;
        if (!field || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        judge(game, field, now);
        const everyone = !game.claims.length && game.slots.every((slot) => game.away?.has(slot) || game.found.includes(slot) || game.out.includes(slot));
        if (game.finds.length < placePoints.length && !everyone && now < field.until + claimWindow) return;
        game.endedAt = Math.round(now);
        game.nextAt = game.endedAt + revealFor;
    },

    click: (game, slot, message, now, effects) => {
        const field = game.field;
        if (!field || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.found.includes(slot) || game.out.includes(slot)) return;
        const seen = now - message.lag;
        if (seen < field.at || seen >= field.until) return;
        const index = padBoxes.findIndex((pad) => isIn(pad, message));
        if (index < 0) return;
        const right = field.pads[index] === answerOf(field);
        (right ? game.found : game.out).push(slot);
        game.claims.push({ slot, seen, right });
        effects.push({ kind: "sound", name: right ? "hit" : "miss", slot });
    },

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

    marks: allHidden,

    control: () => pointing,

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
        const isBuilt = drawStudio(context);
        if (!isBuilt) drawLayer(context, "wordTrap", "stage", paintStage, 2.5);
        else stirStudio(context, page.now, view.endedAt !== null && view.finds.length ? page.now - view.endedAt : null);
        drawSpots(context, page.now, isBuilt);
        drawRound(context, Math.max(view.round, 1), rounds);
        const you = page.you;
        if (view.field) drawField(context, view, view.field, page.now, you, isBuilt);
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you === undefined || !spot) return;
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize, alpha: 1 - (1 - alphas.faded) * glideOf("trapped", view.endedAt === null && view.out.includes(you), page.now) }]);
    },

    outs: (view) => view.out,

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Quick Wit",
        lines: ["Read it right and first", "The word never fooled them"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const fastest = game.fastest[slot];
            return fastest === undefined ? [] : [{ slot, value: fastest, text: `${fastest}ms` }];
        }),
    }),
} satisfies MiniGame<WordTrapGame, WordTrapView>;

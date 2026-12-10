import type { Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random, Wall } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between, pick } from "../Random.ts";
import { runnerRadius, runnerSpeed } from "../Runner.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawPop, ease, gap, hudHeight, strokes, terrain } from "../Theme.ts";

// A Gate Or Tree Reaches The Line At Its Time
export interface Gate {
    at: number;
    x: number;
    gap: number;
}

export interface Tree {
    at: number;
    x: number;
}

// The Whole Course From The Seed, In The View Once
export interface Course {
    gates: Gate[];
    trees: Tree[];
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export interface SlalomGame extends MiniGameState {
    goAt: number;
    endsAt: number;
    starts: { [slot: number]: Point };
    course: Course;

    // The Next Gate And Tree Each Runner Is Judged At
    nextGate: BySlot;
    nextTree: BySlot;

    // A Letter A Gate: 1 Through, 0 Missed, - Unjudged
    runs: { [slot: number]: string };
    points: BySlot;
    streak: BySlot;
    best: BySlot;
    stunnedAt: SomeSlots;
}

export interface SlalomView {
    endsAt: number;
    goAt: number;
    starts: { [slot: number]: Point };
    walls: Wall[];
    course: Course;
    points: BySlot;
    runs: { [slot: number]: string };
}

export const length = 45000;

// Runners Slide Along One Line, Walls Above And Below It
export const lineY = 900;
export const walls: Wall[] = [
    { x: 0, y: hudHeight, width: boardWidth, height: 882 - hudHeight },
    { x: 0, y: 918, width: boardWidth, height: boardHeight - 918 },
];
export const startsFrom = 480;
export const startsTo = 1440;

// First At 2.5 S, Then 1500 To 1000 Ms Apart
export const firstGate = 2500;
export const slowestGap = 1500;
export const quickestGap = 1000;
export const endRoom = 500;

// Gaps Narrow From 340 To 220 Px
export const widest = 340;
export const narrowest = 220;

// Moves 120 Px Least, 55% Of A Runner's Reach Most
export const firstCentre = 960;
export const leastMove = 120;
export const reachShare = 0.55;
export const courseLeft = 300;
export const courseRight = 1620;

// One Tree 60%, Two 20%, 150 Px Off The Line
export const oneTree = 0.6;
export const twoTrees = 0.2;
export const treeLeft = 140;
export const treeRight = 1780;
export const treeClear = 150;
export const treeTries = 20;
export const trunk = 44;
export const stunFor = 700;

// The Longest A Runner's Lag Holds Back Their Judging
export const lagMost = 100;

// Shown From 4 S Away, Fading In, Sliding Off After
export const seenFor = 4000;
export const fadeInFor = 300;
export const passedFor = 250;
const horizon = 190;
const stripeEvery = 400;

// Pines Line The Slope Beyond The Course, One Per Side
const pineEvery = 260;
const poleHeight = 110;
const flagSize = 28;
const bandHeight = 12;

// The Perspective Every Page Uses
export const projected = (x: number, secondsAway: number): Point & { scale: number } => {
    const scale = 1 / (1 + 1.7 * secondsAway);
    return { x: boardWidth / 2 + (x - boardWidth / 2) * scale, y: horizon + (lineY - horizon) * scale, scale };
};

export const startsOf = (slots: number[]): { [slot: number]: Point } =>
    Object.fromEntries(slots.map((slot, place) => [slot, { x: slots.length > 1 ? Math.round(startsFrom + ((startsTo - startsFrom) * place) / (slots.length - 1)) : boardWidth / 2, y: lineY }]));

// The Straight Line Between Two Gates' Centres At A Moment
export const lineAt = (from: Gate, to: Gate, at: number): number => from.x + ((to.x - from.x) * (at - from.at)) / (to.at - from.at);

export const courseOf = (random: Random, goAt: number): Course => {
    const count = Math.floor((length - endRoom - firstGate) / ((slowestGap + quickestGap) / 2)) + 1;
    const gates: Gate[] = [];
    let at = goAt + firstGate;
    let x = firstCentre;
    for (let index = 0; index < count; index++) {
        if (index > 0) {
            const apart = slowestGap - ((slowestGap - quickestGap) * (index - 1)) / (count - 2);
            const most = (reachShare * runnerSpeed * apart) / 1000;
            const side = pick(
                random,
                [-1, 1].filter((each) => x + each * leastMove >= courseLeft && x + each * leastMove <= courseRight),
            );
            const room = side < 0 ? x - courseLeft : courseRight - x;
            x += side * Math.max(leastMove, Math.floor(between(random, leastMove, Math.min(most, room))));
            at += apart;
        }
        gates.push({ at: Math.round(at), x, gap: Math.round(widest - ((widest - narrowest) * index) / (count - 1)) });
    }
    const trees: Tree[] = [];
    for (const [index, from] of gates.slice(0, -1).entries()) {
        const to = gates[index + 1];
        const roll = random();
        const shares = roll < oneTree ? [1 / 2] : roll < oneTree + twoTrees ? [1 / 3, 2 / 3] : [];
        for (const share of shares) {
            const treeAt = Math.round(from.at + (to.at - from.at) * share);
            for (let attempt = 0; attempt < treeTries; attempt++) {
                const treeX = Math.round(between(random, treeLeft, treeRight));
                if (Math.abs(treeX - lineAt(from, to, treeAt)) < treeClear) continue;
                trees.push({ at: treeAt, x: treeX });
                break;
            }
        }
    }
    return { gates, trees };
};

// Their Report Arrives Their Lag Beyond The Host's
const delayOf = (lags: Lags, slot: number) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), lagMost);

const judgeGates = (game: SlalomGame, slot: number, position: Point | undefined, delay: number, now: number, effects: Effect[]) => {
    for (let gate = game.course.gates[game.nextGate[slot]]; gate && now >= gate.at + delay; gate = game.course.gates[game.nextGate[slot]]) {
        game.nextGate[slot] += 1;
        if (!position) {
            game.runs[slot] += "-";
            continue;
        }
        const through = Math.abs(position.x - gate.x) <= gate.gap / 2;
        game.runs[slot] += through ? "1" : "0";
        game.points[slot] += through ? 1 : 0;
        game.streak[slot] = through ? game.streak[slot] + 1 : 0;
        game.best[slot] = Math.max(game.best[slot], game.streak[slot]);
        effects.push({ kind: "sound", name: through ? "coin" : "miss", slot });
    }
};

const judgeTrees = (game: SlalomGame, slot: number, position: Point | undefined, delay: number, now: number, effects: Effect[]) => {
    for (let tree = game.course.trees[game.nextTree[slot]]; tree && now >= tree.at + delay; tree = game.course.trees[game.nextTree[slot]]) {
        game.nextTree[slot] += 1;
        if (!position || Math.abs(position.x - tree.x) >= trunk + runnerRadius) continue;
        const at = Math.round(now);
        game.stunnedAt[slot] = at;
        effects.push({ kind: "stun", slot, until: at + stunFor }, { kind: "sound", name: "bump", slot });
    }
};

// How Far Off A Thing Is, And Whether It Shows
const awayOf = (at: number, time: number) => (at - time) / 1000;
const inSight = (at: number, time: number) => at - time <= seenFor && time - at < passedFor;
const fadeOf = (at: number, time: number) => ease((seenFor - (at - time)) / fadeInFor);

// A Pine's Place Beside The Slope, Same On Every Page
const pineOf = (index: number, side: number) => {
    const spread = (Math.sin(index * 12.9898 + side * 78.233) * 43758.5453) % 1;
    return { x: side < 0 ? -40 - Math.abs(spread) * 420 : boardWidth + 40 + Math.abs(spread) * 420, size: 0.8 + Math.abs(spread) * 0.5 };
};

// Pine: Dark Trunk, Two Triangles, Snow On Top, Soft Shadow
const drawPine = (context: CanvasRenderingContext2D, foot: Point, scale: number, colour: string) => {
    context.beginPath();
    context.ellipse(foot.x, foot.y, trunk * scale, 12 * scale, 0, 0, Math.PI * 2);
    context.fillStyle = alpha(colours.chrome, alphas.faded);
    context.fill();
    context.fillStyle = terrain.trunk;
    context.fillRect(foot.x - 7 * scale, foot.y - 30 * scale, 14 * scale, 30 * scale);
    context.fillStyle = colour;
    context.beginPath();
    for (const [base, width, height] of [
        [24, 96, 80],
        [70, 72, 70],
    ]) {
        context.moveTo(foot.x - (width / 2) * scale, foot.y - base * scale);
        context.lineTo(foot.x, foot.y - (base + height) * scale);
        context.lineTo(foot.x + (width / 2) * scale, foot.y - base * scale);
        context.closePath();
    }
    context.fill();
    context.fillStyle = colours.textSoft;
    context.beginPath();
    context.moveTo(foot.x, foot.y - 140 * scale);
    context.lineTo(foot.x + 14 * scale, foot.y - 116 * scale);
    context.lineTo(foot.x - 14 * scale, foot.y - 116 * scale);
    context.closePath();
    context.fill();
};

// The Sky, Snowy Mountains, The Slope Rushing Toward You
const drawScenery = (context: CanvasRenderingContext2D, time: number, goAt: number) => {
    context.fillStyle = terrain.snow;
    context.fillRect(0, hudHeight, boardWidth, boardHeight - hudHeight);
    // Mountains On The Horizon, Snow On Their Tops
    for (const [middle, width, height] of [
        [260, 520, 96],
        [700, 360, 62],
        [1240, 560, 118],
        [1680, 400, 76],
    ]) {
        context.fillStyle = terrain.rock;
        context.beginPath();
        context.moveTo(middle - width / 2, horizon);
        context.lineTo(middle, horizon - height);
        context.lineTo(middle + width / 2, horizon);
        context.closePath();
        context.fill();
        context.fillStyle = colours.textSoft;
        context.beginPath();
        context.moveTo(middle, horizon - height);
        context.lineTo(middle + width * 0.14, horizon - height * 0.66);
        context.lineTo(middle, horizon - height * 0.74);
        context.lineTo(middle - width * 0.14, horizon - height * 0.66);
        context.closePath();
        context.fill();
    }
    // The Slope, The Board's Sides Running To The Horizon
    const bottom = (boardHeight - horizon) / (lineY - horizon);
    context.beginPath();
    context.moveTo(boardWidth / 2, horizon);
    context.lineTo(boardWidth / 2 - (boardWidth / 2) * bottom, boardHeight);
    context.lineTo(boardWidth / 2 + (boardWidth / 2) * bottom, boardHeight);
    context.closePath();
    context.fillStyle = terrain.drift;
    context.fill();
    context.lineWidth = strokes.thin;
    context.strokeStyle = colours.textFaint;
    context.stroke();
    // Stripes Fixed On The Slope Rush Toward You
    context.strokeStyle = colours.line;
    for (let stripe = Math.ceil((time - passedFor - goAt) / stripeEvery); goAt + stripe * stripeEvery - time <= seenFor; stripe++) {
        const at = goAt + stripe * stripeEvery;
        const left = projected(0, awayOf(at, time));
        const right = projected(boardWidth, awayOf(at, time));
        context.globalAlpha = fadeOf(at, time);
        context.lineWidth = Math.max(1, strokes.ring * left.scale);
        context.beginPath();
        context.moveTo(left.x, left.y);
        context.lineTo(right.x, right.y);
        context.stroke();
    }
    context.globalAlpha = 1;
};

// Pines Beside The Slope, Far Ones First
const drawPines = (context: CanvasRenderingContext2D, time: number, goAt: number) => {
    const first = Math.ceil((time - passedFor - goAt) / pineEvery);
    for (let index = Math.floor((time + seenFor - goAt) / pineEvery); index >= first; index--) {
        const at = goAt + index * pineEvery;
        if (!inSight(at, time)) continue;
        for (const side of [-1, 1]) {
            const pine = pineOf(index, side);
            const foot = projected(pine.x, awayOf(at, time));
            context.globalAlpha = fadeOf(at, time);
            drawPine(context, foot, foot.scale * pine.size, terrain.pine);
        }
    }
    context.globalAlpha = 1;
};

const drawGate = (context: CanvasRenderingContext2D, gate: Gate, time: number, result: string | undefined) => {
    const left = projected(gate.x - gate.gap / 2, awayOf(gate.at, time));
    const right = projected(gate.x + gate.gap / 2, awayOf(gate.at, time));
    const scale = left.scale;
    const [colour, tint] = result === "1" ? [colours.good, colours.goodTonal] : result === "0" ? [colours.danger, colours.dangerTonal] : [colours.accent, colours.tonal];
    context.globalAlpha = fadeOf(gate.at, time);
    context.fillStyle = tint;
    context.fillRect(left.x, left.y - (bandHeight * scale) / 2, right.x - left.x, bandHeight * scale);
    context.lineCap = "round";
    context.lineWidth = strokes.ring * scale;
    context.strokeStyle = colour;
    context.fillStyle = colour;
    for (const [pole, side] of [
        [left, -1],
        [right, 1],
    ] as const) {
        const top = pole.y - poleHeight * scale;
        context.beginPath();
        context.moveTo(pole.x, pole.y);
        context.lineTo(pole.x, top);
        context.stroke();
        context.beginPath();
        context.moveTo(pole.x, top);
        context.lineTo(pole.x - side * flagSize * scale, top + (flagSize * scale) / 2);
        context.lineTo(pole.x, top + flagSize * scale);
        context.closePath();
        context.fill();
    }
};

// A Tree On The Course, Branches Darker Than Pines
const drawTree = (context: CanvasRenderingContext2D, tree: Tree, time: number) => {
    const foot = projected(tree.x, awayOf(tree.at, time));
    context.globalAlpha = fadeOf(tree.at, time);
    drawPine(context, foot, foot.scale, terrain.leaf);
};

export default {
    id: "slalom",
    title: "Slalom",
    rule: "Ski through the gates, a tree knocks you dizzy",
    blurb: "Through the gates, round the trees",
    track: "chase",
    mouse: "run",

    start: (slots, random, goAt) => ({
        slots,
        goAt,
        endsAt: goAt + length,
        starts: startsOf(slots),
        course: courseOf(random, goAt),
        nextGate: Object.fromEntries(slots.map((slot) => [slot, 0])),
        nextTree: Object.fromEntries(slots.map((slot) => [slot, 0])),
        runs: Object.fromEntries(slots.map((slot) => [slot, ""])),
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        streak: Object.fromEntries(slots.map((slot) => [slot, 0])),
        best: Object.fromEntries(slots.map((slot) => [slot, 0])),
        stunnedAt: {},
    }),

    tick: (game, now, positions: Positions, lags, effects) => {
        for (const slot of game.slots) {
            // Away Runners Are Never Judged
            const position = game.away?.has(slot) ? undefined : positions[slot];
            const delay = delayOf(lags, slot);
            judgeGates(game, slot, position, delay, now, effects);
            judgeTrees(game, slot, position, delay, now, effects);
        }
    },

    view: (game) => ({ endsAt: game.endsAt, goAt: game.goAt, starts: game.starts, walls, course: game.course, points: game.points, runs: game.runs }),

    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.stunnedAt[slot] ?? -Infinity) + stunFor).map((slot) => [slot, { stunned: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot], walls: view.walls }),

    draw: (context, view, page) => {
        // The Slope Holds Still Until Go
        const time = Math.max(page.now, view.goAt);
        drawScenery(context, time, view.goAt);
        drawPines(context, time, view.goAt);
        const yours = page.you === undefined ? undefined : view.runs[page.you];
        // Far Things First, So Nearer Ones Cover Them
        const things = [...view.course.gates.map((gate, index) => ({ at: gate.at, paint: () => drawGate(context, gate, time, yours?.[index]) })), ...view.course.trees.map((tree) => ({ at: tree.at, paint: () => drawTree(context, tree, time) }))]
            .filter((thing) => inSight(thing.at, time))
            .sort((first, second) => second.at - first.at);
        for (const thing of things) thing.paint();
        context.globalAlpha = 1;
        // A +1 Over Your Runner At Each Gate You Clear
        const spot = page.you === undefined ? undefined : page.positions?.[page.you];
        if (page.you === undefined || !spot || !yours) return;
        for (const [index, gate] of view.course.gates.entries()) if (yours[index] === "1") drawPop(context, "+1", spot.x, spot.y - runnerRadius - gap, page.now - gate.at, lookOf(page.you).colour);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Gate"),

    award: (game) => ({
        title: "Clean Run",
        lines: ["Did not miss a gate", "Carved it like a pro"],
        lowest: false,
        entries: game.slots.filter((slot) => game.best[slot] >= 3).map((slot) => ({ slot, value: game.best[slot], text: `${game.best[slot]} In A Row` })),
    }),
} satisfies MiniGame<SlalomGame, SlalomView>;

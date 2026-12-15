import type { Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random, Wall } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between, pick } from "../Random.ts";
import { runnerRadius, runnerSpeed } from "../Runner.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawPop, drawText, ease, gap, hudHeight, sizes, strokes, terrain } from "../Theme.ts";

// A Gate Or Tree Reaches The Line At Its Time
export interface Gate {
    at: number;
    x: number;
    gap: number;

    // Pixels It Swings Each Way Until The Line
    swing: number;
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

// First At 2.2 S, Then 1000 To 540 Ms Apart
export const firstGate = 2200;
export const slowestGap = 1000;
export const quickestGap = 540;
export const endRoom = 500;

// Gaps Narrow From 220 To 100 Px
export const widest = 220;
export const narrowest = 100;

// Moves 220 Px Least, 60 To 95% Reach Most
export const firstCentre = 960;
export const leastMove = 220;
export const easiestReach = 0.6;
export const hardestReach = 0.95;
export const courseLeft = 300;
export const courseRight = 1620;

// Every Second Gate Swings From The 13th On
export const swingFrom = 12;
export const swingEvery = 2;
export const swingWidth = 150;
export const swingFor = 1800;

// One Tree 50%, Two 20%, 110 Px Off The Line
export const oneTree = 0.5;
export const twoTrees = 0.2;
export const treeLeft = 140;
export const treeRight = 1780;
export const treeClear = 110;
export const treeNear = 260;
export const nearShare = 0.6;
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

// Something Stands Each Side This Often, In Three Bands
const sideEvery = 90;
const sideBands = [
    [80, 520],
    [560, 1500],
    [1500, 3200],
] as const;
const driftEvery = 35;
const crowdEvery = 5;
const netEvery = 1700;
const netFor = 900;
const hutAfter = 450;

// The Lift Along The Left, Pixels As At The Line
const lift = { x: -430, apart: 60, height: 430, towerEvery: 2300, chairEvery: 900, pace: 0.18 };

// Tracks Show This Long Before They Slide Off The Board
const trackFor = 160;
const skiApart = 8;

// Snow Flies From A Runner Sliding This Fast, In Px/s
const sprayFrom = 320;

// The Perspective Every Page Uses
export const projected = (x: number, secondsAway: number): Point & { scale: number } => {
    const scale = 1 / (1 + 1.7 * secondsAway);
    return { x: boardWidth / 2 + (x - boardWidth / 2) * scale, y: horizon + (lineY - horizon) * scale, scale };
};

export const startsOf = (slots: number[]): { [slot: number]: Point } =>
    Object.fromEntries(slots.map((slot, place) => [slot, { x: slots.length > 1 ? Math.round(startsFrom + ((startsTo - startsFrom) * place) / (slots.length - 1)) : boardWidth / 2, y: lineY }]));

// Where A Gate Is Now, Its x At The Line
export const gateAt = (gate: Gate, now: number): number => gate.x + gate.swing * Math.sin(((gate.at - now) / swingFor) * Math.PI * 2);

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
            const most = ((easiestReach + ((hardestReach - easiestReach) * index) / (count - 1)) * runnerSpeed * apart) / 1000;
            const side = pick(
                random,
                [-1, 1].filter((each) => x + each * leastMove >= courseLeft && x + each * leastMove <= courseRight),
            );
            const room = side < 0 ? x - courseLeft : courseRight - x;
            x += side * Math.max(leastMove, Math.floor(between(random, leastMove, Math.min(most, room))));
            at += apart;
        }
        const swings = index >= swingFrom && (index - swingFrom) % swingEvery === 0;
        gates.push({ at: Math.round(at), x, gap: Math.round(widest - ((widest - narrowest) * index) / (count - 1)), swing: swings ? pick(random, [-swingWidth, swingWidth]) : 0 });
    }
    const trees: Tree[] = [];
    for (const [index, from] of gates.slice(0, -1).entries()) {
        const to = gates[index + 1];
        const roll = random();
        const shares = roll < oneTree ? [1 / 2] : roll < oneTree + twoTrees ? [1 / 3, 2 / 3] : [];
        for (const share of shares) {
            const treeAt = Math.round(from.at + (to.at - from.at) * share);
            for (let attempt = 0; attempt < treeTries; attempt++) {
                const ideal = lineAt(from, to, treeAt);
                const treeX = Math.round(random() < nearShare ? ideal + pick(random, [-1, 1]) * between(random, treeClear, treeNear) : between(random, treeLeft, treeRight));
                if (treeX < treeLeft || treeX > treeRight || Math.abs(treeX - ideal) < treeClear) continue;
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

type Paint = CanvasRenderingContext2D;
type Spot = readonly [x: number, y: number];

const disc = (context: Paint, colour: string, x: number, y: number, radiusX: number, radiusY = radiusX) => {
    context.fillStyle = colour;
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
    context.fill();
};

// Filled Shapes Of One Colour Through Their Corners
const shape = (context: Paint, colour: string, ...outlines: (readonly Spot[])[]) => {
    context.fillStyle = colour;
    context.beginPath();
    for (const outline of outlines) {
        outline.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
        context.closePath();
    }
    context.fill();
};

const block = (context: Paint, colour: string, x: number, y: number, width: number, height: number, radius = 2) => {
    context.fillStyle = colour;
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
};

const line = (context: Paint, colour: string, width: number, ...corners: Spot[]) => {
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.lineCap = "round";
    context.beginPath();
    corners.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.stroke();
};

// 0 To 1 For A Place, Same On Every Page
const chanceOf = (index: number, side: number, which: number) => {
    const value = Math.sin(index * 12.9898 + side * 78.233 + which * 37.719) * 43758.5453;
    return value - Math.floor(value);
};

// A Pine's Tiers: Top, Half The Width, Base
const tiers = [
    [-90, 54, -12],
    [-126, 42, -54],
    [-158, 30, -96],
] as const;

const drawPine = (context: Paint, colour: string, snowy: boolean) => {
    disc(context, terrain.shadow, 6, 0, 42, 11);
    block(context, terrain.trunk, -6, -26, 12, 26, 0);
    shape(
        context,
        colour,
        ...tiers.map(([top, half, base]): Spot[] => [
            [0, top],
            [half, base],
            [-half, base],
        ]),
    );
    if (!snowy) return;
    // Snow Lies On The Lit Side, Below The Tier Above
    shape(
        context,
        terrain.cap,
        ...tiers.map(([top, half, base], tier): Spot[] => {
            const from = tiers[tier + 1]?.[2] ?? top;
            const share = (from - top) / (base - top);
            return [
                [-half * share, from],
                [-half, base],
                [-half * 0.3, base - 13],
                [-half * 0.3 * share, from],
            ];
        }),
    );
};

const drawRock = (context: Paint) => {
    disc(context, terrain.shadow, 6, 0, 46, 12);
    shape(context, terrain.crag, [[-40, 0], [-30, -30], [-4, -42], [26, -32], [42, 0]]);
    shape(context, terrain.rock, [[-40, 0], [-30, -30], [-4, -42], [2, 0]]);
    shape(context, terrain.cap, [[-32, -27], [-4, -44], [28, -32], [10, -27], [-8, -32], [-20, -22]]);
};

const drawMound = (context: Paint) => {
    disc(context, terrain.powder, 0, 0, 74, 24);
    disc(context, terrain.drift, -12, -5, 50, 15);
};

const drawCabin = (context: Paint, now: number) => {
    disc(context, terrain.shadow, 12, 0, 150, 26);
    block(context, terrain.timber, -88, -104, 176, 104);
    for (let log = 1; log < 5; log++) line(context, terrain.shadow, 3, [-86, -104 + log * 21], [86, -104 + log * 21]);
    block(context, terrain.trunk, 34, -226, 28, 70);
    shape(context, terrain.cap, [[-118, -92], [-62, -186], [62, -186], [118, -92]]);
    shape(context, terrain.capShade, [[-118, -92], [-110, -106], [110, -106], [118, -92]]);
    block(context, terrain.trunk, -22, -62, 40, 62);
    for (const side of [-64, 40]) {
        block(context, colours.warning, side, -74, 30, 34);
        line(context, terrain.timber, 4, [side + 15, -74], [side + 15, -40]);
    }
    // Puffs Rise From The Chimney, Widen And Fade
    for (let puff = 0; puff < 3; puff++) {
        const rise = (now / 3600 + puff / 3) % 1;
        disc(context, alpha("#ffffff", 0.22 * Math.sin(rise * Math.PI)), 48 + Math.sin(rise * 4 + puff) * 16 + rise * 40, -232 - rise * 130, 14 + rise * 24);
    }
};

const drawSnowman = (context: Paint) => {
    disc(context, terrain.shadow, 6, 0, 36, 10);
    disc(context, terrain.cap, 0, -26, 30);
    disc(context, terrain.cap, 0, -68, 21);
    disc(context, terrain.cap, 0, -98, 15);
    line(context, terrain.trunk, 4, [-18, -70], [-44, -88]);
    line(context, terrain.trunk, 4, [18, -70], [44, -92]);
    block(context, terrain.tile, -17, -88, 34, 8);
    block(context, terrain.tile, 8, -88, 9, 30);
    block(context, colours.chrome, -20, -113, 40, 6);
    block(context, colours.chrome, -13, -136, 26, 25);
    shape(context, colours.warning, [[0, -101], [24, -97], [0, -93]]);
};

// A Deer Grazes And Looks Up Again
const drawDeer = (context: Paint, now: number) => {
    const dip = Math.max(0, Math.sin(now / 1300)) * 10;
    disc(context, terrain.shadow, 4, 0, 46, 9);
    for (const leg of [-26, -14, 14, 26]) line(context, terrain.trunk, 6, [leg, -34], [leg, 0]);
    disc(context, terrain.plank, 0, -46, 38, 18);
    disc(context, terrain.cap, -36, -50, 7);
    shape(context, terrain.plank, [[20, -52], [40, -88 + dip], [54, -82 + dip], [36, -40]]);
    disc(context, terrain.plank, 52, -90 + dip, 15, 9);
    line(context, terrain.trunk, 4, [44, -96 + dip], [34, -122 + dip], [22, -130 + dip]);
    line(context, terrain.trunk, 4, [38, -112 + dip], [48, -128 + dip]);
};

// A Fox, Its Tail Swaying
const drawFox = (context: Paint, now: number) => {
    const sway = Math.sin(now / 400) * 6;
    disc(context, terrain.shadow, 0, 0, 36, 7);
    shape(context, terrain.lava, [[-18, -14], [-58, -30 + sway], [-62, -14 + sway], [-20, -4]]);
    disc(context, terrain.cap, -60, -22 + sway, 8);
    disc(context, terrain.lava, 0, -16, 26, 12);
    shape(context, terrain.lava, [[14, -20], [20, -44], [28, -34], [38, -46], [40, -22], [52, -14], [24, -10]]);
    for (const leg of [-16, 12]) line(context, terrain.timber, 5, [leg, -8], [leg, 0]);
};

// Pennants On A String Between Two Poles
const drawPennants = (context: Paint, now: number) => {
    line(context, terrain.trunk, 7, [-70, 0], [-70, -96]);
    line(context, terrain.trunk, 7, [70, 0], [70, -96]);
    const hang = (along: number) => -92 + 20 * (1 - (along / 70) ** 2);
    line(context, terrain.cap, 2, ...[-70, -35, 0, 35, 70].map((along): Spot => [along, hang(along)]));
    const flag = (along: number): Spot[] => [
        [along - 12, hang(along)],
        [along + 12, hang(along)],
        [along + Math.sin(now / 240 + along) * 5, hang(along) + 26],
    ];
    shape(context, terrain.gold, flag(-50), flag(0), flag(50));
    shape(context, terrain.tile, flag(-25), flag(25));
};

const jackets = [terrain.macaw, terrain.gold, terrain.bloom, terrain.leaf, terrain.tile, terrain.sail];

// People Jump And Wave, One Holds A Flag
const drawCrowd = (context: Paint, now: number, which: number) => {
    disc(context, terrain.shadow, 0, 0, 150, 18);
    for (let person = 0; person < 6; person++) {
        const x = -120 + person * 48 + chanceOf(person, which, 1) * 12;
        const y = -20 - Math.abs(Math.sin(now / 190 + person * 1.7 + which)) * 16;
        const jacket = jackets[Math.floor(chanceOf(person, which, 2) * jackets.length)];
        const wave = Math.sin(now / 130 + person * 2.3) * 8;
        line(context, jacket, 8, [x - 22 - wave, y - 78], [x, y - 44], [x + 22 - wave, y - 78]);
        block(context, jacket, x - 14, y - 52, 28, 52, 12);
        disc(context, terrain.plaster, x, y - 64, 12);
        block(context, jackets[(person + which) % jackets.length], x - 12, y - 80, 24, 12, 6);
        if (person !== which % 6) continue;
        line(context, terrain.trunk, 4, [x + 22 - wave, y - 70], [x + 22 - wave, y - 132]);
        shape(context, colours.accent, [[x + 22 - wave, y - 132], [x + 66 - wave, y - 120 + wave / 2], [x + 22 - wave, y - 104]]);
    }
    block(context, terrain.slate, -150, -40, 300, 40, 6);
    for (let stripe = -130; stripe < 140; stripe += 52) block(context, terrain.cap, stripe, -30, 26, 20, 4);
};

const drawHut = (context: Paint, now: number) => {
    drawCabin(context, now);
    block(context, terrain.slate, -92, -152, 184, 46, 8);
    drawText(context, "Start", 0, -128, { size: sizes.title, weight: 700, align: "center" });
};

const drawTower = (context: Paint) => {
    disc(context, terrain.shadow, 6, 0, 40, 10);
    shape(context, terrain.crag, [[-13, 0], [-8, -lift.height], [8, -lift.height], [13, 0]]);
    block(context, terrain.crag, -lift.apart - 14, -lift.height - 8, lift.apart * 2 + 28, 14, 4);
    for (const side of [-1, 1]) disc(context, terrain.rock, side * lift.apart, -lift.height + 6, 11, 7);
};

// A Chair Under Its Cable, Somebody On Most
const drawChair = (context: Paint, which: number, now: number) => {
    context.translate(0, -lift.height);
    context.rotate(Math.sin(now / 700 + which) * 0.05);
    line(context, terrain.rock, 5, [0, 0], [0, 62], [-34, 70]);
    line(context, terrain.rock, 5, [0, 62], [34, 70]);
    block(context, terrain.tile, -38, 68, 76, 44, 8);
    block(context, terrain.timber, -42, 108, 84, 12, 5);
    for (const side of [-1, 1]) {
        if (chanceOf(which, side, 3) < 0.35) continue;
        block(context, jackets[Math.floor(chanceOf(which, side, 4) * jackets.length)], side * 18 - 12, 74, 24, 38, 10);
        disc(context, terrain.plaster, side * 18, 64, 10);
        line(context, terrain.cap, 4, [side * 18 - 14, 138], [side * 18 + 16, 132]);
    }
};

// Each Kind Beside The Slope, Painted From Its Foot
const sideThings = (context: Paint, now: number): { [kind: string]: (size: number) => void } => ({
    pine: (size) => drawPine(context, size > 1.25 ? terrain.crown : terrain.pine, true),
    rock: () => drawRock(context),
    mound: () => drawMound(context),
    cabin: () => drawCabin(context, now),
    snowman: () => drawSnowman(context),
    deer: () => drawDeer(context, now),
    fox: () => drawFox(context, now),
    pennants: () => drawPennants(context, now),
});

// Each Band's Kinds, Shares Summed Up, Pines The Rest
const sideKinds: readonly (readonly (readonly [kind: string, upTo: number])[])[] = [
    [
        ["rock", 0.12],
        ["mound", 0.26],
        ["snowman", 0.33],
        ["pennants", 0.43],
        ["fox", 0.48],
        ["deer", 0.53],
    ],
    [
        ["cabin", 0.1],
        ["mound", 0.18],
        ["rock", 0.23],
        ["deer", 0.28],
    ],
    [
        ["cabin", 0.06],
        ["mound", 0.12],
    ],
];

// A Mountain, Lit From The Left, Snow On Top
const drawMountain = (context: Paint, x: number, y: number, size: number) => {
    const at = (alongX: number, up: number): Spot => [x + alongX * size, y - up * size];
    shape(context, terrain.rock, [at(-104, 0), at(-46, 74), at(0, 150), at(52, 84), at(108, 0)]);
    shape(context, terrain.crag, [at(8, 0), at(18, 60), at(0, 150), at(52, 84), at(108, 0)]);
    shape(context, terrain.cap, [at(0, 150), at(-34, 98), at(-20, 104), at(-10, 88), at(2, 106)]);
    shape(context, terrain.capShade, [at(0, 150), at(2, 106), at(14, 90), at(22, 108), at(36, 102)]);
};

// Something Small Far Off, Painted In The Still Layer
const standFar = (context: Paint, x: number, y: number, size: number, paint: () => void) => {
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    paint();
    context.restore();
};

const fadeDown = (context: Paint, from: number, to: number, ...stops: string[]) => {
    const gradient = context.createLinearGradient(0, from, 0, to);
    stops.forEach((colour, index) => gradient.addColorStop(index / (stops.length - 1), colour));
    return gradient;
};

// Dusk, The Range, Open Snow And The Slope, All Still
const paintStill = (context: Paint) => {
    const middle = boardWidth / 2;
    context.fillStyle = fadeDown(context, 0, horizon + 20, colours.page, terrain.snow, terrain.slate);
    context.fillRect(0, 0, boardWidth, horizon + 20);
    standFar(context, 1330, horizon, 1, () => {
        context.scale(3.4, 1);
        drawGlow(context, 0, 0, 170, terrain.bloom);
    });
    for (let star = 0; star < 60; star++) disc(context, colours.textFaint, chanceOf(star, 0, 5) * boardWidth, chanceOf(star, 0, 6) * 120, 1 + chanceOf(star, 0, 7));
    // Far Peaks In The Haze, Then The Near Ones
    for (const [strength, range] of [
        [alphas.faded, [[90, 0.85], [380, 1.05], [640, 0.8], [820, 0.62], [1080, 0.72], [1290, 0.95], [1560, 0.8], [1830, 1.1]]],
        [1, [[-10, 0.7], [520, 0.6], [230, 0.95], [1240, 0.5], [1700, 0.72], [1480, 1], [1920, 0.9]]],
    ] as const) {
        context.globalAlpha = strength;
        for (const [x, size] of range) drawMountain(context, x, horizon + 10, size);
    }
    context.globalAlpha = 1;
    context.fillStyle = fadeDown(context, horizon - 70, horizon + 10, alpha(terrain.drift, 0), alpha(terrain.drift, alphas.faded));
    context.fillRect(0, horizon - 70, boardWidth, 90);
    // Open Snow, Rolling At Its Far Edge, Darker Toward You
    context.fillStyle = fadeDown(context, horizon, boardHeight, terrain.pack, terrain.cliff, terrain.snow, terrain.snow);
    context.beginPath();
    context.moveTo(0, boardHeight);
    for (let x = 0; x <= boardWidth; x += 40) context.lineTo(x, horizon + 2 - 12 * Math.abs(Math.sin(x / 260)) * Math.min(1, Math.abs(x - middle) / 300));
    context.lineTo(boardWidth, boardHeight);
    context.closePath();
    context.fill();
    // Woods And A Lit Village Below The Range
    for (let tree = 0; tree < 130; tree++) {
        const x = chanceOf(tree, 0, 8) * boardWidth;
        const down = tree / 130;
        if (Math.abs(x - middle) > 40 + down * 130) standFar(context, x, horizon + 4 + down * 44, 0.09 + down * 0.07, () => drawPine(context, terrain.pine, true));
    }
    for (const [x, y, size] of [
        [596, 226, 0.15],
        [640, 218, 0.12],
        [676, 232, 0.16],
        [1270, 222, 0.14],
        [1316, 234, 0.17],
    ]) standFar(context, x, y, size, () => drawCabin(context, 0));
    // The Slope, The Board's Sides Running To The Horizon
    const bottom = (boardHeight - horizon) / (lineY - horizon);
    const edgeAt = (x: number): Spot => [middle + (x - middle) * bottom, boardHeight];
    for (const [x, outward] of [
        [0, -1],
        [boardWidth, 1],
    ] as const) {
        shape(context, terrain.capShade, [[middle, horizon], edgeAt(x + outward * 50), edgeAt(x)]);
        shape(context, terrain.cap, [[middle, horizon], edgeAt(x + outward * 28), edgeAt(x)]);
    }
    shape(context, terrain.drift, [[middle, horizon], edgeAt(0), edgeAt(boardWidth)]);
    // Grooves The Groomer Left
    context.strokeStyle = colours.line;
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (let groove = 60; groove < boardWidth; groove += 60) {
        const far = projected(groove, seenFor / 1000);
        context.moveTo(far.x, far.y);
        context.lineTo(...edgeAt(groove));
    }
    context.stroke();
};

// The Aurora Sways, Clouds Drift Before The Range
const drawSky = (context: Paint, now: number) => {
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const [band, colour] of [
        [0, colours.good],
        [1, colours.accent],
        [2, colours.good],
    ] as const) {
        context.strokeStyle = alpha(colour, 0.08);
        context.lineWidth = 40 - band * 9;
        context.beginPath();
        for (let x = -60; x <= boardWidth + 60; x += 90) context.lineTo(x, 34 + band * 22 + Math.sin(x / 230 + now / 2600 + band) * 16);
        context.stroke();
    }
    context.fillStyle = alpha("#ffffff", 0.1);
    for (let cloud = 0; cloud < 5; cloud++) {
        const x = ((cloud * 460 + now / (90 + cloud * 14)) % (boardWidth + 400)) - 200;
        const y = 104 + (cloud % 3) * 22;
        context.beginPath();
        context.roundRect(x - 90, y - 8, 180, 16, 8);
        context.roundRect(x - 46, y - 20, 84, 20, 10);
        context.fill();
    }
};

// Little Drifts Rush Toward You
const drawDrifts = (context: Paint, time: number, goAt: number) => {
    context.strokeStyle = colours.lineStrong;
    context.lineWidth = strokes.thin;
    context.lineCap = "round";
    context.beginPath();
    for (let index = Math.ceil((time - passedFor - goAt) / driftEvery); goAt + index * driftEvery - time <= seenFor; index++) {
        const { x, y, scale } = projected(index % 2 ? 40 + chanceOf(index, 0, 10) * (boardWidth - 80) : boardWidth * (chanceOf(index, 0, 10) * 5 - 2), awayOf(goAt + index * driftEvery, time));
        const half = (18 + 34 * chanceOf(index, 0, 11)) * scale;
        context.moveTo(x - half, y);
        context.quadraticCurveTo(x, y - half * 0.35, x + half, y);
    }
    context.stroke();
};

// A Safety Net Along One Edge, Its Posts In Line
const drawNet = (context: Paint, side: number, from: number, time: number) => {
    const x = side < 0 ? -34 : boardWidth + 34;
    const posts = [0, 1, 2, 3, 4].map((post) => projected(x, Math.max(-passedFor, from + (netFor * post) / 4 - time) / 1000));
    const at = (post: Point & { scale: number }, up: number): Spot => [post.x, post.y - up * post.scale];
    shape(context, alpha(terrain.lava, alphas.tint), [...posts.map((post) => at(post, 8)), ...posts.toReversed().map((post) => at(post, 74))]);
    for (const up of [8, 30, 52, 74]) line(context, alpha(terrain.lava, alphas.soft), Math.max(1, 3 * posts[2].scale), ...posts.map((post) => at(post, up)));
    for (const post of posts) line(context, terrain.cap, Math.max(1, 6 * post.scale), at(post, 0), at(post, 84));
};

// Twin Poles Each Side, Cloth Between, Band On Snow
const drawGate = (context: Paint, gate: Gate, now: number, result: string | undefined) => {
    const [colour, tint] = result === "1" ? [colours.good, colours.goodTonal] : result === "0" ? [colours.danger, colours.dangerTonal] : [colours.accent, colours.tonal];
    const half = gate.gap / 2;
    block(context, tint, -half, -9, gate.gap, 18, 0);
    line(context, colour, strokes.hair, [-half, 0], [half, 0]);
    for (const side of [-1, 1]) {
        const near = side * half;
        const far = side * (half + 62);
        const sway = Math.sin(now / 170 + gate.at + side) * 5;
        for (const pole of [near, far]) disc(context, terrain.cap, pole, 1, 13, 5);
        for (const pole of [far, near]) line(context, colour, 8, [pole, 0], [pole, -138]);
        context.fillStyle = colour;
        context.beginPath();
        context.moveTo(near, -134);
        context.quadraticCurveTo((near + far) / 2, -134 + sway, far, -134);
        context.lineTo(far, -70);
        context.quadraticCurveTo((near + far) / 2, -70 + sway, near, -70);
        context.closePath();
        context.fill();
        const middle = -102 + sway / 2;
        // Arrows On A Gate That Swings, Else A Bar
        if (gate.swing) shape(context, terrain.shade, [[near + side * 50, middle], [near + side * 14, middle - 20], [near + side * 14, middle + 20]]);
        else block(context, terrain.shade, Math.min(near, far) + 8, middle - 6, 46, 12, 4);
    }
};

// A Tree On The Course: Bright, Padded, Its Reach Marked
const drawTree = (context: Paint) => {
    disc(context, colours.warningTonal, 0, 0, trunk, 15);
    context.lineWidth = strokes.thin;
    context.strokeStyle = colours.warning;
    context.stroke();
    drawPine(context, terrain.leaf, false);
    shape(
        context,
        terrain.shadow,
        ...tiers.map(([top, half, base]): Spot[] => [
            [0, top],
            [half, base],
            [half * 0.1, base],
        ]),
    );
    block(context, colours.warning, -13, -34, 26, 34, 6);
    for (const stripe of [-28, -14]) block(context, colours.chrome, -13, stripe, 26, 6, 0);
};

// The Finish: An Arch Over The Whole Slope, Chequered
const drawArch = (context: Paint) => {
    const half = boardWidth / 2 - 70;
    for (const side of [-1, 1]) {
        disc(context, terrain.cap, side * half, 2, 46, 14);
        block(context, terrain.slate, side * half - 16, -380, 32, 380, 4);
    }
    block(context, terrain.slate, -half - 30, -400, half * 2 + 60, 92, 14);
    context.fillStyle = terrain.cap;
    context.beginPath();
    for (let column = 0; column * 23 < half * 2 - 23; column++) if (Math.abs(column * 23 + 12 - half) > 150) context.rect(column * 23 - half, column % 2 ? -377 : -354, 23, 23);
    context.fill();
    drawText(context, "Finish", 0, -351, { size: sizes.display, weight: 700, align: "center" });
};

// Where Each Runner Was Lately, For This Page's Tracks
const trails = new Map<number, { x: number; at: number }[]>();
const trailOf = (slot: number, x: number, time: number) => {
    const trail = (trails.get(slot) ?? []).filter((spot) => spot.at < time && time - spot.at <= trackFor);
    trail.push({ x, at: time });
    trails.set(slot, trail);
    return trail;
};

// Skis, Their Tracks, And Snow Flying At Hard Turns
const drawSkis = (context: Paint, slot: number, spot: Point, time: number, now: number) => {
    const trail = trailOf(slot, spot.x, time);
    const oldest = trail[0];
    const pace = time > oldest.at ? ((spot.x - oldest.x) * 1000) / (time - oldest.at) : 0;
    const lean = Math.max(-1, Math.min(1, pace / runnerSpeed));
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = terrain.pack;
    context.lineWidth = strokes.ring;
    context.beginPath();
    for (const side of [-skiApart, skiApart]) {
        trail.forEach((mark, index) => {
            const { x, y } = projected(mark.x + side, awayOf(mark.at, time));
            if (index) context.lineTo(x, y);
            else context.moveTo(x, y);
        });
    }
    context.stroke();
    for (const side of [-skiApart, skiApart]) line(context, terrain.shade, strokes.ring, [spot.x + side - lean * 14, spot.y + 24], [spot.x + side + lean * 18, spot.y - 26]);
    if (Math.abs(pace) < sprayFrom) return;
    // Puffs Fly Out Behind The Turn, Growing As They Fade
    const strength = (Math.abs(pace) - sprayFrom) / (runnerSpeed - sprayFrom);
    for (let puff = 0; puff < 9; puff++) {
        const gone = (now / 300 + puff / 9) % 1;
        const reach = (30 + 60 * chanceOf(puff, slot, 12)) * gone;
        disc(context, alpha("#ffffff", Math.min(1, strength + 0.3) * 0.7 * (1 - gone)), spot.x - Math.sign(pace) * (12 + reach), spot.y + 14 - Math.sin(gone * 2.4) * (14 + 26 * chanceOf(puff, slot, 13)), 2.5 + 4 * gone);
    }
};

// Snow Falls Past, Bigger And Quicker Near You
const drawSnow = (context: Paint, now: number) => {
    context.fillStyle = colours.textFaint;
    context.beginPath();
    for (let flake = 0; flake < 90; flake++) {
        const size = 2 + (flake % 3);
        const fall = (now / (11000 - size * 1600) + flake * 0.37) % 1;
        context.rect((flake * 197.3 + Math.sin(now / 2000 + flake) * 24) % boardWidth, fall * boardHeight, size, size);
    }
    context.fill();
};

const drawCables = (context: Paint) => {
    for (const side of [-1, 1]) {
        const far = projected(lift.x + side * lift.apart, seenFor / 1000);
        const near = projected(lift.x + side * lift.apart, 0);
        line(context, terrain.rock, strokes.hair, [far.x, far.y - lift.height * far.scale], [near.x, near.y - lift.height]);
    }
};

// Everything Standing, Far Things First
const drawStanding = (context: Paint, view: SlalomView, time: number, now: number, runs: string | undefined) => {
    const { gates, trees } = view.course;
    const things: { at: number; paint: () => void }[] = [];
    // From Its Foot, Faded In Afar, Skipped Off Board
    const stand = (at: number, x: number, paint: () => void, size = 1, wide = 170) => {
        if (!inSight(at, time)) return;
        const foot = projected(x, awayOf(at, time));
        const scale = foot.scale * size;
        if (foot.x + wide * scale < 0 || foot.x - wide * scale > boardWidth) return;
        things.push({
            at,
            paint: () => {
                context.save();
                context.globalAlpha = fadeOf(at, time);
                context.translate(foot.x, foot.y);
                context.scale(scale, scale);
                paint();
                context.restore();
            },
        });
    };
    // Things At Even Times, Last Passed Goes Farthest
    const each = (every: number, shift: number, place: (index: number, at: number) => void) => {
        const from = view.goAt + shift;
        for (let index = Math.ceil((time - passedFor - from) / every); from + index * every - time <= seenFor; index++) place(index, from + index * every);
    };
    // A Crowd At Every Third Gate, On Its Nearest Side
    const crowds = gates.flatMap((gate, index) => (index % crowdEvery === 1 && inSight(gate.at, time) ? [{ at: gate.at, side: gate.x < boardWidth / 2 ? -1 : 1, index }] : []));
    const crowded = (side: number, from: number, to: number) => crowds.some((crowd) => crowd.side === side && crowd.at > from - 260 && crowd.at < to + 260);
    const paints = sideThings(context, now);
    each(sideEvery, 0, (index, at) => {
        for (const side of [-1, 1]) {
            const band = (((index + side) % 3) + 3) % 3;
            // Room For The Crowd And The Start Hut
            if (band === 0 && (crowded(side, at, at) || (side > 0 && Math.abs(at - view.goAt - hutAfter) < 400))) continue;
            const [near, far] = sideBands[band];
            const beyond = near + chanceOf(index, side, 1) * (far - near);
            const roll = chanceOf(index, side, 2);
            const kind = sideKinds[band].find(([, upTo]) => roll < upTo)?.[0] ?? "pine";
            const size = kind === "pine" ? 0.75 + chanceOf(index, side, 3) * 0.85 : 1;
            stand(at, side < 0 ? -beyond : boardWidth + beyond, () => paints[kind](size), size);
        }
    });
    for (const crowd of crowds) stand(crowd.at, crowd.side < 0 ? -230 : boardWidth + 230, () => drawCrowd(context, now, crowd.index));
    each(netEvery, 0, (index, at) => {
        const side = chanceOf(index, 0, 14) < 0.5 ? -1 : 1;
        if (crowded(side, at, at + netFor)) return;
        things.push({
            at: at + netFor / 2,
            paint: () => {
                context.globalAlpha = fadeOf(at + netFor, time);
                drawNet(context, side, at, time);
            },
        });
    });
    each(lift.towerEvery, lift.towerEvery / 2, (_, at) => stand(at, lift.x, () => drawTower(context)));
    // Chairs Ride Up One Cable And Down The Other
    for (const side of [-1, 1]) each(lift.chairEvery, side * now * lift.pace, (index, at) => stand(at, lift.x + side * lift.apart, () => drawChair(context, index, now)));
    stand(view.goAt + hutAfter, boardWidth + 190, () => drawHut(context, now));
    stand(gates.at(-1)!.at + 1, boardWidth / 2, () => drawArch(context), 1, boardWidth / 2);
    for (const [index, gate] of gates.entries()) stand(gate.at, gateAt(gate, time), () => drawGate(context, gate, now, runs?.[index]), 1, gate.gap);
    for (const tree of trees) stand(tree.at, tree.x, () => drawTree(context));
    things.sort((first, second) => second.at - first.at);
    for (const thing of things) thing.paint();
    context.globalAlpha = 1;
};

export default {
    id: "slalom",
    title: "Slalom",
    rule: "Ski through the gates, a tree knocks you dizzy",
    blurb: "Through the gates, round the trees",
    track: "race",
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

    // Follows The Line A Little Late, Sometimes Well Off It
    bot: (view, { slot, now, at, luck }) => {
        const next = view.course.gates.findIndex((gate) => gate.at > now);
        if (next < 0) return null;
        const gate = view.course.gates[next];
        const from = view.course.gates[next - 1] ?? { ...gate, at: view.goAt, x: view.starts[slot]?.x ?? at.x };
        const seen = Math.max(from.at, now - 60 - 160 * luck(`late ${next}`));
        const off = (luck(`off ${next}`) - 0.5) * gate.gap * (luck(`slip ${next}`) < 0.3 ? 3 : 1);
        return { x: lineAt(from, gate, seen) + (off * (now - from.at)) / (gate.at - from.at), y: lineY };
    },

    draw: (context, view, page) => {
        // The Slope Holds Still Until Go, The Sky Never Does
        const time = Math.max(page.now, view.goAt);
        const yours = page.you === undefined ? undefined : view.runs[page.you];
        drawLayer(context, "slalom", "still", paintStill);
        drawSky(context, page.now);
        drawDrifts(context, time, view.goAt);
        drawCables(context);
        drawStanding(context, view, time, page.now, yours);
        for (const [slot, spot] of Object.entries(page.positions ?? {})) if (spot && view.runs[Number(slot)] !== undefined) drawSkis(context, Number(slot), spot, time, page.now);
        drawSnow(context, page.now);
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
        entries: game.slots.filter((slot) => game.best[slot] >= 3).map((slot) => ({ slot, value: game.best[slot], text: `${game.best[slot]} in a Row` })),
    }),
} satisfies MiniGame<SlalomGame, SlalomView>;

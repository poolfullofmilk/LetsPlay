import type { Lags, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { between, seeded } from "../Random.ts";
import { type Paint, type Spot, block, disc, finishLine, fountain, lamp, line, nightfall, shadow, shape, spray, vignette } from "../Scenery.ts";
import { alpha, alphas, belowCue, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawMusicCue, drawRim, durationText, ease, fadeFor, hudHeight, terrain } from "../Theme.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface StatuesGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    starts: { [slot: number]: Point };

    // The Current Or Next Stop, Rolled Ahead, Each Cue Sent Once
    stopAt: number;
    restartAt: number;
    stopSent: boolean;
    goSent: boolean;

    // Where Each Runner Stood When Judged This Stop, And Who Was Caught
    anchors: { [slot: number]: Point | undefined };
    held: number[];
    caught: BySlot;
    caughtAt: { [slot: number]: number | undefined };

    // Milliseconds After Go, And Share Of The Course Run
    finished: { [slot: number]: number | undefined };
    progress: BySlot;
    wasAway: { [slot: number]: boolean | undefined };
}

export interface StatuesView {
    endsAt: number;
    goAt: number;
    music: boolean;
    stopAt: number | null;
    restartAt: number | null;
    starts: { [slot: number]: Point };
    finished: { [slot: number]: number | undefined };
    progress: BySlot;
    held: number[];
}

type CycleFields = Pick<StatuesGame, "stopAt" | "restartAt" | "stopSent" | "goSent" | "anchors" | "held">;

export const length = 60000;
export const playFor: [number, number] = [1500, 4000];
export const stopFor: [number, number] = [1500, 3000];
export const lead = 150;
export const reaction = 300;
export const rewindCap = 150;
export const still = 12;
export const caughtFor = 600;
export const speed = 260;
export const startX = 140;
export const finishX = 1780;

const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);

// Lag Beyond The Host's, 150 Ms At Most
const lagOf = (lags: Lags, slot: number) => Math.min(Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0), rewindCap);

const progressOf = (x: number) => Math.min(Math.max((x - startX) / (finishX - startX), 0), 1);


// On The Start Line, Spread Between The Top Bar And The Score Pills
export const startsOf = (slots: number[]) =>
    Object.fromEntries(slots.map((slot, place) => [slot, { x: startX, y: Math.round(hudHeight + ((place + 0.5) * (boardHeight - hudHeight * 2)) / slots.length) }]));

// Music For 1.5 To 4 S, Then Still For 1.5 To 3 S
const cycleOf = (random: Random, from: number): CycleFields => {
    const stopAt = Math.round(from + between(random, playFor[0], playFor[1]));
    return { stopAt, restartAt: Math.round(stopAt + between(random, stopFor[0], stopFor[1])), stopSent: false, goSent: false, anchors: {}, held: [] };
};

const stoppedAt = (view: StatuesView, now: number) => view.stopAt !== null && now >= view.stopAt && (view.restartAt === null || now < view.restartAt);

// How Far Everyone Stands Still, Fading Before The Music
const stillnessOf = (view: StatuesView, now: number) => (stoppedAt(view, now) ? Math.min(ease((now - view.stopAt!) / fadeFor), view.restartAt === null ? 1 : ease((view.restartAt - now) / fadeFor)) : 0);

// Where The Lanterns, Fountains And Marble Figures Stand
const lanterns: readonly Spot[] = [[112, 132], [112, 560], [112, 1000], [240, 118], [690, 118], [1230, 118], [1700, 118], [1858, 452], [1858, 700]];
const fountains: readonly Spot[] = [[50, 330], [50, 800]];
const figures: readonly (readonly [x: number, pose: number])[] = [[318, 0], [432, 1], [546, 2], [1374, 3], [1488, 1], [1602, 0]];
const figureFoot = 112;

// A Wall Of Clipped Hedge, Lit Along Its Top
const hedge = (context: Paint, seed: number, left: number, top: number, width: number, height: number) => {
    const random = seeded(seed);
    block(context, terrain.shadow, left - 4, top + 8, width + 12, height + 6, 10);
    block(context, terrain.pine, left, top, width, height, 10);
    for (let leaf = 0; leaf < (width * height) / 420; leaf++) disc(context, random() < 0.5 ? terrain.crown : terrain.frond, left + 6 + random() * (width - 12), top + 5 + random() * (height - 10), between(random, 4, 8), between(random, 3, 5));
    block(context, alpha(terrain.leaf, alphas.soft), left + 3, top, width - 6, 7, 4);
};

// A Cone And A Ball Clipped From Box
const topiary = (context: Paint, x: number, y: number, size: number) => {
    shadow(context, x, y, 20 * size);
    block(context, terrain.tile, x - 13 * size, y - 16 * size, 26 * size, 16 * size, 3);
    shape(context, terrain.pine, [[x, y - 84 * size], [x + 20 * size, y - 14 * size], [x - 20 * size, y - 14 * size]]);
    shape(context, terrain.frond, [[x, y - 84 * size], [x - 1 * size, y - 14 * size], [x - 20 * size, y - 14 * size]]);
    disc(context, terrain.frond, x, y - 86 * size, 9 * size);
};

// A Marble Figure On Its Plinth, Lit From The Left
const figure = (context: Paint, x: number, y: number, pose: number) => {
    const [lit, shade, dark] = [terrain.cap, terrain.capShade, terrain.drift];
    shadow(context, x, y, 30);
    block(context, dark, x - 19, y - 24, 38, 24);
    block(context, shade, x - 19, y - 24, 22, 24);
    block(context, lit, x - 23, y - 28, 46, 6);
    block(context, dark, x - 23, y - 4, 46, 5);
    shape(context, shade, [[x - 15, y - 28], [x - 8, y - 66], [x + 8, y - 66], [x + 15, y - 28]]);
    shape(context, lit, [[x - 15, y - 28], [x - 8, y - 66], [x + 1, y - 66], [x - 3, y - 28]]);
    for (const fold of [2, 8]) line(context, dark, 1.5, [[x + fold * 0.7, y - 62], [x + fold, y - 30]]);
    const poses: readonly (readonly (readonly Spot[])[])[] = [
        [[[x - 9, y - 80], [x - 22, y - 92], [x - 20, y - 108]], [[x + 9, y - 80], [x + 17, y - 70], [x + 10, y - 60]]],
        [[[x - 9, y - 80], [x - 18, y - 68], [x - 4, y - 62]], [[x + 9, y - 80], [x + 18, y - 68], [x + 4, y - 62]]],
        [[[x - 9, y - 80], [x - 20, y - 70], [x - 17, y - 56]], [[x + 9, y - 80], [x + 24, y - 84], [x + 36, y - 88]]],
        [[[x - 9, y - 80], [x - 26, y - 82], [x - 38, y - 86]], [[x + 9, y - 80], [x + 20, y - 92], [x + 4, y - 98]]],
    ];
    const arms = poses[pose];
    line(context, shade, 6, arms[1]);
    shape(context, shade, [[x - 8, y - 62], [x - 11, y - 83], [x + 11, y - 83], [x + 8, y - 62]]);
    shape(context, lit, [[x - 8, y - 62], [x - 11, y - 83], [x + 2, y - 83], [x, y - 62]]);
    line(context, lit, 6, arms[0]);
    if (pose === 0) disc(context, lit, x - 20, y - 112, 7, 5);
    if (pose === 1) block(context, dark, x - 7, y - 72, 14, 18, 6);
    if (pose === 3) line(context, dark, 2, [[x - 38, y - 106], [x - 48, y - 86], [x - 38, y - 66]]);
    disc(context, shade, x + 1, y - 92, 7, 8);
    disc(context, lit, x - 1.5, y - 93, 5.5, 7);
};

// Roses Along A Box Edging, Most Asleep
const roses = (context: Paint, seed: number, count: number, spotAt: (share: number) => Spot) => {
    const random = seeded(seed);
    for (let rose = 0; rose < count; rose++) {
        const [x, y] = spotAt((rose + random() * 0.6) / count);
        disc(context, terrain.frond, x + between(random, -5, 5), y + between(random, -5, 5), 7, 5);
        disc(context, random() < 0.6 ? terrain.bloom : terrain.tile, x, y, 4.5, 4);
        disc(context, alpha(terrain.cap, alphas.faded), x - 1, y - 1, 1.6);
    }
};

// A Ring Of Earth, Parted By Four Little Paths
const ringGarden = (context: Paint, x: number, y: number) => {
    for (const [colour, size] of [[terrain.pine, 1.07], [terrain.timber, 1], [terrain.pine, 0.72], [terrain.grass, 0.65]] as const) disc(context, colour, x, y, 168 * size, 112 * size);
    for (const [alongX, alongY] of [[1, 0], [0, 1]]) block(context, terrain.grass, x - 13 - 170 * alongX, y - 13 - 114 * alongY, 26 + 340 * alongX, 26 + 228 * alongY, 4);
    roses(context, 344, 60, (share) => {
        const turn = ((Math.floor(share * 4) + 0.14 + 0.72 * ((share * 4) % 1)) * Math.PI) / 2;
        return [x + Math.cos(turn) * 142, y + Math.sin(turn) * 94];
    });
    for (let leaf = 0; leaf < 8; leaf++) {
        const turn = (leaf * Math.PI) / 4;
        for (const [colour, size] of [[terrain.pine, 1], [terrain.frond, 0.7]] as const) disc(context, colour, x + Math.cos(turn) * 44, y + Math.sin(turn) * 30, 24 * size, 9 * size, Math.atan2(Math.sin(turn) * 30, Math.cos(turn) * 44));
    }
    disc(context, terrain.bloom, x, y, 11, 9);
};

// Low Hedges Woven Into Two Loops, Lavender Between
const knotGarden = (context: Paint, x: number, y: number) => {
    block(context, terrain.lane, x - 200, y - 116, 400, 232, 18);
    const random = seeded(71);
    for (let sprig = 0; sprig < 150; sprig++) {
        const [spotX, spotY] = [x + between(random, -186, 186), y + between(random, -102, 102)];
        line(context, sprig % 3 ? "#7d6f9e" : terrain.frond, 4, [[spotX, spotY], [spotX + between(random, -3, 3), spotY - 9]]);
    }
    for (const [colour, width, lift] of [[terrain.shadow, 22, 5], [terrain.pine, 20, 0], [terrain.frond, 11, -3]] as const) {
        context.strokeStyle = colour;
        context.lineWidth = width;
        for (const side of [-1, 1]) {
            context.beginPath();
            context.ellipse(x + side * 62, y + lift, 118, 78, 0, 0, Math.PI * 2);
            context.stroke();
        }
        context.strokeRect(x - 200, y - 116 + lift, 400, 232);
    }
    for (const alongX of [-200, 0, 200]) for (const alongY of [-116, 116]) disc(context, terrain.frond, x + alongX, y + alongY - 4, 17, 15);
};

// Tulips In Rows, One Colour Each
const tulipRows = (context: Paint, x: number, y: number) => {
    for (const [row, colour] of [terrain.tile, terrain.gold, terrain.sail, terrain.bloom, terrain.lava].entries()) {
        const top = y - 104 + row * 48;
        block(context, terrain.timber, x - 196 + Math.abs(row - 2) * 26, top - 9, 392 - Math.abs(row - 2) * 52, 24, 12);
        for (let tulip = -176 + Math.abs(row - 2) * 26; tulip <= 176 - Math.abs(row - 2) * 26; tulip += 16) {
            line(context, terrain.frond, 3, [[x + tulip, top + 6], [x + tulip, top - 6]]);
            disc(context, colour, x + tulip, top - 9, 4.5, 6);
        }
    }
};

// An Eight Pointed Star Of Flower Beds
const starBeds = (context: Paint, x: number, y: number) => {
    const at = (turn: number, reach: number): Spot => [x + Math.cos(turn) * reach * 1.6, y + Math.sin(turn) * reach];
    const random = seeded(89);
    for (let point = 0; point < 8; point++) {
        const turn = (point * Math.PI) / 4;
        const corners = [at(turn, 28), at(turn - 0.3, 68), at(turn, 124), at(turn + 0.3, 68)];
        shape(context, terrain.pine, corners.map(([cornerX, cornerY]): Spot => [x + (cornerX - x) * 1.08, y + (cornerY - y) * 1.08 + 3]));
        shape(context, terrain.timber, corners);
        for (let flower = 0; flower < 26; flower++) {
            const reach = between(random, 36, 112);
            const spread = 0.24 * Math.min((reach - 28) / 40, (124 - reach) / 56);
            const [flowerX, flowerY] = at(turn + between(random, -spread, spread), reach);
            disc(context, terrain.frond, flowerX + 2, flowerY + 2, 6, 4);
            disc(context, point % 2 ? terrain.gold : terrain.sail, flowerX, flowerY, 4, 3.5);
        }
    }
    disc(context, terrain.pine, x, y, 30, 19);
    disc(context, terrain.frond, x, y - 3, 24, 15);
};

// A Striped Lawn, Each With Its Own Garden
const parterre = (context: Paint, kind: number, left: number, top: number, width: number, height: number) => {
    const [middleX, middleY] = [left + width / 2, top + height / 2];
    block(context, terrain.shadow, left - 5, top - 2, width + 12, height + 10, 46);
    block(context, terrain.pine, left, top, width, height, 42);
    block(context, terrain.frond, left + 3, top + 2, width - 8, height - 8, 40);
    context.save();
    context.beginPath();
    context.roundRect(left + 12, top + 12, width - 24, height - 24, 32);
    context.clip();
    context.fillStyle = terrain.grass;
    context.fillRect(left, top, width, height);
    context.fillStyle = alpha(terrain.meadow, alphas.others);
    for (let stripe = 0; stripe < width + height; stripe += 92) {
        context.beginPath();
        context.moveTo(left + stripe, top);
        context.lineTo(left + stripe + 46, top);
        context.lineTo(left + stripe + 46 - height, top + height);
        context.lineTo(left + stripe - height, top + height);
        context.fill();
    }
    context.restore();
    if (kind === 0) ringGarden(context, middleX, middleY);
    if (kind === 1) knotGarden(context, middleX, middleY);
    if (kind === 2) tulipRows(context, middleX, middleY);
    if (kind === 3) starBeds(context, middleX, middleY);
};

// The Palace Gate, Open In The Middle
const gate = (context: Paint) => {
    const pier = (y: number) => {
        shadow(context, 1880, y, 34);
        block(context, terrain.drift, 1856, y - 84, 48, 84, 3);
        block(context, terrain.capShade, 1856, y - 84, 26, 84, 3);
        block(context, terrain.cap, 1850, y - 92, 60, 11, 3);
        block(context, terrain.drift, 1850, y - 8, 60, 9, 3);
        disc(context, terrain.cap, 1880, y - 102, 12);
        disc(context, terrain.capShade, 1884, y - 99, 8);
    };
    hedge(context, 53, 1862, 120, 36, 240);
    hedge(context, 59, 1862, 660, 36, 280);
    pier(150);
    pier(448);
    // Its Wings Stand Open, Gold Along Their Tops
    for (const [hinge, way] of [[452, -1], [682, 1]]) {
        for (let bar = 0; bar < 5; bar++) line(context, colours.chrome, 4, [[1852 - bar * 11, hinge + way * bar * 5], [1852 - bar * 11, hinge + way * bar * 5 - 56 - bar * 3]]);
        line(context, terrain.gold, 4, [[1856, hinge - 56], [1804, hinge + way * 24 - 70]]);
        line(context, colours.chrome, 4, [[1856, hinge - 14], [1804, hinge + way * 24 - 14]]);
    }
    pier(696);
    pier(990);
};

// The Palace Garden At Night, Its Lanterns Still Dark
const paintGarden = (context: Paint) => {
    const random = seeded(19);
    context.fillStyle = terrain.slab;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Raked Gravel
    for (let pebble = 0; pebble < 1500; pebble++) disc(context, random() < 0.5 ? alpha(terrain.sail, alphas.faded) : alpha(terrain.stone, alphas.soft), random() * boardWidth, random() * boardHeight, between(random, 1.2, 2.8), between(random, 1, 2));
    for (const [kind, left, top] of [[0, 206, 138], [1, 1054, 138], [2, 206, 612], [3, 1054, 612]]) parterre(context, kind, left, top, 660, 362);
    // A Compass Laid In The Crossing
    disc(context, terrain.shadow, 960, 559, 118);
    disc(context, terrain.rock, 960, 556, 116);
    disc(context, terrain.slab, 960, 556, 102);
    for (let point = 0; point < 8; point++) {
        const turn = (point * Math.PI) / 4;
        const reach = point % 2 ? 62 : 96;
        const tip: Spot = [960 + Math.cos(turn) * reach, 556 + Math.sin(turn) * reach];
        for (const [side, colour] of [[-1, terrain.sand], [1, terrain.crag]] as const) shape(context, colour, [[960, 556], tip, [960 + Math.cos(turn + side * 0.4) * 30, 556 + Math.sin(turn + side * 0.4) * 30]]);
    }
    // The Terrace, Two Steps Above The Garden
    for (const [width, colour] of [[112, terrain.shadow], [104, terrain.drift], [88, terrain.capShade], [80, terrain.drift], [66, terrain.capShade]] as const) block(context, colour, -20, 0, width + 20, boardHeight, 0);
    for (let y = 60; y < boardHeight; y += 120) line(context, terrain.shadow, 2, [[0, y], [104, y]], "butt");
    for (const [x, y] of fountains) fountain(context, x, y, 0.8);
    hedge(context, 41, 104, -10, 1676, 96);
    hedge(context, 43, 104, 1004, 1676, 96);
    roses(context, 47, 90, (share) => [120 + share * 1640, 1010 + 5 * Math.sin(share * 60)]);
    for (const [x, pose] of figures) figure(context, x, figureFoot, pose);
    for (const [x, y, size] of [[176, 120, 1], [628, 112, 0.9], [1296, 112, 0.9], [1738, 130, 1], [60, 180, 0.9], [60, 600, 0.9], [60, 1010, 0.9]]) topiary(context, x, y, size);
    nightfall(context, 0.36, 0.2);
    finishLine(context, finishX);
    gate(context);
    for (const [x, y] of lanterns) lamp(context, x, y, 46, false);
    vignette(context, 0.4);
};

// Every Lantern's Light While The Music Plays
const paintWarmth = (context: Paint) => {
    for (const [x, y] of lanterns) {
        drawGlow(context, x, y - 54, 120, colours.warning);
        drawGlow(context, x, y - 54, 44, colours.warning);
        disc(context, colours.warning, x, y - 54, 6, 7);
    }
};

// Cold Moonlight Falls In Shafts, Every Figure Wakes
const paintCold = (context: Paint) => {
    context.fillStyle = alpha(colours.accent, 0.11);
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (const [x, width] of [[180, 150], [560, 260], [1010, 180], [1400, 300]]) shape(context, alpha(colours.accent, 0.07), [[x + 330, 0], [x + 330 + width, 0], [x + width * 1.2, boardHeight], [x - width * 0.2, boardHeight]]);
    for (const [x, y] of lanterns) {
        drawGlow(context, x, y - 54, 60, colours.accent);
        disc(context, colours.accent, x, y - 54, 5, 6);
    }
    for (const [x] of figures) {
        drawGlow(context, x, figureFoot - 70, 84, colours.accent);
        for (const side of [-4, 1]) disc(context, terrain.cap, x + side, figureFoot - 93, 1.8);
    }
};

// Petals And Fireflies, Gone While Everyone Stands Still
const drawLife = (context: Paint, now: number, strength: number) => {
    for (let petal = 0; petal < 26; petal++) {
        const blown = (now / (21000 + petal * 900) + petal * 0.381) % 1;
        disc(context, alpha(terrain.bloom, 0.55 * strength * Math.sin(blown * Math.PI)), 120 + blown * 1600, 130 + ((petal * 277) % 840) + Math.sin(now / 1100 + petal) * 26, 5, 2.6, now / 800 + petal);
    }
    for (let firefly = 0; firefly < 14; firefly++) {
        const glow = Math.max(0, Math.sin(now / 620 + firefly * 2.4)) * strength;
        if (glow > 0) disc(context, alpha(terrain.crop, glow), 200 + ((firefly * 431) % 1500) + Math.sin(now / 1900 + firefly) * 60, (firefly % 2 ? 986 : 128) + Math.sin(now / 1300 + firefly * 2) * 24, 3);
    }
};

// The Cue Fades In At Go, Blue While Running, Amber To Freeze
const drawStatus = (context: CanvasRenderingContext2D, view: StatuesView, now: number) => {
    const playing = !stoppedAt(view, now);
    context.globalAlpha = ease((now - view.goAt) / fadeFor);
    drawMusicCue(context, playing ? "Keep running" : "Freeze", playing ? colours.accent : colours.warning, playing ? colours.tonal : colours.warningTonal, playing, now);
    context.globalAlpha = 1;
};

export default {
    id: "statues",
    title: "Statues",
    rule: "Run while the music plays, freeze when it stops",
    blurb: "Caught moving, back to the start",
    track: "dance",
    mouse: "run",
    noticeTop: belowCue,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: startsOf(slots),
        caught: Object.fromEntries(slots.map((slot) => [slot, 0])),
        caughtAt: {},
        finished: {},
        progress: Object.fromEntries(slots.map((slot) => [slot, 0])),
        wasAway: {},
        ...cycleOf(random, goAt),
    }),

    tick: (game, now, positions, lags, effects) => {
        for (const slot of game.away ?? []) game.wasAway[slot] = true;
        // Every Page Hears The Stop And The Restart Together
        if (!game.stopSent && now >= game.stopAt - lead) {
            game.stopSent = true;
            effects.push({ kind: "sound", name: "signal", at: game.stopAt });
        }
        if (!game.goSent && now >= game.restartAt - lead) {
            game.goSent = true;
            effects.push({ kind: "sound", name: "go", at: game.restartAt });
        }
        if (now >= game.restartAt) Object.assign(game, cycleOf(game.random, game.restartAt));
        const stopped = now >= game.stopAt;
        for (const slot of game.slots) {
            const position = positions[slot];
            if (!position || game.finished[slot] !== undefined || game.held.includes(slot)) continue;
            // Judged From The Stop Plus Reaction Plus Lag, Then Held To 12 Px
            if (stopped && now >= game.stopAt + reaction + lagOf(lags, slot)) {
                const anchor = (game.anchors[slot] ??= { x: position.x, y: position.y });
                if (apart(anchor, position) > still) {
                    const home = game.starts[slot];
                    game.caught[slot] += 1;
                    game.caughtAt[slot] = now;
                    game.held.push(slot);
                    game.progress[slot] = 0;
                    effects.push({ slot, kind: "snap", x: home.x, y: home.y }, { kind: "sound", name: "out", slot });
                    continue;
                }
            }
            game.progress[slot] = progressOf(position.x);
            if (position.x >= finishX) {
                // The Finish As That Player Saw It, Their Lag Taken Off
                game.finished[slot] = Math.round(now - game.goAt - lagOf(lags, slot));
                effects.push({ kind: "sound", name: "finish" });
            }
        }
    },

    // Stop And Restart Reach The View 150 Ms Ahead, Never Sooner
    view: (game, now) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        music: now >= game.goAt && (now < game.stopAt || now >= game.restartAt),
        stopAt: now >= game.stopAt - lead ? game.stopAt : null,
        restartAt: now >= game.restartAt - lead ? game.restartAt : null,
        starts: game.starts,
        finished: game.finished,
        progress: game.progress,
        held: game.held,
    }),

    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.caughtAt[slot] ?? -Infinity) + caughtFor).map((slot) => [slot, { stunned: true }])),

    // Finishers Rest Past The Line, The Caught Wait Home Until The Music
    control: (view, slot) => ({ mode: "run", at: view.starts[slot], speed, frozen: view.finished[slot] !== undefined || view.held.includes(slot) }),

    // Runs, Slows To Think, Freezes After The Stop, Sometimes Late
    bot: (view, page) => {
        const stop = view.stopAt;
        if (view.finished[page.slot] !== undefined || view.held.includes(page.slot) || page.now < view.goAt) return null;
        if (stop !== null && page.now >= stop + 100 + page.luck(`stop ${stop}`) * 300 && (view.restartAt === null || page.now < view.restartAt)) return null;
        return page.luck(`think ${Math.floor(page.now / 700)}`) < 0.2 ? null : { x: finishX + 150, y: view.starts[page.slot].y };
    },

    draw: (context, view, page) => {
        const stillness = stillnessOf(view, page.now);
        drawLayer(context, "statues", "garden", paintGarden);
        // The Fountains Dance With The Music
        for (const [x, y] of fountains) spray(context, x, y, 0.8, page.now, (1 - stillness) * (0.7 + 0.3 * Math.sin(page.now / 240)));
        drawLife(context, page.now, 1 - stillness);
        for (const [paint, role, strength] of [[paintWarmth, "statuesWarm", 1 - stillness], [paintCold, "statuesCold", stillness]] as const) {
            if (strength <= 0) continue;
            context.globalAlpha = strength;
            drawLayer(context, role, "light", paint);
        }
        context.globalAlpha = 1;
        drawRim(context, colours.warning, stillness);
        if (page.now >= view.goAt) drawStatus(context, view, page.now);
    },

    scoreOf: (view, slot) => (view.finished[slot] !== undefined ? "Done" : `${Math.floor((view.progress[slot] ?? 0) * 100)}%`),

    done: (game, now) => now >= game.endsAt || game.slots.every((slot) => game.finished[slot] !== undefined || game.away?.has(slot)),

    // Finishers By Time, Then Everyone Else By How Far They Got
    standings: (game) => game.slots.map((slot) => ({ slot, score: game.finished[slot] !== undefined ? 1000000 - game.finished[slot] : game.progress[slot] * 1000 })),

    // Fewest Catches, The Furthest Run Wins A Tie
    resultOf: (game, slot) => (game.finished[slot] !== undefined ? durationText(game.finished[slot]) : `${Math.floor(game.progress[slot] * 100)}% of the Way`),

    award: (game) => ({
        title: "Stone Cold",
        lines: ["Did not move a muscle", "A statue among statues"],
        lowest: true,
        entries: game.slots.filter((slot) => !game.wasAway[slot]).map((slot) => ({ slot, value: game.caught[slot], weight: game.progress[slot], text: countText(game.caught[slot], "Catch", "Catches") })),
    }),
} satisfies MiniGame<StatuesGame, StatuesView>;

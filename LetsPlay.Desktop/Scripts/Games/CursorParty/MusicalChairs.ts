import type { DrawPage, Effect, Lags, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import { openFor, runnerRadius } from "../Runner.ts";
import { block, disc, line, type Paint, shape, shadow, type Spot, vignette } from "../Scenery.ts";
import { alpha, belowCue, boardHeight, boardWidth, colours, drawGlow, drawLayer, drawMusicCue, drawShadows, durationText, ease, edge, fadeFor, hudHeight, strokes, terrain } from "../Theme.ts";

// A Chair, Its Sitter, And Touches Racing For It
export interface Chair extends Point {
    slot: number | null;
    claimedAt: number | null;
    claims: { slot: number; seen: number }[];
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface MusicalChairsGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    starts: { [slot: number]: Point };
    round: number;

    // Out This Round, And Out At The Last Stop
    out: number[];
    justOut: number[];
    winner: number | null;
    roundOver: boolean;

    // The Stop Stays Hidden Until 150 Ms Before It
    musicAt: number;
    stopAt: number;
    chairs: Chair[];
    judgedAt: number | null;
    nextAt: number | null;
    points: BySlot;
    quickest: { [slot: number]: number | undefined };
}

export interface MusicalChairsView {
    endsAt: number;
    music: boolean;
    goAt: number;
    starts: { [slot: number]: Point };
    round: number;
    musicAt: number;
    stopAt: number | null;
    chairs: { x: number; y: number; slot: number | null }[];
    judgedAt: number | null;
    nextAt: number | null;
    out: number[];
    justOut: number[];
    winner: number | null;
    roundOver: boolean;
    points: BySlot;
}

type SetFields = Pick<MusicalChairsGame, "musicAt" | "stopAt" | "chairs" | "judgedAt" | "nextAt" | "justOut" | "winner" | "roundOver">;

export const length = 45000;
export const musicFor: [number, number] = [3000, 6000];
export const stopLead = 150;
export const chairRadius = 44;
export const chairGap = 200;

// A Chair Never Lands Under A Runner Still In
export const chairClear = 160;
export const chairsFor = 5000;
export const claimFor = 100;
export const rewindCap = 150;
export const outFor = 1500;

// The Last Stop Leaves 2 S To Sit
export const lastStopRoom = 2000;

// A Quarter Of Those Still In Go Out A Set, Rounded Up: Two From 5, Three From 9, So 10 Finish A Round
export const outOf = (left: number) => Math.ceil(left / 4);

// Chairs Stay Clear Of The Music Pill And Score Pills
const area = { left: edge + chairRadius, right: boardWidth - edge - chairRadius, top: belowCue + chairRadius, bottom: boardHeight - hudHeight - chairRadius };

const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);

const lagOf = (lags: Lags, slot: number) => Math.min(Math.max(lags[slot] ?? 0, 0), rewindCap);

// Rivals Outlasted: Banked, Plus This Round's Outs While Still In
export const pointsOf = (game: Pick<MusicalChairsView, "points" | "out">, slot: number) => (game.points[slot] ?? 0) + (game.out.includes(slot) ? 0 : game.out.length);

// Music For A Hidden 3 To 6 S
const setOf = (random: Random, now: number, endsAt: number): SetFields => ({
    musicAt: now,
    stopAt: Math.round(now + between(random, musicFor[0], Math.max(musicFor[0], Math.min(musicFor[1], endsAt - lastStopRoom - now)))),
    chairs: [],
    judgedAt: null,
    nextAt: null,
    justOut: [],
    winner: null,
    roundOver: false,
});

// Anywhere, Near Or Far: A Random Spot Kept Unless Within 200 Px Of A Chair Or 160 Px Of A Runner Still In, 200 Tries, Then The Last Tried
const spotFor = (random: Random, runners: Point[], chairs: Point[]) => {
    let spot: Point = { x: area.left, y: area.top };
    for (let attempt = 0; attempt < 200; attempt++) {
        spot = { x: Math.round(between(random, area.left, area.right)), y: Math.round(between(random, area.top, area.bottom)) };
        if (!chairs.some((chair) => apart(chair, spot) < chairGap) && !runners.some((runner) => apart(runner, spot) < chairClear)) return spot;
    }
    return spot;
};

// A Chair For All But A Quarter Of Those Still In, At Least One
const placeChairs = (game: MusicalChairsGame, positions: Positions) => {
    const present = game.slots.filter((slot) => !game.out.includes(slot) && !game.away?.has(slot));
    const runners = present.flatMap((slot) => positions[slot] ?? []);
    for (let count = Math.max(1, present.length - outOf(present.length)); count > 0; count--) game.chairs.push({ ...spotFor(game.random, runners, game.chairs), slot: null, claimedAt: null, claims: [] });
};

// Touches Count When Their Player Saw Them
const claimChairs = (game: MusicalChairsGame, now: number, positions: Positions, lags: Lags) => {
    for (const slot of game.slots) {
        const position = positions[slot];
        if (!position || game.out.includes(slot) || game.chairs.some((chair) => chair.slot === slot || chair.claims.some((claim) => claim.slot === slot))) continue;
        const seen = Math.max(game.stopAt, now - lagOf(lags, slot));
        if (seen >= game.stopAt + chairsFor) continue;
        const chair = game.chairs.filter((candidate) => candidate.slot === null && apart(candidate, position) < chairRadius + runnerRadius).sort((first, second) => apart(first, position) - apart(second, position))[0];
        if (!chair) continue;
        chair.claimedAt ??= now;
        chair.claims.push({ slot, seen });
    }
};

// The Earliest Touch Sits, Once Nobody Slower Can Beat It
const seatClaims = (game: MusicalChairsGame, now: number, lags: Lags, effects: Effect[]) => {
    for (const chair of game.chairs) {
        if (chair.slot !== null || chair.claimedAt === null) continue;
        const first = chair.claims.reduce((best, claim) => (claim.seen < best.seen ? claim : best));
        if (now < chair.claimedAt + openFor(lags, game.slots, first.slot, claimFor)) continue;
        chair.slot = first.slot;
        chair.claims = [];
        game.quickest[first.slot] = Math.min(game.quickest[first.slot] ?? Infinity, first.seen - game.stopAt);
        effects.push({ slot: first.slot, kind: "snap", x: chair.x, y: chair.y }, { kind: "sound", name: "seat", slot: first.slot });
    }
};

// Those Without A Chair Are Out, Outlasting Everyone Out Before
const judge = (game: MusicalChairsGame, now: number, effects: Effect[]) => {
    const sitting = game.chairs.map((chair) => chair.slot);
    game.justOut = game.slots.filter((slot) => !game.out.includes(slot) && !sitting.includes(slot));
    for (const slot of game.justOut) {
        game.points[slot] += game.out.length;
        effects.push({ kind: "sound", name: "out", slot });
    }
    game.out.push(...game.justOut);
    const left = game.slots.filter((slot) => !game.out.includes(slot));
    game.roundOver = left.length <= 1;
    game.winner = left.length === 1 ? left[0] : null;
    game.judgedAt = now;
    game.nextAt = now + outFor;
};

// Survivors Bank Their Rivals Outlasted, Then Everyone Is Back
const newRound = (game: MusicalChairsGame) => {
    for (const slot of game.slots) if (!game.out.includes(slot)) game.points[slot] += game.out.length;
    game.out = [];
    game.round += 1;
};

const playingAt = (view: MusicalChairsView, now: number) => view.nextAt === null && now >= view.musicAt && (view.stopAt === null || now < view.stopAt);

// What The Pill Says, In Sentence Case Like A Notice
const statusOf = (view: MusicalChairsView, now: number, nameOf: (slot: number) => string) => {
    if (playingAt(view, now)) return "Keep moving";
    if (view.judgedAt === null) return "Grab a chair";
    if (view.roundOver) return view.winner === null ? "Nobody is left" : `${nameOf(view.winner)} wins round ${view.round}`;
    if (view.justOut.length === 1) return `${nameOf(view.justOut[0])} is out`;
    return view.justOut.length ? `${view.justOut.length} players are out` : "Everyone sat";
};

const gramophone: Spot = [452, 150];

// A Grand Piano From Above, Its Lid Up
const paintPiano = (context: Paint, x: number, y: number) => {
    for (const [offsetX, offsetY, colour] of [[6, 10, terrain.shadow], [0, 0, colours.chrome]] as const) {
        context.fillStyle = colour;
        context.beginPath();
        context.moveTo(x - 62 + offsetX, y - 30 + offsetY);
        context.lineTo(x + 44 + offsetX, y - 30 + offsetY);
        context.bezierCurveTo(x + 84 + offsetX, y - 30 + offsetY, x + 74 + offsetX, y + 6 + offsetY, x + 34 + offsetX, y + 8 + offsetY);
        context.bezierCurveTo(x + offsetX, y + 12 + offsetY, x - 6 + offsetX, y + 34 + offsetY, x - 40 + offsetX, y + 34 + offsetY);
        context.lineTo(x - 62 + offsetX, y + 34 + offsetY);
        context.fill();
    }
    shape(context, terrain.gold, [[x - 34, y - 24], [x + 42, y - 24], [x + 54, y - 8], [x + 14, y + 2], [x - 34, y + 24]]);
    context.strokeStyle = terrain.timber;
    context.lineWidth = 1;
    context.beginPath();
    for (let string = 0; string < 9; string++) {
        context.moveTo(x - 34, y - 20 + string * 5);
        context.lineTo(x + 46 - string * 8, y - 20 + string * 4);
    }
    context.stroke();
    block(context, terrain.sail, x - 60, y - 27, 12, 58, 1);
    for (let key = 0; key < 8; key++) block(context, colours.chrome, x - 60, y - 24 + key * 7, 7, 3, 0);
};

// A Double Bass Leaning In Its Stand
const paintBass = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 20);
    block(context, terrain.timber, x - 2.5, y - 92, 5, 46, 1);
    disc(context, terrain.tile, x, y - 20, 21, 19);
    disc(context, terrain.tile, x, y - 45, 15, 14);
    disc(context, terrain.crop, x - 3, y - 22, 14, 13);
    disc(context, terrain.crop, x - 2, y - 45, 9, 9);
    block(context, colours.chrome, x - 2, y - 80, 4, 52, 1);
    for (const side of [-9, 7]) block(context, colours.chrome, x + side, y - 32, 2, 10, 1);
};

// A Gramophone On Its Table, Its Horn Drawn Live
const paintGramophone = (context: Paint, x: number, y: number) => {
    shadow(context, x, y + 4, 42);
    for (const leg of [-30, 24]) block(context, terrain.timber, x + leg, y - 14, 6, 18, 1);
    block(context, terrain.trunk, x - 38, y - 20, 76, 9, 3);
    block(context, terrain.timber, x - 30, y - 44, 60, 25, 4);
    block(context, terrain.gold, x - 30, y - 24, 60, 3, 0);
    disc(context, colours.chrome, x - 4, y - 46, 25, 9);
};

// The Horn Swells A Little With The Music
const drawHorn = (context: Paint, x: number, y: number, now: number, lively: number) => {
    const turn = now / 300;
    if (lively > 0) line(context, alpha("#ffffff", 0.35 * lively), strokes.hair, [[x - 4 + Math.cos(turn) * 8, y - 46 + Math.sin(turn) * 3], [x - 4 + Math.cos(turn) * 21, y - 46 + Math.sin(turn) * 7.4]]);
    disc(context, terrain.tile, x - 4, y - 46, 6, 2.4);
    const swell = 1 + lively * 0.05 * Math.sin(now / 140);
    line(context, terrain.gold, 5, [[x + 12, y - 46], [x + 32, y - 52], [x + 26, y - 72]]);
    context.save();
    context.translate(x + 24, y - 74);
    context.rotate(0.45);
    context.scale(swell, swell);
    shape(context, terrain.gold, [[-3, 8], [3, 8], [26, -26], [-26, -26]]);
    shape(context, terrain.shadow, [[0, 8], [3, 8], [26, -26], [6, -26]]);
    disc(context, colours.warning, 0, -27, 27, 10);
    disc(context, terrain.timber, 0, -27, 21, 7);
    context.restore();
};

const paintPalm = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 22);
    shape(context, terrain.tile, [[x - 17, y - 28], [x + 17, y - 28], [x + 12, y], [x - 12, y]]);
    block(context, terrain.thatch, x - 19, y - 32, 38, 6, 2);
    for (const [turn, reach] of [[-2.9, 40], [-2.3, 46], [-1.75, 50], [-1.3, 50], [-0.8, 46], [-0.2, 40]]) line(context, turn < -1.5 ? terrain.frond : terrain.moss, 7, [[x, y - 32], [x + Math.cos(turn) * reach * 0.6, y - 34 + Math.sin(turn) * reach], [x + Math.cos(turn) * reach, y - 32 + Math.sin(turn) * reach * 0.7]]);
};

// The Ballroom, Painted Once
const paintBallroom = (context: Paint) => {
    const random = seeded(101);
    context.fillStyle = terrain.timber;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Parquet Laid In Points, Plank By Plank
    const wide = 96;
    for (let column = 0; column < 20; column++) {
        for (let row = -2; row < 46; row++) {
            const [left, top, lean] = [column * wide, row * 26, column % 2 ? -44 : 44];
            const from = column % 2 ? top + 44 : top;
            shape(context, alpha(random() < 0.6 ? terrain.trunk : terrain.plank, between(random, 0.16, 0.5)), [[left + 1, from], [left + wide - 1, from + lean], [left + wide - 1, from + lean + 24], [left + 1, from + 24]]);
        }
    }
    context.fillStyle = "rgba(0, 0, 0, 0.2)";
    context.fillRect(0, 0, boardWidth, boardHeight);
    // An Inlaid Border And A Compass In The Middle
    for (const [inset, width, colour] of [[20, 26, terrain.timber], [20, 3, terrain.gold], [34, 1.5, terrain.gold]] as const) {
        context.lineWidth = width;
        context.strokeStyle = alpha(colour, 0.55);
        context.strokeRect(inset, 88 + inset, boardWidth - inset * 2, boardHeight - 88 - inset * 2);
    }
    context.globalAlpha = 0.5;
    const centre: Spot = [boardWidth / 2, 590];
    for (const [radius, width] of [[212, 4], [196, 2], [92, 3]]) {
        context.lineWidth = width;
        context.strokeStyle = terrain.gold;
        context.beginPath();
        context.arc(...centre, radius, 0, Math.PI * 2);
        context.stroke();
    }
    for (let ray = 0; ray < 8; ray++) {
        const at = (turn: number, reach: number): Spot => [centre[0] + Math.cos(((ray + turn) * Math.PI) / 4) * reach, centre[1] + Math.sin(((ray + turn) * Math.PI) / 4) * reach];
        const reach = ray % 2 ? 140 : 188;
        shape(context, terrain.plank, [at(0, reach), at(-0.5, 58), at(0, 0)]);
        shape(context, terrain.timber, [at(0, reach), at(0.5, 58), at(0, 0)]);
    }
    context.globalAlpha = 1;
    // Dance Steps Laid In Brass, Two Waltzes In The Corners
    for (const [x, y, way] of [[330, 850, 1], [1590, 330, -1]]) {
        context.strokeStyle = alpha(terrain.gold, 0.25);
        context.lineWidth = strokes.thin;
        context.setLineDash([10, 12]);
        context.beginPath();
        context.ellipse(x, y, 112, 78, 0, 0, Math.PI * 2);
        context.stroke();
        context.setLineDash([]);
        for (let step = 0; step < 8; step++) {
            const turn = way * step * (Math.PI / 4);
            const [footX, footY] = [x + Math.cos(turn) * 112, y + Math.sin(turn) * 78];
            const tilt = Math.atan2(Math.cos(turn) * 78 * way, -Math.sin(turn) * 112 * way);
            const [aheadX, aheadY] = [Math.cos(tilt), Math.sin(tilt)];
            const side = step % 2 ? 11 : -11;
            disc(context, alpha(terrain.gold, 0.42), footX - aheadY * side, footY + aheadX * side, 14, 6.5, tilt);
            disc(context, alpha(terrain.gold, 0.42), footX - aheadY * side - aheadX * 20, footY + aheadX * side - aheadY * 20, 5.5, 5, tilt);
        }
    }
    // Petals And A Few Sheets Of Music Underfoot
    for (let petal = 0; petal < 70; petal++) disc(context, alpha(petal % 3 ? terrain.tile : terrain.bloom, 0.5), random() * boardWidth, between(random, 130, 1060), 6, 3.5, random() * 3);
    for (const [x, y, turn] of [[1250, 210, 0.3], [1730, 220, -0.4], [1180, 250, -0.2], [240, 420, 0.5]]) {
        context.save();
        context.translate(x, y);
        context.rotate(turn);
        block(context, terrain.shadow, -15, -18, 36, 44, 2);
        block(context, alpha(terrain.sail, 0.75), -18, -22, 36, 44, 2);
        for (let stave = 0; stave < 4; stave++) block(context, terrain.slate, -13, -15 + stave * 9, 26, 1.5, 0);
        for (const [alongX, alongY] of [[-8, -12], [2, -5], [8, 4], [-4, 12]]) disc(context, terrain.shade, alongX, alongY, 2.5, 2);
        context.restore();
    }
    // Velvet Along The Back, Swags Above It
    block(context, terrain.shadow, 0, 70, boardWidth, 34, 0);
    block(context, terrain.tile, 0, 0, boardWidth, 88, 0);
    block(context, "rgba(30, 8, 22, 0.42)", 0, 0, boardWidth, 88, 0);
    for (let fold = 0; fold < boardWidth / 24; fold++) {
        block(context, alpha("#000000", 0.2), fold * 24, 0, 9, 88, 0);
        block(context, alpha(terrain.bloom, 0.12), fold * 24 + 13, 0, 4, 88, 0);
    }
    for (let swag = 0; swag < 10; swag++) {
        const middle = swag * 192 + 96;
        for (const [drop, colour] of [[48, terrain.gold], [43, terrain.tile], [30, "rgba(0, 0, 0, 0.16)"]] as const) disc(context, colour, middle, -4, 98, drop);
        block(context, terrain.gold, middle - 99, 0, 6, 52, 2);
        disc(context, terrain.gold, middle - 96, 54, 6, 8);
    }
    block(context, terrain.gold, 0, 85, boardWidth, 3, 0);
    // The Band's Low Stage, Its Music Stands And Lamps
    block(context, terrain.shadow, 1296, 86, 388, 82, 16);
    block(context, terrain.timber, 1290, 84, 388, 76, 14);
    block(context, terrain.trunk, 1290, 84, 388, 68, 14);
    block(context, alpha(terrain.timber, 0.6), 1298, 90, 372, 54, 10);
    block(context, alpha(terrain.gold, 0.7), 1300, 149, 368, 2.5, 1);
    paintPiano(context, 1582, 112);
    paintBass(context, 1450, 142);
    for (const x of [1330, 1386]) {
        block(context, colours.chrome, x - 1.5, 110, 3, 34, 0);
        shape(context, terrain.slate, [[x - 15, 92], [x + 15, 92], [x + 12, 114], [x - 12, 114]]);
        block(context, terrain.sail, x - 9, 95, 18, 14, 1);
        drawGlow(context, x, 100, 44, colours.warning);
    }
    paintGramophone(context, ...gramophone);
    for (const [x, y] of [[40, 190], [1880, 190], [38, 1064], [1882, 1064]]) paintPalm(context, x, y);
    // Sconces Between The Swags
    for (const x of [336, 720, 1200, 1728]) {
        block(context, terrain.gold, x - 2, 58, 4, 18, 1);
        for (const side of [-8, 8]) disc(context, colours.warning, x + side, 54, 4, 6);
        drawGlow(context, x, 56, 100, colours.warning);
    }
    vignette(context, 0.46);
};

// Up As The Music Starts, Down At The Stop
const swingFor = 600;
const livelyAt = (view: MusicalChairsView, now: number) => (view.stopAt !== null && now >= view.stopAt ? 1 - ease((now - view.stopAt) / swingFor) : ease((now - view.musicAt) / swingFor));

// Chandeliers' Light Sways And Sparkles With The Music
const drawLights = (context: Paint, now: number, lively: number) => {
    for (const [index, x] of [400, 960, 1520].entries()) {
        const swing = Math.sin(now / 900 + index * 1.4) * lively;
        context.save();
        context.translate(x + swing * 60, 560 + Math.cos(now / 1250 + index) * 26 * lively);
        context.scale(1, 0.74);
        context.globalAlpha = 0.5 + 0.2 * lively;
        drawGlow(context, 0, 0, 380, colours.warning);
        context.restore();
    }
    if (lively <= 0) return;
    context.fillStyle = alpha(colours.warning, 0.26 * lively);
    context.beginPath();
    for (let spark = 0; spark < 54; spark++) {
        const ring = spark % 3;
        const angle = (spark / 54) * Math.PI * 2 * 3 + (now / (5200 + ring * 1500)) * (ring === 1 ? -1 : 1);
        const [x, y] = [960 + Math.cos(angle) * (380 + ring * 230), 570 + Math.sin(angle) * (190 + ring * 120)];
        context.moveTo(x + 6, y);
        context.ellipse(x, y, 6, 4, 0, 0, Math.PI * 2);
    }
    context.fill();
};

// Notes Rise From The Horn While It Plays
const drawNotes = (context: Paint, now: number, lively: number) => {
    for (let note = 0; note < 4; note++) {
        const share = (now / 2400 + note / 4) % 1;
        const [x, y] = [gramophone[0] + 60 + share * 90 + Math.sin(share * 9 + note) * 10, gramophone[1] - 92 + Math.sin(share * 5 + note * 2) * 12 + share * 26];
        context.globalAlpha = lively * Math.sin(share * Math.PI) * 0.8;
        disc(context, colours.accent, x, y, 6, 4.5, -0.4);
        line(context, colours.accent, strokes.hair, note % 2 ? [[x + 5, y - 1], [x + 5, y - 20]] : [[x + 5, y - 1], [x + 5, y - 20], [x + 14, y - 12]]);
    }
    context.globalAlpha = 1;
};

// The Round's Winner Stands In The Light Under Falling Paper
const drawWinner = (context: Paint, view: MusicalChairsView, page: DrawPage) => {
    const spot = view.winner === null ? undefined : page.positions?.[view.winner];
    if (!view.roundOver || view.judgedAt === null || !spot || view.winner === null) return;
    const age = page.now - view.judgedAt;
    context.globalAlpha = ease(age / fadeFor) * (1 - ease((age - outFor + swingFor) / swingFor));
    drawGlow(context, spot.x, spot.y, 190, terrain.cap);
    const random = seeded(view.round * 53);
    for (let paper = 0; paper < 36; paper++) {
        const [across, start, pace] = [between(random, -210, 210), between(random, -250, -90), between(random, 0.12, 0.2)];
        disc(context, [colours.warning, colours.accent, terrain.bloom, lookOf(view.winner).colour][paper % 4], spot.x + across + Math.sin(age / 260 + paper) * 14, spot.y + start + age * pace, 6, 3.4 * Math.abs(Math.cos(age / 170 + paper)) + 0.6, paper);
    }
    context.globalAlpha = 1;
};

// An Armchair From Above, Its Back To The Wall
const drawChair = (context: Paint, chair: MusicalChairsView["chairs"][number]) => {
    const free = chair.slot === null;
    const colour = free ? colours.accent : lookOf(chair.slot!).colour;
    disc(context, terrain.timber, chair.x, chair.y, chairRadius);
    disc(context, alpha(colour, 0.22), chair.x, chair.y, chairRadius);
    context.save();
    context.translate(chair.x, chair.y);
    context.rotate(Math.atan2(chair.y - 590, chair.x - boardWidth / 2));
    block(context, terrain.shadow, -24, -23, 54, 52, 12);
    block(context, terrain.trunk, -27, -25, 50, 50, 12);
    // A Taken Cushion Is Dark, So Its Sitter Stands Out
    block(context, free ? terrain.drift : colours.chrome, -23, -21, 40, 42, 13);
    block(context, alpha(colour, 0.5), -23, -21, 40, 42, 13);
    block(context, alpha("#ffffff", free ? 0.2 : 0.07), -19, -17, 24, 16, 8);
    for (const seam of [-11, 11]) line(context, terrain.shadow, strokes.hair, [[-3, 0], [seam - 3, -10], [seam * 1.6 - 3, -18]]);
    for (const seam of [-11, 11]) line(context, terrain.shadow, strokes.hair, [[-3, 0], [seam - 3, 10], [seam * 1.6 - 3, 18]]);
    disc(context, terrain.shadow, -3, 0, 3);
    for (const arm of [-25, 25]) line(context, terrain.plank, 6, [[24, arm], [-10, arm * 1.06]]);
    for (const spindle of [-16, -8, 0, 8, 16]) line(context, terrain.plank, 2.5, [[18, spindle], [31, spindle * 1.1]]);
    line(context, terrain.trunk, 10, [[24, -27], [40, 0], [24, 27]]);
    line(context, terrain.thatch, 6, [[24, -27], [40, 0], [24, 27]]);
    context.restore();
    // Free Chairs Ring Light Blue, Taken Ones Their Sitter's Colour
    context.lineWidth = strokes.bold;
    context.strokeStyle = colour;
    context.beginPath();
    context.arc(chair.x, chair.y, chairRadius - 3, 0, Math.PI * 2);
    context.stroke();
};

// Chairs Fade In At The Stop, Out Before The Music
const drawChairs = (context: CanvasRenderingContext2D, view: MusicalChairsView, now: number) => {
    if (view.stopAt === null || now < view.stopAt) return;
    const shown = ease((now - view.stopAt) / fadeFor) * (view.nextAt === null ? 1 : 1 - ease((now - view.nextAt + fadeFor) / fadeFor));
    if (shown <= 0) return;
    // The Room Dims, So The Chairs Stand Out
    context.fillStyle = alpha("#000000", 0.24 * shown);
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.globalAlpha = shown;
    drawShadows(
        context,
        view.chairs.map((chair) => ({ x: chair.x - chairRadius, y: chair.y - chairRadius, width: chairRadius * 2, height: chairRadius * 2, radius: chairRadius })),
    );
    for (const chair of view.chairs) drawChair(context, chair);
    context.globalAlpha = 1;
};

// The Cue Fades In At Go, Blue While Playing, Amber To Sit, Plain Once Judged
const drawStatus = (context: CanvasRenderingContext2D, view: MusicalChairsView, page: DrawPage) => {
    const now = page.now;
    const playing = playingAt(view, now);
    const sitting = !playing && view.judgedAt === null;
    const nameOf = (slot: number) => page.players?.find((player) => player.slot === slot)?.name ?? "";
    context.globalAlpha = ease((now - view.goAt) / fadeFor);
    drawMusicCue(context, statusOf(view, now, nameOf), playing ? colours.accent : sitting ? colours.warning : colours.text, playing ? colours.tonal : sitting ? colours.warningTonal : null, playing, now);
    context.globalAlpha = 1;
};

export default {
    id: "musicalChairs",
    title: "Musical Chairs",
    rule: "Grab a chair when the music stops",
    blurb: "Don't be the one left standing",
    track: "dance",
    mouse: "run",
    noticeTop: belowCue,

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        round: 1,
        out: [],
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        quickest: {},
        ...setOf(random, goAt, goAt + length),
    }),

    tick: (game, now, positions, lags, effects) => {
        // Chairs Go, Music Starts Again, Or A New Round
        if (game.nextAt !== null) {
            if (now < game.nextAt) return;
            if (game.roundOver) newRound(game);
            // Too Little Time Left For Another Set
            if (game.endsAt - lastStopRoom - now < musicFor[0]) game.endsAt = now;
            else Object.assign(game, setOf(game.random, now, game.endsAt));
            return;
        }
        // Chairs And Stop Cue 150 Ms Ahead On Every Page
        if (!game.chairs.length && now >= game.stopAt - stopLead) {
            placeChairs(game, positions);
            effects.push({ kind: "sound", name: "signal", at: game.stopAt });
        }
        if (now < game.stopAt) return;
        claimChairs(game, now, positions, lags);
        seatClaims(game, now, lags, effects);
        const racing = game.chairs.some((chair) => chair.slot === null && chair.claimedAt !== null);
        const taken = game.chairs.every((chair) => chair.slot !== null);
        // Chairs Filled, 5 S Plus Lag Cap, Or Time Up
        if ((!racing && (taken || now >= game.stopAt + chairsFor + rewindCap)) || now >= game.endsAt) judge(game, now, effects);
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        music: game.nextAt === null && now >= game.musicAt && now < game.stopAt,
        goAt: game.goAt,
        starts: game.starts,
        round: game.round,
        musicAt: game.musicAt,
        stopAt: now >= game.stopAt - stopLead ? game.stopAt : null,
        chairs: game.chairs.map(({ x, y, slot }) => ({ x, y, slot })),
        judgedAt: game.judgedAt,
        nextAt: game.nextAt,
        out: game.out,
        justOut: game.justOut,
        winner: game.winner,
        roundOver: game.roundOver,
        points: game.points,
    }),

    // Out Players Are Ghosts Until The Round Ends
    marks: (game) => Object.fromEntries(game.out.map((slot) => [slot, { ghost: true }])),

    // A Free Chair Catches You At Once
    control: (view, slot, now) => ({
        mode: "run",
        at: view.starts[slot],
        frozen: view.chairs.some((chair) => chair.slot === slot),
        holds: view.stopAt === null || now < view.stopAt || view.judgedAt !== null || view.out.includes(slot) ? undefined : view.chairs.filter((chair) => chair.slot === null).map(({ x, y }) => ({ x, y, radius: chairRadius })),
    }),

    // Wanders During Music, Runs Late To Free Chair, Maybe Farther
    bot: (view, { slot, now, at, luck }) => {
        if (view.out.includes(slot) || view.roundOver || view.nextAt !== null || now < view.goAt) return null;
        if (view.stopAt === null || now < view.stopAt) {
            const phase = luck("wander") * 6;
            return { x: boardWidth / 2 + Math.cos(now / 2400 + phase) * 520, y: boardHeight / 2 + Math.sin(now / 1700 + phase) * 260 };
        }
        if (now < view.stopAt + 250 + luck(`sit ${view.round}`) * 450) return null;
        const free = view.chairs.flatMap((chair, index) => (chair.slot === null ? [{ chair, worth: Math.hypot(chair.x - at.x, chair.y - at.y) + luck(`chair ${view.round} ${index}`) * 250 }] : []));
        const best = free.reduce<{ chair: { x: number; y: number }; worth: number } | null>((most, option) => (!most || option.worth < most.worth ? option : most), null);
        return best ? { x: best.chair.x, y: best.chair.y } : null;
    },

    draw: (context, view, page) => {
        drawLayer(context, "musicalChairs", "ballroom", paintBallroom);
        const lively = livelyAt(view, page.now);
        drawLights(context, page.now, lively);
        drawHorn(context, ...gramophone, page.now, lively);
        drawNotes(context, page.now, lively);
        drawChairs(context, view, page.now);
        drawWinner(context, view, page);
        if (page.now >= view.goAt) drawStatus(context, view, page);
    },

    outs: (view) => view.out,

    scoreOf: (view, slot) => String(pointsOf(view, slot)),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: pointsOf(game, slot) })),

    resultOf: (game, slot) => `${pointsOf(game, slot)} Outlasted`,

    award: (game) => ({
        title: "Quick Sit",
        lines: ["Sat before the music knew it stopped", "That chair never had a chance"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const quickest = game.quickest[slot];
            return quickest === undefined ? [] : [{ slot, value: quickest, text: durationText(quickest) }];
        }),
    }),
} satisfies MiniGame<MusicalChairsGame, MusicalChairsView>;

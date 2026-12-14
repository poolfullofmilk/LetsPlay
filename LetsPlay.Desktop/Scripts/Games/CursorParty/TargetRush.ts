import type { Control, Effect, MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { lookOf } from "../Players.ts";
import { between, pick, seeded } from "../Random.ts";
import { openFor } from "../Runner.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { block, bulbs, disc, fadeDown, house, lamp, line, pool, shadow, shape, stars, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, drawGlow, drawLayer, drawPop, drawShadows, ease, hudHeight, popFor, strokes, terrain } from "../Theme.ts";

// Size, Points And Life Of Each Kind
export const kinds = {
    big: { radius: 84, points: 1, life: 2600 },
    medium: { radius: 64, points: 2, life: 2600 },
    small: { radius: 46, points: 3, life: 2600 },
    gold: { radius: 54, points: 5, life: 3600 },
    bomb: { radius: 50, points: -3, life: 2000 },
};

// Targets Shrink To This Share Of Their Size, Then Vanish
export const shrinkTo = 0.35;

export type TargetKind = keyof typeof kinds;

// Moves Only With Speeds, Holds Claims From The First Click
export interface Target extends Point {
    id: number;
    kind: TargetKind;
    born: number;
    speedX?: number;
    speedY?: number;
    claimedAt?: number;
    claims?: { slot: number; seen: number }[];
    done?: boolean;
}

// The Points Or Miss That Rises Where A Click Landed
export interface Pop extends Point {
    text: string;
    at: number;
    slot: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface TargetRushGame extends MiniGameState {
    endsAt: number;
    random: Random;
    goAt: number;
    nextSpawnAt: number;
    nextId: number;
    targets: Target[];
    pops: Pop[];
    points: BySlot;
    hits: BySlot;
    clicks: BySlot;
    misses: BySlot;
    streaks: BySlot;
    lockedUntil: BySlot;
}

export interface TargetRushView {
    endsAt: number;
    targets: Target[];
    pops: Pop[];
    points: BySlot;
}

export const length = 45000;
export const spawnsPerSecond = 0.8;
export const claimWindow = 150;

// Targets Announced Ahead So Pages Show Them With The Host
export const spawnLead = 150;
export const missLock = 250;
const goldSpeed = 120;
const spotTries = 16;
const pointer: Control = { mode: "point" };

// Bounces Between Two Edges, Worked Out For Any Moment
const fold = (value: number, low: number, high: number) => {
    const span = high - low;
    const travelled = (((value - low) % (span * 2)) + span * 2) % (span * 2);
    return low + (travelled <= span ? travelled : span * 2 - travelled);
};

// Where A Target Is And How Big At A Moment
export const targetAt = (target: Target, time: number) => {
    const { radius, life } = kinds[target.kind];
    const age = time - target.born;
    const size = age < 0 || age >= life ? 0 : radius * (1 - ((1 - shrinkTo) * age) / life);
    if (!target.speedX && !target.speedY) return { x: target.x, y: target.y, radius: size };
    return {
        x: fold(target.x + (target.speedX! * age) / 1000, radius, boardWidth - radius),
        y: fold(target.y + (target.speedY! * age) / 1000, hudHeight + radius, boardHeight - hudHeight - radius),
        radius: size,
    };
};

const alive = (target: Target, time: number) => time >= target.born && time < target.born + kinds[target.kind].life;

// The Best Of 16 Spots, Farthest From Pointers And Targets
const spawn = (game: TargetRushGame, now: number, positions: Positions) => {
    const roll = game.random();
    const kind = roll < 0.1 ? "bomb" : roll < 0.15 ? "gold" : (["big", "medium", "small"] as const)[Math.min(2, Math.floor(((roll - 0.15) / 0.85) * 3))];
    const { radius } = kinds[kind];
    const others = [
        ...(game.slots.map((slot) => positions[slot]).filter(Boolean) as Point[]),
        ...game.targets.filter((target) => !target.claimedAt && now < target.born + kinds[target.kind].life).map((target) => targetAt(target, Math.max(now, target.born))),
    ];
    let best: Point | null = null;
    let bestRoom = -1;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        const spot = { x: between(game.random, radius, boardWidth - radius), y: between(game.random, hudHeight + radius, boardHeight - hudHeight - radius) };
        const room = Math.min(Infinity, ...others.map((other) => Math.hypot(other.x - spot.x, other.y - spot.y)));
        if (room > bestRoom) {
            best = spot;
            bestRoom = room;
        }
    }
    const target: Target = { id: game.nextId++, kind, x: Math.round(best!.x), y: Math.round(best!.y), born: Math.round(now) + spawnLead };
    if (kind === "gold") {
        const angle = game.random() * Math.PI * 2;
        target.speedX = Math.round(Math.cos(angle) * goldSpeed);
        target.speedY = Math.round(Math.sin(angle) * goldSpeed);
    }
    game.targets.push(target);
};

// Three Hits In A Row Double The Next
const award = (game: TargetRushGame, slot: number, target: Target, now: number, effects: Effect[]) => {
    const streak = game.streaks[slot];
    const doubled = streak >= 3;
    const gained = kinds[target.kind].points * (doubled ? 2 : 1);
    game.points[slot] += gained;
    game.hits[slot] += 1;
    game.streaks[slot] = doubled ? 0 : streak + 1;
    const spot = targetAt(target, target.claims![0].seen);
    game.pops.push({ x: Math.round(spot.x), y: Math.round(spot.y), text: `+${gained}`, at: Math.round(now), slot });
    effects.push({ kind: "sound", name: "hit", slot });
};

const claim = (target: Target, slot: number, seen: number, now: number) => {
    if (!target.claims) {
        target.claimedAt = now;
        target.claims = [];
    }
    if (!target.claims.some((entry) => entry.slot === slot)) target.claims.push({ slot, seen });
};

// Ground Line And Wheel, Turning Once Per 70 S
const groundY = 800;
const wheel = { x: 1490, y: 500, radius: 250, cabins: 12, turnFor: 70000 };

// Cloth In Stripes Between A Top And A Wider Foot
const drawStripes = (context: Paint, one: string, other: string, count: number, [topLeft, topRight, top]: readonly number[], [footLeft, footRight, foot]: readonly number[]) => {
    for (let stripe = 0; stripe < count; stripe++) {
        const [from, to] = [stripe / count, (stripe + 1) / count];
        shape(context, stripe % 2 ? other : one, [
            [topLeft + (topRight - topLeft) * from, top],
            [topLeft + (topRight - topLeft) * to, top],
            [footLeft + (footRight - footLeft) * to, foot],
            [footLeft + (footRight - footLeft) * from, foot],
        ]);
    }
};

const drawPennant = (context: Paint, x: number, y: number, colour: string) => {
    line(context, terrain.crag, strokes.thin, [[x, y], [x, y - 44]]);
    shape(context, colour, [[x, y - 44], [x + 34, y - 34], [x, y - 24]]);
};

// The Big Top, Striped Cloth Over A Lit Door
const drawBigTop = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 270);
    drawStripes(context, terrain.tile, terrain.sail, 14, [x - 210, x + 210, y - 130], [x - 220, x + 220, y]);
    shape(context, terrain.shadow, [[x + 40, y - 130], [x + 210, y - 130], [x + 220, y], [x + 40, y]]);
    drawStripes(context, terrain.tile, terrain.sail, 11, [x - 16, x + 16, y - 290], [x - 250, x + 250, y - 120]);
    shape(context, terrain.shadow, [[x + 4, y - 290], [x + 16, y - 290], [x + 250, y - 120], [x + 60, y - 120]]);
    // A Scalloped Rim Hangs Over The Wall
    for (let scallop = 0; scallop < 20; scallop++) disc(context, scallop % 2 ? terrain.gold : terrain.tile, x - 237 + scallop * 25, y - 120, 12.5, 14);
    shape(context, colours.chrome, [[x - 46, y], [x - 30, y - 92], [x + 30, y - 92], [x + 46, y]]);
    drawPennant(context, x, y - 288, terrain.gold);
};

// A Slide Winding Down Its Tower
const drawSlide = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 90);
    shape(context, terrain.slate, [[x - 62, y], [x - 34, y - 270], [x + 34, y - 270], [x + 62, y]]);
    shape(context, terrain.shadow, [[x + 6, y], [x + 6, y - 270], [x + 34, y - 270], [x + 62, y]]);
    for (let turn = 0; turn < 4; turn++) {
        const [top, half] = [y - 226 + turn * 62, 46 + turn * 9];
        line(context, terrain.gold, 13, [[x - half, top], [x, top + 34], [x + half, top + 26]]);
        line(context, terrain.shadow, 4, [[x - half, top + 6], [x, top + 40], [x + half, top + 32]]);
    }
    drawStripes(context, terrain.sail, terrain.tile, 5, [x - 4, x + 4, y - 340], [x - 50, x + 50, y - 266]);
    drawPennant(context, x, y - 338, terrain.tile);
};

// A Stall Of Prizes Under Its Striped Awning
const drawStall = (context: Paint, x: number, y: number, width: number, cloth: string, seed: number) => {
    const random = seeded(seed);
    const [left, right] = [x - width / 2, x + width / 2];
    shadow(context, x, y, width * 0.56);
    block(context, terrain.shade, left + 8, y - 130, width - 16, 130, 0);
    context.fillStyle = fadeDown(context, y - 120, y - 40, alpha(colours.warning, alphas.soft), alpha(colours.warning, 0.15));
    context.fillRect(left + 8, y - 130, width - 16, 92);
    // Bears And Balls On Two Shelves
    for (const shelf of [y - 76, y - 46]) {
        block(context, terrain.timber, left + 10, shelf, width - 20, 4, 0);
        for (let prize = left + 28; prize < right - 22; prize += 22 + random() * 10) {
            const colour = pick(random, [terrain.bloom, terrain.macaw, terrain.moss, terrain.tile, terrain.plank]);
            disc(context, colour, prize, shelf - 8, 8, 9);
            if (random() < 0.6) for (const [ear, up] of [[-5, 20], [5, 20], [0, 17]]) disc(context, colour, prize + ear, shelf - up, ear ? 3 : 6);
        }
    }
    block(context, terrain.plank, left, y - 40, width, 40, 4);
    block(context, terrain.timber, left - 4, y - 46, width + 8, 9, 3);
    for (let plank = left + 24; plank < right; plank += 24) block(context, terrain.shadow, plank, y - 36, 3, 36, 0);
    drawStripes(context, cloth, terrain.sail, 9, [left + 16, right - 16, y - 176], [left - 14, right + 14, y - 122]);
    const scallop = (width + 28) / 9;
    for (let edge = 0; edge < 9; edge++) disc(context, edge % 2 ? terrain.sail : cloth, left - 14 + scallop * (edge + 0.5), y - 122, scallop / 2, 11);
    // Night On The Cloth, So No Stall Outshines A Balloon
    context.fillStyle = fadeDown(context, y - 178, y, alpha(colours.chrome, 0.55), alpha(colours.chrome, 0.35), alpha(colours.chrome, 0.15));
    context.beginPath();
    context.moveTo(left + 16, y - 176);
    context.lineTo(right - 16, y - 176);
    context.lineTo(right + 14, y - 120);
    for (let edge = 8; edge >= 0; edge--) context.arc(left - 14 + scallop * (edge + 0.5), y - 122, scallop / 2, 0, Math.PI);
    context.closePath();
    context.fill();
    context.fillRect(left + 8, y - 111, width - 16, 66);
};

// Night Over The Fair, Everything That Stands Still
const paintFair = (context: Paint) => {
    context.fillStyle = terrain.water;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.fillStyle = fadeDown(context, 0, groundY, alpha(colours.chrome, 0.62), alpha(colours.chrome, 0.3), alpha(terrain.bloom, 0.24));
    context.fillRect(0, 0, boardWidth, groundY);
    stars(context, 31, 0, 0, boardWidth, 620, 170);
    // Hills, Then Roofs Of The Town Behind The Fair
    pool(context, alpha(colours.chrome, 0.35), [[-200, 900], [-100, 690], [300, 640], [700, 720], [1150, 650], [1600, 700], [2100, 640], [2200, 900]]);
    const random = seeded(8);
    for (let x = -20; x < boardWidth; x += between(random, 46, 92)) {
        const high = between(random, 20, 62);
        house(context, x, groundY - 8, high / 34, terrain.cliff, terrain.shade);
    }
    drawBigTop(context, 420, groundY + 24);
    drawSlide(context, 830, groundY + 16);
    // Night Lies Over All Of It, The Lights Come After
    context.fillStyle = alpha(colours.chrome, 0.46);
    context.fillRect(0, 0, boardWidth, groundY);
    for (let window = 0; window < 46; window++) block(context, alpha(colours.warning, between(random, 0.2, 0.5)), random() * boardWidth, between(random, groundY - 34, groundY - 14), 5, 6, 1);
    context.fillStyle = fadeDown(context, groundY - 2, boardHeight, terrain.snow, terrain.shade, colours.surface);
    context.fillRect(0, groundY - 2, boardWidth, boardHeight);
    for (const [x, y, size] of [[420, 830, 190], [830, 822, 110], [1490, 826, 230], [1130, 840, 130], [150, 850, 130]]) disc(context, alpha(colours.warning, 0.07), x, y, size, size * 0.16);
    for (let stone = 0; stone < 90; stone++) disc(context, colours.line, random() * boardWidth, between(random, groundY + 14, boardHeight), between(random, 4, 16), 2.5);
    drawGlow(context, 420, groundY - 20, 130, colours.warning);
    for (const [from, to] of [[[180, 560], [420, 520]], [[420, 520], [660, 560]], [[660, 560], [830, 470]], [[830, 470], [1120, 600]]] as const) bulbs(context, from, to, 46, 9);
    for (const [x, high] of [[180, 270], [660, 270], [1120, 230]]) block(context, terrain.shade, x - 3, groundY + 22 - high, 6, high);
    for (const x of [40, 285, 745, 1225, 1620, 1900]) lamp(context, x, groundY + 70, 120);
    drawStall(context, 140, 1000, 250, terrain.tile, 3);
    drawStall(context, 560, 1012, 230, terrain.slate, 4);
    drawStall(context, 1010, 1006, 250, terrain.moss, 5);
    drawStall(context, 1440, 1012, 230, terrain.gold, 6);
    drawStall(context, 1800, 1000, 240, terrain.tile, 7);
    vignette(context, 0.35);
};

// The Big Wheel Dim Behind, Its Cabins Always Upright
const drawWheel = (context: Paint, now: number) => {
    const turned = ((now % wheel.turnFor) / wheel.turnFor) * Math.PI * 2;
    const hubAt = (angle: number, reach: number): Spot => [wheel.x + Math.cos(angle) * reach, wheel.y + Math.sin(angle) * reach];
    const angles = [...Array(wheel.cabins).keys()].map((cabin) => turned + (cabin * Math.PI * 2) / wheel.cabins);
    context.strokeStyle = terrain.cliff;
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (const angle of angles) {
        context.moveTo(wheel.x, wheel.y);
        context.lineTo(...hubAt(angle, wheel.radius));
    }
    context.stroke();
    context.lineWidth = strokes.ring;
    context.beginPath();
    for (const radius of [wheel.radius, wheel.radius - 26]) {
        context.moveTo(wheel.x + radius, wheel.y);
        context.arc(wheel.x, wheel.y, radius, 0, Math.PI * 2);
    }
    context.stroke();
    for (const side of [-1, 1]) line(context, terrain.snow, 12, [[wheel.x, wheel.y], [wheel.x + side * 120, groundY + 22]]);
    for (const [cabin, angle] of angles.entries()) {
        const [x, y] = hubAt(angle, wheel.radius);
        block(context, [terrain.tile, terrain.slate, terrain.moss][cabin % 3], x - 19, y + 4, 38, 28, 9);
        block(context, alpha(colours.chrome, 0.45), x - 19, y + 4, 38, 28, 9);
        block(context, alpha(colours.warning, 0.5), x - 12, y + 10, 24, 9, 3);
        line(context, terrain.cliff, strokes.thin, [[x, y], [x, y + 5]]);
        // Rim Lights, Every Third Brighter In Turn
        const light = (cabin + Math.floor(now / 400)) % 3 ? alphas.faded : alphas.others;
        for (const ahead of [0.13, 0.39]) disc(context, alpha(colours.warning, light), ...hubAt(angle + ahead, wheel.radius), 3.5);
    }
    disc(context, terrain.cliff, wheel.x, wheel.y, 17);
    disc(context, alpha(colours.warning, alphas.soft), wheel.x, wheel.y, 7);
};

// People Stroll Past Between The Tents And The Stalls
const drawWalkers = (context: Paint, now: number) => {
    for (let person = 0; person < 9; person++) {
        const pace = (person % 2 ? 1 : -1) * (14 + (person % 4) * 5);
        const span = boardWidth + 120;
        const x = ((((person * 431 + (now / 1000) * pace) % span) + span) % span) - 60;
        const y = groundY + 18 + (person % 3) * 11;
        const step = Math.sin(now / 160 + person) * 5;
        for (const leg of [step, -step]) line(context, colours.chrome, 4, [[x, y - 14], [x + leg, y]]);
        block(context, [terrain.shade, terrain.cliff, terrain.timber][person % 3], x - 7, y - 34, 14, 23, 6);
        disc(context, terrain.crag, x, y - 40, 6);
    }
};

// A Deeper Blue Pays More, However Far The Balloon Shrank
const tints = { big: 0, medium: 0.4, small: 0.8 };

// A Glossy Balloon, Its Round Body Exactly The Target
const drawBalloon = (context: Paint, x: number, y: number, radius: number, colour: string, tint: number, now: number) => {
    const sway = Math.sin(now / 520 + x) * radius * 0.2;
    line(context, alpha(terrain.cap, alphas.faded), strokes.hair, [[x, y + radius], [x + sway, y + radius * 1.5], [x - sway * 0.5, y + radius * 1.95]]);
    for (const tone of [colour, alpha(colours.accentBlue, tint)]) {
        shape(context, tone, [[x, y + radius * 0.94], [x + radius * 0.14, y + radius * 1.15], [x - radius * 0.14, y + radius * 1.15]]);
        disc(context, tone, x, y, radius);
    }
    // Darker Away From The Light, A Shine Toward It
    context.fillStyle = terrain.shadow;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.moveTo(x + radius * 0.73, y - radius * 0.11);
    context.arc(x - radius * 0.11, y - radius * 0.11, radius * 0.84, 0, Math.PI * 2);
    context.fill("evenodd");
    disc(context, alpha("#ffffff", 0.2), x - radius * 0.2, y - radius * 0.22, radius * 0.6);
    disc(context, alpha("#ffffff", 0.85), x - radius * 0.42, y - radius * 0.46, radius * 0.2, radius * 0.11, -0.75);
    disc(context, alpha("#ffffff", 0.5), x - radius * 0.65, y - radius * 0.12, radius * 0.06);
};

// Four Points Of Light Round The Gold One
const drawSparkles = (context: Paint, x: number, y: number, radius: number, now: number) => {
    for (let sparkle = 0; sparkle < 4; sparkle++) {
        const angle = now / 900 + (sparkle * Math.PI) / 2;
        const size = radius * (0.1 + 0.12 * Math.abs(Math.sin(now / 260 + sparkle * 1.3)));
        const [atX, atY] = [x + Math.cos(angle) * radius * 1.28, y + Math.sin(angle) * radius * 1.28];
        shape(context, colours.warning, [[atX, atY - size], [atX + size * 0.25, atY], [atX, atY + size], [atX - size * 0.25, atY]]);
        shape(context, colours.warning, [[atX - size, atY], [atX, atY + size * 0.25], [atX + size, atY], [atX, atY - size * 0.25]]);
    }
};

// A Red Bomb, Its Fuse As Long As Its Life
const drawBomb = (context: Paint, x: number, y: number, radius: number, left: number, now: number) => {
    drawGlow(context, x, y, radius * (1.7 + 0.2 * Math.sin(now / 110)), colours.danger);
    const along = (share: number): Spot => [x + radius * (0.62 + share * 0.7), y - radius * (0.72 + Math.sin(share * 2.2) * 0.62)];
    line(context, terrain.plank, Math.max(2, radius * 0.09), [0, left * 0.5, left].map(along));
    disc(context, colours.danger, x, y, radius);
    disc(context, colours.chrome, x, y, radius * 0.86);
    disc(context, colours.lifted, x - radius * 0.14, y - radius * 0.16, radius * 0.62);
    disc(context, colours.chrome, x - radius * 0.06, y - radius * 0.07, radius * 0.6);
    context.save();
    context.translate(x + radius * 0.6, y - radius * 0.66);
    context.rotate(0.74);
    block(context, terrain.crag, -radius * 0.24, -radius * 0.14, radius * 0.48, radius * 0.3, radius * 0.06);
    context.restore();
    // A Skull, So Nobody Takes It For A Prize
    disc(context, colours.danger, x, y - radius * 0.1, radius * 0.4, radius * 0.36);
    block(context, colours.danger, x - radius * 0.22, y + radius * 0.12, radius * 0.44, radius * 0.3, radius * 0.08);
    for (const side of [-1, 1]) {
        disc(context, colours.chrome, x + side * radius * 0.16, y - radius * 0.06, radius * 0.11, radius * 0.13);
        block(context, colours.chrome, x + side * radius * 0.08 - radius * 0.02, y + radius * 0.24, radius * 0.04, radius * 0.18, 0);
    }
    const [tipX, tipY] = along(left);
    const spark = radius * (0.3 + 0.1 * Math.sin(now / 37));
    disc(context, colours.warning, tipX, tipY, spark * 0.55);
    for (const turn of [now / 70, now / 70 + Math.PI / 4]) {
        const [reachX, reachY] = [Math.cos(turn) * spark, Math.sin(turn) * spark];
        line(context, colours.warning, strokes.hair, [[tipX - reachX, tipY - reachY], [tipX + reachX, tipY + reachY]]);
        line(context, colours.warning, strokes.hair, [[tipX + reachY, tipY - reachX], [tipX - reachY, tipY + reachX]]);
    }
    disc(context, terrain.cap, tipX, tipY, spark * 0.28);
};

// Shreds Of A Balloon, A Bomb's Blast Or A Miss
const drawBurst = (context: Paint, pop: Pop, now: number) => {
    const share = (now - pop.at) / popFor;
    if (share < 0 || share >= 1) return;
    const gone = ease(share);
    const points = Number(pop.text);
    context.globalAlpha = 1 - share;
    if (points < 0) {
        for (const [colour, reach, turn] of [[colours.danger, 120, 0], [terrain.lava, 92, 0.2], [colours.warning, 60, 0.1]] as const)
            shape(context, colour, [...Array(20).keys()].map((corner): Spot => {
                const far = reach * (0.35 + 0.65 * gone) * (corner % 2 ? 0.6 : 1);
                return [pop.x + Math.cos(turn + (corner * Math.PI) / 10) * far, pop.y + Math.sin(turn + (corner * Math.PI) / 10) * far];
            }));
        for (let puff = 0; puff < 6; puff++) disc(context, colours.lifted, pop.x + Math.cos(puff * 1.05) * 110 * gone, pop.y + Math.sin(puff * 1.05) * 110 * gone, 26 * gone);
    } else if (points > 0) {
        const colour = points % 5 ? colours.accent : colours.warning;
        context.strokeStyle = colour;
        context.lineWidth = strokes.ring * (1 - share);
        context.beginPath();
        context.arc(pop.x, pop.y, 24 + 66 * gone, 0, Math.PI * 2);
        context.stroke();
        for (let shred = 0; shred < 10; shred++) {
            const angle = shred * 0.628 + (pop.at % 7);
            const reach = (46 + (shred % 3) * 22) * (0.4 + 0.6 * gone);
            disc(context, colour, pop.x + Math.cos(angle) * reach, pop.y + Math.sin(angle) * reach + 50 * share * share, 14 * (1 - share * 0.5), 6, angle + share * 3);
        }
    } else {
        context.strokeStyle = colours.textSoft;
        context.lineWidth = strokes.hair;
        context.beginPath();
        context.arc(pop.x, pop.y, 8 + 22 * gone, 0, Math.PI * 2);
        context.stroke();
    }
    context.globalAlpha = 1;
};

export default {
    id: "targetRush",
    title: "Target Rush",
    rule: "Smaller pays more, gold 5, bombs -3, 3 in a row doubles the next",
    blurb: "Click targets, skip bombs",
    track: "circus",
    mouse: "point",

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        nextSpawnAt: goAt,
        nextId: 0,
        targets: [],
        pops: [],
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        hits: Object.fromEntries(slots.map((slot) => [slot, 0])),
        clicks: Object.fromEntries(slots.map((slot) => [slot, 0])),
        misses: Object.fromEntries(slots.map((slot) => [slot, 0])),
        streaks: Object.fromEntries(slots.map((slot) => [slot, 0])),
        lockedUntil: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        while (game.nextSpawnAt <= now && game.nextSpawnAt + spawnLead < game.endsAt) {
            spawn(game, now, positions);
            // Away Players Add No Targets
            const present = game.slots.filter((slot) => !game.away?.has(slot)).length;
            game.nextSpawnAt += (1000 / (spawnsPerSecond * Math.max(1, present))) * between(game.random, 0.5, 1.5);
        }
        // A Claimed Target Goes To The Earliest Reaction
        for (const target of game.targets) {
            if (!target.claims || target.done) continue;
            const winner = target.claims.reduce((best, entry) => (entry.seen < best.seen ? entry : best));
            // Nobody Slower Left To Wait For, It Bursts At Once
            if (now < target.claimedAt! + openFor(lags, game.slots, winner.slot, claimWindow)) continue;
            if (target.kind !== "bomb") award(game, winner.slot, target, now, effects);
            target.done = true;
        }
        // Won Targets Stay, So Late Clicks Count As Lost Races
        game.targets = game.targets.filter((target) => (target.claims && !target.done) || now < target.born + kinds[target.kind].life + claimWindow);
        game.pops = game.pops.filter((pop) => now < pop.at + popFor);
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || !game.slots.includes(slot)) return;
        const seen = now - message.lag;
        if (seen < game.goAt || seen >= game.endsAt || seen < (game.lockedUntil[slot] ?? -Infinity)) return;
        game.clicks[slot] += 1;
        // The Target On Top At The Moment They Saw It
        const target = game.targets.findLast((candidate) => {
            if (!alive(candidate, seen) || (candidate.claimedAt && seen > candidate.claimedAt + claimWindow)) return false;
            const spot = targetAt(candidate, seen);
            return Math.hypot(message.x - spot.x, message.y - spot.y) < spot.radius;
        });
        if (target?.done) return;
        if (target && target.kind !== "bomb") {
            claim(target, slot, seen, now);
            return;
        }
        // A Miss Breaks The Streak And Locks Clicks
        game.streaks[slot] = 0;
        game.misses[slot] += 1;
        game.lockedUntil[slot] = seen + missLock;
        if (target) {
            game.points[slot] += kinds.bomb.points;
            claim(target, slot, seen, now);
        }
        game.pops.push({ x: Math.round(message.x), y: Math.round(message.y), text: target ? String(kinds.bomb.points) : "Miss", at: Math.round(now), slot });
        effects.push({ kind: "sound", name: "miss", slot });
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        targets: game.targets.filter((target) => !target.claimedAt && now < target.born + kinds[target.kind].life),
        pops: game.pops,
        points: game.points,
    }),

    control: () => pointer,

    // Takes Nearest Target Seen A While, Sometimes Hits Bombs
    bot: (view, { at, now, luck }) => {
        const seen = view.targets.filter((target) => now > target.born + 500 + luck(`see ${target.id}`) * 1400 && (target.kind !== "bomb" || luck(`bomb ${target.id}`) < 0.08));
        const spots = seen.map((target) => ({ id: target.id, ...targetAt(target, now) })).sort((one, other) => Math.hypot(one.x - at.x, one.y - at.y) - Math.hypot(other.x - at.x, other.y - at.y));
        if (!spots.length) return null;
        const { id, x, y, radius } = spots[0];
        const off = radius * 1.5 * luck(`off ${id}`);
        const turn = luck(`turn ${id}`) * Math.PI * 2;
        return { x: x + Math.cos(turn) * off, y: y + Math.sin(turn) * off, click: true };
    },

    draw: (context, view, page) => {
        const now = page.now;
        drawLayer(context, "targetRush", "fair", paintFair);
        drawWheel(context, now);
        drawWalkers(context, now);
        // One Soft Shadow Under Every Target, Then The Targets
        const spots = view.targets.map((target) => ({ kind: target.kind, left: 1 - (now - target.born) / kinds[target.kind].life, ...targetAt(target, now) })).filter((spot) => spot.radius > 0);
        drawShadows(
            context,
            spots.map((spot) => ({ x: spot.x - spot.radius, y: spot.y - spot.radius, width: spot.radius * 2, height: spot.radius * 2, radius: spot.radius })),
        );
        for (const { kind, left, x, y, radius } of spots) {
            if (kind === "bomb") drawBomb(context, x, y, radius, left, now);
            else if (kind === "gold") {
                drawGlow(context, x, y, radius * 1.9, colours.warning);
                drawBalloon(context, x, y, radius, colours.warning, 0, now);
                drawSparkles(context, x, y, radius, now);
            } else drawBalloon(context, x, y, radius, colours.accent, tints[kind], now);
        }
        for (const pop of view.pops) drawBurst(context, pop, now);
        // Points Rise And Fade, Eased Out
        for (const pop of view.pops) drawPop(context, pop.text, pop.x, pop.y, now - pop.at, lookOf(pop.slot ?? 0).colour);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    // Late Clicks Arrive Up To 150 Ms Late
    done: (game, now) => now >= game.endsAt + claimWindow * 2,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    // Sharpshooter Needs 5 Resolved Clicks
    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Sharpshooter",
        lines: ["Every click a hit", "Could thread a needle"],
        lowest: false,
        entries: game.slots
            .filter((slot) => game.hits[slot] + game.misses[slot] >= 5)
            .map((slot) => {
                const resolved = game.hits[slot] + game.misses[slot];
                const accuracy = game.hits[slot] / resolved;
                return { slot, value: accuracy, weight: resolved, text: `${Math.round(accuracy * 100)}%` };
            }),
    }),
} satisfies MiniGame<TargetRushGame, TargetRushView>;

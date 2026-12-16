import type { Control, DrawPage, Effect, Lags, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarker, drawShape, lookOf, trace } from "../Players.ts";
import { between, seeded, shuffle } from "../Random.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, depths, drawGlow, drawLayer, drawCross, drawPop, drawRim, drawShadowOf, durationText, ease, fadeFor, fadeOutFor, hitFor, hitGrowth, popFor, ringGap, shownFor, strokes, terrain } from "../Theme.ts";

// A Bar Turns From Its Offset, Red Jumped, Blue Ducked
export interface Bar {
    low: boolean;
    offset: number;
    showAt: number;
}

// One Stretch Of Turning, In Seconds After Go And Radians
export interface Stretch {
    at: number;
    angle: number;
    speed: number;
    gain: number;
}

// A Bar Crosses A Spot, Touching overlap Ms Each Side
export interface Pass {
    low: boolean;
    at: number;
    overlap: number;
}

// A Heart Over One Player's Spot
export interface Heart {
    slot: number;
    showAt: number;
    takenAt?: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

// Each Player's Last Two Jump Starts
type Jumps = { [slot: number]: number[] | undefined };

export interface SpinJumpGame extends MiniGameState {
    goAt: number;
    endsAt: number;

    // Every Spot From The Start, So A Leaver Moves Nobody
    order: number[];
    bars: Bar[];

    // When The Bars Turn Back, In Ms After Go
    turns: number[];

    // Each Turn's Warning And Stop As Heard, The Next First
    cues: { name: string; at: number }[];

    // Each Player's Passes Not Judged Yet, The Next First
    passes: { [slot: number]: Pass[] };
    lives: BySlot;
    jumps: Jumps;

    // The Pass That Last Struck Each, And Put Them Out
    struckAt: SomeSlots;
    outAt: SomeSlots;
    clean: BySlot;

    // Hearts To Come, The Last One, Who Waited Longest
    heartTimes: number[];
    heart: Heart | null;
    queue: number[];
    settledAt: number | null;
}

export interface SpinJumpView {
    endsAt: number;
    goAt: number;
    order: number[];
    bars: Bar[];
    turns: number[];
    lives: BySlot;
    jumps: Jumps;
    struckAt: SomeSlots;
    outAt: SomeSlots;
    heart: Heart | null;
}

// 50 S At Most, 1 S After One Is Left
export const length = 50000;
export const endAfter = 1000;

// A Tilted Ellipse, Players On A Ring At 78%
export const centre: Point = { x: 960, y: 580 };
export const across = 560;
export const upDown = 320;
export const ringShare = 0.78;
export const startLives = 3;

// Then Rest, The Host 20 Ms Kinder Than A Page
export const jumpFor = 500;
export const restFor = 120;
export const restSlack = 20;

// Pixels Over The Floor, Drawn And Judged Alike
const markerSize = 18;
const standHeight = 26;
const jumpHeight = 90;
const lowBy = 15;
const lowWidth = 18;
const highBy = 90;
const highWidth = 16;
const heartBy = 142;
const heartSize = 16;

// Close Calls Go To The Player, In Px And Ms
const favour = 4;
const reach = 14;
const overlapMost = 40;
const lowClears = lowBy + lowWidth / 2 - (standHeight - markerSize) - favour;
const highTouches = highBy - highWidth / 2 - (standHeight + markerSize) + favour;

// How Long After A Jump's Start It Is This High
const reaches = (height: number) => (Math.asin(height / jumpHeight) * jumpFor) / Math.PI;
export const lowFrom = reaches(lowClears);
export const highFrom = reaches(highTouches);
export const heartFrom = reaches(heartBy - heartSize - standHeight - markerSize + favour);
export const safeFor = 700;

// The Last Clicks Are Still On Their Way
export const grace = 200;
const hostLag = 16;
const heldUp = 50;

// Two Jump Starts This Close Are One Click
const sameClick = 50;

// In The View 150 Ms Ahead, Bars Hitting After 600
export const showLead = 150;
export const fadeInFor = 600;
export const barTimes = [1000, 5000, 10000, 15000];
export const nearest = 0.6;
const barsApart = 0.4;

// Warned, Then Slowing, None In The Last 4 S
export const firstTurn = 6000;
export const turnEvery = [4500, 9500] as const;
export const warnFor = 1200;
export const slowFor = 800;
const lastTurn = length - 4000;

// No Bar Stops Closer To A Player, In Radians
export const stopClear = 0.11;

// A Heart Every 7 To 9 S, For 2.2 S
export const heartEvery = [7000, 9000] as const;
export const heartFor = 2200;

// Room A Perfect Player Has Either Side Of Each Jump
export const leeway = 60;
const breather = restFor + 40;
const courseTries = 1500;
const turnTries = 200;

// Radians A Second At Go, And What Each Second Adds
export const firstPace = 2.2;
export const paceGain = 0.05;
const lap = Math.PI * 2;
const paceAt = (seconds: number) => firstPace + paceGain * seconds;

const hubShare = 0.07;

// Bars Start At The Post's Face, Never Inside It
const postShare = hubShare * 0.45;
const drum = 40;
const lamps = 23;
const wedges = 24;
const shadowWidth = 20;
const shadowHeight = 8;
const pipSize = 6;
const pipSpace = 17;
const pieces = 10;
const arrows = 4;
const arrowShare = 0.44;
const glowWidth = 30;
const pointer: Control = { mode: "point" };

// The Bunting's Colours, And The Crowd's Coats
const hallColours = [terrain.gold, terrain.tile, terrain.macaw, terrain.bloom];
const coats = [terrain.slate, terrain.tile, terrain.gold, terrain.macaw, terrain.moss, terrain.plaster];

const travelled = (stretch: Stretch, seconds: number) => stretch.speed * seconds + (stretch.gain * seconds ** 2) / 2;

// Ever Faster, Slowing To Each Turn And Away Again
export const motionOf = (turns: readonly number[]): Stretch[] => {
    const stretches: Stretch[] = [{ at: 0, angle: 0, speed: firstPace, gain: paceGain }];
    const add = (at: number, speed: number, gain: number) => {
        const last = stretches.at(-1)!;
        stretches.push({ at, angle: last.angle + travelled(last, at - last.at), speed, gain });
    };
    const slow = slowFor / 1000;
    let way = 1;
    for (const turn of turns) {
        const stop = turn / 1000;
        const before = way * paceAt(stop - slow);
        const after = -way * paceAt(stop + slow);
        add(stop - slow, before, -before / slow);
        add(stop, 0, after / slow);
        add(stop + slow, after, -way * paceGain);
        way = -way;
    }
    return stretches;
};

const stretchAt = (motion: readonly Stretch[], seconds: number) => motion.findLast((stretch) => stretch.at <= seconds) ?? motion[0];

// Radians Every Bar Has Turned Since Go
export const turnedAt = (motion: readonly Stretch[], seconds: number): number => {
    const stretch = stretchAt(motion, seconds);
    return stretch.angle + travelled(stretch, Math.max(0, seconds - stretch.at));
};

export const speedAt = (motion: readonly Stretch[], seconds: number): number => {
    const stretch = stretchAt(motion, seconds);
    return stretch.speed + stretch.gain * Math.max(0, seconds - stretch.at);
};

// Slot Order From The Top, Clockwise
export const angleOf = (count: number, index: number): number => -Math.PI / 2 + (lap * index) / count;

export const floorAt = (angle: number, share: number): Point => ({ x: centre.x + Math.cos(angle) * across * share, y: centre.y + Math.sin(angle) * upDown * share });

// When A Bar Crosses An Angle, Whichever Way It Turns
export const crossings = (motion: readonly Stretch[], offset: number, angle: number, from: number, until: number): number[] =>
    motion.flatMap((stretch, index) => {
        const end = Math.min(motion[index + 1]?.at ?? until, until);
        const first = offset + stretch.angle - angle;
        const last = first + travelled(stretch, Math.max(0, end - stretch.at));
        // Too Short To Turn At All, Or Over Before
        if (last === first || end < from) return [];
        const way = last > first ? 1 : -1;
        const found: number[] = [];
        for (let turn = way > 0 ? Math.floor(first / lap) + 1 : Math.ceil(first / lap) - 1; (last - turn * lap) * way >= 0; turn += way) {
            const left = turn * lap - first;
            const seconds = stretch.at + (2 * left) / (stretch.speed + way * Math.sqrt(Math.max(0, stretch.speed ** 2 + 2 * stretch.gain * left)));
            if (seconds >= from) found.push(seconds);
        }
        return found;
    });

// Every Pass At A Spot, Bars Fading In Left Out
export const passesOf = (bars: readonly Bar[], motion: readonly Stretch[], angle: number, goAt: number, from: number, until: number): Pass[] => {
    const along = Math.hypot(Math.sin(angle) * across, Math.cos(angle) * upDown) * ringShare;
    return bars
        .flatMap((bar) =>
            crossings(motion, bar.offset, angle, (Math.max(from, bar.showAt + fadeInFor) - goAt) / 1000, (until - goAt) / 1000).map((seconds) => ({
                low: bar.low,
                at: Math.round(goAt + seconds * 1000),
                overlap: Math.round(Math.min(overlapMost, (reach * 1000) / (along * Math.abs(speedAt(motion, seconds)) + 1))),
            })),
        )
        .sort((first, second) => first.at - second.at);
};

// How High Off The Floor A Player Is Drawn
const heightAt = (jumps: readonly number[], time: number) => Math.max(0, ...jumps.map((start) => (time > start && time < start + jumpFor ? Math.sin((Math.PI * (time - start)) / jumpFor) * jumpHeight : 0)));

// Hits Only Who It Touches, As Drawn, All Along
export const strikes = (pass: Pass, jumps: readonly number[]): boolean =>
    [-pass.overlap, 0, pass.overlap].every((beside) => {
        const height = heightAt(jumps, pass.at + beside);
        return pass.low ? height < lowClears : height > highTouches;
    });

// Whether One Jump Takes A Pass With Time To Spare
const takes = (pass: Pass, start: number, spare: number) => {
    const into = pass.at - start;
    return pass.low ? into >= lowFrom + spare && into <= jumpFor - lowFrom - spare : into <= highFrom - spare || into >= jumpFor - highFrom + spare;
};

// The Starts That Take Every Pass A Jump Meets
const startsFor = (passes: readonly Pass[], ready: number, spare: number): { start: number; met: number }[] => {
    const low = passes.find((pass) => pass.low);
    const starts: { start: number; met: number }[] = [];
    if (!low) return starts;
    for (let start = Math.max(ready, low.at - jumpFor); start < low.at; start += 20) {
        let met = 0;
        while (met < passes.length && passes[met].at < start + jumpFor + breather && takes(passes[met], start, spare)) met++;
        if (met === passes.length || passes[met].at >= start + jumpFor + breather) starts.push({ start, met });
    }
    return starts;
};

// Whether Somebody Can Live Through Every Pass
export const survivable = (passes: readonly Pass[], spare = leeway): boolean => {
    const readyAt: number[] = [-Infinity, ...passes.map(() => Infinity)];
    for (const [index, pass] of passes.entries()) {
        if (readyAt[index] === Infinity) continue;
        if (!pass.low) readyAt[index + 1] = Math.min(readyAt[index + 1], readyAt[index]);
        for (const { start, met } of startsFor(passes.slice(index, index + 8), readyAt[index], spare)) readyAt[index + met] = Math.min(readyAt[index + met], start + jumpFor + breather);
    }
    return readyAt[passes.length] < Infinity;
};

const passesFor = (bars: readonly Bar[], turns: readonly number[], count: number, goAt: number) => {
    const motion = motionOf(turns);
    return Array.from({ length: count }, (_, place) => passesOf(bars, motion, angleOf(count, place), goAt, goAt, goAt + length));
};

// No Bar In Sight Stops On Or Beside A Player
const stopsClear = (bars: readonly Bar[], turns: readonly number[], count: number, goAt: number) => {
    const motion = motionOf(turns);
    const spacing = lap / count;
    return turns.every((turn) =>
        bars.every((bar) => {
            if (goAt + turn + slowFor < bar.showAt) return true;
            const past = (((bar.offset + turnedAt(motion, turn / 1000) - angleOf(count, 0)) % spacing) + spacing) % spacing;
            return Math.min(past, spacing - past) >= stopClear;
        }),
    );
};

// Three Red, One Blue, In A Fresh Order Every Game
const barsOf = (random: Random, count: number, goAt: number): Bar[] => {
    // Once Shown, 0.6 Rad At Least Before Its Next Player
    const ahead = between(random, nearest, Math.max(nearest, lap / count));
    const first = angleOf(count, Math.floor(random() * count)) - ahead - turnedAt(motionOf([]), (barTimes[0] + fadeInFor) / 1000);
    const blue = 1 + Math.floor(random() * 3);
    const second = between(random, 2, 4.2);
    const behind = between(random, barsApart, 0.65) * (random() < 0.5 ? 1 : -1);
    const offsets = shuffle(random, [second, second / 2 + between(random, -0.3, 0.3), random() < 0.5 ? second + behind : behind]);
    return [0, ...offsets].map((offset, index) => ({ low: index !== blue, offset: first + offset, showAt: goAt + barTimes[index] }));
};

// Each Turn Moved Until No Bar Stops Beside A Player
const turnsOf = (random: Random, bars: readonly Bar[], count: number, goAt: number): number[] | null => {
    const turns: number[] = [];
    let stuck = false;
    const next = (from: number, [least, most]: readonly [number, number]) => {
        for (let tries = 0; tries < turnTries; tries++) {
            const turn = Math.round(from + between(random, least, most));
            if (turn > lastTurn || stopsClear(bars, [...turns, turn], count, goAt)) return turn;
        }
        stuck = true;
        return Infinity;
    };
    for (let turn = next(firstTurn, [-700, 700]); turn <= lastTurn; turn = next(turn, turnEvery)) turns.push(turn);
    // Bars Too Spread For So Many Players, Drawn Again
    return stuck ? null : turns;
};

// Drawn Again Until Every Spot Can Live Through It All
export const courseOf = (random: Random, count: number, goAt: number): { bars: Bar[]; turns: number[]; passes: Pass[][] } => {
    for (let tries = 1; ; tries++) {
        const bars = barsOf(random, count, goAt);
        const turns = turnsOf(random, bars, count, goAt);
        if (!turns && tries < courseTries) continue;
        const passes = passesFor(bars, turns ?? [], count, goAt);
        if (tries >= courseTries || passes.every((each) => survivable(each))) return { bars, turns: turns ?? [], passes };
    }
};

// Which Way The Bars Turn Before A Turn, Clockwise First
const wayBefore = (index: number) => (index % 2 ? -1 : 1);

// The Turn Under Way, From Warning To Full Speed
const turnNow = (view: SpinJumpView, now: number) => {
    const stop = view.goAt + (view.turns.at(-1) ?? -Infinity);
    const warnedFor = now - (stop - slowFor - warnFor);
    const leftFor = stop + slowFor - now;
    if (warnedFor < 0 || leftFor < 0) return null;
    return { warnedFor, shown: ease(warnedFor / fadeFor) * ease(leftFor / fadeFor), way: wayBefore(view.turns.length - 1), flash: now < stop ? 0.35 - 0.35 * Math.cos((lap * warnedFor) / 400) : 0 };
};

// How Long A Click May Still Be On Its Way
const lagOf = (lags: Lags, slot: number) => {
    const late = Math.max((lags[slot] ?? 0) - (lags[0] ?? 0), 0);
    return hostLag + late + (late ? heldUp : 0);
};

const judge = (game: SpinJumpGame, slot: number, pass: Pass, effects: Effect[]) => {
    if (!game.slots.includes(slot) || game.away?.has(slot) || game.lives[slot] <= 0 || pass.at > game.endsAt) return;
    if (!strikes(pass, game.jumps[slot] ?? [])) {
        if (pass.low) game.clean[slot] += 1;
        return;
    }
    if (pass.at < (game.struckAt[slot] ?? -Infinity) + safeFor) return;
    game.lives[slot] -= 1;
    game.struckAt[slot] = pass.at;
    effects.push({ kind: "sound", name: "boom", slot });
    if (game.lives[slot] > 0) return;
    game.outAt[slot] = pass.at;
    effects.push({ kind: "sound", name: "out" });
};

// The Moment A Jump's Top Touches A Heart
const caughtAt = (heart: Heart, jumps: readonly number[]): number | undefined => {
    for (const start of jumps) {
        const touched = Math.max(start + heartFrom, heart.showAt + fadeFor);
        if (touched <= Math.min(start + jumpFor - heartFrom, heart.showAt + heartFor)) return Math.round(touched);
    }
    return undefined;
};

// Fewest Lives First, Then Longest Waiting, Nobody Twice Running
const bringHeart = (game: SpinJumpGame, showAt: number) => {
    const [slot] = game.queue.filter((each) => game.slots.includes(each) && !game.away?.has(each) && game.lives[each] > 0 && each !== game.heart?.slot).sort((first, second) => game.lives[first] - game.lives[second]);
    if (slot === undefined) return;
    game.queue = [...game.queue.filter((each) => each !== slot), slot];
    game.heart = { slot, showAt };
};

const takeHeart = (game: SpinJumpGame, now: number, effects: Effect[]) => {
    const heart = game.heart;
    if (!heart || heart.takenAt !== undefined || !game.slots.includes(heart.slot) || game.away?.has(heart.slot) || game.lives[heart.slot] <= 0) return;
    const touched = caughtAt(heart, game.jumps[heart.slot] ?? []);
    // A Bar Met Earlier Is Judged First
    if (touched === undefined || now < touched || game.passes[heart.slot].some((pass) => pass.at <= touched)) return;
    heart.takenAt = touched;
    // With Every Life Left It Counts As A Clean Jump
    if (game.lives[heart.slot] < startLives) game.lives[heart.slot] += 1;
    else game.clean[heart.slot] += 1;
    effects.push({ kind: "sound", name: "gem", slot: heart.slot });
};

// Your Click Starts Your Jump At Once, Keeping Its Time
const jumpsOf = (view: SpinJumpView, slot: number, page: DrawPage): number[] => {
    const held = view.jumps[slot] ?? [];
    const clickedAt = page.clickedAt;
    if (slot !== page.you || clickedAt === undefined || clickedAt < view.goAt || (view.lives[slot] ?? 0) <= 0) return held;
    const last = held.at(-1) ?? -Infinity;
    if (Math.abs(last - clickedAt) < sameClick) return [...held.slice(0, -1), clickedAt];
    return clickedAt >= last + jumpFor + restFor ? [...held, clickedAt] : held;
};

// The Host's Word, Your Own Hit At Once When Certain
export const struckOf = (view: SpinJumpView, slot: number, page: DrawPage, passes: readonly Pass[]) => {
    const told = view.struckAt[slot];
    if (slot !== page.you || (view.lives[slot] ?? 0) <= 0 || page.players?.find((player) => player.slot === slot)?.away) return told;
    const held = view.jumps[slot] ?? [];
    const clickedAt = page.clickedAt ?? -Infinity;
    const waiting = clickedAt > page.now - jumpFor - restFor && clickedAt > (held.at(-1) ?? -Infinity) + sameClick;
    const own = passes.find((pass) => page.now >= pass.at + pass.overlap && pass.at > page.now - hitFor && pass.at <= view.endsAt && pass.at >= (told ?? -Infinity) + safeFor && strikes(pass, held));
    return own && !(own.low && waiting) ? own.at : told;
};

// A Line Out From The Hub, Lifted By up
const barLine = (context: CanvasRenderingContext2D, angle: number, from: number, to: number, up: number) => {
    const start = floorAt(angle, from);
    const end = floorAt(angle, to);
    context.moveTo(start.x, start.y - up);
    context.lineTo(end.x, end.y - up);
};

const strokeLine = (context: CanvasRenderingContext2D, colour: string, width: number, trail: () => void, cap: CanvasLineCap = "round") => {
    context.beginPath();
    trail();
    context.lineCap = cap;
    context.lineWidth = width;
    context.strokeStyle = colour;
    context.stroke();
};

const fillOval = (context: CanvasRenderingContext2D, colour: string | CanvasGradient, x: number, y: number, radiusX: number, radiusY: number) => {
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, 0, 0, lap);
    context.fillStyle = colour;
    context.fill();
};

const lampAt = (lamp: number): Point => {
    const spot = floorAt((Math.PI * (lamp + 0.5)) / lamps, 1);
    return { x: spot.x, y: spot.y + drum / 2 };
};

// Rows Of Seats Round The Ring, Higher Outward
const seatAt = (row: number, angle: number): Point => ({ x: centre.x + Math.cos(angle) * (700 + row * 100), y: centre.y + 30 - row * 20 + Math.sin(angle) * (400 + row * 24) });

// Whoever Sits Further Down Is Nearer And Bigger
const seatSize = (y: number) => 0.6 + Math.max(0, y - 80) / 1100;

// Someone Watching, Seen Dimly From Their Seat Up
const drawWatcher = (context: CanvasRenderingContext2D, x: number, y: number, size: number, jacket: string, face: string) => {
    context.fillStyle = jacket;
    context.beginPath();
    context.roundRect(x - 15 * size, y - 34 * size, 30 * size, 44 * size, 13 * size);
    context.fill();
    fillOval(context, face, x, y - 45 * size, 11 * size, 11 * size);
};

// Flags On A String Between Two Poles, Sagging
const drawBunting = (context: CanvasRenderingContext2D, from: Point, to: Point) => {
    const hang = (share: number): Point => ({ x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share + 190 * share * (1 - share) });
    strokeLine(context, terrain.rock, strokes.hair, () => {
        context.moveTo(from.x, from.y);
        for (let bend = 1; bend <= 12; bend++) context.lineTo(hang(bend / 12).x, hang(bend / 12).y);
    });
    for (let flag = 0; flag < 12; flag++) {
        const { x, y } = hang((flag + 0.5) / 12);
        context.fillStyle = hallColours[flag % hallColours.length];
        context.beginPath();
        context.moveTo(x - 13, y);
        context.lineTo(x + 13, y);
        context.lineTo(x, y + 28);
        context.closePath();
        context.fill();
    }
};

// The Big Top Round The Ring
const drawHall = (context: CanvasRenderingContext2D) => {
    const random = seeded(11);
    context.fillStyle = colours.page;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.fillStyle = alpha(terrain.tile, alphas.faded);
    context.beginPath();
    for (let stripe = 0; stripe < 20; stripe += 2) {
        context.moveTo(centre.x, -220);
        for (const edge of [stripe, stripe + 1]) context.lineTo(centre.x + Math.cos((Math.PI * edge) / 19) * 2400, -220 + Math.sin((Math.PI * edge) / 19) * 2400);
        context.closePath();
    }
    context.fill();
    // Rows From The Back, Each Hiding Feet Behind It
    for (let row = 3; row >= 0; row--) {
        const wide = seatAt(row, 0).x - centre.x;
        const middle = seatAt(row, 0).y;
        const high = middle - seatAt(row, -Math.PI / 2).y;
        const seats = 90 + row * 14;
        let last: Point | null = null;
        for (let seat = 0; seat < seats; seat++) {
            const angle = (lap * (seat + 0.3 * random())) / seats;
            const spot = seatAt(row, angle);
            const [coat, missing] = [random(), random()];
            const size = seatSize(spot.y);
            // Empty Seats, Curtain, Aisles And Front Stay Free
            if (missing < 0.08 || (last && Math.hypot(spot.x - last.x, spot.y - last.y) < 36 * size) || Math.sin(angle) > 0.45 || Math.abs(spot.x - centre.x) < 110 || Math.abs(Math.abs(Math.cos(angle)) - 0.72) < 0.03) continue;
            last = spot;
            drawWatcher(context, spot.x, spot.y, size, alpha(coats[Math.floor(coat * coats.length)], alphas.faded), alpha(terrain.plaster, alphas.faded));
        }
        fillOval(context, row % 2 ? terrain.shade : colours.page, centre.x, middle + 6, wide - 4, high - 4);
        context.lineWidth = strokes.hair;
        context.strokeStyle = colours.line;
        context.stroke();
    }
    // The Curtain The Show Comes Through, Gold Along Its Top
    context.fillStyle = terrain.tile;
    context.fillRect(centre.x - 92, 96, 184, 190);
    context.fillStyle = alpha(colours.chrome, alphas.faded);
    context.fillRect(centre.x - 92, 96, 184, 190);
    context.fillStyle = terrain.shadow;
    for (let fold = 0; fold < 8; fold++) context.fillRect(centre.x - 92 + fold * 23, 96, 11, 190);
    context.fillStyle = terrain.gold;
    context.fillRect(centre.x - 104, 90, 208, 12);
    for (let scallop = 0; scallop < 8; scallop++) fillOval(context, terrain.gold, centre.x - 91 + scallop * 26, 102, 13, 13);
    // Sawdust, And The Ring's Curb Of Painted Blocks
    const [curbWide, curbHigh, curbY] = [across + 66, upDown + 50, centre.y + drum + 4];
    fillOval(context, terrain.shadow, centre.x, curbY + 12, curbWide + 16, curbHigh + 14);
    fillOval(context, terrain.timber, centre.x, curbY, curbWide, curbHigh);
    fillOval(context, alpha(colours.chrome, alphas.faded), centre.x, curbY, curbWide, curbHigh);
    context.lineCap = "butt";
    context.lineWidth = 20;
    for (const [colour, shift] of [
        [terrain.tile, 0],
        [terrain.slab, 40],
    ] as const) {
        context.setLineDash([40, 40]);
        context.lineDashOffset = shift;
        context.beginPath();
        context.ellipse(centre.x, curbY, curbWide, curbHigh, 0, 0, lap);
        context.strokeStyle = colour;
        context.stroke();
    }
    context.setLineDash([]);
    // The Hall Lies Dark, Only The Ring Is Lit
    context.save();
    context.translate(centre.x, centre.y);
    context.scale(1, 0.62);
    const dark = context.createRadialGradient(0, 0, across, 0, 0, 1250);
    dark.addColorStop(0, alpha(colours.chrome, alphas.tint));
    dark.addColorStop(1, alpha(colours.chrome, alphas.soft));
    context.fillStyle = dark;
    context.fillRect(-centre.x, -centre.y / 0.62, boardWidth, boardHeight / 0.62);
    context.restore();
    const poles = [
        { x: -30, y: 190 },
        { x: 430, y: 84 },
        { x: centre.x, y: 70 },
        { x: boardWidth - 430, y: 84 },
        { x: boardWidth + 30, y: 190 },
    ];
    context.globalAlpha = alphas.soft;
    for (const [index, pole] of poles.slice(1).entries()) drawBunting(context, poles[index], pole);
    context.globalAlpha = 1;
    // Those Nearest You, Dark Heads And Shoulders
    for (let seat = 0; seat < 16; seat++) {
        const beyond = 480 + (seat % 8) * 66 + random() * 24;
        const x = centre.x + (seat < 8 ? -beyond : beyond);
        const y = 1000 - (beyond - 480) * 0.3 + random() * 12;
        fillOval(context, colours.page, x, y - 58, 21, 24);
        fillOval(context, colours.page, x, y + 110, 44, 144);
    }
};

// Glowing Sticks Sway, Now And Then A Camera Flashes
const drawCrowdLights = (context: CanvasRenderingContext2D, now: number) => {
    for (let stick = 0; stick < 18; stick++) {
        const angle = Math.PI * (0.95 + (1.1 * (stick + 0.5)) / 18);
        const spot = seatAt(stick % 3, angle);
        if (Math.abs(spot.x - centre.x) < 130) continue;
        const size = seatSize(spot.y);
        const sway = Math.sin(now / 420 + stick * 1.3) * 0.5;
        const [handX, handY] = [spot.x + 14 * size, spot.y - 44 * size];
        strokeLine(context, alpha(hallColours[stick % hallColours.length], alphas.others), strokes.ring * size, () => {
            context.moveTo(handX, handY);
            context.lineTo(handX + Math.sin(sway) * 30 * size, handY - Math.cos(sway) * 30 * size);
        });
    }
    const flash = Math.floor(now / 700);
    const gone = (now % 700) / 200;
    const seat = seatAt(flash % 4, Math.PI * (1.02 + 0.96 * ((flash * 0.618) % 1)));
    if (gone >= 1 || Math.abs(seat.x - centre.x) < 130) return;
    context.globalAlpha = 1 - gone;
    drawGlow(context, seat.x, seat.y - 30, 34, "#ffffff");
    context.globalAlpha = 1;
};

// The Drum, Its Floor And Everyone's Pad, All Still
const drawStage = (context: CanvasRenderingContext2D, count: number) => {
    drawHall(context);
    // Two Lamps Under The Roof, Their Beams Meeting
    for (const side of [-1, 1]) {
        const lamp = centre.x + side * 620;
        const beam = context.createLinearGradient(lamp, 110, centre.x, centre.y);
        beam.addColorStop(0, colours.lineStrong);
        beam.addColorStop(1, "rgba(255, 255, 255, 0)");
        context.fillStyle = beam;
        context.beginPath();
        context.moveTo(lamp - 26, 110);
        context.lineTo(lamp + 26, 110);
        context.lineTo(centre.x + side * 120, centre.y + 180);
        context.lineTo(centre.x - side * 420, centre.y + 60);
        context.closePath();
        context.fill();
        fillOval(context, terrain.cliff, lamp, 98, 34, 22);
        fillOval(context, terrain.cap, lamp - side * 6, 108, 24, 11);
        drawGlow(context, lamp, 108, 70, terrain.cap);
    }
    const skirt = () => {
        context.moveTo(centre.x + across, centre.y);
        context.lineTo(centre.x + across, centre.y + drum);
        context.ellipse(centre.x, centre.y + drum, across, upDown, 0, 0, Math.PI);
        context.lineTo(centre.x - across, centre.y);
        context.ellipse(centre.x, centre.y, across, upDown, 0, Math.PI, lap);
    };
    drawShadowOf(context, depths.panel, skirt);
    context.beginPath();
    skirt();
    context.fillStyle = terrain.shade;
    context.fill();
    // Panels Round The Drum, A Lamp On Each
    context.fillStyle = terrain.cliff;
    context.beginPath();
    for (let panel = 0; panel < lamps; panel += 2) {
        const [from, to] = [(Math.PI * panel) / lamps, (Math.PI * (panel + 1)) / lamps];
        context.ellipse(centre.x, centre.y, across, upDown, 0, from, to);
        context.ellipse(centre.x, centre.y + drum, across, upDown, 0, to, from, true);
        context.closePath();
        const next = floorAt((Math.PI * (panel + 2)) / lamps, 1);
        context.moveTo(next.x, next.y);
    }
    context.fill();
    for (let lamp = 0; lamp < lamps; lamp++) fillOval(context, colours.chrome, lampAt(lamp).x, lampAt(lamp).y, 7, 7);
    // The Floor In Wedges, Lighter In The Middle
    fillOval(context, colours.lifted, centre.x, centre.y, across, upDown);
    context.fillStyle = colours.hover;
    context.beginPath();
    for (let wedge = 0; wedge < wedges; wedge += 2) {
        context.moveTo(centre.x, centre.y);
        context.ellipse(centre.x, centre.y, across, upDown, 0, (lap * wedge) / wedges, (lap * (wedge + 1)) / wedges);
        context.closePath();
    }
    context.fill();
    context.save();
    context.translate(centre.x, centre.y);
    context.scale(1, upDown / across);
    const light = context.createRadialGradient(0, 0, 0, 0, 0, across);
    light.addColorStop(0, colours.line);
    light.addColorStop(1, "rgba(0, 0, 0, 0.22)");
    fillOval(context, light, 0, 0, across, across);
    context.restore();
    context.beginPath();
    context.ellipse(centre.x, centre.y, across - strokes.bold / 2, upDown - strokes.bold / 2, 0, 0, lap);
    context.lineWidth = strokes.bold;
    context.strokeStyle = colours.textFaint;
    context.stroke();
    for (let place = 0; place < count; place++) {
        const spot = floorAt(angleOf(count, place), ringShare);
        fillOval(context, colours.hover, spot.x, spot.y, 46, 26);
        context.lineWidth = strokes.hair;
        context.strokeStyle = colours.line;
        context.stroke();
    }
};

// The Lamps Chase The Bars Round, Amber When They Turn
const drawLamps = (context: CanvasRenderingContext2D, turned: number, warning: number) => {
    context.beginPath();
    for (let lamp = 0; lamp < lamps; lamp++) {
        if ((((lamp - Math.floor(turned * 3)) % 4) + 4) % 4 > 1) continue;
        const { x, y } = lampAt(lamp);
        context.moveTo(x + 5, y);
        context.arc(x, y, 5, 0, lap);
    }
    context.fillStyle = terrain.cap;
    context.fill();
    if (warning <= 0) return;
    context.globalAlpha = warning;
    context.fillStyle = colours.warning;
    context.fill();
    context.globalAlpha = 1;
};

// Arrows On The Floor Swing Round To The New Way
const drawArrows = (context: CanvasRenderingContext2D, turn: NonNullable<ReturnType<typeof turnNow>>) => {
    const swing = turn.way * (1 - 2 * ease((turn.warnedFor - 250) / 450));
    const drift = (-turn.way * Math.max(0, turn.warnedFor - 500)) / 1400;
    const at = (angle: number, share: number) => floorAt(angle, arrowShare + share);
    context.globalAlpha = turn.shown;
    strokeLine(
        context,
        colours.warning,
        strokes.bold * 2,
        () => {
            for (let arrow = 0; arrow < arrows; arrow++) {
                const middle = drift + (lap * (arrow + 0.5)) / arrows;
                context.moveTo(at(middle - 0.34 * swing, 0).x, at(middle - 0.34 * swing, 0).y);
                for (let bend = 1; bend <= 8; bend++) context.lineTo(at(middle + (-0.34 + bend * 0.07) * swing, 0).x, at(middle + (-0.34 + bend * 0.07) * swing, 0).y);
            }
        },
        "butt",
    );
    context.fillStyle = colours.warning;
    context.beginPath();
    for (let arrow = 0; arrow < arrows; arrow++) {
        const middle = drift + (lap * (arrow + 0.5)) / arrows;
        const corners = [at(middle + 0.18 * swing, -0.075), at(middle + 0.46 * swing, 0), at(middle + 0.18 * swing, 0.075)];
        corners.forEach((corner, index) => (index ? context.lineTo(corner.x, corner.y) : context.moveTo(corner.x, corner.y)));
        context.closePath();
    }
    context.fill();
    context.globalAlpha = 1;
};

// The Post Bars Turn On, Its Lamp Amber At Turns
const drawHub = (context: CanvasRenderingContext2D, turned: number, warning: number) => {
    const width = across * hubShare;
    const top = centre.y - highBy - highWidth;
    const post = across * postShare;
    fillOval(context, terrain.cliff, centre.x, centre.y, width, upDown * hubShare);
    context.fillStyle = terrain.slate;
    context.fillRect(centre.x - post, top, post * 2, centre.y - top);
    context.fillStyle = terrain.cliff;
    context.beginPath();
    for (let stripe = 0; stripe < 6; stripe++) {
        const angle = turned + (lap * stripe) / 6;
        if (Math.sin(angle) <= 0) continue;
        const half = 5 * Math.sin(angle);
        context.rect(centre.x + Math.cos(angle) * (post - half) - half, top, half * 2, centre.y - top);
    }
    context.fill();
    // A Turning Collar For Each Height
    for (const [up, thick] of [
        [lowBy, lowWidth],
        [highBy, highWidth],
    ]) {
        context.fillStyle = terrain.shade;
        context.beginPath();
        context.ellipse(centre.x, centre.y - up - thick * 0.6, post * 1.3, post * 0.74, 0, Math.PI, lap);
        context.ellipse(centre.x, centre.y - up + thick * 0.6, post * 1.3, post * 0.74, 0, 0, Math.PI);
        context.fill();
        fillOval(context, terrain.cliff, centre.x, centre.y - up - thick * 0.6, post * 1.3, post * 0.74);
        fillOval(context, terrain.slate, centre.x, centre.y - up - thick * 0.6, post, post * 0.57);
    }
    // The Post Goes On Up From Its Lower Collar
    context.fillStyle = terrain.slate;
    context.fillRect(centre.x - post, centre.y - highBy + highWidth, post * 2, highBy - highWidth - lowBy - lowWidth * 0.6);
    fillOval(context, terrain.cliff, centre.x, top, width * 0.7, upDown * hubShare * 0.7);
    if (warning > 0) {
        context.globalAlpha = warning;
        drawGlow(context, centre.x, top - 10, 60, colours.warning);
        context.globalAlpha = 1;
    }
    fillOval(context, warning > 0.5 ? colours.warning : terrain.cap, centre.x, top - 10, 11, 11);
};

// Standing On The Stage, Painted Back To Front
interface Standing {
    y: number;
    paint: () => void;
}

// In Pieces, Each Before Or Behind The Players Near It
const standBar = (context: CanvasRenderingContext2D, bar: Bar, angle: number, shown: number, flash: number): Standing[] => {
    const [colour, width, up] = bar.low ? [colours.danger, lowWidth, lowBy] : [colours.accent, highWidth, highBy];
    const standing: Standing[] = [];
    for (let piece = 0; piece < pieces; piece++) {
        const [from, to] = [Math.max(postShare, piece / pieces), (piece + 1) / pieces];
        standing.push({
            y: floorAt(angle, (from + to) / 2).y,
            paint: () => {
                const trail = () => barLine(context, angle, from, to, up);
                const cap = piece === pieces - 1 ? "round" : "butt";
                context.globalAlpha = shown;
                strokeLine(context, colour, width, trail, cap);
                if (piece % 2) strokeLine(context, bar.low ? colours.textFaint : colours.hover, width, trail, cap);
                if (flash > 0) {
                    context.globalAlpha = shown * flash;
                    strokeLine(context, colours.warning, width, trail, cap);
                }
                if (piece) return;
                // The Knuckle It Is Bolted On By
                const joint = floorAt(angle, postShare);
                context.globalAlpha = shown;
                fillOval(context, terrain.cliff, joint.x, joint.y - up, width * 0.66, width * 0.66);
                fillOval(context, terrain.slate, joint.x, joint.y - up - 1, width * 0.34, width * 0.34);
            },
        });
    }
    if (bar.low) return standing;
    const foot = floorAt(angle, 1);
    standing.push({
        y: foot.y + 1,
        paint: () => {
            context.globalAlpha = shown;
            strokeLine(context, colours.accent, strokes.bold, () => {
                context.moveTo(foot.x, foot.y);
                context.lineTo(foot.x, foot.y - highBy);
            });
        },
    });
    return standing;
};

const drawHeart = (context: CanvasRenderingContext2D, x: number, y: number, size: number) => {
    drawGlow(context, x, y, size * 2.6, terrain.bloom);
    drawShape(context, "heart", x, y, size, terrain.bloom);
    context.beginPath();
    context.arc(x - size * 0.4, y - size * 0.4, size * 0.2, 0, lap);
    context.fillStyle = colours.text;
    context.fill();
};

export default {
    id: "spinJump",
    title: "Spin Jump",
    rule: "Click to jump red, stay down for blue, amber means they turn back",
    blurb: "Jump the red bars, duck the blue",
    track: "circus",
    mouse: "point",

    start: (slots, random, goAt) => {
        const { bars, turns, passes } = courseOf(random, slots.length, goAt);
        const heartTimes: number[] = [];
        for (let time = between(random, ...heartEvery); time < length - heartFor; time += between(random, ...heartEvery)) heartTimes.push(Math.round(time));
        return {
            slots,
            goAt,
            endsAt: goAt + length,
            order: [...slots],
            bars,
            turns,
            cues: turns.flatMap((turn) => [
                { name: "signal", at: goAt + turn - slowFor - warnFor },
                { name: "roll", at: goAt + turn },
            ]),
            passes: Object.fromEntries(slots.map((slot, place) => [slot, passes[place]])),
            lives: Object.fromEntries(slots.map((slot) => [slot, startLives])),
            jumps: {},
            struckAt: {},
            outAt: {},
            clean: Object.fromEntries(slots.map((slot) => [slot, 0])),
            heartTimes,
            heart: null,
            queue: shuffle(random, slots),
            settledAt: null,
        };
    },

    tick: (game, now, _positions, lags, effects) => {
        // Judged Once No Click Under Way Can Change It
        for (const slot of game.order) {
            const passes = game.passes[slot];
            while (passes.length && now >= passes[0].at + passes[0].overlap + lagOf(lags, slot)) judge(game, slot, passes.shift()!, effects);
        }
        takeHeart(game, now, effects);
        if (game.heartTimes.length && now >= game.goAt + game.heartTimes[0] - showLead) bringHeart(game, game.goAt + game.heartTimes.shift()!);
        while (game.cues.length && now >= game.cues[0].at - showLead) effects.push({ kind: "sound", ...game.cues.shift()! });
        if (game.settledAt === null && game.slots.filter((slot) => game.lives[slot] > 0).length <= 1) {
            game.settledAt = Math.round(now);
            game.endsAt = Math.min(game.endsAt, game.settledAt + endAfter);
        }
    },

    click: (game, slot, message, now) => {
        if (!isClick(message) || !game.slots.includes(slot) || game.lives[slot] <= 0) return;
        // A Jump Starts When They Clicked, Once Landed And Rested
        const seen = Math.round(now - message.lag);
        const jumps = game.jumps[slot] ?? [];
        if (seen < game.goAt || seen > game.endsAt || seen < (jumps.at(-1) ?? -Infinity) + jumpFor + restFor - restSlack) return;
        game.jumps[slot] = [...jumps.slice(-1), seen];
    },

    // Bars, Turns And Hearts Reach The View 150 Ms Ahead
    view: (game, now) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        order: game.order,
        bars: game.bars.filter((bar) => now >= bar.showAt - showLead),
        turns: game.turns.filter((turn) => now >= game.goAt + turn - slowFor - warnFor - showLead),
        lives: Object.fromEntries(game.slots.map((slot) => [slot, game.lives[slot]])),
        jumps: game.jumps,
        struckAt: game.struckAt,
        outAt: game.outAt,
        heart: game.heart,
    }),

    // Nobody Moves A Pointer Here, The Game Draws Everyone
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Off By A Little, Now And Then By Too Much
    bot: (view, { slot, now, luck }) => {
        if ((view.lives[slot] ?? 0) <= 0 || now < view.goAt || now < (view.jumps[slot]?.at(-1) ?? -Infinity) + jumpFor + restFor) return null;
        const passes = passesOf(view.bars, motionOf(view.turns), angleOf(view.order.length, view.order.indexOf(slot)), view.goAt, now, now + 1400);
        const low = passes.find((pass) => pass.low);
        const heart = view.heart;
        // A Heart Is Worth A Jump Without Bars Near
        if (heart?.slot === slot && heart.takenAt === undefined && now > heart.showAt + 300 + 300 * luck(`heart ${heart.showAt}`) && now < heart.showAt + heartFor - heartFrom && passes.every((pass) => pass.at > now + jumpFor + restFor)) return { click: true };
        if (!low) return null;
        const starts = startsFor(passes, -Infinity, 0);
        const planned = starts.length ? starts[Math.floor(starts.length / 2)].start : low.at - jumpFor / 2;
        const start = planned + (luck(`off ${low.at}`) - 0.5) * 400 + (luck(`slip ${low.at}`) < 0.12 ? 260 : 0);
        return { click: now >= start && now < start + 80 };
    },

    draw: (context, view, page) => {
        const now = page.now;
        const count = view.order.length;
        const seconds = Math.max(0, now - view.goAt) / 1000;
        const motion = motionOf(view.turns);
        const turned = turnedAt(motion, seconds);
        const turn = turnNow(view, now);
        const flash = turn ? turn.shown * turn.flash : 0;
        drawLayer(context, "spin stage", String(count), (still) => drawStage(still, count));
        drawCrowdLights(context, now);
        drawLamps(context, turned, turn?.shown ?? 0);
        if (turn) drawArrows(context, turn);
        const bars = view.bars.filter((bar) => now >= bar.showAt).map((bar) => ({ bar, angle: bar.offset + turned, shown: ease((now - bar.showAt) / fadeInFor) }));
        const players = view.order.flatMap((slot, place) => {
            if (view.lives[slot] === undefined) return [];
            const angle = angleOf(count, place);
            const jumps = jumpsOf(view, slot, page);
            // Another's Jump Seen Late Rises Quickly Into Place
            const rise = heightAt(jumps, now) * (slot === page.you ? 1 : ease(shownFor(`spin jump ${slot}`, jumps.at(-1) ?? null, now) / fadeFor));
            return [{ slot, angle, jumps, rise, spot: floorAt(angle, ringShare) }];
        });
        // On The Floor: Shadows, Your Ring And Lives
        for (const { bar, angle, shown } of bars) {
            context.globalAlpha = shown;
            strokeLine(context, alpha(colours.chrome, alphas.faded), bar.low ? lowWidth : highWidth, () => barLine(context, angle, hubShare, 1, 0));
            if (bar.low) strokeLine(context, colours.dangerTonal, glowWidth, () => barLine(context, angle, hubShare, 1, lowBy));
        }
        for (const { slot, spot, rise } of players) {
            const shrink = 1 - (0.4 * rise) / jumpHeight;
            const lives = view.lives[slot] ?? 0;
            context.globalAlpha = 1;
            fillOval(context, alpha(colours.chrome, alphas.soft), spot.x, spot.y, shadowWidth * shrink, shadowHeight * shrink);
            if (slot === page.you) {
                context.beginPath();
                context.ellipse(spot.x, spot.y, shadowWidth + ringGap, shadowHeight + ringGap / 2, 0, 0, lap);
                context.lineWidth = strokes.thin;
                context.strokeStyle = colours.accent;
                context.stroke();
            }
            if (lives <= 0) continue;
            for (const [colour, from, to] of [
                [terrain.bloom, 0, lives],
                [colours.textFaint, lives, startLives],
            ] as const) {
                context.beginPath();
                for (let pip = from; pip < to; pip++) trace(context, "heart", spot.x + (pip - 1) * pipSpace, spot.y + shadowHeight + ringGap + pipSize, pipSize);
                context.fillStyle = colour;
                context.fill();
            }
        }
        const standing: Standing[] = [{ y: centre.y, paint: () => drawHub(context, turned, turn?.shown ?? 0) }, ...bars.flatMap(({ bar, angle, shown }) => standBar(context, bar, angle, shown, flash))];
        // Each Player Standing Or Jumping, A Hit Flashing
        for (const { slot, spot, angle, rise } of players) {
            const struck = struckOf(view, slot, page, slot === page.you ? passesOf(view.bars, motion, angle, view.goAt, now - hitFor, now) : []);
            const recent = struck !== undefined && now - struck < hitFor * 2;
            const age = recent ? shownFor(`spin hit ${slot}`, struck, now) : hitFor;
            const burst = ease(age / hitFor);
            standing.push({
                y: spot.y,
                paint: () => {
                    const outAt = view.outAt[slot];
                    const ghost = outAt === undefined ? 1 : 1 - (1 - alphas.faded) * ease((now - outAt) / fadeOutFor);
                    const x = spot.x + (burst < 1 ? Math.sin(age / 18) * 7 * (1 - burst) : 0);
                    const y = spot.y - standHeight - rise;
                    context.globalAlpha = 1;
                    drawMarker(context, slot, x, y, markerSize, ghost * (slot === page.you ? 1 : alphas.others));
                    if (outAt !== undefined && now >= outAt) drawCross(context, x, y, markerSize);
                    if (burst >= 1) return;
                    drawShape(context, lookOf(slot).shape, x, y, markerSize, colours.text, 1 - burst);
                    context.globalAlpha = 1 - burst;
                    context.beginPath();
                    context.arc(spot.x, y, markerSize + ringGap + hitGrowth * burst, 0, lap);
                    context.lineWidth = strokes.ring;
                    context.strokeStyle = colours.warning;
                    context.stroke();
                },
            });
            if (slot === page.you && burst < 1) standing.push({ y: Infinity, paint: () => drawRim(context, colours.danger, 1 - burst) });
        }
        standing.sort((first, second) => first.y - second.y);
        for (const thing of standing) {
            context.globalAlpha = 1;
            thing.paint();
        }
        context.globalAlpha = 1;
        // The Heart Over Its Player, Popping Once Touched
        const heart = view.heart;
        const under = players.find((player) => player.slot === heart?.slot);
        if (!heart || !under || (view.lives[heart.slot] ?? 0) <= 0 || now < heart.showAt) return;
        const caught = heart.takenAt ?? caughtAt(heart, under.jumps);
        const x = under.spot.x;
        const y = under.spot.y - heartBy;
        const popped = caught === undefined ? -1 : now - caught;
        const left = popped >= 0 ? 1 - ease(popped / fadeFor) : ease((heart.showAt + heartFor - now) / fadeFor);
        if (left > 0) {
            context.globalAlpha = left * ease((now - heart.showAt) / fadeFor);
            drawHeart(context, x, y - (1 - ease((now - heart.showAt) / fadeInFor)) * 40, heartSize * (popped >= 0 ? 1 + 0.6 * ease(popped / fadeFor) : 1 + 0.06 * Math.sin(now / 130)));
            context.globalAlpha = 1;
        }
        if (popped >= 0 && popped < popFor) drawPop(context, "+1", x, y, popped, terrain.bloom);
    },

    outs: (view) => Object.keys(view.outAt).map(Number),

    scoreOf: (view, slot) => ((view.lives[slot] ?? 0) > 0 ? countText(view.lives[slot], "Life", "Lives") : "Out"),

    // The Last Passes Wait For Clicks Still On Their Way
    done: (game, now) => now >= game.endsAt + grace,

    // Players In By Lives, Then Out By When, Later Better
    standings: (game) => game.slots.map((slot) => ({ slot, score: game.lives[slot] > 0 ? 1000000 + game.lives[slot] : (game.outAt[slot] ?? game.goAt) - game.goAt })),

    resultOf: (game, slot) => (game.lives[slot] > 0 ? `${countText(game.lives[slot], "Life", "Lives")} Left` : `Out After ${durationText((game.outAt[slot] ?? game.goAt) - game.goAt)}`),

    award: (game) => ({
        title: "Spring Heels",
        lines: ["Never touched the floor", "Could do this all day"],
        lowest: false,
        entries: game.slots.filter((slot) => game.clean[slot] > 0).map((slot) => ({ slot, value: game.clean[slot], text: countText(game.clean[slot], "Jump") })),
    }),
} satisfies MiniGame<SpinJumpGame, SpinJumpView>;

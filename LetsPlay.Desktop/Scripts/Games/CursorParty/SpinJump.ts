import type { Control, DrawPage, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarker, drawShape, lookOf } from "../Players.ts";
import { between, whole } from "../Random.ts";
import { alpha, alphas, colours, countText, depths, drawShadowOf, durationText, ease, fadeOutFor, hitFor, hitGrowth, ringGap, strokes } from "../Theme.ts";

// A Bar Turns From Its Offset, Low Jumped, High Ducked
export interface Bar {
    low: boolean;
    offset: number;
    showAt: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

export interface SpinJumpGame extends MiniGameState {
    goAt: number;
    endsAt: number;

    // Every Spot From The Start, So A Leaver Moves Nobody
    order: number[];
    bars: Bar[];
    lives: BySlot;

    // The Last Two Jump Starts, A Later Never Hides One
    jumps: { [slot: number]: number[] };

    // Each Bar's Next Pass At Each Player, Keyed "bar slot"
    passes: { [key: string]: number };

    // The Last Hit's Pass, And When The Host Judged It
    struckAt: SomeSlots;
    hitAt: SomeSlots;
    outAt: SomeSlots;
    clean: BySlot;
    settledAt: number | null;
}

export interface SpinJumpView {
    endsAt: number;
    goAt: number;
    order: number[];
    bars: Bar[];
    lives: BySlot;
    jumps: SomeSlots;
    hitAt: SomeSlots;
    outAt: SomeSlots;
}

// 50 S At Most, 1 S After One Is Left
export const length = 50000;
export const endAfter = 1000;

// A Tilted Ellipse, Players On A Ring At 78%
export const centre: Point = { x: 960, y: 590 };
export const across = 560;
export const upDown = 320;
export const ringShare = 0.78;
export const startLives = 3;

// A Jump Lasts 500 Ms, Then 120 Ms Of Rest
export const jumpFor = 500;
export const restFor = 120;

// Judged 60 Ms Each Side, 150 Ms After
export const clearFor = 60;
export const grace = 150;
export const safeFor = 700;

// Bars Show 150 Ms After The View, Hitting After 600
export const showLead = 150;
export const fadeInFor = 600;
export const barTimes = [1000, 12000, 26000];
export const nearest = 0.6;

// Radians Turned After Go, Laps From 3.9 S To 1.3
export const turned = (seconds: number): number => 1.6 * seconds + 0.035 * seconds * seconds;
const secondsFor = (angle: number) => (-1.6 + Math.sqrt(1.6 * 1.6 + 4 * 0.035 * angle)) / (2 * 0.035);
const lap = Math.PI * 2;

const hubShare = 0.07;
const thickness = 18;
const markerSize = 18;
const standHeight = 26;
const jumpHeight = 90;
const highBy = 64;
const shadowWidth = 20;
const shadowHeight = 8;
const pipRadius = 5;
const pipSpace = 14;
const highPieces = 10;
const lowWidth = 12;
const glowWidth = 28;
const highWidth = 10;
const pointer: Control = { mode: "point" };

export const barAngle = (bar: Bar, goAt: number, now: number): number => bar.offset + turned((now - goAt) / 1000);

// Slot Order From The Top, Clockwise
export const angleOf = (count: number, index: number): number => -Math.PI / 2 + (lap * index) / count;

export const floorAt = (angle: number, share: number): Point => ({ x: centre.x + Math.cos(angle) * across * share, y: centre.y + Math.sin(angle) * upDown * share });

// The First Moment After after That The Bar Crosses angle
export const nextPass = (bar: Bar, angle: number, goAt: number, after: number): number => {
    const laps = Math.floor((barAngle(bar, goAt, Math.max(after, goAt)) - angle) / lap) + 1;
    return goAt + 1000 * secondsFor(angle + laps * lap - bar.offset);
};

// Low From Seed, High Opposite, High A Quarter Ahead
export const barsOf = (random: Random, count: number, goAt: number): Bar[] => {
    const spacing = lap / count;
    // Once Shown, 0.6 Rad At Least Before Its Next Player
    const ahead = between(random, nearest, Math.max(nearest, spacing));
    const offset = angleOf(count, whole(random, 0, count - 1)) - ahead - turned((barTimes[0] + fadeInFor) / 1000);
    return [
        { low: true, offset, showAt: goAt + barTimes[0] },
        { low: false, offset: offset + Math.PI, showAt: goAt + barTimes[1] },
        { low: false, offset: offset + Math.PI / 2, showAt: goAt + barTimes[2] },
    ];
};

// In The Air The Whole Window, Or Any Moment
const clearOf = (jumps: readonly number[], pass: number) => jumps.some((start) => start <= pass - clearFor && start + jumpFor >= pass + clearFor);
const airOf = (jumps: readonly number[], pass: number) => jumps.some((start) => start < pass + clearFor && start + jumpFor > pass - clearFor);

const judge = (game: SpinJumpGame, slot: number, bar: Bar, pass: number, now: number, effects: Effect[]) => {
    if (!game.slots.includes(slot) || game.away?.has(slot) || game.lives[slot] <= 0) return;
    const jumps = game.jumps[slot] ?? [];
    if (bar.low && clearOf(jumps, pass)) game.clean[slot] += 1;
    const hit = bar.low ? !clearOf(jumps, pass) : airOf(jumps, pass);
    if (!hit || pass < (game.struckAt[slot] ?? -Infinity) + safeFor) return;
    game.lives[slot] -= 1;
    game.struckAt[slot] = pass;
    game.hitAt[slot] = Math.round(now);
    effects.push({ kind: "sound", name: "boom", slot });
    if (game.lives[slot] > 0) return;
    game.outAt[slot] = Math.round(pass);
    effects.push({ kind: "sound", name: "out" });
};

// Your Click Starts Your Jump Until The View Has It
const jumpOf = (view: SpinJumpView, slot: number, page: DrawPage) => {
    const held = view.jumps[slot];
    const clickedAt = page.clickedAt;
    if (slot !== page.you || clickedAt === undefined || (view.lives[slot] ?? 0) <= 0 || clickedAt < view.goAt) return held;
    const answered = held !== undefined && held > clickedAt - grace;
    const allowed = held === undefined || clickedAt >= held + jumpFor + restFor;
    return !answered && allowed && page.now - clickedAt < jumpFor ? clickedAt : held;
};

// A Bar From Hub To Rim, Lifted By up
const barLine = (context: CanvasRenderingContext2D, angle: number, from: number, to: number, up: number) => {
    const start = floorAt(angle, from);
    const end = floorAt(angle, to);
    context.beginPath();
    context.moveTo(start.x, start.y - up);
    context.lineTo(end.x, end.y - up);
};

const strokeBar = (context: CanvasRenderingContext2D, colour: string, width: number) => {
    context.lineCap = "round";
    context.lineWidth = width;
    context.strokeStyle = colour;
    context.stroke();
};

// Standing On The Stage, Painted Back To Front
interface Standing {
    y: number;
    paint: () => void;
}

const drawStage = (context: CanvasRenderingContext2D) => {
    const stage = () => context.ellipse(centre.x, centre.y + thickness, across, upDown, 0, 0, lap);
    drawShadowOf(context, depths.panel, stage);
    context.beginPath();
    stage();
    context.fillStyle = colours.chrome;
    context.fill();
    context.beginPath();
    context.ellipse(centre.x, centre.y, across, upDown, 0, 0, lap);
    context.fillStyle = colours.surface;
    context.fill();
    context.fillStyle = alpha(colours.lifted, alphas.soft);
    context.fill();
    context.lineWidth = strokes.bold;
    context.strokeStyle = colours.lineStrong;
    context.stroke();
    context.beginPath();
    context.ellipse(centre.x, centre.y, across * hubShare, upDown * hubShare, 0, 0, lap);
    context.fillStyle = colours.lifted;
    context.fill();
    context.lineWidth = strokes.thin;
    context.stroke();
};

export default {
    id: "spinJump",
    title: "Spin Jump",
    rule: "Click to jump the red bar, stay down under the blue ones",
    blurb: "Jump the red bar, duck the blue",
    track: "dance",
    mouse: "point",

    start: (slots, random, goAt) => ({
        slots,
        goAt,
        endsAt: goAt + length,
        order: [...slots],
        bars: barsOf(random, slots.length, goAt),
        lives: Object.fromEntries(slots.map((slot) => [slot, startLives])),
        jumps: {},
        passes: {},
        struckAt: {},
        hitAt: {},
        outAt: {},
        clean: Object.fromEntries(slots.map((slot) => [slot, 0])),
        settledAt: null,
    }),

    tick: (game, now, positions, lags, effects) => {
        for (const [index, bar] of game.bars.entries()) {
            if (now < bar.showAt) continue;
            for (const [place, slot] of game.order.entries()) {
                const angle = angleOf(game.order.length, place);
                const key = `${index} ${slot}`;
                let pass = (game.passes[key] ??= nextPass(bar, angle, game.goAt, bar.showAt));
                // Judged Once Clicks Are In, None While Fading In
                while (now >= pass + clearFor + grace) {
                    if (pass >= bar.showAt + fadeInFor && pass <= game.endsAt) judge(game, slot, bar, pass, now, effects);
                    pass = nextPass(bar, angle, game.goAt, pass + 1);
                }
                game.passes[key] = pass;
            }
        }
        if (game.settledAt === null && game.slots.filter((slot) => game.lives[slot] > 0).length <= 1) {
            game.settledAt = Math.round(now);
            game.endsAt = Math.min(game.endsAt, game.settledAt + endAfter);
        }
    },

    click: (game, slot, message, now) => {
        if (!isClick(message) || !game.slots.includes(slot) || game.lives[slot] <= 0) return;
        // A Jump Starts When They Clicked, 120 Ms After Landing
        const seen = Math.round(now - message.lag);
        const jumps = game.jumps[slot] ?? [];
        const last = jumps.at(-1);
        if (seen < game.goAt || seen > game.endsAt || (last !== undefined && seen < last + jumpFor + restFor)) return;
        game.jumps[slot] = [...jumps.slice(-1), seen];
    },

    // A Bar Reaches The View 150 Ms Before It Shows
    view: (game, now) => ({
        endsAt: game.endsAt,
        goAt: game.goAt,
        order: game.order,
        bars: game.bars.filter((bar) => now >= bar.showAt - showLead),
        lives: Object.fromEntries(game.slots.map((slot) => [slot, game.lives[slot]])),
        jumps: Object.fromEntries(Object.entries(game.jumps).map(([slot, jumps]) => [slot, jumps.at(-1)])),
        hitAt: game.hitAt,
        outAt: game.outAt,
    }),

    // Nobody Moves A Pointer Here, The Game Draws Everyone
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    draw: (context, view, page) => {
        const now = page.now;
        const count = view.order.length;
        drawStage(context);
        const players = view.order.flatMap((slot, place) => (view.lives[slot] === undefined ? [] : [{ slot, spot: floorAt(angleOf(count, place), ringShare), jump: jumpOf(view, slot, page) }]));
        const riseOf = (jump: number | undefined) => (jump !== undefined && now >= jump && now < jump + jumpFor ? Math.sin((Math.PI * (now - jump)) / jumpFor) : 0);
        const standing: Standing[] = [];
        // On The Floor: Low Bars, Shadows And Your Ring
        for (const bar of view.bars) {
            if (now < bar.showAt) continue;
            context.globalAlpha = ease((now - bar.showAt) / fadeInFor);
            const angle = barAngle(bar, view.goAt, Math.max(now, view.goAt));
            barLine(context, angle, hubShare, 1, 0);
            if (bar.low) {
                strokeBar(context, colours.dangerTonal, glowWidth);
                strokeBar(context, colours.danger, lowWidth);
            } else strokeBar(context, alpha(colours.chrome, alphas.soft), strokes.thin);
            if (bar.low) continue;
            const fade = context.globalAlpha;
            // The High Bar In Pieces Sorted With Players, Posts Too
            for (let piece = 0; piece < highPieces; piece++) {
                const from = hubShare + ((1 - hubShare) * piece) / highPieces;
                const to = hubShare + ((1 - hubShare) * (piece + 1)) / highPieces;
                standing.push({
                    y: floorAt(angle, (from + to) / 2).y,
                    paint: () => {
                        context.globalAlpha = fade;
                        barLine(context, angle, from, to, highBy);
                        strokeBar(context, colours.accent, highWidth);
                    },
                });
            }
            for (const share of [hubShare, 1]) {
                const foot = floorAt(angle, share);
                standing.push({
                    y: foot.y,
                    paint: () => {
                        context.globalAlpha = fade;
                        context.beginPath();
                        context.moveTo(foot.x, foot.y);
                        context.lineTo(foot.x, foot.y - highBy);
                        strokeBar(context, alpha(colours.accent, alphas.soft), strokes.ring);
                    },
                });
            }
        }
        context.globalAlpha = 1;
        for (const { slot, spot, jump } of players) {
            const shrink = 1 - 0.4 * riseOf(jump);
            context.beginPath();
            context.ellipse(spot.x, spot.y, shadowWidth * shrink, shadowHeight * shrink, 0, 0, lap);
            context.fillStyle = alpha(colours.chrome, alphas.soft);
            context.fill();
            if (slot !== page.you) continue;
            context.beginPath();
            context.ellipse(spot.x, spot.y, shadowWidth + ringGap, shadowHeight + ringGap / 2, 0, 0, lap);
            context.lineWidth = strokes.thin;
            context.strokeStyle = colours.accent;
            context.stroke();
        }
        // Each Player Standing Or Jumping, Lives Above, A Hit Flashing
        for (const { slot, spot, jump } of players) {
            standing.push({
                y: spot.y,
                paint: () => {
                    const outAt = view.outAt[slot];
                    const ghost = outAt === undefined ? 1 : 1 - (1 - alphas.faded) * ease((now - outAt) / fadeOutFor);
                    const y = spot.y - standHeight - jumpHeight * riseOf(jump);
                    context.globalAlpha = 1;
                    drawMarker(context, slot, spot.x, y, markerSize, ghost * (slot === page.you ? 1 : alphas.others));
                    const age = now - (view.hitAt[slot] ?? -Infinity);
                    if (age >= 0 && age < hitFor) {
                        drawShape(context, lookOf(slot).shape, spot.x, y, markerSize, colours.text, 1 - ease(age / hitFor));
                        context.globalAlpha = 1 - ease(age / hitFor);
                        context.beginPath();
                        context.arc(spot.x, y, markerSize + ringGap + hitGrowth * ease(age / hitFor), 0, lap);
                        context.lineWidth = strokes.ring;
                        context.strokeStyle = colours.warning;
                        context.stroke();
                    }
                    const lives = view.lives[slot] ?? 0;
                    if (lives <= 0) return;
                    for (let pip = 0; pip < startLives; pip++) {
                        context.globalAlpha = 1;
                        context.beginPath();
                        context.arc(spot.x + (pip - 1) * pipSpace, y - markerSize - pipSpace, pipRadius, 0, lap);
                        context.fillStyle = pip < lives ? colours.text : colours.textFaint;
                        context.fill();
                    }
                },
            });
        }
        standing.sort((first, second) => first.y - second.y);
        for (const thing of standing) thing.paint();
        context.globalAlpha = 1;
    },

    scoreOf: (view, slot) => ((view.lives[slot] ?? 0) > 0 ? countText(view.lives[slot], "Life", "Lives") : "Out"),

    // The Last Passes Wait For Clicks Still On Their Way
    done: (game, now) => now >= game.endsAt + clearFor + grace,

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

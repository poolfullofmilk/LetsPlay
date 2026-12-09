import type { Control, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers, drawShape, looks } from "../Players.ts";
import { whole } from "../Random.ts";
import { alphas, belowRound, boardWidth, colours, countText, drawBoxes, drawRound, drawShadows, drawText, drawTimerIn, ease, fadeFor, pillHeight, pointerSize, pressFor, radii, shownFor, sizes, timerWidth } from "../Theme.ts";

// One Light Of The Sequence And When It Lights
export interface Light {
    pad: number;
    at: number;
}

// A Number For Each Slot, Or Absent Until Set
type BySlot = { [slot: number]: number };
type SomeSlots = { [slot: number]: number | undefined };

// Round Fields Keep The Last Round Until The Next Starts
export interface MemoryLightsGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    round: number;

    // One More Light Each Round, The Same For Everyone
    sequence: number[];
    lights: Light[];
    announced: number;
    litFor: number;
    playFrom: number;
    playUntil: number;
    endedAt: number | null;
    nextAt: number;

    // Right Pads This Round, And When The Last Arrived
    steps: BySlot;
    stepAt: SomeSlots;
    rounds: BySlot;
    taken: BySlot;
    longest: BySlot;

    // The Round Each Player Went Out In
    out: SomeSlots;
}

export interface MemoryLightsView {
    endsAt: number;
    music: boolean;
    round: number;
    lights: Light[];
    litFor: number;
    playFrom: number;
    playUntil: number;
    endedAt: number | null;
    hidden: boolean;
    steps: BySlot;
    stepAt: SomeSlots;
    rounds: BySlot;
    out: SomeSlots;
}

// What Your Page Shows Inside The Ring
interface Status {
    text: string;
    colour: string;
    hint?: string;
    steps?: number;
}

export const length = 60000;
export const pads = 6;
export const ringRadius = 300;
export const padRadius = 100;
export const firstLength = 3;

// Lit Shorter Each Round, Dark Between Two Lights
export const litLongest = 600;
export const litShortest = 450;
export const litStep = 25;
export const darkFor = 200;
export const leadIn = 600;

// Playback Takes 1.5 S A Light Plus 2 S Spare
export const stepFor = 1500;
export const spareFor = 2000;
export const restFor = 1000;

// A Round Starts Only If A Quick Playback Fits
export const briskFor = 500;

// Lights And Tones Announced Ahead, So Pages Show Them Together
export const lead = 150;

// The Wait For Clicks In Flight, As Long As The Board's Most Lag
export const grace = 150;
export const doubleFor = 300;
const flashFor = 300;
const shapeSize = 34;
const pointer: Control = { mode: "point" };

// The Ring Sits Midway Between The Notice And The Pills
export const middle: Point = { x: boardWidth / 2, y: 600 };

// Six Pads Clockwise From Upper Right, Clear Of The Hud
export const padSpots: Point[] = [...Array(pads).keys()].map((pad) => {
    const angle = ((pad - 1) * Math.PI) / 3;
    return { x: Math.round(middle.x + Math.cos(angle) * ringRadius), y: Math.round(middle.y + Math.sin(angle) * ringRadius) };
});

export const padAt = (point: Point) => padSpots.findIndex((spot) => Math.hypot(point.x - spot.x, point.y - spot.y) <= padRadius);
export const lightsIn = (round: number) => firstLength + round - 1;
export const litOf = (round: number) => Math.max(litShortest, litLongest - (round - 1) * litStep);

// From A Round's Start Until Its Last Light Goes Out
export const showFor = (round: number) => leadIn + lightsIn(round) * (litOf(round) + darkFor) - darkFor;

// Present And Not Out, Away Players Take No Part
const inPlay = (game: MemoryLightsGame) => game.slots.filter((slot) => !game.away?.has(slot) && game.out[slot] === undefined);
const between = (game: MemoryLightsGame) => game.round === 0 || game.endedAt !== null;

// Someone Left To Play, And Time Left To Play It
const nextFits = (game: MemoryLightsGame, now: number) => inPlay(game).length > 0 && now + showFor(game.round + 1) + lightsIn(game.round + 1) * briskFor <= game.endsAt;

// Hidden From Just Before Playback Until The Round Settles
const hiding = (game: MemoryLightsGame, now: number) => game.round > 0 && game.endedAt === null && now >= game.playFrom - lead;

const putOut = (game: MemoryLightsGame, slot: number, effects: Effect[]) => {
    game.out[slot] = game.round;
    effects.push({ kind: "sound", name: "out", slot });
};

const startRound = (game: MemoryLightsGame, now: number, effects: Effect[]) => {
    game.round += 1;
    // Never The Same Pad Twice Running
    while (game.sequence.length < lightsIn(game.round)) {
        const last = game.sequence.at(-1);
        game.sequence.push(last === undefined ? whole(game.random, 0, pads - 1) : (last + whole(game.random, 1, pads - 1)) % pads);
    }
    game.litFor = litOf(game.round);
    game.lights = game.sequence.map((pad, index) => ({ pad, at: Math.round(now + leadIn + index * (game.litFor + darkFor)) }));
    game.announced = 0;
    game.playFrom = Math.round(now + showFor(game.round));
    game.playUntil = game.playFrom + game.lights.length * stepFor + spareFor;
    game.endedAt = null;
    game.steps = Object.fromEntries(game.slots.map((slot) => [slot, 0]));
    game.stepAt = {};
    effects.push({ kind: "note", text: `Started Round ${game.round}, ${game.lights.length} Lights` });
};

// Lit Over Its Span, Fading In And Out
const litAt = (age: number, span: number) => (age < 0 || age > span ? 0 : Math.min(ease(age / fadeFor), ease((span - age) / fadeFor)));

const statusOf = (view: MemoryLightsView, now: number, you: number | undefined): Status | null => {
    if (!view.round) return null;
    const steps = you === undefined ? undefined : view.steps[you];
    if (you !== undefined && view.out[you] !== undefined) return { text: "Out", colour: colours.danger, hint: "Watching the others" };
    if (steps === undefined || now < view.playFrom || (view.endedAt !== null && steps < view.lights.length)) return { text: "Watch", colour: colours.accent };
    if (steps >= view.lights.length) return { text: "Done", colour: colours.good, hint: view.endedAt === null ? "Waiting for the others" : undefined };
    return { text: "Your Turn", colour: colours.accent, steps };
};

// Opaque Base, Its Colour Over It, Brighter Hovered, Then Its Shape
const drawPad = (context: CanvasRenderingContext2D, pad: number, lit: number, hover: number) => {
    const { x, y } = padSpots[pad];
    const look = looks[pad];
    context.beginPath();
    context.arc(x, y, padRadius, 0, Math.PI * 2);
    context.fillStyle = colours.lifted;
    context.fill();
    context.globalAlpha = Math.max(lit, alphas.tint + (alphas.faded - alphas.tint) * hover);
    context.fillStyle = look.colour;
    context.fill();
    context.globalAlpha = 1;
    // The Shape Turns Dark As It Lights, Never Colour Alone
    drawShape(context, look.shape, x, y, shapeSize, look.colour, 1 - lit);
    drawShape(context, look.shape, x, y, shapeSize, colours.chrome, lit);
};

const drawMiddle = (context: CanvasRenderingContext2D, view: MemoryLightsView, now: number, status: Status | null) => {
    if (!status) return;
    drawRound(context, view.round);
    const steps = status.steps;
    // Your Turn Fades In As Playback Opens
    context.globalAlpha = steps === undefined ? 1 : ease((now - view.playFrom) / fadeFor);
    drawText(context, status.text, middle.x, middle.y - 56, { size: sizes.heading, weight: 700, colour: status.colour, align: "center" });
    if (status.hint) drawText(context, status.hint, middle.x, middle.y, { size: sizes.body, colour: colours.textSoft, align: "center" });
    if (steps === undefined) return;
    // Your Right Pads As Dots, Then The Time Left
    view.lights.forEach((light, index) => {
        context.beginPath();
        context.arc(middle.x + (index - (view.lights.length - 1) / 2) * 28, middle.y, 7, 0, Math.PI * 2);
        context.fillStyle = index < steps ? colours.accent : colours.lineStrong;
        context.fill();
    });
    const width = timerWidth(context);
    const box = { x: middle.x - width / 2, y: middle.y + 32, width, height: pillHeight, radius: radii.pill };
    drawBoxes(context, [box]);
    drawTimerIn(context, box, Math.min(view.playUntil, view.endsAt) - now);
    context.globalAlpha = 1;
};

export default {
    id: "memoryLights",
    title: "Memory Lights",
    rule: "Watch the lights, then play them back",
    blurb: "Play the lights back in order",
    track: "think",
    mouse: "point",
    noticeTop: belowRound,

    start: (slots, random, goAt) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        round: 0,
        sequence: [],
        lights: [],
        announced: 0,
        litFor: litLongest,
        playFrom: 0,
        playUntil: 0,
        endedAt: null,
        nextAt: goAt,
        steps: {},
        stepAt: {},
        rounds: Object.fromEntries(slots.map((slot) => [slot, 0])),
        taken: Object.fromEntries(slots.map((slot) => [slot, 0])),
        longest: Object.fromEntries(slots.map((slot) => [slot, 0])),
        out: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        if (between(game)) {
            if (now >= game.nextAt && nextFits(game, now)) startRound(game, now, effects);
            return;
        }
        // Each Tone Goes Out With Its Light, Played Together
        for (; game.announced < game.lights.length && game.lights[game.announced].at - lead <= now; game.announced++) {
            effects.push({ kind: "sound", name: `pad${game.lights[game.announced].pad}`, at: game.lights[game.announced].at });
        }
        if (now < game.playFrom) return;
        // Finishing Early Waits, Too Slow Is Out After The Grace
        const waiting = inPlay(game).filter((slot) => (game.steps[slot] ?? 0) < game.lights.length);
        if (waiting.length && now < game.playUntil + grace) return;
        for (const slot of waiting) putOut(game, slot, effects);
        game.endedAt = Math.round(now);
        game.nextAt = game.endedAt + restFor;
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || between(game) || !game.slots.includes(slot) || game.out[slot] !== undefined) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = now - message.lag;
        const step = game.steps[slot] ?? 0;
        if (seen < game.playFrom || seen >= Math.min(game.playUntil, game.endsAt) || step >= game.lights.length) return;
        const pad = padAt(message);
        // A Double Click On The Pad Just Pressed Is One Press, The Sequence Never Repeats A Pad
        if (pad < 0 || (step > 0 && pad === game.lights[step - 1].pad && now - (game.stepAt[slot] ?? -Infinity) < doubleFor)) return;
        if (pad !== game.lights[step].pad) {
            putOut(game, slot, effects);
            return;
        }
        game.steps[slot] = step + 1;
        game.stepAt[slot] = Math.round(now);
        effects.push({ kind: "sound", name: `pad${pad}`, slot });
        if (step + 1 < game.lights.length) return;
        // Timed From The Moment Playback Opened
        game.rounds[slot] += 1;
        game.taken[slot] += Math.round(seen - game.playFrom);
        game.longest[slot] = game.lights.length;
    },

    view: (game, now) => ({
        endsAt: game.endsAt,
        // The Tones Need Silence, So The Music Rests
        music: false,
        round: game.round,
        // Only Lights Announced So Far, Never The Rest
        lights: game.lights.filter((light) => light.at - lead <= now),
        litFor: game.litFor,
        playFrom: game.playFrom,
        playUntil: game.playUntil,
        endedAt: game.endedAt,
        hidden: hiding(game, now),
        steps: game.steps,
        stepAt: game.stepAt,
        rounds: game.rounds,
        out: game.out,
    }),

    // Nobody Copies: Every Pointer Hidden While Playing Back
    marks: (game, now) => (hiding(game, now) ? Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])) : {}),

    control: () => pointer,

    draw: (context, view, page) => {
        const you = page.you;
        const spot = you === undefined ? undefined : page.positions?.[you];
        const status = statusOf(view, page.now, you);
        // Lit By The Show, Then By Your Own Right Pads
        const lit = padSpots.map(() => 0);
        for (const light of view.lights) lit[light.pad] = Math.max(lit[light.pad], litAt(page.now - light.at, view.litFor));
        const stepAt = you === undefined ? undefined : view.stepAt[you];
        const last = view.lights[(you === undefined ? 0 : (view.steps[you] ?? 0)) - 1];
        if (last && stepAt !== undefined) lit[last.pad] = Math.max(lit[last.pad], litAt(page.now - stepAt, flashFor));
        const hovered = status?.steps !== undefined && spot ? padAt(spot) : -1;
        const hover = ease(shownFor("memoryLights", hovered >= 0 ? hovered : null, page.now) / pressFor);
        drawShadows(
            context,
            padSpots.map((pad) => ({ x: pad.x - padRadius, y: pad.y - padRadius, width: padRadius * 2, height: padRadius * 2, radius: padRadius })),
        );
        padSpots.forEach((pad, index) => drawPad(context, index, lit[index], index === hovered ? hover : 0));
        drawMiddle(context, view, page.now, status);
        // Every Pointer Is Hidden, So Yours Is Drawn Here
        if (view.hidden && spot && you !== undefined) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => (view.out[slot] !== undefined ? "Out" : String(view.rounds[slot] ?? 0)),

    // Time Is Up, Everyone Is Out, Or No Round Fits
    done: (game, now) => now >= game.endsAt + grace || (between(game) && now >= game.nextAt && !nextFits(game, now)),

    // Rounds First, Then Less Time, Never Worth A Round
    standings: (game) => game.slots.map((slot) => ({ slot, score: game.rounds[slot] * length - game.taken[slot] })),

    resultOf: (game, slot) => countText(game.rounds[slot], "Round"),

    award: (game) => ({
        title: "Elephant",
        lines: ["Never forgets a light", "A memory like a vault"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] > 0).map((slot) => ({ slot, value: game.longest[slot], text: `${game.longest[slot]} Lights` })),
    }),
} satisfies MiniGame<MemoryLightsGame, MemoryLightsView>;

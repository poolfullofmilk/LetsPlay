import type { DrawPage, Effect, MiniGame, MiniGameState, Point, Random, BySlot } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { traceSoft } from "../Outline.ts";
import { drawMarkers } from "../Players.ts";
import { shuffle, whole } from "../Random.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, depths, drawBoxes, drawGlow, drawText, ease, fadeFor, glideOf, hudHeight, markers, popFor, ringGap, sizes, strokes, terrain, drawShadows } from "../Theme.ts";
import { beam, block, disc, line, ring, shade, flood } from "../Scenery.ts";
import { steady } from "../Toon.ts";
import { grace, zeros, allHidden } from "../Rounds.ts";
import { drawFestival, drawGrip, drawNear, drawNote, drawWoofer, dusk } from "../Toy/Places/BeatDrop.ts";
import { hasToys } from "../Toy/Toys.ts";

type Note = [step: number, pad: number];

type Verdict = "perfect" | "good" | "miss" | "wild";

interface Last {
    verdict: Verdict;
    note: number;
    at: number;
}

interface Song {
    beat: number;
    notes: Note[];
}

export interface BeatDropGame extends MiniGameState, Song {
    goAt: number;
    endsAt: number;
    step: number;
    next: BySlot;
    points: BySlot;
    combos: BySlot;
    longest: BySlot;
    last: { [slot: number]: Last | undefined };
}

interface BeatDropView extends Song {
    endsAt: number;
    music: false;
    goAt: number;
    points: BySlot;
    combos: BySlot;
    last: { [slot: number]: Last | undefined };
}

const pads = 5;
export const barSteps = 8;

export const beatFrom = 460;
export const beatTo = 500;

export const perfectWithin = 75;
export const goodWithin = 150;

const worth = { perfect: 2, good: 1 };
export const doubleFrom = 10;

export const soundLead = 300;

const rhythms = [
    [[0, 4], [0, 4], [0, 2, 4], [0, 4, 6]],
    [[0, 2, 4, 6], [0, 2, 4], [0, 3, 6], [0, 2, 6]],
    [[0, 2, 4, 6], [0, 3, 6], [0, 2, 5], [0, 3, 5]],
];

const order = [0, 1, 0, 2, 0, 1, 0, 3];

export const bars = 1 + rhythms.length * order.length;

const tuneOf = (random: Random, rhythm: readonly number[]): Note[] => {
    let pad = whole(random, 0, pads - 1);
    return rhythm.map((step) => {
        const near = [-2, -1, 1, 2].map((apart) => pad + apart).filter((other) => other >= 0 && other < pads);
        pad = near[whole(random, 0, near.length - 1)];
        return [step, pad];
    });
};

export const songOf = (random: Random): Song => ({
    beat: whole(random, beatFrom, beatTo),
    notes: rhythms.flatMap((choices, part) => {
        const tunes = shuffle(random, choices).map((rhythm) => tuneOf(random, rhythm));
        return order.flatMap((tune, bar) => tunes[tune].map(([step, pad]): Note => [(1 + part * order.length + bar) * barSteps + step, pad]));
    }),
});

const stepAt = (song: Song & { goAt: number }, step: number) => song.goAt + (step * song.beat) / 2;
export const noteAt = (song: Song & { goAt: number }, note: number): number => (note < song.notes.length ? stepAt(song, song.notes[note][0]) : Infinity);

const verdictOf = (off: number): Exclude<Verdict, "miss"> => (Math.abs(off) <= perfectWithin ? "perfect" : Math.abs(off) <= goodWithin ? "good" : "wild");

const settle = (game: BeatDropGame, slot: number, seen: number) => {
    for (; noteAt(game, game.next[slot]) + goodWithin < seen; game.next[slot]++) {
        game.combos[slot] = 0;
        game.last[slot] = { verdict: "miss", note: game.next[slot], at: Math.round(noteAt(game, game.next[slot]) + goodWithin) };
    }
};

const soundStep = (game: BeatDropGame, step: number, effects: Effect[]) => {
    const at = Math.round(stepAt(game, step));
    effects.push({ kind: "sound", name: step % 2 ? "hat" : "kick", at });
    if (step % 4 === 0) effects.push({ kind: "sound", name: `root${(Math.floor(step / barSteps) + 3) % 4}`, at });
    const pad = step === bars * barSteps ? pads : game.notes.find(([noteStep]) => noteStep === step)?.[1];
    if (pad !== undefined) effects.push({ kind: "sound", name: `pad${pad}`, at });
};

const isHit = (last: Last) => last.verdict === "perfect" || last.verdict === "good";

const padRadius = 80;
const padTop = 400;

const target: Point = { x: 450, y: padTop };
const laneEnd = boardWidth - target.x + padRadius + 40;
const laneHalf = 68;
const noteReach = 34;
const behindHand = 50;
const said = { perfect: "Perfect", good: "Good", miss: "Miss", wild: "Off Beat" };
const toned = { perfect: colours.good, good: colours.accent, miss: colours.danger, wild: colours.danger };
const worded = (verdict: keyof typeof said): string => `color-mix(in srgb, ${toned[verdict]} 66%, white)`;
const answeredWithin = 60;
let ran = 0;
const holdFor = 1000;
const burstFor = 450;
const floorTop = 770;
const floorBottom = boardHeight - hudHeight + 8;
const dancersY = 880;
const lastOf = (view: BeatDropView, slot: number, page: DrawPage): Last | undefined => {
    const held = view.last[slot];
    const clickedAt = page.clickedAt;
    if (slot !== page.you || clickedAt === undefined || clickedAt < view.goAt || page.now - clickedAt > holdFor || (held && held.at > clickedAt - answeredWithin)) return held;
    const note = view.notes.findIndex((each, index) => index > (held?.note ?? -1) && Math.abs(clickedAt - noteAt(view, index)) <= goodWithin);
    return note < 0 ? { verdict: "wild", note: held?.note ?? -1, at: clickedAt } : { verdict: verdictOf(clickedAt - noteAt(view, note)), note, at: clickedAt };
};

const drawStack = (context: CanvasRenderingContext2D, x: number, pulse: number) => {
    drawShadows(context, [{ x: x - 92, y: floorTop - 372, width: 184, height: 378, radius: 12 }]);
    block(context, "#d6457f", x - 92, floorTop - 372, 184, 378, 12);
    for (const [up, radius] of [[322, 26], [226, 58], [84, 70]]) {
        disc(context, colours.lifted, x, floorTop - up, radius);
        disc(context, colours.chrome, x, floorTop - up, radius * 0.84 + 4 * pulse);
        disc(context, colours.lifted, x, floorTop - up, radius * 0.32 + 5 * pulse);
    }
};

const drawRig = (context: CanvasRenderingContext2D, beats: number, pulse: number) => {
    const tones = [colours.accentBlue, colours.good, colours.danger, colours.warning];
    for (let head = 0; head < 6; head++) {
        const x = 260 + head * 280;
        const lean = Math.sin(beats * 0.4 + head * 1.3) * 300;
        beam(context, tones[(head + Math.floor(beats / 4)) % tones.length], 0.16 + 0.2 * pulse, [x, 92], [x + lean, floorTop + 80], 16, 170);
        block(context, colours.chrome, x - 15, 80, 30, 20, 6);
    }
    block(context, colours.lifted, 0, 76, boardWidth, 8, 0);
    for (const x of [150, boardWidth - 150]) {
        line(context, colours.textSoft, 2, [[x, 84], [x, 142]]);
        disc(context, terrain.slate, x, 190, 48);
        for (let facet = 0; facet < 40; facet++) {
            const [turn, up] = [((facet % 8) / 8 + beats / 32) % 1, Math.floor(facet / 8) - 2];
            const wide = Math.sqrt(1 - (up / 2.8) ** 2) * 44;
            block(context, alpha(terrain.cap, 0.2 + 0.7 * steady(facet + Math.floor(beats * 2))), x - Math.cos(turn * Math.PI) * wide - 4, 190 + up * 17 - 6, 9, 12, 2);
        }
    }
};

const drawHall = (context: CanvasRenderingContext2D, beats: number, pulse: number, tone: string) => {
    flood(context, "#4a2f96");
    context.globalAlpha = 0.45 + 0.4 * pulse;
    drawGlow(context, boardWidth / 2, floorTop, 1100, colours.accentBlue);
    context.globalAlpha = 1;
    drawRig(context, beats, pulse);
    const count = 48;
    const width = boardWidth / count;
    const beat = Math.floor(beats);
    context.fillStyle = alpha(colours.accentBlue, alphas.faded);
    context.beginPath();
    for (let bar = 0; bar < count; bar++) {
        const middle = 1 - Math.abs(bar + 0.5 - count / 2) / (count / 2);
        const height = 24 + (30 + 80 * middle) * (0.35 * steady(bar + beat * 7) + 0.65 * steady(bar + beat * 7) * pulse) + 10 * Math.sin(beats * 3 + bar);
        context.roundRect(bar * width + 5, floorTop - height, width - 10, height + 20, 8);
    }
    context.fill();
    for (const x of [120, boardWidth - 120]) drawStack(context, x, pulse);
    const rows = 4;
    const columns = 12;
    const edgeOf = (row: number) => floorTop + (floorBottom - floorTop) * (row / rows) ** 1.35;
    const spreadOf = (y: number) => 1 + (0.45 * (y - floorTop)) / (floorBottom - floorTop);
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            const [top, bottom] = [edgeOf(row) + 2, edgeOf(row + 1) - 2];
            const left = column - columns / 2;
            const cell = boardWidth / columns;
            const lit = (row + column + beat) % 2 === 0;
            context.beginPath();
            const at = (along: number, y: number) => [boardWidth / 2 + along * spreadOf(y), y] as const;
            traceSoft(context, [at(left * cell + 3, top), at((left + 1) * cell - 3, top), at((left + 1) * cell - 3, bottom), at(left * cell + 3, bottom)], 12);
            context.fillStyle = "#33206e";
            context.fill();
            if (!lit) continue;
            context.fillStyle = alpha(tone, 0.35 + 0.4 * pulse);
            context.fill();
        }
    }
};

const drawSpeaker = (context: CanvasRenderingContext2D, x: number, y: number, kick: number, isToy: boolean) => {
    if (!isToy || !drawWoofer(context, x, y, kick)) for (const [radius, colour] of [
        [padRadius, colours.lifted],
        [padRadius * 0.76 + 3 * kick, colours.chrome],
        [padRadius * 0.7 + 5 * kick, colours.surface],
        [padRadius * 0.3 + 9 * kick, colours.lifted],
    ] as const) disc(context, colour, x, y, radius);
    disc(context, alpha(colours.accent, alphas.tint + alphas.soft * kick), x, y, padRadius * 0.3 + 9 * kick);
    ring(context, colours.line, strokes.hair, x, y, padRadius * 0.5 + 7 * kick);
    ring(context, colours.textSoft, strokes.bold, x, y, padRadius);
};

export default {
    id: "beatDrop",
    title: "Beat Drop",
    rules: ["Click as each note rolls into the ring", "Every note is yours to hit"],
    blurb: "Click right on the beat",
    track: "dance",
    mouse: "point",
    air: "notes",

    start: (slots, random, goAt) => {
        const song = songOf(random);
        return { slots, goAt, ...song, endsAt: goAt + (bars * 4 + 1) * song.beat, step: 0, next: zeros(slots), points: zeros(slots), combos: zeros(slots), longest: zeros(slots), last: {} };
    },

    tick: (game, now, positions, lags, effects) => {
        for (; game.step <= bars * barSteps && stepAt(game, game.step) - soundLead <= now; game.step++) soundStep(game, game.step, effects);
        for (const slot of game.slots) {
            if (!game.away?.has(slot)) settle(game, slot, now - grace);
            else while (noteAt(game, game.next[slot]) < now) game.next[slot]++;
        }
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
        const seen = now - message.lag;
        if (seen < game.goAt || seen > game.endsAt) return;
        settle(game, slot, seen);
        const note = game.next[slot];
        const verdict = verdictOf(seen - noteAt(game, note));
        if (verdict === "wild") {
            game.points[slot] = Math.max(0, game.points[slot] - 1);
            game.combos[slot] = 0;
            game.last[slot] = { verdict, note: note - 1, at: Math.round(seen) };
            effects.push({ kind: "sound", name: "miss", slot });
            return;
        }
        game.next[slot] = note + 1;
        game.combos[slot] += 1;
        game.longest[slot] = Math.max(game.longest[slot], game.combos[slot]);
        game.points[slot] += worth[verdict] * (game.combos[slot] >= doubleFrom ? 2 : 1);
        game.last[slot] = { verdict, note, at: Math.round(seen) };
    },

    view: (game) => ({
        endsAt: game.endsAt,
        music: false,
        goAt: game.goAt,
        beat: game.beat,
        notes: game.notes,
        points: Object.fromEntries(game.slots.map((slot) => [slot, game.points[slot]])),
        combos: game.combos,
        last: game.last,
    }),

    marks: allHidden,

    control: () => pointing,

    bot: (view, page) => {
        const judged = view.last[page.slot]?.note ?? -1;
        const due = view.notes.findIndex((note, index) => {
            const planned = noteAt(view, index) + (page.luck(`early ${index}`) + page.luck(`late ${index}`) - 1) * 100;
            return index > judged && page.now >= planned && page.now < planned + 34 && page.luck(`skip ${index}`) > 0.07;
        });
        return due < 0 ? null : { click: true };
    },

    draw: (context, view, page) => {
        const now = page.now;
        const beats = Math.max(0, now - view.goAt) / view.beat;
        const pulse = now < view.goAt ? 0 : (1 - (beats % 1)) ** 3;
        const yours = page.you === undefined ? undefined : lastOf(view, page.you, page);
        const age = yours ? now - yours.at : Infinity;
        const known = page.you === undefined ? 0 : (view.combos[page.you] ?? 0);
        const combo = !yours || yours === view.last[page.you!] ? known : yours.verdict === "wild" ? 0 : known + 1;
        const doubled = combo >= doubleFrom;
        const sounded = view.notes.findLast((_, index) => noteAt(view, index) <= now);
        const kick = sounded ? 1 - ease((now - stepAt(view, sounded[0])) / view.beat) : 0;
        const isToy = drawFestival(context, now, beats, pulse, kick, doubled);
        if (!isToy) drawHall(context, beats, pulse, doubled ? colours.warning : colours.accentBlue);
        const approach = view.beat * 4;
        const unseen = isToy ? behindHand : 0;

        const lane = { x: target.x - padRadius - 40, y: padTop - laneHalf, width: laneEnd - target.x + padRadius + 40, height: laneHalf * 2, radius: laneHalf };
        drawBoxes(context, [lane], { fill: colours.glass, depth: depths.panel });
        const xAt = (at: number) => target.x + ((laneEnd - target.x) * (at - now)) / approach;
        context.fillStyle = colours.lineStrong;
        for (let beat = Math.max(0, Math.ceil(beats)); xAt(view.goAt + beat * view.beat) < laneEnd - laneHalf; beat++) {
            const x = xAt(view.goAt + beat * view.beat);
            context.globalAlpha = Math.min(1, (laneEnd - laneHalf - x) / 60);
            if (x > target.x + padRadius) context.fillRect(x - 1, padTop - laneHalf + 14, 2, laneHalf * 2 - 28);
        }
        context.globalAlpha = 1;
        const isOn = yours && isHit(yours) && age < burstFor;
        const hit = 1 - ease(age / burstFor);
        if (isOn && yours.verdict === "perfect") {
            context.globalAlpha = hit;
            for (const reach of [280, 180]) drawGlow(context, target.x, target.y, reach, colours.good);
            context.globalAlpha = 1;
        }
        drawSpeaker(context, target.x, target.y, 0.25 * pulse + 0.75 * kick, isToy);
        if (isOn) {
            context.globalAlpha = hit * alphas.soft;
            disc(context, toned[yours.verdict], target.x, target.y, padRadius);
            context.globalAlpha = hit;
            ring(context, toned[yours.verdict], strokes.bold, target.x, target.y, padRadius + 70 * (1 - hit));
            context.globalAlpha = 1;
        }
        const first = view.notes.findIndex((_, index) => index > (yours?.note ?? -1) && now <= noteAt(view, index) + goodWithin);
        for (let note = view.notes.length - 1; first >= 0 && note >= first; note--) {
            const left = noteAt(view, note) - now;
            if (left > approach + unseen) continue;
            const x = xAt(noteAt(view, note));
            const next = note === first;
            context.globalAlpha = Math.min(1, (approach + unseen - left) / (unseen || fadeFor)) * (left >= 0 ? 1 : 1 + left / goodWithin);
            if (next) drawGlow(context, x, target.y, noteReach * 2.2, colours.warning);
            shade(context, x, target.y, noteReach, undefined, 0, 0.6);
            if (!isToy || !drawNote(context, x, target.y, next)) {
                disc(context, next ? colours.warning : colours.accent, x, target.y, noteReach);
                disc(context, alpha("#ffffff", 0.4), x - 9, target.y - 12, 11, 7);
            }
            context.globalAlpha = 1;
        }
        if (isToy) drawGrip(context);
        const teaches = ease(glideOf("beatDropTeach", known === 0 && (view.points[page.you ?? -1] ?? 0) < 6, now));
        context.globalAlpha = teaches;
        if (teaches) drawText(context, "Click now", target.x, target.y + padRadius + 40, { size: sizes.title, weight: 700, colour: first >= 0 && Math.abs(noteAt(view, first) - now) <= goodWithin ? colours.text : colours.textFaint, align: "center" });
        context.globalAlpha = 1;

        if (yours && age < popFor) {
            context.globalAlpha = 1 - ease(age / popFor) ** 3;
            drawText(context, said[yours.verdict], target.x, target.y - padRadius - 44 - 16 * ease(age / popFor), { size: sizes.heading, weight: 700, colour: worded(yours.verdict), align: "center" });
            context.globalAlpha = 1;
        }
        if (combo > 1) ran = combo;
        const counted = ease(glideOf("beatDropCombo", combo > 1, now));
        if (counted) {
            const bump = combo > 1 ? Math.max(0, 1 - age / fadeFor) : 0;
            context.globalAlpha = counted;
            drawText(context, String(ran), boardWidth / 2, 590, { size: sizes.display + Math.round(10 * bump), weight: 700, colour: ran >= doubleFrom ? colours.warning : colours.text, align: "center" });
            drawText(context, ran >= doubleFrom ? "Double Combo" : "Combo", boardWidth / 2, 645, { size: sizes.label, weight: 500, colour: colours.textSoft, align: "center" });
            context.globalAlpha = 1;
        }

        const dancers = Object.keys(view.points).map(Number);
        const space = Math.min(220, 1640 / dancers.length);
        const row = dancers.map((slot, place) => {
            const last = slot === page.you ? yours : view.last[slot];
            const since = last ? now - last.at : Infinity;
            const jump = last && isHit(last) && since < popFor ? Math.sin((Math.PI * since) / popFor) * 34 : 0;
            return { slot, last, since, x: boardWidth / 2 + (place - (dancers.length - 1) / 2) * space, up: jump + 12 * Math.abs(Math.sin(Math.PI * beats)), isGlad: jump > 0 };
        });
        for (const { slot, x, up } of row) {
            if (hasToys()) dusk.cast(context, x, dancersY + 28, 54, 54, { up, strength: 0.6 });
            else disc(context, alpha(colours.chrome, alphas.soft), x, dancersY + 26, 26 - up * 0.25, 8 - up * 0.06);
            if (slot !== page.you) continue;
            ring(context, colours.accent, strokes.thin, x, dancersY + 26, 26 + ringGap, 8 + ringGap / 2);
        }
        drawMarkers(
            context,
            row.map(({ slot, x, up, isGlad }) => ({ slot, x, y: dancersY - up, size: markers.card + 6, mood: isGlad ? "win" : undefined })),
        );
        for (const { slot, last, since, x, up } of row) {
            if (last && since < popFor && since >= 0) {
                context.globalAlpha = 1 - ease(since / popFor) ** 3;
                drawText(context, said[last.verdict], x, dancersY - up - 44, { size: sizes.label, weight: 700, colour: worded(last.verdict), align: "center" });
                context.globalAlpha = 1;
            }
            const run = slot === page.you ? combo : (view.combos[slot] ?? 0);
            if (run > 1) drawText(context, String(run), x, dancersY + 58, { size: sizes.label, weight: 700, colour: run >= doubleFrom ? colours.warning : colours.textSoft, align: "center" });
        }
        if (isToy) drawNear(context, beats);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt + grace,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Metronome",
        lines: ["Ticks in their sleep", "Nearly never missed a beat"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] >= 5).map((slot) => ({ slot, value: game.longest[slot], text: `${game.longest[slot]} in a Row` })),
    }),
} satisfies MiniGame<BeatDropGame, BeatDropView>;

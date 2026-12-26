import { clamp } from "../Geometry.ts";
import { alpha, drawGlow, ease } from "../Theme.ts";
import { showToy } from "./Front.ts";
import { smooth } from "./Isle.ts";
import { flicker, lightUp, withLight } from "./Light.ts";
import type { Flat } from "./Mould.ts";
import { luck, whole } from "./Props.ts";
import { drawPuff, type Smoke } from "./Smoke.ts";
import type { Mood } from "./Stage.ts";
import type { Wanted } from "./Toys.ts";
import { inMood } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;
const soot = "#5b4656";
const heats: readonly Smoke[] = [["#f1e8e8", "#b2a2ae"], ["#fff3bd", "#ffa238"], ["#ffd17a", "#ec4b18"]];
export const drawSteam = (context: Paint, heat: number, kind: number, x: number, y: number, { turn, size }: { turn: number; size: number }): void => {
    const [shown, under] = [context.globalAlpha, Math.floor(heat)];
    for (let step = under; step <= Math.ceil(heat); step++) {
        context.globalAlpha = step > under ? shown * (heat - under) : shown;
        drawPuff(context, heats[step], Math.abs(Math.floor(kind)), x, y, 88 * size, turn);
    }
    context.globalAlpha = shown;
};

export const drawJets = (context: Paint, x: number, y: number, jets: readonly (readonly [aside: number, half: number, share: number])[], long: number, floor = Infinity, power = 4): void => {
    lightUp(context, [x, y + long * 0.5, 90], 340 + long * 2.4, "#ffa04a", power * flicker(x));
    for (const [tones, wide, share] of [[["#ff8a34", "#ff5a24", "#d8341e"], 1, 1], [["#ffe27a", "#ffb040", "#ff7a2a"], 0.72, 0.8], [["#ffffff", "#fff6d0", "#ffd668"], 0.46, 0.6]] as const) {
        const fade = context.createLinearGradient(0, y - 4, 0, Math.min(y + long * share, floor));
        tones.forEach((tone, at) => fade.addColorStop(at * 0.36, alpha(tone, 1 - at * 0.12)));
        fade.addColorStop(1, alpha(tones[2], 0));
        context.fillStyle = fade;
        context.beginPath();
        for (const [aside, half, less] of jets) {
            const [middle, end] = [x + aside, long * share * less];
            context.moveTo(middle - half * wide, y - 2);
            context.quadraticCurveTo(middle - half * wide * 1.3, y + end * 0.4, middle, y + end);
            context.quadraticCurveTo(middle + half * wide * 1.3, y + end * 0.4, middle + half * wide, y - 2);
        }
        context.fill();
    }
};

const core = (context: Paint, x: number, y: number, reach: number, left: number): void => {
    if (left <= 0) return;
    const wide = reach * (0.3 + 0.7 * left);
    const fire = context.createRadialGradient(x, y, 0, x, y, wide);
    for (const [at, tone, share] of [[0, "#ffffff", 1], [0.34, "#fffdf2", 1], [0.54, "#fff0a8", 0.92], [0.76, "#ffbe3e", 0.55], [1, "#ff8a24", 0]] as const) fire.addColorStop(at, alpha(tone, share * Math.min(1, left * 4)));
    context.fillStyle = fire;
    context.fillRect(x - wide, y - wide, wide * 2, wide * 2);
};
export const blowUp = (context: Paint, x: number, y: number, share: number, pieces: readonly Wanted[], mood: Partial<Mood>, size = 1): void => {
    if (share < 0 || share >= 1) return;
    const [burst, left, seconds] = [ease(share * 2.4), 1 - share, share * 1.4];
    lightUp(context, [x, y, 200 * size], 1300 * size, "#ffb060", 10 * left ** 2 * Math.min(1, share * 9));
    const clear = context.globalAlpha;
    context.save();
    context.globalCompositeOperation = "lighter";
    context.globalAlpha = left * clear;
    drawGlow(context, x, y, 470 * size, "#ff6a2a");
    context.restore();
    const flying = Array.from({ length: 11 }, (_, piece) => {
        const [angle, pace] = [-Math.PI * (0.02 + (piece / 10) * 0.96), (230 + ((piece * 67) % 210)) * size];
        return { piece, at: (time: number): Flat => [x + Math.cos(angle) * pace * time * 1.4, y + Math.sin(angle) * pace * time + 430 * size * time * time] };
    });
    inMood(mood, () => {
        for (const { at, piece } of flying) for (let puff = 3; puff > 0; puff--) {
            const back = seconds - puff * 0.06;
            if (back <= 0) continue;
            context.globalAlpha = clear * left * (0.8 - puff * 0.13);
            drawSteam(context, puff < 3 ? 2 * clamp((0.42 - share) * 6, 0, 1) : 0, piece + puff, ...at(back), { size: (0.09 + puff * 0.042) * size, turn: puff });
        }
        context.globalAlpha = clear;
        const grown = 1 - (1 - share) ** 4;
        const smoke = (first: number, last: number, near: number): void => {
            for (let ball = last; ball >= first; ball--) {
                const gone = smooth(0.44 + 0.3 * luck(ball, 5), 0.74 + 0.26 * luck(ball, 5), share);
                const [turn, far, thick] = [ball * 2.4, Math.sqrt((ball + 0.2) / 18) * (156 + 40 * share) * grown * size, (near ? smooth(0.14 + 0.022 * ball, 0.5, share) : 1) * (1 - 0.5 * gone)];
                context.globalAlpha = clear * (1 - gone);
                if (thick > 0 && gone < 1) drawPuff(context, soot, ball, x + Math.cos(turn) * far, y + Math.sin(turn) * far * 0.92 - 66 * share * size, 60 * (0.5 + 0.96 * grown) * (0.72 + 0.5 * luck(ball, 31)) * thick * size, 0.8 * Math.sin(turn) + 0.6 * share);
            }
        };
        smoke(8, 17, 0);
        const fire = clamp(1.7 - share * 3, 0, 1);
        context.globalAlpha = clear * Math.min(1, fire * 2);
        if (fire > 0) for (let puff = 12; puff >= 0; puff--) {
            const [turn, far] = [puff * 2.4, puff ? (0.4 + 0.6 * luck(puff, 3)) * 118 * burst * size : 0];
            drawSteam(context, puff % 4 === 3 ? 1 : 2, puff, x + Math.cos(turn) * far, y + Math.sin(turn) * far - 44 * share * size, { turn: turn + share, size: (0.34 + 0.4 * burst) * (0.7 + 0.5 * luck(puff, 8)) * (0.4 + 0.6 * fire) * size });
        }
        smoke(0, 7, 1);
    });
    context.globalAlpha = clear;
    core(context, x, y, (60 + 130 * burst) * size, clamp(1.15 - share * 3.2, 0, 1));
    context.lineCap = "round";
    for (const [tone, thick, from] of [["#ff9a3a", 5, 0], ["#fff0c4", 2.6, 1]] as const) {
        const fast = clamp(share * 2.1, 0, 1);
        if (fast >= 1) break;
        context.globalAlpha = clear * (1 - fast);
        context.strokeStyle = tone;
        context.lineWidth = thick * size * (1 - fast * 0.6);
        context.beginPath();
        for (let spark = from; spark < 26; spark += 2 - from) {
            const [turn, pace] = [spark * 2.4 + 0.3, (190 + 190 * luck(spark, 12)) * size];
            const [near, end] = [pace * ease(fast) * 0.86, pace * ease(fast) + 22 * size * (1 - fast)];
            context.moveTo(x + Math.cos(turn) * near, y + Math.sin(turn) * near + 60 * fast * fast);
            context.lineTo(x + Math.cos(turn) * end, y + Math.sin(turn) * end + 60 * fast * fast);
        }
        context.stroke();
    }
    const wave = clamp(share * 2.4, 0, 1);
    if (wave < 1) {
        const reach = (90 + 380 * ease(wave)) * size;
        const front = context.createRadialGradient(x, y, reach * 0.62, x, y, reach);
        for (const [at, shown] of [[0, 0], [0.7, 0.09], [0.9, 0.24], [1, 0]]) front.addColorStop(at, alpha("#ffc98a", shown * (1 - wave)));
        context.globalAlpha = clear;
        context.globalCompositeOperation = "lighter";
        context.fillStyle = front;
        context.beginPath();
        context.arc(x, y, reach, 0, whole);
        context.fill();
        context.globalCompositeOperation = "source-over";
    }
    context.globalAlpha = clear * clamp(left * 3, 0, 1) * smooth(0.03, 0.1, share);
    withLight(null, () =>
        inMood(mood, () => {
            for (const { at, piece } of flying) showToy(context, pieces[(piece * 3) % pieces.length], ...at(seconds), { turn: seconds * (piece % 2 ? 8 : -6) + piece, size: 0.95 * size });
        }),
    );
    context.globalAlpha = clear;
};

const billows = Array.from({ length: 22 }, (_, puff) => {
    const [isBack, side] = [puff < 8, puff % 2 ? 1 : -1];
    const out = clamp(((isBack ? 3 - (puff >> 1) : 6 - ((puff - 8) >> 1)) + 0.1 + 0.8 * luck(puff, 21)) / (isBack ? 5.4 : 7), 0, 1);
    return { side, out, lift: (isBack ? 30 : 5) * (1 - out) + 7 * luck(puff, 14), big: (isBack ? 0.6 : 0.5) * (1 - 0.6 * out) * (0.76 + 0.48 * luck(puff, 27)) };
});
export const drawBillows = (context: Paint, x: number, y: number, flown: number, now: number, shown: number): void => {
    const reach = 225;
    const [spread, heat] = [ease(flown / 2400), clamp(1 - flown / 1700, 0, 1)];
    const clear = Math.min(1, shown * 2.4) * Math.min(1, flown / 200);
    context.save();
    context.translate(x, y + 8);
    context.scale(1, 0.14);
    context.globalAlpha = clear;
    drawGlow(context, 0, 0, 60 + 1.3 * reach * spread, "#f0d8d0");
    context.restore();
    const thick = (0.45 + 0.65 * spread) * (0.5 + 0.5 * shown) * (1 - 0.3 * smooth(3000, 9000, flown));
    for (const [puff, { side, out, lift, big }] of billows.entries()) {
        context.save();
        context.globalAlpha = clear;
        context.translate(x + side * (12 + out * reach) * spread + 3 * Math.sin(now / 800 + puff), y - lift * spread);
        context.scale(1.24, 0.82);
        drawSteam(context, clamp((0.35 + 0.6 * heat - out) * 5, 0, 1) * Math.min(1, heat * 4), puff, 0, 0, { size: big * thick, turn: 0.6 * Math.sin(puff * 1.9) + (side * flown) / 9000 });
        context.restore();
    }
    if (heat > 0) {
        context.globalAlpha = shown * heat;
        drawGlow(context, x, y - 10, reach, "#ffb04c");
    }
};

import type { Point } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { glint, shade } from "../../Scenery.ts";
import { colours, drawGlow, drawLayer, strokeGlow } from "../../Theme.ts";
import { bird } from "../Beasts.ts";
import { isNight } from "../Focus.ts";
import type { GolemFace } from "../GolemLand.ts";
import { crackMiddle, dizzy, drawCrack, golem, golemBoulder, golemFaces, golemGlare, golemHeart, golemLids, golemPebble, golemPupil, golemShard, golemStuffs, lavaRaft, scarab, scarabPhases } from "../GolemLand.ts";
import { smooth } from "../Isle.ts";
import { bowlFire, firePhases } from "../Knossos.ts";
import type { Flat } from "../Mould.ts";
import { placed, sized, spun } from "../Mould.ts";
import { luck, whole } from "../Props.ts";
import { drawBank, drawPlume, drawPuff } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import { lean } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, drawToyLayer, inMood } from "../Toys.ts";
import { fires, flows, layArena, midX, midY, moods, rimAt, strewn, traceSigns } from "./BossBattleLands.ts";

type Paint = CanvasRenderingContext2D;
const blaze: Partial<Mood> = { front: 0.5, dome: [0.1, 0.07, 0.06], tint: [1.1, 0.9, 0.72], contrast: 1.12, richness: 1.2, pool: [0, 0, 1, 0] };
const toyAt = (context: Paint, { key, box, build, floats }: Wanted, x: number, y: number, size = 1, others?: () => readonly Wanted[]): boolean => drawToy(context, key, x, y, box, build, { floats, size, steady: true, others });
const each = (count: number, one: (place: number) => Wanted): Wanted[] => Array.from({ length: count }, (_, place) => one(place));
const headings = 4;
const rolls = 16;
const golemToy = (kind: number, face: GolemFace): Wanted => ({ key: `boss golem${kind} ${face}`, box: [324, 350, 17], floats: true, build: golem(kind, face) });
const pupilToy = (isRaging: boolean): Wanted => ({ key: `boss pupil ${isRaging}`, box: [32, 32], floats: true, build: golemPupil(isRaging) });
const lidsToy = (kind: number): Wanted => ({ key: `boss lids${kind}`, box: [176, 84], floats: true, build: golemLids(kind) });
const swirlToy: Wanted = { key: "boss dizzy", box: [66, 66], floats: true, build: dizzy };
const boulderToy = (kind: number, heading: number, roll: number): Wanted => ({
    key: `boss boulder${kind} ${heading} ${roll}`,
    box: [128, 128],
    floats: true,
    build: (toys) => { const turn = (heading / headings) * Math.PI; toys.copy(golemBoulder(kind), placed(sized(1, lean, lean), spun(turn), spun((roll / rolls) * whole, 1), spun(-turn))); },
});
const shardToy = (kind: number): Wanted => ({ key: `boss shard${kind}`, box: [54, 80, 18], floats: true, build: golemShard(kind) });
const spikeToy = (kind: number): Wanted => ({ key: `boss spike${kind}`, box: [84, 88, 14], build: golemShard(kind, true) });
const pebbleToy = (kind: number, variant: number): Wanted => ({ key: `boss pebble${kind} ${variant}`, box: [24, 22, 2], floats: true, build: golemPebble(kind, variant) });
const heartToy: Wanted = { key: "boss heart", box: [84, 84], floats: true, build: golemHeart };
const glareToy = (kind: number): Wanted => ({ key: `boss glare${kind}`, box: [28, 28], floats: true, build: golemGlare(kind) });
const partsOf = (kind: number) => (): Wanted[] => [glareToy(kind), ...golemFaces.map((face) => golemToy(kind, face)), pupilToy(false), pupilToy(true), lidsToy(kind), swirlToy, shardToy(kind), spikeToy(kind), ...each(3, (variant) => pebbleToy(kind, variant)), ...each(headings * rolls, (place) => boulderToy(kind, Math.floor(place / rolls), place % rolls))];

interface Mien {
    face: GolemFace;
    look: Point;
    isBlinking: boolean;
    flash: number;
    glowOf: (crack: number) => number;
}
export const drawGolem = (context: Paint, kind: number, { face, look, isBlinking, flash, glowOf }: Mien, now: number): boolean => {
    let isHere = false;
    inMood(moods[kind], () => {
        const body = golemToy(kind, face);
        isHere = toyAt(context, body, 0, 0, 1, partsOf(kind));
        if (!isHere) return;
        if (flash > 0) {
            context.save();
            context.globalAlpha *= 0.6 * flash;
            context.globalCompositeOperation = "lighter";
            toyAt(context, body, 0, 0);
            context.restore();
        }
        if (face === "calm" || face === "raging") {
            if (isBlinking) toyAt(context, lidsToy(kind), 0, -10);
            else for (const side of [-1, 1]) toyAt(context, pupilToy(face === "raging"), side * 50 + look.x * 13, -8 + look.y * 12);
        } else if (face === "fell") for (const side of [-1, 1]) {
            context.save();
            context.translate(side * 50, -11);
            context.rotate(now / 160);
            toyAt(context, swirlToy, 0, 0, 0.94);
            context.restore();
        }
    });
    if (isHere && face !== "fell") for (let crack = 0; crack < 6; crack++) {
        const glow = glowOf(crack);
        if (glow <= 0) continue;
        context.globalAlpha = glow * 0.8;
        drawGlow(context, ...crackMiddle(crack), 44, golemStuffs[kind].ember);
        context.globalAlpha = Math.min(1, glow * 1.3);
        drawCrack(context, kind, crack);
        context.globalAlpha = 1;
    }
    return isHere;
};
export const drawHeart = (context: Paint): boolean => {
    let isHere = false;
    inMood(blaze, () => (isHere = toyAt(context, heartToy, 0, 0)));
    return isHere;
};
export const drawRolling = (context: Paint, kind: number, size: number, turn: number, rolled: number): boolean => {
    const heading = Math.round((turn / Math.PI) * headings);
    const way = Math.floor(heading / headings) % 2 ? -1 : 1;
    const roll = Math.floor((((rolled * way) / whole) % 1 + 1) * rolls) % rolls;
    let isHere = false;
    inMood(moods[kind], () => (isHere = toyAt(context, boulderToy(kind, ((heading % headings) + headings) % headings, roll), 0, 0, size / 48)));
    return isHere;
};
export const drawShard = (context: Paint, kind: number, x: number, y: number, size: number, toy = spikeToy): boolean => {
    let isHere = false;
    inMood(moods[kind], () => (isHere = toyAt(context, toy(kind), x, y, size)));
    return isHere;
};
export const drawBurning = (context: Paint, kind: number, now: number, place: number, size: number): boolean => {
    if (kind !== 2) inMood(blaze, () => toyAt(context, flameToy(Math.floor(now / 80 + place * 3) % firePhases), 0, -30 * size, 1.25 * size, () => each(firePhases, flameToy)));
    return drawShard(context, kind, 0, 0, size, shardToy);
};
export const drawGlare = (context: Paint, kind: number, look: Flat): boolean => {
    let isHere = false;
    inMood(moods[kind], () => {
        for (const side of [-1, 1]) {
            isHere = toyAt(context, glareToy(kind), side * 15 + look[0] * 8, look[1] * 5 - 4);
            if (isHere) toyAt(context, pupilToy(true), side * 15 + look[0] * 12, look[1] * 8 - 4, 0.4);
        }
    });
    return isHere;
};

const flameToy = (phase: number, isCalm = false): Wanted => ({ key: `boss ${isCalm ? "blaze" : "flame"}${phase}`, box: [44, 56, 14], floats: true, build: bowlFire(phase) });
const birdToy = (variant: number, phase: number): Wanted => ({ key: `boss bird${variant} ${phase}`, box: [52, 60, 8], floats: true, build: (toys) => toys.put(bird(variant, [-0.7, 0, 0.6, 0][phase]), 0, 0, { size: 1.2 }) });
const bubbleToy: Wanted = { key: "boss bubble", box: [32, 32], floats: true, build: ({ loose }) => loose.ball({ kind: "enamel", colour: "#ff8f1f", glow: 0.12 }, 0, 0, 0, 13, 13, 11) };
const raftToy = (variant: number): Wanted => ({ key: `boss raft${variant}`, box: [48, 40], floats: true, build: lavaRaft(variant) });
const scarabToy = (phase: number): Wanted => ({ key: `boss scarab${phase}`, box: [54, 34, 4], floats: true, build: scarab(phase) });
const livelyOf = (kind: number) => (): Wanted[] => [each(12, (place) => birdToy(place % 3, Math.floor(place / 3))), [...each(3, raftToy), bubbleToy], [], each(scarabPhases, scarabToy)][kind];
const drawLife: readonly ((context: Paint, now: number, gone: number) => void)[] = [
    (context, now, gone) => {
        context.fillStyle = "#f2ffb0";
        for (let worm = 0; worm < 14; worm++) {
            const x = (worm % 2 ? 1640 : 20) + luck(111, worm) * 260 + 26 * Math.sin(now / 1700 + worm * 2.1);
            const y = 180 + luck(113, worm) * 780 + 18 * Math.sin(now / 1300 + worm);
            context.globalAlpha = Math.max(0, Math.sin(now / 900 + worm * 1.9));
            drawGlow(context, x, y, 17, "#d5ee62");
            context.fillStyle = "#f2ffb0";
            context.beginPath();
            context.arc(x, y, 1.9, 0, whole);
            context.fill();
        }
        if (gone < 0 || gone >= 1) return;
        for (const [flock, [x, y, way]] of [[80, 150, -1], [230, 100, -0.4], [1600, 96, 0.5], [1730, 120, 0.2], [1880, 170, 1], [300, 100, 0.6]].entries()) {
            context.globalAlpha = smooth(1, 0.8, gone);
            context.save();
            context.translate(x + way * gone * 420 + 20 * Math.sin(gone * 9 + flock), y - (210 + 40 * flock) * gone);
            context.scale(way < 0 ? -1 : 1, 1);
            toyAt(context, birdToy(flock % 3, Math.floor(now / 62 + flock) % 4), 0, 0, 1, livelyOf(0));
            context.restore();
        }
    },
    (context, now, gone) => {
        for (const [way, line] of flows.entries()) for (let raft = 0; raft < 3; raft++) {
            const along = ((now / 26000 + raft / 3 + 0.13 * luck(121, raft + way * 3)) % 1) * (line.length - 1);
            const [from, to] = [line[Math.floor(along)], line[Math.min(line.length - 1, Math.floor(along) + 1)]];
            context.save();
            context.translate(from[0] + (to[0] - from[0]) * (along % 1) + 14 * (luck(123, raft + way * 3) - 0.5), from[1] + (to[1] - from[1]) * (along % 1) + 17);
            context.rotate(0.3 * Math.sin(now / 2600 + raft * 2 + way));
            toyAt(context, raftToy((raft + way) % 3), 0, 0, 1.1, livelyOf(1));
            context.restore();
        }
        for (let bubble = 0; bubble < 9; bubble++) {
            const beat = now / 1500 + bubble * 0.37;
            const line = flows[bubble % 3];
            const [x, y] = line[4 + Math.floor(luck(127 + Math.floor(beat) % 19, bubble) * (line.length - 8))];
            const share = beat % 1;
            const spot = x + 26 * (luck(131, bubble) - 0.5);
            context.globalAlpha = share < 0.7 ? 1 : (1 - share) / 0.3;
            if (share < 0.7) {
                toyAt(context, bubbleToy, spot, y + 17, 0.02 + 0.9 * share, livelyOf(1));
                continue;
            }
            context.strokeStyle = "#ffb03a";
            context.lineWidth = 2.4;
            context.beginPath();
            context.ellipse(spot, y + 17, 9 + 26 * (share - 0.7), 7 + 18 * (share - 0.7), 0, 0, whole);
            context.stroke();
        }
        context.globalAlpha = 1;
        for (const [vent, [x, y, size]] of [[118, 158, 1.8], [290, 118, 1.3], [1860, 888, 1.2]].entries()) {
            drawGlow(context, x, y, 60 * size + 6 * Math.sin(now / 240 + vent * 2), "#ff6a22");
            drawPlume(context, vent % 2 ? "#a5918d" : "#8a7774", x, y - 12 * size, now + vent * 1700, 0.55 * size, { strong: 0.9, wind: 0.8 });
            if (gone >= 0 && gone < 1) for (let drop = 0; drop < 11; drop++) {
                const [turn, time] = [drop * 2.4 + vent, clamp(gone * 2.2 - luck(133, drop + vent * 11) * 0.7, 0, 1)];
                if (time <= 0 || time >= 1) continue;
                toyAt(context, bubbleToy, x + Math.cos(turn) * 74 * time * size, y - (150 * time - 190 * time * time) * size, (0.5 - 0.3 * time) * size, livelyOf(1));
            }
        }
    },
    (context, now, gone) => {
        for (let star = 0; star < 12; star++) {
            const beat = now / 1300 + star * 0.618;
            const [x, y] = strewn(star * 3 + Math.floor(beat) % 40);
            if (rimAt(x, y) > 10) glint(context, "#f4fbff", x, y, 9 * Math.sin((beat % 1) * Math.PI));
        }
        const polar = 0.75 + 0.25 * Math.sin(now / 500);
        drawGlow(context, 214, 838, 34 * polar, "#dff2ff");
        glint(context, "#ffffff", 214, 838, 17 * polar);
        context.globalAlpha = 0.7;
        context.fillStyle = "#f4faff";
        context.beginPath();
        for (let flake = 0; flake < 24; flake++) {
            const [x, y] = [((flake * 0.618) % 1) * 1920 + 40 * Math.sin(now / 1500 + flake), ((now / 9000 + flake * 0.41) % 1) * 1120 - 20];
            context.moveTo(x + 3, y);
            context.arc(x, y, 1.5 + 1.6 * ((flake * 0.37) % 1), 0, whole);
        }
        context.fill();
        if (gone >= 0 && gone < 1) for (let puff = 0; puff < 16; puff++) {
            context.globalAlpha = 0.7 * Math.sin(gone * Math.PI);
            drawPuff(context, ["#ffffff", "#b9d3e6"], puff, puff < 8 ? puff * 62 : 1920 - (puff - 8) * 62, 96 + 130 * gone + 18 * luck(149, puff), 64 + 66 * gone, gone * 0.5);
        }
        context.globalAlpha = 1;
    },
    (context, now, gone) => {
        for (let gust = 0; gust < 7; gust++) {
            context.globalAlpha = 0.9;
            const wide = 380 + 200 * luck(155, gust);
            drawBank(context, ["#e6bd80", "#a97c45"], gust, ((now * (0.028 + 0.012 * luck(151, gust)) + gust * 331) % 2520) - 300, 14 + 26 * luck(153, gust) + 5 * Math.sin(now / 1400 + gust), wide, wide * 0.36);
        }
        for (let veil = 0; veil < 9; veil++) {
            const share = (now / (2600 + 900 * luck(157, veil)) + luck(159, veil) * 5) % 1;
            const [x, y, thick] = [share * 2400 - 400, 150 + luck(161, veil) * 850, 9 + 12 * luck(163, veil)];
            const blown = context.createLinearGradient(x, 0, x + 380, 0);
            for (const [stop, strength] of [[0, 0], [0.7, 0.22], [1, 0]]) blown.addColorStop(stop, `rgba(240,208,154,${strength})`);
            context.globalAlpha = Math.sin(share * Math.PI) * (gone >= 0 && gone < 1 ? 1 + 1.4 * Math.sin(gone * Math.PI) : 1) / 2.4;
            context.fillStyle = blown;
            context.beginPath();
            context.moveTo(x, y);
            context.bezierCurveTo(x + 120, y - 20, x + 230, y + 24, x + 380, y - 4);
            context.bezierCurveTo(x + 230, y + 24 + thick, x + 120, y - 20 + thick * 0.6, x, y);
            context.fill();
        }
        context.globalAlpha = 1;
        const trip = (now / 21000) % 1;
        const share = trip < 0.5 ? trip * 2 : 2 - trip * 2;
        context.save();
        context.translate(1846 - 200 * share, 640 + 74 * share + 10 * Math.sin(share * 9));
        context.scale(trip < 0.5 ? -1 : 1, 1);
        toyAt(context, scarabToy(Math.floor(now / 90) % scarabPhases), 0, 0, 0.8, livelyOf(3));
        context.restore();
    },
];

const pebbles = 11;
const drawPebbles = (context: Paint, kind: number, since: number): void => {
    for (let place = 0; place < pebbles; place++) {
        const [x, y] = [midX + Math.cos(place * 2.4 + 0.5) * (176 + 100 * luck(171, place)) * 1.16, midY + Math.sin(place * 2.4 + 0.5) * (186 + 90 * luck(171, place))];
        const share = clamp(since / (300 + 160 * luck(173, place)), 0, 1);
        const hop = since < 0 ? 0 : Math.sin(share * Math.PI) * (16 + 22 * luck(175, place));
        if (hop > 1) shade(context, x, y, 7, 4, 0, 0.4);
        toyAt(context, pebbleToy(kind, place % 3), x, y - hop, 0.9 + 0.4 * luck(177, place));
    }
};
export const drawLand = (context: Paint, kind: number, now: number, roar: number, since: number, fury: number): boolean => {
    if (!drawToyLayer(context, "bossBattleLand", String(kind), layArena(kind), moods[kind])) return false;
    context.globalAlpha = clamp((kind === 1 ? 0.55 + 0.1 * Math.sin(now / 700) : 0) + 0.9 * roar + fury * (0.7 + 0.3 * Math.sin(now / 160)), 0, 1);
    drawLayer(context, "bossBattleSigns", String(kind), (layer) => {
        layer.lineCap = layer.lineJoin = "round";
        traceSigns(layer);
        strokeGlow(layer, golemStuffs[kind].ember, [[26, 0.07], [18, 0.1], [11, 0.16], [5, 0.5]]);
    }, null);
    context.globalAlpha = 1;
    inMood(moods[kind], () => {
        drawPebbles(context, kind, since);
        drawLife[kind](context, now, 1 - roar);
        context.globalAlpha = 1;
    });
    inMood(blaze, () => {
        for (const [place, [x, y]] of fires[kind].entries()) {
            drawGlow(context, x, y - 40, 74 + 5 * Math.sin(now / 130 + place * 2) + 3 * Math.sin(now / 57), colours.warning);
            toyAt(context, flameToy(Math.floor(now / 80 + place * 3) % firePhases, isNight()), x, y - 30, 1.1, () => [...each(firePhases, flameToy), ...(isNight() ? each(firePhases, (phase) => flameToy(phase, true)) : [])]);
        }
    });
    return true;
};

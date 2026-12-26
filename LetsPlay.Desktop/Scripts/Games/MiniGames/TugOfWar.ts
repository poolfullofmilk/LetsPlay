import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { clamp, mix, smooth } from "../Geometry.ts";
import { drawMarker } from "../Players.ts";
import { whole } from "../Random.ts";
import { endRound, grace, zeros, allHidden } from "../Rounds.ts";
import { block, cloud, disc, dust, fadeDown, house, line, oak, type Paint, shape, type Spot, tuft, flood, ring, shade } from "../Scenery.ts";
import { both, drawTeamBanner, drawTeams, squads, type Team, type TeamGame, type Teams } from "../Teams.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countFrom, countText, drawCountdown, drawGlow, drawLayer, drawPlate, drawPop, drawRound, ease, fadeFor, fitText, glideOf, goFor, hudHeight, isWatching, named, popFor, pressFor, sizes, strokes, terrain } from "../Theme.ts";
import { drawConfetti, steady } from "../Toon.ts";
import { armsToy, boatToy, bubbleToy, dropToy, drumToy, flagsToy, layCrowd, layFence, layGreen, legsToy, lipToy, malletToy, midsummer, ragToy, reachToy, readyMud, ribbonToys, ropeToy } from "../Toy/Places/TugOfWar.ts";
import { hasToys } from "../Toy/Toys.ts";
import { goodWithin, perfectWithin, soundLead } from "./BeatDrop.ts";

type Verdict = "perfect" | "good" | "slip";

interface Last {
    verdict: Verdict;
    beat: number;
    at: number;
}

interface TugOfWarView {
    endsAt: number;
    music: false;
    round: number;
    goAt: number;
    endedAt: number | null;
    first: number;
    beat: number;
    teams: Teams;
    was: number;
    rope: number;
    winner: Team | null;
    best: number[];
    points: BySlot;
    last: { [slot: number]: Last | undefined };
}

export interface TugOfWarGame extends MiniGameState, TeamGame, Omit<TugOfWarView, "endsAt" | "music"> {
    sounded: number;
    tugs: { slot: number; beat: number; pull: number }[];
    pulls: BySlot;
    perfects: BySlot;
}

export const rounds = 5;
export const beats = 22;
export const quickest = 440;
const firstFrom = 700;
const firstTo = 780;

export const pulls = { perfect: 2, good: 1, slip: -0.5 };
export const crossAt = 4;
export const teamPays = 3;

export const settleAfter = goodWithin + grace;
export const showFor = 3200;
export const breakFor = showFor + countFrom * 1000;

type Timing = Pick<TugOfWarView, "goAt" | "first">;
export const beatAt = ({ goAt, first }: Timing, beat: number): number => goAt + beat * first - (((first - quickest) / (beats - 1)) * beat * (beat - 1)) / 2;

const verdictOf = (off: number): Verdict => (Math.abs(off) <= perfectWithin ? "perfect" : Math.abs(off) <= goodWithin ? "good" : "slip");

const judged = (view: Timing & Pick<TugOfWarView, "beat">, last: Last | undefined, seen: number): Last => {
    for (let beat = Math.max(view.beat, (last?.beat ?? 0) + 1); beat <= beats; beat++) {
        const verdict = verdictOf(seen - beatAt(view, beat));
        if (verdict !== "slip") return { verdict, beat, at: Math.round(seen) };
    }
    return { verdict: "slip", beat: last?.beat ?? 0, at: Math.round(seen) };
};

const hereOf = (game: TugOfWarGame, team: Team) => game.teams[team].filter((slot) => game.slots.includes(slot) && !game.away?.has(slot));

const pullOf = (game: TugOfWarGame, team: Team) => {
    const here = hereOf(game, team);
    return game.tugs.filter((tug) => tug.beat === game.beat && here.includes(tug.slot)).reduce((sum, tug) => sum + tug.pull, 0) / Math.max(1, here.length);
};

const newRound = (game: TugOfWarGame, goAt: number) => {
    Object.assign(game, { round: game.round + 1, goAt, endedAt: null, first: whole(game.random, firstFrom, firstTo), beat: 1, sounded: 1, was: 0, rope: 0, winner: null, best: [], last: {}, tugs: [], pulls: zeros(game.slots) } satisfies Partial<TugOfWarGame>);
    drawTeams(game);
};

const soundBeats = (game: TugOfWarGame, now: number, effects: Effect[]) => {
    for (; game.sounded <= beats; game.sounded++) {
        const at = beatAt(game, game.sounded);
        const half = (beatAt(game, game.sounded - 1) + at) / 2;
        if (half - soundLead > now) return;
        for (const [name, when] of [["hat", half], ["kick", at], [`root${(game.sounded >> 2) % 4}`, at]] as const) effects.push({ kind: "sound", name, at: Math.round(when) });
    }
};

const finishRound = (game: TugOfWarGame, now: number, effects: Effect[]) => {
    game.winner = game.rope === 0 ? null : game.rope < 0 ? 0 : 1;
    game.best = both.flatMap((team) => {
        const here = hereOf(game, team);
        const most = Math.max(...here.map((slot) => game.pulls[slot]));
        return here.filter((slot) => most > 0 && game.pulls[slot] === most);
    });
    for (const slot of game.best) game.points[slot] += 1;
    if (game.winner !== null) for (const slot of hereOf(game, game.winner)) game.points[slot] += teamPays;
    endRound(game, rounds, breakFor, Math.round(now), effects);
    if (game.winner !== null) effects.push({ kind: "sound", name: "splash", at: game.endedAt! + tugFor });
    effects.push({ kind: "note", text: `Finished Round ${game.round}, ${game.winner === null ? "A Draw" : `${squads[game.winner].name} Won`}` });
};

const luckyPlaces = [[440, 250], [1480, 250], [640, 930], [1280, 930]].map(([x, y]) => ({ x, y }));

const middle = boardWidth / 2;
const bannerTop = hudHeight + 62;
const groundY = 806;
const tall = 1.3;
const ropeY = groundY - 66 * tall;
const pitHalf = 176;
const lineAway = 100;
const frontAway = 272;
const apartMost = 118;
const bodySize = 30;
const drum = { x: middle, y: 372, radius: 84 };
const ringPace = 0.32;
const easeFor = 320;
const tugFor = 420;
const diveFor = 520;
const riseFor = 340;
const heaveFor = 700;
const swingFor = 110;
const neck = 78 * tall;
const seated = 34;
const holdFor = 900;
const answeredWithin = 60;
const said = { perfect: "Perfect", good: "Good", slip: "Slipped" };
const toned = { perfect: colours.good, good: colours.accent, slip: colours.danger };
const tints = { perfect: colours.goodTonal, good: colours.tonal, slip: colours.dangerTonal };
const cloths = ["#45648f", "#a5a198", "#8f6f35"];
const clothes = ["#4d6478", "#6a4c52", "#4c6657", "#71624a", "#5a5474", "#5f666c"];
const skins = ["#a98a70", "#8a6a52", "#6a4f3e", "#b59a80"];
const mud = ["#4a3524", "#5d4530", "#735840"];

const met = new Map<number, { at: number; since: number }>();

const lastOf = (view: TugOfWarView, slot: number, page: DrawPage): Last | undefined => {
    const held = view.last[slot];
    if (held && slot !== page.you) {
        const known = met.get(slot);
        const since = known?.at === held.at ? known.since : page.now - held.at < heaveFor ? page.now : held.at;
        met.set(slot, { at: held.at, since });
        return { ...held, at: since };
    }
    const { clickedAt } = page;
    if (slot !== page.you || view.endedAt !== null || clickedAt === undefined || clickedAt < view.goAt || page.now - clickedAt > holdFor || (held && held.at > clickedAt - answeredWithin)) return held;
    return judged(view, held, clickedAt);
};

const paintSky = (context: Paint) => {
    flood(context, fadeDown(context, 0, 600, "#3d6f8f", "#5b8ba3", "#93a9a0"));
    for (const [x, y, size] of [[250, 190, 1.3], [1500, 170, 1.5], [1780, 290, 0.8], [620, 270, 0.7]]) cloud(context, alpha(terrain.cap, 0.4), x, y, size);
    shape(context, "#47705a", [[-60, 640], [180, 430], [470, 540], [760, 400], [1080, 520], [1390, 390], [1660, 520], [1980, 420], [1980, 700], [-60, 700]], 90);
    shape(context, "#4c7650", [[-60, 660], [260, 520], [640, 590], [1010, 500], [1330, 590], [1700, 510], [1980, 590], [1980, 720], [-60, 720]], 90);
    for (const [x, y, size] of [[96, 552, 0.9], [420, 566, 0.8], [712, 560, 0.9], [1216, 560, 0.9], [1560, 556, 0.8], [1846, 566, 1]]) oak(context, x, y, size);
    for (const [x, y, wall, roof] of [[610, 574, terrain.plaster, terrain.tile], [668, 580, terrain.sail, terrain.slate], [1290, 574, terrain.plaster, terrain.slate], [1352, 580, terrain.sail, terrain.tile]] as const) house(context, x, y, 1.1, wall, roof);
    for (const [x, colour] of [[240, cloths[0]], [1680, cloths[2]]] as const) {
        const at = (along: number, y: number): Spot => [x + along, y];
        for (let stripe = 0; stripe < 8; stripe++) {
            const [from, to] = [-168 + stripe * 42, -126 + stripe * 42];
            shape(context, stripe % 2 ? cloths[1] : colour, [at(from, 620), at(from, 474), at(to, 474), at(to, 620)], 2);
            shape(context, stripe % 2 ? colour : cloths[1], [at(from * 1.12, 478), at(from * 0.04, 356), at(to * 0.04, 356), at(to * 1.12, 478)], 4);
        }
        line(context, terrain.timber, 6, [at(0, 360), at(0, 306)]);
        shape(context, colour, [at(0, 306), at(50, 320), at(0, 336)], 5);
    }
    for (const [from, to] of [[420, 800], [1120, 1500]]) {
        line(context, terrain.timber, 3, [...Array(9).keys()].map((knot): Spot => [from + ((to - from) * knot) / 8, 330 + Math.sin((knot / 8) * Math.PI) * 44]));
        for (let cloth = 0; cloth < 12; cloth++) {
            const share = (cloth + 0.5) / 12;
            const [x, y] = [from + (to - from) * share, 332 + Math.sin(share * Math.PI) * 44];
            shape(context, cloths[cloth % 3], [[x - 11, y], [x + 11, y], [x, y + 26]], 4);
        }
    }
    for (const x of [420, 800, 1120, 1500]) line(context, terrain.timber, 7, [[x, 326], [x, 620]]);
    for (let row = 0; row < 3; row++) block(context, ["#33404a", "#2c3841", "#252f37"][row], -40, 586 + row * 38, boardWidth + 80, 90, 14);
};

const paintCrowd = (context: Paint) => {
    for (let seat = 0; seat < 114; seat++) {
        const row = Math.floor(seat / 38);
        const [x, y] = [(seat % 38) * 52 + (row % 2) * 26 + 10 * steady(seat), 592 + row * 34 + 8 * steady(seat + 300)];
        disc(context, clothes[Math.floor(steady(seat + 600) * clothes.length)], x, y + 32, 21, 20);
        disc(context, skins[Math.floor(steady(seat + 900) * skins.length)], x, y, 11.5);
    }
};

const paintField = (context: Paint) => {
    for (const y of [650, 676]) block(context, terrain.trunk, 0, y, boardWidth, 9, 4);
    for (let post = 20; post < boardWidth; post += 94) block(context, terrain.plank, post, 634, 13, 76, 5);
    context.fillStyle = fadeDown(context, 694, boardHeight, "#517b46", "#3f6a3d");
    context.fillRect(0, 696, boardWidth, boardHeight - 696);
    for (let row = 0; row < 4; row++) block(context, alpha(terrain.leaf, 0.2), 0, 718 + row * 92, boardWidth, 44, 0);
    for (let patch = 0; patch < 46; patch++) disc(context, alpha(patch % 2 ? terrain.lane : terrain.sand, 0.5), 60 + patch * 40, groundY + (steady(patch) - 0.5) * 26, 70 + 40 * steady(patch + 60), 20 + 10 * steady(patch + 90));
    disc(context, terrain.trunk, middle, groundY + 10, pitHalf + 26, 62);
    disc(context, mud[0], middle, groundY + 12, pitHalf + 10, 52);
    disc(context, mud[1], middle, groundY + 16, pitHalf, 46);
    for (let clod = 0; clod < 16; clod++) {
        const turn = (clod / 16) * Math.PI * 2;
        disc(context, clod % 2 ? mud[0] : terrain.trunk, middle + Math.cos(turn) * (pitHalf + 20), groundY + 10 + Math.sin(turn) * 58, 14 + 10 * steady(clod), 9 + 5 * steady(clod + 20));
    }
    for (let blade = 0; blade < 60; blade++) tuft(context, blade % 3 ? terrain.tuft : terrain.leaf, 20 + 1880 * steady(blade), 880 + 120 * steady(blade + 200), 0.8 + 0.5 * steady(blade + 400));
    for (let flower = 0; flower < 26; flower++) disc(context, [terrain.bloom, terrain.cap, terrain.gold][flower % 3], 40 + 1840 * steady(flower + 700), 874 + 120 * steady(flower + 800), 5);
    for (const [x, y, size] of [[170, 930, 1], [1750, 930, 1], [300, 962, 0.8], [1622, 962, 0.8]]) {
        disc(context, terrain.shadow, x + 8, y + 26 * size, 84 * size, 20 * size);
        block(context, terrain.lane, x - 74 * size, y - 46 * size, 148 * size, 74 * size, 16 * size);
        for (let straw = 0; straw < 7; straw++) line(context, straw % 2 ? terrain.sand : terrain.trunk, 3, [[x - 62 * size + straw * 6, y - 36 * size + straw * 9 * size], [x + (20 + straw * 5) * size, y - 38 * size + straw * 9 * size]]);
        for (const side of [-34, 34]) block(context, terrain.timber, x + side * size - 3, y - 46 * size, 6, 74 * size, 3);
    }
};

const drawPit = (context: Paint, now: number) => {
    readyMud(context);
    for (let bubble = 0; bubble < 6; bubble++) {
        const along = now / (900 + bubble * 130) + steady(bubble);
        const age = along % 1;
        const [x, y] = [middle + (steady(bubble + Math.floor(along) * 7) - 0.5) * pitHalf * 1.5, groundY + 16 + (steady(bubble + 30) - 0.5) * 44];
        context.globalAlpha = Math.min(1, (1 - age) * 9);
        const isDrawn = bubbleToy(context, x, y, 0.25 + 0.75 * ease(age));
        context.globalAlpha = 1;
        if (isDrawn) continue;
        disc(context, alpha(mud[2], 1 - age * 0.6), x, y - 4 * age, 5 + 11 * age, 3 + 8 * age);
        disc(context, alpha("#ffffff", 0.25 * (1 - age)), x - 3 * age, y - 7 * age, 2 + 3 * age, 1 + 2 * age);
    }
    for (const team of both) {
        const way = team ? 1 : -1;
        const x = middle + way * lineAway;
        if (flagsToy(context, way, squads[team].colour, x, now)) continue;
        block(context, colours.chrome, x - 5, groundY - 124, 10, 104, 5);
        shape(context, squads[team].colour, [[x, groundY - 124], [x + way * 52, groundY - 108], [x, groundY - 92]], 6);
    }
};

const drawDrum = (context: Paint, view: TugOfWarView, now: number, beat: number, pulse: number, yours: Last | undefined) => {
    const { x, y, radius } = drum;
    const age = yours ? now - yours.at : Infinity;
    const isOn = view.endedAt === null;
    const kept = ease((now - view.goAt) / fadeFor) * (isOn ? 1 : 1 - smooth(Math.min(1, (now - view.endedAt!) / 260)));
    if (yours?.verdict === "perfect" && age < popFor) {
        context.globalAlpha = 1 - ease(age / popFor);
        drawGlow(context, x, y, 260, colours.good);
        context.globalAlpha = 1;
    }
    disc(context, alpha(colours.chrome, alphas.faded * kept), x, y, radius + goodWithin * ringPace);
    const size = radius + 5 * pulse;
    shade(context, x, y + 2, size + 14, undefined, 0, 0.6);
    if (!drumToy(context, x, y, size / radius)) {
        disc(context, "#b3403f", x, y, size + 4);
        for (let peg = 0; peg < 12; peg++) disc(context, colours.warning, x + Math.cos((peg * Math.PI) / 6) * (size - 5), y + Math.sin((peg * Math.PI) / 6) * (size - 5), 4.5);
        disc(context, "#efe0bd", x, y, size - 16);
    }
    if (hasToys()) {
        context.globalAlpha = pulse;
        drawGlow(context, x, y, size * 0.8, "#8f5f24");
        context.globalAlpha = 1;
    } else disc(context, alpha("#b98d4c", 0.35 + 0.4 * pulse), x, y, (size - 16) * 0.62);
    const swing = isOn && beat < beats ? clamp(1 - (beatAt(view, beat + 1) - now) / swingFor, 0, 1) ** 2 : 0;
    for (const side of [-1, 1]) {
        const up = (1 - Math.max(pulse, swing)) * 34;
        const [hand, head]: Spot[] = [[x + side * 150, y + 78 - up * 1.6], [x + side * 22, y + 8 - up * 0.5]];
        if (malletToy(context, hand, head)) continue;
        line(context, "#8a5a33", 11, [hand, head]);
        disc(context, "#efe0bd", ...head, 13);
    }
    const shown = isOn ? 1 : kept;
    if (!shown) return;
    context.globalAlpha = shown;
    ring(context, colours.text, strokes.bold, x, y, radius);
    context.globalAlpha = 1;
    if (isOn && yours && age < pressFor) {
        context.globalAlpha = 1 - age / pressFor;
        ring(context, { perfect: colours.good, good: colours.warning, slip: colours.danger }[yours.verdict], strokes.bold, x, y, radius + (beatAt(view, yours.beat) - yours.at) * ringPace);
        context.globalAlpha = 1;
    }
    const next = Math.max(view.beat, (yours?.beat ?? 0) + 1);
    for (let beat = Math.min(beats, next + 2); beat >= next; beat--) {
        const left = beatAt(view, beat) - now;
        const reach = radius + left * ringPace;
        if (left > 900 || left < -goodWithin) continue;
        context.globalAlpha = shown * Math.min(1, (900 - left) / 300) * mix(alphas.faded, 1, glideOf(`tug ring ${beat}`, beat === next, now, pressFor)) * (left < 0 ? 1 + left / goodWithin : 1);
        ring(context, Math.abs(left) <= perfectWithin ? colours.good : colours.warning, beat === next ? strokes.bold : strokes.ring, x, y, reach);
        context.globalAlpha = 1;
    }
};

interface Puller {
    slot: number;
    team: Team;
    x: number;
    up: number;
    lean: number;
    fallen: number;
    landed: number;
    seat: Spot;
    heave: number;
    last: Last | undefined;
}

const pullersOf = (view: TugOfWarView, page: DrawPage, shift: number, pulse: number): Puller[] => {
    const age = view.endedAt === null ? -1 : page.now - view.endedAt;
    return both.flatMap((team) => {
        const members = view.teams[team];
        const way = team ? 1 : -1;
        return members.map((slot, place): Puller => {
            const last = lastOf(view, slot, page);
            const since = last ? page.now - last.at : Infinity;
            const slipped = last?.verdict === "slip" && since < popFor ? Math.sin((since / popFor) * Math.PI) : 0;
            const strength = last && last.verdict !== "slip" && since < heaveFor ? (last.verdict === "perfect" ? 1 : 0.55) * ease(since / 90) * (1 - ease(since / heaveFor)) : 0;
            const isBehind = members.length > 2 && place % 2 === 1;
            const seat: Spot = [middle + (place - (members.length - 1) / 2) * Math.min(86, 290 / members.length), groundY + 2 + (isBehind ? -20 : members.length > 2 ? 18 : 6)];
            const stand = { slot, team, last, landed: age - place * 90 - diveFor, seat, heave: strength, x: middle + shift + way * (frontAway + place * Math.min(apartMost, 460 / members.length) + 14 * strength), up: 0, lean: way * (0.3 + 0.08 * pulse + 0.3 * strength - 0.75 * slipped), fallen: 0 };
            if (age < 0 || view.winner === null) return stand;
            if (view.winner === team) return { ...stand, lean: stand.lean * (1 - ease(age / 500)), up: Math.abs(Math.sin(Math.max(0, age - tugFor - place * 70) / 170)) * 34 };
            const share = clamp((age - place * 90) / diveFor, 0, 1);
            const lean = mix(stand.lean, -way * 1.5, smooth(Math.min(1, share * 1.25)));
            const [bodyX, bodyY] = [mix(stand.x + Math.sin(stand.lean) * neck, seat[0], share ** 1.3), mix(groundY - Math.cos(stand.lean) * neck, seat[1] - seated + 30, share ** 2) - Math.sin(share * Math.PI) * 60];
            return { ...stand, x: bodyX - Math.sin(lean) * neck, up: groundY - bodyY - Math.cos(lean) * neck, lean, fallen: share };
        });
    });
};

const drawSunk = (context: Paint, { slot, team, seat: [x, y], landed }: Puller, now: number) => {
    const sway = Math.sin(now / 260 + slot * 2);
    const deep = 1 - ease(landed / riseFor);
    context.save();
    context.beginPath();
    context.rect(0, 0, boardWidth, y + 14);
    context.clip();
    for (const side of [-1, 1]) if (!reachToy(context, side, x + side * 24, y + 74 * deep, side * 0.08 * sway)) line(context, colours.chrome, 12, [[x + side * 24, y - 18 + 74 * deep], [x + side * 36, y - 44 + 74 * deep], [x + side * (34 + 6 * sway), y - 82 + 74 * deep]]);
    context.translate(x, y - seated + 30 * deep + 3 * sway);
    context.rotate((team ? -0.98 : 0.98) * deep + 0.12 * sway);
    drawMarker(context, slot, 0, 0, bodySize * tall, 1, "lose");
    context.restore();
    if (lipToy(context, x, y + 14, 0.6 + 0.4 * ease(landed / 160))) return;
    disc(context, mud[1], x, y + 14, 50, 20);
    disc(context, mud[2], x, y + 10, 30 + 4 * sway, 6);
};

const drawPuller = (context: Paint, puller: Puller, you: number | undefined, now: number) => {
    const { slot, team, x, up, lean, fallen, heave, seat } = puller;
    const way = team ? 1 : -1;
    if (fallen >= 1) return drawSunk(context, puller, now);
    if (!fallen && !hasToys()) disc(context, alpha(squads[team].colour, slot === you ? 0.6 : 0.3), x, groundY + 4, 52, 15);
    if (hasToys()) midsummer.cast(context, fallen ? x + Math.sin(lean) * neck : x + way * 14, groundY + 1, 66, 118, { up: Math.max(0, up), strength: 0.44 * (1 - fallen) });
    context.save();
    if (fallen > 0.6) {
        context.beginPath();
        context.rect(0, 0, boardWidth, mix(groundY + 60, seat[1] + 14, ease((fallen - 0.6) / 0.3)));
        context.clip();
    }
    context.translate(x, groundY - up);
    context.rotate(lean);
    const raised = ease(fallen * 3);
    const [handsX, handsY] = [-way * 12, -74 - 9 * raised + 6 * heave];
    const isStood = legsToy(context, way, 0, 0) && armsToy(context, way, handsX * tall, handsY * tall, way * 1.3 * raised);
    context.scale(tall, tall);
    if (!isStood) {
        for (const [hip, foot] of [[-9, -24], [9, -4]]) {
            line(context, colours.chrome, 12, [[way * hip, -52], [way * ((hip + foot) / 2 - 8), -26], [way * foot, -5]]);
            disc(context, mud[0], way * (foot - 6), -3, 14, 8);
        }
        for (const [long, down] of [[21, 0.58], [36, 0.34]]) line(context, colours.chrome, 10, [[handsX, handsY], [handsX - way * Math.cos(down - 1.3 * raised) * long, handsY + Math.sin(down - 1.3 * raised) * long]]);
    }
    context.translate(0, -78 + 6 * heave);
    context.rotate(-lean * 0.35);
    context.scale(1 + heave * 0.05, 1 - heave * 0.1);
    drawMarker(context, slot, 0, 0, bodySize, 1, fallen > 0 ? "bump" : up > 0 ? "win" : undefined);
    context.restore();
};

const drawRope = (context: Paint, pullers: readonly Puller[], winner: Team | null, shift: number, now: number, slack: number) => {
    const ends = both.map((team) => {
        const way = team ? 1 : -1;
        return way * Math.max(frontAway, ...pullers.filter((each) => each.team === team && !each.fallen).map((each) => way * (each.x - middle - shift) + 52));
    });
    const loose = groundY + 2 - ropeY;
    const sagAt = (along: number): number => slack * (winner === null ? 46 * Math.sin(((along - ends[0]) / (ends[1] - ends[0])) * Math.PI) : loose * smooth(clamp((frontAway - 70 - (winner ? along : -along)) / 170, 0, 1)));
    const knotted = (count: number) => [...Array(count + 1).keys()].map((knot): Spot => {
        const along = ends[0] + ((ends[1] - ends[0]) * knot) / count;
        const taut = Math.sin(now / 45 + knot * 1.7) * 1.6 * (1 - slack);
        return [middle + shift + along, ropeY + taut + sagAt(along)];
    });
    if (!ropeToy(context, knotted(Math.round((ends[1] - ends[0]) / 42)))) {
        const knots = knotted(24);
        for (const width of [30, 22]) line(context, "rgba(0, 0, 0, 0.12)", width, knots);
        line(context, "#8f6f42", 14, knots);
        context.setLineDash([2, 20]);
        line(context, "#d9bb86", 8, knots);
        context.setLineDash([]);
    }
    const [x, y] = [middle + shift, ropeY + sagAt(0)];
    const sway = Math.sin(now / 260) * 8;
    if (ragToy(context, x, y, sway)) return;
    disc(context, "#c43b45", x, y, 13, 15);
    shape(context, "#e04853", [[x - 12, y + 8], [x + 12, y + 8], [x + 17 + sway, y + 62], [x + sway, y + 48], [x - 17 + sway, y + 62]], 6);
};

const drawWords = (context: Paint, view: TugOfWarView, page: DrawPage, yours: Last | undefined) => {
    const { now, you } = page;
    const team = both.find((each) => view.teams[each].includes(you ?? -1));
    if (view.endedAt !== null) return drawTeamBanner(context, view.winner === null ? "It is a draw" : `${squads[view.winner].name} wins round ${view.round}`, view.winner, bannerTop, (now - view.endedAt) / fadeFor);
    const since = now - view.goAt;
    if (since < 1400) return drawTeamBanner(context, team === undefined ? (isWatching(page) || you === undefined ? "Two teams on one rope" : "You pull in the next round") : `You pull for ${squads[team].name}`, team ?? null, bannerTop, Math.min((since + countFrom * 1000) / fadeFor, (1400 - since) / fadeFor));
    const age = yours ? now - yours.at : Infinity;
    if (age < popFor) {
        context.globalAlpha = 1 - ease(age / popFor) ** 3;
        drawPlate(context, said[yours!.verdict], middle, drum.y - drum.radius - 78 - 14 * ease(age / popFor), sizes.heading, tints[yours!.verdict]);
        context.globalAlpha = 1;
    }
    const told = glideOf("tug told", view.round === 1 && team !== undefined && since > goFor && (yours?.beat ?? 0) < 4, now, fadeFor, fadeFor, 0);
    const near = Math.max(0, ...Array.from({ length: beats }, (_, beat) => 1 - Math.abs(beatAt(view, beat + 1) - now) / (goodWithin * 1.4)));
    for (const [share, tint, colour] of [[told, null, colours.textFaint], [told * Math.min(1, near * 2), colours.tonal, colours.text]] as const) {
        if (share <= 0) continue;
        context.globalAlpha = share;
        drawPlate(context, "Click now", middle, drum.y + drum.radius + 84, sizes.heading, tint, colour);
        context.globalAlpha = 1;
    }
};

export default {
    id: "tugOfWar",
    title: "Tug of War",
    rules: ["Click as the ring meets the drum", "A click off the beat slips"],
    blurb: "Two teams pull on the beat",
    track: "stadium",
    mouse: "point",
    teamed: true,
    air: "petals",

    start: (slots, random, goAt, spots?, away?) => {
        const game: TugOfWarGame = { slots, random, away, round: 0, goAt, endedAt: null, first: firstTo, beat: 1, sounded: 1, teams: [[], []], outnumbered: {}, together: {}, was: 0, rope: 0, winner: null, best: [], last: {}, tugs: [], pulls: zeros(slots), points: zeros(slots), perfects: zeros(slots) };
        newRound(game, goAt);
        return game;
    },

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            if (game.round < rounds && now >= game.endedAt + showFor) {
                newRound(game, game.endedAt + breakFor);
                effects.push({ kind: "note", text: `Started Round ${game.round}` });
            }
            return;
        }
        soundBeats(game, now, effects);
        while (game.beat <= beats && now >= beatAt(game, game.beat) + settleAfter) {
            const moved = Math.round((pullOf(game, 1) - pullOf(game, 0)) * 100) / 100;
            game.was = game.rope;
            game.rope = clamp(Math.round((game.rope + moved) * 100) / 100, -crossAt, crossAt);
            game.tugs = game.tugs.filter((tug) => tug.beat > game.beat);
            game.beat += 1;
            if (Math.abs(game.rope) >= crossAt) break;
        }
        if (game.beat > beats || Math.abs(game.rope) >= crossAt) finishRound(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || game.endedAt !== null || !both.some((team) => hereOf(game, team).includes(slot))) return;
        const seen = now - message.lag;
        if (seen < game.goAt || seen > beatAt(game, beats) + goodWithin) return;
        const last = judged(game, game.last[slot], seen);
        const pull = pulls[last.verdict];
        game.last[slot] = last;
        game.tugs.push({ slot, beat: last.verdict === "slip" ? game.beat : last.beat, pull });
        game.pulls[slot] += pull;
        if (last.verdict === "perfect") game.perfects[slot] += 1;
        effects.push({ kind: "sound", name: { perfect: "perfect", good: "hit", slip: "miss" }[last.verdict], slot });
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.round < rounds ? breakFor : showFor) : now < game.goAt ? game.goAt : Math.round(beatAt(game, beats) + settleAfter),
        music: false,
        round: game.round,
        goAt: game.goAt,
        endedAt: game.endedAt,
        first: game.first,
        beat: game.beat,
        teams: game.teams,
        was: game.was,
        rope: game.rope,
        winner: game.winner,
        best: game.best,
        points: game.points,
        last: game.last,
    }),

    marks: allHidden,

    control: () => pointing,

    luckySpots: () => luckyPlaces,

    bot: (view, page) => {
        if (view.endedAt !== null || !view.teams.flat().includes(page.slot)) return null;
        const spread = 140 + 110 * page.luck(`hand ${view.round}`);
        const done = view.last[page.slot]?.beat ?? 0;
        for (let beat = Math.max(view.beat, done + 1); beat <= beats && beatAt(view, beat) - spread <= page.now; beat++) {
            const key = `${view.round} ${beat}`;
            const planned = beatAt(view, beat) + (page.luck(`early ${key}`) + page.luck(`late ${key}`) - 1) * spread;
            if (page.now >= planned && page.now < planned + 34 && page.luck(`skip ${key}`) > 0.06) return { click: true };
        }
        return null;
    },

    draw: (context, view, page) => {
        const { now } = page;
        const ended = view.endedAt === null ? -1 : now - view.endedAt;
        const played = Math.min(now, view.endedAt ?? now);
        let beat = 0;
        while (beat < beats && beatAt(view, beat + 1) <= played) beat++;
        const struck = beat ? now - beatAt(view, beat) : Infinity;
        const pulse = 1 - ease(struck / 420);
        const settled = view.beat > 1 ? ease((now - beatAt(view, view.beat - 1) - settleAfter) / easeFor) : 1;
        const rope = view.was + (view.rope - view.was) * settled;
        const yank = ended > 0 && view.winner !== null ? (view.winner ? 1 : -1) * 130 * smooth(Math.min(1, ended / tugFor)) : 0;
        const shift = (rope / crossAt) * lineAway + yank;

        const bounce = ended > tugFor ? Math.abs(Math.sin((ended - tugFor) / 150)) : ease(struck / 80) * (1 - ease((struck - 80) / 340));
        const raised = (up: number, paint: () => boolean | void) => {
            context.save();
            context.translate(0, -9 * bounce * up);
            const isDrawn = paint();
            context.restore();
            return isDrawn;
        };
        const isLaid = midsummer.sky(context, "tugOfWar", now) && midsummer.layer(context, "tugOfWar", "green", layGreen);
        if (isLaid) {
            boatToy(context, now);
            ribbonToys(context, now, squads.map(({ colour }) => colour));
        }
        const isCrowded = [1, 0].map((part) => raised(part ? 0.5 : 1, () => midsummer.layer(context, `tugOfWar crowd ${part}`, "green", layCrowd(part), [0, 540, 1920, 740]))).every(Boolean);
        if (!midsummer.layer(context, "tugOfWar fence", "green", layFence, [0, 640, 1920, 730]) || !isLaid || !isCrowded) {
            drawLayer(context, "tugSky", "fair", paintSky);
            raised(1, () => drawLayer(context, "tugCrowd", "fair", paintCrowd, 1.3));
            drawLayer(context, "tugField", "fair", paintField);
        }
        drawPit(context, now);

        const pullers = pullersOf(view, page, shift, pulse);
        const yours = page.you === undefined ? undefined : lastOf(view, page.you, page);
        drawDrum(context, view, now, beat, pulse, yours);
        drawRope(context, pullers, view.winner, shift, now, ended > 0 ? ease((ended - tugFor) / 300) : 0);
        for (const { team, x, last, fallen } of pullers) if (last && last.verdict !== "slip" && !fallen) dust(context, terrain.sand, x - (team ? 34 : -34), groundY - 2, last.verdict === "perfect" ? 30 : 22, (now - last.at) / heaveFor);
        for (const puller of pullers.toReversed().sort((one, other) => (one.fallen < 1 || other.fallen < 1 ? one.fallen - other.fallen : one.seat[1] - other.seat[1]))) drawPuller(context, puller, page.you, now);
        for (const { slot, team, x, up, last, fallen, landed, seat } of pullers) {
            for (const drop of landed >= 0 && landed < 700 ? Array(11).keys() : []) {
                const [share, turn] = [landed / 700, Math.PI * (1.12 + 0.76 * steady(drop + slot * 20))];
                const far = (60 + 110 * steady(drop + slot * 20 + 7)) * ease(share);
                const [dropX, dropY, size] = [seat[0] + Math.cos(turn) * far, seat[1] + Math.sin(turn) * far + 210 * share * share, 1 - 0.4 * steady(drop + 3)];
                context.globalAlpha = Math.min(1, (1 - share) * 3);
                if (!dropToy(context, dropX, dropY, size)) disc(context, mud[drop % 3], dropX, dropY, 8 * size);
                context.globalAlpha = 1;
            }
            const [place, isYou] = [view.teams[team].indexOf(slot), slot === page.you];
            const name = isYou ? named(slot, "You") : fitText(context, page.players?.find((player) => player.slot === slot)?.name ?? "", apartMost - sizes.label - 6, sizes.label, 700);
            if (fallen < 0.25) {
                context.globalAlpha = 1 - fallen * 4;
                drawPlate(context, name, x, groundY + 50, sizes.label, isYou ? colours.tonal : null);
                context.globalAlpha = 1;
            }
            const over = groundY - 160 - up - (view.teams[team].length > 4 ? (place % 2) * 34 : 0);
            if (last && now - last.at >= 0) drawPop(context, said[last.verdict], x, over, now - last.at, toned[last.verdict]);
            const gained = (view.best.includes(slot) ? 1 : 0) + (view.winner === team ? teamPays : 0);
            if (gained) drawPop(context, `+${gained}`, x, over, ended - tugFor, colours.good);
        }
        if (view.winner !== null && ended > tugFor) drawConfetti(context, [squads[view.winner].colour, "#ffffff", squads[view.winner].colour, colours.accent], ended - tugFor);
        drawRound(context, view.round, rounds);
        drawWords(context, view, page, yours);
        if (view.round > 1) drawCountdown(context, view.goAt - now);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + showFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Point"),

    award: (game) => ({
        title: "Anchor",
        lines: ["Heels of solid iron", "Could pull a tractor home"],
        lowest: false,
        entries: game.slots.filter((slot) => game.perfects[slot] >= 8).map((slot) => ({ slot, value: game.perfects[slot], text: countText(game.perfects[slot], "Perfect Pull") })),
    }),
} satisfies MiniGame<TugOfWarGame, TugOfWarView>;

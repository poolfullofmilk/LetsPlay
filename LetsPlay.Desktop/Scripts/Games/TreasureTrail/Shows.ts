import type { Point } from "../Contract.ts";
import { apart, clamp, mix, smooth } from "../Geometry.ts";
import { drawShape, lookOf } from "../Players.ts";
import { block, disc, line, ring, shade } from "../Scenery.ts";
import type { Paint } from "../Scenery.ts";
import { alpha, boardWidth, colours, drawGlow, ease, hudHeight, swell } from "../Theme.ts";
import { steady } from "../Toon.ts";
import { drawStill } from "../Toy/TrailProps.ts";
import { crack, dizzy, drawBigHeart, drawFunnel, drawGuard, drawToken, intro, pieces, puffs, tail, trailed, wave } from "./Bursts.ts";
import type { Scene, Show } from "./Bursts.ts";
import type { Pawn } from "./Draw.ts";
import type { Board } from "./Map.ts";
import { around, between, bowed, cameFrom, eyeOf, flightOf, hop, jumpsOf, machineAt, magnetAt, mouthOf, muzzleOf, part, perch, sideOf, spring, tokenFor, wayTo } from "./Motions.ts";
import { dim, drawFlame, drawFume, drawProp, drawScroll, gold, pale, red, white } from "./Props.ts";
import { strikes } from "./Strikes.ts";
import { items, struckFor } from "./Turn.ts";
import type { Item, Treasure } from "./Turn.ts";
import { drawHeld, drawLasting, drawLaying, drawSprung } from "./Worn.ts";

const rays = (context: Paint, { x, y }: Point, share: number, near: number, far: number, size = 0.9) => {
    if (share > 0 && share < 1) for (let ray = 0; ray < 8; ray++) drawProp(context, "glint", x + Math.cos((ray / 8) * around + 0.3) * mix(near, far, ease(share)), y + Math.sin((ray / 8) * around + 0.3) * mix(near, far, ease(share)), { size: size * (1 - share), colour: gold });
};

const reelsStop = [400, 620, 800];

export const drawLever = (context: Paint): void =>
    drawStill(context, "item lever", [18, 0, 60, 26], (still) => {
        line(still, "#7d8798", 7, [[-18, 0], [16, 0]]);
        disc(still, dim(red, 60), 16, 0, 11);
        disc(still, red, 15, -1, 9);
    });

const machine = (scene: Scene) => {
    const { context, use, age, from, colour } = scene;
    const spot = machineAt(from);
    intro(scene, { x: spot.x, y: spot.y + 20 });
    const up = Math.min(spring(age - 190, 0.55, 24), 1 - part(age, 1260, 1390));
    if (age < 190 || up <= 0.02) return;
    const prize = use.prize!;
    const shown = prize.includes("Star") ? 0 : prize.includes("Heart") ? 1 : prize.includes("Treasure") ? 2 : 3;
    context.save();
    context.translate(spot.x, spot.y + 64);
    context.scale(1 + (1 - up) * 0.25, Math.max(0.03, up));
    context.translate(0, -64);
    const pulled = hop(part(age, 240, 430)) * 1.9 - 1.1;
    swell(context, 54, 11, 1, () => drawLever(context), pulled);
    drawProp(context, "machine", 0, 0, { size: 0.9 });
    reelsStop.forEach((stop, reel) => {
        const x = (reel - 1) * 20.7;
        context.save();
        context.beginPath();
        context.roundRect(x - 9.4, -23, 18.8, 38, 4);
        context.clip();
        const left = stop - age;
        const slid = left > 0 ? (left * 0.42) % 30 : -10 * (1 - spring(-left, 0.45, 34));
        for (const row of left > 0 ? [-2, -1, 0, 1] : [0]) {
            const symbol = left > 0 ? (((Math.floor((left * 0.42) / 30) - row) % 4) + 4 + reel) % 4 : shown;
            const y = -4 + row * 30 + slid;
            if (symbol === 0) drawShape(context, "star", x, y, 6.5, gold);
            else if (symbol === 1) drawShape(context, "heart", x, y, 6.5, colours.danger);
            else if (symbol === 2) drawProp(context, "gem", x, y, { size: 0.42 });
            else drawToken(context, left > 0 ? "box" : (prize as Item), { x, y }, 0.34, colour);
        }
        context.restore();
    });
    for (let bulb = 0; bulb < 12; bulb++) {
        const [x, y] = bulb < 5 ? [-32 + bulb * 16, -33] : bulb < 10 ? [32 - (bulb - 5) * 16, 24] : [bulb === 10 ? -40 : 40, -4];
        const lit = age >= reelsStop[2] + 60 || Math.floor(age / 65) % 3 === bulb % 3;
        disc(context, lit ? "#fffbe0" : "#a8641a", x, y, lit ? 3.6 : 3);
    }
    context.restore();
    rays(context, { x: spot.x, y: spot.y - 14 }, part(age, reelsStop[2] + 60, 1200), 64, 98, 1);
};

const mystery = (scene: Scene) => {
    const { context, turn, use, age, from, colour, now } = scene;
    const mouth = mouthOf(from);
    const spot = { x: mouth.x, y: mouth.y + 28 };
    intro(scene, { x: spot.x, y: spot.y - 20 });
    const up = Math.min(spring(age - 190, 0.55, 26), 1 - part(age, 1120, 1240));
    if (age >= 190 && up > 0.02) {
        const popped = hop(part(age, 480, 640));
        context.save();
        context.translate(spot.x, spot.y + 34);
        context.rotate(age < 480 ? 0.15 * Math.sin((age - 200) / 24) * part(age, 210, 300) : 0);
        context.scale(1 + 0.08 * popped, Math.max(0.03, up) * (1 - 0.12 * hop(part(age, 430, 480)) + 0.1 * popped));
        if (age >= 480) {
            block(context, "#3a1a68", -36, -72, 72, 20, 6);
            drawGlow(context, 0, -62, 84 * hop(part(age, 470, 1120) * 0.9 + 0.1), "#ffe08a");
        }
        drawProp(context, "crate", 0, -34);
        if (age < 480) drawProp(context, "lid", 0, -66);
        context.restore();
        const flew = part(age, 480, 1080);
        if (flew > 0 && flew < 1) drawProp(context, "lid", spot.x + sideOf(from) * 120 * flew, spot.y - 32 - 150 * hop(flew * 0.8) + 60 * flew * flew, { turn: sideOf(from) * flew * 8, size: 1 - part(flew, 0.6, 1) });
    }
    const others = items.filter((item) => item !== "box" && item !== use.became);
    for (let picture = 0; picture < 8; picture++) {
        const share = (age - 480 - picture * 46) / 270;
        if (share <= 0 || share >= 1) continue;
        const angle = picture * 2.2 + share * 5;
        drawToken(context, others[(use.at + picture * 7) % others.length], { x: mouth.x + Math.cos(angle) * 62 * share, y: mouth.y - Math.min(128, mouth.y - hudHeight - 30) * share + Math.sin(angle) * 14 * share }, 0.95 * hop(share), colour);
    }
    const used = turn.uses[turn.uses.indexOf(use) + 1]?.at === use.lands;
    rays(context, used ? perch(from) : { x: mouth.x, y: mouth.y - 56 }, part(age, 860, 1300), 40, 80);
    if (used && now < use.lands) drawToken(context, use.became!, between(mouth, perch(from), ease(part(age, 740, 900))), 1.25 * spring(age - 740, 0.45, 26), colour);
};

const scroll = (scene: Scene) => {
    const { context, age, from } = scene;
    const spot = perch(from, 96);
    intro(scene, spot);
    const open = Math.min(1.04, spring(age - tokenFor, 0.75, 20)) * (1 - ease(part(age, 1060, 1200)));
    if (age < tokenFor || open <= 0.02) return;
    drawScroll(context, spot.x, spot.y, open);
};

const dashes = ({ context, board, use, age, from }: Scene) => {
    const goal = board.spaces[use.gems![0].to];
    const [start, end] = [{ x: from.x, y: from.y + 6 }, { x: goal.x, y: goal.y + 2 }];
    const path = (share: number) => bowed(start, end, share, Math.min(70, apart(start, end) * 0.22));
    const count = Math.max(4, Math.round(apart(start, end) / 34));
    const away = part(age, 1180, 1440);
    for (let dash = 0; dash < count; dash++) {
        const share = (dash + 0.6) / (count + 0.6);
        const grown = Math.min(1.2, spring(age - 420 - 340 * share)) * (1 - ease(part(away, share * 0.6, share * 0.6 + 0.4)));
        const middle = path(share);
        if (apart(middle, end) < 34 || apart(middle, start) < 58 || grown < 0.05) continue;
        const way = wayTo(path(share - 0.05), path(share + 0.05));
        for (const [tone, width] of [["rgba(70, 30, 10, 0.75)", 13], ["#fff1c9", 8]] as const) line(context, tone, width * grown, [[middle.x - way.x * 9, middle.y - way.y * 9], [middle.x + way.x * 9, middle.y + way.y * 9]]);
    }
    puffs(context, end, age - 780, { far: 50, size: 10, takes: 380 });
    const stamped = age < 760 ? 0 : (2.2 - 1.2 * Math.min(1.1, spring(age - 760, 0.7, 34))) * (1 - ease(part(age, 1420, 1560)));
    if (stamped > 0.05) for (const [tone, width] of [["#5c0f17", 15], [red, 9]] as const) for (const side of [-1, 1]) line(context, tone, width * Math.min(1, stamped), [[end.x - 17 * stamped, end.y - 11 * side * stamped], [end.x + 17 * stamped, end.y + 11 * side * stamped]]);
};

const cannon = (scene: Scene, under: boolean) => {
    const { context, board, turn, use, age, from, now } = scene;
    if (!under) intro(scene, { x: from.x, y: from.y - 24 });
    const [jump] = jumpsOf(turn, use);
    if (!jump || age < tokenFor) return;
    const { angle } = muzzleOf(board.spaces[jump.from], board.spaces[jump.to], age);
    const shot = age - (jump.at - use.at);
    const up = Math.min(spring(age - tokenFor, 0.7, 34), 1 - ease(part(shot, 330, 480)));
    const kick = shot < 0 ? -5 * part(shot, -120, 0) : -26 * Math.exp(-shot / 90) * Math.cos(shot / 60);
    const [ahead, across] = [Math.cos(angle), Math.sin(angle)];
    if (up > 0.03 && under === shot >= 0) {
        const breech = { x: from.x + ahead * kick, y: from.y + 30 - 28 * up + across * kick };
        drawProp(context, "barrel", breech.x + ahead * 18 * up, breech.y + across * 18 * up, { size: 0.84 * up, turn: angle });
        drawProp(context, "wheel", from.x - 4 * up, from.y + 30 - 17 * up, { size: 0.86 * up, turn: kick / 30 });
        if (shot < 0) {
            const fuse = { x: breech.x - ahead * 26 + 10, y: breech.y - across * 26 };
            drawProp(context, "glint", fuse.x, fuse.y, { size: 0.9 + 0.3 * Math.sin(age / 18), turn: age / 60, colour: "#ff9a3c" });
            pieces(context, fuse, 34, ["#ffb52e", "#fff3c4"], (age * 1.7) % 260, { count: 5, takes: 240, size: 0.09 });
        }
    }
    if (under) return;
    const mouth = { x: from.x + ahead * 80, y: from.y + 2 + across * 80 };
    if (shot >= 0 && shot < 220) {
        context.globalAlpha = 1 - part(shot, 100, 220);
        for (const [leans, size] of [[-0.95, 1.4], [0.95, 1.4], [-0.45, 2.1], [0.45, 2.1], [0, 3]]) drawFlame(context, mouth.x - ahead * 8, mouth.y - across * 8, angle + leans - Math.PI / 2, now, size * hop(Math.min(1, 0.4 + (shot / 170) * 0.6)));
        context.globalAlpha = 1;
    }
    if (shot >= 0 && shot < 45) drawProp(context, "glint", mouth.x, mouth.y, { size: 3.2, turn: angle, colour: white });
    const smoke = part(shot, 70, 660);
    if (smoke > 0 && smoke < 1) for (let puff = 0; puff < 12; puff++) {
        const turned = (puff / 12) * around;
        const [reach, far] = [18 + 52 * ease(smoke), 14 + 46 * ease(smoke)];
        const along = far + Math.sin(turned) * 0.42 * reach;
        drawFume(context, puff % 2 ? white : "#dfe5ef", puff, mouth.x + ahead * along - across * Math.cos(turned) * reach, mouth.y + across * along + ahead * Math.cos(turned) * reach - 12 * smoke, 0.5 + 0.6 * smoke, Math.min(1, smoke * 10) * (1 - smoke));
    }
};

const shows: { [item in Item]?: Show } = {
    ...strikes,
    number: {
        over: (scene) => {
            const { context, board, age } = scene;
            const { x, y } = board.die;
            intro(scene, { x, y: y - 20 });
            const since = age - 860;
            if (since < 0 || since > 900) return;
            drawGlow(context, x, y, 190 * hop(0.3 + (since / 900) * 0.7), gold);
            wave(context, { x, y }, 170, gold, since / 420, 14);
            rays(context, { x, y }, since / 700, 80, 150, 1.9);
            pieces(context, { x, y }, 170, [gold, white, "#ffe27a"], since, { count: 14, size: 0.07, inner: 0.5 });
        },
    },
    balloon: {
        over: (scene) => {
            const { context, board, turn, use, age, colour, pawnOf } = scene;
            intro(scene);
            const [jump, me] = [jumpsOf(turn, use)[0], pawnOf(use.slot)];
            if (!jump || !me || age < tokenFor) return;
            const popped = jump.at - use.at + jump.takes * 0.81;
            const held = age < popped ? me : flightOf(board, turn, jump, use.at + popped);
            const grown = spring(age - tokenFor, 0.5, 21);
            const swing = 0.16 * Math.sin(age / 125);
            const tie = { x: held.x, y: held.y - held.lift - 28 };
            const low = Math.max(0, hudHeight + 140 - tie.y);
            const top = { x: tie.x + (swing * 96 + sideOf(held) * low * 0.6) * grown, y: tie.y - (98 - low) * grown };
            if (age >= popped) {
                const gone = part(age, popped, popped + 200);
                pieces(context, top, 96, [colour, pale(colour), colour], age - popped, { count: 14, size: 0.13, takes: 520, sink: 0.7 });
                if (age < popped + 110) drawProp(context, "glint", top.x, top.y, { size: 4.4 * (1 - (age - popped) / 110), turn: 0.3, colour: white });
                return gone < 1 ? ring(context, alpha(white, 1 - gone), 6, top.x, top.y, 40 + 40 * gone) : undefined;
            }
            line(context, "rgba(255, 255, 255, 0.95)", 3, [[tie.x, tie.y], [(tie.x + top.x) / 2 - swing * 40, (tie.y + top.y) / 2 + 16], [top.x, top.y + 40 * grown]]);
            drawProp(context, "balloon", top.x, top.y, { size: grown, turn: swing, colour });
        },
    },
    swap: {
        under: ({ context, board, turn, use, now }) => {
            for (const jump of jumpsOf(turn, use)) {
                puffs(context, { x: board.spaces[jump.from].x, y: board.spaces[jump.from].y + 12 }, now - jump.at, { far: 54, size: 13 });
                const share = (now - jump.at) / jump.takes;
                if (share <= 0 || share >= 1.4) continue;
                const path = (passed: number) => {
                    const { x, y, lift } = flightOf(board, turn, jump, jump.at + Math.min(0.999, passed) * jump.takes);
                    return { x, y: y - lift - 8 };
                };
                for (const [tone, width] of [[alpha(lookOf(jump.slot).colour, 0.5), 38], [lookOf(jump.slot).colour, 22], [alpha(white, 0.75), 7]] as const) tail(context, tone, width * (1 - part(share, 1, 1.4)), trailed(path, Math.min(share, 1), 0.62 * (1 - part(share, 0.9, 1.4)), 12));
            }
        },
        over: intro,
    },
    cannon: { under: (scene) => cannon(scene, true), over: (scene) => cannon(scene, false) },
    twister: {
        over: (scene) => {
            const { context, board, turn, use, age, now } = scene;
            intro(scene);
            const whirled = jumpsOf(turn, use);
            const [came, went] = [ease(part(age, 60, 440)), part(age, 1040, 1460)];
            if (!whirled.length || age < 60 || went >= 1) return;
            const eye = eyeOf(board, whirled);
            const edge = eye.x < boardWidth / 2 ? -1 : 1;
            const x = eye.x + edge * 620 * (1 - came) - edge * 420 * went * went;
            const size = Math.min(1, 0.55 + came * 0.5) * (1 - went ** 2);
            shade(context, x, eye.y + 6, 70 * size, 22 * size, 0, 0.45);
            drawFunnel(context, x, eye.y, now, size);
            for (let bit = 0; bit < 9; bit++) {
                const [share, angle] = [(age / 460 + bit / 9) % 1, bit * 2.4];
                drawFume(context, "#e6d9bd", bit, x + Math.cos(angle) * 92 * ease(share), eye.y + 6 + Math.sin(angle) * 30 * ease(share) - 14 * share, (0.5 + 0.6 * share) * size, 0.9 * hop(share));
            }
        },
    },
    magnet: { over: (scene) => intro(scene, magnetAt(scene.from)) },
    map: { under: dashes, over: scroll },
    quake: {
        under: ({ context, board, use, age, from }) => {
            if (age < tokenFor || age > 1300) return;
            wave(context, from, 330, "#fff1d0", part(age, 200, 620), 16);
            puffs(context, { x: from.x, y: from.y + 14 }, age - tokenFor, { count: 9, far: 96, size: 19, takes: 620, colour: "#d9c6a3" });
            const [opened, wide] = [ease(part(age, 200, 430)), 16 * (1 - ease(part(age, 950, 1250)))];
            const roads = board.ways[use.from].map((next) => board.spaces[next]);
            for (const [road, { x, y }] of roads.entries()) crack(context, from, { x: mix(from.x, x, 1.2), y: mix(from.y, y, 1.2) }, opened, wide, road * 11 + use.from);
            for (let split = 0; split < 6; split++) {
                const angle = (split / 6) * around + steady(use.from + split) * 0.6;
                crack(context, from, { x: from.x + Math.cos(angle) * 92, y: from.y + Math.sin(angle) * 58 }, opened, wide * 0.7, split * 7 + use.from);
            }
        },
        over: (scene) => {
            const { context, age, from } = scene;
            intro(scene);
            const since = age - tokenFor;
            for (let rock = 0; rock < 9 && since >= 0; rock++) {
                const [luck, angle] = [steady(rock + 31), (rock / 9) * around + 0.2];
                const share = since / (420 + 260 * luck);
                if (share >= 1) continue;
                const far = 40 + (70 + 70 * luck) * share;
                drawProp(context, "stone", from.x + Math.cos(angle) * far, from.y + 8 + Math.sin(angle) * far * 0.55 - hop(share) * (40 + 50 * luck), { size: (0.6 + 0.4 * luck) * (1 - part(share, 0.8, 1)), turn: rock + share * 4, colour: "#a48766" });
            }
        },
    },
    slots: { over: machine },
    box: { over: mystery },
    heal: {
        over: (scene) => {
            const { context, use, age, pawnOf } = scene;
            intro(scene);
            const me = pawnOf(use.slot);
            if (!me) return;
            const count = -(use.struck[0]?.hurt?.hearts ?? -3);
            for (let heart = 0; heart < count; heart++) {
                const arrives = 620 + heart * (260 / Math.max(1, count - 1));
                const share = part(age, tokenFor, arrives);
                if (share > 0 && share < 1) {
                    const [angle, reach] = [(heart / count) * around + share * around * 1.35, 60 * (1 - share ** 2) + 4];
                    drawBigHeart(context, { x: me.x + Math.cos(angle) * reach, y: me.y - me.lift + 14 - 46 * share + Math.sin(angle) * reach * 0.36 }, (0.64 + 0.14 * Math.sin(angle)) * Math.min(1, share * 6) * (1 - part(share, 0.86, 1)));
                }
                const since = age - arrives;
                if (since >= 0 && since < 380) ring(context, alpha("#ff9fb0", 1 - since / 380), 7 * (1 - since / 380), me.x, me.y - 12 - me.lift, 20 + 34 * ease(since / 380));
            }
            pieces(context, { x: me.x, y: me.y - 16 }, 78, ["#ff9fb0", white, "#ff6f91"], age - 880, { count: 10, inner: 0.4 });
        },
    },
    trade: {
        over: (scene) => {
            const { context, board, use, age, from } = scene;
            intro(scene);
            const [theirs, mine] = use.struck;
            const land = use.lands - use.at;
            const there = board.spaces[theirs.space];
            const [one, other] = [{ x: from.x, y: from.y - 74 }, { x: there.x, y: there.y - 74 }];
            const over = smooth(part(age, 360, land));
            const bow = clamp(apart(one, other) * 0.3, 60, 140);
            const back = theirs.guard ? smooth(part(age, land, land + 380)) : 0;
            const sunk = theirs.guard ? part(age, land + 380, land + 470) : part(age, land, land + 110);
            const grown = 1.25 * Math.min(spring(age - tokenFor, 0.5, 24), 1 - sunk ** 2);
            if (age < tokenFor || grown <= 0.03) return;
            const off = 50 * (1 - ease(part(age, tokenFor, 360))) + sunk * 54;
            const fly = (start: Point, end: Point, share: number, count: number | null) => {
                const { x, y } = bowed(start, end, share, bow);
                drawBigHeart(context, { x, y: Math.max(hudHeight + 40, y + off - 46 * hop(share)) }, grown, count);
            };
            const way = wayTo(one, other);
            fly(one, theirs.guard ? { x: there.x - way.x * 68, y: there.y - 13 - way.y * 58 } : other, over * (1 - back), mine?.hurt?.before ?? null);
            if (!theirs.guard) fly(other, one, over, theirs.hurt?.before ?? null);
        },
    },
};

const scenesOf = (context: Paint, board: Board, { turn }: Treasure, pawns: readonly Pawn[], now: number): Scene[] => (turn?.uses ?? []).filter((use) => now >= use.at).map((use) => ({ context, board, turn: turn!, use, now, age: now - use.at, from: board.spaces[use.from], colour: lookOf(use.slot).colour, pawnOf: (slot) => pawns.find((pawn) => pawn.slot === slot) }));

export const drawGround = (context: Paint, board: Board, treasure: Treasure, pawns: readonly Pawn[], now: number): void => {
    for (const scene of scenesOf(context, board, treasure, pawns, now)) {
        const { item, struck } = scene.use;
        if (item === "trap" || item === "mine" || item === "banana") drawLaying(scene, item, true);
        for (const { space, at, guard, hurt } of struck) if (!guard && hurt && hurt.hearts > 0) wave(context, { x: board.spaces[space].x, y: board.spaces[space].y + 4 }, 76, colours.danger, (now - at) / 420, 12);
        shows[item]?.under?.(scene);
        drawLasting(scene, true);
    }
    for (const move of treasure.turn?.moves ?? []) drawSprung(context, board, move, now, true);
    for (const { by, to, at, takes } of treasure.turn?.jumps ?? []) if (by) puffs(context, { x: board.spaces[to].x, y: board.spaces[to].y + 14 }, now - at - takes, { count: 9, far: 62, size: by === "cannon" ? 20 : 15 });
    drawHeld(context, treasure, pawns, now, true);
};

export const drawShows = (context: Paint, board: Board, treasure: Treasure, pawns: readonly Pawn[], now: number): void => {
    const pawnOf = (slot: number) => pawns.find((pawn) => pawn.slot === slot);
    drawHeld(context, treasure, pawns, now, false);
    for (const move of treasure.turn?.moves ?? []) drawSprung(context, board, move, now, false);
    for (const scene of scenesOf(context, board, treasure, pawns, now)) {
        const { item, struck } = scene.use;
        if (item === "trap" || item === "mine" || item === "banana") drawLaying(scene, item, false);
        else (shows[item]?.over ?? intro)(scene);
        drawLasting(scene, false);
        struck.forEach(({ slot, space, at, guard, hurt }, place) => {
            if (guard) drawGuard(context, board.spaces[space], guard, now - at, item === "storm" || item === "ufo" || item === "fireworks" ? { x: 0, y: 1 } : cameFrom(board, scene.use, place));
            const pawn = pawnOf(slot);
            if (pawn && hurt && (hurt.out || item === "sling")) dizzy(context, pawn, now - at - 120, hurt.out ? struckFor - 130 : 800);
        });
    }
    for (const jump of treasure.turn?.jumps ?? []) {
        const age = now - jump.at;
        if (jump.by !== null || age < 0 || age >= jump.takes + 300) continue;
        const [from, to, { colour }] = [board.spaces[jump.from], board.spaces[jump.to], lookOf(jump.slot)];
        puffs(context, from, age, { count: 8, far: 46, size: 17, takes: 420 });
        const share = part(age, 60, jump.takes * 0.8);
        const path = (passed: number) => {
            const { x, y } = bowed(from, to, smooth(passed), 60);
            return { x, y: y - 14 - hop(passed) * 60 };
        };
        if (share > 0 && share < 1) {
            tail(context, alpha(colour, 0.7), 26, trailed(path, share, 0.4, 10));
            drawGlow(context, path(share).x, path(share).y, 44, colour);
            disc(context, colour, path(share).x, path(share).y, 12);
            disc(context, white, path(share).x, path(share).y, 7);
        }
        wave(context, to, 90, colour, (age - jump.takes * 0.78) / 380, 10);
    }
};

import type { Point } from "../Contract.ts";
import { apart, clamp, mix, smooth } from "../Geometry.ts";
import { drawShape, lookOf } from "../Players.ts";
import { block, disc, line, ring, shade } from "../Scenery.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { alpha, boardHeight, boardWidth, drawGlow, ease, hudHeight } from "../Theme.ts";
import { steady } from "../Toon.ts";
import { lightUp, noteDark } from "../Toy/Light.ts";
import { drawAlong, drawStill } from "../Toy/TrailProps.ts";
import { blast, bolt, curved, drawToken, fires, flown, ice, intro, knock, pieces, puffs, tail, trailed, wave } from "./Bursts.ts";
import type { Scene, Show } from "./Bursts.ts";
import { angleTo, around, backAt, between, bodyOf, bowed, carriedTo, grabFor, hop, jumpsOf, part, perch, saucerUp, settleFor, sideOf, spring, tokenFor, wayTo } from "./Motions.ts";
import type { Struck } from "./Motions.ts";
import { dim, drawBall, drawFlame, drawProp, gold, pale, white } from "./Props.ts";
import { ballEvery, items } from "./Turn.ts";
import type { Item } from "./Turn.ts";

const pebble = "#a3abb8";
export const rockets = ["#ff5d8f", "#ffd24a", "#5ad1ff"];

const thrown = ({ board, use, now }: Scene, starts: number, carry: (from: Point, to: Point, share: number, age: number, struck: Struck, returned: boolean) => void) => {
    use.struck.forEach((struck, place) => {
        const returned = place > 0 && use.struck[place - 1].guard === "mirror" && struck.slot === use.slot;
        const leaves = returned ? use.struck[place - 1].at : struck.at - starts;
        carry(bodyOf(board.spaces[returned ? use.struck[place - 1].space : use.from]), bodyOf(board.spaces[struck.space]), (now - leaves) / (struck.at - leaves), now - struck.at, struck, returned);
    });
};

const edgeOf = (struck: Struck, from: Point, to: Point): Point => (struck.guard ? { x: to.x - wayTo(from, to).x * 42, y: to.y - wayTo(from, to).y * 36 } : to);

const drawLoot = (context: Paint, loot: string, { x, y }: Point, size: number, colour: string) => {
    if (items.includes(loot as Item)) return drawToken(context, loot as Item, { x, y }, size, colour);
    if (loot.endsWith("Treasure")) return drawProp(context, "gem", x, y, { size: 1.25 * size });
    const count = parseInt(loot, 10);
    for (let star = 0; star < count; star++) drawShape(context, "star", x + (star - (count - 1) / 2) * 23 * size, y - (star % 2) * 13 * size, 15 * size, gold);
};

const grab = (glove: "pocket" | "purse" | "thief"): Show => ({
    over: (scene) => {
        const { context, use, now, age, colour, pawnOf } = scene;
        intro(scene);
        const [struck] = use.struck;
        const [mine, theirs, since] = [pawnOf(use.slot), pawnOf(struck.slot), now - struck.at];
        if (!mine || !theirs || age < tokenFor || since > grabFor + 80) return;
        const way = wayTo(mine, theirs);
        const [from, to] = [{ x: mine.x + way.x * 14, y: mine.y - 8 + way.y * 10 }, { x: theirs.x, y: theirs.y - 10 }];
        const long = apart(from, to) - (struck.guard ? 78 : 42);
        const reach = since < 0 ? ease(part(age, 260, 610)) - 0.16 * hop(part(age, tokenFor, 300)) : 1 - smooth(part(since, 90, grabFor));
        const hand = { x: from.x + way.x * long * reach, y: from.y + way.y * long * reach };
        const bend = Math.min(60, long * 0.16) * (since < 0 ? 1 : 1 - part(since, 0, 200) * 2) * reach;
        const middle = { x: (from.x + hand.x) / 2 - way.y * bend, y: (from.y + hand.y) / 2 + way.x * bend };
        const angle = reach < 0.08 ? angleTo(from, to) : angleTo(between(middle, hand, 0.4), hand);
        const grown = Math.min(1, spring(age - tokenFor)) * (1 - part(since, grabFor - 40, grabFor + 80));
        if (grown < 0.15) return;
        const cuff: Spot = [hand.x - Math.cos(angle) * 14, hand.y - Math.sin(angle) * 14];
        const bendAt = [middle.x * 2 - (from.x + cuff[0]) / 2, middle.y * 2 - (from.y + cuff[1]) / 2];
        const arm = Array.from({ length: 13 }, (_, step): Spot => {
            const [gone, left] = [step / 12, 1 - step / 12];
            return [from.x * left ** 2 + bendAt[0] * 2 * left * gone + cuff[0] * gone ** 2, from.y * left ** 2 + bendAt[1] * 2 * left * gone + cuff[1] * gone ** 2];
        });
        if (!drawAlong(context, `item sleeve ${colour}`, arm, 10 * grown, 0.92 * grown)) for (const [tone, width] of [[dim(colour, 55), 23], [colour, 17], [pale(colour, 55), 5]] as const) line(context, tone, width * grown, arm);
        const shut = since >= 0 && !struck.guard;
        if (shut && struck.loot) drawLoot(context, struck.loot, { x: hand.x + Math.cos(angle) * 34 * grown, y: hand.y + Math.sin(angle) * 34 * grown }, 0.95 * grown, lookOf(struck.slot).colour);
        drawProp(context, `${glove}${shut ? "Fist" : "Hand"}`, hand.x, hand.y, { size: 0.95 * grown, turn: angle, tall: way.x < 0 ? -1 : 1 });
        if (shut) pieces(context, to, 66, [white, "#ffe9a8"], since, { count: 9, inner: 0.5, takes: 420 });
    },
});

const saucerOf = ({ board, turn, use, now, age }: Scene) => {
    const [first, last] = [use.struck[0], use.struck.at(-1)!];
    const [jump] = jumpsOf(turn, use);
    const spots = use.struck.map((struck) => board.spaces[struck.space]);
    const hang = (spot: Point) => ({ x: spot.x, y: spot.y - saucerUp(spot.y) });
    const edge = spots[0].x < boardWidth / 2 ? -1 : 1;
    const came = ease(part(age, 120, first.at - use.at - 40));
    const share = jump ? (now - jump.at) / jump.takes : (now - last.at) / 420;
    const left = part(share, jump ? 1.02 : 0.5, jump ? 1.42 : 1.5);
    let spot = bowed({ x: spots[0].x + edge * 780, y: hudHeight + 40 }, hang(spots[0]), came, 90 * edge);
    if (spots[1]) spot = between(spot, hang(spots[1]), smooth(part(now, first.at + 60, last.at - 20)));
    if (jump && share > 0) spot = between(hang(board.spaces[jump.from]), hang(board.spaces[jump.to]), carriedTo(share));
    return {
        left,
        x: spot.x - edge * 1100 * left ** 2,
        y: spot.y + 5 * Math.sin(now / 210) - 260 * left ** 2,
        tilt: edge * 0.4 * (1 - came) + 0.06 * Math.sin(now / 160) - edge * 0.5 * hop(left * 0.7) + (jump ? 0.22 * Math.sign(board.spaces[jump.to].x - board.spaces[jump.from].x) * hop(part(share, 0.2, 0.7)) : 0),
        beam: age < 100 ? 0 : jump ? Math.min(ease(part(share, -0.05, 0.06)), 1 - part(share, 0.97, 1.04)) : Math.min(part(now, last.at - 60, last.at), 1 - part(now, last.at + 60, last.at + 160)),
        ground: jump ? between(board.spaces[jump.from], board.spaces[jump.to], carriedTo(Math.max(0, share))) : spots.at(-1)!,
    };
};

const burstOf = ({ board, use }: Scene, struck: Struck): Point => {
    const spot = board.spaces[struck.space];
    const same = use.struck.filter((each) => each.space === struck.space && !(each.guard === null && each.slot === use.slot));
    const off = Math.max(0, same.indexOf(struck)) - (same.length - 1) / 2;
    const { x, y } = perch(spot, clamp(spot.y - hudHeight - 40, 100, 168), board.spaces[use.from].x);
    return { x: x + off * 92, y: y - Math.abs(off) * 14 };
};

export const drawBand = (context: Paint, [x, y]: Spot, to: Point, grown: number): void => {
    context.save();
    context.translate((x + to.x) / 2, (y + to.y) / 2);
    context.rotate(Math.atan2(to.y - y, to.x - x));
    context.scale(Math.max(0.05, Math.hypot(to.x - x, to.y - y) / 40), grown);
    drawStill(context, "item band", [0, 0, 50, 12], (still) => block(still, "#4a3429", -22, -4, 44, 8, 4));
    context.restore();
};

export const strikes = {
    sling: {
        over: (scene) => {
            const { context, age, use, board, from, now } = scene;
            const [first] = use.struck;
            const way = wayTo(from, bodyOf(board.spaces[first.space]));
            const fork = { x: from.x + way.x * 46 + (Math.abs(way.x) < 0.4 ? 30 : 0), y: from.y - 14 + way.y * 26 };
            intro(scene, { x: fork.x, y: fork.y - 40 });
            const grown = Math.min(1.08, spring(age - tokenFor)) * (1 - part(age, 760, 900));
            const pull = age < 440 ? 58 * ease(part(age, 230, 410)) : -16 * Math.exp((440 - age) / 70) * Math.cos((age - 440) / 26);
            const foot = fork.y + 36 * (1 - grown);
            const pouch = { x: fork.x - way.x * pull * grown, y: foot - (24 + way.y * pull) * grown };
            if (grown > 0.03 && age >= tokenFor) {
                const tips = [-1, 1].map((side): Spot => [fork.x + side * 20 * grown, foot - 26 * grown]);
                drawBand(context, tips[0], pouch, grown);
                drawProp(context, "fork", fork.x, foot, { size: grown });
                drawBand(context, tips[1], pouch, grown);
                if (age < 440) drawProp(context, "stone", pouch.x, pouch.y, { size: grown, colour: pebble });
            }
            thrown(scene, first.at - use.at - 440, (start, body, share, since, struck, returned) => {
                const to = edgeOf(struck, start, body);
                const leaves = returned ? start : { x: fork.x, y: fork.y - 24 };
                const path = (passed: number) => ({ x: mix(leaves.x, to.x, passed), y: mix(leaves.y, to.y, passed) - hop(passed) * 14 });
                if (share > 0 && share < 1) {
                    tail(context, alpha(white, 0.85), 20, trailed(path, share, 0.4));
                    drawProp(context, "stone", path(share).x, path(share).y, { size: 1.15, turn: age / 40, colour: pebble });
                }
                if (since < 0) return;
                if (!struck.guard) return knock(context, to, since);
                const [dropped, off] = [part(since, 0, 420), wayTo(leaves, to)];
                if (backAt(use, struck) === null && dropped < 1) drawProp(context, "stone", to.x - off.x * 80 * dropped, to.y - 46 * hop(dropped * 0.7) + 50 * dropped ** 2, { size: 1 - dropped ** 3, turn: now / 60, colour: pebble });
            });
        },
    },
    rocket: {
        under: (scene) => thrown(scene, 420, (start, body, _, since, struck) => {
            const { x, y } = edgeOf(struck, start, body);
            if (backAt(scene.use, struck) === null) blast(scene.context, { x, y: y + (struck.guard ? 0 : 14) }, struck.guard ? 58 : 104, since, struck.space);
        }),
        over: (scene) => {
            const { context, age, from } = scene;
            const pad = { x: from.x + sideOf(from) * 44, y: from.y - 20 };
            intro(scene, pad);
            if (age >= tokenFor && age < 230) drawProp(context, "rocket", pad.x, pad.y, { size: 0.8 * spring(age - 150) });
            puffs(context, { x: pad.x, y: pad.y + 40 }, age - 230, { count: 8, far: 62, size: 17, takes: 560 });
            thrown(scene, 420, (start, body, share, since, struck, returned) => {
                const to = edgeOf(struck, start, body);
                if (age >= 230 && share > 0) flown(context, (passed) => curved(returned ? start : pad, to, passed), returned ? smooth(clamp(share, 0, 1)) + Math.max(0, share - 1) : clamp(share, 0, 1) ** 1.5 + Math.max(0, share - 1));
                if (!struck.guard) pieces(context, to, 120, fires, since, { count: 14, size: 0.08, seed: struck.space });
            });
        },
    },
    bomb: {
        under: ({ context, use, age, from }) => {
            const [spot, since] = [{ x: from.x + sideOf(from) * 46, y: from.y + 8 }, age - (use.lands - use.at)];
            wave(context, spot, 430, "#fff3c4", since / 300, 22);
            wave(context, spot, 430, "#ff9a3c", (since - 50) / 330, 12);
            blast(context, spot, 150, since, use.from);
        },
        over: (scene) => {
            const { context, use, age, from } = scene;
            const [spot, land] = [{ x: from.x + sideOf(from) * 46, y: from.y - 4 }, use.lands - use.at];
            intro(scene, { x: spot.x, y: spot.y - 30 });
            pieces(context, spot, 170, fires, age - land, { count: 16, size: 0.075, seed: use.from });
            thrown(scene, 0, (start, to, share, since, _, returned) => {
                if (!returned) return;
                const path = (passed: number) => bowed(start, to, passed, 40);
                if (share > 0 && share < 1) {
                    tail(context, fires[1], 34, trailed(path, share, 0.5));
                    drawProp(context, "fire", path(share).x, path(share).y, { size: 0.95 });
                }
                knock(context, to, since, 96, fires[1]);
            });
            if (age < tokenFor || age >= land) return;
            const swell = part(age, 460, land);
            const grown = Math.min(1.1, spring(age - tokenFor)) * (1 + 0.34 * swell ** 2);
            shade(context, spot.x + 4, spot.y + 28, 26, 10, 0, 0.45);
            const hot = age > 430 && Math.floor((age - 430) / (swell < 0.6 ? 80 : 45)) % 2 === 0;
            const [x, y] = [spot.x, spot.y - hop((age - 200) / 150) * 30 - hop((age - 350) / 140) * 20 - 14 * swell];
            drawProp(context, hot ? "bombHot" : "bomb", x, y, { size: grown, wide: 1 + 0.1 * Math.sin(age / 24) * (1 - swell), turn: 0.1 * Math.sin(age / 60) });
            const burnt = part(age, 200, land);
            const fuse = { x: x + mix(28, 15, burnt) * grown, y: y - mix(41, 32, burnt) * grown };
            drawProp(context, "glint", fuse.x, fuse.y, { size: 0.8 + 0.25 * Math.sin(age / 17), turn: age / 70, colour: "#ff9a3c" });
            pieces(context, fuse, 34, ["#ffb52e", "#fff3c4"], (age * 1.6) % 260, { count: 5, takes: 240, size: 0.09 });
        },
    },
    storm: {
        under: ({ context, board, use, age, now }) => {
            const last = Math.max(...use.struck.map((each) => each.at)) - use.at;
            const dark = ease(part(age, 150, 560)) * (1 - part(age, last + 200, last + 640));
            if (dark <= 0) return;
            context.fillStyle = `rgba(13, 16, 40, ${0.62 * dark})`;
            context.fillRect(-20, hudHeight - 20, boardWidth + 40, boardHeight);
            const flashed = age < use.lands - use.at ? 0 : 1 - part(age, use.lands - use.at, use.lands - use.at + 150);
            noteDark(context, 1 - 0.62 * dark + 0.32 * flashed);
            if (flashed > 0) {
                context.fillStyle = `rgba(206, 214, 255, ${0.32 * flashed})`;
                context.fillRect(-20, hudHeight - 20, boardWidth + 40, boardHeight);
            }
            for (const [place, struck] of use.struck.entries()) {
                const spot = bodyOf(board.spaces[struck.space]);
                const returned = place > 0 && use.struck[place - 1].guard === "mirror" && struck.slot === use.slot;
                lightUp(context, [spot.x, spot.y - 40, 90], 600, "#c4b4ff", (5 / use.struck.length ** 0.3) * part(now, struck.at, struck.at + 30) * dark ** 2);
                bolt(context, returned ? bodyOf(board.spaces[use.struck[place - 1].space]) : { x: clamp(spot.x + (steady(struck.space) - 0.5) * 130, 30, boardWidth - 30), y: hudHeight + 34 }, spot, now - struck.at, struck.space);
            }
            for (let cloud = 0; cloud < 10; cloud++) {
                const luck = steady(cloud + 17);
                const [home, side] = [80 + cloud * 195 + 50 * (luck - 0.5), cloud < 5 ? -1 : 1];
                const [wide, tall] = [[1, 1], [-1.24, 0.86], [0.86, 1.16]][cloud % 3];
                const away = 1 - ease(part(age, 140 + luck * 90, 540 + luck * 80));
                drawProp(context, "cloud", home + side * 900 * away, hudHeight + 14 + luck * 26 - 190 * part(age, last + 180, last + 640) ** 2, { size: 1 + 0.25 * luck, wide, tall });
            }
        },
        over: (scene) => {
            const { context, board, use, now } = scene;
            intro(scene);
            for (const struck of use.struck) if (!struck.guard) pieces(context, bodyOf(board.spaces[struck.space]), 84, ["#ffe46b", white, "#b9a4ff"], now - struck.at, { count: 11, takes: 460, seed: struck.space });
        },
    },
    bowl: {
        under: (scene) => {
            const { context, board, use, now, age, colour } = scene;
            const road = [use.from, ...use.way!].map((space) => board.spaces[space]);
            const ends = road.length - 1;
            const along = (passed: number): Point => {
                const step = clamp(passed, 0, ends - 0.001);
                return between(road[Math.floor(step)], road[Math.floor(step) + 1], step % 1);
            };
            const stopped = use.struck.find((each) => each.guard);
            const back = stopped ? backAt(use, stopped) : null;
            const reach = stopped ? ends - 0.4 : ends;
            const rolled = ((now - use.lands) / ballEvery) * (reach / ends);
            const over = rolled - reach;
            if (stopped && back === null && over > 0) return pieces(context, bodyOf(along(reach)), 92, [colour, dim(colour), pale(colour)], now - stopped.at, { count: 14, size: 0.12 });
            const at = back !== null && over > 0 ? reach * (1 - part(now, stopped!.at, back)) : Math.min(rolled, reach);
            const [spot, ahead] = [along(at), along(Math.max(0, at) + 0.05)];
            const heading = apart(spot, ahead) > 0.5 ? angleTo(spot, ahead) : angleTo(along(ends - 0.1), road[ends]);
            const away = back === null ? part(over, 0, 1.6) : part(now, back, back + 160);
            if (age < tokenFor || away >= 1) return;
            const off = stopped ? 0 : 78 * ease(away);
            const [x, y] = [spot.x + Math.cos(heading) * off, spot.y - 8 + Math.sin(heading) * off];
            const size = Math.min(1.1, spring(age - tokenFor)) * (1 - away ** 2);
            if (rolled > 0.2) tail(context, alpha(colour, 0.6), 40 * size, trailed((passed) => ({ x: along(passed).x, y: along(passed).y + 2 }), at, back !== null && over > 0 ? -1.3 : 1.5));
            if (size < 0.05) return;
            shade(context, x + 5, y + 24, 28 * size, 11 * size, 0, 0.5);
            context.save();
            context.translate(x, y);
            context.scale(size, size);
            drawBall(context, 0, 0, colour, (at * 118 + off) / 27, heading);
            context.restore();
            if (away > 0.5) puffs(context, { x, y: y + 16 }, (away - 0.5) * 300);
        },
        over: (scene) => {
            const { context, board, use, now, from } = scene;
            intro(scene, { x: from.x, y: from.y - 40 });
            for (const struck of use.struck) if (!struck.guard) knock(context, bodyOf(board.spaces[struck.space]), now - struck.at, 90, white, struck.space);
        },
    },
    fireworks: {
        over: (scene) => {
            const { context, from, now, use } = scene;
            intro(scene);
            thrown(scene, 440, (_, to, share, since, struck, returned) => {
                const tone = rockets[use.struck.filter((each) => each.at < struck.at).length % rockets.length];
                const place = use.struck.indexOf(struck);
                const [burst, leaves] = [burstOf(scene, struck), returned ? burstOf(scene, use.struck[place - 1]) : { x: from.x, y: from.y - 40 }];
                const path = (passed: number) => {
                    const { x, y } = curved(leaves, burst, passed);
                    const [off, way] = [Math.sin(passed * 21) * 16 * hop(passed), wayTo(leaves, burst)];
                    return { x: x - way.y * off, y: y + way.x * off };
                };
                if (share > 0 && share < 1.5) {
                    const passed = Math.min(1, share);
                    tail(context, alpha(tone, 0.85), 15 * (1 - part(share, 1, 1.4)), trailed(path, passed, 0.35, 12));
                    if (share < 1) {
                        const angle = angleTo(path(passed), path(Math.min(1, passed + 0.02))) + Math.PI / 2;
                        drawFlame(context, path(passed).x - Math.sin(angle) * 12, path(passed).y + Math.cos(angle) * 12, angle, now, 0.55);
                        drawProp(context, "stick", path(passed).x, path(passed).y, { size: 0.9, turn: angle, colour: tone });
                    }
                }
                if (since < 0 || since >= 1000) return;
                const opened = ease(since / 380);
                drawGlow(context, burst.x, burst.y, 150 * (0.4 + 0.6 * opened) * (1 - part(since, 120, 640)), tone);
                lightUp(context, [burst.x, burst.y, 120], 460, tone, 4.5 * Math.min(1, since / 60) * (1 - part(since, 120, 640)));
                for (let ray = 0; ray < 20; ray++) {
                    const [angle, luck] = [(ray / 20) * around + 0.1, steady(ray + struck.space)];
                    const far = (70 + 46 * (ray % 2) + 16 * luck) * opened;
                    const left = 1 - part(since, 240, 600 + 120 * luck);
                    if (left <= 0) continue;
                    const at = (share: number, sunk: number) => ({ x: burst.x + Math.cos(angle) * far * share, y: burst.y + Math.sin(angle) * far * share + 44 * (since / 700) ** 2 * sunk });
                    tail(context, ray % 2 ? tone : pale(tone, 55), 11 * left, [0.3, 0.55, 0.8, 1].map((share) => at(mix(share, 1, 0.55 * part(since, 120, 520)), share)));
                    disc(context, white, at(1, 1).x, at(1, 1).y, 5.5 * left);
                }
                if (since < 90) drawProp(context, "glint", burst.x, burst.y, { size: 4 - since / 40, turn: 0.4, colour: white });
                for (let spark = 0; spark < 9; spark++) {
                    const luck = steady(spark + struck.space * 3);
                    const fell = part(since, 90 + luck * 160, 460 + luck * 380);
                    if (fell > 0 && fell < 1) drawProp(context, "glint", mix(burst.x, to.x, fell) + (luck - 0.5) * 104 + Math.sin(fell * 6 + spark) * 5, mix(burst.y, to.y, fell ** 1.6), { size: 0.62 * (1 - fell * 0.6), turn: fell * 4 + spark, colour: tone });
                }
            });
        },
    },
    slow: {
        under: (scene) => thrown(scene, 450, (_, { x, y }, __, since, struck) => {
            if (!struck.guard) for (const late of [0, 90, 180]) wave(scene.context, { x, y: y + 12 }, 84, ice, (since - late) / 420, 9);
        }),
        over: (scene) => {
            const { context, age, use, from } = scene;
            intro(scene);
            thrown(scene, 450, (start, to, share, since, struck, returned) => {
                const over = perch({ x: to.x, y: to.y + 12 }, 92, start.x);
                const leaves = returned ? perch({ x: start.x, y: start.y + 12 }, 92) : perch(from);
                const [moved, settled] = [smooth(part(share, 0, returned ? 0.7 : 0.45)), smooth(part(since, 0, settleFor))];
                if (share <= 0 || age < tokenFor || (struck.guard && since > 0 && backAt(use, struck) !== null) || settled >= 1) return;
                const { x, y } = since < 0 ? bowed(leaves, over, moved, -50 * sideOf(to)) : struck.guard ? over : between(over, { x: to.x + 34, y: to.y - 28 }, settled);
                const turned = Math.PI * Math.min(1.06, spring((share - 0.48) * 450, 0.6, 22));
                drawProp(context, "glass", x, y - 30 * hop(moved), { size: mix(1.05, struck.guard ? 0 : 0.42, settled) * Math.min(1, spring(age - tokenFor)), turn: struck.guard && since > 0 ? turned + since / 60 : turned });
            });
        },
    },
    pocket: grab("pocket"),
    purse: grab("purse"),
    thief: grab("thief"),
    whistle: {
        over: (scene) => {
            const { context, use, age, from, pawnOf } = scene;
            const [me, side] = [pawnOf(use.slot) ?? from, sideOf(from)];
            intro(scene, { x: from.x + side * 44, y: from.y - 34 });
            const grown = Math.min(1.1, spring(age - tokenFor)) * (1 - part(age, 700, 830));
            if (age < tokenFor || grown <= 0.03) return;
            const spot = { x: me.x + side * 42, y: me.y - 26 };
            const blown = part(age, 250, 330) - part(age, 560, 640);
            for (let sound = 0; sound < 4; sound++) {
                const share = part(age, 250 + sound * 85, 610 + sound * 85);
                if (share <= 0 || share >= 1) continue;
                const reach = 26 + 118 * ease(share);
                for (const facing of [0, Math.PI]) line(context, alpha(white, 1 - share), 8 * (1 - share) + 1.5, Array.from({ length: 9 }, (_, step): Spot => [spot.x + Math.cos(facing - 0.62 + step * 0.155) * reach, spot.y + Math.sin(facing - 0.62 + step * 0.155) * reach]));
            }
            drawProp(context, "pipe", spot.x, spot.y, { size: 0.86 * grown * (1 + 0.14 * blown), wide: side, turn: -0.2 * side + 0.06 * Math.sin(age / 22) * blown });
        },
    },
    ufo: {
        under: (scene) => {
            const { context } = scene;
            const { x, y, beam, ground } = saucerOf(scene);
            if (beam <= 0.02) return;
            const light = context.createLinearGradient(0, y, 0, ground.y + 16);
            light.addColorStop(0, "rgba(190, 255, 244, 0.9)");
            light.addColorStop(1, "rgba(120, 240, 255, 0.4)");
            context.fillStyle = light;
            lightUp(context, [ground.x, ground.y, 90], 380, "#8ff0ff", 6 * beam);
            context.beginPath();
            context.moveTo(x - 24 * beam, y + 20);
            context.lineTo(x + 24 * beam, y + 20);
            context.lineTo(ground.x + 50 * beam, ground.y + 10);
            context.ellipse(ground.x, ground.y + 10, 50 * beam, 19 * beam, 0, 0, Math.PI);
            context.fill();
        },
        over: (scene) => {
            const { context, now, age } = scene;
            intro(scene);
            const { x, y, beam, ground, left, tilt } = saucerOf(scene);
            if (left >= 1 || age < 100) return;
            if (beam > 0.02) for (let hoop = 0; hoop < 3; hoop++) {
                const down = (now / 480 + hoop / 3) % 1;
                ring(context, alpha(white, 0.8 * hop(down) * beam), 3, mix(ground.x, x, down), mix(ground.y + 10, y + 20, down), mix(50, 24, down) * beam, mix(18, 8, down) * beam);
            }
            context.save();
            context.translate(x, y);
            context.rotate(tilt);
            context.scale(1 - 0.5 * left, 1 - 0.5 * left);
            drawProp(context, "saucer", 0, 0, { size: 0.92 });
            for (let lamp = 0; lamp < 6; lamp++) {
                const angle = (lamp / 6) * around + now / 300;
                if (Math.sin(angle) > -0.2) disc(context, lamp % 2 ? gold : "#ff6f91", Math.cos(angle) * 63, 8 + Math.sin(angle) * 11, 5.5, 4.5);
            }
            context.restore();
        },
    },
} satisfies { [item in Item]?: Show };

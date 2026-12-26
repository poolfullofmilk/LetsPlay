import type { Point } from "../Contract.ts";
import { apart, mix, smooth } from "../Geometry.ts";
import { drawShape, lookOf } from "../Players.ts";
import { line, ring, shape } from "../Scenery.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { alpha, drawGlow, ease } from "../Theme.ts";
import { steady } from "../Toon.ts";
import { blast, drawGuard, drawPane, drawTarget, fires, ice, intro, knock, pieces, puffs, tail } from "./Bursts.ts";
import type { Scene } from "./Bursts.ts";
import type { Pawn } from "./Draw.ts";
import type { Board } from "./Map.ts";
import { angleTo, around, between, hop, lastsUntil, laysFor, magnetAt, part, perch, pullFor, settleFor, sideOf, spring, takesOf, tokenFor, wayTo } from "./Motions.ts";
import type { Laid, Move } from "./Motions.ts";
import { drawProp, drawTrap, gold, white } from "./Props.ts";
import { landingOf, passedAt, trailSteps } from "./Turn.ts";
import type { Item, Treasure, Turn } from "./Turn.ts";

const laidAt = ({ x, y }: Point): Point => ({ x, y: y + 6 });
const slideFor = 70;

const drawThing = (context: Paint, item: Laid, { x, y }: Point, colour: string, now: number, { size = 1, turn = 0, shut = 0, half = 0 } = {}) => {
    if (size < 0.04) return;
    if (item !== "trap") return drawProp(context, item === "banana" ? "peel" : Math.floor(now / 520) % 2 ? "mineOff" : "mineOn", x, y, { size: size * (item === "banana" ? 0.86 : 1), turn });
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.scale(size, size);
    drawTrap(context, 0, 0, colour, shut, half);
    context.restore();
};

export const drawLaid = (context: Paint, board: Board, treasure: Treasure, now: number): void => {
    for (const [item, laid] of [["trap", treasure.traps], ["mine", treasure.mines], ["banana", treasure.bananas]] as const) {
        for (const [space, owner] of Object.entries(laid)) {
            if (owner === undefined) continue;
            const spot = laidAt(board.spaces[Number(space)]);
            const lies = now - (treasure.turn?.uses.findLast((use) => use.item === item && use.from === Number(space))?.at ?? -Infinity) - laysFor;
            const { colour } = lookOf(owner);
            const wide = 31 * Math.min(1.1, spring(lies + 40, 0.6, 30));
            ring(context, "rgba(0, 0, 0, 0.4)", 7, spot.x, spot.y + 2, wide, wide * 0.52);
            ring(context, colour, 4, spot.x, spot.y + 1, wide, wide * 0.52);
            drawThing(context, item, spot, colour, now, { shut: item === "trap" ? Math.max(0, 1 - Math.min(1.08, spring(lies, 0.45, 40))) : 0 });
        }
    }
};

export const drawLaying = (scene: Scene, item: Laid, under: boolean): void => {
    const { context, age, from, colour, now } = scene;
    if (!under) intro(scene);
    if (age < tokenFor || age >= laysFor || under !== age >= laysFor - slideFor) return;
    const [start, end] = [perch(from), laidAt(from)];
    const share = part(age, tokenFor, laysFor - slideFor);
    const beside = { x: end.x + (item === "banana" ? -52 : 50) * sideOf(from), y: end.y + 8 };
    const spot = under ? between(beside, end, smooth(part(age, laysFor - slideFor, laysFor))) : { x: mix(start.x, beside.x, share), y: mix(start.y, beside.y, share ** 2) - (item === "banana" ? 44 : 12) * hop(share) };
    drawThing(context, item, spot, colour, now, { size: Math.min(1, 0.4 + share), turn: item === "banana" ? share * around : (1 - share) * -0.5, shut: 1 });
    if (under) puffs(context, { x: beside.x, y: beside.y + 8 }, age - laysFor + slideFor, { far: 34, size: 9, takes: 300 });
};

export const drawSprung = (context: Paint, board: Board, move: Move, now: number, under: boolean): void => {
    const item = move.found;
    if (item !== "trap" && item !== "mine" && item !== "banana") return;
    const age = now - landingOf(move);
    if (age < 0 || age >= 1100) return;
    const space = board.spaces[move.path.at(-1)!];
    const spot = laidAt(space);
    const away = wayTo(board.spaces[move.path.at(-2) ?? move.from], space);
    const { colour } = lookOf(move.owner!);
    if (item === "mine") {
        if (under) blast(context, spot, move.blocked ? 84 : 122, age, move.path.at(-1));
        else pieces(context, spot, 130, [...fires, "#4b5872"], age, { count: 15, size: 0.075 });
    }
    if (item === "trap" && !(under && move.blocked)) {
        const gone = part(age, 620, 900);
        const [off, up] = move.blocked ? [-90 * ease(age / 620), 60 * hop(age / 560)] : [0, 0];
        drawThing(context, "trap", { x: spot.x + (away.x || 1) * off, y: spot.y + 5 - up }, colour, now, { shut: (move.blocked ? 1 : 0.58) * Math.min(1.1, spring(age + 20, 0.5, 60)), size: 1 - gone ** 2, turn: 0.4 * gone + (move.blocked ? age / 200 : 0), half: move.blocked ? 0 : under ? -1 : 1 });
        if (!under && age < 200) knock(context, { x: spot.x, y: spot.y - 8 }, age, 60, white);
    }
    if (!under && item === "banana") {
        const share = part(age, 0, 720);
        if (share < 1) drawThing(context, "banana", { x: spot.x - away.x * 190 * share - (Math.abs(away.x) < 0.3 ? 120 * share : 0), y: spot.y - 150 * hop(share * 0.86) + 30 * share }, colour, now, { turn: -share * 11, size: (1 + 0.35 * hop(share)) * (1 - part(share, 0.72, 1)) });
        puffs(context, { x: spot.x, y: spot.y + 8 }, age, { far: 56, size: 13 });
    }
    if (!under && move.blocked) drawGuard(context, space, "shield", age, { x: 0, y: -1 });
};

const drawBoots = (context: Paint, pawn: Pawn, age: number, left: number, heading: Point | null, now: number) => {
    const on = spring(age - tokenFor, 0.55, 30);
    const side = heading && heading.x < -0.15 ? -1 : 1;
    if (heading) for (let streak = 0; streak < 5; streak++) {
        const [luck, run] = [steady(streak + 2), (now / 190 + streak * 0.37) % 1];
        const [up, off] = [-34 + streak * 13, 20 + run * 34];
        const [x, y] = [pawn.x - heading.x * off, pawn.y - pawn.lift * 0.6 + up * Math.abs(heading.x) - heading.y * off + 4];
        const [cross, long] = [up * Math.abs(heading.y), 44 + 36 * luck];
        tail(context, alpha(white, 0.95 * hop(run)), 11, [0, 0.5, 1].map((share) => ({ x: x + cross - heading.x * long * (1 - share), y: y - heading.y * long * (1 - share) })));
    }
    for (const foot of [-1, 1]) drawProp(context, "boot", pawn.x + foot * (15 + 74 * (1 - on)) + 2 * side, pawn.y + 15 - pawn.lift - (heading ? 7 * Math.max(0, Math.sin(now / 45 + foot)) : 0), { size: 0.62 * Math.min(1, on) * left, wide: side });
    if (age < tokenFor + 260) puffs(context, { x: pawn.x, y: pawn.y + 16 }, age - tokenFor - 40, { far: 40, size: 9, takes: 260 });
};

const drawRace = (context: Paint, pawn: Pawn, age: number, leaving: number, now: number, under: boolean) => {
    if (age < tokenFor - 40) return;
    const racing = 1 - part(age, 760, 960);
    const reach = mix(20, 42 + 6 * racing, Math.min(1, spring(age - tokenFor + 60))) + 60 * ease(leaving);
    const head = now / 900 + around * 1.6 * ease(part(age, tokenFor - 60, 900));
    const [x, y] = [pawn.x, pawn.y + 4];
    const at = (angle: number, more = 0): Spot => [x + Math.cos(angle) * (reach + more), y + Math.sin(angle) * (reach + more) * 0.5];
    context.save();
    context.globalAlpha *= (0.6 + 0.4 * racing) * (1 - leaving);
    for (const [tone, more] of [["rgba(20, 30, 70, 0.75)", 5], [white, 0]] as const) for (const turn of [0, Math.PI]) {
        const tip = head + turn;
        const angles = Array.from({ length: 15 }, (_, link) => tip - 2.3 + link * 0.15).filter((angle) => Math.sin(angle) < 0.06 === under || Math.sin(angle) < -0.06 === under);
        const [from, to] = [angles[0], angles.at(-1)!];
        if (angles.length) tail(context, tone, mix(3, 5 + 5 * racing, (to - tip + 2.3) / 2.1) + more, angles.map((angle) => ({ x: at(angle)[0], y: at(angle)[1] })), (from - tip + 2.4) / (to - tip + 2.4));
        if (Math.sin(tip) < 0 === under) shape(context, tone, [at(tip + 0.3 + more * 0.01), at(tip - 0.28, 15 + more), at(tip - 0.28, -15 - more)], 5);
    }
    context.restore();
};

const drawMagnet = (context: Paint, me: Pawn, age: number, left: number, pulled: { gem: Point; share: number } | null, now: number) => {
    const over = magnetAt({ x: me.x, y: me.y - me.lift * 0.4 });
    const spot = { x: over.x, y: over.y + 4 * Math.sin(now / 280) };
    const drags = pulled !== null && pulled.share < 1;
    if (drags) for (let field = 0; field < 4; field++) {
        const share = 1 - ((now / 260 + field / 4) % 1);
        const at = between({ x: spot.x, y: spot.y + 30 }, pulled.gem, share);
        const way = wayTo(spot, pulled.gem);
        const wide = 12 + 26 * share;
        for (const [tone, width] of [["#d92c42", 8], [white, 3.5]] as const) line(context, alpha(tone, hop(share)), width, [[at.x - way.y * wide, at.y + way.x * wide], [at.x + way.x * wide * 0.7, at.y + way.y * wide * 0.7], [at.x + way.y * wide, at.y - way.x * wide]]);
    }
    else for (const side of [-1, 1]) for (let field = 0; field < 2; field++) {
        const share = (now / 900 + field / 2) % 1;
        line(context, alpha("#ff8a96", 0.8 * hop(share) * left), 4, [[spot.x + side * 17, spot.y + 30 + share * 6], [spot.x + side * (22 + 18 * share), spot.y + 38 + share * 10], [spot.x + side * (20 + 20 * share), spot.y + 48 + share * 16]]);
    }
    drawProp(context, "magnet", spot.x, spot.y, { size: 0.86 * Math.min(1.06, spring(age - tokenFor)) * left, turn: (drags ? angleTo(spot, pulled.gem) - Math.PI / 2 : 0) * 0.7 + 0.08 * Math.sin(now / 330) });
};

const headingOf = (board: Board, moves: readonly Move[], slot: number, now: number): Point | null => {
    const move = moves.find((each) => each.slot === slot && now >= each.at + each.ride && now < landingOf(each));
    const step = move?.path.findIndex((space) => now < passedAt(move, space)) ?? -1;
    return !move || step < 0 ? null : wayTo(board.spaces[step ? move.path[step - 1] : move.from], board.spaces[move.path[step]]);
};

const drawStarSteps = ({ context, board, use, now }: Scene, moves: readonly Move[]) => {
    for (const move of moves) {
        move.path.forEach((space, step) => {
            const [age, spot] = [now - passedAt(move, space), board.spaces[space]];
            if (!move.stars || age < 0 || age >= 800) return;
            for (let bit = 0; bit < 4; bit++) drawProp(context, "glint", spot.x + (steady(space + bit) - 0.5) * 54, spot.y + 12 + (steady(space + bit + 9) - 0.5) * 22 - age * 0.012, { size: 0.6 * (1 - age / 800), turn: age / 300 + bit, colour: gold });
            if (step % trailSteps === (move.stars * trailSteps > move.path.length ? 0 : 1)) pieces(context, { x: spot.x, y: spot.y - 6 }, 76, [gold, white], age, { count: 10, takes: 560, seed: use.from });
        });
    }
};

const drawStarRing = (context: Paint, pawn: Pawn, age: number, left: number, now: number, under: boolean) => {
    const grown = Math.min(1.1, spring(age - tokenFor)) * left;
    for (let star = 0; star < 5; star++) {
        const angle = (star / 5) * around + now / 800;
        if (Math.sin(angle) < 0 === under) drawShape(context, "star", pawn.x + Math.cos(angle) * 42 * grown, pawn.y + 5 - pawn.lift + Math.sin(angle) * 17 * grown, (8.5 + 2 * Math.sin(angle)) * grown, gold);
    }
};

const pullOf = (board: Board, moves: readonly Move[], now: number) => {
    for (const move of moves) {
        const take = move.took.find((each) => !move.path.includes(each.gem));
        if (!take || now < take.at) continue;
        const share = part(now, take.at, take.at + pullFor);
        return { gem: between(board.spaces[take.gem], board.spaces[move.path.at(-1)!], share ** 2), share };
    }
    return null;
};

const lasting: readonly Item[] = ["boots", "again", "stars", "gold", "magnet"];

export const drawLasting = (scene: Scene, under: boolean): void => {
    const { context, board, turn, use, now, age, pawnOf } = scene;
    const me = lasting.includes(use.item) ? pawnOf(use.slot) : undefined;
    if (!me) return;
    const { go } = turn;
    const ends = use.item !== "again" ? lastsUntil(turn, use) + (use.item === "magnet" ? pullFor : 0) : go?.slot !== use.slot ? use.at : go.startedAt > use.at ? go.startedAt : Infinity;
    const left = now < ends ? 1 : 1 - part(now, ends, ends + 200);
    const moves = turn.moves.filter((move) => move.slot === use.slot && move.at >= use.at && move.at < ends);
    if (use.item === "stars" && under) drawStarSteps(scene, moves);
    if (use.item === "gold" && under) for (const take of takesOf(moves)) pieces(context, { x: board.spaces[take.lies].x, y: board.spaces[take.lies].y - 8 }, 110, [gold, white, "#ffe27a"], now - take.at, { count: 14, size: 0.09 });
    if (left <= 0) return;
    if (use.item === "again") return drawRace(context, me, age, 1 - left, now, under);
    if (age < tokenFor) return;
    if (use.item === "stars") return drawStarRing(context, me, age, left, now, under);
    if (under) {
        if (use.item === "gold") drawGlow(context, me.x, me.y - 6 - me.lift, (70 + 8 * Math.sin(now / 210)) * left * Math.min(1, spring(age - tokenFor)), "#ffcf3d");
        return;
    }
    if (use.item === "boots") return drawBoots(context, me, age, left, headingOf(board, turn.moves, use.slot, now), now);
    if (use.item === "magnet") return drawMagnet(context, me, age, left, pullOf(board, moves, now), now);
    pieces(context, { x: me.x, y: me.y - 12 }, 84, ["#ffe27a", white, gold], age - tokenFor, { count: 12, takes: 480, inner: 0.4 });
    for (let mote = 0; mote < 5; mote++) {
        const [angle, share] = [mote * 2.5 + now / 500, (now / 1100 + mote / 5) % 1];
        drawProp(context, "glint", me.x + Math.cos(angle) * 34, me.y + 14 - me.lift - 62 * share + Math.sin(angle) * 8, { size: 0.62 * hop(share) * left, turn: now / 400 + mote, colour: "#ffe27a" });
    }
};

export const tintOf = (treasure: Treasure, slot: number, now: number): [colour: string, strength: number] | null => {
    const { uses = [] } = treasure.turn ?? {};
    const struck = uses.flatMap((use) => (use.item === "storm" ? use.struck.filter((each) => each.slot === slot && !each.guard) : [])).find((each) => now >= each.at && now < each.at + 150);
    if (struck) return [white, 1 - (now - struck.at) / 220];
    if (treasure.slowed.includes(slot)) return ["#4aa3ff", 0.38];
    const golden = uses.find((use) => use.item === "gold" && use.slot === slot && now >= use.at + tokenFor && now < lastsUntil(treasure.turn!, use));
    return golden ? ["#ffd428", 0.7 + 0.16 * Math.sin(now / 170)] : null;
};

const paneAt = (turn: Turn | null, slot: number, now: number) => {
    const age = now - (turn?.uses.findLast((use) => use.item === "mirror" && use.slot === slot)?.at ?? -Infinity) - tokenFor;
    return { angle: slot + now / 460 - around * 1.5 * (1 - ease(age / 700)), grown: spring(age, 0.6, 24), shine: 1 - Math.abs(age - 560) / 130 };
};

export const drawHeld = (context: Paint, treasure: Treasure, pawns: readonly Pawn[], now: number, under: boolean): void => {
    const turn = treasure.turn;
    for (const pawn of pawns) {
        const [x, y] = [pawn.x, pawn.y - 14 - pawn.lift];
        context.save();
        context.globalAlpha *= pawn.alpha;
        if (treasure.mirrors.includes(pawn.slot)) {
            const { angle, grown, shine } = paneAt(turn, pawn.slot, now);
            if (Math.sin(angle) < 0 === under && grown > 0.05) {
                context.save();
                context.translate(x, y + 24);
                context.scale(grown, grown);
                drawPane(context, 0, -24, angle, Math.max(shine, 0.9 * Math.sin(angle) ** 21 - 0.3));
                context.restore();
            }
        }
        if (treasure.slowed.includes(pawn.slot)) {
            if (under) {
                context.setLineDash([12, 11]);
                context.lineDashOffset = now / 60;
                ring(context, ice, 5, pawn.x, pawn.y + 12, 40, 19);
                context.setLineDash([]);
            } else if (now >= settleFor + (turn?.uses.findLast((use) => use.item === "slow")?.struck.findLast((each) => each.slot === pawn.slot)?.at ?? 0)) drawProp(context, "glass", x + 34, y - 26, { size: 0.42, turn: Math.floor(now / 1500) * Math.PI + Math.PI * smooth(part(now % 1500, 1150, 1500)) });
        }
        if (!under && treasure.shields.includes(pawn.slot)) {
            const raised = turn?.uses.findLast((use) => use.item === "shield" && use.slot === pawn.slot)?.at;
            const grown = raised === undefined ? 1 : spring(now - raised - tokenFor, 0.45, 17);
            const sway = 0.03 * Math.sin(now / 330 + pawn.slot);
            drawProp(context, "bubble", x, y + 36 - 36 * grown, { size: 0.9 * grown, wide: 1 + sway, tall: 1 - sway });
        }
        context.restore();
    }
};

export const drawHunted = (context: Paint, treasure: Treasure, { slot, under }: Pawn, now: number): void => {
    const called = treasure.whistled === slot ? treasure.turn?.uses.findLast((use) => use.item === "whistle")?.struck.findLast((each) => each.slot === slot)?.at : undefined;
    const closing = called === undefined ? 1 : ease(part(now, called, called + 260));
    drawTarget(context, under.x, under.y + 12, 40 + 120 * (1 - closing) + (treasure.whistled === slot ? 5 * Math.sin(now / 130) : 0), now / 900 + 3 * (1 - closing));
};

export const drawWoken = (context: Paint, { x, y }: Point, turn: Turn | null, now: number): number => {
    const age = now - (turn?.uses.findLast((use) => use.item === "whistle")?.struck.at(-1)?.at ?? -Infinity);
    const [lift, out] = [30 * hop(age / 300), ease(part(age, 0, 220))];
    if (age >= 0 && age < 420) for (const angle of [-0.55, 0, 0.55]) line(context, alpha(white, 1 - part(age, 200, 420)), 6, [28 + 22 * out, 34 + 38 * out].map((far): Spot => [x + Math.sin(angle) * far, y - lift - 12 - Math.cos(angle) * far]));
    return lift;
};

export const joltOf = (turn: Turn | null, now: number): Point => {
    const age = now - (turn?.uses.findLast((use) => use.item === "quake")?.at ?? -Infinity) - tokenFor;
    if (age < 0 || age >= 800) return { x: 0, y: 0 };
    const power = 12 * Math.exp(-age / 260) * (1 - part(age, 600, 800));
    return { x: Math.sin(age / 31) * power * 0.55, y: Math.cos(age / 27) * power };
};

export const gemAt = (board: Board, turn: Turn | null, gem: number, now: number): Point & { up: number; falls: boolean } => {
    const spot = board.spaces[gem];
    const { uses = [], moves = [] } = turn ?? {};
    for (const use of uses) {
        const age = now - use.at;
        if (use.item === "quake" && age >= tokenFor && age < 2700) {
            const shift = use.gems!.find((each) => (now < use.lands ? each.from : each.to) === gem);
            if (!shift || shift.from === null) continue;
            const landed = now - use.lands;
            if (landed >= 0) return { ...spot, up: hop(landed / 220) * 20 + hop((landed - 220) / 140) * 6, falls: false };
            const to = board.spaces[shift.to];
            const share = smooth(part(age, 440 + use.gems!.indexOf(shift) * 12, 900));
            return { ...between(spot, to, share), up: hop((age - tokenFor) / 230) * 34 + hop(share) * (90 + Math.min(110, apart(spot, to) * 0.18)), falls: false };
        }
        const far = apart(spot, board.spaces[use.from]);
        const tossed = use.item === "bomb" && far < 430 ? now - use.lands - far / 1.9 : -1;
        if (tossed >= 0 && tossed < 260) return { ...spot, up: hop(tossed / 260) * 30, falls: true };
        if (use.item !== "magnet") continue;
        const move = moves.find((each) => each.slot === use.slot && each.at >= use.at && !each.path.includes(gem) && each.took.some((take) => take.gem === gem));
        const pulled = move ? now - move.took.find((take) => take.gem === gem)!.at : -1;
        if (move && pulled >= 0) return { ...between(spot, board.spaces[move.path.at(-1)!], part(pulled, 0, pullFor) ** 2), up: 5 * Math.abs(Math.sin(pulled / 60)), falls: false };
    }
    return { ...spot, up: 0, falls: true };
};

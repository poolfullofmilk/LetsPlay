import type { DrawPage, Point } from "../Contract.ts";
import { clamp, smooth } from "../Geometry.ts";
import { drawIcon } from "../Icons.ts";
import { drawMarker, drawShape, lookOf } from "../Players.ts";
import { alphas, castShadows, colours, depths, drawGem, drawGlow, drawLayer, drawShadowOf, drawWord, ease, fadeFor, glideOf, hudHeight, paces, shadeOf, shownFor, sizes, strokes } from "../Theme.ts";
import { bounceIn } from "../Toon.ts";
import type { CursorPartyView } from "../CursorParty/CursorParty.ts";
import { puffs } from "./Bursts.ts";
import { boardOf, twinOf } from "./Map.ts";
import type { Board, Kinds } from "./Map.ts";
import { drawEvening, drawScenery, stepsOf } from "./Scenery.ts";
import { eventOf, caughtAt, firstMove, gemFallFor, ghostFade, ghostStepFor, landingOf, passedAt, preyOf, shotEvery, shotFor, spaceRadius, stepFor, struckFor, warpFor, worthOf } from "./Turn.ts";
import type { Haunt, Treasure } from "./Turn.ts";
import { drawDuel, duelGone, duelUntil, rehearseDuel } from "./Duel.ts";
import { drawChest, drawKey, drawMerchant } from "./Finds.ts";
import { asShown, between, flightOf, placed, swayedBy, takesOf } from "./Motions.ts";
import type { Standing } from "./Motions.ts";
import { drawArrows, drawDice, drawNames, drawPanels, drawWays, dustFor, gemReach, ghostSize, kindLooks, nameOf, pawnSize, pulseOf, rehearseGo, slideTo, standHeight } from "./Panels.ts";
import { drawGround, drawShows } from "./Shows.ts";
import { drawHunted, drawLaid, drawWoken, gemAt, joltOf, tintOf } from "./Worn.ts";
import { statusOf } from "../CursorParty/Scoreboard.ts";
import { disc, lure, ring, shade } from "../Scenery.ts";
import { withLight } from "../Toy/Light.ts";
import { ghost, gold, plinth } from "../Toy/Pieces.ts";
import type { Wanted } from "../Toy/Toys.ts";
import { drawToy, drawToyLayer, inWeather } from "../Toy/Toys.ts";
import { laySpaces } from "../Toy/TrailToys.ts";

const fannedFor = (count: number) => clamp(count * 5, 24, 46);
const hop = 22;

const pieces = {
    gold: { key: "trail gold", box: [62, 50, 2, 3], build: gold },
    ghost: { key: "trail ghost", box: [76, 80], build: ghost("awake"), floats: true },
    dreaming: { key: "trail ghost dreaming", box: [80, 88], build: ghost("asleep"), floats: true },
    hunting: { key: "trail ghost hunting", box: [76, 80], build: ghost("hunting"), floats: true },
} satisfies Record<string, Wanted>;
const plinthOf = (colour: string): Wanted => ({ key: `trail plinth ${colour}`, box: [56, 50, 2, 3], build: plinth(colour) });
const others = () => [...Object.values(pieces), ...Array.from({ length: 10 }, (_, slot) => plinthOf(lookOf(slot).colour))];
const drawPiece = (context: CanvasRenderingContext2D, { key, box, build, floats }: Wanted, x: number, y: number, size = 1) => drawToy(context, key, x, y, box, build, { size, floats, steady: true, others });

const drawGold = (context: CanvasRenderingContext2D, x: number, y: number) => {
    if (drawPiece(context, pieces.gold, x, y)) return;
    for (const [along, up] of [
        [-9, 5],
        [9, 5],
        [0, 7],
        [-5, -1],
        [6, -1],
        [0, -7],
    ]) {
        disc(context, "#b45309", x + along, y + up + 2, 8.5, 5);
        disc(context, colours.warning, x + along, y + up, 8.5, 5);
        disc(context, "rgba(255, 255, 255, 0.45)", x + along - 2, y + up - 1, 3.5, 1.6);
    }
};

const drawSwirl = (context: CanvasRenderingContext2D, x: number, y: number) => {
    context.strokeStyle = "#ffffff";
    context.lineWidth = strokes.thin + 1;
    context.lineCap = "round";
    for (const turn of [0, Math.PI]) {
        context.beginPath();
        for (let step = 0; step <= 20; step++) {
            const angle = turn + step * 0.21;
            const radius = 3 + step * 0.72;
            context.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
        }
        context.stroke();
    }
};

const portalFill = "#7c5cf0";

const sinkFor = 260;
type Sunk = ReadonlyMap<number, number>;

const drawSteps = (context: CanvasRenderingContext2D, board: Board, { turn, kinds }: Treasure, sunk: Sunk, now: number) => {
    for (const { space, at } of turn ? stepsOf(turn) : []) {
        const share = (now - at) / sinkFor;
        if (share <= 0 || share >= 1 || sunk.get(space)) continue;
        const { x, y } = board.spaces[space];
        const deep = 4.5 * Math.sin(Math.PI * Math.sqrt(share));
        context.save();
        context.beginPath();
        context.arc(x, y + deep, spaceRadius, 0, Math.PI * 2);
        context.clip();
        context.translate(0, deep);
        drawSpaceLayer(context, board, kinds, sunk);
        context.restore();
        context.fillStyle = "#23262c";
        context.beginPath();
        context.arc(x, y, spaceRadius, Math.PI, 0);
        context.arc(x, y + deep, spaceRadius, 0, Math.PI, true);
        context.fill();
    }
};

const drawSpaces = (context: CanvasRenderingContext2D, board: Board, kinds: Kinds, sunk: readonly number[] = []) => {
    castShadows(context, 0);
    board.spaces.forEach((spot, space) => {
        if (sunk.includes(space)) return;
        const kind = kinds[space];
        const portal = twinOf(board, space) !== null;
        const colour = kind ? kindLooks[kind].colour : portal ? portalFill : null;
        drawShadowOf(context, depths.panel, () => context.arc(spot.x, spot.y + 2, spaceRadius + 2, 0, Math.PI * 2));
        disc(context, colour ?? "#4a4f57", spot.x, spot.y + 5, spaceRadius);
        disc(context, "rgba(0, 0, 0, 0.45)", spot.x, spot.y + 5, spaceRadius);
        const top = context.createRadialGradient(spot.x - 10, spot.y - 13, 4, spot.x, spot.y, spaceRadius * 1.1);
        top.addColorStop(0, colour ? "rgba(255, 255, 255, 0.34)" : "#5b616b");
        top.addColorStop(1, colour ? "rgba(255, 255, 255, 0)" : "#33373e");
        if (colour) disc(context, colour, spot.x, spot.y, spaceRadius);
        disc(context, top, spot.x, spot.y, spaceRadius);
        ring(context, colour ? "rgba(255, 255, 255, 0.75)" : "rgba(255, 255, 255, 0.28)", strokes.hair, spot.x, spot.y, spaceRadius - 2);
        if (kind) drawIcon(context, kindLooks[kind].icon, spot.x, spot.y, 18, "#ffffff");
        else if (portal) drawSwirl(context, spot.x, spot.y);
        else if (space === board.start) drawIcon(context, "flag", spot.x + 1, spot.y, 17, "#ffffff");
        else if (space === board.lair) disc(context, colours.chrome, spot.x, spot.y, spaceRadius - 7);
    });
    board.lane.forEach((space, index) => {
        const [from, to] = [board.spaces[space], board.spaces[board.lane[index + 1] ?? board.ways[space].find((next) => !board.lane.includes(next))!]];
        context.save();
        context.translate((from.x + to.x) / 2, (from.y + to.y) / 2);
        context.rotate(Math.atan2(to.y - from.y, to.x - from.x));
        context.strokeStyle = colours.text;
        context.lineWidth = strokes.ring;
        context.lineCap = "round";
        context.lineJoin = "round";
        context.beginPath();
        for (const along of [-7, 5]) {
            context.moveTo(along - 4, -8);
            context.lineTo(along + 4, 0);
            context.lineTo(along - 4, 8);
        }
        context.stroke();
        context.restore();
    });
};

const drawSpaceLayer = (context: CanvasRenderingContext2D, board: Board, kinds: Kinds, sunk: Sunk = new Map()) => {
    const key = `${board.id} ${JSON.stringify(kinds)}`;
    const sinking = board.spec.trick.sinks ? board.tricky.flatMap((spaces) => spaces.slice(1, -1)) : [];
    if (!drawToyLayer(context, "spaces", key, (toys) => laySpaces(toys, board, kinds, (space) => !sinking.includes(space)))) {
        const gone = sinking.filter((space) => (sunk.get(space) ?? 0) > 0.5);
        return drawLayer(context, "spaces", `${key} ${gone}`, (layer) => drawSpaces(layer, board, kinds, gone));
    }
    if (!sinking.length) return;
    const [across, down] = (["x", "y"] as const).map((axis) => sinking.map((space) => board.spaces[space][axis]));
    const part = [Math.min(...across) - 48, Math.min(...down) - 56, Math.max(...across) + 48, Math.max(...down) + 48] as const;
    for (const [deep, spaces] of Map.groupBy(sinking, (space) => sunk.get(space) ?? 0)) {
        context.save();
        if (spaces.length < sinking.length) {
            context.beginPath();
            for (const space of spaces) context.rect(board.spaces[space].x - 40, board.spaces[space].y - 44, 80, 92);
            context.clip();
        }
        context.globalAlpha *= 1 - deep;
        context.translate(0, deep * sinkDeep);
        drawToyLayer(context, "spaces that sink", key, (toys) => laySpaces(toys, board, kinds, (space) => sinking.includes(space)), undefined, { part });
        context.restore();
    }
};

const drawGhost = (context: CanvasRenderingContext2D, x: number, y: number, size: number, now: number, { asleep = false, hunts = false } = {}) => {
    const strength = context.globalAlpha;
    context.save();
    context.translate(x, y + Math.sin(now / 620) * size * 0.06);
    context.rotate(Math.sin(now / 900) * 0.05);
    context.scale(1 + Math.sin(now / 470) * 0.022, 1 - Math.sin(now / 470) * 0.022);
    const isToy = drawPiece(context, hunts ? pieces.hunting : asleep ? pieces.dreaming : pieces.ghost, 0, 0, size / 22);
    context.restore();
    if (isToy) return;
    if (asleep) context.globalAlpha = strength * alphas.soft;
    const outline = () => {
        context.moveTo(x - size, y + size * 0.75);
        context.lineTo(x - size, y - size * 0.2);
        context.arc(x, y - size * 0.2, size, Math.PI, 0);
        context.lineTo(x + size, y + size * 0.75);
        const hem = size * 0.19;
        context.bezierCurveTo(x + size, y + size * 1.06, x + size - hem, y + size * 1.06, x + size - hem, y + size);
        for (let wave = 0; wave < 2; wave++) {
            const [from, rise] = [x + size - hem - wave * (size - hem), y + size * (0.66 + 0.1 * Math.sin(now / 240 + wave * 2))];
            const half = (size - hem) / 2;
            context.bezierCurveTo(from - half * 0.5, y + size, from - half * 0.5, rise, from - half, rise);
            context.bezierCurveTo(from - half * 1.5, rise, from - half * 1.5, y + size, from - half * 2, y + size);
        }
        context.bezierCurveTo(x - size + hem, y + size * 1.06, x - size, y + size * 1.06, x - size, y + size * 0.75);
    };
    drawShadowOf(context, depths.slight, outline);
    context.beginPath();
    outline();
    context.fillStyle = colours.text;
    context.fill();
    for (const side of [-1, 1]) disc(context, hunts ? "#e11d2e" : colours.chrome, x + side * size * 0.36, y - size * 0.2, size * 0.16, size * 0.22);
};

const pawnAt = (board: Board, treasure: Treasure, slot: number, now: number): Standing => {
    const turn = treasure.turn;
    const at = (space: number, size = 1, landedAt: number | null = null): Standing => placed(board.spaces[space], space, { size, turn: (1 - size) * 5, landedAt });
    const acts = [...(turn?.moves ?? []), ...(turn?.jumps ?? [])].filter((act) => act.slot === slot).sort((one, other) => one.at - other.at);
    const act = acts.filter((each) => each.at <= now).at(-1);
    if (!act) return at(acts[0]?.from ?? treasure.pawns[slot]!);
    if (!("path" in act)) return flightOf(board, turn!, act, now);
    const riding = act.ride > 0 && now < passedAt(act, act.path[0]);
    const walked = riding ? (now - act.at) / (act.ride + stepFor) : (now - act.at - act.ride) / stepFor;
    if (walked < act.path.length) {
        const step = Math.floor(walked);
        const share = riding ? ease(walked * 2) / 2 + (1 - ease(2 - walked * 2)) / 2 : walked - step;
        const from = board.spaces[step === 0 ? act.from : act.path[step - 1]];
        const to = board.spaces[act.path[step]];
        const lift = riding ? Math.min(1, walked * 6, (1 - walked) * 6) * board.spec.trick.ride!.rise : Math.sin(share * Math.PI) * hop;
        return placed(between(from, to, share), null, { lift });
    }
    const end = act.path.at(-1) ?? act.from;
    if (act.warp === null) return at(end, 1, landingOf(act));
    const share = (now - landingOf(act)) / warpFor;
    return share < 0.5 ? at(end, 1 - ease(share * 2)) : at(act.warp, ease(share * 2 - 1), landingOf(act) + warpFor / 2);
};

const ghostAt = (board: Board, haunt: Haunt | null, standing: number, now: number): { point: Point; alpha: number; space: number | null } => {
    const at = (space: number, alpha = 1) => ({ point: board.spaces[space], alpha, space });
    if (!haunt || now < haunt.at) return at(haunt ? haunt.from : standing);
    const walked = (now - haunt.at) / ghostStepFor;
    if (walked < haunt.path.length) {
        const step = Math.floor(walked);
        const share = walked - step;
        const from = board.spaces[step === 0 ? haunt.from : haunt.path[step - 1]];
        const to = board.spaces[haunt.path[step]];
        return { point: { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }, alpha: 1, space: null };
    }
    const end = haunt.path.at(-1) ?? haunt.from;
    if (haunt.caught === null) return at(end);
    const share = (now - caughtAt(haunt)) / ghostFade;
    return share < 0.5 ? { ...at(end, 1 - ease(share * 2)), space: null } : at(board.lair, ease(share * 2 - 1));
};

export interface Pawn extends Standing {
    slot: number;
    top: number;
    tint: ReturnType<typeof tintOf>;
}

const squashFor = 220;

const drawPawn = (context: CanvasRenderingContext2D, pawn: Pawn, now: number) => {
    const { colour } = lookOf(pawn.slot);
    const landed = pawn.landedAt === null ? Infinity : now - pawn.landedAt;
    const squash = landed >= 0 && landed < squashFor ? Math.sin((landed / squashFor) * Math.PI) * 0.22 : 0;
    const foot = pawn.y + standHeight;
    puffs(context, { x: pawn.x, y: foot }, landed, { far: 40, size: 10, takes: dustFor });
    context.save();
    context.globalAlpha *= pawn.alpha;
    const high = Math.min(pawn.lift, 60);
    if (pawn.size > 0.1) shade(context, pawn.x + 8 + high * 0.5, foot + 7 + high * 0.2, 30 - high * 0.3, 13 - high * 0.12, 0.22, 0.5);
    context.translate(pawn.x, foot - pawn.lift);
    context.scale((1 + squash * 0.7) * pawn.wide, (1 - squash) * pawn.tall);
    context.translate(0, -standHeight - 7);
    context.rotate(pawn.turn);
    context.scale(pawn.size, pawn.size);
    context.translate(0, standHeight + 7);
    if (!drawPiece(context, plinthOf(colour), 0, 1)) {
        disc(context, shadeOf(colour, 0.62), 0, 5, 20, 8);
        disc(context, colour, 0, 1, 20, 8);
        disc(context, colours.hover, 0, 1, 14, 5);
    }
    drawMarker(context, pawn.slot, 0, -standHeight - 7, pawnSize);
    if (pawn.tint) drawShape(context, lookOf(pawn.slot).shape, 0, -standHeight - 7, pawnSize, ...pawn.tint);
    context.restore();
};

export const drawPreview = (context: CanvasRenderingContext2D, id: string): void => {
    const board = boardOf(id);
    const state = { round: 1, wear: 0 };
    const { paint, shut } = board.spec.trick;
    drawScenery(context, board, 0);
    paint(context, { trails: board.tricky.map((spaces, trail) => ({ points: spaces.map((space) => board.spaces[space]), shut: Number(shut?.(state, trail) ?? false) })), state, before: state, share: 1, rider: null, quiet: 0 }, 0);
    drawSpaceLayer(context, board, {});
    const lair = board.spaces[board.lair];
    drawGhost(context, lair.x, lair.y - 4, ghostSize, 0);
};

const drawMarks = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, now: number) => {
    const event = treasure.event;
    if (!event || event.round <= treasure.round) return;
    context.save();
    context.globalAlpha = pulseOf(now);
    context.lineCap = "round";
    context.setLineDash([6, 9]);
    for (const space of event.spaces) ring(context, colours.warning, strokes.thin, board.spaces[space].x, board.spaces[space].y, spaceRadius + 6);
    context.restore();
};

const blastFor = 600;

const drawShots = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, now: number) => {
    const turn = treasure.turn!;
    const [fromX, fromY] = eventOf(treasure)?.from ?? [0, 0];
    turn.shots.forEach((space, index) => {
        const since = now - turn.openedAt - index * shotEvery;
        const spot = board.spaces[space];
        if (since < 0) return;
        if (since < shotFor) {
            const share = since / shotFor;
            drawGold(context, fromX + (spot.x - fromX) * share, fromY + (spot.y - fromY) * share - Math.sin(share * Math.PI) * 220);
            return;
        }
        const share = (since - shotFor) / blastFor;
        if (share >= 1) return;
        context.save();
        context.globalAlpha = 1 - ease(share);
        drawGlow(context, spot.x, spot.y, 90, colours.warning);
        for (let spark = 0; spark < 6; spark++) {
            const angle = (spark * Math.PI) / 3 + index;
            drawShape(context, "star", spot.x + Math.cos(angle) * 54 * ease(share), spot.y + Math.sin(angle) * 40 * ease(share) - 18 * share, 7, colours.warning);
        }
        context.restore();
    });
};

const drawGemFall = (context: CanvasRenderingContext2D, x: number, y: number, age: number): number => {
    const share = age / gemFallFor;
    if (share >= 1.9) return 0;
    const high = y - hudHeight;
    context.save();
    context.globalAlpha *= Math.min(1, share * 5) * Math.min(1, (1.9 - share) / 0.6);
    context.save();
    context.globalCompositeOperation = "screen";
    context.beginPath();
    context.rect(x - 60, hudHeight, 120, high);
    context.ellipse(x, y, 60, 24, 0, 0, Math.PI);
    context.clip();
    context.translate(x, y);
    for (const broad of [24, 60]) {
        context.save();
        context.scale(broad / high, 1);
        drawGlow(context, 0, 0, high, "#ffe2a4");
        context.restore();
    }
    context.restore();
    const landed = (share - 0.6) / 1.1;
    if (landed > 0 && landed < 1) {
        ring(context, colours.warning, strokes.bold * (1 - landed) + 1, x, y, spaceRadius + 60 * ease(landed), (spaceRadius + 60 * ease(landed)) * 0.6);
        for (let spark = 0; spark < 8; spark++) drawShape(context, "star", x + Math.cos((spark * Math.PI) / 4) * 64 * ease(landed), y + Math.sin((spark * Math.PI) / 4) * 46 * ease(landed) - 14 * landed, 8, colours.warning, 1 - landed);
    }
    context.restore();
    if (share < 0.6) return (1 - (share / 0.6) ** 2) * Math.max(160, y - hudHeight);
    return share < 1 ? Math.sin(((share - 0.6) / 0.4) * Math.PI) * 26 : 0;
};

const floodFor = 700;
const sinkDeep = 9;
const swimFor = 320;

const drawTrick = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, stood: readonly Standing[], now: number): Sunk => {
    const { paint, shut, sinks, sweeps } = board.spec.trick;
    const { at, before } = treasure.trick;
    const share = ease((now - at) / (board.ride ? sailFor : floodFor));
    const covered = board.tricky.map((_, trail) => {
        const [was, is] = [before, treasure].map((state) => Number(shut?.(state, trail) ?? false));
        return was + (is - was) * share;
    });
    const rides = treasure.turn?.moves.filter((move) => move.ride > 0) ?? [];
    const last = rides.findLast((move) => now >= move.at);
    const past = last ? smooth(clamp((now - passedAt(last, last.path[0])) / homeFor, 0, 1)) : 1;
    const rider = last && past < 1 ? { ...(past ? board.spaces[last.path[0]] : pawnAt(board, treasure, last.slot, now)), back: last.from === board.ride![1], by: ease((now - last.at) / fadeFor) * (1 - past), past } : null;
    const quiet = Math.max(0, ...rides.map((move) => clamp((now - move.at) / firstMove + 1, 0, 1) * (1 - ease((now - passedAt(move, move.path[0])) / fadeFor))));
    inWeather(board.spec.toy?.mood ?? {}, () => paint(context, { trails: board.tricky.map((spaces, trail) => ({ points: spaces.map((space) => board.spaces[space]), shut: covered[trail] })), state: now < at ? before : treasure, before, share, rider, quiet }, now));
    const kept = [...stood.map((pawn) => pawn.space), ...treasure.gems, ...treasure.coins, treasure.chest?.key, ...[treasure.traps, treasure.mines, treasure.bananas].flatMap((laid) => Object.keys(laid).map(Number))];
    const deepOf = (points: readonly Point[], { x }: Point, by: number) => (sweeps ? Number(sweeps(points, by) < x + 40) : ease(by * 1.4 - 0.4));
    return new Map(sinks ? board.tricky.flatMap((spaces, trail) => spaces.slice(1, -1).map((space): [number, number] => [space, deepOf(spaces.map((each) => board.spaces[each]), board.spaces[space], covered[trail]) * (1 - ease(glideOf(`swims ${space}`, kept.includes(space), now, swimFor)))])) : []);
};

const sailFor = 1600;
const homeFor = 1200;

let stall: number | null = null;
const swelled = (context: CanvasRenderingContext2D, { x, y }: Point, share: number, draw: () => void) => {
    const grown = bounceIn(share);
    if (grown < 0.02) return;
    context.save();
    context.translate(x, y);
    context.scale(grown, grown);
    draw();
    context.restore();
};

const drawFinds = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, now: number) => {
    const moves = treasure.turn?.moves ?? [];
    const { chest, merchant } = treasure;
    const found = moves.find((move) => move.key !== null && now < passedAt(move, move.key));
    const key = found ? found.key : chest && now >= chest.since ? chest.key : null;
    if (key !== null) {
        const { x, y } = board.spaces[key];
        const risen = lure(context, x, y, spaceRadius * 1.25, now) - 3;
        swelled(context, { x, y }, shownFor("trailKey", key, now) / swellFor, () => drawKey(context, 0, risen, 1.1));
    }
    const opened = moves.find((move) => move.chest !== null && now < passedAt(move, move.chest) + chestFor);
    const at = opened?.chest ?? chest?.at;
    const stood = shownFor("trailChest", at ?? null, now);
    if (at !== undefined) {
        const { x, y } = board.spaces[at];
        if (!opened) lure(context, x, y, spaceRadius * 1.5, now);
        swelled(context, { x, y }, stood / swellFor, () => drawChest(context, 0, 0, opened ? clamp((now - passedAt(opened, at)) / chestFor, 0, 1) : 0));
    }
    const stands = glideOf("trailMerchant", merchant !== null && merchant === stall, now, swellFor);
    if (!stands) stall = merchant;
    else if (stall !== null && board.spaces[stall]) swelled(context, board.spaces[stall], stands, () => drawMerchant(context, 0, 0, now));
};

const chestFor = 1300;
const swellFor = 280;

const drawMap = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, scene = page.now): void => {
    const treasure = view.treasure;
    if (!treasure) return;
    const board = boardOf(treasure.board);
    const turn = treasure.turn;
    const go = turn?.go ?? null;
    const now = page.now;
    const you = page.you ?? page.slot;
    const moves = turn?.moves ?? [];
    const haunt = turn?.haunt ?? null;
    const shown = asShown(treasure, now);
    const jolt = joltOf(turn, now);
    context.translate(jolt.x, jolt.y);
    drawScenery(context, board, scene, treasure);
    const standing = view.players.filter((player) => treasure.pawns[player.slot] !== undefined).map((player) => ({ slot: player.slot, idle: statusOf(player) !== undefined, ...pawnAt(board, treasure, player.slot, now) }));
    const sunk = drawTrick(context, board, treasure, standing, scene);
    const dusk = treasure.rounds > 1 ? (treasure.round - 1) / (treasure.rounds - 1) : 0;
    drawEvening(context, board, scene, dusk);
    if (board.spec.trick.glows && dusk > 0) {
        context.save();
        context.globalAlpha *= dusk * 0.6;
        drawTrick(context, board, treasure, standing, scene);
        context.restore();
    }
    if (turn && treasure.event?.round === treasure.round) eventOf(treasure)?.paint?.(context, scene, Math.max(0, scene - turn.openedAt));
    drawSpaceLayer(context, board, treasure.kinds, sunk);
    drawSteps(context, board, treasure, sunk, now);
    drawMarks(context, board, treasure, now);
    const unpaid = moves.flatMap((move) => move.coins.filter((space) => now < passedAt(move, space)));
    for (const space of [...treasure.coins, ...unpaid]) {
        const shot = turn?.shots.indexOf(space) ?? -1;
        const { x, y } = board.spaces[space];
        if (shot < 0 || now >= turn!.openedAt + shot * shotEvery + shotFor) drawGold(context, x, y + lure(context, x, y, spaceRadius * 1.25, now));
    }
    drawLaid(context, board, shown, now);
    drawFinds(context, board, treasure, now);
    const first = (slot: number) => Number(slot === go?.slot);
    const pawns = standing
        .map((pawn): Pawn => {
            const sharing = pawn.space === null ? [] : standing.filter((other) => other.space === pawn.space);
            const berth = pawn.space === board.start ? board.spec.toy?.berths?.[pawn.slot] : undefined;
            const fanned = berth || sharing.length < 2 ? 0 : fannedFor(sharing.length);
            const angle = ((sharing.indexOf(pawn) + (sharing.length % 2 ? 0 : 0.5)) * Math.PI * 2) / Math.max(1, sharing.length) - Math.PI / 2;
            const { idle, slot, ...stood } = pawn;
            const fan = slideTo(`fan ${slot}`, { x: Math.cos(angle) * fanned, y: Math.sin(angle) * fanned }, now);
            const swayed = swayedBy(treasure, board, slot, stood, now);
            const away = (slot === go?.slot ? 1 - ease((now - go.startedAt) / 400) : 1) * ease((now - (pawn.landedAt ?? -Infinity)) / 400);
            const [offX, offY] = berth ? [(berth[0] - pawn.x) * away, (berth[1] - pawn.y) * away] : [fan.x, fan.y];
            return { ...swayed, slot, x: swayed.x + offX, y: swayed.y + offY, under: { x: swayed.under.x + offX, y: swayed.under.y + offY }, alpha: pawn.alpha * (idle ? alphas.faded : 1), top: pawn.y - fanned, tint: tintOf(shown, slot, now) };
        })
        .sort((one, other) => first(one.slot) - first(other.slot) || one.y - other.y);
    drawGround(context, board, shown, pawns, now);
    const takes = takesOf(moves);
    const spilled = [...(turn?.uses ?? []).flatMap((use) => use.struck.map(({ slot, hurt, at }) => ({ slot, hurt, at: at + struckFor }))), ...moves.map((move) => ({ slot: move.slot, hurt: move.hurt, at: landingOf(move) + struckFor }))].flatMap(({ slot, hurt, at }) => (hurt && hurt.drop !== null ? [{ slot, at, drop: hurt.drop }] : []));
    const pending = takes.filter((take) => now < take.at);
    const shifts = (turn?.uses ?? []).flatMap((use) => (now < use.lands ? (use.gems ?? []) : []));
    const unseen = [...shifts.map((shift) => shift.to), ...pending.flatMap((take) => (take.drop === null ? [] : [take.drop])), ...(haunt && haunt.drop !== null && now < caughtAt(haunt) ? [haunt.drop] : []), ...spilled.filter((fall) => now < fall.at).map((fall) => fall.drop)];
    const gems = [...treasure.gems.filter((gem) => !unseen.includes(gem)), ...shifts.flatMap((shift) => shift.from ?? []), ...pending.map((take) => take.gem).filter((gem) => !unseen.includes(gem))];
    const worth = worthOf(treasure);
    const lain = new Map(board.spaces.map((_, space) => [space, shownFor(`gem ${space}`, gems.includes(space) ? treasure.board : null, now)]));
    const lying = gems.map((gem) => ({ gem, ...gemAt(board, turn, gem, now) }));
    for (const { gem, x, y, up: tossed, falls } of lying) {
        context.globalAlpha = ease(lain.get(gem)! / fadeFor);
        const bob = lure(context, x, y, spaceRadius * (worth > 1 ? 1.5 : 1.25), now);
        context.globalAlpha = 1;
        const up = tossed + (falls ? drawGemFall(context, x, y, lain.get(gem)!) : 0);
        drawGem(context, x, y + 1 + bob - up, gemReach * (up > 0 ? 1.25 : 1.1));
        if (worth > 1) drawWord(context, `x${worth}`, x + 23, y - 21, { size: sizes.body, colour: "#7a3f00", fill: "#ffd75e" });
    }
    const ways = drawWays(context, view, treasure, page);
    const caught = haunt && now < caughtAt(haunt) ? haunt.caught : null;
    const resting = caught === null && shown.whistled === null && treasure.round <= treasure.ghost.restsUntil;
    const prey = caught !== null ? (view.players.find((player) => player.slot === caught) ?? null) : preyOf(shown, view.players);
    const ghost = ghostAt(board, haunt, treasure.ghost.at, now);
    const hunted = resting ? undefined : pawns.find((pawn) => pawn.slot === prey?.slot);
    if (hunted) drawHunted(context, shown, hunted, now);
    const goes = pawns.find((pawn) => pawn.slot === go?.slot);
    const reach = pawnSize + 10 + Math.sin(now / 260) * 2;
    if (goes) ring(context, ways.colour, strokes.thin, goes.under.x, goes.under.y + standHeight, reach, reach * 0.5);
    const own = pawns.find((pawn) => pawn.slot === you);
    if (own) drawGlow(context, own.under.x, own.under.y, 62 + 8 * Math.sin(now / 400), colours.accent);
    context.translate(-jolt.x, -jolt.y);
    drawNames(context, view, treasure, page, pawns.map((pawn) => ({ ...pawn, ...pawn.under })), ways);
    context.translate(jolt.x, jolt.y);
    for (const pawn of pawns) {
        if (pawn.slot === go?.slot) drawArrows(context, board, ways, pawn.slot, now);
        if (pawn.lift < ghostSize) drawPawn(context, pawn, now);
    }
    const asleep = resting || (!prey && !haunt);
    const aside = slideTo("ghost aside", ghost.space !== null && pawns.some((pawn) => pawn.space === ghost.space) ? { x: 36, y: -20 } : { x: 0, y: 0 }, now);
    const stood = { x: ghost.point.x + aside.x, y: ghost.point.y + aside.y };
    const ghostSpot = { x: stood.x, y: stood.y - 4 + Math.sin(now / 420) * 3 - drawWoken(context, stood, turn, now) };
    context.globalAlpha = ghost.alpha;
    drawGhost(context, ghostSpot.x, ghostSpot.y, ghostSize, now, { asleep, hunts: shown.whistled !== null });
    context.globalAlpha = 1;
    drawDice(context, treasure, page, false);
    for (const pawn of pawns) if (pawn.lift >= ghostSize) drawPawn(context, pawn, now);
    drawShows(context, board, shown, pawns, now);
    const { chest } = treasure;
    for (const pawn of pawns) {
        const carried = moves.find((move) => move.slot === pawn.slot && move.chest !== null && now < passedAt(move, move.chest));
        if ((chest?.holder !== pawn.slot || now < chest.since) && !(carried && (carried.key === null || now >= passedAt(carried, carried.key)))) continue;
        drawGlow(context, pawn.x - 26, pawn.y - 26 - pawn.lift, 30, colours.warning);
        drawKey(context, pawn.x - 26, pawn.y - 26 - pawn.lift, 0.8);
    }
    if (turn) drawShots(context, board, treasure, now);
    context.translate(-jolt.x, -jolt.y);
    drawPanels(context, view, treasure, page, { pawns, gems, ghost: ghostSpot, asleep, ways });
};

export const drawTrail = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage): void => {
    const { turn, duels = [] } = view.treasure ?? {};
    const duel = turn?.duel;
    const shown = { ...page, you: page.you ?? page.slot };
    const name = (slot: number) => nameOf(view, slot);
    if (turn?.duel && page.now < duelUntil(turn.duel)) {
        drawLayer(context, "duelMap", String(turn.duel.at), (layer) => withLight(layer, () => drawMap(layer, view, { ...page, now: page.now + paces.word }, page.now)), null);
        return drawDuel(context, turn.duel, name, shown);
    }
    const { slot, rival = null } = turn?.go ?? {};
    const slots = view.players.map((player) => player.slot);
    const pairs = slot !== undefined && rival !== null ? [[slot, rival] as [number, number]] : slots.flatMap((one, place): [number, number][] => (place % 2 ? [] : [[one, slots[(place + 1) % slots.length]]]));
    withLight(null, () => {
        if (turn && !turn.duel && slots.length > 1) rehearseDuel(context, duels[0], pairs, name, shown.you);
        if (view.treasure) rehearseGo(context, view, view.treasure, page);
    });
    if (!duel || page.now >= duelGone(duel)) return drawMap(context, view, page);
    withLight(context, () => drawMap(context, view, page));
    withLight(null, () => drawDuel(context, duel, name, shown));
};

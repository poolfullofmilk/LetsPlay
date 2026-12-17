import type { DrawPage, Point } from "../Contract.ts";
import { apart, clamp } from "../Geometry.ts";
import { drawIcon } from "../Icons.ts";
import type { Icon } from "../Icons.ts";
import { drawMarker, drawMarkers, drawShape, lookOf } from "../Players.ts";
import { alpha, alphas, boardHeight, boardWidth, castShadows, colours, countText, depths, drawBoxes, drawGem, drawGlow, drawHud, drawLayer, drawRim, drawShadowOf, drawText, ease, edge, fadeFor, fitText, gap, hudHeight, markers, named, padding, pillBoxes, pillHeight, pressFor, radii, ringGap, scoresAt, shownFor, sizes, strokes, tagHeight, textWidth, tileGap, drawZone } from "../Theme.ts";
import type { Box } from "../Theme.ts";
import type { CursorPartyView } from "../CursorParty/CursorParty.ts";
import { drawDie, poseOf } from "./Die.ts";
import { drawItem, itemTexts } from "./Items.ts";
import { boardOf, endsOf, twinOf } from "./Map.ts";
import type { Board, Kinds, SpaceKind } from "./Map.ts";
import { drawScenery } from "./Scenery.ts";
import { arrowOf, cardAt, chestHolds, eventOf, merchantStars, roadsFor, cardHeight, cardsOf, caughtAt, coinStars, gemFallFor, ghostFade, ghostStepFor, harms, headWidth, healSpace, heartsMost, heartsOf, isSafe, jumpFor, landingOf, luckyStars, newsFor, newsOf, optionsOf, passedAt, preyOf, priceOf, prizeFor, readFor, rushing, shotEvery, shotFor, spaceRadius, stepFor, struckFor, tumbleFor, waitsUntil, walksOf, wayAt, warpFor, worthOf } from "./Turn.ts";
import type { Blow, Card, Go, Haunt, Hurt, Item, Treasure } from "./Turn.ts";
import { drawDuel, duelStars, duelUntil } from "./Duel.ts";
import { drawChest, drawKey, drawMerchant } from "./Finds.ts";
import { rankedBy, scoresOf, statusOf } from "../CursorParty/Scoreboard.ts";
import type { Tip } from "../CursorParty/Tip.ts";
import { drawTip } from "../CursorParty/Tip.ts";
import { disc, ring, shade } from "../Scenery.ts";

const fannedFor = (count: number) => clamp(count * 5, 24, 46);
const hop = 22;
const dieSize = 112;
const twinDice = 90;
const barDie = 36;
const dieGlide = 300;
const pawnSize = 18;
const standHeight = 10;
const gemReach = 18;
const gemFlight = 700;
const ghostSize = 24;
const trailFor = 1400;
const heartSize = 12;
const badge = 16;

const pulseOf = (now: number) => alphas.soft + (1 - alphas.soft) * (0.5 + 0.5 * Math.sin(now / 260));

const drawGold = (context: CanvasRenderingContext2D, x: number, y: number, size = 1) => {
    for (const [along, up] of [
        [-9, 5],
        [9, 5],
        [0, 7],
        [-5, -1],
        [6, -1],
        [0, -7],
    ]) {
        disc(context, "#b45309", x + along * size, y + (up + 2) * size, 8.5 * size, 5 * size);
        disc(context, colours.warning, x + along * size, y + up * size, 8.5 * size, 5 * size);
        disc(context, "rgba(255, 255, 255, 0.45)", x + (along - 2) * size, y + (up - 1) * size, 3.5 * size, 1.6 * size);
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

const kindLooks: { [kind in SpaceKind]: { colour: string; icon: Icon } } = {
    lucky: { colour: "#0c7d45", icon: "star" },
    again: { colour: "#db2777", icon: "replay" },
    gift: { colour: "#1d4fd0", icon: "gift" },
    heal: { colour: "#b81d2b", icon: "heart" },
    shop: { colour: "#c2590c", icon: "shop" },
};
const portalFill = "#7c5cf0";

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

const arrowSize = 22;

const drawArrow = (context: CanvasRenderingContext2D, x: number, y: number, angle: number, size: number, colour: string, filled: boolean) => {
    context.save();
    context.translate(x, y);
    disc(context, filled ? colour : colours.popover, 0, 0, size);
    context.strokeStyle = filled ? colours.popover : colour;
    context.lineWidth = strokes.thin;
    if (!filled) context.stroke();
    context.rotate(angle);
    context.lineWidth = strokes.ring;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(-size * 0.5, 0);
    context.lineTo(size * 0.5, 0);
    context.moveTo(size * 0.08, -size * 0.42);
    context.lineTo(size * 0.5, 0);
    context.lineTo(size * 0.08, size * 0.42);
    context.stroke();
    context.restore();
};

const drawGhost = (context: CanvasRenderingContext2D, x: number, y: number, size: number, now: number) => {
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
    for (const side of [-1, 1]) disc(context, colours.chrome, x + side * size * 0.36, y - size * 0.2, size * 0.16, size * 0.22);
};

interface Standing {
    point: Point;
    space: number | null;
    alpha: number;
    landedAt: number | null;
    lift: number;
}

const pawnAt = (board: Board, treasure: Treasure, slot: number, now: number): Standing => {
    const turn = treasure.turn;
    const at = (space: number, strength = 1, landedAt: number | null = null): Standing => ({ point: board.spaces[space], space, alpha: strength, landedAt, lift: 0 });
    const acts = [...(turn?.moves ?? []), ...(turn?.jumps ?? [])].filter((act) => act.slot === slot).sort((one, other) => one.at - other.at);
    const act = acts.filter((each) => each.at <= now).at(-1);
    if (!act) return at(acts[0]?.from ?? treasure.pawns[slot]!);
    if (!("path" in act)) {
        const share = act.from === act.to ? 1 : (now - act.at) / jumpFor;
        return share < 0.5 ? at(act.from, 1 - ease(share * 2)) : at(act.to, ease(share * 2 - 1), act.at + jumpFor / 2);
    }
    const riding = act.ride > 0 && now < passedAt(act, act.path[0]);
    const walked = riding ? (now - act.at) / (act.ride + stepFor) : (now - act.at - act.ride) / stepFor;
    if (walked < act.path.length) {
        const step = Math.floor(walked);
        const share = riding ? ease(walked * 2) / 2 + (1 - ease(2 - walked * 2)) / 2 : walked - step;
        const from = board.spaces[step === 0 ? act.from : act.path[step - 1]];
        const to = board.spaces[act.path[step]];
        const lift = riding ? Math.min(1, walked * 6, (1 - walked) * 6) * board.spec.trick.ride!.rise : Math.sin(share * Math.PI) * hop;
        return { point: { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }, space: null, alpha: 1, landedAt: null, lift };
    }
    const end = act.path.at(-1) ?? act.from;
    if (act.warp === null) return at(end, 1, landingOf(act));
    const share = (now - landingOf(act)) / warpFor;
    return share < 0.5 ? at(end, 1 - ease(share * 2)) : at(act.warp, ease(share * 2 - 1), landingOf(act) + warpFor / 2);
};

const ghostAt = (board: Board, haunt: Haunt | null, standing: number, now: number): { point: Point; alpha: number } => {
    if (!haunt || now < haunt.at) return { point: board.spaces[haunt ? haunt.from : standing], alpha: 1 };
    const walked = (now - haunt.at) / ghostStepFor;
    if (walked < haunt.path.length) {
        const step = Math.floor(walked);
        const share = walked - step;
        const from = board.spaces[step === 0 ? haunt.from : haunt.path[step - 1]];
        const to = board.spaces[haunt.path[step]];
        return { point: { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }, alpha: 1 };
    }
    const end = haunt.path.at(-1) ?? haunt.from;
    if (haunt.caught === null) return { point: board.spaces[end], alpha: 1 };
    const share = (now - caughtAt(haunt)) / ghostFade;
    return share < 0.5 ? { point: board.spaces[end], alpha: 1 - ease(share * 2) } : { point: board.spaces[board.lair], alpha: ease(share * 2 - 1) };
};

interface Pawn {
    slot: number;
    space: number | null;
    x: number;
    y: number;
    lift: number;
    alpha: number;
    landedAt: number | null;
    top: number;
}

const dustFor = 420;
const squashFor = 220;

const drawPawn = (context: CanvasRenderingContext2D, pawn: Pawn, now: number) => {
    const { colour } = lookOf(pawn.slot);
    const landed = pawn.landedAt === null ? Infinity : now - pawn.landedAt;
    const squash = landed >= 0 && landed < squashFor ? Math.sin((landed / squashFor) * Math.PI) * 0.22 : 0;
    const foot = pawn.y + standHeight;
    context.save();
    context.globalAlpha *= pawn.alpha;
    shade(context, pawn.x + 8 + pawn.lift * 0.5, foot + 7 + pawn.lift * 0.2, 30 - pawn.lift * 0.3, 13 - pawn.lift * 0.12, 0.22, 0.5);
    context.translate(pawn.x, foot - pawn.lift);
    context.scale(1 + squash * 0.7, 1 - squash);
    disc(context, `color-mix(in srgb, ${colour} 62%, black)`, 0, 5, 20, 8);
    disc(context, colour, 0, 1, 20, 8);
    disc(context, colours.hover, 0, 1, 14, 5);
    drawMarker(context, pawn.slot, 0, -standHeight - 7, pawnSize);
    context.restore();
    if (landed < 0 || landed >= dustFor) return;
    const share = landed / dustFor;
    context.save();
    context.globalAlpha *= alphas.faded * (1 - share);
    for (const side of [-1, -0.5, 0.5, 1]) disc(context, colours.text, pawn.x + side * (18 + 20 * ease(share)), foot + 5 - Math.abs(side) * 2, 6 * (1 - share * 0.5));
    context.restore();
};

interface Tag extends Box {
    slot: number;
    text: string;
}

const nameOf = (view: CursorPartyView, slot: number) => view.players.find((player) => player.slot === slot)?.name ?? "Someone";

const nameHeight = 32;
const namesShown = 3;
const nameOff = pawnSize * 2;
const namesEnd = boardHeight - hudHeight - badge;

const drawNames = (context: CanvasRenderingContext2D, view: CursorPartyView, pawns: readonly Pawn[], you: number | undefined, whose: number | undefined, tag: Tag | null) => {
    const groups = new Map<string, Pawn[]>();
    for (const pawn of pawns) {
        if (pawn.slot === tag?.slot) continue;
        const key = pawn.space === null ? `walking ${pawn.slot}` : String(pawn.space);
        groups.set(key, [...(groups.get(key) ?? []), pawn]);
    }
    const weight = (slot: number) => (slot === you ? 0 : slot === whose ? 1 : 2);
    const columns = [...groups.values()]
        .map((group) => {
            const sorted = [...group].sort((one, other) => weight(one.slot) - weight(other.slot) || one.slot - other.slot);
            const shown = sorted.slice(0, sorted.length > namesShown + 1 ? namesShown : sorted.length);
            const rows = shown.map(({ slot, alpha }) => {
                const status = statusOf(view.players.find((player) => player.slot === slot)!);
                return { text: slot === you ? named(slot, "You") : `${fitText(context, nameOf(view, slot), 130, sizes.label, 700)}${status ? ` · ${status}` : ""}`, mine: slot === you, alpha: status ? alphas.others : alpha };
            });
            if (shown.length < sorted.length) rows.push({ text: `+${sorted.length - shown.length}`, mine: false, alpha: 1 });
            const width = Math.max(...rows.map((row) => textWidth(context, row.text, sizes.label, 700))) + ringGap * 2;
            const [xs, ys] = [group.map((pawn) => pawn.x), group.map((pawn) => pawn.y)];
            const x = xs.reduce((sum, each) => sum + each, 0) / group.length;
            return { rows, width, height: rows.length * nameHeight, x: clamp(x, gap + width / 2, boardWidth - gap - width / 2), left: Math.min(...xs), right: Math.max(...xs), low: Math.max(...ys), high: Math.min(...ys), rank: Math.min(...group.map((pawn) => weight(pawn.slot))) };
        })
        .sort((one, other) => one.rank - other.rank);
    const placed: Omit<Box, "radius">[] = [...(tag ? [tag] : []), ...pawns.filter((pawn) => pawn.space !== null).map((pawn) => ({ x: pawn.x - pawnSize, y: pawn.y - pawnSize * 1.5, width: pawnSize * 2, height: pawnSize * 3 }))];
    for (const { rows, width, height, x, left, right, low, high } of columns) {
        const beside = clamp((low + high - height) / 2, hudHeight, namesEnd - height);
        const spots = [
            { x: x - width / 2, y: low + standHeight + 18 },
            { x: x - width / 2, y: high - pawnSize * 2 - 14 - height },
            ...[nameOff, nameOff * 2].flatMap((off) => [{ x: right + off, y: beside }, { x: left - off - width, y: beside }]),
        ]
            .map((spot) => ({ ...spot, width, height }))
            .filter((spot) => spot.y >= hudHeight && spot.y + height <= namesEnd && spot.x >= gap && spot.x + width <= boardWidth - gap);
        const clear = spots.find((spot) => placed.every((other) => spot.x + width <= other.x || other.x + other.width <= spot.x || spot.y + height <= other.y || other.y + other.height <= spot.y));
        const box = clear ?? spots[0];
        placed.push(box);
        rows.forEach(({ text, mine, alpha: strength }, place) => {
            const wide = textWidth(context, text, sizes.label, 700) + ringGap * 2;
            const row = { x: box.x + (width - wide) / 2, y: box.y + place * nameHeight, width: wide, height: nameHeight - strokes.hair, radius: radii.pill };
            context.globalAlpha = strength;
            drawBoxes(context, [{ ...row, tint: mine ? colours.tonal : null }], { fill: colours.chrome });
            drawText(context, text, row.x + wide / 2, row.y + row.height / 2, { size: sizes.label, weight: 700, align: "center" });
            context.globalAlpha = 1;
        });
    }
};

const tagOf = (context: CanvasRenderingContext2D, slot: number, text: string, mine: boolean, x: number, y: number): Tag => {
    const width = ringGap * 2 + markers.small * 2 + tileGap + textWidth(context, text, sizes.label, 700);
    return { slot, text, x: clamp(x - width / 2, edge, boardWidth - edge - width), y: y - tagHeight, width, height: tagHeight, radius: radii.pill, tint: mine ? colours.tonal : null };
};

const drawTag = (context: CanvasRenderingContext2D, tag: Tag) => {
    const middle = tag.y + tagHeight / 2;
    drawBoxes(context, [tag], { fill: colours.popover });
    drawMarkers(context, [{ slot: tag.slot, x: tag.x + ringGap + markers.small, y: middle, size: markers.small }]);
    drawText(context, tag.text, tag.x + ringGap + markers.small * 2 + tileGap, middle, { size: sizes.label, weight: 700 });
};

export const drawPreview = (context: CanvasRenderingContext2D, id: string): void => {
    const board = boardOf(id);
    drawScenery(context, board, 0);
    drawSpaces(context, board, {});
    const lair = board.spaces[board.lair];
    drawGhost(context, lair.x, lair.y - 4, ghostSize, 0);
};

const sayingOf = (view: CursorPartyView, treasure: Treasure, you: number | undefined, now: number): { slot: number | null; text: string } => {
    const turn = treasure.turn!;
    const go = turn.go;
    if (!go) {
        const haunt = turn.haunt;
        if (now < turn.opensAt) return { slot: null, text: `Round ${treasure.round} of ${treasure.rounds}` };
        if (haunt?.caught != null && now >= caughtAt(haunt)) return { slot: haunt.caught, text: haunt.blocked ? `${haunt.caught === you ? "Your" : `${nameOf(view, haunt.caught)}'s`} shield stopped the ghost` : `The ghost caught ${haunt.caught === you ? "you" : nameOf(view, haunt.caught)}` };
        const prey = haunt?.caught ?? preyOf(treasure, view.players)?.slot;
        return haunt ? { slot: prey ?? null, text: prey === undefined ? "The ghost goes home" : `The ghost hunts ${prey === you ? "you" : nameOf(view, prey)}` } : { slot: null, text: "Everyone has moved" };
    }
    const mine = go.slot === you;
    const who = mine ? named(go.slot, "You") : nameOf(view, go.slot);
    const said = (text: string) => ({ slot: go.slot, text });
    const cards = cardsOf(treasure, view.players);
    const blow = turn.blows.findLast((each) => each.slot === go.slot);
    if (go.stage === "roll" && blow && now < go.since) return said(`${who} used ${itemTexts[blow.item].title}`);
    if (go.stage === "roll") return said(mine ? (cards.some((card) => !card.idle) ? "Use an item or click the map to roll" : "Click to roll") : `${who} ${treasure.slowed.includes(go.slot) ? "is slowed and about to roll" : "is about to roll"}`);
    if (go.stage === "shop") return said(mine ? `Buy one with your ${countText(view.players.find((player) => player.slot === you)?.score ?? 0, "star")} or click the map to walk on` : `${who} is in the shop`);
    if (go.stage === "gift") return said(mine ? "Pick your gift" : `${who} is picking a gift`);
    if (go.stage === "duel") return said(`${turn.duel!.slots.map((slot) => (slot === you ? named(slot, "You") : nameOf(view, slot))).join(" and ")} duel for ${countText(duelStars, "star")}`);
    if (go.stage === "choose") return said(go.item === "number" ? (mine ? "Pick your number" : `${who} is picking a number`) : mine ? `Pick a rival for ${itemTexts[go.item!].title}` : `${who} is picking a rival for ${itemTexts[go.item!].title}`);
    if (now < go.rolledAt! + tumbleFor) return said(`${who} ${mine ? "are" : "is"} rolling`);
    const sum = go.dice.reduce((total, die) => total + die, 0);
    const rolled = sum === go.rolled ? sum : `${sum} for ${countText(go.rolled ?? 0, "step")}`;
    if (go.stage === "pick") {
        const left = go.before === null ? `${who} rolled ${rolled}` : mine ? `${countText(go.left, "step")} left` : `${who} has ${countText(go.left, "step")} left`;
        return said(mine ? `Pick a direction for ${countText(go.left, "step")}` : left);
    }
    const walks = walksOf(turn, go);
    const move = walks.at(-1);
    const gems = walks.flatMap((walk) => walk.took).filter((take) => now >= take.at).length;
    const taken = `${who} took ${gems > 1 ? `${gems} gems` : "a gem"}`;
    if (!move || go.left > 0 || now < landingOf(move)) return said(gems ? taken : `${who} rolled ${rolled}`);
    if (move.blocked) return said(`${mine ? "Your" : `${who}'s`} shield held`);
    if (move.found === "mine") return said(`${who} stepped on ${move.owner === you ? "your" : `${nameOf(view, move.owner!)}'s`} mine`);
    if (move.found === "heal") return said(`${who} healed`);
    if (move.found === "trap") return said(`${who} stepped in ${move.owner === you ? "your" : `${nameOf(view, move.owner!)}'s`} trap`);
    if (move.chest !== null) return said(`${who} opened the chest for ${countText(chestHolds, "treasure")}`);
    if (move.bought !== null) return said(`${who} bought a treasure for ${countText(merchantStars, "star")}`);
    if (move.key !== null) return said(`${who} ${mine ? "have" : "has"} the key to the chest`);
    if (move.found === "gift") return said(move.gift ? `${who} got ${itemTexts[move.gift].title}` : `${who} found a gift`);
    if (move.found === "spare") return said(`${who} had a full bag and got ${countText(luckyStars, "star")}`);
    return said(move.found === "lucky" ? `${who} found ${countText(luckyStars, "star")}` : move.found === "again" ? `${who} ${mine ? "go" : "goes"} again` : move.warp !== null ? `${who} took a portal` : gems ? taken : `${who} rolled ${rolled}`);
};

const drawTurn = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, you: number | undefined, now: number, from: number): Point => {
    const turn = treasure.turn!;
    const { slot, text } = sayingOf(view, treasure, you, now);
    const next = turn.next.filter((other) => treasure.pawns[other] !== undefined && view.players.some((player) => player.slot === other && !player.gone));
    const name = next.length ? fitText(context, next[0] === you ? named(you, "You") : nameOf(view, next[0]), 170, sizes.label, 700) : "";
    const dieRoom = turn.go?.rolledAt && now >= turn.go.rolledAt + tumbleFor ? turn.go.dice.length * (barDie + 6) - 6 : 0;
    const markerRoom = slot === null ? 0 : markers.card * 2 + ringGap;
    const wide = textWidth(context, text, sizes.body, 700);
    const nextRoom = textWidth(context, "Next", sizes.label) + ringGap;
    const nameRoom = textWidth(context, name, sizes.label, 700);
    const told = markerRoom + wide + (dieRoom ? gap + dieRoom : 0) + (next.length ? gap * 2 + nextRoom + nameRoom : 0);
    const to = scoresAt.x - scoresAt.reach * 2;
    const each = markers.small * 2 + tileGap;
    const shown = next.slice(0, Math.max(0, Math.floor((to - from - told) / each)));
    const width = told + shown.length * each;
    const middle = hudHeight / 2;
    let x = clamp((boardWidth - width) / 2, from, to - width);
    if (slot !== null) drawMarkers(context, [{ slot, x: x + markers.card, y: middle, size: markers.card }]);
    x += markerRoom;
    drawText(context, text, x, middle, { size: sizes.body, weight: 700 });
    x += wide + (dieRoom ? gap : 0);
    const rest = { x: x + barDie / 2, y: middle };
    x += dieRoom;
    if (!next.length) return rest;
    x += gap * 2;
    context.fillStyle = colours.lineStrong;
    context.fillRect(x - gap - strokes.hair / 2, middle - markers.card, strokes.hair, markers.card * 2);
    drawText(context, "Next", x, middle, { size: sizes.label, colour: colours.textSoft });
    x += nextRoom;
    drawText(context, name, x, middle, { size: sizes.label, weight: 700 });
    x += nameRoom;
    drawMarkers(
        context,
        shown.map((other, place) => ({ slot: other, x: x + (place + 1) * each - markers.small, y: middle, size: markers.small })),
    );
    return rest;
};

const drawRoll = (context: CanvasRenderingContext2D, board: Board, go: Go, mine: boolean, rest: Point, now: number) => {
    const rolledAt = go.stage === "roll" || go.stage === "choose" ? null : go.rolledAt;
    const read = rolledAt === null ? 0 : ease((now - rolledAt - tumbleFor - readFor) / dieGlide);
    const count = go.item === "twice" ? 2 : go.item === "triple" ? 3 : 1;
    if (go.stage === "roll" && mine) {
        context.globalAlpha = pulseOf(now);
        ring(context, colours.accent, strokes.ring, board.die.x, board.die.y, dieSize * (0.95 + (count - 1) * 0.6), dieSize * 0.95);
        context.globalAlpha = 1;
    }
    const landed = rolledAt === null ? -1 : now - rolledAt - tumbleFor * 0.85;
    for (let die = 0; die < count; die++) {
        const from = { x: board.die.x + (die - (count - 1) / 2) * twinDice * 2, y: board.die.y };
        const pose = poseOf(from, dieSize, now + die * 370, rolledAt === null ? null : rolledAt + die * 370, tumbleFor);
        const glide = (start: number, end: number) => start + (end - start) * read;
        if (landed >= 0 && landed < dustFor) {
            context.globalAlpha = alphas.faded * (1 - landed / dustFor);
            ring(context, colours.text, strokes.thin, from.x, from.y + dieSize * 0.5, dieSize * (0.6 + 0.5 * ease(landed / dustFor)), dieSize * (0.2 + 0.16 * ease(landed / dustFor)));
            context.globalAlpha = 1;
        }
        drawDie(context, go.dice[die] ?? 6, { ...pose, x: glide(pose.x, rest.x + die * (barDie + 6)), y: glide(pose.y, rest.y), size: glide(dieSize, barDie), tilt: 1 - read });
    }
};

const headOf = (go: Go, mine: boolean): { title: string; look: (typeof kindLooks)[SpaceKind] | null } => {
    if (go.stage === "shop") return { title: "Shop", look: kindLooks.shop };
    if (go.stage === "gift") return { title: "Gift", look: kindLooks.gift };
    return { title: go.stage === "choose" ? itemTexts[go.item!].title : mine ? "Your Items" : "Items", look: null };
};

const itemSize = 29;
const textLeft = padding + itemSize * 2 + gap;
const nameDown = 22;

const drawCards = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, cards: readonly Card[], page: DrawPage, mine: boolean) => {
    const go = treasure.turn!.go!;
    const under = mine && page.pointer ? cardAt(cards, page.pointer) : undefined;
    const over = under && !under.idle ? cards.indexOf(under) : -1;
    const hover = ease(shownFor("trailCard", over >= 0 ? over : null, page.now) / pressFor);
    context.save();
    context.globalAlpha = ease((page.now - go.since) / fadeFor) * (mine ? 1 : alphas.others);
    const { title, look } = headOf(go, mine);
    const head = { ...cards[0], x: cards[0].x - headWidth - gap, width: headWidth };
    drawBoxes(
        context,
        [{ ...head, tint: look?.colour }, ...cards.map((card) => ({ ...card, tint: look ? alpha(look.colour, alphas.tint) : undefined }))].map((box) => ({ ...box, radius: radii.pill })),
        { fill: colours.popover, depth: depths.panel },
    );
    const middle = head.y + cardHeight / 2;
    const at = { x: head.x + headWidth / 2, y: middle - gap };
    if (look) drawIcon(context, look.icon, at.x, at.y, 18, "#ffffff");
    else if (go.stage === "choose") drawItem(context, go.item!, at.x, at.y, 18);
    else drawMarkers(context, [{ slot: go.slot, ...at, size: 18 }]);
    drawText(context, fitText(context, title, headWidth - gap * 2, sizes.label, 700), at.x, middle + nameDown, { size: sizes.label, weight: 700, align: "center" });
    const base = context.globalAlpha;
    cards.forEach((card, place) => {
        if (place === over) {
            context.globalAlpha = base * hover;
            drawBoxes(context, [{ ...card, radius: radii.pill, tint: colours.tonal }], { fill: "rgba(0, 0, 0, 0)", depth: null });
        }
        context.globalAlpha = base * (card.idle ? alphas.faded : 1);
        if (card.item) {
            const said = itemTexts[card.item];
            drawItem(context, card.item, card.x + padding + itemSize, middle, itemSize);
            drawText(context, said.title, card.x + textLeft, middle - gap, { size: sizes.label, weight: 700 });
            drawText(context, fitText(context, card.idle ?? said.short, card.width - textLeft - padding, sizes.label), card.x + textLeft, middle + gap, { size: sizes.label, colour: colours.textSoft });
            if (card.price !== undefined) {
                const right = card.x + card.width - padding;
                drawText(context, String(card.price), right - markers.card * 2 - gap / 4, middle - gap, { size: sizes.body, weight: 700, colour: card.idle ? colours.textFaint : colours.warning, align: "right" });
                drawIcon(context, "star", right - markers.card, middle - gap - 2, markers.card, colours.warning);
            }
        } else if (card.number) drawDie(context, card.number, { x: card.x + card.width / 2, y: middle, size: 52, spin: 0, tilt: 0, lift: 0 });
        else if (card.slot !== undefined) {
            drawMarkers(context, [{ slot: card.slot, x: card.x + card.width / 2, y: middle - gap, size: markers.card }]);
            drawText(context, fitText(context, nameOf(view, card.slot), card.width - gap * 2, sizes.label, 700), card.x + card.width / 2, middle + nameDown, { size: sizes.label, weight: 700, align: "center" });
        }
    });
    context.restore();
};

const eventNow = { coins: `Walk over the gold for ${countText(coinStars, "star")} each`, lights: "Every roll counts double this round", gifts: "Everyone got an item", gems: "2 more gems are on the map", sale: "Everything in the shop is half price this round", care: "Everyone has all their hearts and a shield" };
const merchantLine = `Walk past with ${countText(merchantStars, "star")} to buy a treasure`;
const chestLine = `Walk over the key and bring it to the chest for ${countText(chestHolds, "treasure")}`;
const rushLine = "Gems count double and the ghost is faster";

const drawNews = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, now: number) => {
    const turn = treasure.turn!;
    const age = now - turn.openedAt;
    const news = newsOf(treasure);
    if (!news.length || age >= newsFor) return;
    const { kind, name, soon: ahead } = eventOf(treasure) ?? board.spec.events[0];
    const lines = news.map((each) => (each === "rush" ? { title: "Final Rush", text: rushLine } : each === "merchant" ? { title: "A Merchant Is Here", text: merchantLine } : each === "chest" ? { title: "A Locked Chest", text: chestLine } : { title: name, text: each === "soon" ? ahead : eventNow[kind] }));
    const width = Math.max(...lines.map((line) => Math.max(textWidth(context, line.title, sizes.title, 700), textWidth(context, line.text, sizes.body)))) + gap * 4;
    const height = 112;
    const strength = ease(age / fadeFor) * ease((newsFor - age) / fadeFor);
    context.save();
    context.globalAlpha = strength;
    lines.forEach((line, place) => {
        const top = hudHeight + gap + place * (height + tileGap);
        drawBoxes(context, [{ x: (boardWidth - width) / 2, y: top, width, height, radius: radii.panel }], { fill: colours.popover, depth: depths.panel });
        drawText(context, line.title, boardWidth / 2, top + 38, { size: sizes.title, weight: 700, align: "center" });
        drawText(context, line.text, boardWidth / 2, top + 80, { size: sizes.body, align: "center" });
    });
    context.restore();
};

interface Chip extends Point {
    width: number;
    height: number;
    text: string;
    about: string | string[];
    tint: string | null;
}

const chipsOf = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, top: number): Chip[] => {
    const { kind, name, soon: ahead } = eventOf(treasure) ?? board.spec.events[0];
    const event = treasure.event;
    const soon = event !== null && event.round > treasure.round;
    const trick = board.spec.trick.about(treasure);
    const shown = [
        ...(treasure.round === 1 ? [{ text: "Hover for Info", about: "Everything on the map explains itself", tint: null }] : []),
        ...(rushing(treasure) ? [{ text: "Final Rush", about: rushLine, tint: colours.warningTonal }] : []),
        ...(soon ? [{ text: `${name} Next`, about: ahead, tint: colours.tonal }] : event && (kind === "lights" || kind === "sale") ? [{ text: name, about: eventNow[kind], tint: colours.goodTonal }] : []),
        { text: trick.text, about: trick.about, tint: trick.bad ? colours.dangerTonal : null },
        ...(treasure.chest ? [{ text: treasure.chest.holder === null ? "Find the Key" : "Chest Key Is Taken", about: chestLine, tint: colours.warningTonal }] : []),
    ];
    return shown.map((chip, place) => ({ ...chip, x: edge, y: top + place * (tagHeight + tileGap), width: textWidth(context, chip.text, sizes.label, 700) + padding * 2, height: tagHeight }));
};

const drawChips = (context: CanvasRenderingContext2D, chips: readonly Chip[]) => {
    drawBoxes(
        context,
        chips.map((chip) => ({ ...chip, radius: radii.pill })),
        { fill: colours.popover },
    );
    for (const chip of chips) drawText(context, chip.text, chip.x + padding, chip.y + chip.height / 2, { size: sizes.label, weight: 700 });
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

const tipOf = (view: CursorPartyView, board: Board, treasure: Treasure, spot: Point, shown: { pawns: readonly Pawn[]; gems: readonly number[]; ghost: Point; chips: readonly Chip[]; cards: readonly Card[]; pills: readonly number[]; asleep: boolean }): Tip | null => {
    const chip = shown.chips.find((each) => cardAt([each], spot));
    if (chip) return { key: chip.text, title: chip.text, text: chip.about, x: chip.x + chip.width / 2, y: chip.y + chip.height };
    const card = cardAt(shown.cards, spot);
    if (card) return card.item ? { key: card.item, title: itemTexts[card.item].title, text: itemTexts[card.item].about, x: card.x + card.width / 2, y: card.y + cardHeight } : null;
    const about = (slot: number, at: Point): Tip => {
        const player = view.players.find((each) => each.slot === slot);
        const bag = (treasure.bags[slot] ?? []).map((item) => itemTexts[item].title);
        const status = player && statusOf(player);
        return { key: `player ${slot}`, title: nameOf(view, slot), text: [...(status ? [status] : []), countText(treasure.held[slot] ?? 0, "Treasure"), `${heartsOf(treasure, slot)} of ${heartsMost} Hearts`, countText(player?.score ?? 0, "Star"), bag.length ? "Items" : "No Items", ...bag.map((item) => `  ${item}`), ...(treasure.shields.includes(slot) ? ["Shield Is Up"] : []), ...(treasure.mirrors.includes(slot) ? ["Mirror Is Up"] : []), ...(treasure.slowed.includes(slot) ? ["Next Roll Is Halved"] : []), ...(isSafe(treasure, slot) ? ["Safe by the Start"] : [])], ...at };
    };
    const pill = pillBoxes(shown.pills.length).findIndex((box) => cardAt([box], spot));
    if (pill >= 0) return about(shown.pills[pill], { x: spot.x, y: boardHeight - hudHeight - gap * 2 });
    const pawn = [...shown.pawns].reverse().find((each) => apart({ x: each.x, y: each.y - standHeight / 2 }, spot) <= pawnSize + 4);
    if (pawn) return about(pawn.slot, { x: pawn.x, y: pawn.y - 44 });
    if (apart(shown.ghost, spot) <= ghostSize + 6) return { key: "ghost", title: "Ghost", text: shown.asleep ? "Asleep until someone holds 2 treasures" : "Hunts whoever leads and knocks a treasure out of them", x: shown.ghost.x, y: shown.ghost.y - 34 };
    const space = board.spaces.findIndex((each) => apart(each, spot) <= spaceRadius + 4);
    if (space < 0) return null;
    const at = { x: board.spaces[space].x, y: board.spaces[space].y - spaceRadius - 8 };
    const said = (title: string, text: string | string[]): Tip => ({ key: `space ${space} ${title}`, title, text, ...at });
    const owner = treasure.traps[space];
    const marked = treasure.event !== null && treasure.event.round > treasure.round && treasure.event.spaces.includes(space);
    const { chest, merchant } = treasure;
    if (space === merchant) return said("Merchant", merchantLine);
    if (space === chest?.at) return said("Locked Chest", chest.holder === null ? chestLine : [`${nameOf(view, chest.holder)} has the key`, "They lose it at 0 hearts or in a duel"]);
    if (space === chest?.key) return said("Chest Key", chestLine);
    if (shown.gems.includes(space)) return said("Gem", [`Walk over it for ${countText(worthOf(treasure), "treasure")}`, "The most treasures wins"]);
    const layer = treasure.mines[space];
    if (layer !== undefined) return said(`${nameOf(view, layer)}'s Mine`, `The next rival to stop here loses ${countText(harms.mine!, "heart")}`);
    if (owner !== undefined) return said(`${nameOf(view, owner)}'s Trap`, `The next rival to stop here gives them ${countText(luckyStars, "star")}`);
    if (treasure.coins.includes(space)) return said("Gold", `Walk over it for ${countText(coinStars, "star")}`);
    if (marked) return said("Gold Lands Here", `Gold worth ${countText(coinStars, "star")} falls here next round`);
    const kind = treasure.kinds[space];
    if (kind === "gift") return said("Gift", ["Land here to pick an item", "Use it before one of your rolls"]);
    if (kind === "shop") return said("Shop", ["Walk past to buy an item with your stars", "New goods every round", ...treasure.shop.map((item) => `  ${itemTexts[item].title} for ${countText(priceOf(treasure, item), "Star")}`)]);
    if (kind === "lucky") return said("Lucky Space", `Land here for ${countText(luckyStars, "star")}`);
    if (kind === "heal") return said("Healing Space", `Land here to get ${countText(healSpace, "heart")} back`);
    if (kind === "again") return said("Roll Again", "Land here and you have another go at once");
    if (twinOf(board, space) !== null) return said("Portal", "Land here to step out of the other portal");
    if (board.ride?.includes(space) || board.tricky.some((spaces) => spaces.slice(1, -1).includes(space))) return said(board.spec.trick.title, board.spec.trick.about(treasure).about);
    if (board.lane.includes(space)) return said(space === board.start ? "Start" : "Way Out", ["Nobody can hurt you here", "At 0 hearts you wake up at the start"]);
    if (space === board.lair) return said("Ghost's Lair", "The ghost sleeps here between hunts");
    return null;
};

const drawGemFall = (context: CanvasRenderingContext2D, x: number, y: number, age: number): number => {
    const share = age / gemFallFor;
    if (share >= 1.9) return 0;
    const light = context.createLinearGradient(0, hudHeight, 0, y);
    light.addColorStop(0, alpha(colours.warning, 0));
    light.addColorStop(1, alpha(colours.warning, 0.55));
    context.save();
    context.globalAlpha *= Math.min(1, share * 5) * Math.min(1, (1.9 - share) / 0.6);
    context.fillStyle = light;
    context.beginPath();
    context.moveTo(x - 10, hudHeight);
    context.lineTo(x + 10, hudHeight);
    context.lineTo(x + 30, y);
    context.ellipse(x, y, 30, 12, 0, 0, Math.PI);
    context.lineTo(x - 10, hudHeight);
    context.fill();
    const landed = (share - 0.6) / 1.1;
    if (landed > 0 && landed < 1) {
        ring(context, colours.warning, strokes.bold * (1 - landed) + 1, x, y, spaceRadius + 60 * ease(landed), (spaceRadius + 60 * ease(landed)) * 0.6);
        for (let spark = 0; spark < 8; spark++) drawShape(context, "star", x + Math.cos((spark * Math.PI) / 4) * 64 * ease(landed), y + Math.sin((spark * Math.PI) / 4) * 46 * ease(landed) - 14 * landed, 8, colours.warning, 1 - landed);
    }
    context.restore();
    if (share < 0.6) return (1 - (share / 0.6) ** 2) * Math.max(160, y - hudHeight);
    return share < 1 ? Math.sin(((share - 0.6) / 0.4) * Math.PI) * 26 : 0;
};

const saidFor = 1400;
const drawSaid = (context: CanvasRenderingContext2D, text: string, x: number, y: number, age: number, colour: string) => {
    if (age < 0 || age >= saidFor) return;
    const width = textWidth(context, text, sizes.label, 700) + padding * 2;
    const middle = clamp(x, gap + width / 2, boardWidth - gap - width / 2);
    const top = Math.max(hudHeight + gap, y - 20 - 16 * ease(age / fadeFor));
    const base = context.globalAlpha;
    context.globalAlpha = base * Math.min(1, age / fadeFor, (saidFor - age) / (fadeFor * 2));
    drawBoxes(context, [{ x: middle - width / 2, y: top, width, height: tagHeight, radius: radii.pill, tint: colour === colours.danger ? colour : null }], { fill: colours.chrome });
    drawText(context, text, middle, top + tagHeight / 2, { size: sizes.label, weight: 700, colour: colour === colours.danger ? "#ffffff" : colour, align: "center" });
    context.globalAlpha = base;
};

const drawBlows = (context: CanvasRenderingContext2D, board: Board, blows: readonly Blow[], now: number) => {
    for (const blow of blows) {
        const since = now - blow.lands;
        if (since >= saidFor) continue;
        const from = board.spaces[blow.from];
        const near = blow.item === "bomb";
        const storm = blow.item === "storm";
        if (since < 0) {
            const share = (now - blow.at) / (blow.lands - blow.at);
            if (storm) {
                context.fillStyle = alpha("#0b1020", 0.5 * ease(share));
                context.fillRect(0, hudHeight, boardWidth, boardHeight - hudHeight);
                continue;
            }
            for (const { space, slot } of near ? [{ space: blow.from, slot: -1 }] : blow.struck.filter((each) => each.slot !== blow.slot)) {
                const to = board.spaces[space];
                const at = (part: number) => ({ x: from.x + (to.x - from.x) * part, y: from.y - 20 + (to.y - from.y) * part - Math.sin(part * Math.PI) * 150 });
                for (let puff = 7; puff > 0; puff--) {
                    const spot = at(Math.max(0, share - puff * 0.035));
                    disc(context, alpha("#ffffff", 0.3 * (1 - puff / 8)), spot.x, spot.y, 14 - puff);
                }
                const spot = at(share);
                drawItem(context, blow.item, spot.x, spot.y, 26, slot < 0 ? undefined : lookOf(blow.slot).colour);
            }
            continue;
        }
        const share = Math.min(1, since / struckFor);
        if (storm && share < 1) {
            context.fillStyle = alpha("#0b1020", 0.5 * (1 - share));
            context.fillRect(0, hudHeight, boardWidth, boardHeight - hudHeight);
        }
        if (near && share < 1) {
            context.globalAlpha = 1 - share;
            for (const reach of [330, 210, 110]) drawGlow(context, from.x, from.y, reach * ease(share * 1.6), colours.danger);
            context.globalAlpha = 1;
        }
        blow.struck.forEach(({ space, guard, hurt, loot }, index) => {
            const spot = board.spaces[space];
            const bad = !guard;
            if (share < 1) {
                context.globalAlpha = 1 - share;
                drawGlow(context, spot.x, spot.y, 110, bad ? colours.danger : colours.good);
                ring(context, bad ? colours.danger : colours.good, strokes.bold, spot.x, spot.y - 8, 22 + 60 * ease(share));
                if (storm) {
                    context.strokeStyle = "#fff3b0";
                    context.lineWidth = 9 * (1 - share) + 2;
                    context.lineJoin = "round";
                    context.beginPath();
                    context.moveTo(spot.x + 40, hudHeight);
                    for (let bend = 1; bend <= 6; bend++) context.lineTo(spot.x + (bend === 6 ? 0 : (bend % 2 ? -26 : 30)), hudHeight + ((spot.y - 10 - hudHeight) * bend) / 6);
                    context.stroke();
                }
                context.globalAlpha = 1;
            }
            const taken = loot && loot in itemTexts ? itemTexts[loot as Item].title : loot;
            const text = blow.item === "whistle" && !guard ? "Hunted" : guard ? (guard === "mirror" ? "Sent Back" : "Blocked") : hurt ? (hurt.out ? "Knocked Out" : `-${countText(hurt.hearts, "Heart")}`) : taken ? `Lost ${taken}` : "Slowed";
            drawSaid(context, text, spot.x, spot.y - spaceRadius - 34 - (index % 2) * 10, since, bad ? colours.danger : colours.good);
        });
    }
};

const heartsNow = (treasure: Treasure, slot: number, now: number): number => {
    const turn = treasure.turn;
    const changes: { at: number; hurt: Hurt }[] = [
        ...(turn?.blows ?? []).flatMap((blow) => blow.struck.flatMap((each) => (each.slot === slot && each.hurt ? [{ at: blow.lands, hurt: each.hurt }] : []))),
        ...(turn?.moves ?? []).flatMap((move) => (move.slot === slot && move.hurt ? [{ at: landingOf(move), hurt: move.hurt }] : [])),
    ].sort((one, other) => one.at - other.at);
    const coming = changes.find((change) => now < change.at);
    if (coming) return coming.hurt.before;
    const last = changes.at(-1);
    return last?.hurt.out && now < last.at + struckFor ? 0 : heartsOf(treasure, slot);
};

const drawWay = (context: CanvasRenderingContext2D, points: readonly Point[], colour: string, now: number) => {
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const [width, ink, dash] of [[20, "rgba(0, 0, 0, 0.45)", []], [13, colour, []], [5, colours.chrome, [1, 20]]] as const) {
        context.lineWidth = width;
        context.strokeStyle = ink;
        context.setLineDash([...dash]);
        context.lineDashOffset = -now / 22;
        context.beginPath();
        points.forEach(({ x, y }, index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
        context.stroke();
    }
    context.setLineDash([]);
};

const floodFor = 700;

const drawTrick = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, standing: readonly { point: Point; space: number | null }[], now: number): number[] => {
    const { paint, shut, sinks } = board.spec.trick;
    const { at, before } = treasure.trick;
    const share = ease((now - at) / (board.ride ? sailFor : floodFor));
    const covered = board.tricky.map((_, trail) => {
        const [was, is] = [before, treasure].map((state) => Number(shut?.(state, trail) ?? false));
        return was + (is - was) * share;
    });
    const ride = treasure.turn?.moves.find((move) => move.ride > 0 && now >= move.at && now < passedAt(move, move.path[0]));
    paint(context, { trails: board.tricky.map((spaces, trail) => ({ points: spaces.map((space) => board.spaces[space]), shut: covered[trail] })), state: now < at ? before : treasure, before, share, rider: ride ? pawnAt(board, treasure, ride.slot, now).point : null }, now);
    const kept = [...standing.map((pawn) => pawn.space), ...treasure.gems, ...Object.keys(treasure.traps).map(Number), ...Object.keys(treasure.mines).map(Number)];
    return sinks ? board.tricky.flatMap((spaces, trail) => (covered[trail] > 0.5 ? spaces.slice(1, -1).filter((space) => !kept.includes(space)) : [])) : [];
};

const sailFor = 1600;

const drawFinds = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, now: number) => {
    const moves = treasure.turn?.moves ?? [];
    const { chest, merchant } = treasure;
    const found = moves.find((move) => move.key !== null && now < passedAt(move, move.key));
    const key = found ? found.key : chest && now >= chest.since ? chest.key : null;
    if (key !== null) {
        const { x, y } = board.spaces[key];
        drawGlow(context, x, y, 58, colours.warning);
        drawKey(context, x, y - 6 + Math.sin(now / 420) * 4, 1.1);
    }
    const opened = moves.find((move) => move.chest !== null && now < passedAt(move, move.chest) + chestFor);
    const at = opened?.chest ?? chest?.at;
    if (at !== undefined) drawChest(context, board.spaces[at].x, board.spaces[at].y, opened ? clamp((now - passedAt(opened, at)) / chestFor, 0, 1) : 0);
    if (merchant !== null) drawMerchant(context, board.spaces[merchant].x, board.spaces[merchant].y, now);
};

const chestFor = 1300;

export const drawTrail = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, title: string): void => {
    const treasure = view.treasure;
    if (!treasure) return;
    const board = boardOf(treasure.board);
    const turn = treasure.turn;
    const go = turn?.go ?? null;
    const now = page.now;
    const you = page.you ?? page.slot;
    const moves = turn?.moves ?? [];
    const haunt = turn?.haunt ?? null;
    drawScenery(context, board, now, treasure.rounds > 1 ? (treasure.round - 1) / (treasure.rounds - 1) : 0);
    const standing = view.players.filter((player) => treasure.pawns[player.slot] !== undefined).map((player) => ({ slot: player.slot, idle: statusOf(player) !== undefined, ...pawnAt(board, treasure, player.slot, now) }));
    const sunk = drawTrick(context, board, treasure, standing, now);
    drawLayer(context, "spaces", `${board.id} ${JSON.stringify(treasure.kinds)} ${sunk}`, (layer) => drawSpaces(layer, board, treasure.kinds, sunk));
    drawMarks(context, board, treasure, now);
    const unpaid = moves.flatMap((move) => move.coins.filter((space) => now < passedAt(move, space)));
    for (const space of [...treasure.coins, ...unpaid]) {
        const shot = turn?.shots.indexOf(space) ?? -1;
        if (shot < 0 || now >= turn!.openedAt + shot * shotEvery + shotFor) drawGold(context, board.spaces[space].x, board.spaces[space].y);
    }
    for (const [space, owner] of Object.entries(treasure.traps)) {
        if (owner === undefined) continue;
        const spot = board.spaces[Number(space)];
        drawItem(context, "trap", spot.x, spot.y, 21, lookOf(owner).colour);
    }
    for (const [space, owner] of Object.entries(treasure.mines)) if (owner !== undefined) drawItem(context, "mine", board.spaces[Number(space)].x, board.spaces[Number(space)].y, 21, lookOf(owner).colour);
    drawFinds(context, board, treasure, now);
    if (turn && treasure.event?.round === treasure.round) eventOf(treasure)?.paint?.(context, now, now - turn.openedAt);
    const takes = moves.flatMap((move) => move.took.map((take) => ({ ...take, slot: move.slot, worth: move.worth })));
    const falls = [...(turn?.blows ?? []).flatMap((blow) => blow.struck.map(({ slot, hurt }) => ({ slot, hurt, at: blow.lands + struckFor }))), ...moves.map((move) => ({ slot: move.slot, hurt: move.hurt, at: landingOf(move) + struckFor }))].flatMap(({ slot, hurt, at }) => (hurt && hurt.drop !== null ? [{ slot, at, drop: hurt.drop }] : []));
    const pending = takes.filter((take) => now < take.at);
    const unseen = [...pending.flatMap((take) => (take.drop === null ? [] : [take.drop])), ...(haunt && haunt.drop !== null && now < caughtAt(haunt) ? [haunt.drop] : []), ...falls.filter((fall) => now < fall.at).map((fall) => fall.drop)];
    const gems = [...treasure.gems.filter((gem) => !unseen.includes(gem)), ...pending.map((take) => take.gem).filter((gem) => !unseen.includes(gem))];
    const worth = worthOf(treasure);
    const lain = new Map(board.spaces.map((_, space) => [space, shownFor(`gem ${space}`, gems.includes(space) ? treasure.board : null, now)]));
    for (const gem of gems) drawGlow(context, board.spaces[gem].x, board.spaces[gem].y, spaceRadius * (worth > 1 ? 2.2 : 1.7), colours.warning);
    for (const gem of gems) {
        const { x, y } = board.spaces[gem];
        const bob = Math.sin(now / 520 + gem) * 2.5;
        const up = drawGemFall(context, x, y, lain.get(gem)!);
        drawGem(context, x, y + 1 + bob - up, gemReach * (up > 0 ? 1.25 : 1));
        if (worth > 1) drawText(context, `x${worth}`, x + 22, y - 20, { size: sizes.label, weight: 700, colour: colours.warning, align: "center" });
    }
    const ringed = go?.slot === you ? colours.accent : colours.text;
    const choosing = go?.stage === "pick" && now >= go.rolledAt! + tumbleFor && treasure.pawns[go.slot] !== undefined;
    const options = choosing ? optionsOf(treasure, view.players, go) : [];
    const pointer = go ? page.positions?.[go.slot] : undefined;
    const from = go ? treasure.pawns[go.slot]! : 0;
    const under = pointer ? wayAt(board, from, options, pointer) : undefined;
    const walked = moves.find((move) => move.slot === go?.slot && now < landingOf(move));
    const shown = walked ? { end: walked.path.at(-1)!, path: walked.path, from: walked.from } : under && { ...under, from };
    const strength = ease(shownFor("trailWay", shown ? `${shown.from} ${shown.path[0]}` : null, now) / pressFor);
    if (shown) {
        context.globalAlpha = strength;
        drawWay(context, [shown.from, ...shown.path].map((space) => board.spaces[space]), ringed, now);
    }
    context.strokeStyle = ringed;
    context.lineWidth = strokes.ring;
    for (const end of walked ? [walked.path.at(-1)!] : under ? endsOf(roadsFor(treasure, view.players, go!.slot), from, under.path[0], go!.left) : []) {
        context.globalAlpha = walked ? 1 : strength;
        const spot = board.spaces[end];
        drawGlow(context, spot.x, spot.y, 74, colours.accent);
        ring(context, ringed, strokes.bold, spot.x, spot.y, spaceRadius + 5 + 2 * Math.sin(now / 200));
        if (!walked) {
            const up = spot.y - spaceRadius - 24 + 4 * Math.sin(now / 200);
            disc(context, ringed, spot.x, up, 17);
            drawIcon(context, "flag", spot.x + 1, up, 13, colours.chrome);
        }
    }
    context.globalAlpha = 1;
    const caught = haunt && now < caughtAt(haunt) ? haunt.caught : null;
    const resting = caught === null && treasure.whistled === null && treasure.round <= treasure.ghost.restsUntil;
    const prey = caught !== null ? (view.players.find((player) => player.slot === caught) ?? null) : preyOf(treasure, view.players);
    const ghost = ghostAt(board, haunt, treasure.ghost.at, now);
    const first = (slot: number) => Number(slot === go?.slot);
    const pawns = standing
        .map((pawn): Pawn => {
            const sharing = pawn.space === null ? [] : standing.filter((other) => other.space === pawn.space).sort((one, other) => first(other.slot) - first(one.slot));
            const fanned = sharing.length < 2 ? 0 : fannedFor(sharing.length);
            const angle = (sharing.indexOf(pawn) * Math.PI * 2) / Math.max(1, sharing.length) - Math.PI / 2;
            return { slot: pawn.slot, space: pawn.space, x: pawn.point.x + Math.cos(angle) * fanned, y: pawn.point.y + Math.sin(angle) * fanned, lift: pawn.lift, alpha: pawn.alpha * (pawn.idle ? alphas.faded : 1), landedAt: pawn.landedAt, top: pawn.point.y - fanned };
        })
        .sort((one, other) => first(one.slot) - first(other.slot) || one.y - other.y);
    const circle = (slot: number | undefined, colour: string, reach: number, dash: number[]) => {
        const pawn = pawns.find((each) => each.slot === slot);
        if (!pawn) return;
        context.setLineDash(dash);
        ring(context, colour, strokes.thin, pawn.x, pawn.y + standHeight, pawnSize + reach, (pawnSize + reach) * 0.5);
        context.setLineDash([]);
    };
    if (prey && !resting) circle(prey.slot, colours.danger, 16, [6, 8]);
    circle(go?.slot, ringed, 10 + Math.sin(now / 260) * 2, []);
    const own = pawns.find((pawn) => pawn.slot === you);
    if (own) drawGlow(context, own.x, own.y, 62 + 8 * Math.sin(now / 400), colours.accent);
    const left = go && go.rolled !== null && now >= go.rolledAt! + tumbleFor ? go.left + (walked ? walked.path.filter((space) => now < passedAt(walked, space)).length : 0) : 0;
    const stepping = left > 0 ? pawns.find((pawn) => pawn.slot === go!.slot) : undefined;
    const tag = stepping ? tagOf(context, stepping.slot, `${stepping.slot === you ? named(you, "You") : fitText(context, nameOf(view, stepping.slot), 130, sizes.label, 700)} · ${left} Left`, stepping.slot === you, stepping.space === null ? stepping.x : board.spaces[stepping.space].x, stepping.top - nameOff - 14 - (choosing ? arrowSize * 1.6 : 0)) : null;
    drawNames(context, view, pawns, you, go?.slot, tag);
    for (const pawn of pawns) drawPawn(context, pawn, now);
    for (const pawn of pawns) {
        if (!treasure.shields.includes(pawn.slot)) continue;
        context.globalAlpha = pawn.alpha;
        drawZone(context, pawn.x, pawn.y - 4 - pawn.lift, pawnSize + 12, colours.accent, colours.tonal, strokes.hair);
        context.globalAlpha = 1;
    }
    for (const pawn of pawns) {
        const held: Item[] = [...(treasure.mirrors.includes(pawn.slot) ? ["mirror" as const] : []), ...(treasure.slowed.includes(pawn.slot) ? ["slow" as const] : [])];
        held.forEach((item, index) => drawItem(context, item, pawn.x + 24, pawn.y - 34 + index * 24 - pawn.lift, 11));
    }
    const { chest } = treasure;
    for (const pawn of pawns) {
        const carried = moves.find((move) => move.slot === pawn.slot && move.chest !== null && now < passedAt(move, move.chest));
        if ((chest?.holder !== pawn.slot || now < chest.since) && !(carried && (carried.key === null || now >= passedAt(carried, carried.key)))) continue;
        drawGlow(context, pawn.x - 26, pawn.y - 26 - pawn.lift, 30, colours.warning);
        drawKey(context, pawn.x - 26, pawn.y - 26 - pawn.lift, 0.8);
    }
    const asleep = resting || (!prey && !haunt);
    const ghostSpot = { x: ghost.point.x, y: ghost.point.y - 4 + Math.sin(now / 420) * 3 };
    context.globalAlpha = ghost.alpha * (asleep ? alphas.soft : 1);
    drawGhost(context, ghostSpot.x, ghostSpot.y, ghostSize, now);
    context.globalAlpha = 1;
    if (turn) drawShots(context, board, treasure, now);
    if (turn) drawBlows(context, board, turn.blows, now);
    if (tag) drawTag(context, tag);
    for (const option of options) {
        const spot = arrowOf(board, from, option);
        const next = board.spaces[option.path[0]];
        const grown = option === under ? 1 + 0.2 * strength : 1 + 0.08 * Math.sin(now / 260);
        drawArrow(context, spot.x, spot.y, Math.atan2(next.y - board.spaces[from].y, next.x - board.spaces[from].x), arrowSize * grown, ringed, option === under);
    }
    context.globalAlpha = 1;
    for (const move of moves) {
        const spot = board.spaces[move.path.at(-1) ?? move.from];
        const bad = move.found === "trap" || move.found === "mine";
        const text = bad ? (move.blocked ? "Blocked" : move.hurt ? (move.hurt.out ? "Knocked Out" : `-${countText(move.hurt.hearts, "Heart")}`) : "Trapped") : move.found === "heal" ? (move.hurt?.hearts ? `+${countText(-move.hurt.hearts, "Heart")}` : "Full Hearts") : move.found === "again" ? "Roll Again" : move.found === "lucky" || move.found === "spare" ? `+${countText(luckyStars, "Star")}` : move.found === "gift" ? "Gift" : null;
        if (text) drawSaid(context, text, spot.x, spot.y - spaceRadius - 30, now - landingOf(move), bad && !move.blocked ? colours.danger : lookOf(move.slot).colour);
        if (move.bought !== null) drawSaid(context, "+1 Treasure", board.spaces[move.bought].x, board.spaces[move.bought].y - 110, now - passedAt(move, move.bought), colours.warning);
        if (move.chest !== null) drawSaid(context, `+${countText(chestHolds, "Treasure")}`, board.spaces[move.chest].x, board.spaces[move.chest].y - 90, now - passedAt(move, move.chest), colours.warning);
        for (const space of move.coins) drawSaid(context, `+${countText(coinStars, "Star")}`, board.spaces[space].x, board.spaces[space].y - spaceRadius - 8, now - passedAt(move, space), colours.warning);
        if (move.stars) for (const space of move.path) {
            const age = (now - passedAt(move, space)) / trailFor;
            if (age >= 0 && age < 1) drawShape(context, "star", board.spaces[space].x, board.spaces[space].y - 40 * ease(age), 13, colours.warning, 1 - age);
        }
    }
    if (haunt && haunt.caught !== null) {
        const spot = board.spaces[haunt.path.at(-1) ?? haunt.from];
        drawSaid(context, haunt.blocked ? "Blocked" : "-1", spot.x, spot.y - spaceRadius - 30, now - caughtAt(haunt), haunt.blocked ? lookOf(haunt.caught).colour : colours.danger);
    }
    const flying = takes.filter((take) => now < take.at + gemFlight);
    const heldNow = (slot: number) => (treasure.held[slot] ?? 0) - flying.filter((take) => take.slot === slot).reduce((sum, take) => sum + take.worth, 0) + (haunt && haunt.caught === slot && !haunt.blocked && now < caughtAt(haunt) ? 1 : 0) + falls.filter((fall) => fall.slot === slot && now < fall.at).length - moves.filter((move) => move.slot === slot).reduce((sum, move) => sum + Number(move.bought !== null && now < passedAt(move, move.bought)) + (move.chest !== null && now < passedAt(move, move.chest) ? chestHolds : 0), 0);
    const ranked = rankedBy(view.players, (player) => heldNow(player.slot) * 1000 + player.score);
    const scores = scoresOf(ranked, (player) => String(heldNow(player.slot)), go?.slot);
    const progress = `Game ${view.number} of ${view.total}`;
    drawHud(context, { title, progress, endsAt: waitsUntil(treasure, now), now, scores, you });
    if (!turn) return;
    const pills = pillBoxes(ranked.length);
    ranked.forEach((player, place) => {
        const hearts = heartsNow(treasure, player.slot, now);
        const [left, top] = [pills[place].x + heartSize, pills[place].y - tileGap];
        if (pills[place].width < 250) {
            drawIcon(context, "heart", left, top, heartSize, colours.danger);
            drawText(context, String(hearts), left + heartSize + gap / 4, top, { weight: 700 });
        } else for (let heart = 0; heart < heartsMost; heart++) drawIcon(context, "heart", left + heart * heartSize * 1.8, top, heartSize, heart < hearts ? colours.danger : "rgba(0, 0, 0, 0.55)");
        (treasure.bags[player.slot] ?? []).forEach((item, index) => {
            const x = pills[place].x + pills[place].width - badge - index * (badge * 2 + gap / 4);
            const prize = turn.prizes.some((each) => each.slot === player.slot && each.item === item) ? now - turn.openedAt : Infinity;
            const grown = prize < prizeFor ? 1 + 0.9 * Math.sin((prize / prizeFor) * Math.PI) : 1;
            drawItem(context, item, x, top, badge * grown);
        });
    });
    for (const take of flying) {
        const share = (now - take.at) / gemFlight;
        const place = ranked.findIndex((player) => player.slot === take.slot);
        if (share < 0 || place < 0) continue;
        const from = board.spaces[take.gem];
        const to = { x: pills[place].x + pills[place].width - 30, y: pills[place].y + pillHeight / 2 };
        const along = share * share * (3 - 2 * share);
        const spot = { x: from.x + (to.x - from.x) * along, y: from.y + (to.y - from.y) * along - Math.sin(share * Math.PI) * 130 };
        drawGlow(context, spot.x, spot.y, 60, colours.warning);
        drawGem(context, spot.x, spot.y, gemReach * (1 + 0.6 * Math.sin(share * Math.PI)));
        for (let spark = 0; spark < 8; spark++) {
            const angle = (spark * Math.PI) / 4 + 0.3;
            drawShape(context, "star", from.x + Math.cos(angle) * 60 * ease(share), from.y + Math.sin(angle) * 60 * ease(share), 6, colours.warning, 1 - ease(share));
        }
    }
    for (const blow of turn.blows) if (blow.struck.some((each) => each.slot === you && each.hurt)) drawRim(context, colours.danger, now < blow.lands ? 0 : 1 - ease((now - blow.lands) / struckFor));
    const cards = cardsOf(treasure, view.players);
    const chips = chipsOf(context, board, treasure, hudHeight + gap + (cards.length ? cardHeight + gap : 0));
    drawChips(context, chips);
    const rest = drawTurn(context, view, treasure, you, now, edge + textWidth(context, title, sizes.title, 700) + textWidth(context, progress, sizes.label) + gap * 3);
    if (go) drawRoll(context, board, go, go.slot === you, rest, now);
    if (go && cards.length) drawCards(context, view, treasure, cards, page, go.slot === you);
    if (turn.duel && now < duelUntil(turn.duel)) return drawDuel(context, turn.duel, (slot) => nameOf(view, slot), you, now);
    drawNews(context, board, treasure, now);
    drawTip(context, page.pointer ? tipOf(view, board, treasure, page.pointer, { pawns, gems, ghost: ghostSpot, chips, cards, pills: ranked.map((player) => player.slot), asleep }) : null, now);
};

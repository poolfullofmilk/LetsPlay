// Treasure Trail's Board As Every Page Draws It
import type { DrawPage, Point } from "../Contract.ts";
import { drawIcon } from "../Icons.ts";
import { drawMarker, drawMarkers, drawShape, lookOf } from "../Players.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, depths, drawBoxes, drawGem, drawGlow, drawHud, drawLayer, drawRim, drawShadowOf, drawText, ease, edge, fadeFor, fitText, gap, hudHeight, markers, padding, pillBoxes, pillHeight, pressFor, radii, shownFor, sizes, strokes, tagHeight, textWidth } from "../Theme.ts";
import type { CursorPartyView } from "./CursorParty.ts";
import { drawDie, poseOf } from "./TreasureDie.ts";
import { drawItem, itemTexts } from "./TreasureItems.ts";
import { apart, boardOf, endsOf, twinOf } from "./TreasureMap.ts";
import type { Board, Kinds, SpaceKind } from "./TreasureMap.ts";
import { drawAurora, drawIdolGold, drawScenery } from "./TreasureScenery.ts";
import { arrowOf, cardAt, cardHeight, cardsOf, caughtAt, coinStars, eventOf, gemFallFor, ghostFade, ghostStepFor, harms, healSpace, heartsMost, heartsOf, isSafe, jumpFor, landingOf, lit, luckyStars, newsFor, newsOf, optionsOf, passedAt, preyOf, prizeFor, readFor, rushing, shotEvery, shotFor, spaceRadius, stepFor, struckFor, tumbleFor, waitsUntil, walksOf, wayAt, warpFor, worthOf } from "./TreasureTurn.ts";
import type { Blow, Card, Go, Haunt, Hurt, Item, Treasure } from "./TreasureTurn.ts";

// A Crowd On One Space Stands Wider
const fannedFor = (count: number) => Math.min(46, Math.max(24, count * 5));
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
const badge = 19;
const chipHeight = 44;

const pulseOf = (now: number) => alphas.soft + (1 - alphas.soft) * (0.5 + 0.5 * Math.sin(now / 260));

const disc = (context: CanvasRenderingContext2D, x: number, y: number, radiusX: number, radiusY = radiusX) => {
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
};

// A Small Heap Of Gold Coins
const drawGold = (context: CanvasRenderingContext2D, x: number, y: number, size = 1) => {
    for (const [along, up] of [
        [-9, 5],
        [9, 5],
        [0, 7],
        [-5, -1],
        [6, -1],
        [0, -7],
    ]) {
        context.fillStyle = "#b45309";
        disc(context, x + along * size, y + (up + 2) * size, 8.5 * size, 5 * size);
        context.fill();
        context.fillStyle = colours.warning;
        disc(context, x + along * size, y + up * size, 8.5 * size, 5 * size);
        context.fill();
        context.fillStyle = "rgba(255, 255, 255, 0.45)";
        disc(context, x + (along - 2) * size, y + (up - 1) * size, 3.5 * size, 1.6 * size);
        context.fill();
    }
};

// A Spiral Turning Into Its Middle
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

// Each Special Space Its Own Colour And Sign
const kindLooks: { [kind in SpaceKind]: { colour: string; icon: "star" | "replay" | "gift" | "heart" } } = {
    lucky: { colour: "#0f9d6e", icon: "star" },
    again: { colour: "#db2777", icon: "replay" },
    gift: { colour: "#2f74e0", icon: "gift" },
    heal: { colour: "#e03448", icon: "heart" },
};
const portalFill = "#7c5cf0";

// Every Space A Thick Stone, Specials Painted With Signs
const drawSpaces = (context: CanvasRenderingContext2D, board: Board, kinds: Kinds) => {
    board.spaces.forEach((spot, space) => {
        const kind = kinds[space];
        const portal = twinOf(board, space) !== null;
        const colour = kind ? kindLooks[kind].colour : portal ? portalFill : null;
        // Light From The Top Left Throws Its Shadow Down Right
        for (const [reach, strength] of [[1.24, 0.14], [1.12, 0.18], [1, 0.24]]) {
            context.fillStyle = `rgba(0, 0, 0, ${strength})`;
            disc(context, spot.x + 7, spot.y + 11, spaceRadius * reach, spaceRadius * reach * 0.92);
            context.fill();
        }
        // Its Side, Then Its Top
        context.fillStyle = colour ?? "#4a4f57";
        disc(context, spot.x, spot.y + 5, spaceRadius);
        context.fill();
        context.fillStyle = "rgba(0, 0, 0, 0.45)";
        context.fill();
        const top = context.createRadialGradient(spot.x - 10, spot.y - 13, 4, spot.x, spot.y, spaceRadius * 1.1);
        top.addColorStop(0, colour ? "rgba(255, 255, 255, 0.34)" : "#5b616b");
        top.addColorStop(1, colour ? "rgba(255, 255, 255, 0)" : "#33373e");
        if (colour) {
            context.fillStyle = colour;
            disc(context, spot.x, spot.y, spaceRadius);
            context.fill();
        }
        context.fillStyle = top;
        disc(context, spot.x, spot.y, spaceRadius);
        context.fill();
        context.strokeStyle = colour ? "rgba(255, 255, 255, 0.75)" : "rgba(255, 255, 255, 0.28)";
        context.lineWidth = strokes.hair;
        disc(context, spot.x, spot.y, spaceRadius - 2);
        context.stroke();
        if (kind) drawIcon(context, kindLooks[kind].icon, spot.x, spot.y, 18, "#ffffff");
        else if (portal) drawSwirl(context, spot.x, spot.y);
        else if (space === board.start) drawIcon(context, "flag", spot.x + 1, spot.y, 17, "#ffffff");
        else if (space === board.lair) {
            context.fillStyle = colours.chrome;
            disc(context, spot.x, spot.y, spaceRadius - 7);
            context.fill();
        }
    });
    // The Way Out From The Start Is One Way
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

// A Direction To Pick, A Disc With An Arrow
const drawArrow = (context: CanvasRenderingContext2D, x: number, y: number, angle: number, size: number, colour: string, filled: boolean) => {
    context.save();
    context.translate(x, y);
    context.fillStyle = filled ? colour : colours.popover;
    disc(context, 0, 0, size);
    context.fill();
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

// The Ghost: A Round Head, A Wavy Hem, Two Eyes
const drawGhost = (context: CanvasRenderingContext2D, x: number, y: number, size: number, now: number) => {
    const outline = () => {
        context.moveTo(x - size, y + size);
        context.lineTo(x - size, y - size * 0.2);
        context.arc(x, y - size * 0.2, size, Math.PI, 0);
        context.lineTo(x + size, y + size);
        // Its Hem Ripples As It Floats
        for (let wave = 0; wave < 3; wave++) context.quadraticCurveTo(x + size - (wave + 0.5) * ((size * 2) / 3), y + size * (0.55 + 0.14 * Math.sin(now / 240 + wave * 2)), x + size - (wave + 1) * ((size * 2) / 3), y + size);
        context.closePath();
    };
    drawShadowOf(context, depths.slight, outline);
    context.beginPath();
    outline();
    context.fillStyle = colours.text;
    context.fill();
    context.fillStyle = colours.chrome;
    for (const side of [-1, 1]) {
        disc(context, x + side * size * 0.36, y - size * 0.2, size * 0.16, size * 0.22);
        context.fill();
    }
};

interface Standing {
    point: Point;
    space: number | null;
    alpha: number;

    // When It Last Came Down, For Its Squash And Dust
    landedAt: number | null;
    lift: number;
}

// Pawn Position: Latest Walk Or Jump This Turn, Else Standing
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
    const walked = (now - act.at) / stepFor;
    if (walked < act.path.length) {
        const step = Math.floor(walked);
        const share = walked - step;
        const from = board.spaces[step === 0 ? act.from : act.path[step - 1]];
        const to = board.spaces[act.path[step]];
        return { point: { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }, space: null, alpha: 1, landedAt: null, lift: Math.sin(share * Math.PI) * hop };
    }
    const end = act.path.at(-1) ?? act.from;
    if (act.warp === null) return at(end, 1, landingOf(act));
    // Fades Out On The Portal And In On Its Twin
    const share = (now - landingOf(act)) / warpFor;
    return share < 0.5 ? at(end, 1 - ease(share * 2)) : at(act.warp, ease(share * 2 - 1), landingOf(act) + warpFor / 2);
};

// Where The Ghost Shows, Drifting, Fading Out And In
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

    // The Highest Point Of Its Crowd, For Tags
    top: number;
}

const dustFor = 420;
const squashFor = 220;

// A Token On Its Own Base, Squashed As It Lands
const drawPawn = (context: CanvasRenderingContext2D, pawn: Pawn, now: number) => {
    const { colour } = lookOf(pawn.slot);
    const landed = pawn.landedAt === null ? Infinity : now - pawn.landedAt;
    const squash = landed >= 0 && landed < squashFor ? Math.sin((landed / squashFor) * Math.PI) * 0.22 : 0;
    const foot = pawn.y + standHeight;
    context.save();
    context.globalAlpha *= pawn.alpha;
    // Its Shadow Stays Down While It Hops
    for (const [reach, strength] of [[1.25, 0.16], [1, 0.26]]) {
        context.fillStyle = `rgba(0, 0, 0, ${strength})`;
        context.beginPath();
        context.ellipse(pawn.x + 10 + pawn.lift * 0.5, foot + 8 + pawn.lift * 0.2, (28 - pawn.lift * 0.3) * reach, (11 - pawn.lift * 0.12) * reach, 0.22, 0, Math.PI * 2);
        context.fill();
    }
    context.translate(pawn.x, foot - pawn.lift);
    context.scale(1 + squash * 0.7, 1 - squash);
    context.fillStyle = colours.chrome;
    disc(context, 0, 5, 20, 8);
    context.fill();
    context.fillStyle = colour;
    disc(context, 0, 1, 20, 8);
    context.fill();
    context.fillStyle = colours.hover;
    disc(context, 0, 1, 14, 5);
    context.fill();
    drawMarker(context, pawn.slot, 0, -standHeight - 7, pawnSize);
    context.restore();
    if (landed < 0 || landed >= dustFor) return;
    // Dust Rolls Out From Under It
    const share = landed / dustFor;
    context.save();
    context.globalAlpha *= alphas.faded * (1 - share);
    context.fillStyle = colours.text;
    for (const side of [-1, -0.5, 0.5, 1]) {
        disc(context, pawn.x + side * (18 + 20 * ease(share)), foot + 5 - Math.abs(side) * 2, 6 * (1 - share * 0.5));
        context.fill();
    }
    context.restore();
};

// Small Tag Over A Pawn, The Steps It Has Left
interface Tag {
    slot: number;
    text: string;
    colour: string;
    tint: string | null;
    space: number | null;
    x: number;
    y: number;
}

const nameOf = (view: CursorPartyView, slot: number) => view.players.find((player) => player.slot === slot)?.name ?? "Someone";

const nameHeight = 32;
const namesShown = 3;

// Every Pawn's Name Under It, Yours A Bright You
const drawNames = (context: CanvasRenderingContext2D, view: CursorPartyView, pawns: readonly Pawn[], you: number | undefined, whose: number | undefined) => {
    const groups = new Map<string, Pawn[]>();
    for (const pawn of pawns) {
        const key = pawn.space === null ? `walking ${pawn.slot}` : String(pawn.space);
        groups.set(key, [...(groups.get(key) ?? []), pawn]);
    }
    const weight = (slot: number) => (slot === you ? 0 : slot === whose ? 1 : 2);
    const columns = [...groups.values()]
        .map((group) => {
            const sorted = [...group].sort((one, other) => weight(one.slot) - weight(other.slot) || one.slot - other.slot);
            // A Crowd Names Three, Then Counts The Rest
            const named = sorted.slice(0, sorted.length > namesShown + 1 ? namesShown : sorted.length);
            const rows = named.map(({ slot, alpha }) => ({ text: slot === you ? "You" : fitText(context, nameOf(view, slot), 130, sizes.label, 700), mine: slot === you, alpha }));
            if (named.length < sorted.length) rows.push({ text: `+${sorted.length - named.length}`, mine: false, alpha: 1 });
            const width = Math.max(...rows.map((row) => textWidth(context, row.text, sizes.label, 700))) + 24;
            const x = group.reduce((sum, pawn) => sum + pawn.x, 0) / group.length;
            return { rows, width, height: rows.length * nameHeight, x: Math.min(Math.max(x, gap + width / 2), boardWidth - gap - width / 2), low: Math.max(...group.map((pawn) => pawn.y)), high: Math.min(...group.map((pawn) => pawn.y)), rank: Math.min(...group.map((pawn) => weight(pawn.slot))) };
        })
        .sort((one, other) => one.rank - other.rank);
    const placed: { x: number; y: number; width: number; height: number }[] = [];
    for (const column of columns) {
        const { rows, width, height, x, low, high } = column;
        // Below, Else Above Or Beside, Clear Of Other Names
        const spots = [
            { x: x - width / 2, y: low + standHeight + 18 },
            { x: x - width / 2, y: high - pawnSize * 2 - 14 - height },
            { x: x + 36, y: (low + high - height) / 2 },
            { x: x - 36 - width, y: (low + high - height) / 2 },
        ].map((spot) => ({ ...spot, width, height }));
        const clear = spots.find((spot) => spot.y >= hudHeight && spot.y + height <= boardHeight - hudHeight && spot.x >= gap && spot.x + width <= boardWidth - gap && placed.every((other) => spot.x + width <= other.x || other.x + other.width <= spot.x || spot.y + height <= other.y || other.y + other.height <= spot.y));
        const box = clear ?? spots[0];
        placed.push(box);
        rows.forEach(({ text, mine, alpha: strength }, place) => {
            const wide = textWidth(context, text, sizes.label, 700) + 20;
            const row = { x: box.x + (width - wide) / 2, y: box.y + place * nameHeight, width: wide, height: nameHeight - 2, radius: radii.inner };
            context.globalAlpha = strength;
            drawBoxes(context, [row], { fill: mine ? colours.accent : colours.chrome });
            drawText(context, text, row.x + wide / 2, row.y + row.height / 2 + 1, { size: sizes.label, weight: 700, colour: mine ? colours.chrome : colours.text, align: "center" });
            context.globalAlpha = 1;
        });
    }
};

const tagGap = 6;
const tagWidthOf = (context: CanvasRenderingContext2D, tag: Tag) => 20 + markers.small * 2 + 8 + textWidth(context, tag.text, sizes.label, 700);

// Tags Of Shared Spaces Sit In One Row
const drawTags = (context: CanvasRenderingContext2D, board: Board, tags: readonly Tag[]) => {
    const boxes = tags.map((tag) => {
        const sharing = tag.space === null ? [tag] : tags.filter((other) => other.space === tag.space);
        const widths = sharing.map((other) => tagWidthOf(context, other));
        const total = widths.reduce((sum, width) => sum + width + tagGap, -tagGap);
        const centre = tag.space === null ? tag : board.spaces[tag.space];
        const left = Math.min(Math.max(centre.x - total / 2, edge), boardWidth - edge - total) + widths.slice(0, sharing.indexOf(tag)).reduce((sum, width) => sum + width + tagGap, 0);
        return { x: left, y: tag.y - pawnSize * 2 - 14 - tagHeight, width: tagWidthOf(context, tag), height: tagHeight, radius: radii.inner, tint: tag.tint };
    });
    drawBoxes(context, boxes, { fill: colours.popover });
    tags.forEach((tag, index) => {
        const box = boxes[index];
        drawMarkers(context, [{ slot: tag.slot, x: box.x + 10 + markers.small, y: box.y + tagHeight / 2, size: markers.small }]);
        drawText(context, tag.text, box.x + 10 + markers.small * 2 + 8, box.y + tagHeight / 2 + 1, { size: sizes.label, weight: 700, colour: tag.colour });
    });
};

// A Map Alone, For The Lobby's Preview
export const drawPreview = (context: CanvasRenderingContext2D, id: string): void => {
    const board = boardOf(id);
    drawScenery(context, board, 0);
    drawSpaces(context, board, {});
    const lair = board.spaces[board.lair];
    drawGhost(context, lair.x, lair.y - 4, ghostSize, 0);
};

// What The Board Waits For Or Just Happened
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
    const who = mine ? "You" : nameOf(view, go.slot);
    const said = (text: string) => ({ slot: go.slot, text });
    const cards = cardsOf(treasure, view.players);
    const blow = turn.blows.findLast((each) => each.slot === go.slot);
    if (go.stage === "roll" && blow && now < go.since) return said(`${who} used ${itemTexts[blow.item].title}`);
    if (go.stage === "roll") return said(mine ? (cards.some((card) => !card.idle) ? "Use an item, or click the map to roll" : "Your turn, click to roll") : `${who} ${treasure.slowed.includes(go.slot) ? "is slowed, about to roll" : "is about to roll"}`);
    if (go.stage === "shop") return said(mine ? `Buy one, you have ${countText(view.players.find((player) => player.slot === you)?.score ?? 0, "star")}, or click the map to leave` : `${who} is in the shop`);
    if (go.stage === "choose") return said(go.item === "number" ? (mine ? "Pick your number" : `${who} is picking a number`) : mine ? `Pick a rival for ${itemTexts[go.item!].title}` : `${who} is picking a rival for ${itemTexts[go.item!].title}`);
    if (now < go.rolledAt! + tumbleFor) return said(`${who} ${mine ? "are" : "is"} rolling`);
    const sum = go.dice.reduce((total, die) => total + die, 0);
    const rolled = sum === go.rolled ? sum : `${sum}, so ${countText(go.rolled ?? 0, "step")}`;
    if (go.stage === "pick") {
        const left = go.before === null ? `${who} rolled ${rolled}` : mine ? `${countText(go.left, "step")} left` : `${who} has ${countText(go.left, "step")} left`;
        return said(`${left}, ${mine ? "pick a direction" : "picking a direction"}`);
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
    if (move.found === "gift") return said(move.gift ? `${who} got ${itemTexts[move.gift].title}` : `${who} had a full bag, ${countText(luckyStars, "star")} instead`);
    return said(move.found === "lucky" ? `${who} found ${countText(luckyStars, "star")}` : move.found === "again" ? `${who} ${mine ? "go" : "goes"} again` : move.warp !== null ? `${who} took a portal` : gems ? taken : `${who} rolled ${rolled}`);
};

// Whose Go, Dice Once Read, Next Player; Returns Dice Rest
const drawTurn = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, you: number | undefined, now: number): Point => {
    const turn = treasure.turn!;
    const { slot, text } = sayingOf(view, treasure, you, now);
    // Only Those Still Here Come Next
    const next = turn.next.filter((other) => treasure.pawns[other] !== undefined && view.players.some((player) => player.slot === other && !player.gone));
    const name = next.length ? fitText(context, next[0] === you ? "You" : nameOf(view, next[0]), 170, sizes.label, 700) : "";
    const dieRoom = turn.go?.rolledAt && now >= turn.go.rolledAt + tumbleFor ? turn.go.dice.length * (barDie + 6) - 6 : 0;
    const markerRoom = slot === null ? 0 : markers.card * 2 + 12;
    const wide = textWidth(context, text, sizes.body, 700);
    const nextWide = next.length ? gap * 2 + textWidth(context, "Next", sizes.label) + 12 + textWidth(context, name, sizes.label, 700) + 12 + next.length * (markers.small * 2 + 8) - 8 : 0;
    const width = markerRoom + wide + (dieRoom ? gap + dieRoom : 0) + nextWide;
    const middle = hudHeight / 2;
    let x = (boardWidth - width) / 2;
    if (slot !== null) drawMarkers(context, [{ slot, x: x + markers.card, y: middle, size: markers.card }]);
    x += markerRoom;
    drawText(context, text, x, middle, { size: sizes.body, weight: 700, colour: turn.go?.slot === you && turn.go?.stage !== "walk" ? colours.accent : colours.text });
    x += wide + (dieRoom ? gap : 0);
    const rest = { x: x + barDie / 2, y: middle };
    x += dieRoom;
    if (!next.length) return rest;
    x += gap * 2;
    context.fillStyle = colours.lineStrong;
    context.fillRect(x - gap - 1, middle - 14, 2, 28);
    drawText(context, "Next", x, middle, { size: sizes.label, colour: colours.textSoft });
    x += textWidth(context, "Next", sizes.label) + 12;
    drawText(context, name, x, middle, { size: sizes.label, weight: 700 });
    x += textWidth(context, name, sizes.label, 700) + 12;
    drawMarkers(
        context,
        next.map((other, place) => ({ slot: other, x: x + markers.small + place * (markers.small * 2 + 8), y: middle, size: markers.small })),
    );
    return rest;
};

// The Dice Tumble On Open Ground, Then Glide Up
const drawRoll = (context: CanvasRenderingContext2D, board: Board, go: Go, mine: boolean, rest: Point, now: number) => {
    const rolledAt = go.stage === "roll" || go.stage === "choose" ? null : go.rolledAt;
    const read = rolledAt === null ? 0 : ease((now - rolledAt - tumbleFor - readFor) / dieGlide);
    const count = go.item === "twice" ? 2 : go.item === "triple" ? 3 : 1;
    if (go.stage === "roll" && mine) {
        context.strokeStyle = colours.accent;
        context.lineWidth = strokes.ring;
        context.globalAlpha = pulseOf(now);
        disc(context, board.die.x, board.die.y, dieSize * (0.95 + (count - 1) * 0.6), dieSize * 0.95);
        context.stroke();
        context.globalAlpha = 1;
    }
    const landed = rolledAt === null ? -1 : now - rolledAt - tumbleFor * 0.85;
    for (let die = 0; die < count; die++) {
        const from = { x: board.die.x + (die - (count - 1) / 2) * twinDice * 2, y: board.die.y };
        const pose = poseOf(from, dieSize, now + die * 370, rolledAt === null ? null : rolledAt + die * 370, tumbleFor);
        const glide = (start: number, end: number) => start + (end - start) * read;
        // Dust As It Settles
        if (landed >= 0 && landed < dustFor) {
            context.globalAlpha = alphas.faded * (1 - landed / dustFor);
            context.strokeStyle = colours.text;
            context.lineWidth = strokes.thin;
            disc(context, from.x, from.y + dieSize * 0.5, dieSize * (0.6 + 0.5 * ease(landed / dustFor)), dieSize * (0.2 + 0.16 * ease(landed / dustFor)));
            context.stroke();
            context.globalAlpha = 1;
        }
        drawDie(context, go.dice[die] ?? 6, { ...pose, x: glide(pose.x, rest.x + die * (barDie + 6)), y: glide(pose.y, rest.y), size: glide(dieSize, barDie), tilt: 1 - read });
    }
};

// Item, Number Or Rival Picks, Under Top Bar
const drawCards = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, cards: readonly Card[], page: DrawPage, mine: boolean) => {
    const go = treasure.turn!.go!;
    const under = mine && page.pointer ? cardAt(cards, page.pointer) : undefined;
    const over = under && !under.idle ? cards.indexOf(under) : -1;
    const hover = ease(shownFor("trailCard", over >= 0 ? over : null, page.now) / pressFor);
    context.save();
    context.globalAlpha = ease((page.now - go.since) / fadeFor) * (mine ? 1 : alphas.others);
    drawBoxes(
        context,
        cards.map((card) => ({ ...card, radius: radii.pill })),
        { fill: colours.popover, depth: depths.panel },
    );
    const base = context.globalAlpha;
    cards.forEach((card, place) => {
        const middle = card.y + card.height / 2;
        if (place === over) {
            context.globalAlpha = base * hover;
            drawBoxes(context, [{ ...card, radius: radii.pill, tint: colours.tonal }], { fill: "rgba(0, 0, 0, 0)", depth: null });
        }
        context.globalAlpha = base * (card.idle ? alphas.faded : 1);
        if (card.item || card.shop) {
            const said = card.item ? itemTexts[card.item] : { title: "Shop", short: "Buy an item with stars" };
            if (card.item) drawItem(context, card.item, card.x + 50, middle, 29);
            else {
                context.fillStyle = "#d97706";
                disc(context, card.x + 50, middle, 29);
                context.fill();
                drawIcon(context, "shop", card.x + 50, middle, 21, "#ffffff");
            }
            drawText(context, said.title, card.x + 94, middle - 17, { size: sizes.label, weight: 700, colour: place === over ? colours.accent : colours.text });
            drawText(context, fitText(context, card.idle ?? said.short, card.width - 106, sizes.label), card.x + 94, middle + 17, { size: sizes.label, colour: colours.textSoft });
            if (card.price !== undefined) {
                drawText(context, String(card.price), card.x + card.width - 48, middle - 17, { size: sizes.body, weight: 700, colour: card.idle ? colours.danger : colours.warning, align: "right" });
                drawIcon(context, "star", card.x + card.width - 30, middle - 18, 14, colours.warning);
            }
        } else if (card.number) drawDie(context, card.number, { x: card.x + card.width / 2, y: middle, size: 52, spin: 0, tilt: 0, lift: 0 });
        else if (card.slot !== undefined) {
            drawMarkers(context, [{ slot: card.slot, x: card.x + card.width / 2, y: middle - 16, size: markers.card }]);
            drawText(context, fitText(context, nameOf(view, card.slot), card.width - gap * 2, sizes.label, 700), card.x + card.width / 2, middle + 22, { size: sizes.label, weight: 700, align: "center" });
        }
    });
    context.restore();
};

const eventNames = { coins: "Gold Rain", lights: "Northern Lights", gifts: "Idol's Gift" };
const eventSoon = { coins: "The ship fires gold onto the marked spaces next round", lights: "Every roll counts double next round", gifts: "The idol hands everyone an item next round" };
const eventNow = { coins: `Walk over the gold for ${countText(coinStars, "star")} each`, lights: "Every roll counts double this round", gifts: "The idol handed everyone an item" };
const rushLine = "Gems count double and the ghost is faster";

// Round Opening News Under Top Bar, Clear Of Map
const drawNews = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, now: number) => {
    const turn = treasure.turn!;
    const age = now - turn.openedAt;
    const news = newsOf(treasure);
    if (!news.length || age >= newsFor) return;
    const kind = eventOf(board);
    const lines = news.map((each) => (each === "rush" ? { title: "Final Rush", text: rushLine, colour: colours.warning } : { title: eventNames[kind], text: (each === "soon" ? eventSoon : eventNow)[kind], colour: each === "soon" ? colours.accent : colours.good }));
    const width = Math.max(...lines.map((line) => Math.max(textWidth(context, line.title, sizes.title, 700), textWidth(context, line.text, sizes.body)))) + gap * 4;
    const height = 112;
    const strength = ease(age / fadeFor) * ease((newsFor - age) / fadeFor);
    context.save();
    context.globalAlpha = strength;
    lines.forEach((line, place) => {
        const top = hudHeight + gap + place * (height + gap / 2);
        drawBoxes(context, [{ x: (boardWidth - width) / 2, y: top, width, height, radius: radii.panel }], { fill: colours.popover, depth: depths.panel });
        drawText(context, line.title, boardWidth / 2, top + 38, { size: sizes.title, weight: 700, colour: line.colour, align: "center" });
        drawText(context, line.text, boardWidth / 2, top + 80, { size: sizes.body, colour: colours.text, align: "center" });
    });
    context.restore();
};

// What Holds Or Comes Now, Under The Title
interface Chip extends Point {
    width: number;
    height: number;
    text: string;
    about: string;
    colour: string;
    tint: string | null;
}

const chipsOf = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure): Chip[] => {
    const kind = eventOf(board);
    const event = treasure.event;
    const soon = event !== null && event.round > treasure.round;
    const shown = [
        // The First Round Says The Map Explains Itself
        ...(treasure.round === 1 ? [{ text: "Hover anything to see what it does", about: "Spaces, gems, items, players and the ghost all explain themselves", colour: colours.textSoft, tint: null }] : []),
        ...(rushing(treasure) ? [{ text: "Final Rush", about: rushLine, colour: colours.warning, tint: colours.warningTonal }] : []),
        ...(soon ? [{ text: `${eventNames[kind]} Next`, about: eventSoon[kind], colour: colours.accent, tint: colours.tonal }] : lit(treasure) ? [{ text: eventNames[kind], about: eventNow[kind], colour: colours.good, tint: colours.goodTonal }] : []),
    ];
    return shown.map((chip, place) => ({ ...chip, x: edge, y: hudHeight + gap / 2 + place * (chipHeight + gap / 2), width: textWidth(context, chip.text, sizes.label, 700) + padding * 2, height: chipHeight }));
};

const drawChips = (context: CanvasRenderingContext2D, chips: readonly Chip[]) => {
    drawBoxes(
        context,
        chips.map((chip) => ({ ...chip, radius: radii.pill })),
        { fill: colours.popover },
    );
    for (const chip of chips) drawText(context, chip.text, chip.x + padding, chip.y + chip.height / 2 + 1, { size: sizes.label, weight: 700, colour: chip.colour });
};

// Amber Rings Where Gold Lands Next
const drawMarks = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, now: number) => {
    const event = treasure.event;
    if (!event || event.round <= treasure.round) return;
    context.save();
    context.globalAlpha = pulseOf(now);
    context.strokeStyle = colours.warning;
    context.lineWidth = strokes.thin;
    context.lineCap = "round";
    context.setLineDash([6, 9]);
    for (const space of event.spaces) {
        disc(context, board.spaces[space].x, board.spaces[space].y, spaceRadius + 6);
        context.stroke();
    }
    context.restore();
};

// Where The Cove's Ship Fires From
const gun = { x: 1256, y: 660 };
const blastFor = 600;

// Gold Arcs From The Ship And Glints Where It Lands
const drawShots = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, now: number) => {
    const turn = treasure.turn!;
    turn.shots.forEach((space, index) => {
        const since = now - turn.openedAt - index * shotEvery;
        const spot = board.spaces[space];
        if (since < 0) return;
        if (since < shotFor) {
            const share = since / shotFor;
            drawGold(context, gun.x + (spot.x - gun.x) * share, gun.y + (spot.y - gun.y) * share - Math.sin(share * Math.PI) * 220);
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

const tipWidth = 430;
const tipLine = 32;

const wrapped = (context: CanvasRenderingContext2D, text: string): string[] =>
    text.split(" ").reduce<string[]>((lines, word) => {
        const last = lines.at(-1);
        const longer = last === undefined ? word : `${last} ${word}`;
        if (last === undefined || textWidth(context, longer, sizes.label) > tipWidth) return [...lines, word];
        return [...lines.slice(0, -1), longer];
    }, []);

// Hover Text For What Lies Under The Mouse
interface Tip extends Point {
    key: string;
    title: string;
    text: string | string[];
}

const tipOf = (view: CursorPartyView, board: Board, treasure: Treasure, spot: Point, shown: { pawns: readonly Pawn[]; gems: readonly number[]; ghost: Point; chips: readonly Chip[]; cards: readonly Card[]; pills: readonly number[]; asleep: boolean }): Tip | null => {
    const chip = shown.chips.find((each) => cardAt([each], spot));
    if (chip) return { key: chip.text, title: chip.text, text: chip.about, x: chip.x + chip.width / 2, y: chip.y + chip.height };
    const card = cardAt(shown.cards, spot);
    if (card) return card.shop ? { key: "shop", title: "Shop", text: "Spend the stars you win in mini games on an item, once a go, with new goods every round", x: card.x + card.width / 2, y: card.y + cardHeight } : card.item ? { key: card.item, title: itemTexts[card.item].title, text: itemTexts[card.item].about, x: card.x + card.width / 2, y: card.y + cardHeight } : null;
    const about = (slot: number, at: Point): Tip => {
        const player = view.players.find((each) => each.slot === slot);
        const bag = (treasure.bags[slot] ?? []).map((item) => itemTexts[item].title);
        return { key: `player ${slot}`, title: nameOf(view, slot), text: [countText(treasure.held[slot] ?? 0, "Treasure"), `${heartsOf(treasure, slot)} of ${heartsMost} Hearts`, countText(player?.score ?? 0, "Star"), bag.length ? "Items" : "No Items", ...bag.map((item) => `  ${item}`), ...(treasure.shields.includes(slot) ? ["Shield Is Up"] : []), ...(treasure.mirrors.includes(slot) ? ["Mirror Is Up"] : []), ...(treasure.slowed.includes(slot) ? ["Next Roll Is Halved"] : []), ...(isSafe(treasure, slot) ? ["Safe by the Start"] : [])], ...at };
    };
    const pill = pillBoxes(shown.pills.length).findIndex((box) => cardAt([box], spot));
    if (pill >= 0) return about(shown.pills[pill], { x: spot.x, y: boardHeight - hudHeight - gap * 2 });
    const pawn = [...shown.pawns].reverse().find((each) => apart({ x: each.x, y: each.y - standHeight / 2 }, spot) <= pawnSize + 4);
    if (pawn) return about(pawn.slot, { x: pawn.x, y: pawn.y - 44 });
    if (apart(shown.ghost, spot) <= ghostSize + 6) return { key: "ghost", title: "Ghost", text: shown.asleep ? "Asleep until someone holds 2 treasures" : "Hunts whoever leads and knocks a treasure out of them", x: shown.ghost.x, y: shown.ghost.y - 34 };
    const space = board.spaces.findIndex((each) => apart(each, spot) <= spaceRadius + 4);
    if (space < 0) return null;
    const at = { x: board.spaces[space].x, y: board.spaces[space].y - spaceRadius - 8 };
    const said = (title: string, text: string): Tip => ({ key: `space ${space} ${title}`, title, text, ...at });
    const owner = treasure.traps[space];
    const marked = treasure.event !== null && treasure.event.round > treasure.round && treasure.event.spaces.includes(space);
    if (shown.gems.includes(space)) return said("Gem", `Walk over it for ${countText(worthOf(treasure), "treasure")}, the most treasures wins`);
    const layer = treasure.mines[space];
    if (layer !== undefined) return said(`${nameOf(view, layer)}'s Mine`, `The next rival to stop here loses ${countText(harms.mine!, "heart")}`);
    if (owner !== undefined) return said(`${nameOf(view, owner)}'s Trap`, `The next rival to stop here gives them ${countText(luckyStars, "star")}`);
    if (treasure.coins.includes(space)) return said("Gold", `Walk over it for ${countText(coinStars, "star")}`);
    if (marked) return said("Gold Lands Here", `The ship fires gold here as the next round opens, worth ${countText(coinStars, "star")}`);
    const kind = treasure.kinds[space];
    if (kind === "gift") return said("Gift", "Land here for a random item, use it before one of your next rolls");
    if (kind === "lucky") return said("Lucky Space", `Land here for ${countText(luckyStars, "star")}`);
    if (kind === "heal") return said("Healing Space", `Land here to get ${countText(healSpace, "heart")} back`);
    if (kind === "again") return said("Roll Again", "Land here and you have another go at once");
    if (twinOf(board, space) !== null) return said("Portal", "Land here to step out of the other portal");
    if (board.lane.includes(space)) return said(space === board.start ? "Start" : "Way Out", "Nobody can hurt you here, and once out nobody walks back in. At 0 hearts you wake up at the start");
    if (space === board.lair) return said("Ghost's Lair", "The ghost sleeps here between hunts");
    return null;
};

const drawTip = (context: CanvasRenderingContext2D, tip: Tip | null, now: number) => {
    const strength = ease(shownFor("trailTip", tip?.key ?? null, now) / pressFor);
    if (!tip) return;
    const lines = [tip.text].flat().flatMap((line) => wrapped(context, line));
    const width = Math.max(textWidth(context, tip.title, sizes.label, 700), ...lines.map((line) => textWidth(context, line, sizes.label))) + padding * 2;
    const height = (lines.length + 1) * tipLine + gap * 1.5;
    const above = tip.y - height - gap / 2 > hudHeight;
    const box = { x: Math.min(Math.max(tip.x - width / 2, gap), boardWidth - gap - width), y: above ? tip.y - height - gap / 2 : tip.y + gap / 2 + (tip.y < hudHeight * 3 ? 0 : spaceRadius * 2), width, height, radius: radii.pill };
    context.save();
    context.globalAlpha = strength;
    drawBoxes(context, [box], { fill: "rgba(30, 30, 30, 0.96)", depth: depths.panel });
    drawText(context, tip.title, box.x + padding, box.y + gap * 0.75 + tipLine / 2, { size: sizes.label, weight: 700, colour: colours.accent });
    lines.forEach((line, place) => drawText(context, line, box.x + padding, box.y + gap * 0.75 + tipLine * (place + 1.5), { size: sizes.label, colour: colours.text }));
    context.restore();
};

// A Gem Falls Down A Beam, Returns Its Height
const drawGemFall = (context: CanvasRenderingContext2D, x: number, y: number, age: number): number => {
    const share = age / gemFallFor;
    if (share >= 1.9) return 0;
    const beam = context.createLinearGradient(0, hudHeight, 0, y);
    beam.addColorStop(0, alpha(colours.warning, 0));
    beam.addColorStop(1, alpha(colours.warning, 0.55));
    context.save();
    context.globalAlpha *= Math.min(1, share * 5) * Math.min(1, (1.9 - share) / 0.6);
    context.fillStyle = beam;
    context.beginPath();
    context.moveTo(x - 10, hudHeight);
    context.lineTo(x + 10, hudHeight);
    context.lineTo(x + 30, y);
    context.ellipse(x, y, 30, 12, 0, 0, Math.PI);
    context.lineTo(x - 10, hudHeight);
    context.fill();
    const landed = (share - 0.6) / 1.1;
    if (landed > 0 && landed < 1) {
        context.strokeStyle = colours.warning;
        context.lineWidth = strokes.bold * (1 - landed) + 1;
        disc(context, x, y, spaceRadius + 60 * ease(landed), (spaceRadius + 60 * ease(landed)) * 0.6);
        context.stroke();
        for (let spark = 0; spark < 8; spark++) drawShape(context, "star", x + Math.cos((spark * Math.PI) / 4) * 64 * ease(landed), y + Math.sin((spark * Math.PI) / 4) * 46 * ease(landed) - 14 * landed, 8, colours.warning, 1 - landed);
    }
    context.restore();
    // Down By 60%, Then One Small Bounce
    if (share < 0.6) return (1 - (share / 0.6) ** 2) * Math.max(160, y - hudHeight);
    return share < 1 ? Math.sin(((share - 0.6) / 0.4) * Math.PI) * 26 : 0;
};

// What Just Happened To A Pawn, On A Pill
const saidFor = 1400;
const drawSaid = (context: CanvasRenderingContext2D, text: string, x: number, y: number, age: number, colour: string) => {
    if (age < 0 || age >= saidFor) return;
    const width = textWidth(context, text, sizes.label, 700) + padding * 2;
    const middle = Math.min(boardWidth - gap - width / 2, Math.max(gap + width / 2, x));
    const top = Math.max(hudHeight + gap, y - 20 - 16 * ease(age / fadeFor));
    const base = context.globalAlpha;
    context.globalAlpha = base * Math.min(1, age / fadeFor, (saidFor - age) / (fadeFor * 2));
    drawBoxes(context, [{ x: middle - width / 2, y: top, width, height: 40, radius: radii.pill, tint: colour === colours.danger ? colour : null }], { fill: colours.chrome });
    drawText(context, text, middle, top + 21, { size: sizes.label, weight: 700, colour: colour === colours.danger ? "#ffffff" : colour, align: "center" });
    context.globalAlpha = base;
};

// Items Flying At Rivals And What They Did There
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
                // The Sky Darkens First
                context.fillStyle = alpha("#0b1020", 0.5 * ease(share));
                context.fillRect(0, hudHeight, boardWidth, boardHeight - hudHeight);
                continue;
            }
            for (const { space, slot } of near ? [{ space: blow.from, slot: -1 }] : blow.struck.filter((each) => each.slot !== blow.slot)) {
                const to = board.spaces[space];
                const at = (part: number) => ({ x: from.x + (to.x - from.x) * part, y: from.y - 20 + (to.y - from.y) * part - Math.sin(part * Math.PI) * 150 });
                for (let puff = 7; puff > 0; puff--) {
                    const spot = at(Math.max(0, share - puff * 0.035));
                    context.fillStyle = alpha("#ffffff", 0.3 * (1 - puff / 8));
                    disc(context, spot.x, spot.y, 14 - puff);
                    context.fill();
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
            // Everything It Reaches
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
                context.strokeStyle = bad ? colours.danger : colours.good;
                context.lineWidth = strokes.bold;
                disc(context, spot.x, spot.y - 8, 22 + 60 * ease(share));
                context.stroke();
                if (storm) {
                    // A Bolt From The Sky Down To It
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
            const text = guard ? (guard === "mirror" ? "Sent Back" : "Blocked") : hurt ? (hurt.out ? "Knocked Out" : `-${countText(hurt.hearts, "Heart")}`) : taken ? `Lost ${taken}` : "Slowed";
            drawSaid(context, text, spot.x, spot.y - spaceRadius - 34 - (index % 2) * 10, since, bad ? colours.danger : colours.good);
        });
    }
};

// Hearts As They Show Now, Changing As Each Blow Lands
const heartsNow = (treasure: Treasure, slot: number, now: number): number => {
    const turn = treasure.turn;
    const changes: { at: number; hurt: Hurt }[] = [
        ...(turn?.blows ?? []).flatMap((blow) => blow.struck.flatMap((each) => (each.slot === slot && each.hurt ? [{ at: blow.lands, hurt: each.hurt }] : []))),
        ...(turn?.moves ?? []).flatMap((move) => (move.slot === slot && move.hurt ? [{ at: landingOf(move), hurt: move.hurt }] : [])),
    ].sort((one, other) => one.at - other.at);
    const coming = changes.find((change) => now < change.at);
    if (coming) return coming.hurt.before;
    // None Left Until They Wake At The Start
    const last = changes.at(-1);
    return last?.hurt.out && now < last.at + struckFor ? 0 : heartsOf(treasure, slot);
};

// The Way Ahead: A Lit Road Running Forward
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

// The Board Between Mini Games: Map, Pieces, Go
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
    // Own Kinds Alone, So New Traps Never Repaint Them
    // The Lights Hang Behind The Spaces
    if (turn && lit(treasure)) drawAurora(context, now, ease((now - turn.openedAt) / newsFor));
    drawLayer(context, "spaces", `${board.id} ${JSON.stringify(treasure.kinds)}`, (layer) => drawSpaces(layer, board, treasure.kinds));
    drawMarks(context, board, treasure, now);
    // Gold Shows Once It Landed, Until A Pawn Reaches It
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
    // A Gem Taken Shows Until Its Pawn Is There
    const takes = moves.flatMap((move) => move.took.map((take) => ({ ...take, slot: move.slot, worth: move.worth })));
    const pending = takes.filter((take) => now < take.at);
    const unseen = [...pending.flatMap((take) => (take.drop === null ? [] : [take.drop])), ...(haunt && haunt.drop !== null && now < caughtAt(haunt) ? [haunt.drop] : [])];
    const gems = [...treasure.gems.filter((gem) => !unseen.includes(gem)), ...pending.map((take) => take.gem).filter((gem) => !unseen.includes(gem))];
    const worth = worthOf(treasure);
    // How Long Each Lay There, New Ones Fall
    const lain = new Map(board.spaces.map((_, space) => [space, shownFor(`gem ${space}`, gems.includes(space) ? treasure.board : null, now)]));
    for (const gem of gems) drawGlow(context, board.spaces[gem].x, board.spaces[gem].y, spaceRadius * (worth > 1 ? 2.2 : 1.7), colours.warning);
    for (const gem of gems) {
        const { x, y } = board.spaces[gem];
        const bob = Math.sin(now / 520 + gem) * 2.5;
        const up = drawGemFall(context, x, y, lain.get(gem)!);
        drawGem(context, x, y + 1 + bob - up, gemReach * (up > 0 ? 1.25 : 1));
        if (worth > 1) drawText(context, `x${worth}`, x + 22, y - 20, { size: sizes.label, weight: 700, colour: colours.warning, align: "center" });
    }
    // The Hovered Or Walked Way Drawn
    const players = view.players.filter((player) => !player.gone && treasure.pawns[player.slot] !== undefined);
    const ringed = go?.slot === you ? colours.accent : colours.text;
    const choosing = go?.stage === "pick" && now >= go.rolledAt! + tumbleFor && treasure.pawns[go.slot] !== undefined;
    const options = choosing ? optionsOf(treasure, go) : [];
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
    // Where The Steps Left Could End That Way
    for (const end of walked ? [walked.path.at(-1)!] : under ? endsOf(board, from, under.path[0], go!.left) : []) {
        context.globalAlpha = walked ? 1 : strength;
        const spot = board.spaces[end];
        drawGlow(context, spot.x, spot.y, 74, colours.accent);
        context.strokeStyle = ringed;
        context.lineWidth = strokes.bold;
        disc(context, spot.x, spot.y, spaceRadius + 5 + 2 * Math.sin(now / 200));
        context.stroke();
        // A Flag Says The Walk Can End Here
        if (!walked) {
            const up = spot.y - spaceRadius - 24 + 4 * Math.sin(now / 200);
            context.fillStyle = ringed;
            disc(context, spot.x, up, 17);
            context.fill();
            drawIcon(context, "flag", spot.x + 1, up, 13, colours.chrome);
        }
    }
    context.globalAlpha = 1;
    // Hunting Until The Catch Lands, Asleep After
    const caught = haunt && now < caughtAt(haunt) ? haunt.caught : null;
    const resting = caught === null && treasure.round <= treasure.ghost.restsUntil;
    const prey = caught !== null ? (view.players.find((player) => player.slot === caught) ?? null) : preyOf(treasure, view.players);
    const ghost = ghostAt(board, haunt, treasure.ghost.at, now);
    // Pawns Fan Round A Shared Space, Whose Go On Top
    const standing = players.map((player) => ({ slot: player.slot, away: player.away, ...pawnAt(board, treasure, player.slot, now) }));
    const first = (slot: number) => Number(slot === go?.slot);
    const pawns = standing
        .map((pawn): Pawn => {
            const sharing = pawn.space === null ? [] : standing.filter((other) => other.space === pawn.space).sort((one, other) => first(other.slot) - first(one.slot));
            const fanned = sharing.length < 2 ? 0 : fannedFor(sharing.length);
            const angle = (sharing.indexOf(pawn) * Math.PI * 2) / Math.max(1, sharing.length) - Math.PI / 2;
            return { slot: pawn.slot, space: pawn.space, x: pawn.point.x + Math.cos(angle) * fanned, y: pawn.point.y + Math.sin(angle) * fanned, lift: pawn.lift, alpha: pawn.alpha * (pawn.away ? alphas.soft : 1), landedAt: pawn.landedAt, top: pawn.point.y - fanned };
        })
        .sort((one, other) => first(one.slot) - first(other.slot) || one.y - other.y);
    const ring = (slot: number | undefined, colour: string, reach: number, dash: number[]) => {
        const pawn = pawns.find((each) => each.slot === slot);
        if (!pawn) return;
        context.strokeStyle = colour;
        context.lineWidth = strokes.thin;
        context.setLineDash(dash);
        disc(context, pawn.x, pawn.y + standHeight, pawnSize + reach, (pawnSize + reach) * 0.5);
        context.stroke();
        context.setLineDash([]);
    };
    if (prey && !resting) ring(prey.slot, colours.danger, 16, [6, 8]);
    ring(go?.slot, ringed, 10 + Math.sin(now / 260) * 2, []);
    // A Soft Light Under Your Own Pawn
    const own = pawns.find((pawn) => pawn.slot === you);
    if (own) drawGlow(context, own.x, own.y, 62 + 8 * Math.sin(now / 400), colours.accent);
    // Whose Steps Show Wears Its Name Up There
    const stepping = choosing || walked ? go?.slot : undefined;
    drawNames(
        context,
        view,
        pawns.filter((pawn) => pawn.slot !== stepping),
        you,
        go?.slot,
    );
    for (const pawn of pawns) drawPawn(context, pawn, now);
    // A Bubble Round Everyone Shielded
    for (const pawn of pawns) {
        if (!treasure.shields.includes(pawn.slot)) continue;
        context.globalAlpha = pawn.alpha;
        context.fillStyle = colours.tonal;
        context.strokeStyle = colours.accent;
        context.lineWidth = strokes.hair;
        disc(context, pawn.x, pawn.y - 4 - pawn.lift, pawnSize + 12);
        context.fill();
        context.stroke();
        context.globalAlpha = 1;
    }
    // What Else Holds For A Pawn, On Its Shoulder
    for (const pawn of pawns) {
        const held: Item[] = [...(treasure.mirrors.includes(pawn.slot) ? ["mirror" as const] : []), ...(treasure.slowed.includes(pawn.slot) ? ["slow" as const] : [])];
        held.forEach((item, index) => drawItem(context, item, pawn.x + 24, pawn.y - 34 + index * 24 - pawn.lift, 11));
    }
    const asleep = resting || (!prey && !haunt);
    const ghostSpot = { x: ghost.point.x, y: ghost.point.y - 4 + Math.sin(now / 420) * 3 };
    context.globalAlpha = ghost.alpha * (asleep ? alphas.soft : 1);
    drawGhost(context, ghostSpot.x, ghostSpot.y, ghostSize, now);
    context.globalAlpha = 1;
    if (turn) drawShots(context, board, treasure, now);
    if (turn) drawBlows(context, board, turn.blows, now);
    if (turn && treasure.event?.round === treasure.round && eventOf(board) === "gifts") drawIdolGold(context, now - turn.openedAt);
    // Over A Pawn, The Steps It Has Left
    const tags = pawns.flatMap((pawn): Tag[] => {
        const place = { slot: pawn.slot, space: pawn.space, x: pawn.x, y: pawn.top };
        if (pawn.slot !== go?.slot || go.rolled === null || now < go.rolledAt! + tumbleFor) return [];
        const left = go.left + (walked ? walked.path.length - Math.max(0, Math.floor((now - walked.at) / stepFor)) : 0);
        return left > 0 ? [{ ...place, y: place.y - (choosing ? arrowSize * 1.6 : 0), text: `${pawn.slot === you ? "You" : fitText(context, nameOf(view, pawn.slot), 130, sizes.label, 700)}, ${left} Left`, colour: colours.text, tint: pawn.slot === you ? colours.tonal : null }] : [];
    });
    drawTags(context, board, tags);
    // Over A Crowd On The Same Space Too
    for (const option of options) {
        const spot = arrowOf(board, from, option);
        const next = board.spaces[option.path[0]];
        const grown = option === under ? 1 + 0.2 * strength : 1 + 0.08 * Math.sin(now / 260);
        drawArrow(context, spot.x, spot.y, Math.atan2(next.y - board.spaces[from].y, next.x - board.spaces[from].x), arrowSize * grown, ringed, option === under);
    }
    context.globalAlpha = 1;
    // What Each Pawn Found, Rising As It Lands
    for (const move of moves) {
        const spot = board.spaces[move.path.at(-1) ?? move.from];
        const bad = move.found === "trap" || move.found === "mine";
        const text = bad ? (move.blocked ? "Blocked" : move.hurt ? (move.hurt.out ? "Knocked Out" : `-${countText(move.hurt.hearts, "Heart")}`) : "Trapped") : move.found === "heal" ? (move.hurt?.hearts ? `+${countText(-move.hurt.hearts, "Heart")}` : "Full Hearts") : move.found === "again" ? "Roll Again" : move.found === "lucky" || (move.found === "gift" && !move.gift) ? `+${countText(luckyStars, "Star")}` : move.gift ? itemTexts[move.gift].title : null;
        if (text) drawSaid(context, text, spot.x, spot.y - spaceRadius - 30, now - landingOf(move), bad && !move.blocked ? colours.danger : lookOf(move.slot).colour);
        for (const space of move.coins) drawSaid(context, `+${countText(coinStars, "Star")}`, board.spaces[space].x, board.spaces[space].y - spaceRadius - 8, now - passedAt(move, space), colours.warning);
        // Star Trail Leaves A Star On Every Step
        if (move.stars) for (const space of move.path) {
            const age = (now - passedAt(move, space)) / trailFor;
            if (age >= 0 && age < 1) drawShape(context, "star", board.spaces[space].x, board.spaces[space].y - 40 * ease(age), 13, colours.warning, 1 - age);
        }
    }
    if (haunt && haunt.caught !== null) {
        const spot = board.spaces[haunt.path.at(-1) ?? haunt.from];
        drawSaid(context, haunt.blocked ? "Blocked" : "-1", spot.x, spot.y - spaceRadius - 30, now - caughtAt(haunt), haunt.blocked ? lookOf(haunt.caught).colour : colours.danger);
    }
    // Treasures On The Pills, Changing As Each Gem Arrives
    const flying = takes.filter((take) => now < take.at + gemFlight);
    const heldNow = (slot: number) => (treasure.held[slot] ?? 0) - flying.filter((take) => take.slot === slot).reduce((sum, take) => sum + take.worth, 0) + (haunt && haunt.caught === slot && !haunt.blocked && now < caughtAt(haunt) ? 1 : 0);
    const ranked = view.players.filter((player) => !player.gone && !player.watching).sort((one, other) => heldNow(other.slot) - heldNow(one.slot) || other.score - one.score || one.slot - other.slot);
    const scores = ranked.map((player) => ({ slot: player.slot, name: player.name, value: String(heldNow(player.slot)), away: player.away }));
    drawHud(context, { title, progress: `Game ${view.number} of ${view.total}`, endsAt: waitsUntil(treasure, now), now, scores, you });
    if (!turn) return;
    // Items Each Holds, On The Corner Of Their Pill
    const pills = pillBoxes(ranked.length);
    ranked.forEach((player, place) => {
        // Hearts On The Left Corner, Counted When Pills Are Narrow
        const hearts = heartsNow(treasure, player.slot, now);
        const [left, top] = [pills[place].x + 12, pills[place].y - 8];
        if (pills[place].width < 250) {
            drawIcon(context, "heart", left, top, 12, colours.danger);
            drawText(context, String(hearts), left + 16, top + 1, { size: 20, weight: 700 });
        } else for (let heart = 0; heart < heartsMost; heart++) drawIcon(context, "heart", left + heart * 21, top, 11, heart < hearts ? colours.danger : "rgba(0, 0, 0, 0.55)");
        (treasure.bags[player.slot] ?? []).forEach((item, index) => {
            const [x, y] = [pills[place].x + pills[place].width - badge - 4 - index * (badge * 2 + 4), pills[place].y - 6];
            const prize = turn.prizes.some((each) => each.slot === player.slot && each.item === item) ? now - turn.openedAt : Infinity;
            const grown = prize < prizeFor ? 1 + 0.9 * Math.sin((prize / prizeFor) * Math.PI) : 1;
            drawBoxes(context, [{ x: x - badge * grown, y: y - badge * grown, width: badge * 2 * grown, height: badge * 2 * grown, radius: badge * grown }], { fill: colours.surface });
            drawItem(context, item, x, y, 17 * grown);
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
        // Sparks Where It Was Lifted
        for (let spark = 0; spark < 8; spark++) {
            const angle = (spark * Math.PI) / 4 + 0.3;
            drawShape(context, "star", from.x + Math.cos(angle) * 60 * ease(share), from.y + Math.sin(angle) * 60 * ease(share), 6, colours.warning, 1 - ease(share));
        }
    }
    // Your Own Hit Reddens The Rim
    for (const blow of turn.blows) if (blow.struck.some((each) => each.slot === you && each.hurt)) drawRim(context, colours.danger, now < blow.lands ? 0 : 1 - ease((now - blow.lands) / struckFor));
    const chips = chipsOf(context, board, treasure);
    drawChips(context, chips);
    const rest = drawTurn(context, view, treasure, you, now);
    const cards = cardsOf(treasure, view.players);
    if (go) drawRoll(context, board, go, go.slot === you, rest, now);
    if (go && cards.length) drawCards(context, view, treasure, cards, page, go.slot === you);
    drawNews(context, board, treasure, now);
    drawTip(context, page.pointer ? tipOf(view, board, treasure, page.pointer, { pawns, gems, ghost: ghostSpot, chips, cards, pills: ranked.map((player) => player.slot), asleep }) : null, now);
};

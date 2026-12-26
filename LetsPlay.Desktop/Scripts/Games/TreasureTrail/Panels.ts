import type { DrawPage, Point } from "../Contract.ts";
import { apart, clamp, isIn, mix, smooth } from "../Geometry.ts";
import { drawIcon } from "../Icons.ts";
import type { Icon } from "../Icons.ts";
import { drawLook, drawMarker, lookOf, wornBy } from "../Players.ts";
import { disc, line, ring, shape, traceCurve } from "../Scenery.ts";
import type { Spot } from "../Scenery.ts";
import { alphas, boardHeight, boardWidth, castShadows, colours, countText, deepOf, depths, drawBoxes, drawGlow, drawRim, drawSlab, drawStill, drawText, drawWord, ease, edge, fadeFor, fitText, gap, glideOf, hudHeight, medals, named, paces, pillsAt, plainOf, plates, pressFor, radii, ringGap, scoresAt, shadeOf, shownFor, sizes, slabs, strokes, swell, textWidth, tileGap } from "../Theme.ts";
import type { Box } from "../Theme.ts";
import { noteThing } from "../Toy/Light.ts";
import { isFinding, layAhead } from "../Toy/Toys.ts";
import { drawAlong } from "../Toy/TrailProps.ts";
import { bounceIn, drawBurst } from "../Toon.ts";
import type { CursorPartyView } from "../CursorParty/CursorParty.ts";
import { statusOf } from "../CursorParty/Scoreboard.ts";
import type { Tip } from "../CursorParty/Tip.ts";
import { balanced, drawTip } from "../CursorParty/Tip.ts";
import type { BoardEvent } from "./Boards/Board.ts";
import { drawToken } from "./Bursts.ts";
import { drawDie, poseOf, whirledOf } from "./Die.ts";
import type { Pawn } from "./Draw.ts";
import { duelGone, duelStars, duelUntil } from "./Duel.ts";
import { springy } from "./Duels/Stage.ts";
import { drawEmblem } from "./Emblems.ts";
import type { Emblem } from "./Emblems.ts";
import { drawChest, drawKey, drawMerchant } from "./Finds.ts";
import { drawItem, itemTexts, toneOf } from "./Items.ts";
import { boardOf, endsOf, twinOf } from "./Map.ts";
import type { Board, SpaceKind, Step } from "./Map.ts";
import { drawPicture } from "./Pictures.ts";
import { drawLever } from "./Shows.ts";
import { drawBand, rockets } from "./Strikes.ts";
import { drawProp, drawTrap } from "./Props.ts";
import { between, dropped, grabFor, healedAt, mouthOf, part, settleFor, takesOf, tokenFor, tossOf, trayOf } from "./Motions.ts";
import { arrowOf, bagMost, cardAt, cardsOf, cardTop, caughtAt, chestComes, chestHolds, coinStars, eventOf, harms, healSpace, heartsMost, heartsOf, isSafe, items, landingOf, luckyStars, merchantStars, newsFor, newsOf, optionsOf, passedAt, preyOf, priceOf, readFor, roadsFor, rushing, soonFor, spaceRadius, struckFor, tumbleFor, walksOf, wayAt, worthOf } from "./Turn.ts";
import type { Card, Go, Hurt, Item, Treasure, Turn } from "./Turn.ts";

export const pawnSize = 18;

export const gemReach = 18;

export const dustFor = 420;

export const standHeight = 10;

export const ghostSize = 24;

const badge = 16;

export const pulseOf = (now: number) => alphas.soft + (1 - alphas.soft) * (0.5 + 0.5 * Math.sin(now / 260));

export const kindLooks: { [kind in SpaceKind]: { colour: string; icon: Icon } } = {
    lucky: { colour: "#0c7d45", icon: "star" },
    again: { colour: "#db2777", icon: "replay" },
    gift: { colour: "#1d4fd0", icon: "gift" },
    heal: { colour: "#b81d2b", icon: "heart" },
    shop: { colour: "#c2590c", icon: "shop" },
};

const white = "#ffffff";

const struck = (age: number, by = 0.35) => (age < 0 || age > 900 ? 1 : 1 + by * Math.exp(-age / 130) * Math.cos(age / 45));

const drawFrame = (context: CanvasRenderingContext2D, x: number, y: number, reach: number, colour: string, body?: string) => drawSlab(context, { x: x - reach, y: y - reach, width: reach * 2, height: reach * 2 + slabs.lip, radius: reach }, colour, { body });

interface Seat extends Box {
    slot: number;
}

export const seatsOf = (slots: readonly number[]): Seat[] => {
    const width = Math.min(plates.most, (boardWidth - plates.edge * 2 - (slots.length - 1) * plates.gap) / slots.length);
    const left = (boardWidth - slots.length * (width + plates.gap) + plates.gap) / 2;
    return slots.map((slot, place) => ({ slot, x: left + place * (width + plates.gap), y: boardHeight - plates.low - plates.tall, width, height: plates.tall, radius: slabs.radius }));
};

type Part = readonly [x: number, y: number, reach: number, size: number];

const partsOf = (width: number): { [part in "portrait" | "medal" | "name" | "gem" | "star" | "heart" | "socket"]: Part } => {
    if (width < plates.wide) return { portrait: [29, 14, 26, 14], medal: [50, 35, 11, 16], name: [62, 14, width - 70, 20], gem: [73, 34, 11, 24], star: [136 + (width - 182) * 0.5, 34, 9, 21], heart: [18, 54, 9, 20], socket: [width - 60, 54, 9.5, 22.5] };
    const more = (width - plates.wide) / (plates.most - plates.wide);
    const [hearts, holes] = [mix(18, 22, more), mix(26, 36, more)];
    const first = width - 17 - hearts * 4;
    return {
        portrait: [38, 19, 36, 20],
        medal: [66, 47, 14, 20],
        name: [88, 19, first - 103, mix(24, 27, more)],
        gem: [mix(101, 105, more), 47, mix(14, 16, more), mix(33, 37, more)],
        star: [mix(172, 203, more), 47, mix(12, 14, more), mix(26, 31, more)],
        heart: [first, mix(20, 17, more), mix(8.5, 10.5, more), hearts],
        socket: [width - mix(19, 23, more) - holes * 2, mix(46, 47, more), mix(12, 16, more), holes],
    };
};

const staleAfter = 500;
const tallies = new Map<string, { value: number; was: number; since: number; seen: number }>();
const countedAt = ({ value, was, since }: { value: number; was: number; since: number }, now: number) => Math.round(mix(was, value, ease((now - since) / paces.count)));

const tallyOf = (key: string, value: number, now: number) => {
    const last = tallies.get(key);
    const tally = last && now >= last.seen && now - last.seen < staleAfter ? { ...last, seen: now } : { value, was: value, since: -Infinity, seen: now };
    if (tally.value !== value) Object.assign(tally, { value, was: countedAt(tally, now), since: now });
    tallies.set(key, tally);
    return { shown: countedAt(tally, now), was: tally.was, gain: value - tally.was, age: now - tally.since };
};

interface Change {
    slot: number;
    what: "gem" | "star" | "heart";
    amount: number;
    at: number;
    from: Point | null;
}

const isItem = (text: string | null | undefined): text is Item => Boolean(text && text in itemTexts);

export const changesOf = (treasure: Treasure): Change[] => {
    const { turn } = treasure;
    if (!turn) return [];
    const { spaces, spec } = boardOf(treasure.board);
    const gain = (slot: number, what: Change["what"], amount: number, at: number, from: number): Change[] => Array.from({ length: amount }, (_, index) => ({ slot, what, amount: 1, at: at + paces.fly + index * paces.flyEvery, from: { x: spaces[from].x + (index - (amount - 1) / 2) * 36, y: spaces[from].y } }));
    const loss = (slot: number, what: Change["what"], amount: number, at: number): Change[] => (amount ? [{ slot, what, amount: -amount, at, from: null }] : []);
    const hearts = (slot: number, hurt: Hurt | null, at: number, from: number): Change[] => (!hurt ? [] : hurt.hearts < 0 ? gain(slot, "heart", -hurt.hearts, at, from) : hurt.drop === null ? [] : loss(slot, "gem", 1, at + struckFor));
    const { moves, uses, haunt, duel } = turn;
    const beaten = duel?.slots.find((slot) => duel.winner !== null && slot !== duel.winner);
    return [
        ...moves.flatMap((move) => {
            const { slot, path, stars, found, paid, owner } = move;
            const [end, lands] = [path.at(-1) ?? move.from, landingOf(move)];
            return [
                ...takesOf([move]).flatMap(({ at, lies }) => gain(slot, "gem", move.worth, at, lies)),
                ...path.filter((_, step) => stars && step % 2 === (stars * 2 > path.length ? 0 : 1)).flatMap((space) => gain(slot, "star", 1, passedAt(move, space), space)),
                ...move.coins.flatMap((space) => gain(slot, "star", coinStars, passedAt(move, space), space)),
                ...(move.ride ? loss(slot, "star", spec.trick.ride!.stars, move.at) : []),
                ...(move.bought === null ? [] : [...loss(slot, "star", merchantStars, passedAt(move, move.bought)), ...gain(slot, "gem", 1, passedAt(move, move.bought), move.bought)]),
                ...(move.chest === null ? [] : gain(slot, "gem", chestHolds, passedAt(move, move.chest), move.chest)),
                ...(found === "lucky" || found === "spare" ? gain(slot, "star", luckyStars, lands, end) : []),
                ...(found === "trap" ? [...loss(slot, "star", paid, lands), ...gain(owner!, "star", paid, lands, end)] : []),
                ...hearts(slot, move.hurt, lands, end),
            ];
        }),
        ...uses.flatMap((use) => {
            const { slot, from, lands, prize, struck } = use;
            const shot = (changes: Change[]) => (prize ? changes.map((change) => ({ ...change, from: trayOf(spaces[from]) })) : changes);
            const changed = struck.flatMap((each) => {
                const what = each.loot?.includes("Star") ? "star" : "gem";
                const taken = !each.loot || isItem(each.loot) ? 0 : parseInt(each.loot);
                return [...shot(hearts(each.slot, each.hurt, healedAt(use, each), each.space)), ...loss(each.slot, what, taken, each.at), ...gain(slot, what, taken, each.at + grabFor, from)];
            });
            return [...changed, ...(!prize || isItem(prize) || prize.includes("Heart") ? [] : shot(gain(slot, prize.includes("Star") ? "star" : "gem", parseInt(prize), lands, from)))];
        }),
        ...(haunt && haunt.caught !== null && !haunt.blocked ? loss(haunt.caught, "gem", 1, caughtAt(haunt)) : []),
        ...(duel && beaten !== undefined ? [...loss(beaten, "star", duel.stars, duelGone(duel)), ...gain(duel.winner!, "star", duel.stars, duelGone(duel), treasure.pawns[beaten] ?? 0)] : []),
    ];
};

export const amountAt = (value: number, changes: readonly Change[], slot: number, what: Change["what"], now: number): number => Math.max(0, value - changes.reduce((sum, change) => sum + (change.slot === slot && change.what === what && now < change.at ? change.amount : 0), 0));

export const heartsNow = (treasure: Treasure, slot: number, now: number): number => {
    const { uses = [], moves = [] } = treasure.turn ?? {};
    const hits = [
        ...uses.flatMap((use) => use.struck.flatMap((each) => (each.slot === slot && each.hurt ? [{ at: healedAt(use, each), hurt: each.hurt }] : []))),
        ...moves.flatMap((move) => (move.slot === slot && move.hurt ? [{ at: landingOf(move), hurt: move.hurt }] : [])),
    ].sort((one, other) => one.at - other.at);
    const coming = hits.find(({ at, hurt }) => now < at + (hurt.hearts < 0 ? paces.fly - (hurt.hearts + 1) * paces.flyEvery : 0));
    if (coming) return coming.hurt.before + Math.max(0, Math.floor((now - coming.at - paces.fly) / paces.flyEvery) + 1);
    const last = hits.at(-1);
    return last?.hurt.out && now < last.at + struckFor ? 0 : heartsOf(treasure, slot);
};

export const bagNow = (treasure: Treasure, slot: number, now: number): Item[] => {
    const uses = treasure.turn?.uses ?? [];
    const loot = uses.flatMap((use) => use.struck.flatMap((each) => (isItem(each.loot) ? [{ item: each.loot, to: use.slot, of: each.slot, at: each.at }] : [])));
    const late = [...uses.flatMap((use) => (use.slot === slot && now < use.lands ? [use.became, use.prize] : [])), ...loot.filter(({ to, at }) => to === slot && now < at + grabFor).map(({ item }) => item)];
    return [...(treasure.bags[slot] ?? []).filter((item) => !late.includes(item)), ...loot.filter(({ of, at }) => of === slot && now < at).map(({ item }) => item)].slice(0, bagMost);
};

interface Held {
    item: Item;
    since: number;
    from: Point;
}

const sockets = new Map<number, { seen: number; held: (Held | null)[] }>();
const socketsOf = (slot: number, bag: readonly Item[], from: (item: Item) => Point, now: number) => {
    const last = sockets.get(slot);
    const known = last && now >= last.seen && now - last.seen < staleAfter;
    const left = [...bag];
    const held = (known ? last.held : Array<Held | null>(bagMost).fill(null)).map((each) => (each && left.includes(each.item) ? (left.splice(left.indexOf(each.item), 1), each) : null));
    for (const item of left) held[held.indexOf(null)] = { item, since: known ? now : -Infinity, from: from(item) };
    sockets.set(slot, { seen: now, held });
    return held;
};

const flightAt = (from: Point, to: Point, share: number): Point & { grown: number } => {
    const on = clamp((share - 0.22) / 0.78, 0, 1) ** 1.6;
    const start = { x: from.x, y: from.y - 56 * ease(share / 0.3) };
    const bow = { x: mix(from.x, to.x, 0.2), y: Math.min(start.y, to.y) - 90 };
    const along = (one: number, two: number, three: number) => (1 - on) ** 2 * one + 2 * on * (1 - on) * two + on ** 2 * three;
    return { x: along(start.x, bow.x, to.x), y: along(start.y, bow.y, to.y), grown: on > 0 ? mix(1.8, 1, on) : 1.8 * bounceIn(share / 0.22) };
};

const drawFlight = (context: CanvasRenderingContext2D, from: Point, to: Point, share: number, paint: () => void) => {
    const base = context.globalAlpha;
    for (const [back, strength] of [[0.1, 0.18], [0.05, 0.35], [0, 1]]) {
        if (share <= back) continue;
        const { x, y, grown } = flightAt(from, to, share - back);
        context.globalAlpha = base * strength;
        swell(context, x, y, grown, paint);
    }
    context.globalAlpha = base;
};

const sizeFor = (context: CanvasRenderingContext2D, text: string, room: number, most: number, least: number) => clamp(Math.floor((most * room) / textWidth(context, text, most, 800)), least, most);

const drawHalo = (context: CanvasRenderingContext2D, { width, height, radius }: Box, colour: string) =>
    drawStill(context, `halo ${colour} ${Math.round(width)} ${height}`, [width / 2, height / 2, width + 80, height + 80], (still) => {
        Object.assign(still, { fillStyle: colour, shadowColor: colour, shadowBlur: 34 * still.getTransform().a });
        still.beginPath();
        still.roundRect(-width / 2, -height / 2, width, height, radius);
        still.fill();
        still.fill();
        castShadows(still, 0);
    }, 0.5);

const shortened = (context: CanvasRenderingContext2D, name: string, room: number, least: number) => (textWidth(context, name, least, 800) > room ? name.replace(/(\s\S)\S[^\uE000-\uE010]*/u, "$1.") : name);

let hand = { cards: [] as readonly Card[], mine: false, since: 0, until: 0, at: -Infinity };
let thrown = { ...hand, picked: undefined as Card | undefined };
let clickedAt: Point | null = null;
let opened: string | null = null;

const drawPlates = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, page: DrawPage) => {
    const { now } = page;
    const you = page.you ?? page.slot;
    const board = boardOf(treasure.board);
    const whose = treasure.turn?.go?.slot;
    const changes = changesOf(treasure);
    const counts = new Map(view.players.map(({ slot, score, gone }) => [slot, { gems: amountAt(treasure.held[slot] ?? 0, changes, slot, "gem", now), stars: amountAt(score, changes, slot, "star", now), gone }]));
    const rankOf = ({ gems, stars, gone }: { gems: number; stars: number; gone: boolean }) => (gone ? -1 : gems * 1000 + stars);
    const seats = seatsOf(view.players.map((player) => player.slot));
    const parts = partsOf(seats[0].width);
    const wide = seats[0].width >= plates.wide;
    const stands = seats.map((seat) => {
        const active = seat.slot === whose;
        const age = shownFor(`plate ${seat.slot}`, Number(active), now);
        const rise = active ? springy(age) : 1 - ease(age / paces.raise);
        const [up, grown] = [plates.up * rise, 1 + (plates.gap * 1.5 * rise) / seat.width];
        return { ...seat, active, up, grown, at: ([x, y]: Part, along = 0): Point => ({ x: seat.x + seat.width / 2 + (x + along - seat.width / 2) * grown, y: seat.y + seat.height - up + (y - seat.height) * grown }) };
    });
    for (const seat of stands.toSorted((one, other) => Number(other.active) - Number(one.active))) {
        const { slot, width, height, radius, active, up, grown } = seat;
        const player = view.players.find((each) => each.slot === slot)!;
        const { gems, stars } = counts.get(slot)!;
        const { shape: figure, colour, hat = 0 } = wornBy(slot);
        const status = statusOf(player);
        const place = 1 + [...counts.values()].filter((other) => rankOf(other) > rankOf(counts.get(slot)!)).length;
        pillsAt.set(slot, seat);
        context.save();
        context.translate(seat.x + width / 2, seat.y + height - up);
        context.scale(grown, grown);
        context.translate(-width / 2, -height);
        if (active) {
            context.globalAlpha = pulseOf(now);
            drawHalo(context, { x: 0, y: 0, width, height, radius }, colour);
            context.globalAlpha = 1;
        }
        const said = status && !wide ? status : slot === you ? named(slot, "You") : player.name;
        drawStill(context, `plate ${figure} ${colour} ${hat} ${width} ${active} ${place} ${status} ${said}`, [width / 2, height / 2, width + 24, height + 44, 10], (still) => {
            still.translate(-width / 2, -height / 2);
            drawSlab(still, { x: 0, y: 0, width, height, radius }, colour, { body: deepOf(colour, active ? 0.26 : 0.18), ...(wide ? {} : { rim: strokes.thin, lip: strokes.thin }) });
            const [nameX, nameY, room, most] = parts.name;
            const told = shortened(still, said, room, 14);
            const size = sizeFor(still, told, room, most, 14);
            drawText(still, fitText(still, told, room, size, 800), nameX, nameY, { size, weight: 800 });
            for (let socket = 0; socket < bagMost; socket++) {
                const [x, y, reach, apart] = parts.socket;
                disc(still, "rgba(0, 0, 0, 0.42)", x + socket * apart, y, reach);
                ring(still, "rgba(255, 255, 255, 0.2)", strokes.hair, x + socket * apart, y, reach - 1);
            }
            const [faceX, faceY, face] = parts.portrait;
            drawFrame(still, faceX, faceY, face, colour, deepOf(colour, 0.3));
            const [medalX, medalY, medal, number] = parts.medal;
            const metal = medals[place - 1] ?? "#5d6785";
            disc(still, `color-mix(in srgb, ${metal} 45%, black)`, medalX, medalY + 2, medal + 1);
            disc(still, metal, medalX, medalY, medal);
            drawText(still, String(place), medalX, medalY, { size: number, weight: 900, colour: place > medals.length ? white : slabs.deep, align: "center" });
        });
        const [faceX, faceY, , marker] = parts.portrait;
        drawLook(context, wornBy(slot), faceX, faceY + (hat ? marker * 0.22 : 0), marker);
        context.globalAlpha = status ? alphas.soft : 1;
        const [heartX, heartY, heartReach, heartSize] = parts.heart;
        const hearts = heartsNow(treasure, slot, now);
        const { was, age: heartAge } = tallyOf(`heart ${slot}`, hearts, now);
        if (!wide) {
            swell(context, heartX, heartY, struck(heartAge, 0.6), () => drawEmblem(context, "heart", 0, 0, heartReach * 1.3));
            drawText(context, String(hearts), heartX + heartReach + 4, heartY, { size: heartSize, weight: 900 });
        } else if (status) drawText(context, status, width - 14, heartY, { size: sizes.label, weight: 700, colour: colours.textSoft, align: "right" });
        else for (let heart = 0; heart < heartsMost; heart++) {
            const fresh = heart >= Math.min(was, hearts) && heart < Math.max(was, hearts) && heartAge < 700;
            const x = heartX + heart * heartSize;
            if (heart >= hearts) drawIcon(context, "heart", x, heartY, heartReach, "rgba(0, 0, 0, 0.45)");
            if (heart < hearts) swell(context, x, heartY, fresh ? struck(heartAge, 0.9) : 1, () => drawEmblem(context, "heart", 0, 0, heartReach * 1.3));
            else if (fresh) {
                context.globalAlpha = 1 - heartAge / 700;
                drawEmblem(context, "broken", x, heartY - 22 * ease(heartAge / 700), heartReach * 1.3 * (1 + ease(heartAge / 300)));
                context.globalAlpha = 1;
            }
        }
        for (const [what, value, [x, y, reach, size], room] of [["gem", gems, parts.gem, parts.star[0] - parts.star[2] * 1.5], ["star", stars, parts.star, wide ? parts.socket[0] - parts.socket[2] - 2 : width - 6]] as const) {
            const { shown, gain, age } = tallyOf(`${what} ${slot}`, value, now);
            const text = String(shown);
            const across = Math.min(textWidth(context, text, size, 900), room - x - reach - 6);
            const flash = age < paces.count ? 1 - age / paces.count : 0;
            swell(context, x, y, struck(age, 0.3), () => drawEmblem(context, what, 0, 0, reach * 1.25));
            swell(context, x + reach + 5 + across / 2, y, struck(age, gain > 0 ? 0.5 : 0.25), () => drawText(context, fitText(context, text, room, size, 900), 0, 0, { size: Math.min(size, (size * across) / textWidth(context, text, size, 900)), weight: 900, colour: flash ? `color-mix(in srgb, ${gain > 0 ? colours.warning : colours.danger} ${Math.round(flash * 100)}%, white)` : white, align: "center" }));
            if (gain > 0) drawBurst(context, x, y, 70, colours.warning, age / 600, 10);
        }
        socketsOf(slot, bagNow(treasure, slot, now), (item) => (whose === slot && hand.cards.find((card) => card.item === item) ? middleOf(hand.cards.find((card) => card.item === item)!) : treasure.turn?.uses.some((use) => use.slot === slot && use.prize === item) ? trayOf(board.spaces[treasure.pawns[slot]!]) : treasure.turn?.uses.some((use) => use.slot === slot && use.became === item) ? mouthOf(board.spaces[treasure.pawns[slot]!]) : board.spaces[treasure.pawns[slot] ?? 0]), now).forEach((held, socket) => {
            const age = held ? now - held.since - paces.fly : -1;
            if (held && age >= 0) swell(context, parts.socket[0] + socket * parts.socket[3], parts.socket[1], struck(age, 0.7), () => drawItem(context, held.item, 0, 0, parts.socket[2]));
        });
        context.restore();
    }
    for (const seat of stands) {
        for (const { slot, what, at, from } of changes) {
            const share = (now - at + paces.fly) / paces.fly;
            if (slot !== seat.slot || !from || share <= 0 || share >= 1) continue;
            const part = parts[what];
            const along = what === "heart" && wide ? clamp(heartsNow(treasure, slot, now), 0, heartsMost - 1) * part[3] : 0;
            drawFlight(context, from, seat.at(part, along), share, () => drawEmblem(context, what, 0, 0, part[2] * 1.25));
        }
        sockets.get(seat.slot)?.held.forEach((held, socket) => {
            const share = held ? (now - held.since) / paces.fly : 1;
            if (held && share > 0 && share < 1) drawFlight(context, held.from, seat.at(parts.socket, socket * parts.socket[3]), share, () => drawItem(context, held.item, 0, 0, parts.socket[2]));
        });
    }
    return stands;
};

export const nameOf = (view: CursorPartyView, slot: number) => view.players.find((player) => player.slot === slot)?.name ?? "Someone";

const nameHeight = 32;

const nameRoom = 184;

const namesShown = 3;

const nameOff = pawnSize * 2;

const namesEnd = boardHeight - hudHeight - badge;

const arrowReach = 30;
const stepsReach = 34;
const stepsClear = 60;
const stepsSpots: readonly Spot[] = [[0, -70], [0, -102], [74, -76], [-74, -76], [88, -16], [-88, -16], [74, 50], [-74, 50]];

const stepsAt = (treasure: Treasure, pawns: readonly Pawn[], { from, left, options }: Ways): Point | null => {
    const walking = left > 0 ? pawns.find((pawn) => pawn.slot === treasure.turn!.go!.slot) : undefined;
    if (!walking) return null;
    const board = boardOf(treasure.board);
    const own = { x: walking.space === null ? walking.x : board.spaces[walking.space].x, y: walking.top - 10 };
    const taken = [own, ...options.flatMap((option) => [arrowOf(board, from, option), board.spaces[option.path[0]]])];
    const spots = stepsSpots.map(([x, y]) => ({ x: clamp(own.x + x, edge, boardWidth - edge), y: clamp(walking.top + y, hudHeight + stepsReach, namesEnd - stepsReach) }));
    return spots.find((spot) => taken.every((other) => apart(other, spot) >= stepsClear)) ?? spots[1];
};

const risen = new Map<number, number>();

const slid = new Map<string, { from: Point; to: Point; at: number; seen: number }>();
export const slideTo = (role: string, to: Point, now: number): Point => {
    const known = slid.get(role);
    const last = known && now - known.seen < fadeFor ? known : { from: to, to, at: 0 };
    const gone = clamp((now - last.at) / (fadeFor + Math.min(270, apart(last.from, last.to))), 0, 1);
    const share = smooth(gone);
    const here = { x: mix(last.from.x, last.to.x, share), y: mix(last.from.y, last.to.y, share) };
    slid.set(role, { ...(apart(last.to, to) > 1 ? { from: here, to, at: now } : last), seen: now });
    return here;
};

let parted: Omit<Box, "radius"> | null = null;
const feet = new Map<string, Point>();
const leaps = 200;

export const drawNames = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, page: DrawPage, pawns: readonly Pawn[], ways: Ways) => {
    const you = page.you ?? page.slot;
    const whose = treasure.turn?.go?.slot;
    const steps = stepsAt(treasure, pawns, ways);
    const board = boardOf(treasure.board);
    const walks = ({ space, slot }: Pawn) => space === null || (treasure.turn?.moves ?? []).some((move) => move.slot === slot && page.now < move.at);
    const rests = (pawn: Pawn): Point => (pawn.slot === whose && pawn.space === board.start && board.spec.toy?.berths?.[pawn.slot] ? board.spaces[board.start] : pawn);
    const groups = new Map<string, Pawn[]>();
    for (const pawn of pawns) {
        const key = walks(pawn) ? `walking ${pawn.slot}` : String(pawn.space);
        groups.set(key, [...(groups.get(key) ?? []), pawn]);
    }
    const weight = (slot: number) => (slot === you ? 0 : slot === whose ? 1 : 2);
    const columns = [...groups.values()]
        .map((group) => {
            const sorted = [...group].sort((one, other) => weight(one.slot) - weight(other.slot) || one.slot - other.slot);
            const most = sorted.length > namesShown + 1 ? namesShown : sorted.length;
            const rows = sorted.map(({ slot, alpha, size: grown }, place) => {
                const status = statusOf(view.players.find((player) => player.slot === slot)!);
                const room = status ? 130 : nameRoom;
                const told = shortened(context, nameOf(view, slot), room, 18);
                const size = sizeFor(context, told, room, sizes.label, 18);
                return { slot, place: Math.min(place, most), isShown: place < most, text: slot === you ? named(slot, "You") : `${fitText(context, told, room, size, 700)}${status ? ` · ${status}` : ""}`, size: slot === you ? sizes.label : size, mine: slot === you, alpha: (status ? alphas.others : alpha) * clamp(grown * 2, 0, 1) };
            });
            if (most < sorted.length) rows.push({ slot: -1, place: most, isShown: true, text: `+${sorted.length - most}`, size: sizes.label, mine: false, alpha: 1 });
            const listed = rows.filter((row) => row.isShown);
            const width = Math.max(...listed.map((row) => textWidth(context, row.text, row.size, 700))) + ringGap * 2;
            const [xs, ys] = [group.map((pawn) => rests(pawn).x), group.map((pawn) => rests(pawn).y)];
            const x = xs.reduce((sum, each) => sum + each, 0) / group.length;
            return { group, rows, width, height: listed.length * nameHeight, x: clamp(x, gap + width / 2, boardWidth - gap - width / 2), left: Math.min(...xs), right: Math.max(...xs), low: Math.max(...ys), high: Math.min(...ys), rank: Math.min(...group.map((pawn) => weight(pawn.slot))), moves: walks(group[0]) };
        })
        .sort((one, other) => Number(one.moves) - Number(other.moves) || one.rank - other.rank);
    const arrows = ways.options.map((option) => arrowOf(board, ways.from, option));
    const number = steps && { x: steps.x - stepsReach, y: steps.y - stepsReach, width: stepsReach * 2, height: stepsReach * 2 };
    if (!number || pawns.some((pawn) => pawn.slot === whose && pawn.space !== null)) parted = number;
    const placed: Omit<Box, "radius">[] = [{ x: board.die.x - dice.button, y: board.die.y - dice.button - dice.up, width: dice.button * 2, height: dice.button * 2 + dice.up }, ...(parted ? [parted] : []), ...arrows.map(({ x, y }) => ({ x: x - arrowReach, y: y - arrowReach, width: arrowReach * 2, height: arrowReach * 2 })), ...pawns.filter((pawn) => !walks(pawn)).map(rests).map(({ x, y }) => ({ x: x - pawnSize, y: y - pawnSize * 1.5, width: pawnSize * 2, height: pawnSize * 3 }))];
    for (const { group, rows, width, height, x, left, right, low, high, moves } of columns) {
        const beside = clamp((low + high - height) / 2, hudHeight, namesEnd - height);
        const above = high - pawnSize * 2 - 14 - height;
        const spots = [
            { x: x - width / 2, y: low + standHeight + 18 },
            { x: x - width / 2, y: above },
            ...[nameOff, nameOff * 2].flatMap((off) => [{ x: right + off, y: beside }, { x: left - off - width, y: beside }]),
            { x: right + gap, y: low + standHeight + 18 },
            { x: left - gap - width, y: low + standHeight + 18 },
            ...[0, 1, 2, 3, 4, 5].flatMap((row) => [-1, 1, 0].map((side) => ({ x: x - width / 2 + side * (width / 2 + pawnSize), y: above - row * nameHeight }))),
        ]
            .map((spot) => ({ ...spot, width, height }))
            .filter((spot) => spot.y >= hudHeight && spot.y + height <= namesEnd && spot.x >= gap && spot.x + width <= boardWidth - gap);
        const covered = (spot: Omit<Box, "radius">, under = placed) => under.reduce((sum, other) => sum + Math.max(0, Math.min(spot.x + spot.width, other.x + other.width) - Math.max(spot.x, other.x)) * Math.max(0, Math.min(spot.y + spot.height, other.y + other.height) - Math.max(spot.y, other.y)), 0);
        const box = moves ? (spots.find((spot) => !number || !covered(spot, [number])) ?? spots[0]) : (spots.find((spot) => !covered(spot)) ?? spots.toSorted((one, other) => covered(one) - covered(other))[0]);
        if (!moves) placed.push(box);
        for (const { slot } of group) risen.set(slot, high - box.y);
        for (const { slot, place, isShown, text, size, mine, alpha: strength } of rows) {
            const wide = textWidth(context, text, size, 700) + ringGap * 2;
            const own = rests(group.find((pawn) => pawn.slot === slot) ?? group[0]);
            const foot = { x: clamp(own.x, gap + wide / 2, boardWidth - gap - wide / 2), y: own.y };
            const to = { x: box.x + (width - wide) / 2, y: box.y + place * nameHeight };
            const role = slot < 0 ? `names ${group[0].space}` : `name ${slot}`;
            if (apart(feet.get(role) ?? foot, foot) > leaps) for (const each of [role, `${role} walks`]) slid.delete(each);
            feet.set(role, foot);
            const off = moves ? slideTo(`${role} walks`, { x: to.x - foot.x, y: to.y - foot.y }, page.now) : null;
            const lies = off ? { x: foot.x + off.x, y: foot.y + off.y } : slideTo(role, to, page.now);
            const kept = off ? lies : { x: lies.x - foot.x, y: lies.y - foot.y };
            slid.set(off ? role : `${role} walks`, { from: kept, to: kept, at: 0, seen: page.now });
            const row = { ...lies, width: wide, height: nameHeight - strokes.hair, radius: radii.pill };
            const seen = glideOf(role, isShown && (!number || covered(row, [number]) * 4 < wide * nameHeight), page.now);
            if (!seen) continue;
            context.globalAlpha = strength * ease(seen);
            drawBoxes(context, [{ ...row, tint: mine ? colours.tonal : null }], { fill: colours.chrome });
            drawText(context, text, row.x + wide / 2, row.y + row.height / 2, { size, weight: 700, align: "center" });
            context.globalAlpha = 1;
        }
    }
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
    const use = turn.uses.findLast((each) => each.slot === go.slot && each.at <= now);
    if (use && now < go.since) return said(`${who} used ${itemTexts[use.item].title}`);
    if (go.stage === "roll") return said(mine ? (cards.some((card) => !card.idle) ? "Use an item or roll" : "Roll the die") : `${who} ${treasure.slowed.includes(go.slot) ? "is slowed and about to roll" : "is about to roll"}`);
    if (go.stage === "shop") return said(mine ? "Buy one or click the map to walk on" : `${who} is in the shop`);
    if (go.stage === "gift") return said(mine ? "Pick your gift" : `${who} is picking a gift`);
    if (go.stage === "duel") return said(`${turn.duel!.slots.map((slot) => (slot === you ? named(slot, "You") : nameOf(view, slot))).join(" and ")} duel for ${countText(duelStars, "star")}`);
    if (go.stage === "choose") return said(go.item === "number" ? (mine ? "Pick your number" : `${who} is picking a number`) : mine ? `Pick a rival for ${itemTexts[go.item!].title}` : `${who} is picking a rival for ${itemTexts[go.item!].title}`);
    if (now < go.rolledAt! + tumbleFor) return said(`${who} ${mine ? "are" : "is"} rolling`);
    const sum = go.dice.reduce((total, die) => total + die, 0);
    const rolled = sum === go.rolled ? sum : `${sum} for ${countText(go.rolled ?? 0, "step")}`;
    if (go.stage === "pick") return said(mine ? "Pick a direction" : `${who} rolled ${rolled}`);
    const walks = walksOf(turn, go);
    const move = walks.at(-1);
    const gems = walks.flatMap((walk) => walk.took).filter((take) => now >= take.at).length;
    const taken = `${who} took ${gems > 1 ? `${gems} gems` : "a gem"}`;
    if (!move || go.left > 0 || now < landingOf(move)) return said(gems ? taken : `${who} rolled ${rolled}`);
    if (move.blocked) return said(`${mine ? "Your" : `${who}'s`} shield held`);
    if (move.found === "mine") return said(`${who} stepped on ${move.owner === you ? "your" : `${nameOf(view, move.owner!)}'s`} mine`);
    if (move.found === "heal") return said(`${who} healed`);
    if (move.found === "trap") return said(`${who} stepped in ${move.owner === you ? "your" : `${nameOf(view, move.owner!)}'s`} trap`);
    if (move.found === "banana") return said(`${who} slipped on ${move.owner === you ? "your" : `${nameOf(view, move.owner!)}'s`} banana peel`);
    if (move.chest !== null) return said(`${who} opened the chest for ${countText(chestHolds, "treasure")}`);
    if (move.bought !== null) return said(`${who} bought a treasure for ${countText(merchantStars, "star")}`);
    if (move.key !== null) return said(`${who} ${mine ? "have" : "has"} the key to the chest`);
    if (move.found === "gift") return said(move.gift ? `${who} got ${itemTexts[move.gift].title}` : `${who} found a gift`);
    if (move.found === "spare") return said(`${who} had a full bag and got ${countText(luckyStars, "star")}`);
    return said(move.found === "lucky" ? `${who} found ${countText(luckyStars, "star")}` : move.found === "again" ? `${who} ${mine ? "go" : "goes"} again` : move.warp !== null ? `${who} took a portal` : gems ? taken : `${who} rolled ${rolled}`);
};

const banner = { x: boardWidth / 2, y: hudHeight / 2, width: 640, height: 50, tail: 40, face: 27 };

const barDie = 38;

const drawBanner = (context: CanvasRenderingContext2D, colour: string) => {
    const [wide, tall] = [banner.width / 2, banner.height / 2];
    drawStill(context, `banner ${colour}`, [banner.x, banner.y, banner.width + banner.tail * 2 + 16, banner.height + 26], (still) => {
        for (const side of [-1, 1]) {
            shape(still, shadeOf(colour, 0.66), [[side * (wide - 34), 9 - tall], [side * (wide + banner.tail), 9 - tall], [side * (wide + banner.tail - 18), 9], [side * (wide + banner.tail), 9 + tall], [side * (wide - 34), 9 + tall]], 8);
            shape(still, shadeOf(colour, 0.3), [[side * (wide - 34), tall - 4], [side * (wide - 6), tall - 4], [side * (wide - 34), tall + 9]], 3);
        }
        drawSlab(still, { x: -wide, y: -tall, width: banner.width, height: banner.height, radius: slabs.radius }, colour, { body: deepOf(colour, 0.42) });
    });
};

const isRead = (go: Go, now: number) => go.stage !== "roll" && go.stage !== "choose" && go.rolledAt !== null && now >= go.rolledAt + tumbleFor + readFor;

const drawTurn = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, you: number | undefined, now: number) => {
    const turn = treasure.turn!;
    const { slot, text } = sayingOf(view, treasure, you, now);
    const { go } = turn;
    const { x: middle, y, width, face } = banner;
    const age = shownFor("trailBanner", slot ?? -1, now);
    const left = middle - width / 2;
    swell(context, middle, y, struck(age, 0.12), () => {
        context.translate(-middle, -y);
        drawBanner(context, slot === null ? slabs.plain : lookOf(slot).colour);
    });
    const rested = go && isRead(go, now) ? go.dice.length : 0;
    const from = left + (slot === null ? gap * 2 : face * 2 + gap);
    const to = middle + width / 2 - gap - (rested ? rested * (barDie + 6) + 6 : gap);
    const size = sizeFor(context, text, to - from, sizes.body, 16);
    drawText(context, fitText(context, text, to - from, size, 800), clamp(middle, from + textWidth(context, text, size, 800) / 2, to - textWidth(context, text, size, 800) / 2), y - 2, { size, weight: 800, align: "center", colour: white });
    if (slot !== null) {
        const at = { x: left + 14, y };
        const colour = lookOf(slot).colour;
        const waits = go && go.slot === slot && go.stage !== "walk" && go.stage !== "duel" ? clamp((go.until - now) / Math.max(1, go.until - go.since), 0, 1) : 0;
        const seconds = go ? (go.until - now) / 1000 : 0;
        const hurried = waits > 0 && seconds < 5;
        swell(context, at.x, at.y, struck(age, 0.5) * (hurried ? 1 + 0.08 * Math.exp(-(1 - (seconds % 1)) * 5) : 1), () => {
            disc(context, "rgba(10, 12, 22, 0.75)", 0, 0, face + 8);
            drawFrame(context, 0, 0, face, colour, deepOf(colour, 0.25));
            drawMarker(context, slot, 0, wornBy(slot).hat ? 4 : 0, 15);
            if (waits <= 0) return;
            context.strokeStyle = hurried ? colours.danger : white;
            context.lineWidth = strokes.bold;
            context.lineCap = "round";
            context.beginPath();
            context.arc(0, 0, face + 5, -Math.PI / 2, -Math.PI / 2 + waits * Math.PI * 2);
            context.stroke();
        });
        if (hurried) swell(context, at.x - face, at.y + 18, 1 + 0.35 * Math.exp(-(1 - (seconds % 1)) * 6), () => drawWord(context, String(Math.ceil(seconds)), 0, 0, { size: 32, colour: "#8f1024" }));
    }
    const next = turn.next.filter((other) => treasure.pawns[other] !== undefined && view.players.some((player) => player.slot === other && !player.gone));
    if (next.length) {
        const word = textWidth(context, "Next", sizes.label, 700);
        const [each, start] = [34, middle + width / 2 + banner.tail + gap];
        drawSlab(context, { x: start, y: y - 21, width: word + gap * 2.5 + next.length * each, height: 42, radius: 21 }, slabs.plain);
        drawText(context, "Next", start + gap, y - 2, { size: sizes.label, weight: 700, colour: colours.textSoft });
        next.forEach((other, place) => drawMarker(context, other, start + gap * 1.6 + word + (place + 0.5) * each, y - 2, 12));
    }
};

interface Stone extends Point {
    round: number;
    reach: number;
}

const track = { x: 22, y: hudHeight / 2, height: 42, each: 44, most: 9 };

const stonesOf = ({ round, rounds }: Pick<Treasure, "round" | "rounds">): Stone[] => {
    const count = Math.min(rounds, track.most);
    const first = clamp(round - 3, 1, rounds - count + 1);
    return Array.from({ length: count }, (_, place) => {
        const own = place === count - 1 ? rounds : first + place;
        return { round: own, x: track.x + 27 + place * track.each + (own > first + place ? gap : 0), y: track.y, reach: own === round ? 23 : 16 };
    });
};

const eventAt = (treasure: Treasure, round: number): BoardEvent["kind"] | null => (treasure.event?.round === round ? eventOf(treasure)!.kind : null);

const drawTrack = (context: CanvasRenderingContext2D, treasure: Treasure, now: number) => {
    const { round, rounds } = treasure;
    const stones = stonesOf(treasure);
    const last = stones.at(-1)!;
    const width = last.x + 27 - track.x;
    const marks = stones.map((stone): Emblem | null => (stone.round < round ? null : (eventAt(treasure, stone.round) ?? (chestComes(rounds, stone.round) || (stone.round === round && treasure.chest) ? "chest" : null))));
    const present = stones.find((stone) => stone.round === round);
    if (present) drawGlow(context, present.x, present.y, 44 + 4 * Math.sin(now / 300), colours.warning);
    drawStill(context, `track ${round} ${rounds} ${marks}`, [track.x + width / 2, track.y, width + 60, 120], (still) => {
        still.translate(-track.x - width / 2, -track.y);
        drawSlab(still, { x: track.x, y: track.y - track.height / 2, width, height: track.height, radius: track.height / 2 }, slabs.plain);
        stones.forEach(({ round: own, x, y, reach }, place) => {
            const before = stones[place - 1];
            const rush = rushing({ round: own, rounds });
            if (before) line(still, own <= round ? "#d98a1f" : "rgba(255, 255, 255, 0.16)", 6, [[before.x + before.reach, y - 2], [x - reach, y - 2]]);
            const colour = own < round ? "#a8691c" : own === round ? "#ffb52e" : rush ? "#a32236" : "#3a4260";
            disc(still, `color-mix(in srgb, ${colour} 50%, black)`, x, y + 1, reach);
            disc(still, colour, x, y - 2, reach);
            if (own === rounds) {
                line(still, "#e8ecf6", 4, [[x - 5, y + 9], [x - 5, y - 15]]);
                shape(still, own === round ? "#d5263f" : "#ff5b6e", [[x - 4, y - 16], [x + 14, y - 10], [x - 4, y - 3]], 3);
            } else drawText(still, String(own), x, y - 2, { size: own === round ? 28 : 20, weight: 900, colour: own === round ? "#4a2500" : own < round ? "rgba(255, 255, 255, 0.55)" : white, align: "center" });
        });
        stones.forEach(({ x, y, reach }, place) => {
            const mark = marks[place];
            if (mark) drawEmblem(still, mark, x + reach * 0.72, y + reach * 0.72, 13);
        });
    });
};

const middleOf = (box: Omit<Box, "radius">): Point => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

export const dice = { size: 112, waits: 86, apart: 104, up: 30, button: 72, glide: 300 };

const drawButton = (context: CanvasRenderingContext2D, colour: string, mine: boolean, over: boolean, now: number) => {
    const hover = ease(shownFor("trailRoll", over ? 1 : null, now) / pressFor);
    if (mine) {
        const wave = (now % 1300) / 1300;
        context.save();
        context.globalAlpha *= 1 - wave;
        ring(context, white, strokes.bold * (1 - wave) + 1, 0, 0, dice.button + 40 * ease(wave));
        context.restore();
    }
    swell(context, 0, 0, mine ? 1 + 0.03 * Math.sin(now / 210) + 0.08 * hover : 0.9, () => {
        drawFrame(context, 0, 0, dice.button, mine ? colour : slabs.plain, mine ? (over ? colour : shadeOf(colour, 0.82)) : deepOf(colour, 0.4));
        if (mine) drawWord(context, "Roll", 0, 42, { size: 36, colour: deepOf(colour, 0.35) });
    });
};

const drawRoll = (context: CanvasRenderingContext2D, board: Board, turn: Turn, go: Go, mine: boolean, over: boolean, rest: Point, now: number) => {
    const rolledAt = go.stage === "roll" || go.stage === "choose" ? null : go.rolledAt;
    const read = rolledAt === null ? 0 : ease((now - rolledAt - tumbleFor - readFor) / dice.glide);
    const count = go.item === "twice" ? 2 : go.item === "triple" ? 3 : 1;
    const pressed = rolledAt === null ? 0 : clamp((now - rolledAt) / paces.raise, 0, 1);
    const hidden = go.stage === "choose" || now < go.since - soonFor;
    const lies = shownFor("trailDie", hidden ? null : go.startedAt, now);
    const stays = glideOf("trailDie", !hidden, now, 1, fadeFor);
    if (!stays) return;
    const came = hidden ? 1 : Math.max(0.05, bounceIn(lies / 240));
    const more = turn.uses.findLast((use) => use.slot === go.slot && use.item === go.item && use.at >= go.startedAt);
    const lucky = go.item === "number" && rolledAt !== null;
    if (pressed < 1 && (hidden || now >= go.since) && !lucky) {
        context.globalAlpha = stays * (1 - pressed);
        swell(context, board.die.x, board.die.y, (1 - 0.3 * pressed) * (rolledAt === null && !hidden ? bounceIn((now - go.since) / 240) : 1), () => drawButton(context, lookOf(go.slot).colour, mine, over, now));
    }
    context.globalAlpha = stays;
    const landed = rolledAt === null ? -1 : now - rolledAt - tumbleFor * 0.85;
    const size = mix(dice.waits, dice.size, pressed);
    for (let die = 0; die < count; die++) {
        const room = more ? Math.max(pressed, part(now, more.at + tokenFor + 100, more.at + tokenFor + 300)) : 1;
        const home = { x: board.die.x + (die - (count - 1) / 2) * mix(dice.apart, dice.size * 1.45, pressed) * room, y: board.die.y - dice.up * (1 - pressed) };
        const age = die && more ? now - more.at - tokenFor - die * 80 : Infinity;
        if (age < 0 && !pressed) continue;
        const falls = die && more ? dropped(board.spaces[more.from], home, age) : { ...home, grown: came };
        const from = between(falls, home, pressed);
        const pose = lucky ? whirledOf(from, size, now - rolledAt) : poseOf(from, size, now + die * 370, rolledAt === null ? null : rolledAt + die * 90, tumbleFor);
        const glide = (start: number, end: number) => start + (end - start) * read;
        const thud = rolledAt === null ? age - 410 : landed;
        if (thud >= 0 && thud < dustFor) {
            context.globalAlpha = stays * alphas.faded * (1 - thud / dustFor);
            ring(context, colours.text, strokes.thin, from.x, from.y + size * 0.5, size * (0.6 + 0.5 * ease(thud / dustFor)), size * (0.2 + 0.16 * ease(thud / dustFor)));
            context.globalAlpha = stays;
        }
        drawDie(context, go.dice[die] ?? 6, { ...pose, x: glide(pose.x, rest.x + die * (barDie + 6)), y: glide(pose.y, rest.y), size: glide(size * mix(falls.grown, 1, pressed), barDie), tilt: 1 - read });
    }
    context.globalAlpha = 1;
};

export const drawDice = (context: CanvasRenderingContext2D, treasure: Treasure, page: DrawPage, read: boolean): void => {
    const { turn } = treasure;
    const { now, pointer } = page;
    if (!turn?.go || isRead(turn.go, now) !== read) return;
    const { go } = turn;
    const board = boardOf(treasure.board);
    const mine = go.slot === (page.you ?? page.slot);
    drawRoll(context, board, turn, go, mine, mine && pointer !== undefined && apart(pointer, board.die) < dice.button, { x: banner.x + banner.width / 2 - gap - barDie / 2 - (go.dice.length - 1) * (barDie + 6), y: banner.y - 2 }, now);
};

const cardLine = 20;

const cardText = (context: CanvasRenderingContext2D, { item, idle, width, height }: Card, open: boolean) => {
    const { short, about } = itemTexts[item!];
    let low = 103;
    const lines = (open ? [about, idle ?? []].flat() : [idle ?? short]).flatMap((said, place) => balanced(context, said, width - 26, cardLine, 600).map((text, row) => ({ text, y: (low += cardLine + (place && !row ? 7 : 0)), colour: said === idle ? "#ffd7a1" : colours.text })));
    return { lines, tall: Math.max(height, low + 29), off: Math.max(0, height - low - 29) / 2 };
};

const ownedAt = (context: CanvasRenderingContext2D, hearts: number, worth: number) => {
    const wide = (count: number) => 28 + textWidth(context, String(count), 22, 900);
    const left = -(wide(hearts) + tileGap + wide(worth)) / 2;
    return [{ emblem: "heart", count: hearts, x: left }, { emblem: "gem", count: worth, x: left + wide(hearts) + tileGap }] as const;
};

const paintCard = (still: CanvasRenderingContext2D, { item, number, slot, idle, width }: Card, tall: number, name: string, hearts: number, worth: number) => {
    const tone = idle ? "#666e88" : item ? toneOf(item) : slot === undefined ? "#3b82f6" : lookOf(slot).colour;
    const top = -tall / 2;
    drawSlab(still, { x: -width / 2, y: top, width, height: tall, radius: radii.pill }, tone, { rim: strokes.bold, lip: 7, body: deepOf(tone, 0.3) });
    if (number) return drawDie(still, number, { x: 0, y: -6, size: 62, spin: 0, tilt: 0, lift: 0 });
    if (slot !== undefined) {
        const room = width - 20;
        const names = balanced(still, plainOf(name), room, 19, 800).map((each) => named(slot, each));
        const size = Math.min(...names.map((each) => sizeFor(still, each, room, names.length > 1 ? 19 : sizes.label, 15)));
        names.forEach((each, place) => drawText(still, fitText(still, each, room, size, 800), 0, top + 78 + (place - (names.length - 1) / 2) * 18, { size, weight: 800, align: "center" }));
        for (const { count, x } of ownedAt(still, hearts, worth)) drawText(still, String(count), x + 28, top + 109, { size: 22, weight: 900 });
        return;
    }
    if (!item) return;
    const field = { x: 13 - width / 2, y: top + 13, width: width - 26, height: 66 };
    const middle = field.y + field.height / 2;
    still.save();
    still.beginPath();
    still.roundRect(field.x, field.y, field.width, field.height, radii.inner);
    still.clip();
    still.fillStyle = `color-mix(in srgb, ${tone} 60%, ${slabs.deep})`;
    still.fillRect(field.x, field.y, field.width, field.height);
    still.fillStyle = "rgba(255, 255, 255, 0.09)";
    for (let ray = 0; ray < 12; ray++) {
        const angle = (ray * Math.PI) / 6;
        still.beginPath();
        still.moveTo(0, middle);
        still.lineTo(Math.cos(angle) * width, middle + Math.sin(angle) * width);
        still.lineTo(Math.cos(angle + 0.26) * width, middle + Math.sin(angle + 0.26) * width);
        still.fill();
    }
    drawGlow(still, 0, middle, 84, white);
    still.restore();
};

const dressCard = (context: CanvasRenderingContext2D, card: Card, tall: number, open: boolean, hearts: number, worth: number, sale: boolean) => {
    const { item, slot, price, idle, width } = card;
    if (slot !== undefined) {
        drawMarker(context, slot, 0, 38, 19);
        for (const { emblem, x } of ownedAt(context, hearts, worth)) drawEmblem(context, emblem, x + 12, 109, 12);
    }
    if (!item) return;
    context.save();
    if (idle) context.globalAlpha *= alphas.soft;
    drawPicture(context, item, price === undefined ? 0 : -12, 44);
    drawItem(context, item, 21 - width / 2, 21, 15, white);
    context.restore();
    drawStill(context, `card words ${item} ${idle} ${tall} ${open}`, [0, tall / 2, width, tall], (still) => {
        const { lines, off } = cardText(still, card, open);
        for (const { text, y, colour } of lines) drawText(still, text, 0, y + off - tall / 2, { size: cardLine, weight: 600, colour, align: "center" });
        still.globalAlpha = idle ? alphas.soft : 1;
        drawText(still, itemTexts[item].title, 0, 95 - tall / 2, { size: 25, weight: 800, colour: white, align: "center" });
    });
    if (price === undefined) return;
    const digits = textWidth(context, String(price), 27, 900);
    const [x, wide] = [width / 2 - 45 - digits, digits + 53];
    const [metal, body] = idle !== undefined ? ["#8b92a8", "#2b3044"] : sale ? [newsLooks.sale!, "#5c0d22"] : ["#ffc93c", "#5a3300"];
    drawStill(context, `card tag ${price} ${metal}`, [x + wide / 2, 12, wide + 20, 60], (still) => {
        drawSlab(still, { x: -wide / 2, y: -20, width: wide, height: 40, radius: 20 }, metal, { body, lip: 4 });
        drawText(still, String(price), 38 - wide / 2, -3, { size: 27, weight: 900, colour: white });
    });
    drawEmblem(context, "star", x + 21, 9, 14);
};

const watched = 0.72;

const shrunk = (card: Card, mine: boolean): Card => (mine ? card : { ...card, x: boardWidth / 2 + (card.x - boardWidth / 2) * watched, y: cardTop + (card.y - cardTop) * watched, width: card.width * watched, height: card.height * watched });

const drawCard = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, card: Card, tall: number, open: boolean, { now, you }: DrawPage) => {
    const rival = view.players.find((player) => player.slot === card.slot);
    const facts = [rival ? (rival.slot === you ? "You" : rival.name) : "", rival ? heartsNow(treasure, rival.slot, now) : 0, rival ? amountAt(treasure.held[rival.slot] ?? 0, changesOf(treasure), rival.slot, "gem", now) : 0] as const;
    const look = card.slot === undefined ? "" : JSON.stringify(wornBy(card.slot));
    drawStill(context, `card ${card.item} ${card.number} ${card.idle} ${look} ${facts} ${tall}`, [0, tall / 2, card.width + 70, tall + 70], (still) => paintCard(still, card, tall, ...facts));
    dressCard(context, card, tall, open, facts[1], facts[2], eventAt(treasure, treasure.round) === "sale");
};

const drawThrown = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, page: DrawPage) => {
    const { cards, mine, picked, at } = thrown;
    const share = (page.now - at) / paces.raise;
    if (share < 0 || share >= 1) return;
    context.globalAlpha = 1 - share;
    for (const card of cards) {
        const own = card === picked;
        const { x, y } = middleOf(shrunk(card, mine));
        swell(context, x, y + (own ? -gap : gap * 3) * ease(share), (mine ? 1 : watched) * (own ? 1.07 + 0.18 * ease(share) : 1 - 0.2 * share), () => {
            context.translate(0, -card.height / 2);
            const open = own && mine && card.item !== undefined;
            drawCard(context, view, treasure, card, open ? cardText(context, card, true).tall : card.height, open, page);
        });
    }
    context.globalAlpha = 1;
};

const drawCards = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, cards: readonly Card[], page: DrawPage, mine: boolean, sourceOf: (card: Card, place: number) => Point) => {
    const go = treasure.turn!.go!;
    const { now, pointer } = page;
    const held = mine ? pointer : page.positions?.[go.slot];
    const over = held ? cards.findIndex((card) => isIn(card, held) && !card.idle) : -1;
    const read = pointer ? cards.findIndex((card) => card.item && isIn(shrunk(card, mine), pointer)) : -1;
    const under = (role: string, { item, number, slot }: Card, place: number, isOn: boolean) => smooth(glideOf(`trailCard ${role} ${place} ${item ?? number ?? slot}`, isOn, now, pressFor, pressFor, 0));
    const hovered = cards.map((card, place) => ({ card, place, lifted: under("over", card, place, place === over), open: card.item ? under("read", card, place, place === read) : 0 })).sort((one, other) => one.lifted + one.open * 2 - other.lifted - other.open * 2);
    for (const { card, place, lifted, open, isHalo } of [...hovered.filter((each) => each.lifted).map((each) => ({ ...each, isHalo: true })), ...hovered.map((each) => ({ ...each, isHalo: false }))]) {
        const share = clamp((now - go.since - place * paces.dealEvery) / paces.deal, 0, 1);
        if (share <= 0) continue;
        const { width, height } = card;
        const seen = middleOf(shrunk(card, mine));
        const from = sourceOf(card, place);
        const lift = lifted * share ** 4;
        const tall = open ? cardText(context, card, true).tall : height;
        const [x, y] = [mix(from.x, seen.x, ease(share)), mix(from.y, mix(seen.y, card.y + height / 2, open), ease(share)) - lift * 10];
        const turn = (1 - share) * (place % 2 ? 0.5 : -0.5) + lift * (clamp(((held?.x ?? 0) - card.x) / width, 0, 1) - 0.5) * 0.1;
        context.globalAlpha = Math.min(1, share * 3);
        swell(context, x, y, mix(0.3, 1, bounceIn(share)) * mix(mine ? 1 : watched, 1, open) * (1 + 0.07 * Math.max(lift, open)), () => {
            context.translate(0, -height / 2);
            context.scale(1, mix(height / tall, 1, open));
            if (isHalo) {
                context.globalAlpha *= lift;
                context.translate(-width / 2, 0);
                return drawHalo(context, { x: 0, y: 0, width, height: tall, radius: radii.pill }, white);
            }
            noteThing(context, 0, tall / 2, width / 2, tall / 2, -9);
            drawCard(context, view, treasure, card, tall, open > 0, page);
        }, turn);
        context.globalAlpha = 1;
    }
};

const eventNow = { coins: `Walk over the gold for ${countText(coinStars, "star")} each`, lights: "Every roll counts double this round", gifts: "Everyone got an item", gems: "2 more gems are on the map", sale: "Everything in the shop is half price this round", care: "Everyone has all their hearts and a shield" };

const merchantLine = `Walk past with ${countText(merchantStars, "star")} to buy a treasure`;

const chestLine = `Walk over the key and bring it to the chest for ${countText(chestHolds, "treasure")}`;

const rushLine = "Gems count double and the ghost is faster";

const newsLooks: { [emblem in Emblem]?: string } = { rush: "#e2470f", merchant: "#a855f7", chest: "#c2700a", coins: "#d98a1f", lights: "#7c3aed", gifts: "#1d6fe0", gems: "#d9820a", sale: "#d81e4f", care: "#0a9b72" };

const drawNews = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, now: number): boolean => {
    const age = now - treasure.turn!.openedAt;
    const news = newsOf(treasure);
    if (!news.length || age >= newsFor) return false;
    const { kind, name, soon: ahead } = eventOf(treasure) ?? board.spec.events[0];
    const lines = news.map((each): { emblem: Emblem; title: string; text: string } => (each === "rush" ? { emblem: "rush", title: "Final Rush", text: rushLine } : each === "merchant" ? { emblem: "merchant", title: "A Merchant is Here", text: merchantLine } : each === "chest" ? { emblem: "chest", title: "A Locked Chest", text: chestLine } : { emblem: kind, title: name, text: each === "soon" ? ahead : eventNow[kind] }));
    const size = [1, 0.8, 0.62][lines.length - 1] ?? 0.62;
    lines.forEach(({ emblem, title, text }, place) => {
        const since = age - place * 260;
        const leaving = ease((age - newsFor + 260) / 260);
        if (since <= 0) return;
        const colour = newsLooks[emblem]!;
        const spread = (boardWidth * 0.98) / lines.length;
        const [x, y] = [boardWidth / 2 + (place - (lines.length - 1) / 2) * spread, 300];
        context.globalAlpha = Math.min(1, since / 90) * (1 - leaving);
        swell(context, mix(x, 160, leaving), mix(y, 110, leaving), size * (1 - 0.8 * leaving), () => {
            drawBurst(context, 0, 0, 250, `color-mix(in srgb, ${colour} 50%, white)`, since / 800, 18);
            swell(context, 0, 0, bounceIn(since / 380), () => {
                noteThing(context, 0, 0, 170, 170, -9);
                swell(context, 0, 0, 1, () => drawStill(context, `splash ${colour}`, [0, 0, 420, 420], (still) => {
                    const star = (reach: number, inner: number) => Array.from({ length: 32 }, (_, corner): Spot => [Math.cos((corner * Math.PI) / 16) * (corner % 2 ? inner : reach), Math.sin((corner * Math.PI) / 16) * (corner % 2 ? inner : reach)]);
                    shape(still, deepOf(colour, 0.35), star(178, 146), 14);
                    shape(still, colour, star(164, 134), 14);
                    disc(still, `color-mix(in srgb, ${colour} 78%, white)`, 0, 0, 118);
                    for (let ray = 0; ray < 16; ray++) shape(still, `color-mix(in srgb, ${colour} 52%, white)`, [[0, 0], [Math.cos((ray * Math.PI) / 8) * 118, Math.sin((ray * Math.PI) / 8) * 118], [Math.cos(((ray + 0.5) * Math.PI) / 8) * 118, Math.sin(((ray + 0.5) * Math.PI) / 8) * 118]], 1);
                    drawGlow(still, 0, 0, 110, white);
                    drawGlow(still, 0, 0, 110, white);
                }), now / 5200);
                swell(context, 0, -8, 1 + 0.03 * Math.sin(now / 240), () => drawEmblem(context, emblem, 0, 0, 92), 0.05 * Math.sin(now / 420));
            });
            swell(context, 0, 132, bounceIn((since - 120) / 260), () => drawWord(context, title, 0, 0, { size: 68, colour: deepOf(colour, 0.3) }));
            swell(context, 0, 200, bounceIn((since - 200) / 260), () => {
                const wide = textWidth(context, text, 30, 700) + gap * 3;
                noteThing(context, 0, 0, wide / 2, 28, -9);
                drawSlab(context, { x: -wide / 2, y: -27, width: wide, height: 56, radius: 27 }, colour, { depth: depths.panel });
                drawText(context, text, 0, -2, { size: 30, weight: 700, align: "center" });
            });
        });
        context.globalAlpha = 1;
    });
    return true;
};

const tricks: { [board: string]: Emblem } = { pirateCove: "ferry", frostPeak: "ice", lostTemple: "doors", lavaLagoon: "stones", cloudCastle: "rainbow", neonHarbor: "monorail" };

interface Badge extends Point {
    emblem: Emblem;
    title: string;
    about: string | string[];
    colour: string;
}

const badges = { reach: 27, each: 64 };

const badgesOf = (board: Board, treasure: Treasure): Badge[] => {
    const { kind, name, soon: ahead } = eventOf(treasure) ?? board.spec.events[0];
    const event = treasure.event;
    const soon = event !== null && event.round > treasure.round;
    const trick = board.spec.trick.about(treasure);
    const shown: Omit<Badge, "x" | "y">[] = [
        ...(rushing(treasure) ? [{ emblem: "rush" as const, title: "Final Rush", about: rushLine, colour: newsLooks.rush! }] : []),
        { emblem: tricks[board.id], title: trick.text, about: trick.about, colour: trick.bad ? colours.danger : slabs.plain },
        ...(soon ? [{ emblem: kind, title: `${name} Next`, about: ahead, colour: newsLooks[kind]! }] : event && (kind === "lights" || kind === "sale") ? [{ emblem: kind, title: name, about: eventNow[kind], colour: colours.good }] : []),
        ...(treasure.chest ? [{ emblem: "key" as const, title: treasure.chest.holder === null ? "Find the Key" : "Chest Key is Taken", about: chestLine, colour: newsLooks.chest! }] : []),
        ...(treasure.round === 1 ? [{ emblem: "help" as const, title: "Hover for Info", about: "Everything on the map explains itself", colour: colours.accentBlue }] : []),
    ];
    return shown.map((badge, place) => ({ ...badge, x: edge + place * badges.each, y: hudHeight + gap + badges.reach }));
};

const drawBadges = (context: CanvasRenderingContext2D, shown: readonly Badge[], now: number) => {
    for (const { emblem, title, colour, x, y } of shown) {
        const age = shownFor(`badge ${emblem}`, title, now);
        swell(context, x, y, bounceIn(age / 320), () => {
            drawFrame(context, 0, 0, badges.reach, colour);
            drawEmblem(context, emblem, 0, 0, 19);
        });
        if (emblem !== "help") continue;
        const width = textWidth(context, title, sizes.label, 700) + gap * 2;
        drawSlab(context, { x: x + badges.reach + tileGap, y: y - 17, width, height: 38, radius: 19 }, colour);
        drawText(context, title, x + badges.reach + tileGap + width / 2, y, { weight: 700, align: "center" });
    }
};

const tipOf = (view: CursorPartyView, board: Board, treasure: Treasure, spot: Point, shown: { pawns: readonly Pawn[]; gems: readonly number[]; ghost: Point; badges: readonly Badge[]; cards: readonly Card[]; seats: readonly Seat[]; asleep: boolean }, now: number): Tip | null => {
    const badge = shown.badges.find((each) => apart(each, spot) <= badges.reach + 4);
    if (badge) return { key: badge.title, title: badge.title, text: badge.about, x: badge.x, y: badge.y + badges.reach + tileGap, below: true };
    const stone = stonesOf(treasure).find((each) => apart(each, spot) <= track.each / 2);
    if (stone) {
        const event = treasure.event?.round === stone.round ? eventOf(treasure) : null;
        const about = [...(event ? [`${event.name}: ${stone.round > treasure.round ? event.soon.replace(" next round", "") : eventNow[event.kind]}`] : []), ...(stone.round > treasure.round && chestComes(treasure.rounds, stone.round) ? ["A locked chest appears"] : []), ...(rushing({ round: stone.round, rounds: treasure.rounds }) ? [`Final Rush: ${rushLine}`] : [])];
        return { key: `round ${stone.round}`, title: `Round ${stone.round} of ${treasure.rounds}`, text: about.length ? about : stone.round === treasure.round ? "This round" : stone.round < treasure.round ? "Played" : "Still to come", x: stone.x, y: hudHeight, below: true };
    }
    if (cardAt(shown.cards, spot)) return null;
    const about = (slot: number, at: Point): Tip => {
        const player = view.players.find((each) => each.slot === slot);
        const bag = bagNow(treasure, slot, now).map((item) => itemTexts[item].title);
        const changes = changesOf(treasure);
        const status = player && statusOf(player);
        return { key: `player ${slot}`, title: nameOf(view, slot), text: [...(status ? [status] : []), countText(amountAt(treasure.held[slot] ?? 0, changes, slot, "gem", now), "Treasure"), `${heartsNow(treasure, slot, now)} of ${heartsMost} Hearts`, countText(amountAt(player?.score ?? 0, changes, slot, "star", now), "Star"), bag.length ? "Items" : "No Items", ...bag.map((item) => `  ${item}`), ...(treasure.shields.includes(slot) ? ["Shield is Up"] : []), ...(treasure.mirrors.includes(slot) ? ["Mirror is Up"] : []), ...(treasure.slowed.includes(slot) ? ["Next Roll is Halved"] : []), ...(isSafe(treasure, slot) ? ["Safe by the Start"] : [])], ...at };
    };
    const seat = shown.seats.find((each) => isIn(each, spot));
    if (seat) return about(seat.slot, { x: spot.x, y: seat.y - gap * 2 });
    const pawn = [...shown.pawns].reverse().find((each) => each.space !== null && apart({ x: each.x, y: each.y - standHeight / 2 }, spot) <= pawnSize + 4);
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
    const thrower = treasure.bananas[space];
    if (thrower !== undefined) return said(`${nameOf(view, thrower)}'s Banana Peel`, "The next rival to walk over it slips and stops here");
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

const inks = { good: "#0a5a3c", bad: "#8a1027", gold: "#7a3f00" };

const wordSize = 42;

const wordRow = wordSize * 1.25;

interface Word {
    text: string;
    picture: Emblem | Item;
    x: number;
    rows: number[];
    at: number;
    ink: string;
}

const drawWords = (context: CanvasRenderingContext2D, board: Board, treasure: Treasure, pawns: readonly Pawn[], steps: Point | null, now: number) => {
    const { go = null, moves = [], uses = [], haunt = null } = treasure.turn ?? {};
    const top = hudHeight + wordSize;
    const words: Word[] = [];
    const over = (slot: number, space: number, off = 40, onward: readonly number[] = []): Pick<Word, "x" | "rows"> => {
        const { x, y } = board.spaces[space];
        const up = y - Math.max(spaceRadius + off, (risen.get(slot) ?? 0) + wordSize / 2 + 4) - (onward.length || (slot === go?.slot && go.left > 0) ? stepsReach * 2 : 0);
        const down = y + 120;
        const covers = (row: number) => (Math.abs(board.die.x - x) < dice.button + 160 && Math.abs(board.die.y + 10 - row) < dice.button + 36) || pawns.some((pawn) => pawn.slot !== slot && pawn.space !== null && pawn.space !== space && Math.abs(pawn.x - x) < 170 && Math.abs(pawn.y - row + 30) < wordRow + nameHeight / 2) || onward.map((each) => board.spaces[each]).some((next) => Math.abs(next.x - x) < 210 && row > next.y - 160 && row < next.y + 60);
        const above = [up, up - wordRow, up - wordRow * 2].filter((row) => row >= top);
        const below = [down, down + wordRow, down + wordRow * 2].filter((row) => row < namesEnd);
        return { x, rows: [...above, ...below].sort((one, other) => Number(covers(one)) - Number(covers(other))) };
    };
    const said = (text: string, picture: Emblem | Item, spot: Pick<Word, "x" | "rows">, at: number, ink: string) => words.push({ text, picture, ...spot, at, ink });
    const harmed = ({ hearts, out }: Hurt): readonly [string, Emblem] => (out ? ["Knocked Out", "broken"] : hearts < 0 ? [`+${countText(-hearts, "Heart")}`, "heart"] : [`-${countText(hearts, "Heart")}`, "broken"]);
    for (const [place, use] of uses.entries()) {
        const gained = uses[place + 1]?.at === use.lands ? undefined : (use.became ?? (use.struck.length ? undefined : use.prize));
        if (gained) said(isItem(gained) ? itemTexts[gained].title : `+${gained}`, isItem(gained) ? gained : gained.includes("Star") ? "star" : "gem", over(use.slot, use.from, use.became ? 108 : 96), use.lands, inks.good);
        for (const struck of use.struck) {
            const { slot, space, guard, hurt, loot } = struck;
            const at = healedAt(use, struck) + (use.item === "slow" || use.item === "trade" ? settleFor : 0);
            const spot = over(slot, space, Math.max(40, guard ? 0 : tossOf(use.item)));
            if (guard) said(guard === "mirror" ? "Sent Back" : "Blocked", guard, spot, at, inks.good);
            else if (hurt) said(...harmed(hurt), spot, at, hurt.hearts < 0 ? inks.good : inks.bad);
            else if (loot) said(isItem(loot) ? `Lost ${itemTexts[loot].title}` : `-${loot}`, isItem(loot) ? loot : loot.includes("Star") ? "star" : "gem", spot, at, inks.bad);
            else said(use.item === "whistle" ? "Hunted" : use.item === "ufo" ? "Carried Off" : "Slowed", use.item, spot, at, inks.bad);
        }
    }
    for (const move of moves) {
        const { found, hurt, blocked, paid, slot } = move;
        const spot = over(slot, move.path.at(-1) ?? move.from, found === "mine" && !blocked ? tossOf(found) : undefined);
        const passing = (space: number, off?: number) => over(slot, space, off, move.path.slice(move.path.indexOf(space) + 1));
        const at = landingOf(move);
        if (blocked) said("Blocked", "shield", spot, at, inks.good);
        else if (hurt) said(...(hurt.hearts ? harmed(hurt) : (["Full Hearts", "heart"] as const)), spot, at, found === "heal" ? inks.good : inks.bad);
        else if (found === "trap") said(paid ? `-${countText(paid, "Star")}` : "Trapped", paid ? "star" : "trap", spot, at, inks.bad);
        else if (found === "banana") said("Slipped", "banana", spot, at, inks.bad);
        else if (found === "again") said("Roll Again", "again", spot, at, deepOf(lookOf(slot).colour, 0.4));
        else if (found === "lucky" || found === "spare") said(`+${countText(luckyStars, "Star")}`, "star", spot, at, inks.gold);
        else if (found === "gift") said("Gift", "gifts", spot, at, deepOf(lookOf(slot).colour, 0.4));
        if (move.bought !== null) said("+1 Treasure", "gem", passing(move.bought, 92), passedAt(move, move.bought), inks.gold);
        if (move.chest !== null) said(`+${countText(chestHolds, "Treasure")}`, "gem", passing(move.chest, 76), passedAt(move, move.chest), inks.gold);
        for (const take of takesOf([move])) said(`+${countText(move.worth, "Treasure")}`, "gem", passing(take.lies), take.at, inks.gold);
        for (const space of move.coins) said(`+${countText(coinStars, "Star")}`, "star", passing(space, 14), passedAt(move, space), inks.gold);
    }
    if (haunt && haunt.caught !== null) said(haunt.blocked ? "Blocked" : "-1 Treasure", haunt.blocked ? "shield" : "gem", over(haunt.caught, haunt.path.at(-1) ?? haunt.from), caughtAt(haunt), haunt.blocked ? inks.good : inks.bad);
    const told: { x: number; y: number; half: number; at: number }[] = [];
    for (const { text, picture, x, rows, at, ink } of words.sort((one, other) => one.at - other.at)) {
        const room = wordSize * 1.2;
        const half = (textWidth(context, text, wordSize, 900) + room) / 2;
        const y = rows.find((row) => told.every((other) => at - other.at >= paces.word || Math.abs(other.x - x) >= other.half + half || Math.abs(other.y - row) >= wordRow)) ?? rows[0];
        told.push({ x, y, half, at });
        const age = now - at;
        if (age < 0 || age >= paces.word) continue;
        const clash = steps && Math.abs(steps.x - x) < half + stepsReach && y - 38 < steps.y + stepsReach && y > steps.y - stepsReach * 2;
        const lies = slideTo(`word ${told.length}`, !clash ? { x, y } : steps.y - stepsReach * 2 > top ? { x, y: steps.y - stepsReach } : { x: steps.x + (steps.x > boardWidth / 2 ? -1 : 1) * (half + stepsReach + gap * 2), y: steps.y + 38 }, now);
        context.globalAlpha = Math.min(1, (paces.word - age) / 260);
        swell(context, clamp(lies.x, gap + half, boardWidth - gap - half), Math.max(top, lies.y - 26 * ease(age / 320) - (age / paces.word) * 12), bounceIn(age / 240), () => {
            if (isItem(picture)) drawItem(context, picture, wordSize * 0.5 - half, 0, wordSize * 0.52, white);
            else drawEmblem(context, picture, wordSize * 0.5 - half, 0, wordSize * 0.62);
            drawWord(context, text, room / 2, 0, { size: wordSize, colour: ink });
        });
        context.globalAlpha = 1;
    }
};

const drawWay = (context: CanvasRenderingContext2D, points: readonly Point[], colour: string, walker: string, now: number) => {
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const [width, ink, dash] of [[24, "rgba(8, 10, 20, 0.45)", []], [17, colour, []], [11, shadeOf(walker, 0.88), []], [5, white, [1, 22]]] as const) {
        context.lineWidth = width;
        context.strokeStyle = ink;
        context.setLineDash([...dash]);
        context.lineDashOffset = -now / 22;
        traceCurve(context, points.map(({ x, y }): Spot => [x, y]));
        context.stroke();
    }
    context.setLineDash([]);
};

interface Ways {
    colour: string;
    from: number;
    options: Step[];
    under: Step | undefined;
    left: number;
}

const trodden = new Map<string, { path: number[]; ends: number[]; lit: number[]; colour: string; walker: string; isWalked: boolean }>();

export const drawWays = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, page: DrawPage): Ways => {
    const board = boardOf(treasure.board);
    const { go = null, moves = [] } = treasure.turn ?? {};
    const { now } = page;
    const ringed = go?.slot === (page.you ?? page.slot) ? colours.accent : colours.text;
    const choosing = go?.stage === "pick" && now >= go.rolledAt! + tumbleFor && treasure.pawns[go.slot] !== undefined;
    const options = choosing ? optionsOf(treasure, view.players, go) : [];
    const pointer = go ? page.positions?.[go.slot] : undefined;
    const from = go ? treasure.pawns[go.slot]! : 0;
    const under = pointer ? wayAt(board, from, options, pointer) : undefined;
    const walked = moves.find((move) => move.slot === go?.slot && now < landingOf(move));
    const shown = walked ? { end: walked.path.at(-1)!, path: walked.path, from: walked.from } : under && { ...under, from };
    const taken = shown ? `${shown.from} ${shown.path[0]}` : null;
    const lies = shownFor("trailWay", taken, now);
    if (shown) {
        const lit = walked ? [shown.end] : endsOf(roadsFor(treasure, view.players, go!.slot), from, shown.path[0], go!.left);
        trodden.set(taken!, { path: [shown.from, ...shown.path], ends: [...new Set([...(trodden.get(taken!)?.ends ?? []), ...lit])], lit, colour: ringed, walker: lookOf(go!.slot).colour, isWalked: Boolean(walked) });
    }
    for (const [way, { path, ends, lit, colour, walker, isWalked }] of trodden) {
        const stays = smooth(glideOf(`way ${way}`, way === taken && lies >= 100, now, pressFor, fadeFor, 0));
        if (!stays && way !== taken) trodden.delete(way);
        if (!stays) continue;
        context.globalAlpha = stays;
        drawWay(context, path.map((space) => board.spaces[space]), colour, walker, now);
        for (const end of ends) {
            const { x, y } = board.spaces[end];
            context.globalAlpha = stays * glideOf(`way ${way} ring ${end}`, lit.includes(end), now, fadeFor, fadeFor, 0);
            drawGlow(context, x, y, 74, colours.accent);
            ring(context, colour, strokes.bold, x, y, spaceRadius + 5 + 2 * Math.sin(now / 200));
            const up = y - spaceRadius - 24 + 4 * Math.sin(now / 200);
            context.globalAlpha = stays * glideOf(`way ${way} flag ${end}`, !isWalked, now, fadeFor, fadeFor, 0);
            disc(context, colour, x, up, 17);
            drawIcon(context, "flag", x + 1, up, 13, colours.chrome);
        }
        context.globalAlpha = 1;
    }
    const left = go && go.rolled !== null && now >= go.rolledAt! + tumbleFor ? go.left + (walked ? walked.path.filter((space) => now < passedAt(walked, space)).length : 0) : 0;
    return { colour: ringed, from, options, under, left };
};

const arrowCorners: Spot[] = [[-27, -11], [3, -11], [3, -27], [33, 0], [3, 27], [3, 11], [-27, 11]];

let pointed: Ways | null = null;

export const drawArrows = (context: CanvasRenderingContext2D, board: Board, ways: Ways, slot: number, now: number): void => {
    if (ways.options.length) pointed = ways;
    const shown = glideOf(`arrows ${slot}`, ways.options.length > 0, now, fadeFor, fadeFor, 0);
    if (!pointed || !shown) return;
    const { from, options, under } = pointed;
    const { colour } = lookOf(slot);
    context.globalAlpha = shown;
    for (const option of options) {
        const spot = arrowOf(board, from, option);
        const next = board.spaces[option.path[0]];
        const angle = Math.atan2(next.y - board.spaces[from].y, next.x - board.spaces[from].x);
        const hop = 7 * Math.abs(Math.sin(now / 230));
        const over = smooth(glideOf(`arrow ${from} ${option.path[0]}`, option === under, now, pressFor, pressFor, 0));
        swell(context, spot.x + Math.cos(angle) * hop, spot.y + Math.sin(angle) * hop, 1 + 0.25 * over, () => drawStill(context, `arrow ${colour}`, [0, 0, 110, 110], (still) => {
            const grownBy = (by: number) => arrowCorners.map(([x, y]): Spot => [x + Math.sign(x - 3) * by * (Math.abs(x - 3) < 1 ? 0 : 1), y + Math.sign(y) * by]);
            drawGlow(still, 0, 0, 54, colour);
            shape(still, "rgba(8, 10, 20, 0.55)", grownBy(12), 9);
            shape(still, white, grownBy(8), 8);
            shape(still, shadeOf(colour, 0.7), grownBy(2), 5);
            shape(still, colour, arrowCorners, 5);
        }), angle);
    }
    context.globalAlpha = 1;
};

const drawSweep = (context: CanvasRenderingContext2D, treasure: Treasure, you: number | undefined, now: number) => {
    const { go = null, moves = [] } = treasure.turn ?? {};
    const age = go ? now - go.startedAt : -1;
    if (!go || go.slot !== you || age < 0 || age >= paces.sweep) return;
    const { colour } = lookOf(go.slot);
    const [into, out] = [ease(age / 260), clamp((age - paces.sweep + 340) / 340, 0, 1) ** 2];
    const x = boardWidth / 2 - boardWidth * 1.1 * (1 - into) + boardWidth * 1.2 * out + (age - paces.sweep / 2) * 0.05;
    context.globalAlpha = 1 - out;
    swell(context, x, 470, 1, () => {
        for (let part = -4; part <= 4; part++) noteThing(context, part * 300, 0, 190, 92, -9);
        drawStill(context, `sweep ${colour}`, [0, 0, boardWidth + 300, 260], (still) => {
            const band = (tall: number, lean: number): Spot[] => [[-960 + lean, -tall], [1080 + lean, -tall], [960 - lean, tall], [-1080 - lean, tall]];
            shape(still, "rgba(8, 10, 20, 0.35)", band(92, 0), 20);
            shape(still, shadeOf(colour, 0.55), band(82, 0), 20);
            shape(still, colour, band(74, 0), 18);
            shape(still, `color-mix(in srgb, ${colour} 68%, white)`, band(74, 0).map(([left, y]) => [left, y < 0 ? y : -52]), 10);
            shape(still, deepOf(colour, 0.45), band(56, 0), 14);
            for (let mark = 0; mark < 9; mark++) for (const side of [-1, 1]) {
                const at = side * (560 + mark * 62) - 10;
                still.globalAlpha = 0.5 - mark * 0.05;
                shape(still, colour, [[at - 22, -34], [at + 4, -34], [at + 32, 0], [at + 4, 34], [at - 22, 34], [at + 6, 0]], 3);
            }
        }, 1);
        const again = moves.some((move) => move.slot === go.slot && move.at < go.startedAt);
        const text = again ? "Once More" : "Your Turn";
        const half = textWidth(context, text, sizes.huge, 900) / 2;
        const pop = bounceIn((age - 90) / 300);
        swell(context, -half - 20, 0, pop, () => {
            drawFrame(context, 0, 0, 74, colour, deepOf(colour, 0.25));
            drawMarker(context, go.slot, 0, 12 - 10 * Math.abs(Math.sin(age / 110)), 42);
        });
        swell(context, 74, 0, pop, () => drawWord(context, text, 0, 0, { size: sizes.huge, colour: deepOf(colour, 0.5) }));
    }, -0.035);
    context.globalAlpha = 1;
};

const drawSleeve = (context: CanvasRenderingContext2D, colour: string): void => void drawAlong(context, `item sleeve ${colour}`, [[0, 0], [60, 0]], 10, 0.92);
const inColour: Partial<Record<Item, (context: CanvasRenderingContext2D, colour: string) => void>> = {
    balloon: (context, colour) => drawProp(context, "balloon", 0, 0, { colour }),
    bowl: (context, colour) => drawProp(context, "ball", 0, 0, { colour }),
    pocket: drawSleeve,
    purse: drawSleeve,
    slots: (context, colour) => drawToken(context, "box", { x: 0, y: 0 }, 1, colour),
    thief: drawSleeve,
    trap: (context, colour) => [-1, 0, 1].forEach((half) => [0, 1, 2, 3, 4, 5].forEach((step) => drawTrap(context, 0, 0, colour, step / 5, half))),
};
const keepBags = (context: CanvasRenderingContext2D, { players }: CursorPartyView, { bags }: Treasure): void =>
    layAhead(`trail bags ${JSON.stringify(bags)}`, () => {
        for (const { slot } of players) {
            const { colour } = lookOf(slot);
            for (const item of bags[slot]?.includes("box") ? items : (bags[slot] ?? [])) {
                drawToken(context, item, { x: 0, y: 0 }, 1, colour);
                inColour[item]?.(context, colour);
            }
        }
    });

let rehearsals = 0;

export const rehearseGo = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, page: DrawPage): void => {
    const [one] = view.players;
    if (!treasure.turn || treasure.turn.go || !one || (rehearsals > 1 && !isFinding())) return;
    rehearsals++;
    if (isFinding()) {
        const { socket } = partsOf(seatsOf(view.players.map((player) => player.slot))[0].width);
        for (const item of items) {
            drawPicture(context, item, 0, 0);
            drawItem(context, item, 0, 0, 15, white);
            drawItem(context, item, 0, 0, wordSize * 0.52, white);
            drawItem(context, item, 0, 0, socket[2]);
        }
        keepBags(context, view, treasure);
        drawLever(context);
        drawBand(context, [0, 0], { x: 40, y: 0 }, 1);
        for (const prop of ["lid", "heart", "gem", "machine", "mineOff", "bombHot", "pocketFist", "purseFist", "thiefFist"] as const) drawProp(context, prop, 0, 0);
        drawProp(context, "stone", 0, 0, { colour: "#a48766" });
        for (const colour of rockets) drawProp(context, "stick", 0, 0, { colour });
        for (const emblem in newsLooks) drawEmblem(context, emblem as Emblem, 0, 0, 92);
        for (let opened = 0; opened <= 0.4; opened += 0.02) drawChest(context, 0, 0, opened);
        drawKey(context, 0, 0, 1);
        drawMerchant(context, 0, 0, 0);
    }
    const { now } = page;
    const { slot } = one;
    const go: Go = { slot, startedAt: now - paces.sweep / 2, stage: "roll", since: now - paces.deal / 2, until: now + soonFor, item: null, dice: [], rolled: null, rolledAt: null, left: 0, before: null, auto: false, again: 0, shopped: false, gifts: [], rival: null };
    const turn = { ...treasure.turn, go };
    const played: Treasure = { ...treasure, turn, bags: { [slot]: ["rocket", "shield", "twice"] } };
    const cards = cardsOf(played, view.players);
    drawTurn(context, view, played, slot, now);
    drawRoll(context, boardOf(treasure.board), turn, go, true, false, { x: 0, y: 0 }, now);
    drawCards(context, view, played, cards, { ...page, pointer: middleOf(cards[0]) }, true, middleOf);
    drawSweep(context, played, slot, now);
};

export const drawPanels = (context: CanvasRenderingContext2D, view: CursorPartyView, treasure: Treasure, page: DrawPage, { pawns, gems, ghost, asleep, ways }: { pawns: readonly Pawn[]; gems: readonly number[]; ghost: Point; asleep: boolean; ways: Ways }): void => {
    const board = boardOf(treasure.board);
    const { turn } = treasure;
    const { go = null } = turn ?? {};
    const { now } = page;
    const you = page.you ?? page.slot;
    const mine = go?.slot === you;
    const steps = stepsAt(treasure, pawns, ways);
    const stepped = shownFor("trailSteps", steps ? ways.left : null, now);
    const stands = drawPlates(context, view, treasure, page);
    keepBags(context, view, treasure);
    const walker = steps && pawns.find((pawn) => pawn.slot === go!.slot);
    const beside = walker ? slideTo("steps", { x: steps.x - walker.x, y: steps.y - walker.top }, now) : null;
    if (beside) swell(context, walker!.x + beside.x, walker!.top + beside.y, struck(stepped, 0.45), () => drawWord(context, String(ways.left), 0, 0, { size: sizes.display, colour: deepOf(lookOf(go!.slot).colour, 0.55) }));
    drawWords(context, board, treasure, pawns, steps, now);
    if (!turn) return;
    for (const { slot, hurt, at } of turn.uses.flatMap((use) => use.struck)) if (slot === you && hurt && hurt.hearts > 0) drawRim(context, colours.danger, now < at ? 0 : 1 - ease((now - at) / struckFor));
    const duelling = turn.duel && now < duelUntil(turn.duel);
    drawSlab(context, { x: scoresAt.trail - 50, y: scoresAt.y - 21, width: 112, height: 42, radius: 21 }, slabs.plain);
    drawTrack(context, treasure, now);
    drawTurn(context, view, treasure, you, now);
    drawDice(context, treasure, page, true);
    const cards = cardsOf(treasure, view.players);
    const shown = badgesOf(board, treasure);
    drawBadges(context, shown, now);
    const { since, until } = go ?? { since: 0, until: 0 };
    const aim = mine ? page.pointer : page.positions?.[go?.slot ?? -1];
    if (hand.cards.length && now - hand.at < staleAfter && (!cards.length || since !== hand.since)) thrown = { ...hand, picked: aim && now < hand.until ? cardAt(hand.cards, aim) : undefined, at: now };
    drawThrown(context, view, treasure, page);
    if (go && cards.length) {
        const own = board.spaces[treasure.pawns[go.slot] ?? 0];
        const stand = stands.find((each) => each.slot === go.slot)!;
        const parts = partsOf(stand.width);
        drawCards(context, view, treasure, cards, page, mine, (card, place) => (go.stage === "roll" ? stand.at(parts.socket, place * parts.socket[3]) : card.number ? board.die : card.slot === undefined ? own : board.spaces[treasure.pawns[card.slot] ?? 0]));
    }
    if (!page.pointer || (clickedAt && apart(clickedAt, page.pointer) > gap)) clickedAt = null;
    else if (!cards.length && cardAt(hand.cards, page.pointer)) clickedAt = page.pointer;
    hand = { cards, mine, since, until, at: now };
    if (duelling) return;
    const told = drawNews(context, board, treasure, now);
    drawSweep(context, treasure, you, now);
    const tip = page.pointer && !told && !clickedAt ? tipOf(view, board, treasure, page.pointer, { pawns, gems, ghost, badges: shown, cards: cards.map((card) => shrunk(card, mine)), seats: stands, asleep }, now) : null;
    const [lies, rests] = [shownFor("trailUnder", tip && tip.key, now), shownFor("trailPointer", page.pointer ? `${page.pointer.x} ${page.pointer.y}` : null, now)];
    const isCalm = !steps && pawns.every((pawn) => pawn.space !== null);
    opened = tip && (tip.key === opened || (rests <= lies && lies >= 160) || (isCalm && lies >= paces.fly)) ? tip.key : null;
    drawTip(context, opened === null ? null : tip, now);
};

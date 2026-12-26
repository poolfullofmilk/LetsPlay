import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { drawMarker, drawMarkers, lookOf } from "../Players.ts";
import { seeded, shuffle, whole } from "../Random.ts";
import { answerFor, firstAfter, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { type Paint, beam, block, disc, fadeDown, flood, line, pool, ring, shade, shadow, shape, vignette } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, domed, drawBoxes, drawCross, drawGlow, drawLayer, drawNotice, drawPop, drawRound, drawShadowOf, drawText, depths, ease, fadeFor, pointerSize, popFor, pressFor, radii, shownFor, sizes, strokes, terrain } from "../Theme.ts";
import { bounceIn, drawBurst } from "../Toon.ts";
import { drawPicture, drawSign } from "./Pictures.ts";
import { showToy } from "../Toy/Front.ts";
import { drawAuction, drawSeats, stirAuction } from "../Toy/Places/BlindAuction.ts";
import { footOf, puffedToy } from "../Toy/Puffed.ts";
import { keepToys } from "../Toy/Toys.ts";

export type Kind = "plain" | "mystery" | "lowest" | "second" | "everyone" | "twins" | "chest" | "half";

interface Lot {
    round: number;
    kind: Kind;
    thing: string;
    worth: number | null;
    at: number;
    until: number;
}

interface Bid {
    coins: number;
    locked: boolean;
}

interface Sale {
    bids: BySlot;
    winners: number[];
    paid: BySlot;
    worth: number;
}

export interface BlindAuctionGame extends MiniGameState {
    room: number;
    copies: number;
    things: string[];
    worths: number[];
    kinds: Kind[];
    round: number;
    lot: Lot | null;
    bids: { [slot: number]: Bid };
    sale: Sale | null;
    endedAt: number | null;
    nextAt: number;
    coins: BySlot;
    points: BySlot;
    deals: { [slot: number]: { worth: number; paid: number } | undefined };
}

interface BlindAuctionView {
    endsAt: number;
    room: number;
    round: number;
    copies: number;
    lot: Lot | null;
    bidders: number[];
    locked: number[];
    sale: Sale | null;
    endedAt: number | null;
    coins: BySlot;
    points: BySlot;
}

export const rounds = 8;
export const purse = 100;
export const step = 5;
export const bidFor = 8000;
export const showFor = 3400;
export const coinsAPoint = 20;
export const allowance = 10;
const raiseAfter = 150;
const raiseEvery = 90;
const crossAfter = 1150;
export const gavelAfter = 1500;

export const worths = [2, 4, 5, 6, 7, 8, 10, 12];
export const closingFor = 3000;
export const chestHolds = 60;
export const specialLots = 4;
export const signs: { [kind in Exclude<Kind, "plain">]: string } = {
    mystery: "Mystery Box",
    lowest: "Lowest Bid Wins",
    second: "Pay the Second Bid",
    everyone: "Everyone Pays",
    twins: "Two for One",
    chest: "Coins Inside",
    half: "Half Price",
};
const specials = Object.keys(signs) as (keyof typeof signs)[];

export const things: { [name: string]: string } = {
    "Royal Toilet": "Toilet",
    "Grandpa's Undies": "Underpants",
    "Left Boot": "Boot",
    "Used Toothbrush": "Toothbrush",
    "Half a Sandwich": "Sandwich",
    "Lucky Pickle": "Pickle",
    "Haunted Teapot": "Teapot",
    "Famous Potato": "Potato",
    "Cursed Plunger": "Plunger",
    "Lonely Sock": "Sock",
    "Fake Mustache": "Mustache",
    "Moldy Cheese": "Cheese",
    "Wisdom Tooth": "Tooth",
    "Garden Gnome": "Garden Gnome",
    "Dusty Disco Ball": "Disco Ball",
    "Stolen Pyramid": "Pyramid",
    "Last Week's Taco": "Taco",
    "Foggy Crystal Ball": "Crystal Ball",
    "Retired Shark": "Shark",
    "Muddy Pig": "Pig",
    "Angry Bee": "Bee",
    "Leaky Umbrella": "Umbrella",
    "Grandma's Phone": "Phone",
    "Old Bathtub": "Bathtub",
    "Royal Crown": "Crown",
    "Late Clock": "Clock",
    "Key to Nothing": "Key",
    "Rare Goldfish": "Fish",
    "Huggable Cactus": "Cactus",
    "Racing Snail": "Snail",
    "Somebody's Skull": "Skull",
    "Dinosaur Bone": "Bone",
    "Private Island": "Island",
    "Pocket Volcano": "Volcano",
    "Blunt Sword": "Sword",
    "Flying Broom": "Broom",
    "Secondhand Wand": "Magic Wand",
    "Rubber Duck": "Duck",
    "Silent Guitar": "Guitar",
    "Empty Gift": "Gift",
    "Lost Penguin": "Penguin",
    "Giant Donut": "Donut",
    "Cold Pizza": "Pizza",
    "Shy Ghost": "Ghost",
    "Golden Toilet Paper": "Toilet Paper",
    "Polite Bomb": "Bomb",
    "Bigfoot's Foot": "Foot",
    "Tall Top Hat": "Top Hat",
    "Haunted Toaster": "Toaster",
    "Robot Butler": "Robot",
};
const chestName = "Coin Chest";

export const copiesFor = (players: number): number => (players <= 5 ? 1 : players <= 8 ? 2 : 3);

const rail = { left: 360, y: 644, apart: 12, reach: 62 };
export const railX = (coins: number): number => rail.left + coins * rail.apart;
export const railY = rail.y;

export const stopAt = ({ x, y }: Point, coins: number): number | null =>
    Math.abs(y - rail.y) > rail.reach || x < rail.left - rail.reach || x > railX(purse) + rail.reach ? null : clamp(Math.round((x - rail.left) / rail.apart / step) * step, 0, Math.min(coins, purse));

export const pressed = (bid: Bid | null, stop: number): Bid => ({ coins: stop, locked: bid?.coins === stop });

export const saleOf = (bids: BySlot, copies: number, kind: Kind = "plain"): number[] => {
    const slots = Object.keys(bids).map(Number);
    return slots
        .filter((slot) => bids[slot] > 0 && slots.every((other) => other === slot || bids[other] !== bids[slot]))
        .sort((one, other) => (kind === "lowest" ? bids[one] - bids[other] : bids[other] - bids[one]))
        .slice(0, copies);
};

export const paidFor = (bids: BySlot, winners: readonly number[], kind: Kind): BySlot => {
    const price = (bid: number): number => (kind === "half" ? bid / 2 : kind === "second" ? Math.max(0, ...Object.values(bids).filter((other) => other < bid)) : bid);
    return Object.fromEntries((kind === "everyone" ? Object.keys(bids).map(Number) : winners).map((slot) => [slot, Math.round(price(bids[slot]))]));
};

const startRound = (game: BlindAuctionGame, effects: Effect[]) => {
    const kind = game.kinds[game.round];
    game.lot = { round: game.round + 1, kind, thing: kind === "chest" ? chestName : game.things[game.round], worth: kind === "mystery" ? null : worthOf(game, game.round), at: game.nextAt, until: game.nextAt + bidFor };
    if (game.round) for (const slot of game.slots) game.coins[slot] = (game.coins[slot] ?? 0) + allowance;
    game.round += 1;
    Object.assign(game, { bids: {}, sale: null, endedAt: null });
    effects.push({ kind: "sound", name: "shop", at: game.nextAt }, { kind: "note", text: `Started Lot ${game.round}` });
};

const worthOf = ({ kinds, worths }: BlindAuctionGame, index: number): number => (kinds[index] === "chest" ? 0 : worths[index] * (kinds[index] === "twins" ? 2 : 1));

const bonusOf = (round: number, coins: number): number => (round === rounds ? Math.floor(coins / coinsAPoint) : 0);

const settle = (game: BlindAuctionGame, { kind }: Lot, now: number, effects: Effect[]) => {
    const endedAt = Math.round(now);
    const worth = worthOf(game, game.round - 1);
    const bids = Object.fromEntries(game.slots.flatMap((slot) => (game.bids[slot] && !game.away?.has(slot) ? [[slot, game.bids[slot].coins]] : [])));
    const winners = saleOf(bids, game.copies, kind);
    const paid = paidFor(bids, winners, kind);
    for (const slot of Object.keys(paid).map(Number)) game.coins[slot] -= paid[slot];
    for (const slot of winners) {
        game.points[slot] = (game.points[slot] ?? 0) + worth;
        if (kind === "chest") game.coins[slot] += chestHolds;
        const best = game.deals[slot];
        if (worth && paid[slot] && (!best || worth / paid[slot] > best.worth / best.paid)) game.deals[slot] = { worth, paid: paid[slot] };
        effects.push({ kind: "sound", name: "cash", slot, at: endedAt + gavelAfter });
    }
    for (const slot of game.slots) {
        game.points[slot] = (game.points[slot] ?? 0) + bonusOf(game.round, game.coins[slot] ?? 0);
        if (bids[slot] > 0 && Object.keys(bids).some((other) => Number(other) !== slot && bids[Number(other)] === bids[slot])) effects.push({ kind: "sound", name: "miss", slot, at: endedAt + crossAfter });
    }
    effects.push({ kind: "sound", name: "hit", at: endedAt + gavelAfter }, { kind: "note", text: `Sold Lot ${game.round}, ${countText(winners.length, "Winner")}` });
    Object.assign(game, { sale: { bids, winners, paid, worth }, endedAt, nextAt: endedAt + showFor });
};

const isBid = (value: unknown): value is Bid => typeof value === "object" && value !== null && "coins" in value && typeof value.coins === "number" && "locked" in value && typeof value.locked === "boolean";

let tapped: { clickedAt: number; round: number; bid: Bid | null } | null = null;
let told: Bid | null = null;

export const yourBid = (view: Pick<BlindAuctionView, "lot" | "coins">, { you, now, clickedAt, pointer, secret }: Pick<DrawPage, "you" | "now" | "clickedAt" | "pointer" | "secret">): Bid | null => {
    const { lot } = view;
    const [before, said] = [told, isBid(secret) ? secret : null];
    told = said;
    if (!lot || you === undefined) return said;
    const waiting = tapped?.bid && tapped.round === lot.round && now < tapped.clickedAt + answerFor && (said?.coins !== tapped.bid.coins || said.locked !== tapped.bid.locked) ? tapped.bid : null;
    if (pointer && clickedAt !== undefined && clickedAt !== tapped?.clickedAt) {
        const stop = clickedAt >= lot.at && clickedAt < lot.until ? stopAt(pointer, view.coins[you] ?? 0) : null;
        tapped = { clickedAt, round: lot.round, bid: stop === null ? waiting : pressed(waiting ?? before, stop) };
        return tapped.bid ?? said;
    }
    return waiting ?? said;
};

const isSold = (view: BlindAuctionView, now: number): boolean => view.endedAt !== null && now >= view.endedAt + gavelAfter;

const wonBy = (view: BlindAuctionView, slot: number): number => (view.sale?.winners.includes(slot) ? view.sale.worth : 0);

const pointsAt = (view: BlindAuctionView, slot: number, now: number): number => (view.points[slot] ?? 0) - (view.endedAt !== null && !isSold(view, now) ? wonBy(view, slot) + bonusOf(view.round, view.coins[slot] ?? 0) : 0);

const coinsAt = (view: BlindAuctionView, slot: number, now: number): number => {
    const found = view.lot?.kind === "chest" && view.sale?.winners.includes(slot) ? chestHolds : 0;
    return (view.coins[slot] ?? 0) + (view.sale && !isSold(view, now) ? (view.sale.paid[slot] ?? 0) - found : 0);
};

const stageY = 566;
const stand = { x: 960, y: 420 };
const boardAt = { x: 1128, y: 190, width: 388, height: 240 };
const seller = { x: 610, y: 400 };
const clockAt = { x: 1700, y: 128 };

const paintGold = (context: Paint, x: number, width: number, height: number) => {
    const y = 170;
    block(context, terrain.gold, x - 16, y - 16, width + 32, height + 32, 14);
    block(context, terrain.thatch, x - 8, y - 8, width + 16, height + 16, 8);
    for (const [cornerX, cornerY] of [[x - 10, y - 10], [x + width + 10, y - 10], [x - 10, y + height + 10], [x + width + 10, y + height + 10]]) disc(context, terrain.gold, cornerX, cornerY, 13);
    context.save();
    context.beginPath();
    context.roundRect(x, y, width, height, 6);
    context.clip();
};

const rooms = [
    { wall: terrain.pool, print: terrain.cascade, cloth: terrain.tile, fold: "#7d4a40", carpet: "#5e342c" },
    { wall: "#4b3a5e", print: "#7a62a0", cloth: "#3f6b57", fold: "#2f5343", carpet: "#2f4a3e" },
    { wall: "#3f5a3c", print: "#6d9a5c", cloth: "#8a6630", fold: "#6b4e22", carpet: "#5c4526" },
    { wall: "#6b3d3a", print: "#a0605a", cloth: "#35557a", fold: "#28425f", carpet: "#2a3f58" },
];
type Room = (typeof rooms)[number];

const paintRoom = (context: Paint, room: Room) => {
    const random = seeded(41);
    flood(context, room.wall);
    for (let column = 0; column < 22; column++) {
        if (column % 2) block(context, alpha(colours.chrome, 0.16), column * 92 - 40, 0, 92, stageY, 0);
        for (let row = 0; row < 6; row++) {
            const [x, y] = [column * 92 + 6, row * 96 + (column % 2 ? 64 : 16)];
            for (const side of [-1, 1]) {
                disc(context, alpha(room.print, 0.26), x + side * 11, y - 5, 7, 17, side * 0.7);
                disc(context, alpha(room.print, 0.26), x + side * 9, y + 15, 5, 11, side * -0.7);
            }
            disc(context, alpha(terrain.gold, alphas.faded), x, y, 4);
        }
    }
    context.fillStyle = fadeDown(context, 0, stageY, alpha(colours.chrome, 0.5), alpha(colours.chrome, 0.05), alpha(colours.chrome, 0.2));
    context.fillRect(0, 0, boardWidth, stageY);
    block(context, terrain.gold, 0, 440, boardWidth, 8, 0);
    block(context, terrain.timber, 0, 448, boardWidth, stageY - 448, 0);
    for (let panel = 0; panel < 13; panel++) {
        block(context, terrain.trunk, panel * 152 + 8, 462, 134, 92, 10);
        block(context, terrain.timber, panel * 152 + 20, 474, 110, 68, 8);
    }
    paintGold(context, 108, 236, 168);
    context.fillStyle = fadeDown(context, 170, 338, terrain.bloom, terrain.lava, terrain.water);
    context.fillRect(100, 160, 260, 190);
    disc(context, terrain.cap, 270, 262, 24);
    block(context, terrain.water, 100, 264, 260, 80, 0);
    for (let wave = 0; wave < 16; wave++) line(context, alpha(terrain.cap, alphas.tint), strokes.thin, [[110 + random() * 220, 274 + wave * 4], [150 + random() * 190, 276 + wave * 4]]);
    shape(context, terrain.timber, [[150, 286], [226, 286], [210, 304], [164, 304]], 6);
    shape(context, terrain.sail, [[186, 206], [226, 278], [186, 278]], 6);
    shape(context, terrain.capShade, [[180, 222], [180, 278], [152, 278]], 6);
    context.restore();
    paintGold(context, 400, 96, 118);
    flood(context, terrain.shade);
    disc(context, terrain.thatch, 448, 226, 25, 29);
    shape(context, terrain.tile, [[402, 296], [420, 258], [476, 258], [494, 296]], 14);
    block(context, colours.chrome, 426, 178, 44, 30, 5);
    block(context, colours.chrome, 414, 204, 68, 8, 4);
    disc(context, terrain.timber, 448, 240, 18, 7);
    context.restore();
    for (const side of [-1, 1]) {
        const x = side < 0 ? 0 : boardWidth;
        for (const [reach, colour] of [[86, room.cloth], [58, room.fold], [30, room.cloth]] as const) shape(context, colour, [[x, -20], [x - side * reach, -20], [x - side * reach * 0.94, 260], [x - side * reach * 0.5, 420], [x - side * (reach + 12), stageY], [x, stageY]], 40);
        block(context, terrain.gold, x - 58, 398, 116, 18, 9);
    }
    context.fillStyle = fadeDown(context, stageY - 12, boardHeight, room.cloth, room.carpet);
    context.fillRect(0, stageY - 12, boardWidth, boardHeight - stageY + 12);
    for (let mark = 0; mark < 90; mark++) {
        const [x, y] = [(mark % 15) * 136 + (Math.floor(mark / 15) % 2) * 68, 640 + Math.floor(mark / 15) * 84];
        for (const side of [-1, 1]) line(context, alpha(terrain.gold, alphas.tint), 4, [[x, y - 17], [x + side * 22, y], [x, y + 17]]);
        disc(context, alpha(terrain.gold, alphas.tint), x, y, 5);
    }
    shade(context, 960, stageY + 44, 1120, 26, 0, 0.4);
    block(context, terrain.plank, -20, stageY - 26, boardWidth + 40, 22, 0);
    block(context, terrain.trunk, -20, stageY - 6, boardWidth + 40, 44, 0);
    for (let post = 0; post < 20; post++) block(context, alpha(terrain.timber, alphas.soft), post * 100 + 4, stageY, 6, 34, 3);
    block(context, terrain.gold, -20, stageY + 34, boardWidth + 40, 6, 0);
};

const paintStand = (context: Paint) => {
    const { x, y } = stand;
    shadow(context, x, stageY - 14, 130);
    shape(context, terrain.tile, [[x - 112, y + 6], [x + 112, y + 6], [x + 138, stageY - 12], [x - 138, stageY - 12]], 18);
    for (const [along, lean] of [[-78, -18], [-40, -8], [0, 0], [40, 8], [78, 18]]) line(context, alpha(colours.chrome, alphas.tint), 13, [[x + along, y + 18], [x + along + lean * 0.5, y + 70], [x + along + lean, stageY - 18]]);
    for (let swag = -2; swag <= 2; swag++) {
        line(context, terrain.gold, 6, [[x + swag * 46 - 23, y + 26], [x + swag * 46, y + 46], [x + swag * 46 + 23, y + 26]]);
        disc(context, terrain.gold, x + swag * 46 + 23, y + 30, 7, 10);
    }
    disc(context, "#b76b5b", x, y + 4, 122, 25);
    ring(context, terrain.gold, 5, x, y + 4, 122, 25);
};

const paintBoard = (context: Paint) => {
    const { x, y, width, height } = boardAt;
    for (const side of [-1, 1]) line(context, terrain.trunk, 14, [[x + width / 2 + side * 90, y + height], [x + width / 2 + side * 138, stageY - 8]]);
    shadow(context, x + width / 2, stageY - 12, 150);
    block(context, terrain.timber, x - 16, y - 16, width + 32, height + 32, radii.panel);
    block(context, terrain.gold, x - 8, y - 8, width + 16, height + 16, radii.pill);
    block(context, terrain.shade, x - 2, y - 2, width + 4, height + 4, radii.pill - 4);
    block(context, terrain.trunk, x - 30, y + height + 14, width + 60, 14, 7);
};

const paintClock = (context: Paint) => {
    const { x, y } = clockAt;
    shadow(context, x, stageY - 14, 110);
    block(context, terrain.timber, x - 66, y + 110, 132, 318, 10);
    block(context, terrain.trunk, x - 78, y - 4, 156, 140, 18);
    shape(context, terrain.trunk, [[x - 84, y + 6], [x, y - 52], [x + 84, y + 6]], 26);
    block(context, terrain.trunk, x - 82, stageY - 58, 164, 42, 10);
    block(context, colours.chrome, x - 42, y + 154, 84, 206, 14);
    disc(context, terrain.gold, x, y + 64, 60);
    disc(context, terrain.sail, x, y + 64, 51);
    for (let hour = 0; hour < 12; hour++) disc(context, terrain.timber, x + Math.cos(hour * 0.5236) * 42, y + 64 + Math.sin(hour * 0.5236) * 42, hour % 3 ? 2.5 : 4.5);
    disc(context, terrain.gold, x, y - 26, 10);
};

const paintRow = (context: Paint) => {
    for (let chair = 0; chair < 15; chair++) {
        const x = 64 + chair * 128;
        block(context, "#6b3f33", x - 44, 690, 88, 96, 22);
        block(context, "#4d2a24", x - 34, 700, 68, 60, 16);
    }
    context.fillStyle = alpha(colours.chrome, 0.3);
    context.fillRect(0, stageY + 60, boardWidth, boardHeight);
};

const paintHall = (context: Paint, room: Room) => {
    paintRoom(context, room);
    paintClock(context);
    paintStand(context);
    paintBoard(context);
    paintRow(context);
    beam(context, terrain.cap, 0.5, [stand.x, 198], [stand.x, 560], 80, 400);
    vignette(context, 0.5);
};

const seatX = (count: number, place: number): number => boardWidth / 2 + (place - (count - 1) / 2) * Math.min(230, 1760 / count);
const seatY = 838;

const paintSeats = (context: Paint, count: number) => {
    for (let place = 0; place < count; place++) {
        const x = seatX(count, place);
        shade(context, x, 1010, 92, 26, 0, 0.5);
        block(context, terrain.trunk, x - 70, 866, 140, 190, 34);
        block(context, terrain.plank, x - 64, 871, 128, 180, 30);
        block(context, terrain.tile, x - 52, 884, 104, 150, 22);
        for (const [along, down] of [[-26, 984], [26, 984], [0, 1006]]) disc(context, terrain.gold, x + along, down, 4);
        block(context, colours.chrome, x - 48, 902, 96, 44, 14);
    }
};

const drawLamp = (context: Paint, now: number) => {
    context.save();
    context.translate(stand.x, 142);
    for (const side of [-1, 1]) line(context, "#d9b04a", 4, [[side * 132, -150], [side * 132, 0]]);
    line(context, "#d9b04a", 9, [[-140, 0], [140, 0]]);
    context.rotate(Math.sin(now / 1700) * 0.02);
    drawGlow(context, 0, 56, 150, colours.warning);
    shape(context, "#3f6f52", [[-22, 16], [22, 16], [66, 56], [-66, 56]], 16);
    disc(context, "#ffe7a8", 0, 56, 46, 9);
    context.restore();
};

const drawPendulum = (context: Paint, now: number) => {
    const { x, y } = clockAt;
    const swing = Math.sin(now / 480) * 0.16;
    line(context, terrain.gold, 5, [[x, y + 160], [x + Math.sin(swing) * 140, y + 160 + Math.cos(swing) * 140]]);
    disc(context, domed(context, "#d9b04a", x + Math.sin(swing) * 148, y + 160 + Math.cos(swing) * 148, 22), x + Math.sin(swing) * 148, y + 160 + Math.cos(swing) * 148, 22);
    for (const [turn, reach, width] of [[now / 60000, 34, 5], [now / 720000 + 2, 23, 7]]) line(context, colours.chrome, width, [[x, y + 64], [x + Math.sin(turn) * reach, y + 64 - Math.cos(turn) * reach]]);
    disc(context, terrain.gold, x, y + 64, 6);
};

const drawWalrus = (context: Paint, gone: number, now: number) => {
    const { x, y } = seller;
    const [hide, dark, pale] = ["#a27c62", "#7f5d48", "#c9a689"];
    const bang = gone < 0 ? 0 : gone < gavelAfter ? Math.sin(clamp((gone - gavelAfter + 520) / 400, 0, 1) * (Math.PI / 2)) : 1 - bounceIn((gone - gavelAfter) / 160);
    const breath = Math.sin(now / 900) * 2;
    pool(context, "#3b4660", [[x - 128, stageY + 10], [x - 122, y + 30], [x - 70, y - 24], [x + 70, y - 24], [x + 122, y + 30], [x + 128, stageY + 10]]);
    shape(context, terrain.cap, [[x - 34, y + 4], [x + 34, y + 4], [x + 14, y + 92], [x - 14, y + 92]], 8);
    for (const side of [-1, 1]) shape(context, "#d9694f", [[x, y + 40], [x + side * 30, y + 26], [x + side * 30, y + 56]], 7);
    context.save();
    context.translate(x, y - 38 + breath);
    context.rotate(Math.sin(now / 1400) * 0.03 + bang * 0.07);
    disc(context, domed(context, hide, 0, -20, 92), 0, -14, 88, 74);
    for (const side of [-1, 1]) shape(context, "#fbf4e2", [[side * 16, 30], [side * 38, 30], [side * 30, 92], [side * 24, 94]], 9);
    for (const side of [-1, 1]) disc(context, pale, side * 26, 22, 34, 26);
    disc(context, dark, 0, 2, 15, 10);
    for (const side of [-1, 1]) {
        for (const droop of [-6, 6, 18]) line(context, "#f4ead2", 4, [[side * 34, 16 + droop * 0.5], [side * 66, 18 + droop], [side * 84, 34 + droop * 1.5 + Math.sin(now / 700 + droop) * 2]]);
        for (const [along, down] of [[16, 16], [30, 14], [24, 28]]) disc(context, dark, side * along, down, 2.6);
        const open = Math.sin(now / 560 + 1) > -0.98 ? 1 : 0.12;
        disc(context, colours.chrome, side * 32, -24, 7.5, 7.5 * open);
        disc(context, terrain.cap, side * 32 - 2, -27, 2.6, 2.6 * open);
        line(context, dark, 7, [[side * 20, -42 - bang * 6], [side * 34, -47 - bang * 4], [side * 46, -40 - bang * 6]]);
    }
    ring(context, "#d9b04a", 4, 32, -24, 18);
    line(context, "#d9b04a", strokes.hair, [[49, -18], [62, 20], [52, 62]]);
    block(context, "#2c3344", -44, -134, 88, 58, 14);
    block(context, "#d9694f", -44, -96, 88, 17, 4);
    block(context, "#2c3344", -70, -82, 140, 15, 8);
    context.restore();
    context.save();
    context.translate(x + 108, y + 64);
    line(context, "#3b4660", 46, [[-26, -14], [10, 6], [26, -6 - bang * 30]]);
    context.translate(28, -14 - bang * 34);
    context.rotate(0.95 - bang * 1.25);
    disc(context, hide, 0, 0, 24, 20);
    line(context, "#b98a5a", 12, [[0, 4], [0, -70]]);
    block(context, "#96643c", -42, -108, 84, 44, 12);
    for (const side of [-34, 24]) block(context, "#d9b04a", side, -108, 10, 44, 4);
    context.restore();
    shape(context, "#8a6443", [[x - 148, y + 88], [x + 96, y + 88], [x + 78, stageY + 6], [x - 130, stageY + 6]], 12);
    block(context, "#a97c53", x - 164, y + 76, 276, 24, 10);
    disc(context, "#d9b04a", x - 26, y + 130, 24, 20);
    disc(context, "#8a6443", x - 26, y + 130, 15, 12);
    disc(context, "#6f4f34", x + 160, stageY - 40, 34, 9);
    block(context, "#6f4f34", x + 148, stageY - 38, 24, 28, 4);
    const ringing = (gone - gavelAfter) / 420;
    if (ringing > 0 && ringing < 1) for (const reach of [40, 66]) ring(context, alpha(colours.warning, 1 - ringing), strokes.ring * (1 - ringing), x + 160, stageY - 50, reach * (0.5 + ringing), reach * 0.5 * (0.5 + ringing));
};

const drawCrate = (context: Paint, now: number) => {
    block(context, "#a97c53", -82, -134, 164, 136, 14);
    for (const up of [134, 92, 50]) block(context, "#c49768", -76, -up + 4, 152, 34, 8);
    for (const side of [-82, 62]) block(context, "#8a6443", side, -134, 20, 136, 8);
    drawText(context, "?", 0, -62 + Math.sin(now / 420) * 4, { size: sizes.huge, weight: 700, align: "center" });
};

const thingOf = ({ thing }: Lot): string => things[thing] ?? "Treasure Chest";
const sizeOf = ({ kind }: Lot): number => (kind === "twins" ? 128 : 176);
const drawLot = (context: CanvasRenderingContext2D, view: BlindAuctionView, lot: Lot, now: number) => {
    const gone = view.endedAt === null ? -1 : now - view.endedAt;
    const opened = lot.worth !== null ? 1 : gone >= gavelAfter ? bounceIn((gone - gavelAfter) / 340) : 0;
    const fade = gone < 0 ? ease((now - lot.at) / fadeFor) : view.round === rounds ? 1 : ease((showFor - lead - gone) / fadeFor);
    const hop = gone >= gavelAfter && view.sale?.winners.length ? Math.abs(Math.sin((gone - gavelAfter) / 190)) * 20 * Math.max(0, 1 - (gone - gavelAfter) / 1200) : 0;
    context.save();
    context.globalAlpha = fade;
    context.translate(stand.x, stand.y - hop);
    const size = 0.94 * Math.max(0.01, bounceIn((now - lot.at) / 340));
    context.scale(size, size);
    if (opened > 0) {
        context.save();
        context.scale(Math.max(0.01, opened), Math.max(0.01, opened));
        const [thing, size] = [thingOf(lot), sizeOf(lot)];
        const lay = (x: number, y: number) => showToy(context, puffedToy(thing, size), x, y + ((98 - footOf(thing)) / 100) * size) || drawPicture(context, thing, x, y, size);
        shade(context, 0, 4, lot.kind === "twins" ? 108 : 74, 11, 0, 0.4);
        if (lot.kind === "twins") for (const side of [-1, 1]) lay(side * 66, -70 + side * 6);
        else lay(0, -84);
        context.restore();
    } else drawCrate(context, now);
    context.restore();
    context.globalAlpha = fade;
    const worth = lot.worth ?? (opened ? view.sale?.worth : undefined);
    const prize = lot.kind === "chest" ? `${chestHolds} Coins` : worth === undefined ? "? Points" : countText(worth, "Point");
    const [x, y] = [boardAt.x + boardAt.width / 2, boardAt.y];
    drawText(context, opened ? lot.thing : "Who Knows", x, y + 44, { size: sizes.heading, weight: 700, align: "center" });
    drawText(context, prize, x, y + 118, { size: sizes.display, weight: 700, align: "center" });
    const winners = view.sale?.winners ?? [];
    const state = gone < gavelAfter ? `${view.copies} for Sale` : !winners.length ? "Nobody Gets It" : winners.length > 1 ? `${winners.length} Sold` : `Sold for ${view.sale?.paid[winners[0]]}`;
    context.globalAlpha = fade * ease(shownFor("blindAuctionState", state, now) / fadeFor);
    drawText(context, state, x, y + 194, { size: sizes.title, weight: 700, colour: gone < gavelAfter ? colours.textSoft : colours.text, align: "center" });
    context.globalAlpha = fade;
    if (lot.kind !== "plain") drawSign(context, signs[lot.kind], boardAt.x + boardAt.width / 2, boardAt.y - 38, now - lot.at);
    context.globalAlpha = 1;
    if (gone >= gavelAfter && winners.length) drawBurst(context, stand.x, stand.y - 70, 230, colours.warning, (gone - gavelAfter) / 900, 18);
};

const drawCoin = (context: Paint, x: number, y: number, reach: number) => {
    disc(context, domed(context, colours.warning, x, y, reach), x, y, reach);
    ring(context, "#c98a24", reach * 0.16, x, y, reach * 0.66);
};

const drawRail = (context: CanvasRenderingContext2D, view: BlindAuctionView, lot: Lot, page: DrawPage) => {
    const { now, you, pointer } = page;
    if (you === undefined || view.coins[you] === undefined) return;
    const coins = coinsAt(view, you, now);
    const bid = yourBid(view, page);
    const hovered = pointer && now < lot.until ? stopAt(pointer, coins) : null;
    const shown = ease((now - lot.at) / fadeFor) * (view.endedAt === null ? 1 : ease(1 - (now - view.endedAt) / fadeFor));
    const edged = strokes.bold + 4;
    context.globalAlpha = shown;
    drawBoxes(context, [{ x: rail.left - 76, y: rail.y - 76, width: railX(purse) - rail.left + 152, height: 188, radius: radii.panel }], { fill: colours.popover });
    line(context, colours.chrome, 26, [[rail.left, rail.y], [railX(purse), rail.y]]);
    if (coins > 0) line(context, colours.lifted, 18, [[rail.left, rail.y], [railX(Math.min(coins, purse)), rail.y]]);
    if (bid && bid.coins > 0) line(context, colours.warning, 18, [[rail.left, rail.y], [railX(bid.coins), rail.y]]);
    for (let stop = 0; stop <= purse; stop += step) {
        const open = stop <= coins;
        disc(context, open ? (bid && stop <= bid.coins && stop ? "#ffe0a0" : colours.textSoft) : colours.line, railX(stop), rail.y, stop % 10 ? 4 : 6);
        if (stop % 10 === 0) drawText(context, stop ? String(stop) : "Pass", railX(stop), rail.y + 46, { size: sizes.label, weight: 700, colour: open ? colours.textSoft : colours.textFaint, align: "center" });
    }
    if (hovered !== null && hovered !== bid?.coins) {
        context.globalAlpha = shown * ease(shownFor("blindAuctionHover", hovered, now) / pressFor);
        ring(context, colours.text, strokes.ring, railX(hovered), rail.y, 20);
        drawText(context, hovered ? String(hovered) : "Pass", railX(hovered), rail.y - 48, { size: sizes.title, weight: 700, colour: colours.textSoft, align: "center" });
        context.globalAlpha = shown;
    }
    if (bid) {
        const x = railX(bid.coins);
        const fresh = bounceIn(shownFor("blindAuctionBid", `${lot.round} ${bid.coins}`, now) / 260);
        drawText(context, bid.coins ? String(bid.coins) : "Pass", x, rail.y - 53, { size: sizes.heading, weight: 700, align: "center" });
        drawMarkers(context, [{ slot: you, x, y: rail.y, size: 20 * Math.max(0.3, fresh) }]);
        if (bid.locked) ring(context, colours.good, edged, x, rail.y, 33);
    }
    const hint = !bid ? "Click to bid in secret" : bid.locked ? "Locked In" : "Click it again to lock in";
    context.globalAlpha = shown * ease(shownFor("blindAuctionHint", hint, now) / fadeFor);
    drawText(context, hint, boardWidth / 2, rail.y + 86, { size: sizes.title, weight: 700, align: "center" });
    context.globalAlpha = 1;
};

const [paddleY, tuckedY] = [690, seatY + 110];

const drawPaddle = (context: CanvasRenderingContext2D, slot: number, x: number, y: number, text: string, lean: number, edging: string, size = 1) => {
    context.save();
    context.translate(x, y);
    context.rotate(lean);
    context.scale(size, size);
    line(context, "#b98a5a", 15, [[0, 40], [0, 112]]);
    drawShadowOf(context, depths.slight, () => context.arc(0, 0, 52, 0, Math.PI * 2));
    disc(context, edging, 0, 0, 52);
    disc(context, colours.chrome, 0, 0, 44);
    if (text) drawText(context, text, 0, 3, { size: text.length > 3 ? sizes.label : sizes.heading, weight: 700, align: "center" });
    else drawMarker(context, slot, 0, 0, 18);
    context.restore();
};

const drawHall = (context: CanvasRenderingContext2D, view: BlindAuctionView, page: DrawPage) => {
    const { now } = page;
    const slots = Object.keys(view.points).map(Number);
    const gone = view.endedAt === null ? -1 : now - view.endedAt;
    const left = view.round === rounds ? Infinity : showFor - lead - gone;
    const sale = gone >= 0 && left > 0 ? view.sale : null;
    const fade = ease(left / fadeFor);
    const sinking = 1 - clamp(left / 300, 0, 1);
    const held = gone < 0 ? 1 : ease(1 - gone / fadeFor);
    const order = sale ? Object.keys(sale.bids).map(Number).sort((one, other) => sale.bids[one] - sale.bids[other]) : [];
    slots.forEach((slot, place) => {
        const x = seatX(slots.length, place);
        const locked = view.locked.includes(slot);
        const won = sale?.winners.includes(slot) && gone >= gavelAfter;
        if (held && view.bidders.includes(slot)) {
            const up = bounceIn(shownFor(`blindAuctionPaddle ${slot}`, view.round, now) / 300) * held;
            if (slot !== page.you) drawPaddle(context, slot, x + 14 + up * 36, tuckedY - up * 120, "", 0.25 * up, locked ? colours.good : colours.lifted, 0.72);
        } else shownFor(`blindAuctionPaddle ${slot}`, null, now);
        if (sale && order.includes(slot)) {
            const bid = sale.bids[slot];
            const raised = (1 - sinking ** 2) * bounceIn((gone - raiseAfter - order.indexOf(slot) * raiseEvery) / 300);
            const y = tuckedY - (tuckedY - paddleY) * raised - (won ? Math.abs(Math.sin(gone / 150)) * 12 : 0);
            const same = bid > 0 && order.some((other) => other !== slot && sale.bids[other] === bid);
            context.globalAlpha = fade;
            if (won) drawGlow(context, x, paddleY, 130, colours.warning);
            context.globalAlpha = 1;
            drawPaddle(context, slot, x, y, bid ? String(bid) : "Pass", won ? Math.sin(gone / 150) * 0.08 : 0, won ? colours.warning : lookOf(slot).colour);
            if (!won) disc(context, alpha(colours.chrome, 0.5 * ease((gone - gavelAfter) / 160)), x, y, 52);
            const crossed = ease((gone - crossAfter) / 160);
            context.globalAlpha = crossed;
            if (same && crossed > 0) drawCross(context, x + 36, y - 36, 20 + 16 * (1 - crossed));
            context.globalAlpha = 1;
        }
        const hop = won ? Math.abs(Math.sin((gone - gavelAfter) / 170)) * 22 : 2 * Math.sin(now / 600 + slot * 2);
        drawMarkers(context, [{ slot, x, y: seatY - hop, size: 30, mood: won ? "win" : undefined }]);
    });
    if (!drawSeats(context, slots.map((_, place) => seatX(slots.length, place)))) drawLayer(context, "blindAuctionSeats", String(slots.length), (layer) => paintSeats(layer, slots.length), 1.6);
    slots.forEach((slot, place) => {
        const x = seatX(slots.length, place);
        drawCoin(context, x - 32, 924, 13);
        drawText(context, String(coinsAt(view, slot, now)), x + 13, 925, { size: sizes.body, weight: 700, align: "center" });
        if (view.lot && view.round > 1 && view.endedAt === null) drawPop(context, `+${allowance}`, x, 1014, ((now - view.lot.at) * popFor) / 1300, colours.warning);
        if (gone < gavelAfter || !sale) return;
        for (const [gain, y] of [[wonBy(view, slot), paddleY - 84], [bonusOf(view.round, view.coins[slot] ?? 0), 1014]]) if (gain) drawPop(context, `+${gain}`, x, y, ((gone - gavelAfter) * popFor) / 1300, colours.warning);
    });
};

export default {
    id: "blindAuction",
    title: "Blind Auction",
    rules: ["The highest bid wins and pays", "Equal bids cancel out"],
    blurb: "Bid in secret with 100 coins",
    track: "mystery",
    mouse: "point",
    air: "glitter",
    noticeTop: belowRound,
    luckySpots: () => [[226, 400], [448, 250], [1700, 430], [140, 570], [1780, 570]].map(([x, y]) => ({ x, y })),

    start: (slots, random: Random, goAt) => ({
        slots,
        room: whole(random, 0, rooms.length - 1),
        copies: copiesFor(slots.length),
        things: shuffle(random, Object.keys(things)).slice(0, rounds),
        worths: shuffle(random, worths),
        kinds: ["plain", ...shuffle(random, [...shuffle(random, specials).slice(0, specialLots), ...Array<Kind>(rounds - specialLots - 2).fill("plain")]), "plain"],
        round: 0,
        lot: null,
        bids: {},
        sale: null,
        endedAt: null,
        nextAt: Math.round(goAt) + firstAfter,
        coins: Object.fromEntries(slots.map((slot) => [slot, purse])),
        points: zeros(slots),
        deals: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        const lot = game.lot;
        if (!lot || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        const present = game.slots.filter((slot) => !game.away?.has(slot));
        if (now >= lot.at && present.every((slot) => game.bids[slot])) lot.until = Math.min(lot.until, Math.round(now + closingFor));
        const everyone = now >= lot.at && present.every((slot) => game.bids[slot]?.locked);
        if (everyone || now >= lot.until + grace) settle(game, lot, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const lot = game.lot;
        if (!lot || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot)) return;
        const seen = now - message.lag;
        const stop = stopAt(message, game.coins[slot] ?? 0);
        if (stop === null || seen < lot.at || seen >= lot.until) return;
        game.bids[slot] = pressed(game.bids[slot] ?? null, stop);
        effects.push({ kind: "sound", name: game.bids[slot].locked ? "bank" : "tick", slot });
    },

    view: (game) => ({
        endsAt: game.endedAt === null && game.lot ? game.lot.until : game.nextAt,
        room: game.room,
        round: game.round,
        copies: game.copies,
        lot: game.lot,
        bidders: Object.keys(game.bids).map(Number),
        locked: Object.keys(game.bids).map(Number).filter((slot) => game.bids[slot].locked),
        sale: game.sale,
        endedAt: game.endedAt,
        coins: game.coins,
        points: game.points,
    }),

    secret: (game, slot): Bid | null => game.bids[slot] ?? null,

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, secret, luck }) => {
        const lot = view.lot;
        if (!lot || view.endedAt !== null || view.locked.includes(slot) || now < lot.at + 1200 + luck(`think ${lot.round}`) * 3600) return null;
        const own = view.coins[slot] ?? 0;
        const everyone = Object.values(view.coins).reduce((sum, coins) => sum + coins, 0);
        const price = everyone / ((rounds - lot.round + 1) * 6.75 * view.copies);
        const keen = { plain: 1, mystery: 1, lowest: 0, second: 1.25, everyone: 0.5, twins: 1, chest: 0, half: 1.6 }[lot.kind];
        const wish = lot.round === rounds ? own : (lot.worth ?? 4 + luck(`guess ${lot.round}`) * 6) * price * keen * (0.45 + 0.75 * luck(`bid ${lot.round}`));
        const small = lot.kind === "lowest" ? step * (1 + Math.floor(luck(`low ${lot.round}`) ** 1.5 * (2 + Object.keys(view.coins).length))) : chestHolds * (0.4 + 0.55 * luck(`chest ${lot.round}`));
        const bid = stopAt({ x: clamp(railX(keen ? wish : small), rail.left, railX(purse)), y: rail.y }, own) ?? 0;
        if (isBid(secret) && secret.coins === bid && now < lot.at + 2600 + luck(`lock ${lot.round}`) * 4600) return null;
        return { x: railX(bid) + (luck(`x ${lot.round}`) - 0.5) * 24, y: rail.y + (luck(`y ${lot.round}`) - 0.5) * 50, click: true };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const lot = view.lot;
        const gone = view.endedAt === null ? -1 : now - view.endedAt;
        const isBuilt = drawAuction(context, view.room);
        if (!isBuilt) {
            drawLayer(context, "blindAuction", String(view.room), (layer) => paintHall(layer, rooms[view.room]), 1.6);
            drawLamp(context, now);
        }
        drawPendulum(context, now);
        if (isBuilt) stirAuction(context, now, gone, gavelAfter);
        else drawWalrus(context, gone, now);
        drawRound(context, Math.max(view.round, 1), rounds);
        if (lot) keepToys(context, [puffedToy(thingOf(lot), sizeOf(lot))], 1, true);
        if (lot && now >= lot.at) drawLot(context, view, lot, now);
        drawHall(context, view, page);
        if (lot && now >= lot.at && gone < fadeFor) drawRail(context, view, lot, page);
        if (view.round === rounds && gone >= gavelAfter) {
            context.globalAlpha = ease((gone - gavelAfter) / fadeFor);
            drawNotice(context, { text: `Every ${coinsAPoint} coins left pay 1 point`, top: belowRound });
            context.globalAlpha = 1;
        }
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot, now) => String(pointsAt(view, slot, now)),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Bargain Hunter",
        lines: ["Paid in buttons and took the crown", "Knows what a goldfish is worth"],
        lowest: false,
        entries: game.slots.flatMap((slot) => {
            const deal = game.deals[slot];
            return deal ? [{ slot, value: deal.worth / deal.paid, text: `${deal.worth} for ${deal.paid}` }] : [];
        }),
    }),
} satisfies MiniGame<BlindAuctionGame, BlindAuctionView>;

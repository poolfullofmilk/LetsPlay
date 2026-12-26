import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { apart, clamp } from "../Geometry.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { answerFor, firstAfter, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { type Paint, type Spot, block, bulbs, cloud, disc, dust, fadeDown, line, pool, ring, shade, shadow, shape, smoke, tuft, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, belowCue, boardHeight, boardWidth, colours, countText, domed, drawCross, drawCue, drawGlow, drawLayer, drawPlate, drawPop, drawStill, durationText, ease, fadeFor, drawText, glideOf, pointerSize, popFor, pressFor, ringGap, shownFor, sizes, strokes, swell, terrain } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { mixed } from "../Toy/Clay.ts";
import { drawFarmLife, drawMashed, drawSteam, layFarm, outback } from "../Toy/Places/HotPotato.ts";
import { hasToys, layAhead } from "../Toy/Toys.ts";
import { drawFlame } from "../TreasureTrail/Props.ts";
import { drawPicture, drawSign, pictureWords } from "./Pictures.ts";

export type Twist = "none" | "clock" | "hops" | "double" | "sticky" | "heavy" | "hasty" | "back" | "free";

export interface Potato {
    thing: string;
    from: number | null;
    to: number;
    litAt: number;
    thrownAt: number;
    landAt: number;
    burstBy: number;
    burstAt: number | null;
    lost: number | null;
}

interface LivePotato extends Potato {
    burstsAt: number;
    ticked: number;
    settled: boolean;
}

interface Potatoes<Kind extends Potato = Potato> {
    [id: string]: Kind;
}

export interface HotPotatoGame extends MiniGameState {
    random: Random;
    endsAt: number;
    seats: number[];
    things: string[];
    life: number;
    field: number;
    lights: number[];
    potatoes: Potatoes<LivePotato>;
    nextId: number;
    out: number[];
    wonAt: number | null;
    winner: number | null;
    points: BySlot;
    held: BySlot;
    handled: BySlot;
    longest: BySlot;
}

interface HotPotatoView {
    endsAt: number;
    field: number;
    seats: number[];
    left: number[];
    out: number[];
    potatoes: Potatoes;
    next: string[];
    wonAt: number | null;
    winner: number | null;
    points: BySlot;
    held: BySlot;
}

export const length = 90000;
export const payEvery = 500;
export const lifeFor = [3000, 10000] as const;
export const lifeLeast = 5000;
export const hastyLife = [2500, 5000] as const;
export const restFor = 1500;
const nextAfter = 1000;
const passedOnFor = 1500;
export const stickFor = 1200;
export const hopAfter = 1800;
export const staysPay = 2;
export const winPay = 3;
export const coolLeast = 2000;
const blastFor = 1100;
const signFor = 2400;

export const signs: { [twist in Exclude<Twist, "none">]: string } = {
    clock: "Shows Its Time",
    hops: "Hops on by Itself",
    double: "Pays Double",
    sticky: "Sticks for a Moment",
    heavy: "Flies Slowly",
    hasty: "Short Fuse",
    back: "May Fly Straight Back",
    free: "Pays Nothing",
};

export const twisted: { [twist in Exclude<Twist, "none">]: readonly string[] } = {
    clock: ["Clock", "Phone", "Television", "Bell", "Crystal Ball"],
    hops: ["Frog", "Rabbit", "Crab", "Robot", "Skateboard"],
    double: ["Crown", "Treasure Chest", "Trophy", "Gift", "Magic Wand"],
    sticky: ["Jellyfish", "Donut", "Lollipop", "Octopus", "Magnet"],
    heavy: ["Bowling Ball", "Elephant", "Bathtub", "Anchor", "Whale"],
    hasty: ["Bomb", "Volcano", "Balloon", "Candle", "Rocket"],
    back: ["Bone", "UFO", "Duck", "Ghost", "Penguin"],
    free: ["Cactus", "Toilet", "Bee", "Trash Can", "Skull"],
};
const twistNames = Object.keys(twisted) as (keyof typeof twisted)[];
const plain = pictureWords.filter((name) => name !== "Potato" && !twistNames.some((twist) => twisted[twist].includes(name)));

const thingsFor = (random: Random): string[] => {
    const own = shuffle(random, plain);
    const odd = shuffle(random, twistNames.flatMap((twist) => twisted[twist]));
    return ["Potato", ...odd.flatMap((name, index) => [name, own[index]])];
};

const twistOf = ({ thing }: Pick<Potato, "thing">): Twist => twistNames.find((twist) => twisted[twist].includes(thing)) ?? "none";
const payOf = (potato: Potato): number => (twistOf(potato) === "double" ? 2 : twistOf(potato) === "free" ? 0 : 1);
export const flightOf = (potato: Pick<Potato, "thing">): number => (twistOf(potato) === "heavy" ? 1000 : 450);

export const seatReach = 100;
const seatSize = 40;
const grill: Point = { x: 960, y: 560 };
const coals: Point = { x: 960, y: 486 };

export const seatAt = (count: number, place: number): Point => {
    const turn = Math.PI + (place * Math.PI * 2) / count;
    const angle = turn + 0.17 * Math.sin(turn * 2);
    return { x: Math.round(grill.x + Math.cos(angle) * 570), y: Math.round(572 + Math.sin(angle) * 306) };
};

const spotOf = (seats: readonly number[], slot: number | null): Point => (slot === null ? coals : seatAt(seats.length, Math.max(0, seats.indexOf(slot))));

export const potatoesFor = (left: number): number => Math.min(4, Math.floor(left / 2));

export const burstsAhead = (left: number): number => (left > 1 ? 1 + burstsAhead(left - potatoesFor(left)) : 0);

export const longestLife = (time: number, players: number): number => {
    const lives = [3, 2, 1].map((sets) => (time / sets - (potatoesFor(players) - 1) * nextAfter) / burstsAhead(players) - restFor);
    return Math.round(Math.min(lives.find((life) => life >= lifeLeast) ?? lives[2], lifeFor[1]));
};

const leftOf = (game: HotPotatoGame): number[] => game.slots.filter((slot) => !game.out.includes(slot) && !game.away?.has(slot));

const targetsOf = (left: readonly number[], potato: Potato): number[] => left.filter((slot) => slot !== potato.to && (slot !== potato.from || left.length === 2 || twistOf(potato) === "back"));

const readyAt = (potato: Potato): number => potato.landAt + (twistOf(potato) === "sticky" ? stickFor : 0);

const inHand = (potatoes: Potatoes, slot: number, at: number) =>
    Object.entries(potatoes)
        .filter(([, potato]) => potato.to === slot && at >= readyAt(potato) && at < (potato.burstAt ?? Infinity))
        .sort(([, one], [, other]) => one.landAt - other.landAt);

export const throwOf = (table: Pick<HotPotatoView, "seats" | "left">, potatoes: Potatoes, slot: number, spot: Point, seen: number) => {
    const to = table.seats.find((seat) => apart(spotOf(table.seats, seat), spot) <= seatReach);
    if (to === undefined || !table.left.includes(slot)) return null;
    const held = inHand(potatoes, slot, seen).find(([, potato]) => targetsOf(table.left, potato).includes(to));
    const at = Math.round(seen);
    return held ? { id: held[0], potato: { ...held[1], from: slot, to, thrownAt: at, landAt: at + flightOf(held[1]) } } : null;
};

const holdOf = (potato: Potato, at: number): number => (potato.lost === null ? Math.max(0, Math.min(at, potato.burstAt ?? Infinity) - potato.landAt) : 0);

const scoreAt = ({ points, held, potatoes }: Pick<HotPotatoView, "points" | "held" | "potatoes">, slot: number, now: number): number =>
    (points[slot] ?? 0) + Math.floor(Object.values(potatoes).reduce((sum, potato) => sum + (potato.to === slot ? holdOf(potato, now) * payOf(potato) : 0), held[slot] ?? 0) / payEvery);

const letGo = (game: HotPotatoGame, potato: Potato, at: number): number => {
    const hold = Math.round(holdOf(potato, at));
    game.held[potato.to] = (game.held[potato.to] ?? 0) + hold * payOf(potato);
    game.handled[potato.to] = (game.handled[potato.to] ?? 0) + hold;
    return hold;
};

const nextUp = (game: HotPotatoGame, left: readonly number[]): number => {
    const busy = Object.values(game.potatoes).flatMap((potato) => (potato.settled ? [] : [potato.to]));
    const free = left.filter((slot) => !busy.includes(slot));
    const open = free.length ? free : left;
    const least = Math.min(...open.map((slot) => game.handled[slot] ?? 0));
    return pick(
        game.random,
        open.filter((slot) => (game.handled[slot] ?? 0) === least),
    );
};

const light = (game: HotPotatoGame, left: readonly number[], at: number, effects: Effect[]) => {
    const thing = game.things[game.nextId];
    const [least, most] = twistOf({ thing }) === "hasty" ? hastyLife : [lifeFor[0], game.life];
    const burstsAt = Math.round(at + between(game.random, least, most));
    game.potatoes[game.nextId] = { thing, from: null, to: nextUp(game, left), litAt: at, thrownAt: at, landAt: at + flightOf({ thing }), burstBy: twistOf({ thing }) === "clock" ? burstsAt : at + most, burstAt: null, lost: null, burstsAt, ticked: 0, settled: false };
    game.nextId += 1;
    effects.push({ kind: "sound", name: "sling", at });
};

const passOn = (game: HotPotatoGame, potato: LivePotato, left: readonly number[], now: number) => {
    const at = Math.round(now);
    letGo(game, potato, at);
    Object.assign(potato, { from: potato.to, to: nextUp(game, left), thrownAt: at, landAt: at + flightOf(potato), burstAt: null });
    potato.burstsAt = Math.max(potato.burstsAt, potato.landAt + passedOnFor);
    potato.burstBy = Math.max(potato.burstBy, potato.burstsAt);
};

const hopsNow = (potato: LivePotato, now: number): boolean => twistOf(potato) === "hops" && potato.burstAt === null && now >= potato.landAt + hopAfter && potato.burstsAt >= now + flightOf(potato) + passedOnFor;

const settle = (game: HotPotatoGame, potato: LivePotato, left: readonly number[], effects: Effect[]) => {
    const loser = potato.to;
    const stay = left.filter((slot) => slot !== loser);
    const bursting = Object.values(game.potatoes).filter((each) => !each.settled && each.to === loser && each.burstAt !== null);
    for (const each of bursting) letGo(game, each, each.burstsAt);
    game.points[loser] = (game.points[loser] ?? 0) + Math.floor((game.held[loser] ?? 0) / payEvery / 2);
    game.held[loser] = 0;
    game.out.push(loser);
    for (const slot of stay) game.points[slot] = (game.points[slot] ?? 0) + staysPay;
    for (const each of bursting) Object.assign(each, { settled: true, lost: loser });
    effects.push({ kind: "sound", name: "out", slot: loser }, { kind: "note", text: `${potato.thing} Burst, ${stay.length} Left` });
    const live = Object.values(game.potatoes).filter((other) => !other.settled).length + game.lights.length;
    if (stay.length > 1) for (let lit = live; lit < potatoesFor(stay.length); lit++) game.lights.push(potato.burstsAt + restFor);
};

const closeSet = (game: HotPotatoGame, left: readonly number[], now: number, effects: Effect[]) => {
    for (const [id, potato] of Object.entries(game.potatoes)) {
        if (potato.settled) continue;
        letGo(game, potato, now);
        delete game.potatoes[id];
    }
    game.winner = left.length === 1 && game.out.length ? left[0] : null;
    if (game.winner !== null) {
        game.points[game.winner] = (game.points[game.winner] ?? 0) + winPay;
        effects.push({ kind: "sound", name: "cheer" });
    }
    for (const slot of game.slots) game.points[slot] = scoreAt({ ...game, potatoes: {} }, slot, now);
    Object.assign(game, { held: zeros(game.slots), lights: [], wonAt: Math.round(now) });
};

const setOf = (players: number, at: number, endsAt: number): Pick<HotPotatoGame, "life" | "field" | "lights" | "potatoes" | "out" | "wonAt" | "winner"> => ({
    life: longestLife(endsAt - at, players),
    field: at,
    lights: Array.from({ length: potatoesFor(players) }, (_, index) => at + index * nextAfter),
    potatoes: {},
    out: [],
    wonAt: null,
    winner: null,
});

const beatAt = (age: number): number => (0.8 * age) / 1000 + 0.15 * (age / 1000) ** 2;
export const tickAfter = (beat: number): number => (1000 * (Math.sqrt(0.64 + 0.6 * beat) - 0.8)) / 0.3;

const tickOn = (potato: LivePotato, now: number, effects: Effect[]) => {
    const at = Math.round(potato.litAt + tickAfter(potato.ticked + 1));
    if (now < at - lead || at >= potato.burstsAt) return;
    potato.ticked += 1;
    effects.push({ kind: "sound", name: "tick", at });
};

let flicked: { clickedAt: number; thrown: ReturnType<typeof throwOf> } | null = null;

export const yourThrow = (view: HotPotatoView, { you, now, clickedAt, pointer }: Pick<DrawPage, "you" | "now" | "clickedAt" | "pointer">): Potatoes => {
    if (you !== undefined && pointer && clickedAt !== undefined && clickedAt !== flicked?.clickedAt) flicked = { clickedAt, thrown: throwOf(view, view.potatoes, you, pointer, clickedAt) };
    const guess = flicked?.thrown;
    const said = guess && view.potatoes[guess.id];
    return guess && said && said.to === you && said.landAt <= guess.potato.thrownAt && now < guess.potato.thrownAt + answerFor ? { ...view.potatoes, [guess.id]: { ...guess.potato, burstAt: said.burstAt } } : view.potatoes;
};

const hedgeFoot = 232;
const poleTop = 132;

const paintHouse = (context: Paint) => {
    block(context, terrain.plaster, 1120, 40, 330, 180, 4);
    shape(context, terrain.tile, [[1086, 82], [1150, -26], [1420, -26], [1484, 82]]);
    for (const x of [1160, 1254, 1348]) {
        block(context, terrain.sail, x - 4, 94, 66, 60, 8);
        block(context, terrain.water, x + 2, 100, 54, 48, 6);
        block(context, terrain.sail, x + 27, 100, 4, 48, 0);
    }
};

const paintHedge = (context: Paint, random: Random) => {
    for (const [colour, top, high] of [[terrain.thicket, 104, 46], [terrain.canopy, 132, 42], [terrain.crown, 164, 36]] as const) {
        context.fillStyle = colour;
        context.beginPath();
        for (let x = -30; x < boardWidth + 60; x += 46) {
            const [wide, up] = [between(random, 40, 58), between(random, -9, 9)];
            context.moveTo(x + wide, top + up + high);
            context.ellipse(x, top + up + high, wide, high, 0, 0, Math.PI * 2);
        }
        context.rect(0, top + high, boardWidth, hedgeFoot - top - high);
        context.fill();
    }
    for (let leaf = 0; leaf < 420; leaf++) disc(context, alpha(pick(random, [terrain.leaf, terrain.frond, terrain.thicket]), 0.5), random() * boardWidth, between(random, 124, hedgeFoot - 6), between(random, 4, 8), between(random, 2.5, 4), random() * 3);
    for (let bloom = 0; bloom < 46; bloom++) {
        const [x, y] = [random() * boardWidth, between(random, 138, hedgeFoot - 14)];
        for (let petal = 0; petal < 5; petal++) disc(context, terrain.bloom, x + Math.cos(petal * 1.257) * 4.4, y + Math.sin(petal * 1.257) * 4.4, 3.4);
        disc(context, terrain.gold, x, y, 2.6);
    }
};

const paintLawn = (context: Paint, random: Random) => {
    context.fillStyle = fadeDown(context, hedgeFoot - 8, boardHeight, terrain.grass, terrain.crown, terrain.canopy);
    context.fillRect(0, hedgeFoot - 8, boardWidth, boardHeight - hedgeFoot + 8);
    for (let stripe = -9.5; stripe < 9; stripe += 2) {
        context.fillStyle = alpha(terrain.leaf, 0.13);
        context.beginPath();
        for (const [along, wide, y] of [[0, 150, hedgeFoot - 8], [1, 150, hedgeFoot - 8], [1, 330, boardHeight], [0, 330, boardHeight]]) context.lineTo(grill.x + (stripe + along) * wide, y);
        context.fill();
    }
    shade(context, grill.x, hedgeFoot, 1100, 26, 0, 0.3);
    for (let blade = 0; blade < 240; blade++) tuft(context, alpha(pick(random, [terrain.tuft, terrain.leaf]), alphas.faded), random() * boardWidth, between(random, 260, 1070), between(random, 0.5, 1));
    for (let daisy = 0; daisy < 70; daisy++) {
        const [x, y] = [random() * boardWidth, between(random, 270, 1070)];
        for (let petal = 0; petal < 6; petal++) disc(context, alpha(terrain.sail, alphas.soft), x + Math.cos(petal * 1.047) * 3.6, y + Math.sin(petal * 1.047) * 2.8, 2.2);
        disc(context, terrain.gold, x, y, 1.9);
    }
};

const paintPatio = (context: Paint, random: Random) => {
    shade(context, grill.x, 648, 300, 104, 0, 0.26);
    for (const [reach, count] of [[258, 17], [186, 12], [112, 7]]) {
        for (let stone = 0; stone < count; stone++) {
            const angle = ((stone + random() * 0.2) * Math.PI * 2) / count + reach;
            disc(context, pick(random, [terrain.cliff, terrain.crag, terrain.slate]), grill.x + Math.cos(angle) * reach, 646 + Math.sin(angle) * reach * 0.34, ((reach * Math.PI) / count) * 0.9, 15 + reach * 0.02, Math.cos(angle) * -0.12);
        }
    }
    disc(context, terrain.cliff, grill.x, 646, 74, 24);
};

const paintGrill = (context: Paint) => {
    const { x, y } = grill;
    shadow(context, x, y + 92, 120);
    for (const side of [-1, 1]) line(context, terrain.crag, 12, [[x + side * 44, y - 8], [x + side * 76, y + 88]]);
    line(context, terrain.crag, 7, [[x - 64, y + 52], [x + 64, y + 52]]);
    disc(context, colours.chrome, x + 78, y + 88, 18);
    disc(context, terrain.rock, x + 78, y + 88, 9);
    context.fillStyle = domed(context, terrain.tile, x - 10, y - 30, 112);
    context.beginPath();
    context.ellipse(x, y - 62, 112, 92, 0, 0, Math.PI);
    context.fill();
    disc(context, terrain.shade, x, y - 62, 116, 30);
    disc(context, colours.chrome, x, y - 64, 104, 24);
    for (let coal = 0; coal < 22; coal++) disc(context, coal % 3 ? terrain.lava : terrain.tile, x + Math.cos(coal * 2.4) * (22 + coal * 3.2), y - 62 + Math.sin(coal * 2.4) * (4 + coal * 0.7), 13, 6);
    for (let bar = -6; bar <= 6; bar++) line(context, terrain.rock, strokes.thin, [[x + bar * 15, y - 64 - 24 * Math.sqrt(1 - (bar / 7) ** 2)], [x + bar * 15, y - 64 + 24 * Math.sqrt(1 - (bar / 7) ** 2)]]);
    for (const [along, down, bend] of [[-62, -66, 6], [-54, -50, 3], [58, -70, -5]]) {
        for (const [colour, width, up] of [[terrain.timber, 17, 0], [terrain.tile, 11, 2]] as const) line(context, colour, width, [[x + along - 20, y + down - up], [x + along, y + down - 3 - up], [x + along + 20, y + down - up + bend]]);
    }
    for (const side of [-1, 1]) line(context, terrain.trunk, 12, [[x + side * 112, y - 52], [x + side * 134, y - 50]]);
};

const lampions = [[86, 372, 1.15, terrain.tile], [196, 332, 0.95, terrain.gold], [292, 392, 1.05, terrain.bloom], [18, 452, 0.9, terrain.macaw]] as const;

const paintTree = (context: Paint, random: Random) => {
    shadow(context, 130, 694, 120);
    shape(context, terrain.trunk, [[84, 700], [108, 610], [100, 420], [160, 420], [158, 610], [196, 702], [146, 686]], 24);
    for (const [bend, end] of [[[60, 400], [-20, 330]], [[210, 420], [286, 322]], [[140, 360], [170, 240]]] as [Spot, Spot][]) line(context, terrain.trunk, 30, [[128, 520], bend, end]);
    for (const [x, y] of [[112, 560], [146, 630], [128, 480]]) line(context, terrain.timber, 5, [[x, y - 22], [x + 5, y], [x - 2, y + 24]]);
    for (const [colour, count, inset] of [[terrain.thicket, 26, 0], [terrain.canopy, 22, 22], [terrain.crown, 18, 46], [terrain.moss, 12, 78]] as const)
        for (let clump = 0; clump < count; clump++) {
            const [angle, far] = [random() * Math.PI * 2, Math.sqrt(random())];
            disc(context, colour, 118 + Math.cos(angle) * (210 - inset) * far - inset * 0.3, 224 + Math.sin(angle) * (128 - inset) * far - inset * 0.4, between(random, 40, 66) - inset * 0.3, between(random, 30, 46) - inset * 0.2);
        }
    for (let apple = 0; apple < 17; apple++) {
        const [x, y] = [between(random, -10, 290), between(random, 160, 316)];
        disc(context, terrain.tile, x, y, 11, 10.5);
        disc(context, alpha(terrain.sail, alphas.faded), x - 3.5, y - 4, 3, 2.2);
        line(context, terrain.timber, 2.5, [[x, y - 9], [x + 3, y - 15]]);
    }
    for (const [x, y] of [[214, 722], [56, 728], [250, 694]]) disc(context, terrain.tile, x, y, 11, 10);
};

const tableAt: Spot = [1818, 620];

const paintTable = (context: Paint) => {
    const [x, y] = tableAt;
    const cloth: Spot[] = [[x - 130, y - 52], [x + 240, y - 52], [x + 240, y + 40], [x - 168, y + 40]];
    shade(context, x + 20, y + 116, 250, 52, 0, 0.4);
    for (const side of [-96, 130]) for (const lean of [-1, 1]) line(context, terrain.timber, 16, [[x + side - 4 + lean * 22, y + 6], [x + side - 4 - lean * 22, y + 120]]);
    block(context, terrain.plank, x - 170, y - 84, 420, 26, 10);
    shape(context, terrain.sail, cloth, 10);
    context.save();
    context.beginPath();
    for (const corner of cloth) context.lineTo(...corner);
    context.clip();
    for (let column = 0; column < 9; column++) line(context, alpha(terrain.tile, alphas.soft), 20, [[x - 112 + column * 44, y - 60], [x - 148 + column * 48, y + 50]], "butt");
    for (const row of [-40, -8, 26]) line(context, alpha(terrain.tile, alphas.soft), 13, [[x - 190, y + row], [x + 260, y + row]], "butt");
    context.restore();
    block(context, terrain.capShade, x - 168, y + 36, 420, 12, 6);
    block(context, terrain.plank, x - 190, y + 74, 440, 24, 10);
    disc(context, terrain.macaw, x - 70, y - 24, 48, 20);
    for (const [along, up, colour] of [[-28, 30, terrain.leaf], [-8, 38, terrain.frond], [14, 34, terrain.leaf], [30, 28, terrain.frond], [0, 28, terrain.tile], [20, 42, terrain.tile], [-18, 42, terrain.gold]] as const) disc(context, colour, x - 70 + along, y - up + 2, 15, 11);
    context.fillStyle = domed(context, terrain.macaw, x - 70, y - 14, 46);
    context.beginPath();
    context.ellipse(x - 70, y - 24, 48, 34, 0, 0, Math.PI);
    context.fill();
    disc(context, terrain.cap, x + 34, y + 12, 42, 15);
    for (const [along, up] of [[-16, 12], [14, 10], [0, 24]]) {
        disc(context, terrain.crop, x + 34 + along, y + 18 - up, 19, 6);
        disc(context, terrain.gold, x + 34 + along, y + 13 - up, 19, 11);
    }
    block(context, terrain.gold, x + 4, y - 96, 40, 62, 10);
    block(context, alpha(terrain.cap, alphas.faded), x + 4, y - 110, 40, 76, 10);
    for (const along of [11, 26]) block(context, alpha(terrain.cap, alphas.soft), x + along, y - 84, 11, 11, 3);
};

const paintFlowers = (context: Paint, random: Random, beds: readonly (readonly [from: number, to: number, foot: number])[]) => {
    for (const [from, to, foot] of beds) {
        for (let x = from; x < to; x += 22) {
            const [y, high] = [foot + between(random, -10, 6), between(random, 44, 84)];
            line(context, terrain.frond, 4, [[x, y], [x + 4, y - high]]);
            for (const side of [-1, 1]) disc(context, terrain.leaf, x + side * 9, y - high * 0.4, 10, 4, side * -0.6);
            const colour = pick(random, [terrain.bloom, terrain.gold, terrain.sail]);
            for (let petal = 0; petal < 6; petal++) disc(context, colour, x + 4 + Math.cos(petal * 1.047) * 8, y - high + Math.sin(petal * 1.047) * 8, 6.5);
            disc(context, terrain.timber, x + 4, y - high, 5);
        }
    }
};

const paintCan = (context: Paint, x: number, y: number) => {
    shadow(context, x, y, 60);
    line(context, terrain.slate, 8, [[x - 42, y - 54], [x - 20, y - 108], [x + 22, y - 108], [x + 40, y - 54]]);
    line(context, terrain.slate, 12, [[x + 42, y - 24], [x + 86, y - 40], [x + 98, y - 78]]);
    disc(context, terrain.slate, x + 102, y - 84, 17, 9, -0.5);
    shape(context, terrain.slate, [[x - 50, y - 60], [x + 50, y - 60], [x + 42, y + 4], [x - 42, y + 4]]);
    for (const down of [-44, -14]) line(context, terrain.drift, 5, [[x - 45, y + down], [x + 45, y + down]]);
};

const paintGarden = (context: Paint) => {
    const random = seeded(23);
    wash(context, [terrain.macaw, terrain.drift, terrain.cap], 0, 0, boardWidth, 200);
    for (const [x, y, size] of [[620, 100, 1.1], [1640, 108, 1.4]]) cloud(context, alpha(terrain.sail, alphas.soft), x, y, size);
    paintHouse(context);
    paintHedge(context, random);
    paintLawn(context, random);
    paintFlowers(context, random, [[1478, 1920, 272]]);
    for (const x of [640, 1280]) block(context, terrain.trunk, x - 5, poleTop - 8, 10, hedgeFoot + 26 - poleTop, 5);
    paintPatio(context, random);
    paintGrill(context);
    paintTree(context, random);
    paintTable(context);
    paintFlowers(context, random, [[420, 880, boardHeight], [1060, 1520, boardHeight]]);
    paintCan(context, 1740, 950);
    vignette(context, 0.3);
};

const drawLampions = (context: Paint, now: number) => {
    for (const [index, [x, y, size, colour]] of lampions.entries()) {
        context.save();
        context.translate(x, y - 70 * size);
        context.rotate(Math.sin(now / 1300 + index * 1.7) * 0.06);
        context.scale(size, size);
        line(context, terrain.timber, strokes.hair, [[0, 0], [0, 44]]);
        drawGlow(context, 0, 72, 92, colours.warning);
        disc(context, domed(context, colour, 0, 72, 30), 0, 72, 32, 28);
        for (const rib of [16, 27]) ring(context, alpha(colours.warning, alphas.faded), strokes.hair, 0, 72, rib, 28);
        for (const end of [42, 96]) block(context, terrain.timber, -11, end, 22, 6, 3);
        context.restore();
    }
};

const dogAt: Spot = [196, 930];

const drawDog = (context: Paint, look: Point, startled: number, now: number) => {
    const [fur, dark] = [terrain.sail, terrain.plank];
    const [x, y] = [dogAt[0], dogAt[1] - Math.sin(clamp(startled, 0, 1) * Math.PI) * 34];
    const wag = Math.sin(now / 130) * 13;
    shadow(context, x, dogAt[1], 74);
    line(context, dark, 17, [[x - 52, y - 20], [x - 92, y - 34], [x - 100 + wag, y - 78]]);
    pool(context, fur, [[x - 72, y + 4], [x - 70, y - 60], [x - 22, y - 116], [x + 36, y - 110], [x + 50, y - 40], [x + 42, y + 4]]);
    disc(context, dark, x - 40, y - 48, 24, 28, 0.4);
    disc(context, fur, x - 42, y - 12, 34, 18);
    for (const side of [4, 32]) {
        line(context, fur, 19, [[x + side, y - 60], [x + side + 4, y - 10]]);
        disc(context, fur, x + side + 10, y - 4, 18, 9);
    }
    line(context, terrain.tile, 10, [[x - 18, y - 98], [x + 12, y - 88], [x + 40, y - 98]]);
    disc(context, terrain.gold, x + 14, y - 84, 8);
    context.save();
    context.translate(x + 14, y - 134);
    context.rotate(Math.atan2(look.y - (y - 134), look.x - x) * 0.22);
    disc(context, fur, 0, 0, 44, 38);
    disc(context, dark, -14, -8, 22, 24, 0.3);
    disc(context, fur, 24, 12, 28, 20);
    for (const [along, lean] of [[-36, 0.5], [26, -0.45]]) disc(context, dark, along, -8 + Math.sin(now / 260) * 1.5, 12, 29, lean);
    for (const eye of [-8, 20]) {
        disc(context, colours.chrome, eye, -8, 6.5, startled > 0 && startled < 1 ? 8.5 : 6.5);
        disc(context, terrain.cap, eye + 2, -11, 2.3);
    }
    disc(context, terrain.bloom, 30, 29, 8, 11 + Math.sin(now / 190) * 2.5);
    disc(context, colours.chrome, 42, 4, 10, 7.5);
    context.restore();
};

const size = 52;
const drawHot = (context: Paint, thing: string) => drawStill(context, `hot ${thing}`, [0, 0, size * 2.3, size * 2.3], (still) => drawPicture(still, thing, 0, 0, size * 2, undefined, true));
const grownOf = (potato: Potato, now: number): number => (potato.from === null ? ease((now - potato.thrownAt) / fadeFor) : 1);
const drawThing = (context: Paint, potato: Potato, { x, y }: Point, heat: number, turn: number, now: number) => {
    const beat = Math.sin(beatAt(now - potato.litAt) * Math.PI * 2);
    const grown = grownOf(potato, now);
    const pulse = (0.3 + 0.7 * grown) * (1 + (0.03 + 0.11 * heat) * beat);
    drawGlow(context, x, y, size * (1.6 + 1.5 * heat) * pulse, mixed(colours.warning, colours.danger, ease((heat - 0.32) * 5)));
    const burns = clamp((heat - 0.46) * 9, 0, 1) * (heat - 0.3) * 2.4;
    if (burns > 0) for (const [along, share] of [[-0.4, 0.8], [0, 1], [0.4, 0.86]]) drawFlame(context, x + along * size, y - size * 0.35, Math.PI, now + along * 900, burns * share);
    swell(context, x, y, pulse, () => drawHot(context, potato.thing), turn);
    for (let wisp = 0; !drawSteam(context, x, y - size * 0.7, now, 0.5) && wisp < 3; wisp++) {
        const rise = (now / 1500 + wisp / 3) % 1;
        disc(context, alpha("#ffffff", 0.3 * Math.sin(rise * Math.PI)), x + Math.sin(rise * 5 + wisp * 2) * 9 + (wisp - 1) * 9, y - size * 0.8 - rise * 46, 4 + rise * 8);
    }
    if (twistOf(potato) !== "clock") return;
    context.globalAlpha = grown;
    drawPlate(context, `${(Math.max(0, potato.burstBy - now) / 1000).toFixed(1)}s`, x, y - size - 28);
    context.globalAlpha = 1;
};

const handOf = (seats: readonly number[], slot: number | null): Point => {
    const { x, y } = spotOf(seats, slot);
    return slot === null ? { x, y } : { x: x + seatSize + 26, y: y - 14 };
};

const potatoAt = (seats: readonly number[], potato: Potato, now: number): Point => {
    const share = clamp((now - potato.thrownAt) / flightOf(potato), 0, 1);
    const [from, to] = [handOf(seats, potato.from), handOf(seats, potato.to)];
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share - Math.sin(share * Math.PI) * (70 + apart(from, to) * 0.14) };
};

const drawMash = (context: Paint, { x, y }: Point, age: number) => {
    const share = age / blastFor;
    if (share < 0 || share >= 1) return;
    const out = ease(share * 1.5);
    context.globalAlpha = Math.min(1, (1 - share) * 2);
    drawGlow(context, x, y, 260, colours.warning);
    context.globalAlpha = 1;
    if (drawMashed(context, { x, y }, share)) return;
    context.globalAlpha = Math.min(1, (1 - share) * 2);
    for (const [colour, far, big] of [[colours.warning, 108, 27], ["#ffe08a", 80, 29], ["#fff3c4", 40, 38]] as const)
        for (let lump = 0; lump < 12; lump++) {
            const angle = lump * 2.4 + far;
            const reach = far * out * (0.7 + (lump % 4) * 0.2);
            disc(context, colour, x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.86 + share * share * 70, big * (1 - share * 0.55) * (0.6 + (lump % 3) * 0.2));
        }
    for (let peel = 0; peel < 8; peel++) {
        const angle = peel * 0.785 + 0.3;
        disc(context, "#a8733a", x + Math.cos(angle) * 175 * out, y + Math.sin(angle) * 150 * out + share * share * 130, 15, 8, angle + share * 7);
    }
    ring(context, colours.warning, strokes.bold * (1 - share), x, y, 40 + 190 * out);
    context.globalAlpha = 1;
    dust(context, terrain.cap, x, y, 120, share);
};

const drawSeats = (context: CanvasRenderingContext2D, view: HotPotatoView, potatoes: Potatoes, page: DrawPage) => {
    const { now, you, pointer } = page;
    const mine = you === undefined ? [] : inHand(potatoes, you, now).map(([, potato]) => potato);
    const targets = view.left.filter((slot) => mine.some((potato) => targetsOf(view.left, potato).includes(slot)));
    const hovered = pointer && targets.find((slot) => apart(spotOf(view.seats, slot), pointer) <= seatReach);
    const hover = ease(shownFor("hotPotatoHover", hovered ?? null, now) / pressFor);
    for (const slot of view.seats) {
        const { x, y } = spotOf(view.seats, slot);
        const inSet = view.left.includes(slot);
        const [aimed, gone] = [ease(glideOf(`potato target ${slot}`, targets.includes(slot), now)), glideOf(`potato out ${slot}`, !inSet, now, 260)];
        const holding = Object.values(potatoes).find((potato) => potato.to === slot && potato.lost === null && now >= potato.landAt && now < (potato.burstAt ?? Infinity));
        const caught = holding ? Math.abs(Math.sin(beatAt(now - holding.litAt) * Math.PI)) * 9 + Math.sin(clamp((now - holding.landAt) / 260, 0, 1) * Math.PI) * 16 : 0;
        const hop = holding ? caught : view.winner === slot ? Math.abs(Math.sin((now - (view.wonAt ?? now)) / 170)) * 34 : 3 + 3 * Math.sin(now / 620 + slot * 1.9);
        if (hasToys()) outback.cast(context, x, y + seatSize + 4, 58, 70, { up: hop, strength: 0.4 - 0.2 * gone });
        else shade(context, x, y + seatSize + 8, 44, 13, 0, inSet ? 0.42 : 0.2);
        if (slot === you && inSet) ring(context, colours.text, strokes.thin, x, y + seatSize + 8, 62, 19);
        if (aimed) {
            const reach = seatSize + ringGap * 2 + (slot === hovered ? 8 * hover : 0);
            context.globalAlpha = aimed * (slot === hovered ? 1 : alphas.others);
            disc(context, alpha(colours.warning, alphas.tint), x, y, reach);
            ring(context, colours.warning, strokes.bold, x, y, reach);
            context.globalAlpha = 1;
        }
        drawMarkers(context, [{ slot, x, y: y - hop, size: seatSize, alpha: 1 - (1 - alphas.faded) * gone, mood: view.winner === slot ? "win" : undefined }]);
        context.globalAlpha = gone;
        if (view.out.includes(slot)) drawCross(context, x, y, seatSize * 0.7);
        const name = page.players?.find((player) => player.slot === slot)?.name;
        context.globalAlpha = 1 - (1 - alphas.soft) * gone;
        if (name) drawPlate(context, name, x, y + seatSize + 40);
        context.globalAlpha = 1;
    }
};

const throwCue = "Throw it";
let said = "";
const cueY = 742;

const statusOf = (view: HotPotatoView, potatoes: Potatoes, page: DrawPage): string => {
    const nameOf = (slot: number) => page.players?.find((player) => player.slot === slot)?.name ?? "";
    if (view.wonAt !== null) return view.winner === null ? "Nobody wins this one" : `${nameOf(view.winner)} is the last one left`;
    if (page.you !== undefined && inHand(potatoes, page.you, page.now).length) return throwCue;
    if (Object.values(potatoes).some((potato) => potato.to === page.you && potato.lost === null && page.now >= potato.landAt && page.now < readyAt(potato))) return "It sticks to you";
    const holders = [...new Set(Object.values(potatoes).flatMap((potato) => (potato.lost === null ? [potato.to] : [])))];
    if (holders.length > 2) return `${holders.length} players have one`;
    if (holders.length > 1) return `${holders.map(nameOf).join(" and ")} have one`;
    const thing = Object.values(potatoes).find((potato) => potato.lost === null)?.thing.toLowerCase();
    return holders.length ? `${nameOf(holders[0])} has the ${thing === "ufo" ? "UFO" : thing}` : "Here comes a hot one";
};

export default {
    id: "hotPotato",
    title: "Hot Potato",
    rules: ["Holding a hot thing pays points", "Click a rival before it bursts"],
    blurb: "Hold it long but never too long",
    track: "tense",
    mouse: "point",
    air: "petals",
    noticeTop: belowCue,

    start: (slots, random, goAt) => ({
        random,
        slots,
        endsAt: goAt + length,
        seats: [...slots],
        nextId: 0,
        points: zeros(slots),
        held: zeros(slots),
        handled: zeros(slots),
        longest: {},
        things: thingsFor(random),
        ...setOf(slots.length, goAt + firstAfter, goAt + length),
    }),

    tick: (game, now, positions, lags, effects) => {
        if (game.wonAt !== null) {
            if (now < game.wonAt + restFor) return;
            const back = game.slots.filter((slot) => !game.away?.has(slot)).length;
            const set = setOf(Math.max(2, back), Math.round(now) + lead, game.endsAt);
            if (set.life < lifeLeast) game.endsAt = Math.min(game.endsAt, Math.round(now));
            else if (back > 1) Object.assign(game, set);
            return;
        }
        for (const at of game.lights.filter((each) => now >= each - lead)) if (leftOf(game).length > 1) light(game, leftOf(game), at, effects);
        game.lights = game.lights.filter((at) => now < at - lead);
        for (const [id, potato] of Object.entries(game.potatoes)) {
            const left = leftOf(game);
            if (potato.settled && now >= potato.burstsAt + blastFor) delete game.potatoes[id];
            if (potato.settled || left.length < 2) continue;
            if (!left.includes(potato.to) || hopsNow(potato, now)) passOn(game, potato, left, now);
            tickOn(potato, now, effects);
            if (potato.burstAt === null && now >= potato.burstsAt - lead) {
                potato.burstAt = potato.burstsAt;
                effects.push({ kind: "sound", name: "boom", at: potato.burstsAt });
            }
            if (now >= potato.burstsAt + grace) settle(game, potato, left, effects);
        }
        if (leftOf(game).length < 2 || now >= game.endsAt) closeSet(game, leftOf(game), now, effects);
    },

    click: (game, slot, message, now, effects) => {
        if (!isClick(message) || game.wonAt !== null) return;
        const live = Object.fromEntries(Object.entries(game.potatoes).filter(([, potato]) => !potato.settled));
        const thrown = throwOf({ seats: game.seats, left: leftOf(game) }, live, slot, message, now - message.lag);
        if (!thrown) return;
        const hold = letGo(game, game.potatoes[thrown.id], thrown.potato.thrownAt);
        game.longest[slot] = Math.max(game.longest[slot] ?? 0, hold);
        Object.assign(game.potatoes[thrown.id], thrown.potato);
        effects.push({ kind: "sound", name: "swish" });
    },

    view: (game) => ({
        endsAt: game.endsAt,
        field: game.field,
        seats: game.seats,
        left: leftOf(game),
        out: game.out,
        potatoes: Object.fromEntries(Object.entries(game.potatoes).map(([id, { thing, from, to, litAt, thrownAt, landAt, burstBy, burstAt, lost }]) => [id, { thing, from, to, litAt, thrownAt, landAt, burstBy, burstAt, lost }])),
        next: game.things.slice(game.nextId, game.nextId + 4),
        wonAt: game.wonAt,
        winner: game.winner,
        points: game.points,
        held: game.held,
    }),

    marks: allHidden,

    control: () => pointing,

    bot: (view, page) => {
        const [held] = inHand(view.potatoes, page.slot, page.now);
        const live = Object.values(view.potatoes).find((potato) => potato.lost === null);
        if (!held) return live ? spotOf(view.seats, live.to) : null;
        const [id, potato] = held;
        const key = `${id} ${potato.landAt}`;
        const twist = twistOf(potato);
        const steady = Math.min(potato.landAt + 900 + page.luck(`hold ${key}`) * 3400, Math.max(potato.landAt + 450, potato.litAt + 4500 + page.luck(`nerve ${key}`) * 4500));
        const nerve = twist === "free" ? potato.landAt + 350 + page.luck(`free ${key}`) * 900 : twist === "clock" ? Math.max(potato.landAt + 450, potato.burstBy - 300 - page.luck(`clock ${key}`) * 2600) : steady;
        const targets = targetsOf(view.left, potato);
        if (!targets.length) return null;
        const spot = spotOf(view.seats, targets[Math.floor(page.luck(`to ${key}`) * targets.length)]);
        return { x: spot.x + (page.luck(`x ${key}`) - 0.5) * 60, y: spot.y + (page.luck(`y ${key}`) - 0.5) * 60, click: page.now >= nerve };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const potatoes = yourThrow(view, page);
        const live = Object.values(potatoes).filter((potato) => potato.lost === null && now < (potato.burstAt ?? Infinity) && now >= potato.thrownAt);
        const burst = Object.values(potatoes).flatMap((potato) => (potato.burstAt === null || now < potato.burstAt ? [] : [{ potato, spot: potatoAt(view.seats, potato, potato.burstAt), age: now - potato.burstAt }]));
        const look = live.length ? potatoAt(view.seats, live[0], now) : coals;
        if (outback.sky(context, "hotPotato", now, 3) && outback.layer(context, "hotPotato", "farm", layFarm)) drawFarmLife(context, look, Math.min(...burst.map(({ age }) => age)), now);
        else {
            drawLayer(context, "hotPotato", "garden", paintGarden, 1.5);
            for (const [from, to, count] of [[286, 640, 7], [640, 1280, 11], [1280, 1940, 11]]) bulbs(context, [from, from < 640 ? 196 : poleTop], [to, poleTop], 46, count, now);
            drawLampions(context, now);
            drawDog(context, look, Math.max(0, ...burst.map(({ age }) => age / 520).filter((share) => share < 1)), now);
        }
        drawGlow(context, coals.x, coals.y + 10, 130 + 12 * Math.sin(now / 240), terrain.lava);
        for (const [aside, up, late, size] of [[-34, 0, 0, 2.2], [40, -4, 1300, 1.8]]) if (!drawSteam(context, coals.x + aside, coals.y + up, now + late, size * 0.5)) smoke(context, coals.x + aside, coals.y + up, now + late, size);
        drawSeats(context, view, potatoes, page);
        layAhead(`hot ${view.next.join()}`, () => view.next.forEach((thing) => drawHot(context, thing)));
        for (const potato of live) {
            const flying = now < potato.landAt;
            const above = flying ? 0 : live.filter((other) => other !== potato && other.to === potato.to && now >= other.landAt && other.landAt < potato.landAt).length;
            const under = [1, 2, 3].reduce((sum, level) => sum + ease(glideOf(`potato ${potato.thing} ${level}`, above >= level, now)), 0);
            const { x, y } = potatoAt(view.seats, potato, now);
            const turn = flying ? ((now - potato.thrownAt) / flightOf(potato)) * Math.PI * 2 : Math.sin(now / 300) * 0.12;
            const [from, to] = [spotOf(view.seats, potato.from), spotOf(view.seats, potato.to)];
            const ground = from.y + (to.y - from.y) * clamp((now - potato.thrownAt) / flightOf(potato), 0, 1) + seatSize + 4;
            if (hasToys()) outback.cast(context, x + under * 44, ground, 62, 34, { up: Math.max(0, ground - y - 34), strength: 0.7 * grownOf(potato, now) });
            drawThing(context, potato, { x: x + under * 44, y: y - under * 46 }, clamp((now - potato.litAt) / (potato.burstBy - potato.litAt), 0, 1), turn, now);
            const pay = payOf(potato);
            const [earned, seat] = [(view.held[potato.to] ?? 0) + (now - potato.landAt) * pay, spotOf(view.seats, potato.to)];
            if (!flying && pay && earned >= payEvery) drawPop(context, "+1", seat.x - seatSize - 22, seat.y - 10, (earned % payEvery) / pay, colours.warning);
        }
        const fresh = live.filter((potato) => twistOf(potato) !== "none" && now < potato.litAt + signFor).at(-1);
        if (fresh) {
            context.globalAlpha = ease((fresh.litAt + signFor - now) / fadeFor);
            drawSign(context, signs[twistOf(fresh) as keyof typeof signs], grill.x, 406, now - fresh.litAt);
            context.globalAlpha = 1;
        }
        for (const { potato, spot, age } of burst) {
            drawMash(context, spot, age);
            if (potato.lost !== null && view.wonAt === null) for (const slot of view.left) drawPop(context, `+${staysPay}`, spotOf(view.seats, slot).x, spotOf(view.seats, slot).y - seatSize * 2, age - grace, colours.warning);
        }
        if (view.winner !== null && view.wonAt !== null) {
            const [spot, age] = [spotOf(view.seats, view.winner), now - view.wonAt];
            drawBurst(context, spot.x, spot.y, 190, lookOf(view.winner).colour, age / 900, 18);
            drawPop(context, `+${staysPay + winPay}`, spot.x, spot.y - seatSize * 2, (age * popFor) / 1100, colours.warning);
        }
        const status = statusOf(view, potatoes, page);
        const shown = ease(glideOf("hotPotatoThrow", status === throwCue, now));
        if (status !== throwCue) said = status;
        context.globalAlpha = shown;
        if (shown) drawText(context, throwCue, grill.x, cueY, { size: sizes.display * (0.8 + 0.2 * shown + 0.05 * Math.sin(now / 130)), weight: 700, align: "center" });
        context.globalAlpha = 1 - shown;
        if (said && shown < 1) drawCue(context, said, colours.text, null, 0);
        context.globalAlpha = 1;
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    outs: (view) => view.out,

    scoreOf: (view, slot, now) => String(scoreAt(view, slot, now)),

    done: (game, now) => game.wonAt !== null && now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Cool Hands",
        lines: ["Held it until it whistled", "Oven gloves are for beginners"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.longest[slot] ?? 0) >= coolLeast).map((slot) => ({ slot, value: game.longest[slot], text: durationText(game.longest[slot]) })),
    }),
} satisfies MiniGame<HotPotatoGame, HotPotatoView>;

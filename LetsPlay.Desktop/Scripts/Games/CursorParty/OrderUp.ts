import type { Control, DrawPage, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { isClick } from "../Contract.ts";
import { drawMarkers } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { type Paint, block, disc, line, shape, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, depths, drawFinds, drawGlow, drawLayer, drawPop, drawProgressRing, drawShadowOf, drawText, ease, edge, fadeFor, font, gap, pointerSize, pressFor, radii, shownFor, sizes, strokes, terrain } from "../Theme.ts";

// By The Number A Ticket Writes Them In
export const fillings = ["Patty", "Cheese", "Lettuce", "Tomato", "Onion", "Pickles", "Bacon", "Egg"];

// A Game's Tickets And Tray Layouts, Alike For Everyone
export interface Run {
    tickets: string[];
    layouts: string[];
}

// One Player's Corner: The Last Burger, This One, The Next
export interface Station {
    served: number;
    stack: number;
    tickets: string[];
    trays: string[];

    // Last Served, Last Click Heard, Hands Stopped Until, Wrong Tray
    servedAt: number;
    heard: number;
    stopped: number;
    wrong: number;

    // Slipped On This Burger, Perfect Ones Running, Tips
    slipped: boolean;
    perfect: number;
    tip: number;
    tips: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface OrderUpGame extends MiniGameState {
    run: Run;
    openAt: number;
    endsAt: number;
    stations: { [slot: number]: Station };
    points: BySlot;

    // Right Ones In A Row Now, And The Most
    streaks: BySlot;
    longest: BySlot;
}

export interface OrderUpView {
    endsAt: number;
    openAt: number;

    // What Lies On Each Plate, And How Many Went Out
    plates: { [slot: number]: string };
    served: BySlot;
    points: BySlot;
}

export const length = 45000;
export const grace = 150;

// The First Ticket Waits Until The Go Has Gone
export const openAfter = 600;
export const fewest = 3;
export const most = 7;

// A Wrong Tray Stops Hands, Trays Change Every Third Burger
export const stopFor = 800;
export const changeEvery = 3;
export const slideFor = 250;
export const streakLeast = 10;

// Perfect Burgers Pay Tips, One More Each Time
export const mostTip = 3;

// A Click The Host Never Answers Is Forgotten
const answerFor = 600;

// The Page's Clock And The Host's Differ By Less
const answerSlack = 40;
const pointer: Control = { mode: "point" };

// Eight Trays Along The Counter
const tray = { width: 196, height: 160, top: 792 };
const trayLeft = (place: number) => (boardWidth - (tray.width + gap) * fillings.length + gap) / 2 + place * (tray.width + gap);
export const trayCentre = (place: number): Point => ({ x: trayLeft(place) + tray.width / 2, y: tray.top + tray.height / 2 });
export const trayAt = ({ x, y }: Point): number => fillings.findIndex((_, place) => x >= trayLeft(place) && x <= trayLeft(place) + tray.width && y >= tray.top && y <= tray.top + tray.height);

// Every Burger Has A Patty, A Filling Twice Running Happens
export const runOf = (random: Random): Run => ({
    tickets: Array.from({ length: 60 }, (_, index) => {
        const count = Math.min(most, fewest + Math.floor(index / 2));
        let ticket = "";
        while (ticket.length < count) {
            const last = ticket.at(-1);
            const again = last !== undefined && last !== ticket.at(-2) && random() < 0.16;
            ticket += again ? last : pick(random, [...fillings.keys()].map(String).filter((filling) => filling !== last));
        }
        const place = Math.floor(random() * count);
        return ticket.includes("0") ? ticket : `${ticket.slice(0, place)}0${ticket.slice(place + 1)}`;
    }),
    layouts: Array.from({ length: 20 }, () => shuffle(random, [...fillings.keys()]).join("")),
});

// A Burger With The Ones Before And After It
const around = (run: Run, served: number): Pick<Station, "served" | "tickets" | "trays"> => ({
    served,
    tickets: [served - 1, served, served + 1].map((index) => run.tickets[index % run.tickets.length] ?? ""),
    trays: [Math.max(0, served - 1), served, served + 1].map((index) => run.layouts[Math.floor(index / changeEvery) % run.layouts.length]),
});

export const isSliding = (station: Station, at: number): boolean => station.trays[0] !== station.trays[1] && at < station.servedAt + slideFor;

// One Click, Judged Alike By The Host And Your Page
export const pressed = (station: Station, place: number, at: number): Station => {
    const [, ticket, next] = station.tickets;
    if (!ticket || at < station.stopped || isSliding(station, at)) return { ...station, heard: at };
    const [, now, after] = station.trays;
    if (now[place] !== ticket[station.stack]) return { ...station, heard: at, stopped: at + stopFor, wrong: place, slipped: true, perfect: 0 };
    if (station.stack + 1 < ticket.length) return { ...station, heard: at, stack: station.stack + 1 };
    const perfect = station.slipped ? 0 : station.perfect + 1;
    const tip = Math.min(mostTip, perfect);
    return { ...station, slipped: false, perfect, tip, tips: station.tips + tip, heard: at, served: station.served + 1, stack: 0, tickets: [ticket, next, ""], trays: [now, after, after], servedAt: at };
};

const isStation = (value: unknown): value is Station => typeof value === "object" && value !== null && "tickets" in value && Array.isArray(value.tickets) && "trays" in value && Array.isArray(value.trays) && "heard" in value && typeof value.heard === "number";

// This Page's Own Clicks, Until The Host Answers
interface Tap {
    place: number;
    at: number;
}
let taps: { key: string; last: number; list: Tap[]; hit: Tap | null } = { key: "", last: 0, list: [], hit: null };
export const stationOn = (view: OrderUpView, page: DrawPage): Station | null => {
    const { you, secret, clickedAt, now } = page;
    const spot = you === undefined ? undefined : page.positions?.[you];
    if (you === undefined || !isStation(secret)) return null;
    const key = `${you} ${view.openAt}`;
    if (taps.key !== key) taps = { key, last: 0, list: [], hit: null };
    taps.list = taps.list.filter((tap) => tap.at > secret.heard + answerSlack && now - tap.at < answerFor);
    if (spot && clickedAt !== undefined && clickedAt !== taps.last) {
        taps.last = clickedAt;
        const place = trayAt(spot);
        if (place >= 0 && clickedAt >= view.openAt && clickedAt < view.endsAt) taps.list.push((taps.hit = { place, at: Math.round(clickedAt) }));
    }
    return taps.list.reduce((station, tap) => pressed(station, tap.place, tap.at), secret);
};

// Each Filling's Thickness On A Bun 230 Px Wide
const bunWidth = 230;
const bunFoot = 28;
const thick = [34, 13, 20, 22, 18, 17, 20, 25];

const toast = (context: Paint) => {
    for (const colour of [terrain.lava, alpha(terrain.sand, 0.72)]) {
        context.fillStyle = colour;
        context.fill();
    }
};

const drawFoot = (context: Paint, y: number) => {
    context.beginPath();
    context.roundRect(-113, y - bunFoot, 226, bunFoot, [5, 5, 20, 20]);
    toast(context);
    block(context, alpha(terrain.sail, 0.7), -110, y - bunFoot, 220, 6, 3);
    block(context, terrain.shadow, -98, y - 8, 196, 8, 8);
};

const drawCrown = (context: Paint, y: number) => {
    context.beginPath();
    context.moveTo(-116, y);
    context.bezierCurveTo(-118, y - 46, -64, y - 64, 0, y - 64);
    context.bezierCurveTo(64, y - 64, 118, y - 46, 116, y);
    context.closePath();
    toast(context);
    block(context, terrain.shadow, -112, y - 9, 224, 9, 4);
    line(context, alpha(terrain.sail, alphas.faded), 6, [[-84, y - 36], [-50, y - 54], [0, y - 56]]);
    for (const [x, up, tilt] of [[-70, 26, 0.5], [-44, 42, -0.4], [-22, 24, 0.2], [0, 44, 0.6], [24, 28, -0.5], [46, 44, 0.3], [72, 26, -0.2]]) disc(context, terrain.sail, x, y - up, 6, 3.4, tilt);
};

// One Filling From The Side, Standing On A Height
const drawFilling = (context: Paint, filling: number, y: number) => {
    if (filling === 0) {
        block(context, terrain.timber, -114, y - 34, 228, 34, 15);
        block(context, terrain.trunk, -111, y - 34, 222, 23, 12);
        for (let mark = -2; mark <= 2; mark++) line(context, alpha(colours.chrome, 0.5), 6, [[mark * 42 - 8, y - 30], [mark * 42 + 8, y - 8]]);
    } else if (filling === 1) {
        shape(context, colours.warning, [[-120, y - 13], [120, y - 13], [120, y], [98, y + 20], [76, y], [30, y], [0, y + 26], [-30, y], [-70, y], [-92, y + 18], [-114, y]]);
        block(context, alpha("#ffffff", alphas.faded), -116, y - 13, 232, 5, 2);
    } else if (filling === 2) {
        context.fillStyle = terrain.leaf;
        context.beginPath();
        context.moveTo(-126, y - 10);
        context.quadraticCurveTo(0, y - 30, 126, y - 10);
        for (let frill = 0; frill < 8; frill++) context.quadraticCurveTo(126 - frill * 31.5 - 16, y + (frill % 2 ? 24 : 14), 126 - (frill + 1) * 31.5, y - 6);
        context.fill();
        line(context, alpha("#ffffff", alphas.faded), 4, [[-112, y - 13], [0, y - 25], [112, y - 13]]);
        for (let vein = 0; vein < 7; vein++) line(context, terrain.frond, 4, [[vein * 32 - 96, y - 13], [vein * 34 - 102, y + 4]]);
    } else if (filling === 3) {
        for (const side of [-58, 58]) {
            block(context, colours.danger, side - 55, y - 22, 110, 22, 9);
            block(context, alpha("#ffffff", 0.26), side - 46, y - 17, 92, 12, 5);
            for (let seed = -1.5; seed < 2; seed++) disc(context, colours.warning, side + seed * 22, y - 11, 6, 3.2);
        }
    } else if (filling === 4) {
        for (const [colour, width, inset] of [[terrain.bloom, 8, 0], [terrain.sail, 3, 13]] as const)
            for (const middle of [-78, 0, 78]) {
                context.beginPath();
                context.ellipse(middle, y - 10, 41 - inset, 9.5 - inset / 2.8, 0, 0, Math.PI * 2);
                context.lineWidth = width;
                context.strokeStyle = colour;
                context.stroke();
            }
    } else if (filling === 5) {
        for (const middle of [-87, -29, 29, 87]) {
            block(context, terrain.field, middle - 26, y - 17, 52, 17, 7);
            block(context, terrain.crop, middle - 20, y - 14, 40, 11, 4);
            block(context, alpha(colours.warning, alphas.faded), middle - 20, y - 14, 40, 11, 4);
            for (const rib of [-11, 0, 11]) block(context, terrain.field, middle + rib - 1.5, y - 14, 3.5, 11, 1);
        }
    } else if (filling === 6) {
        for (const [colour, width, drop] of [[terrain.tile, 20, 0], [terrain.sail, 5, -4], [terrain.lava, 4, 5]] as const) line(context, colour, width, Array.from({ length: 10 }, (_, bend): [number, number] => [bend * 28 - 126, y - 10 + drop + (bend % 2 ? 13 : -13)]));
    } else {
        for (const [colour, drop] of [[terrain.drift, 4], [terrain.cap, 0]] as const) {
            context.fillStyle = colour;
            context.beginPath();
            context.roundRect(-112, y - 12 + drop, 224, 12, 6);
            context.ellipse(-62, y - 7 + drop, 46, 11, 0, 0, Math.PI * 2);
            context.ellipse(66, y - 8 + drop, 42, 11, 0, 0, Math.PI * 2);
            context.fill();
        }
        context.fillStyle = colours.warning;
        context.beginPath();
        context.ellipse(4, y - 9, 40, 21, 0, Math.PI, 0);
        context.fill();
        disc(context, alpha("#ffffff", alphas.soft), -10, y - 22, 9, 3.5, -0.3);
    }
};

const heightOf = (stack: string) => [...stack].reduce((sum, filling) => sum + thick[Number(filling)], bunFoot);

// A Burger On Its Foot, The Crown Dropping On
const drawBurger = (context: Paint, stack: string, x: number, foot: number, width: number, closed = 0) => {
    context.save();
    context.translate(x, foot);
    context.scale(width / bunWidth, width / bunWidth);
    drawFoot(context, 0);
    for (const [place, filling] of [...stack].entries()) drawFilling(context, Number(filling), -heightOf(stack.slice(0, place)));
    if (closed) drawCrown(context, -heightOf(stack) - 60 * (1 - closed));
    context.restore();
};

// An Order On Paper, Done Fillings Faded, The Next Marked
const rail = 98;
const paper = { width: 292, head: 112, rung: 36 };
const drawTicket = (context: Paint, order: string, number: number, x: number, size: number, done: number) => {
    const [half, height] = [paper.width / 2, paper.head + order.length * paper.rung + 62];
    const base = context.globalAlpha;
    context.save();
    context.translate(x, rail + 4);
    context.scale(size, size);
    drawShadowOf(context, depths.panel, () => context.rect(-half, 0, paper.width, height));
    shape(context, terrain.sail, [[-half, 0], [half, 0], ...Array.from({ length: 15 }, (_, tooth): [number, number] => [half - (tooth * paper.width) / 14, height + (tooth % 2 ? 8 : 0)])]);
    wash(context, [alpha(terrain.plaster, 0), alpha(terrain.plaster, 0.5)], -half, 0, paper.width, height);
    if (size > alphas.soft) drawText(context, `Order ${number}`, 0, 30, { size: sizes.label, weight: 700, colour: terrain.timber, align: "center" });
    const drawn = (up: number, draw: () => void) => {
        context.save();
        context.translate(0, height - 24 - up);
        context.scale(0.84, 0.84);
        draw();
        context.restore();
    };
    drawn(0, () => drawFoot(context, 0));
    for (const [place, filling] of [...order].entries()) {
        const up = bunFoot + 4 + place * paper.rung;
        if (place === done) {
            block(context, alpha(colours.accentBlue, alphas.faded), -half + 6, height - 50 - up, paper.width - 12, paper.rung, radii.small);
            shape(context, colours.accentBlue, [[-half + 12, height - 41 - up], [-half + 26, height - 32 - up], [-half + 12, height - 23 - up]]);
        }
        context.globalAlpha = base * (place < done ? alphas.tint : 1);
        drawn(up, () => drawFilling(context, Number(filling), 0));
        context.globalAlpha = base;
    }
    drawn(bunFoot + 4 + order.length * paper.rung, () => drawCrown(context, 0));
    block(context, terrain.drift, -24, -10, 48, 18, 4);
    block(context, terrain.cap, -20, -8, 40, 4, 2);
    context.restore();
};

// The Plate In The Middle, The Pass On Both Sides
const plate = { x: boardWidth / 2, y: 726, width: 216 };
const counter = 704;
const shelf = { top: 468, foot: 604, width: 692 };
const shelfLefts = [edge, boardWidth - edge - shelf.width];
const pane = { x: 1306, y: 140, width: 520, height: 224 };

// The Grill Under Its Hood, Tools Hanging Behind
const paintGrill = (context: Paint) => {
    shape(context, terrain.cliff, [[104, 104], [400, 104], [446, 190], [58, 190]]);
    shape(context, terrain.shadow, [[320, 104], [400, 104], [446, 190], [340, 190]]);
    block(context, terrain.drift, 52, 186, 400, 13, 4);
    block(context, terrain.snow, 66, 199, 372, 200, 0);
    for (let sheen = 0; sheen < 5; sheen++) shape(context, alpha(terrain.cap, 0.05), [[100 + sheen * 70, 199], [130 + sheen * 70, 199], [90 + sheen * 70, 399], [60 + sheen * 70, 399]]);
    line(context, terrain.drift, 4, [[90, 224], [414, 224]]);
    for (const [x, long, wide, high] of [[130, 62, 30, 34], [196, 74, 18, 30], [262, 58, 34, 22], [328, 70, 24, 36], [384, 60, 16, 28]]) {
        line(context, terrain.pack, 5, [[x, 224], [x, 224 + long]]);
        block(context, terrain.pack, x - wide / 2, 220 + long, wide, high, 8);
    }
    block(context, terrain.drift, 50, 396, 404, 12, 3);
    block(context, terrain.shade, 56, 408, 392, 60, 2);
    for (let knob = 0; knob < 6; knob++) {
        disc(context, terrain.drift, 92 + knob * 64, 442, 11);
        block(context, colours.danger, 91 + knob * 64, 433, 3, 9, 1);
    }
    for (const [place, filling] of [0, 6, 0, 7, 0].entries()) {
        context.save();
        context.translate(106 + place * 73, 396);
        context.scale(0.26, 0.3);
        drawFilling(context, filling, 0);
        context.restore();
    }
};

// A Wet Street Outside, Its Lights Blurred By The Rain
const paintWindow = (context: Paint) => {
    const random = seeded(6);
    const { x, y, width, height } = pane;
    block(context, terrain.drift, x - 14, y - 14, width + 28, height + 28, 18);
    block(context, terrain.crag, x - 10, y - 10, width + 20, height + 20, 14);
    context.save();
    context.beginPath();
    context.roundRect(x, y, width, height, 8);
    context.clip();
    context.fillStyle = colours.chrome;
    context.fillRect(x, y, width, height);
    wash(context, [alpha(colours.accentBlue, 0.1), alpha(colours.accentBlue, 0.3)], x, y, width, height);
    for (let left = x - 10; left < x + width; left += 74) {
        const high = between(random, 70, 160);
        block(context, terrain.shade, left, y + height - 40 - high, 70, high, 0);
        for (let up = 16; up < high - 12; up += 24) for (const aside of [12, 30, 48]) if (random() < 0.4) block(context, alpha(colours.warning, 0.4), left + aside, y + height - 40 - high + up, 9, 12, 1);
    }
    wash(context, [alpha(terrain.slate, 0.5), colours.chrome], x, y + height - 42, width, 42);
    for (let spot = 0; spot < 20; spot++) {
        const [lightX, lightY, colour] = [x + random() * width, y + height - between(random, 46, 130), pick(random, [colours.warning, colours.danger, colours.accentBlue, colours.good, terrain.lava])];
        drawGlow(context, lightX, lightY, between(random, 26, 50), colour);
        disc(context, alpha(colour, 0.4), lightX, lightY, between(random, 6, 13));
        block(context, alpha(colour, 0.22), lightX - 5, y + height - 38, 10, 34, 5);
    }
    context.restore();
    block(context, terrain.crag, x + width / 2 - 6, y, 12, height, 0);
    block(context, terrain.drift, x - 26, y + height + 12, width + 52, 12, 4);
    // Stools Along The Window
    for (let stool = 0; stool < 5; stool++) {
        const middle = x + 20 + stool * 120;
        block(context, terrain.drift, middle - 6, 430, 12, 40, 0);
        block(context, terrain.capShade, middle - 40, 425, 80, 8, 3);
        block(context, terrain.tile, middle - 44, 404, 88, 22, 10);
        block(context, alpha(terrain.sail, alphas.tint), middle - 36, 407, 72, 5, 2);
    }
};

// The Diner At Night, All That Stands Still
const paintDiner = (context: Paint) => {
    const random = seeded(88);
    context.fillStyle = terrain.pool;
    context.fillRect(0, 0, boardWidth, boardHeight);
    wash(context, [alpha(colours.chrome, 0.76), alpha(colours.chrome, 0.5), alpha(colours.chrome, 0.66)], 0, 0, boardWidth, counter);
    for (let row = 0; row < 16; row++) for (let x = (row % 2) * -40; x < boardWidth; x += 80) block(context, alpha("#ffffff", between(random, 0.012, 0.04)), x + 1.5, 72 + row * 36, 77, 33, 3);
    drawGlow(context, plate.x, 480, 560, terrain.slate);
    paintGrill(context);
    paintWindow(context);
    // Chequers Between Two Chrome Trims
    for (let x = 0; x < boardWidth; x += 22) for (const row of [0, 1]) block(context, (x / 22 + row) % 2 ? alpha(terrain.tile, alphas.others) : alpha(terrain.sail, alphas.faded), x, 654 + row * 22, 22, 22, 0);
    for (const y of [648, 696]) block(context, terrain.drift, 0, y, boardWidth, 7, 0);
    // The Pass, Warm Under Its Heat Strips
    for (const left of shelfLefts) {
        block(context, alpha(colours.chrome, 0.72), left, shelf.top, shelf.width, shelf.foot - shelf.top, 0);
        wash(context, [alpha(terrain.lava, 0.34), alpha(terrain.lava, 0.04)], left, shelf.top, shelf.width, shelf.foot - shelf.top);
        block(context, terrain.drift, left - 10, shelf.top - 10, shelf.width + 20, 15, 5);
        block(context, terrain.lava, left + 6, shelf.top + 5, shelf.width - 12, 4, 2);
        block(context, terrain.drift, left - 10, shelf.foot, shelf.width + 20, 11, 4);
        block(context, terrain.shade, left - 4, shelf.foot + 11, shelf.width + 8, 46, 4);
    }
    // The Counter, Brushed Steel With A Well For The Trays
    wash(context, [terrain.drift, terrain.slate, terrain.cliff, terrain.shade], 0, counter, boardWidth, boardHeight - counter);
    for (let streak = 0; streak < 90; streak++) block(context, alpha(random() < 0.5 ? terrain.cap : colours.chrome, 0.07), random() * boardWidth - 200, between(random, counter + 10, 1000), between(random, 160, 620), 2, 1);
    block(context, alpha(terrain.cap, alphas.soft), 0, counter, boardWidth, 4, 0);
    block(context, alpha(colours.chrome, 0.62), trayLeft(0) - 16, tray.top - 14, boardWidth - trayLeft(0) * 2 + 32, tray.height + 28, 20);
    // The Rail Every Order Hangs From
    block(context, terrain.shadow, 0, rail + 4, boardWidth, 10, 0);
    block(context, terrain.drift, 0, rail - 6, boardWidth, 12, 0);
    block(context, terrain.cap, 0, rail - 5, boardWidth, 3, 0);
    disc(context, terrain.shadow, plate.x + 6, plate.y + 10, 200, 22);
    disc(context, terrain.capShade, plate.x, plate.y + 4, 190, 21);
    disc(context, terrain.cap, plate.x, plate.y, 190, 20);
    disc(context, alpha(terrain.capShade, alphas.soft), plate.x, plate.y, 142, 13);
    vignette(context, 0.34);
};

// Rain On The Window, The Sign Humming, The Grill Smoking
const drawDiner = (context: Paint, now: number) => {
    drawLayer(context, "orderUp", "diner", paintDiner);
    const random = seeded(9);
    const { x, y, width, height } = pane;
    context.save();
    context.beginPath();
    context.roundRect(x, y, width, height, 8);
    context.clip();
    context.beginPath();
    for (let drop = 0; drop < 70; drop++) {
        const fall = (random() + now / between(random, 500, 900)) % 1;
        const [left, long] = [x + random() * (width + 40), between(random, 16, 34)];
        context.moveTo(left - fall * 30, y - long + fall * (height + long));
        context.lineTo(left - fall * 30 - long * 0.12, y + fall * (height + long));
    }
    context.strokeStyle = alpha(terrain.cap, alphas.tint);
    context.lineWidth = 1.6;
    context.stroke();
    // Drops Run Down The Glass
    for (let drop = 0; drop < 14; drop++) {
        const run = (random() + now / between(random, 7000, 15000)) % 1;
        const left = x + random() * width;
        block(context, alpha(terrain.cap, 0.16), left + 3 * Math.sin(run * 20), y + run * height - 24, 2, 24, 1);
        disc(context, alpha(terrain.cap, 0.34), left + 1 + 3 * Math.sin(run * 20), y + run * height, 2.6, 3.4);
    }
    context.restore();
    const hum = Math.sin(now / 47) * Math.sin(now / 1900) > 0.86 ? alphas.soft : 1;
    const base = context.globalAlpha;
    block(context, colours.chrome, 486, 186, 300, 146, 24);
    context.globalAlpha = base * hum;
    for (const reach of [150, 290]) drawGlow(context, 636, 260, reach, colours.danger);
    context.font = font(106, 700);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    for (const [tone, wide] of [[alpha(colours.danger, alphas.faded), 13], [colours.danger, 6], ["#ffffff", 1.8]] as const) {
        context.strokeStyle = tone;
        context.lineWidth = wide;
        context.strokeText("Diner", 636, 264);
    }
    context.globalAlpha = base;
    drawGlow(context, 252, 402, 190 + 10 * Math.sin(now / 130), terrain.lava);
    for (let puff = 0; puff < 9; puff++) {
        const rise = (now / 3600 + puff * 0.37) % 1;
        context.globalAlpha = base * alphas.soft * Math.sin(rise * Math.PI);
        drawGlow(context, 106 + ((puff * 5) % 9) * 36 + rise * 24, 384 - rise * 180, 24 + rise * 46, terrain.cap);
    }
    context.globalAlpha = base;
};

// Everyone Else's Burger On The Pass, And How Many Served
const drawPass = (context: Paint, view: OrderUpView, you: number | undefined, now: number) => {
    const others = Object.keys(view.plates).map(Number).filter((slot) => slot !== you);
    const onLeft = Math.ceil(others.length / 2);
    others.forEach((slot, place) => {
        const [spot, count, left] = place < onLeft ? [place, onLeft, shelfLefts[0]] : [place - onLeft, others.length - onLeft, shelfLefts[1]];
        const x = left + (shelf.width * (spot + 0.5)) / count;
        const served = view.served[slot] ?? 0;
        drawBurger(context, view.plates[slot] ?? "", x, shelf.foot, 104);
        drawFinds(context, [{ slot, text: String(served) }], x, shelf.foot + 16);
        const age = shownFor(`orderUp served ${slot}`, served, now);
        if (served) drawPop(context, "Served", x, shelf.foot - 60, age, colours.good);
    });
};

// A Tray Of One Filling, Its Lid On Until Opening
const drawTray = (context: Paint, filling: number, left: number, size: number, lit: string | null, open: number) => {
    const { width, height, top } = tray;
    context.save();
    context.translate(left + width / 2, top + height / 2);
    context.scale(size, size);
    const [x, y] = [-width / 2, -height / 2];
    block(context, terrain.drift, x, y, width, height, radii.pill);
    block(context, terrain.crag, x + 4, y + 5, width - 8, height - 9, radii.inner);
    block(context, terrain.shade, x + 10, y + 11, width - 20, height - 21, radii.small);
    block(context, terrain.shadow, x + 10, y + 11, width - 20, 12, radii.small);
    if (lit) block(context, lit, x + 10, y + 11, width - 20, height - 21, radii.small);
    const base = context.globalAlpha;
    context.globalAlpha = base * open;
    drawText(context, fillings[filling], 0, height / 2 - 28, { size: sizes.label, weight: 600, colour: colours.textSoft, align: "center" });
    context.save();
    context.scale(0.66, 0.66);
    for (let pile = 0; pile < 3; pile++) drawFilling(context, filling, 22 - pile * Math.max(25, thick[filling] + 1));
    context.restore();
    if (open < 1) {
        context.globalAlpha = base * (1 - open);
        block(context, terrain.pack, x + 4, y + 4 - open * 60, width - 8, height - 8, radii.pill);
        block(context, alpha(terrain.cap, alphas.faded), x + 16, y + 12 - open * 60, width - 32, 6, 3);
        block(context, terrain.drift, -24, -8 - open * 60, 48, 14, 7);
    }
    context.restore();
};

// Nothing Is Ready Before The Kitchen Opens
const drawTrays = (context: Paint, view: OrderUpView, station: Station | null, spot: Point | undefined, now: number) => {
    const open = station ? ease((now - view.openAt) / fadeFor) : 0;
    const stopped = station !== null && now < station.stopped;
    const [from, to] = station ? station.trays : ["01234567", "01234567"];
    const share = station && from !== to ? ease((now - station.servedAt) / slideFor) : 1;
    const hovered = spot && station && open >= 1 && !stopped && share >= 1 && now < view.endsAt ? trayAt(spot) : -1;
    const hover = ease(shownFor("orderUp hover", hovered < 0 ? null : hovered, now) / pressFor);
    const last = taps.hit;
    for (const [place, filling] of [...to].entries()) {
        const left = trayLeft(from.indexOf(filling)) + (trayLeft(place) - trayLeft(from.indexOf(filling))) * share;
        const wrong = stopped && station.wrong === place;
        const pushed = last && last.place === place && share >= 1 ? 1 - ease((now - last.at - 2000 / 60) / pressFor) : 0;
        const base = context.globalAlpha;
        context.globalAlpha = base * (stopped && !wrong ? alphas.faded : 1);
        drawTray(context, Number(filling), left, 1 - 0.06 * pushed, wrong ? colours.dangerTonal : place === hovered ? alpha(colours.accentBlue, alphas.tint * hover) : null, open);
        context.globalAlpha = base;
    }
};

// Tips Hop From The Plate Into A Jar Beside It
const jar = { x: 790, y: counter, width: 68, height: 84 };
const tipFor = 700;
const drawCoin = (context: Paint, x: number, y: number, wide: number) => {
    disc(context, "#b7791f", x, y + 2, wide, wide * 0.5);
    disc(context, "#fcd34d", x, y, wide, wide * 0.5);
};
const drawJar = (context: Paint, { tips, tip, served }: Station, age: number) => {
    const { x, y, width, height } = jar;
    const landing = served > 0 && tip > 0 && age < tipFor;
    disc(context, terrain.shadow, x + 6, y + 2, width * 0.62, 9);
    block(context, alpha("#dbeafe", 0.3), x - width / 2, y - height, width, height, 14);
    for (let coin = 0; coin < Math.min(21, tips - (landing ? tip : 0)); coin++) drawCoin(context, x - 18 + (coin % 3) * 18, y - 10 - Math.floor(coin / 3) * 9, 10);
    block(context, alpha("#ffffff", 0.5), x - width / 2 + 8, y - height + 14, 6, height - 30, 3);
    block(context, "#e2e8f0", x - width / 2 - 4, y - height - 8, width + 8, 12, 5);
    if (!landing) return;
    for (let coin = 0; coin < tip; coin++) {
        const share = Math.min(1, Math.max(0, (age - coin * 90) / 380));
        if (share > 0 && share < 1) drawCoin(context, plate.x + (x - plate.x) * share, plate.y - 60 + (y - height - plate.y + 60) * share - Math.sin(share * Math.PI) * 130, 13);
    }
    drawPop(context, `Perfect, ${countText(tip, "Tip")}`, x, y - height - 46, age, colours.warning);
};

// Your Plate And Orders, The Next Sliding In Once Served
const servingFor = 420;
const drawStation = (context: Paint, station: Station, now: number) => {
    const { served, stack, tickets, trays, servedAt } = station;
    const [last, ticket, next] = tickets;
    const base = context.globalAlpha;
    const age = now - servedAt;
    const arrived = ease(age / 220);
    const nextX = plate.x + paper.width / 2 + 100;
    // A Stub On The Rail For Every Burger Served
    for (let stub = 0; stub < Math.min(served, 14); stub++) shape(context, alpha(terrain.sail, alphas.soft), [[792 - stub * 22, rail + 5], [808 - stub * 22, rail + 5], [808 - stub * 22, rail + 31 + (stub * 7) % 9], [792 - stub * 22, rail + 27 + (stub * 5) % 9]]);
    if (next) {
        context.globalAlpha = base * ease((age - 120) / fadeFor);
        drawTicket(context, next, served + 2, nextX, 0.5, -1);
        context.globalAlpha = base;
    }
    if (ticket) drawTicket(context, ticket, served + 1, nextX + (plate.x - nextX) * arrived, 0.5 + 0.5 * arrived, stack);
    // The Last Filling Flies From Its Tray
    const landed = stack ? ease(shownFor("orderUp stack", `${served} ${stack}`, now) / pressFor) : 1;
    const lying = ticket.slice(0, landed < 1 ? stack - 1 : stack);
    const scale = plate.width / bunWidth;
    drawBurger(context, lying, plate.x, plate.y, plate.width);
    if (landed < 1) {
        const from = trayCentre(trays[1].indexOf(ticket[stack - 1]));
        context.save();
        context.translate(from.x + (plate.x - from.x) * landed, from.y + (plate.y - heightOf(lying) * scale - from.y) * landed);
        context.scale(scale, scale);
        drawFilling(context, Number(ticket[stack - 1]), 0);
        context.restore();
    }
    drawJar(context, station, age);
    if (!served || age >= servingFor) return;
    const gone = ease((age - 90) / (servingFor - 90));
    context.globalAlpha = base * Math.min(1, (servingFor - age) / fadeFor);
    drawBurger(context, last, plate.x + gone * 330, plate.y - 60 * Math.sin(gone * Math.PI) - 10 * gone, plate.width, ease(age / 90));
    context.globalAlpha = base;
};

export default {
    id: "orderUp",
    title: "Order Up",
    rule: "Stack as the ticket shows, bottom first, perfect burgers pay tips",
    blurb: "Burgers to order, and fast",
    track: "party",
    mouse: "point",

    start: (slots, random, goAt) => {
        const run = runOf(random);
        const openAt = Math.round(goAt) + openAfter;
        const zeros = (): BySlot => Object.fromEntries(slots.map((slot) => [slot, 0]));
        return {
            slots,
            run,
            openAt,
            endsAt: openAt + length,
            stations: Object.fromEntries(slots.map((slot) => [slot, { ...around(run, 0), stack: 0, servedAt: openAt, heard: openAt, stopped: 0, wrong: -1, slipped: false, perfect: 0, tip: 0, tips: 0 }])),
            points: zeros(),
            streaks: zeros(),
            longest: zeros(),
        };
    },

    // Every Click Is Judged As It Arrives
    tick: () => {},

    click: (game, slot, message, now, effects) => {
        const before = game.stations[slot];
        if (!before || !isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
        // A Click Counts At Its Arrival Minus That Player's Lag
        const seen = Math.round(now - message.lag);
        const place = trayAt(message);
        if (place < 0 || seen < game.openAt || seen >= game.endsAt) return;
        const after = pressed(before, place, seen);
        game.stations[slot] = after.served > before.served ? { ...after, ...around(game.run, after.served) } : after;
        if (after.stopped > before.stopped) {
            game.streaks[slot] = 0;
            effects.push({ kind: "sound", name: "miss", slot });
        } else if (after.served > before.served || after.stack > before.stack) {
            const tipped = after.served > before.served ? after.tip : 0;
            game.points[slot] += 1 + tipped;
            if (tipped) effects.push({ kind: "sound", name: "coin", slot });
            game.streaks[slot] += 1;
            game.longest[slot] = Math.max(game.longest[slot], game.streaks[slot]);
            effects.push({ kind: "sound", name: after.served > before.served ? "finish" : `pad${Math.min(5, before.stack)}`, slot });
        }
    },

    view: (game) => ({
        endsAt: game.endsAt,
        openAt: game.openAt,
        plates: Object.fromEntries(game.slots.map((slot) => [slot, game.stations[slot].tickets[1].slice(0, game.stations[slot].stack)])),
        served: Object.fromEntries(game.slots.map((slot) => [slot, game.stations[slot].served])),
        points: game.points,
    }),

    // Only Your Own Orders And Trays, None While You Watch
    secret: (game, slot) => (game.slots.includes(slot) ? game.stations[slot] : null),

    // Nobody Follows A Rival's Hand
    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { hidden: true }])),

    control: () => pointer,

    // Quicker On A Repeat, Wrong Now And Then
    bot: (view, { slot, now, luck, secret }) => {
        if (!isStation(secret) || now < view.openAt || now >= view.endsAt) return null;
        const { served, stack, tickets, trays, heard, stopped } = secret;
        const key = `${served} ${stack} ${stopped}`;
        const again = stack > 0 && tickets[1][stack] === tickets[1][stack - 1];
        const pace = 0.7 + 1.1 * luck("pace");
        if (now < Math.max(heard, stopped) + pace * (again ? 120 : 160 + 420 * luck(key))) return null;
        const right = trays[1].indexOf(tickets[1][stack]);
        const place = luck(`wrong ${key}`) < 0.04 ? (right + 1) % fillings.length : right;
        return { ...trayCentre(place), click: true };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        drawDiner(context, now);
        const playing = you !== undefined && view.plates[you] !== undefined;
        const station = stationOn(view, page);
        const spot = playing ? page.positions?.[you] : undefined;
        drawPass(context, view, playing ? you : undefined, now);
        drawTrays(context, view, station, spot, now);
        if (station && now >= view.openAt) drawStation(context, station, now);
        else {
            // Whoever Watches Sees The Leader's Burger
            const [leader] = Object.keys(view.plates).map(Number).sort((first, second) => view.points[second] - view.points[first]);
            drawBurger(context, playing ? "" : (view.plates[leader] ?? ""), plate.x, plate.y, plate.width);
            if (!playing && leader !== undefined) drawFinds(context, [{ slot: leader, text: page.players?.find((player) => player.slot === leader)?.name }], plate.x, shelf.top);
        }
        if (!playing || !spot) return;
        const left = station ? station.stopped - now : 0;
        if (left > 0) {
            drawProgressRing(context, spot.x, spot.y, pointerSize + strokes.ring, 1 - left / stopFor, colours.danger);
            drawPop(context, "Wrong Tray", spot.x, spot.y - 50, stopFor - left, colours.danger);
        }
        // Every Pointer Hidden, Yours Drawn Here
        drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize, alpha: left > 0 ? alphas.soft : 1 }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt + grace,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Employee of the Month",
        lines: ["Steady hands all through the rush", "The grill could not keep up"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] >= streakLeast).map((slot) => ({ slot, value: game.longest[slot], text: `${game.longest[slot]} in a Row` })),
    }),
} satisfies MiniGame<OrderUpGame, OrderUpView>;

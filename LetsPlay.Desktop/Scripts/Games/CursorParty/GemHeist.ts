import type { MiniGame, MiniGameState, Point, Positions, Random } from "../Contract.ts";
import { drawMarker, lookOf } from "../Players.ts";
import { between, seeded } from "../Random.ts";
import { bump, runnerRadius, shoveStun } from "../Runner.ts";
import { block, disc, glint, line, type Paint, shape, type Spot, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countText, depths, drawGem, drawGlow, drawLayer, drawPop, drawShadowOf, drawShield, drawZone, ease, fadeFor, gap, hudHeight, markers, popFor, ringGap, strokes, terrain } from "../Theme.ts";

// One Gem In Play, Loose Or Carried, Shown From born
export interface Gem extends Point {
    born: number;
    carrier: number | null;

    // When The Carrier Took It, Safe From Theft Half A Second After
    since: number;
}

// A Delivery, Rising As +1 In The Carrier's Colour
export interface Delivery extends Point {
    slot: number;
    at: number;
}

// A Number For Each Slot
type BySlot = { [slot: number]: number };

export interface GemHeistGame extends MiniGameState {
    endsAt: number;
    random: Random;
    starts: { [slot: number]: Point };
    gem: Gem | null;
    respawnAt: number;
    points: BySlot;
    steals: BySlot;
    deliveries: Delivery[];
    knocked: { [slot: number]: number | undefined };
    pauses: { [pair: string]: number | undefined };
}

export interface GemHeistView {
    endsAt: number;
    starts: { [slot: number]: Point };
    gem: Gem | null;
    points: BySlot;
    deliveries: Delivery[];
}

export const length = 45000;
export const padRadius = 70;
// The Lowest Pad Keeps Clear Of The Score Pills, At 8 And 10 Players It Sat Under Them
export const lowestPad = boardHeight - hudHeight - gap - padRadius;
export const gemRadius = 22;
export const carrySpeed = 700;
export const respawnAfter = 1000;
// Half A Second: At 1 S Every Carrier Got Home Unharmed, The Victim's Stun Covers A Steal Back
export const protectFor = 500;

// Announced Ahead So Pages Show It With The Host
export const spawnLead = 150;

// New Gems Land In The Middle, Clear Of Every Pad
export const middle = { x: boardWidth / 2, y: boardHeight / 2, width: 420, height: 240 };
const spotTries = 6;

// The Gem Rides Above Its Carrier, Clear Of The Way It Heads
const carryAbove = 52;


export const inMiddle = (point: Point) => ((point.x - middle.x) / middle.width) ** 2 + ((point.y - middle.y) / middle.height) ** 2 <= 1;

// The Best Of 6 Spots In The Middle, Farthest From The Runners
const spawn = (game: GemHeistGame, positions: Positions, born: number) => {
    const runners = game.slots.flatMap((slot) => positions[slot] ?? []);
    let best = { x: middle.x, y: middle.y };
    let bestRoom = -1;
    for (let attempt = 0; attempt < spotTries; attempt++) {
        // Even Over The Ellipse's Area
        const angle = game.random() * Math.PI * 2;
        const reach = Math.sqrt(game.random());
        const spot = { x: middle.x + Math.trunc(Math.cos(angle) * reach * middle.width), y: middle.y + Math.trunc(Math.sin(angle) * reach * middle.height) };
        const room = Math.min(Infinity, ...runners.map((runner) => Math.hypot(runner.x - spot.x, runner.y - spot.y)));
        if (room > bestRoom) {
            best = spot;
            bestRoom = room;
        }
    }
    game.gem = { ...best, born, carrier: null, since: born };
};

// The Nearest Runner Touching The Loose Gem, Or Nobody
const takerOf = (game: GemHeistGame, gem: Gem, positions: Positions) => {
    let taker: number | null = null;
    let nearest = runnerRadius + gemRadius;
    for (const slot of game.slots) {
        const position = positions[slot];
        const distance = position ? Math.hypot(position.x - gem.x, position.y - gem.y) : Infinity;
        if (distance < nearest) {
            taker = slot;
            nearest = distance;
        }
    }
    return taker;
};

const carry = (gem: Gem, slot: number, now: number) => Object.assign(gem, { carrier: slot, since: now });

const windows = [330, 520, 1400, 1590];
const alarms: Spot[] = [[268, 30], [1652, 30]];

// A Tall Arched Window With The Night Behind It
const paintWindow = (context: Paint, x: number) => {
    block(context, terrain.drift, x - 35, -20, 70, 100, 4);
    block(context, terrain.water, x - 29, -20, 58, 94, 2);
    block(context, alpha(colours.accent, 0.34), x - 29, -20, 58, 94, 2);
    for (const [starX, starY] of [[-18, 12], [9, 30], [19, 8], [-9, 52]]) disc(context, alpha("#ffffff", 0.7), x + starX, starY, 1.3);
    for (const bar of [-2, 2]) block(context, terrain.drift, x + bar * 5 - 1.5, -20, 3, 94, 0);
    block(context, terrain.drift, x - 29, 40, 58, 3, 0);
    block(context, terrain.capShade, x - 40, 74, 80, 7, 2);
};

// Moonlight Through Its Panes, Laid Over The Floor
const paintMoonlight = (context: Paint, x: number) => {
    for (const [from, to] of [[0, 0.46], [0.54, 1]]) {
        for (const [left, right] of [[-29, -12], [-8, 8], [12, 29]]) {
            const at = (along: number, share: number): Spot => [x + along * (1 + share * 1.5) + 70 + share * 190, 150 + share * 360];
            const pane = context.createLinearGradient(0, 150, 0, 510);
            pane.addColorStop(0, alpha(colours.accent, 0.2));
            pane.addColorStop(1, alpha(colours.accent, 0.03));
            context.fillStyle = pane;
            context.beginPath();
            for (const corner of [at(left, from), at(right, from), at(right, to), at(left, to)]) context.lineTo(...corner);
            context.fill();
        }
    }
};

// A Gilded Painting: Hills, A Ship Or A Portrait
const paintPicture = (context: Paint, x: number, kind: number) => {
    block(context, terrain.shadow, x - 42, 8, 92, 68, 3);
    block(context, terrain.gold, x - 46, 4, 92, 66, 3);
    block(context, terrain.timber, x - 39, 10, 78, 54, 1);
    context.save();
    context.beginPath();
    context.rect(x - 36, 13, 72, 48);
    context.clip();
    if (kind === 0) {
        block(context, terrain.slate, x - 36, 13, 72, 48, 0);
        disc(context, terrain.thatch, x + 14, 28, 7);
        disc(context, terrain.moss, x - 18, 66, 40, 24);
        disc(context, terrain.canopy, x + 22, 68, 36, 20);
    } else if (kind === 1) {
        block(context, terrain.lane, x - 36, 13, 72, 30, 0);
        block(context, terrain.shoal, x - 36, 42, 72, 20, 0);
        shape(context, terrain.timber, [[x - 16, 40], [x + 16, 40], [x + 10, 48], [x - 10, 48]]);
        shape(context, terrain.sail, [[x - 1, 18], [x + 13, 37], [x - 1, 37]]);
    } else {
        block(context, terrain.wall, x - 36, 13, 72, 48, 0);
        disc(context, terrain.tile, x, 66, 22, 18);
        disc(context, terrain.thatch, x, 36, 9, 11);
        disc(context, terrain.timber, x, 28, 10, 6);
    }
    context.restore();
};

const paintPlinth = (context: Paint, x: number, y: number) => {
    disc(context, terrain.shadow, x + 8, y + 2, 34, 12);
    block(context, terrain.drift, x - 22, y - 34, 44, 36, 2);
    block(context, terrain.shadow, x + 6, y - 34, 16, 36, 0);
    for (const [top, half] of [[-40, 26], [-4, 27]]) block(context, terrain.capShade, x - half, y + top, half * 2, 8, 2);
};

// A Marble Bust
const paintBust = (context: Paint, x: number, y: number) => {
    paintPlinth(context, x, y);
    shape(context, terrain.drift, [[x - 8, y - 40], [x + 8, y - 40], [x + 5, y - 50], [x - 5, y - 50]]);
    disc(context, terrain.capShade, x, y - 54, 20, 11);
    block(context, terrain.drift, x - 5, y - 74, 10, 16, 2);
    disc(context, terrain.cap, x, y - 80, 11, 14);
    disc(context, terrain.drift, x + 4, y - 79, 7, 12);
    disc(context, terrain.capShade, x - 1, y - 90, 11, 7);
};

// An Old Painted Vase
const paintVase = (context: Paint, x: number, y: number) => {
    paintPlinth(context, x, y);
    context.strokeStyle = terrain.tile;
    context.lineWidth = strokes.thin;
    context.beginPath();
    for (const side of [-1, 1]) {
        context.moveTo(x + side * 6, y - 84);
        context.quadraticCurveTo(x + side * 24, y - 82, x + side * 15, y - 66);
    }
    context.stroke();
    disc(context, terrain.tile, x, y - 62, 17, 19);
    disc(context, terrain.shadow, x + 6, y - 60, 10, 17);
    block(context, terrain.tile, x - 6, y - 88, 12, 14, 1);
    block(context, terrain.tile, x - 10, y - 91, 20, 5, 2);
    block(context, terrain.timber, x - 16, y - 66, 32, 4, 1);
    block(context, terrain.thatch, x - 15, y - 60, 30, 2.5, 1);
};

// A Glass Case, A Crown Or A Skull Inside
const paintCase = (context: Paint, x: number, y: number, crown: boolean) => {
    paintPlinth(context, x, y);
    if (crown) {
        shape(context, terrain.gold, [[x - 13, y - 44], [x - 16, y - 62], [x - 7, y - 54], [x, y - 66], [x + 7, y - 54], [x + 16, y - 62], [x + 13, y - 44]]);
        for (const jewel of [-8, 0, 8]) disc(context, terrain.tile, x + jewel, y - 48, 2);
    } else {
        disc(context, terrain.sail, x, y - 56, 12, 11);
        block(context, terrain.sail, x - 6, y - 50, 12, 10, 3);
        for (const eye of [-4.5, 4.5]) disc(context, colours.chrome, x + eye, y - 55, 3);
    }
    block(context, alpha(colours.accent, 0.14), x - 23, y - 82, 46, 43, 2);
    context.strokeStyle = alpha(colours.accent, alphas.faded);
    context.lineWidth = strokes.hair;
    context.strokeRect(x - 23, y - 82, 46, 43);
    shape(context, alpha("#ffffff", 0.14), [[x - 18, y - 44], [x - 2, y - 80], [x + 6, y - 80], [x - 10, y - 44]]);
};

// The Museum At Night, Painted Once
const paintMuseum = (context: Paint) => {
    const random = seeded(71);
    context.fillStyle = terrain.shade;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Marble Laid Corner To Corner, Its Veins Catching The Light
    const half = 60;
    for (let row = 0; row < 20; row++) {
        for (let column = 0; column < 18; column++) {
            const [x, y] = [column * half * 2 + (row % 2) * half, row * half];
            shape(context, alpha(row % 2 ? terrain.cliff : terrain.snow, between(random, 0.3, 0.75)), [[x, y - half + 1], [x + half - 1, y], [x, y + half - 1], [x - half + 1, y]]);
            if (random() < 0.3) line(context, alpha("#ffffff", 0.05), strokes.hair, [[x - 34, y + between(random, -14, 14)], [x - 8, y + between(random, -24, 24)], [x + 34, y + between(random, -14, 14)]]);
        }
    }
    // Brass Round The Hall, A Star Where Gems Come In
    context.strokeStyle = alpha(terrain.gold, 0.5);
    for (const [inset, width] of [[96, 3], [108, 1.5]]) {
        context.lineWidth = width;
        context.strokeRect(inset, inset + 16, boardWidth - inset * 2, boardHeight - inset * 2 + 4);
    }
    context.globalAlpha = 0.6;
    disc(context, terrain.shade, middle.x, middle.y, middle.width + 44, middle.height + 44);
    for (const [grown, width] of [[44, 3], [32, 1.5]]) {
        context.lineWidth = width;
        context.strokeStyle = terrain.gold;
        context.beginPath();
        context.ellipse(middle.x, middle.y, middle.width + grown, middle.height + grown, 0, 0, Math.PI * 2);
        context.stroke();
    }
    for (let ray = 0; ray < 24; ray++) {
        const at = (turn: number, reach: number): Spot => [middle.x + Math.cos(((ray + turn) * Math.PI) / 12) * middle.width * reach, middle.y + Math.sin(((ray + turn) * Math.PI) / 12) * middle.height * reach];
        const reach = ray % 2 ? 0.72 : 0.96;
        shape(context, terrain.cliff, [at(0, reach), at(-0.5, 0.3), at(0, 0.2)]);
        shape(context, terrain.snow, [at(0, reach), at(0.5, 0.3), at(0, 0.2)]);
    }
    disc(context, terrain.cliff, middle.x, middle.y, 112, 64);
    disc(context, terrain.shade, middle.x, middle.y, 96, 55);
    context.globalAlpha = 1;
    // The Wall, Its Windows And Its Paintings
    block(context, terrain.wall, 0, 0, boardWidth, 92, 0);
    block(context, "rgba(24, 26, 40, 0.55)", 0, 0, boardWidth, 92, 0);
    block(context, terrain.bank, 0, 82, boardWidth, 10, 0);
    block(context, terrain.shadow, 0, 92, boardWidth, 18, 0);
    for (const x of windows) paintWindow(context, x);
    for (const [index, x] of [425, 1495, 660, 800, 960, 1120, 1260, 120, 1790].entries()) paintPicture(context, x, index % 3);
    for (const [x, y] of alarms) {
        block(context, terrain.drift, x - 9, y + 4, 18, 7, 2);
        disc(context, terrain.tile, x, y, 8);
    }
    // Statues And Glass Cases Stand Along Both Sides
    for (const side of [0, 1]) {
        const x = side ? boardWidth - 46 : 46;
        paintBust(context, x, 250);
        paintCase(context, x, 440, side === 0);
        paintVase(context, x, 760);
        paintBust(context, x, 930);
    }
    // Velvet Ropes Along The Front
    for (let post = 0; post <= 12; post++) {
        const x = post * 160;
        if (post < 12) line(context, terrain.tile, 6, [[x, 1030], [x + 80, 1066], [x + 160, 1030]]);
        disc(context, terrain.shadow, x + 4, 1066, 13, 5);
        block(context, terrain.gold, x - 3, 1024, 6, 42, 2);
        disc(context, terrain.gold, x, 1022, 6);
    }
    context.fillStyle = "rgba(10, 14, 32, 0.26)";
    context.fillRect(0, 0, boardWidth, boardHeight);
    for (const x of windows) paintMoonlight(context, x);
    for (const x of windows) drawGlow(context, x, 40, 90, colours.accent);
    vignette(context, 0.4);
};

// A Round Woven Mat In Its Player's Colour
const paintMat = (context: Paint, slot: number, pad: Point) => {
    const { colour } = lookOf(slot);
    drawShadowOf(context, depths.slight, () => context.arc(pad.x, pad.y, padRadius, 0, Math.PI * 2));
    disc(context, colours.chrome, pad.x, pad.y, padRadius);
    for (const [share, strength] of [[1, 0.34], [0.82, 0.2], [0.64, 0.34], [0.46, 0.2]]) {
        disc(context, colours.chrome, pad.x, pad.y, padRadius * share);
        disc(context, alpha(colour, strength), pad.x, pad.y, padRadius * share);
    }
    // Stitches Between The Woven Rings
    context.strokeStyle = alpha(colour, 0.5);
    context.lineWidth = strokes.hair;
    context.lineCap = "round";
    context.beginPath();
    for (let stitch = 0; stitch < 40; stitch++) {
        const angle = (stitch * Math.PI) / 20;
        const reach = padRadius * (stitch % 2 ? 0.87 : 0.69);
        context.moveTo(pad.x + Math.cos(angle) * reach, pad.y + Math.sin(angle) * reach);
        context.lineTo(pad.x + Math.cos(angle + 0.05) * (reach + 6), pad.y + Math.sin(angle + 0.05) * (reach + 6));
    }
    context.stroke();
    drawZone(context, pad.x, pad.y, padRadius, colour, alpha(colour, 0));
    drawMarker(context, slot, pad.x, pad.y, markers.card, alphas.soft);
};

// Dust Hangs In The Moonlight
const drawMotes = (context: Paint, now: number) => {
    context.fillStyle = alpha(colours.accent, 0.4);
    context.beginPath();
    for (let mote = 0; mote < 28; mote++) {
        const drift = now / 9000 + mote * 0.31;
        const share = drift % 1;
        const x = windows[mote % windows.length] + 60 + share * 190 + Math.sin(drift * 9) * 26;
        const y = 150 + ((mote * 67) % 320) + Math.cos(drift * 7) * 18;
        const size = 2 * Math.sin(share * Math.PI);
        context.moveTo(x + size, y);
        context.arc(x, y, size, 0, Math.PI * 2);
    }
    context.fill();
};

// The Hall's One Spotlight Follows The Gem Wherever It Goes
const drawSpotlight = (context: Paint, x: number, y: number) => {
    const light = context.createRadialGradient(x, y, 10, x, y, 104);
    light.addColorStop(0, alpha(terrain.cap, 0.5));
    light.addColorStop(0.86, alpha(terrain.cap, 0.16));
    light.addColorStop(1, alpha(terrain.cap, 0));
    context.fillStyle = light;
    context.fillRect(x - 104, y - 104, 208, 208);
};

export default {
    id: "gemHeist",
    title: "Gem Heist",
    rule: "Carry the gem to your pad, right click dashes to steal it",
    blurb: "Carry the gem home, steal it back",
    track: "sneak",
    mouse: "run",
    level: true,

    // The First Gem Waits In The Middle, Shown At Go
    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        endsAt: goAt + length,
        starts: Object.fromEntries(Object.entries(spots).map(([slot, spot]) => [slot, { x: spot.x, y: Math.min(spot.y, lowestPad) }])),
        gem: { x: middle.x, y: middle.y, born: goAt, carrier: null, since: goAt },
        respawnAt: Infinity,
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        steals: Object.fromEntries(slots.map((slot) => [slot, 0])),
        deliveries: [],
        knocked: {},
        pauses: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        // A Second After A Delivery, Announced Ahead, Never After The End
        if (!game.gem && now >= game.respawnAt - spawnLead) {
            const born = Math.round(Math.max(game.respawnAt, now));
            game.respawnAt = Infinity;
            if (born < game.endsAt) spawn(game, positions, born);
        }
        const gem = game.gem;
        // A Carrier Gone Or Away Drops It Where They Last Were
        if (gem?.carrier != null && (!game.slots.includes(gem.carrier) || game.away?.has(gem.carrier) || !positions[gem.carrier])) gem.carrier = null;
        // A Dash Into The Carrier Steals It, Once They Held It Half A Second
        for (const { by, victim } of bump(game.slots, positions, game.pauses, now, effects)) {
            game.knocked[victim] = now + shoveStun;
            if (gem?.carrier !== victim || now < gem.since + protectFor) continue;
            carry(gem, by, now);
            game.steals[by] += 1;
            // The Shove Already Sounded, The Thief Hears The Gem
            effects.push({ kind: "sound", name: "coin", slot: by }, { kind: "sound", name: "drop", slot: victim });
        }
        if (gem && gem.carrier === null && now >= gem.born) {
            const taker = takerOf(game, gem, positions);
            if (taker !== null) {
                carry(gem, taker, now);
                effects.push({ kind: "sound", name: "coin", slot: taker });
            }
        }
        if (gem?.carrier != null) {
            const at = positions[gem.carrier]!;
            Object.assign(gem, { x: Math.round(at.x), y: Math.round(at.y) });
            // Home: The Carrier's Centre Inside Their Own Pad
            const pad = game.starts[gem.carrier];
            if (pad && Math.hypot(at.x - pad.x, at.y - pad.y) <= padRadius) {
                game.points[gem.carrier] += 1;
                game.deliveries.push({ slot: gem.carrier, x: pad.x, y: pad.y, at: Math.round(now) });
                effects.push({ kind: "sound", name: "bank" });
                game.gem = null;
                game.respawnAt = now + respawnAfter;
            }
        }
        if (game.deliveries.length) game.deliveries = game.deliveries.filter((delivery) => now < delivery.at + popFor);
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        gem: game.gem && { ...game.gem },
        points: game.points,
        deliveries: game.deliveries,
    }),

    // Stars Circle A Rival Knocked Off Balance By A Dash
    marks: (game, now) => Object.fromEntries(game.slots.filter((slot) => now < (game.knocked[slot] ?? 0)).map((slot) => [slot, { knocked: true }])),

    // The Carrier Alone Runs Slower, The Host Checks The Same
    control: (view, slot) => (view.gem?.carrier === slot ? { mode: "run", at: view.starts[slot], speed: carrySpeed } : { mode: "run", at: view.starts[slot] }),

    // Fetches Loose Gem After A Pause, Dashes At Near Carrier
    bot: (view, page) => {
        const gem = view.gem;
        if (!gem || page.now < gem.born + 250 + page.luck(`late ${gem.born}`) * 450) return null;
        if (gem.carrier === page.slot) return view.starts[page.slot];
        if (gem.carrier === null) return page.luck(`want ${gem.born}`) < 0.75 ? { x: gem.x + (page.luck(`x ${gem.born}`) - 0.5) * 30, y: gem.y } : null;
        const carrier = page.positions[gem.carrier];
        if (!carrier || page.luck(`chase ${gem.since}`) < 0.5) return null;
        const near = Math.hypot(carrier.x - page.at.x, carrier.y - page.at.y) < 170;
        return { x: carrier.x, y: carrier.y, dash: near && page.now > gem.since + protectFor && page.luck(`dash ${Math.floor(page.now / 400)}`) < 0.6 };
    },

    draw: (context, view, page) => {
        const pads = Object.entries(view.starts).map(([key, pad]) => ({ slot: Number(key), pad }));
        drawLayer(context, "gemHeist", pads.map(({ slot, pad }) => `${pad.x} ${pad.y} ${lookOf(slot).colour} ${lookOf(slot).shape}`).join(), (layer) => {
            paintMuseum(layer);
            for (const { slot, pad } of pads) paintMat(layer, slot, pad);
        });
        drawMotes(context, page.now);
        const gem = view.gem;
        const home = gem?.carrier == null ? undefined : view.starts[gem.carrier];
        if (gem && home) {
            // The Alarm Blinks, The Carrier's Mat Calls
            const pulse = 0.5 + 0.5 * Math.sin((page.now - gem.since) / 160);
            context.globalAlpha = pulse;
            for (const [x, y] of alarms) {
                disc(context, colours.danger, x, y, 8);
                drawGlow(context, x, y, 110, colours.danger);
            }
            context.globalAlpha = 0.5 + pulse / 2;
            drawGlow(context, home.x, home.y, padRadius * 1.8, lookOf(gem.carrier!).colour);
            context.globalAlpha = 1;
        }
        if (gem && page.now >= gem.born) {
            const carrier = gem.carrier === null ? null : page.positions?.[gem.carrier];
            if (gem.carrier === null || !carrier) {
                context.globalAlpha = ease((page.now - gem.born) / fadeFor);
                drawSpotlight(context, gem.x, gem.y);
                drawGlow(context, gem.x, gem.y, 70, colours.warning);
                drawGem(context, gem.x, gem.y, gemRadius);
            } else {
                drawSpotlight(context, carrier.x, carrier.y);
                // A Fresh Carrier's Shield, Fading Out
                const safe = gem.since + protectFor - page.now;
                if (safe > 0) {
                    context.globalAlpha = Math.min(ease((page.now - gem.since) / fadeFor), ease(safe / fadeFor));
                    drawShield(context, carrier.x, carrier.y, runnerRadius + ringGap);
                    context.globalAlpha = 1;
                }
                drawGlow(context, carrier.x, carrier.y - carryAbove, 60, colours.warning);
                drawGem(context, carrier.x, carrier.y - carryAbove, gemRadius);
            }
            // Its Facets Flash In Turn
            const [x, y] = carrier ? [carrier.x, carrier.y - carryAbove] : [gem.x, gem.y];
            for (const [turn, sparkX, sparkY] of [[0, -14, -12], [2.1, 15, -8], [4.2, 3, 14]]) glint(context, "#ffffff", x + sparkX, y + sparkY, 11 * Math.max(0, Math.sin(page.now / 330 + turn)) ** 3);
            context.globalAlpha = 1;
        }
        // Deliveries Burst Into +1 In The Carrier's Colour
        for (const delivery of view.deliveries) {
            const share = (page.now - delivery.at) / popFor;
            for (let spark = 0; spark < 12 && share >= 0 && share < 1; spark++) {
                const reach = padRadius * (0.4 + ease(share) * 0.9);
                glint(context, alpha(spark % 2 ? colours.warning : lookOf(delivery.slot).colour, 1 - share), delivery.x + Math.cos(spark * 0.524) * reach, delivery.y + Math.sin(spark * 0.524) * reach, 14 * (1 - share * 0.6));
            }
            drawPop(context, "+1", delivery.x, delivery.y - padRadius, page.now - delivery.at, lookOf(delivery.slot).colour);
        }
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => countText(game.points[slot], "Gem"),

    award: (game) => ({
        title: "Master Thief",
        lines: ["Stole it right out of their hands", "The gem was never safe"],
        lowest: false,
        entries: game.slots.filter((slot) => game.steals[slot] > 0).map((slot) => ({ slot, value: game.steals[slot], text: countText(game.steals[slot], "Steal") })),
    }),
} satisfies MiniGame<GemHeistGame, GemHeistView>;

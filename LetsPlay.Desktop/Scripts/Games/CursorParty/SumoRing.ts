import type { Effect, Marks, MiniGame, MiniGameState, Point } from "../Contract.ts";
import { between, seeded } from "../Random.ts";
import { bump, runnerRadius, shoveStun } from "../Runner.ts";
import { block, disc, dust, type Paint, vignette } from "../Scenery.ts";
import { alpha, alphas, boardHeight, boardWidth, colours, countFrom, countText, depths, drawBetweenRounds, drawGlow, drawLayer, drawShadows, ease, fadeFor, revealFor, strokes, terrain } from "../Theme.ts";

// A Number For Each Slot
type BySlot = { [slot: number]: number };

// Who Last Touched A Runner, And When
interface Touch {
    by: number;
    at: number;
}

export interface SumoRingGame extends MiniGameState {
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;

    // The Ring's Size When The Last Round Ended
    shrunkTo: number;
    starts: { [slot: number]: Point };
    out: { [slot: number]: number | undefined };
    knocked: { [slot: number]: number | undefined };
    touched: { [slot: number]: Touch | undefined };
    pauses: { [pair: string]: number | undefined };
    points: BySlot;
    knockouts: BySlot;
}

export interface SumoRingView {
    endsAt: number;
    round: number;
    goAt: number;
    endedAt: number | null;
    winner: number | null;
    shrunkTo: number;
    starts: { [slot: number]: Point };
    out: { [slot: number]: number | undefined };
    points: BySlot;
}

export const rounds = 3;
export const roundFor = 25000;
export const middle: Point = { x: boardWidth / 2, y: boardHeight / 2 };
export const largest = 420;
export const smallest = 180;

// Starts Sit Evenly Round The Ring At This Share
export const startShare = 0.7;

// A Touch This Recent Earns The Knockout
export const creditFor = 1000;
// A Dash Shoves 300 Px, The Middle Holds Early On
export const sumoShove = 1200;
const glowReach = 160;

// The Result Shows, Then A Count Like The Party's
export const showFor = revealFor;
export const breakFor = showFor + countFrom * 1000;

const startsOf = (slots: readonly number[]) =>
    Object.fromEntries(
        slots.map((slot, place) => {
            const angle = Math.PI + (place * Math.PI * 2) / slots.length;
            return [slot, { x: Math.round(middle.x + Math.cos(angle) * largest * startShare), y: Math.round(middle.y + Math.sin(angle) * largest * startShare) }];
        }),
    );

// The Ring At Any Moment, Every Page Alike
export const radiusAt = (ring: Pick<SumoRingView, "goAt" | "endedAt" | "shrunkTo">, time: number) => {
    // Before Go It Grows Back From Where It Ended
    if (time < ring.goAt) return ring.shrunkTo + (largest - ring.shrunkTo) * ease((time - ring.goAt + countFrom * 1000) / fadeFor);
    const played = Math.min(Math.min(time, ring.endedAt ?? time) - ring.goAt, roundFor);
    return largest - ((largest - smallest) * played) / roundFor;
};

const endRound = (game: SumoRingGame, left: number[], now: number, effects: Effect[]) => {
    game.endedAt = now;
    game.winner = left.length === 1 ? left[0] : null;
    effects.push({ kind: "sound", name: "finish" });
    if (game.round === rounds) return;
    // The Next Count, Heard Together On Every Page
    const next = now + breakFor;
    for (let count = countFrom; count > 0; count--) effects.push({ kind: "sound", name: "count", at: next - count * 1000 });
    effects.push({ kind: "sound", name: "go", at: next });
};

const nextRound = (game: SumoRingGame, effects: Effect[]) => {
    Object.assign(game, { round: game.round + 1, shrunkTo: radiusAt(game, game.endedAt!), goAt: game.endedAt! + breakFor, endedAt: null, winner: null, out: {}, knocked: {}, touched: {} });
    // Back On Their Spots, Frozen Until Go
    for (const slot of game.slots) effects.push({ slot, kind: "snap", x: game.starts[slot].x, y: game.starts[slot].y });
    effects.push({ kind: "note", text: `Started Round ${game.round}` });
};

// The Clay Platform Under The Ring
const platform = { x: middle.x - 462, y: middle.y - 462, width: 924, height: 924, radius: 26 };

// A Paper Lantern, Swinging A Little On Its Cord
const lanterns: [x: number, y: number, size: number][] = [[66, 150, 1.1], [182, 138, 0.9], [298, 150, 1], [414, 138, 0.9], [1506, 138, 0.9], [1622, 150, 1], [1738, 138, 0.9], [1854, 150, 1.1]];
const drawLantern = (context: Paint, x: number, y: number, size: number, now: number) => {
    const swing = Math.sin(now / 1500 + x) * 0.05;
    context.save();
    context.translate(x, y - 70 * size);
    context.rotate(swing);
    context.scale(size, size);
    block(context, colours.chrome, -1, -60, 2, 104, 0);
    disc(context, terrain.tile, 0, 70, 25, 29);
    disc(context, alpha(colours.warning, 0.55), -3, 70, 18, 25);
    disc(context, alpha(terrain.cap, 0.3), -6, 66, 9, 15);
    context.strokeStyle = alpha(colours.chrome, 0.3);
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (const rib of [-18, -9, 0, 9, 18]) {
        const half = 25 * Math.sqrt(1 - (rib / 29) ** 2);
        context.moveTo(-half, 70 + rib);
        context.quadraticCurveTo(0, 74 + rib, half, 70 + rib);
    }
    context.stroke();
    block(context, colours.chrome, -11, 38, 22, 6);
    block(context, colours.chrome, -11, 96, 22, 6);
    block(context, terrain.gold, -2, 102, 4, 12, 0);
    context.restore();
};

// Who Sits Where, Five Deep On Both Sides
const benches = [{ left: 0, facing: 1 }, { left: 1590, facing: -1 }];
const guests = (() => {
    const random = seeded(37);
    return benches.flatMap(({ left, facing }) =>
        Array.from({ length: 75 }, (_, seat) => {
            const [row, place] = [Math.floor(seat / 5), seat % 5];
            return { x: left + 38 + place * 62 + between(random, -4, 4), y: 240 + row * 58 + (place % 2) * 26 + between(random, -4, 4), facing, front: place === (facing > 0 ? 4 : 0), chance: random(), here: random() < 0.9 };
        }),
    ).filter((guest) => guest.here);
})();

// Someone Kneeling On A Cushion, Turned To The Ring
const robes = [terrain.slate, terrain.floor, terrain.cliff, terrain.timber, terrain.ruin, terrain.thicket];
const paintGuest = (context: Paint, x: number, y: number, facing: number, chance: number) => {
    block(context, terrain.shadow, x - 22, y - 12, 48, 44, 10);
    block(context, chance < 0.5 ? terrain.tile : terrain.lane, x - 23, y - 16, 46, 42, 9);
    const robe = robes[Math.floor(chance * 97) % robes.length];
    disc(context, robe, x - facing * 4, y + 6, 15, 18);
    disc(context, terrain.shadow, x - facing * 9, y + 8, 9, 15);
    disc(context, robe, x + facing * 9, y + 8, 9, 13);
    disc(context, terrain.thatch, x + facing * 3, y - 5, 10.5);
    disc(context, terrain.timber, x - facing * 1, y - 7, 10.5, 10);
    if (chance > 0.7) disc(context, terrain.timber, x - facing * 4, y - 17, 5);
};

// The Hall, Its Guests And The Clay, Painted Once
const paintDojo = (context: Paint) => {
    const random = seeded(31);
    // Tatami, Two Mats To A Square, Turned In Turns
    const side = 184;
    for (let row = -1; row < 7; row++) {
        for (let column = 0; column < 11; column++) {
            const [left, top, flat] = [column * side - 52, row * side - 12, (row + column) % 2 === 0];
            for (const half of [0, side / 2]) {
                const [x, y, width, height] = flat ? [left, top + half, side, side / 2] : [left + half, top, side / 2, side];
                block(context, terrain.lichen, x, y, width, height, 0);
                block(context, alpha(random() < 0.5 ? terrain.sand : terrain.floor, 0.28), x, y, width, height, 0);
                context.strokeStyle = alpha(terrain.floor, 0.5);
                context.lineWidth = 1;
                context.beginPath();
                for (let straw = 5; straw < side / 2; straw += 6) {
                    context.moveTo(flat ? x : x + straw, flat ? y + straw : y);
                    context.lineTo(flat ? x + width : x + straw, flat ? y + straw : y + height);
                }
                context.stroke();
                context.fillStyle = alpha(terrain.thicket, 0.8);
                for (const end of [0, side / 2 - 6]) context.fillRect(flat ? x : x + end, flat ? y + end : y, flat ? width : 6, flat ? 6 : height);
            }
        }
    }
    context.fillStyle = "rgba(0, 0, 0, 0.34)";
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Paper Screens Along The Back, A Little Light Behind Them
    block(context, terrain.timber, 0, 0, boardWidth, 88, 0);
    for (let screen = 0; screen < 16; screen++) {
        const left = screen * 120 + 6;
        block(context, alpha(terrain.sail, 0.34), left, 0, 108, 70, 0);
        context.fillStyle = terrain.timber;
        for (const bar of [26, 53, 80]) context.fillRect(left + bar, 0, 3, 70);
        for (const bar of [22, 46]) context.fillRect(left, bar, 108, 3);
    }
    block(context, terrain.trunk, 0, 70, boardWidth, 7, 0);
    block(context, terrain.shadow, 0, 88, boardWidth, 12, 0);
    // Benches Full Of People On Both Sides
    for (const { left, facing } of benches) {
        block(context, "rgba(0, 0, 0, 0.36)", left, 200, 330, boardHeight, 0);
        for (let step = 0; step < 3; step++) block(context, alpha(terrain.trunk, 0.3), facing > 0 ? left : left + step * 110, 200, 330 - step * 110, boardHeight, 0);
        block(context, terrain.timber, facing > 0 ? left + 324 : left, 200, 6, boardHeight, 0);
        for (const guest of guests) if (guest.facing === facing) paintGuest(context, guest.x, guest.y, facing, guest.chance);
        // Darker Row By Row Away From The Clay
        const dim = context.createLinearGradient(left, 0, left + 330, 0);
        dim.addColorStop(facing > 0 ? 0 : 1, "rgba(0, 0, 0, 0.66)");
        dim.addColorStop(facing > 0 ? 1 : 0, "rgba(0, 0, 0, 0.36)");
        context.fillStyle = dim;
        context.fillRect(left, 200, 330, boardHeight);
    }
    // The Clay, Raised On Its Sides
    drawShadows(context, [platform], depths.panel);
    block(context, terrain.timber, platform.x, platform.y + 10, platform.width, platform.height + 6, platform.radius);
    block(context, terrain.trunk, platform.x, platform.y, platform.width, platform.height, platform.radius);
    block(context, alpha(terrain.timber, 0.55), platform.x + 8, platform.y + 8, platform.width - 16, platform.height - 16, platform.radius - 8);
    context.save();
    context.beginPath();
    context.roundRect(platform.x, platform.y, platform.width, platform.height, platform.radius);
    context.clip();
    for (let patch = 0; patch < 40; patch++) disc(context, alpha(random() < 0.5 ? terrain.sand : terrain.timber, 0.12), between(random, 500, 1420), between(random, 80, 1000), between(random, 40, 140), between(random, 20, 60), random() * 3);
    // The Broom's Round Strokes
    context.strokeStyle = alpha(terrain.sand, 0.22);
    context.lineWidth = strokes.hair;
    for (let stroke = 0; stroke < 130; stroke++) {
        const [radius, from] = [between(random, 70, 440), random() * Math.PI * 2];
        context.beginPath();
        context.arc(middle.x, middle.y, radius, from, from + between(random, 0.15, 0.6));
        context.stroke();
    }
    const light = context.createRadialGradient(middle.x, middle.y - 40, 40, middle.x, middle.y, 470);
    light.addColorStop(0, alpha(terrain.sail, 0.2));
    light.addColorStop(1, alpha(terrain.sail, 0));
    context.fillStyle = light;
    context.fillRect(platform.x, platform.y, platform.width, platform.height);
    context.restore();
    for (const mark of [-44, 36]) block(context, alpha(terrain.sail, 0.4), middle.x + mark, middle.y - 46, 8, 92);
    // A Tassel Hangs Over Each Corner, One For Each Season
    for (const [x, y, colour] of [[540, 122, terrain.pine], [1380, 122, terrain.tile], [1380, 950, terrain.capShade], [540, 950, terrain.shade]] as const) {
        disc(context, terrain.shadow, x + 10, y + 16, 15, 9);
        for (const strand of [-9, -3, 3, 9]) block(context, colour, x + strand - 3, y - 14, 5, 36, 2);
        disc(context, colour, x, y - 14, 13, 11);
        disc(context, terrain.gold, x, y - 19, 8, 4);
    }
    // A Great Drum And The Water Pails Beside The Clay
    for (const [x, y] of [[412, 540], [1508, 540]]) {
        block(context, terrain.shadow, x - 40, y - 34, 88, 84, 10);
        for (const foot of [-38, 26]) block(context, terrain.timber, x - 42, y + foot, 84, 12, 3);
        disc(context, terrain.tile, x, y, 37);
        disc(context, terrain.timber, x, y, 33);
        disc(context, terrain.thatch, x, y, 29);
        disc(context, alpha(terrain.timber, 0.5), x, y, 12);
        for (let stud = 0; stud < 18; stud++) disc(context, terrain.gold, x + Math.cos((stud * Math.PI) / 9) * 35, y + Math.sin((stud * Math.PI) / 9) * 35, 1.8);
    }
    for (const [x, y] of [[392, 884], [436, 910], [1484, 910], [1528, 884]]) {
        disc(context, terrain.shadow, x + 4, y + 6, 20, 19);
        disc(context, terrain.plank, x, y, 19);
        disc(context, terrain.timber, x, y, 16);
        disc(context, terrain.water, x, y, 14);
        block(context, terrain.trunk, x - 19, y - 2.5, 38, 5, 2);
    }
    for (const [x, y, size] of lanterns) drawGlow(context, x, y, 150 * size, colours.warning);
    vignette(context, 0.42);
};

// The Front Row Cheers Once Someone Goes Out
const cheerFor = 900;
const drawCheer = (context: Paint, age: number) => {
    if (age < 0 || age >= cheerFor) return;
    context.lineCap = "round";
    context.lineWidth = strokes.ring;
    context.strokeStyle = alpha(terrain.thatch, alphas.soft * (1 - age / cheerFor));
    context.beginPath();
    for (const { x, y, facing, front, chance } of guests) {
        if (!front) continue;
        const raised = 8 + 8 * Math.abs(Math.sin(age / 110 + chance * 9));
        for (const side of [-1, 1]) {
            context.moveTo(x + facing * 4, y + side * 10);
            context.lineTo(x + facing * (4 + raised), y + side * 17);
        }
    }
    context.stroke();
};

// Straw Bales End To End, Their Middle Exactly The Edge
const bales = 44;
const ropeWidth = 13;
const drawRope = (context: Paint, radius: number) => {
    const turn = (Math.PI * 2 * radius) / bales;
    context.lineCap = "butt";
    for (const [width, colour, lift] of [[20, terrain.shadow, 5], [16, terrain.trunk, 0], [ropeWidth, terrain.gold, 0], [ropeWidth, alpha(terrain.sail, 0.55), 0]] as const) {
        context.lineWidth = width;
        context.strokeStyle = colour;
        context.beginPath();
        context.arc(middle.x, middle.y + lift, radius, 0, Math.PI * 2);
        context.stroke();
    }
    // Bindings Between Bales, Then Light Along The Straw
    context.lineWidth = 16;
    context.strokeStyle = terrain.trunk;
    context.setLineDash([3, turn - 3]);
    context.beginPath();
    context.arc(middle.x, middle.y, radius, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([turn * 0.6, turn * 0.4]);
    context.lineDashOffset = -turn * 0.2;
    context.lineWidth = strokes.hair;
    context.strokeStyle = alpha(terrain.cap, alphas.soft);
    context.beginPath();
    context.arc(middle.x, middle.y, radius + 3, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    context.lineDashOffset = 0;
};

// Cushions Fly From The Crowd Once A Round Is Won
const drawCushions = (context: Paint, view: SumoRingView, now: number) => {
    const since = view.endedAt === null ? -1 : now - view.endedAt;
    if (since < 0 || view.winner === null) return;
    const random = seeded(view.round * 97);
    context.globalAlpha = 1 - ease((since - showFor) / fadeFor);
    for (let cushion = 0; cushion < 14; cushion++) {
        const side = cushion % 2 ? 1 : -1;
        const [height, angle, reach, late] = [between(random, 300, 900), between(random, -1.2, 1.2), between(random, 470, 600), between(random, 0, 450)];
        const share = Math.min(1, Math.max(0, (since - late) / 750));
        if (!share) continue;
        const to = { x: middle.x + side * Math.cos(angle) * reach, y: middle.y + Math.sin(angle) * reach * 0.8 };
        const from = { x: middle.x + side * 760, y: height };
        const [x, y] = [from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share];
        disc(context, terrain.shadow, x + 4, y + 8, 20, 16);
        context.save();
        context.translate(x, y - Math.sin(share * Math.PI) * 130);
        context.rotate(cushion + share * 5);
        block(context, cushion % 3 ? terrain.tile : terrain.slate, -19, -19, 38, 38, 10);
        disc(context, terrain.gold, 0, 0, 3);
        context.restore();
    }
    context.globalAlpha = 1;
};

export default {
    id: "sumoRing",
    title: "Sumo Ring",
    rule: "Stay in the ring, right click dashes to shove rivals out",
    blurb: "Shove rivals out of the ring",
    track: "jungle",
    mouse: "run",
    level: true,

    start: (slots, random, goAt) => ({
        slots,
        round: 1,
        goAt,
        endedAt: null,
        winner: null,
        shrunkTo: largest,
        starts: startsOf(slots),
        out: {},
        knocked: {},
        touched: {},
        pauses: {},
        points: Object.fromEntries(slots.map((slot) => [slot, 0])),
        knockouts: Object.fromEntries(slots.map((slot) => [slot, 0])),
    }),

    tick: (game, now, positions, lags, effects) => {
        if (game.endedAt !== null) {
            // The Next Round's Count Starts After The Result
            if (game.round < rounds && now >= game.endedAt + showFor) nextRound(game, effects);
            return;
        }
        if (now < game.goAt) return;
        // Away Players Are Out At Once, Outlasting Them Earns Nothing
        for (const slot of game.slots) if (game.away?.has(slot)) game.out[slot] ??= Math.round(now);
        const placed = game.slots.filter((slot) => game.out[slot] === undefined && positions[slot]);
        // Every Touch Counts Toward A Knockout, Ghosts Touch Nothing
        for (const [index, first] of placed.entries()) {
            for (const second of placed.slice(index + 1)) {
                if (Math.hypot(positions[first]!.x - positions[second]!.x, positions[first]!.y - positions[second]!.y) >= runnerRadius * 2) continue;
                game.touched[first] = { by: second, at: now };
                game.touched[second] = { by: first, at: now };
            }
        }
        for (const { victim } of bump(placed, positions, game.pauses, now, effects, sumoShove)) game.knocked[victim] = now + shoveStun;
        // Past The Edge Is Out, The Last Toucher Credited
        const radius = radiusAt(game, now);
        const fallen = placed.filter((slot) => Math.hypot(positions[slot]!.x - middle.x, positions[slot]!.y - middle.y) > radius);
        for (const slot of fallen) {
            game.out[slot] = Math.round(now);
            const touch = game.touched[slot];
            if (touch && now - touch.at <= creditFor) game.knockouts[touch.by] += 1;
        }
        if (fallen.length) effects.push({ kind: "sound", name: "out" });
        // Everyone Still In Outlasted Each Rival Who Fell
        const left = game.slots.filter((slot) => game.out[slot] === undefined);
        for (const slot of left) game.points[slot] += fallen.length;
        if (left.length <= 1 || now >= game.goAt + roundFor) endRound(game, left, now, effects);
    },

    view: (game, now) => ({
        endsAt: game.endedAt !== null ? game.endedAt + (game.round < rounds ? breakFor : showFor) : now < game.goAt ? game.goAt : game.goAt + roundFor,
        round: game.round,
        goAt: game.goAt,
        endedAt: game.endedAt,
        winner: game.winner,
        shrunkTo: game.shrunkTo,
        starts: game.starts,
        out: game.out,
        points: game.points,
    }),

    // Ghosts Once Out, Stars While Knocked By A Dash
    marks: (game, now) => {
        const marks: Marks = {};
        for (const slot of game.slots) {
            if (game.out[slot] !== undefined) marks[slot] = { ghost: true };
            else if (now < (game.knocked[slot] ?? 0)) marks[slot] = { knocked: true };
        }
        return marks;
    },

    // Still Before Go And Once The Round Ends
    control: (view, slot, now) => ({ mode: "run", at: view.starts[slot], frozen: now < view.goAt || view.endedAt !== null }),

    // Holds Middle, Hunts Rivals From Inside, Dashes To Shove
    bot: (view, { slot, now, at, positions, luck }) => {
        if (now < view.goAt + 400 + luck(`start ${view.round}`) * 500 || view.endedAt !== null || view.out[slot] !== undefined) return null;
        const radius = radiusAt(view, now);
        const fromMiddle = (spot: Point) => Math.hypot(spot.x - middle.x, spot.y - middle.y);
        if (fromMiddle(at) > radius - 70 - luck(`edge ${Math.floor(now / 500)}`) * 40) return middle;
        const rivals = Object.entries(positions).flatMap(([key, spot]) => (spot && Number(key) !== slot && view.out[Number(key)] === undefined ? [spot] : []));
        const rival = rivals.reduce<Point | null>((nearest, spot) => (!nearest || Math.hypot(spot.x - at.x, spot.y - at.y) < Math.hypot(nearest.x - at.x, nearest.y - at.y) ? spot : nearest), null);
        if (!rival || luck(`hunt ${view.round} ${Math.floor(now / 2000)}`) < 0.25) return null;
        // Inside Of Them First, Then Straight Out
        if (fromMiddle(at) > fromMiddle(rival) - 30) return { x: middle.x + (rival.x - middle.x) * 0.6, y: middle.y + (rival.y - middle.y) * 0.6 };
        return { x: rival.x, y: rival.y, dash: Math.hypot(rival.x - at.x, rival.y - at.y) < 110 && fromMiddle(at) + 150 < radius && luck(`dash ${Math.floor(now / 300)}`) < 0.6 };
    },

    draw: (context, view, page) => {
        const radius = radiusAt(view, page.now);
        drawLayer(context, "sumoRing", "dojo", paintDojo);
        // Clay Already Given Up Lies In The Dark
        context.fillStyle = "rgba(0, 0, 0, 0.42)";
        context.beginPath();
        context.roundRect(platform.x, platform.y, platform.width, platform.height, platform.radius);
        context.moveTo(middle.x + radius, middle.y);
        context.arc(middle.x, middle.y, radius, 0, Math.PI * 2);
        context.fill("evenodd");
        drawRope(context, radius);
        // The Edge Glows Red As Your Own Runner Nears It
        const you = page.you ?? -1;
        const spot = page.positions?.[you];
        const near = spot && view.points[you] !== undefined && view.out[you] === undefined ? ease(1 - (radius - Math.hypot(spot.x - middle.x, spot.y - middle.y)) / glowReach) : 0;
        if (spot && near > 0) {
            const angle = Math.atan2(spot.y - middle.y, spot.x - middle.x);
            const edgeX = middle.x + Math.cos(angle) * radius;
            const edgeY = middle.y + Math.sin(angle) * radius;
            context.globalAlpha = near;
            drawGlow(context, edgeX, edgeY, glowReach, colours.danger);
            context.lineCap = "round";
            context.lineWidth = ropeWidth;
            context.strokeStyle = colours.danger;
            context.beginPath();
            context.arc(middle.x, middle.y, radius, angle - glowReach / radius, angle + glowReach / radius);
            context.stroke();
            context.globalAlpha = 1;
        }
        // Clay Dust Round Whoever Just Went Out
        for (const [key, out] of Object.entries(view.out)) {
            const fallen = page.positions?.[Number(key)];
            if (fallen && out !== undefined) dust(context, terrain.sand, fallen.x, fallen.y, 40, (page.now - out) / 500);
        }
        drawCheer(context, page.now - Math.max(...Object.values(view.out).map((out) => out ?? 0), -Infinity));
        for (const [x, y, size] of lanterns) drawLantern(context, x, y, size, page.now);
        drawCushions(context, view, page.now);
        drawBetweenRounds(context, view, page, rounds);
    },

    outs: (view) => Object.keys(view.out).map(Number),

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.endedAt + showFor,

    // Ranked By Rivals Outlasted Over The Three Rounds
    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] })),

    resultOf: (game, slot) => `${game.points[slot]} Outlasted`,

    award: (game) => ({
        title: "Heavyweight",
        lines: ["Out of the ring you go", "Shoved first, asked later"],
        lowest: false,
        entries: game.slots.filter((slot) => game.knockouts[slot] > 0).map((slot) => ({ slot, value: game.knockouts[slot], text: countText(game.knockouts[slot], "Knockout") })),
    }),
} satisfies MiniGame<SumoRingGame, SumoRingView>;

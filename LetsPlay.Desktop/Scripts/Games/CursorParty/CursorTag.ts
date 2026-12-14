import type { MiniGame, MiniGameState, Pillar, Point, Random } from "../Contract.ts";
import { between, seeded, shuffle, whole } from "../Random.ts";
import { runnerRadius, runnerSpeed } from "../Runner.ts";
import { block, disc, lamp, line, type Paint, pool, shadow, shape, type Spot, vignette } from "../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, drawLayer, durationText, hudHeight, strokes, terrain } from "../Theme.ts";

// Who Is It, Since When, And Who Passed It On
interface It {
    slot: number;
    since: number;
    frozenUntil: number;
    tagger: number | null;
    taggerUntil: number;
}

interface Sample extends Point {
    at: number;
}

export interface CursorTagGame extends MiniGameState {
    endsAt: number;
    random: Random;
    goAt: number;
    starts: { [slot: number]: Point };
    pillars: Pillar[];
    its: It[];
    itTime: { [slot: number]: number | undefined };
    trails: { [slot: number]: Sample[] | undefined };
    seen: { [slot: number]: Point | undefined };
}

export interface CursorTagView {
    endsAt: number;
    starts: { [slot: number]: Point };
    pillars: Pillar[];
    its: It[];
    itTime: { [slot: number]: number | undefined };
}

export const length = 60000;
export const itFactor = 1.15;

// It Speeds Up The Longer It Stays It
export const itGrowth = 0.005;
export const itGrowthCap = 0.25;
export const frozenFor = 1000;
export const noTagBackFor = 2000;
export const rewindCap = 100;
const touchDistance = runnerRadius * 2;

// Four To Seven Round Pillars, Placed Fresh Every Game
export const pillarCounts: [number, number] = [4, 7];
export const pillarRadii: [number, number] = [48, 88];

// Two Runners Fit Between Pillars And Edges, Starts Stay Clear
export const pillarGap = 110;
const spotGap = 90;

export const placePillars = (random: Random, spots: { [slot: number]: Point }) => {
    const wanted = whole(random, ...pillarCounts);
    const pillars: Pillar[] = [];
    for (let attempt = 0; attempt < 500 && pillars.length < wanted; attempt++) {
        const radius = whole(random, ...pillarRadii);
        const edge = pillarGap + radius;
        const pillar = { x: whole(random, edge, boardWidth - edge), y: whole(random, hudHeight + edge, boardHeight - hudHeight - edge), radius };
        const apartFrom = (other: Point & { radius?: number }, room: number) => Math.hypot(pillar.x - other.x, pillar.y - other.y) >= radius + (other.radius ?? 0) + room;
        if (pillars.every((other) => apartFrom(other, pillarGap)) && Object.values(spots).every((spot) => apartFrom(spot, spotGap))) pillars.push(pillar);
    }
    return pillars;
};

const newIt = (slot: number, now: number, tagger: number | null): It => ({ slot, since: now, frozenUntil: now + frozenFor, tagger, taggerUntil: now + noTagBackFor });

const isIt = (its: It[], slot: number) => its.some((it) => it.slot === slot);

export const itSpeedOf = (it: It, now: number) => runnerSpeed * (itFactor + Math.min(itGrowthCap, (itGrowth * Math.max(0, now - it.since)) / 1000));

// Time As It So Far, The Running Stint Included
export const itTimeOf = (game: Pick<CursorTagView, "endsAt" | "its" | "itTime">, slot: number, now: number) => {
    const it = game.its.find((entry) => entry.slot === slot);
    return (game.itTime[slot] ?? 0) + (it ? Math.max(0, Math.min(now, game.endsAt) - it.since) : 0);
};

// The Last Place Seen At Or Before A Moment
const positionAt = (trail: Sample[], time: number) => {
    let found = trail[0];
    for (const sample of trail) {
        if (sample.at <= time) found = sample;
    }
    return found;
};

const apart = (first: Point, second: Point) => Math.hypot(first.x - second.x, first.y - second.y);

// Summer Greens And The First Gold: Deep Shade, Leaves, Light
const crowns = [
    [terrain.canopy, terrain.frond, terrain.leaf],
    [terrain.crown, terrain.tuft, terrain.leaf],
    [terrain.moss, terrain.field, terrain.crop],
    [terrain.crown, "#8d6474", terrain.bloom],
] as const;

// A Tree From Above, Its Round Crown Exactly The Pillar
const paintCrown = (context: Paint, { x, y, radius }: Pillar, place: number) => {
    const random = seeded(Math.round(x * 3 + y));
    const [deep, leaves, light] = crowns[place % crowns.length];
    disc(context, terrain.shadow, x + radius * 0.3, y + radius * 0.36, radius * 1.02);
    disc(context, terrain.shadow, x + radius * 0.16, y + radius * 0.2, radius * 1.04);
    disc(context, deep, x, y, radius);
    context.save();
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.clip();
    // Boughs In Rings, Each Sprig Lit From The Upper Left
    for (const [reach, size, count] of [[0.8, 0.3, 13], [0.5, 0.32, 8], [0.16, 0.3, 4]]) {
        for (let bough = 0; bough < count; bough++) {
            const angle = (bough / count) * Math.PI * 2 + random() * 0.4;
            const [boughX, boughY] = [x + Math.cos(angle) * radius * reach, y + Math.sin(angle) * radius * reach];
            const lit = 0.5 - (Math.cos(angle) + Math.sin(angle)) * 0.35 * reach;
            disc(context, terrain.shadow, boughX + 3, boughY + 4, radius * size);
            disc(context, leaves, boughX, boughY, radius * size * 0.94);
            disc(context, alpha(light, Math.max(0.12, Math.min(1, lit))), boughX - radius * 0.05, boughY - radius * 0.06, radius * size * 0.62);
        }
    }
    for (let leaf = 0; leaf < 34; leaf++) {
        const [angle, reach] = [random() * Math.PI * 2, Math.sqrt(random()) * radius * 0.94];
        disc(context, alpha(random() < 0.5 ? light : deep, 0.8), x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, 3.4, 2, angle);
    }
    context.restore();
    context.lineWidth = strokes.hair;
    context.strokeStyle = alpha(light, 0.5);
    context.beginPath();
    context.arc(x, y, radius - 1, Math.PI * 0.9, Math.PI * 1.75);
    context.stroke();
};

const paintBench = (context: Paint, x: number, y: number, turn: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    block(context, terrain.shadow, -32, -8, 70, 28, 4);
    for (const side of [-28, 24]) block(context, colours.chrome, side, -12, 4, 26, 1);
    for (const slat of [-12, -3, 5, 13]) block(context, slat === -12 ? terrain.trunk : terrain.plank, -34, slat - 4, 68, 6.5, 2);
    context.restore();
};

const bushes = (context: Paint, seed: number, left: number, top: number, width: number, height: number, count: number) => {
    const random = seeded(seed);
    for (let bush = 0; bush < count; bush++) {
        const [x, y, size] = [left + random() * width, top + random() * height, between(random, 17, 30)];
        disc(context, terrain.shadow, x + 5, y + 7, size, size * 0.8);
        disc(context, terrain.canopy, x, y, size, size * 0.82);
        disc(context, terrain.crown, x - size * 0.16, y - size * 0.16, size * 0.72, size * 0.56);
        disc(context, alpha(terrain.frond, 0.8), x - size * 0.28, y - size * 0.28, size * 0.36, size * 0.26);
    }
};

const lamps: [x: number, y: number][] = [[336, 152], [1466, 146], [60, 560], [1868, 420], [560, 1012], [1216, 1012]];
const pond: Spot[] = [[1560, 1120], [1580, 980], [1700, 930], [1800, 860], [1980, 820], [1980, 1120]];

// The Park At Dusk, Painted Once A Game
const paintPark = (context: Paint, pillars: readonly Pillar[]) => {
    const random = seeded(47);
    context.fillStyle = terrain.grass;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // The Mower's Broad Stripes
    context.save();
    context.rotate(-0.16);
    context.fillStyle = alpha(terrain.meadow, 0.45);
    for (let stripe = -3; stripe < 16; stripe += 2) context.fillRect(-200, stripe * 92, 2400, 92);
    context.restore();
    for (let patch = 0; patch < 40; patch++) disc(context, alpha(random() < 0.5 ? terrain.tuft : terrain.canopy, 0.16), random() * boardWidth, random() * boardHeight, between(random, 60, 170), between(random, 24, 60));
    // Gravel Walks Meet In The Middle
    const walks: Spot[][] = [
        [[-20, 300], [260, 330], [620, 520], [960, 540], [1320, 560], [1620, 330], [1940, 300]],
        [[960, 540], [900, 760], [660, 900], [620, 1100]],
        [[960, 540], [1040, 330], [1010, 190], [1120, 40]],
    ];
    for (const [colour, width] of [[alpha(terrain.canopy, 0.6), 66], [terrain.ruin, 56], [terrain.slab, 48]] as const) {
        for (const walk of walks) line(context, colour, width, walk, "butt");
        disc(context, colour, 960, 540, width / 2 + 92);
    }
    for (const walk of walks) line(context, alpha(terrain.sail, 0.07), 20, walk, "butt");
    // Setts In Rings Where They Meet, Plainly Flat
    context.strokeStyle = alpha(terrain.stone, 0.75);
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (const [inner, outer, count] of [[16, 42, 10], [42, 68, 20], [68, 94, 30]]) {
        context.moveTo(960 + outer, 540);
        context.arc(960, 540, outer, 0, Math.PI * 2);
        for (let sett = 0; sett < count; sett++) {
            const angle = (sett * Math.PI * 2) / count;
            context.moveTo(960 + Math.cos(angle) * inner, 540 + Math.sin(angle) * inner);
            context.lineTo(960 + Math.cos(angle) * outer, 540 + Math.sin(angle) * outer);
        }
    }
    context.stroke();
    // A Picnic, A Sandpit And A Chalk Hopscotch
    context.save();
    context.translate(1500, 800);
    context.rotate(0.3);
    block(context, terrain.shadow, -66, -42, 140, 96, 4);
    block(context, terrain.sail, -70, -48, 140, 96, 4);
    for (let square = 0; square < 24; square++) if ((square + Math.floor(square / 6)) % 2) block(context, terrain.tile, -66 + (square % 6) * 22, -44 + Math.floor(square / 6) * 22, 22, 22, 0);
    block(context, terrain.trunk, 22, -30, 40, 28, 6);
    block(context, terrain.plank, 22, -30, 40, 10, 5);
    disc(context, terrain.cap, -30, 12, 13);
    disc(context, terrain.leaf, -30, 12, 5);
    context.restore();
    block(context, terrain.shadow, 226, 764, 190, 136, 10);
    block(context, terrain.plank, 220, 756, 190, 136, 10);
    block(context, terrain.sand, 230, 766, 170, 116, 6);
    for (const [x, y] of [[268, 800], [350, 850], [320, 792]]) disc(context, alpha(terrain.lane, 0.7), x, y, 24, 11);
    shape(context, terrain.crop, [[292, 846], [300, 818], [322, 818], [330, 846]]);
    shape(context, terrain.tile, [[364, 800], [370, 820], [386, 820], [392, 800]]);
    context.strokeStyle = alpha(terrain.sail, 0.35);
    context.lineWidth = strokes.thin;
    for (let square = 0; square < 6; square++) context.strokeRect(1150 + square * 31, 526 + (square % 2 ? -14 : 0), 28, square % 2 ? 56 : 28);
    // Flower Beds Where The Walks Bend
    for (const [bed, x, y, tone] of [[1, 560, 400, terrain.bloom], [2, 1180, 660, terrain.gold], [3, 800, 640, terrain.sail], [4, 1450, 380, terrain.tile]] as const) {
        const flowers = seeded(bed);
        disc(context, terrain.shadow, x + 4, y + 6, 62, 28);
        disc(context, terrain.timber, x, y, 60, 26);
        for (let flower = 0; flower < 34; flower++) {
            const [turn, reach] = [flowers() * Math.PI * 2, Math.sqrt(flowers())];
            const [flowerX, flowerY] = [x + Math.cos(turn) * reach * 52, y + Math.sin(turn) * reach * 20];
            disc(context, terrain.frond, flowerX + 2, flowerY + 3, 6, 4);
            disc(context, tone, flowerX, flowerY, 4);
        }
    }
    // Tufts Of Longer Grass
    context.strokeStyle = alpha(terrain.leaf, 0.32);
    context.lineWidth = strokes.hair;
    context.lineCap = "round";
    context.beginPath();
    for (let tuft = 0; tuft < 190; tuft++) {
        const [x, y] = [random() * boardWidth, between(random, 100, 1070)];
        for (const lean of [-4, 0, 4]) {
            context.moveTo(x + lean * 0.4, y);
            context.lineTo(x + lean, y - between(random, 5, 9));
        }
    }
    context.stroke();
    // The Pond, Its Shore, Lilies And Reeds
    for (const [colour, grown] of [[terrain.canopy, 1.14], [terrain.sand, 1.08], [terrain.shallows, 1], [terrain.shoal, 0.9], [terrain.water, 0.74]] as const) pool(context, colour, pond.map(([x, y]): Spot => [1860 + (x - 1860) * grown, 1060 + (y - 1060) * grown]));
    for (const [x, y, size] of [[1700, 1000, 15], [1732, 1018, 11], [1850, 930, 14], [1880, 952, 10]]) {
        disc(context, terrain.frond, x, y, size, size * 0.62);
        disc(context, terrain.shoal, x + size * 0.5, y - 2, size * 0.4, size * 0.2);
    }
    for (let reed = 0; reed < 26; reed++) {
        const x = reed < 13 ? 1560 + reed * 9 : 1800 + (reed - 13) * 9;
        const y = reed < 13 ? 1010 - reed * 5 : 862 - (reed - 13) * 2.6;
        line(context, reed % 3 ? terrain.frond : terrain.crop, 3, [[x, y], [x + between(random, -5, 5), y - between(random, 18, 34)]]);
    }
    // Dusk Settles, Coolest Away From The Last Light
    const dusk = context.createLinearGradient(0, 0, boardWidth * 0.7, boardHeight);
    dusk.addColorStop(0, "rgba(58, 40, 66, 0.3)");
    dusk.addColorStop(1, "rgba(10, 20, 46, 0.46)");
    context.fillStyle = dusk;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Hedge And Railings Along The Street
    block(context, terrain.shadow, 0, 0, boardWidth, 96, 0);
    bushes(context, 3, -10, 4, 1940, 46, 120);
    context.strokeStyle = colours.chrome;
    context.lineWidth = strokes.thin;
    context.beginPath();
    for (let rail = 10; rail < boardWidth; rail += 20) {
        context.moveTo(rail, 42);
        context.lineTo(rail, 86);
    }
    for (const bar of [50, 80]) {
        context.moveTo(0, bar);
        context.lineTo(boardWidth, bar);
    }
    context.stroke();
    for (let post = 0; post <= 8; post++) {
        block(context, terrain.crag, post * 240 - 9, 34, 18, 56, 3);
        block(context, terrain.rock, post * 240 - 12, 30, 24, 8, 2);
    }
    bushes(context, 9, -20, 640, 46, 440, 16);
    bushes(context, 12, 1890, 120, 50, 220, 9);
    bushes(context, 15, 60, 1046, 420, 50, 15);
    bushes(context, 18, 720, 1056, 400, 40, 13);
    for (const [x, y] of lamps) lamp(context, x, y, 74);
    for (const [x, y] of lamps) {
        context.save();
        context.translate(x, y);
        context.scale(1, 0.5);
        drawGlow(context, 0, 0, 170, colours.warning);
        context.restore();
    }
    for (const [x, y, turn] of [[420, 158, 0], [1380, 150, 0], [66, 660, -Math.PI / 2], [1856, 520, Math.PI / 2], [1300, 1010, Math.PI]]) paintBench(context, x, y, turn);
    // A Litter Bin By Each Walk
    for (const [x, y] of [[470, 1010], [1556, 150]]) {
        shadow(context, x, y, 13);
        block(context, terrain.shade, x - 10, y - 26, 20, 26, 3);
        block(context, terrain.cliff, x - 12, y - 30, 24, 6, 2);
    }
    vignette(context, 0.34);
    pillars.forEach((pillar, place) => paintCrown(context, pillar, place));
};

// Ducks Cross The Pond, Rings Behind Them
const drawDucks = (context: Paint, now: number) => {
    for (const [index, y] of [1030, 962].entries()) {
        const swum = now / 5200 + index * 2;
        const [x, faces] = [1790 + Math.sin(swum) * 80, Math.cos(swum) > 0 ? 1 : -1];
        for (const ring of [0, 0.5]) {
            const share = (now / 2600 + ring + index * 0.3) % 1;
            context.strokeStyle = alpha("#ffffff", 0.16 * (1 - share));
            context.lineWidth = strokes.hair;
            context.beginPath();
            context.ellipse(x - faces * share * 14, y + 4, 12 + share * 26, 5 + share * 10, 0, 0, Math.PI * 2);
            context.stroke();
        }
        disc(context, terrain.trunk, x, y, 12, 6.5);
        disc(context, terrain.thatch, x - faces * 3, y - 2, 7, 3.6);
        disc(context, terrain.pine, x + faces * 10, y - 7, 5);
        disc(context, terrain.gold, x + faces * 16, y - 6, 3.4, 1.8);
    }
};

// Leaves Fall From The Crowns, Moths Circle The Lamps
const drawDrift = (context: Paint, pillars: readonly Pillar[], now: number) => {
    for (let leaf = 0; leaf < pillars.length * 2; leaf++) {
        const from = pillars[leaf % pillars.length];
        const fallen = (now / 7000 + leaf * 0.37) % 1;
        const angle = leaf * 2.4 + Math.floor(now / 7000 + leaf * 0.37);
        const reach = from.radius * (0.8 + fallen * 1.3);
        context.globalAlpha = Math.min(1, fallen * 8, (1 - fallen) * 3) * 0.8;
        disc(context, leaf % 2 ? terrain.crop : terrain.leaf, from.x + Math.cos(angle) * reach + Math.sin(fallen * 14 + leaf) * 12, from.y + Math.sin(angle) * reach + fallen * 40, 5.5, 3, fallen * 11 + leaf);
    }
    context.globalAlpha = 0.6;
    for (const [index, [x, y]] of lamps.entries()) {
        const turn = now / 420 + index * 2;
        disc(context, terrain.sail, x + Math.cos(turn) * 15, y - 80 + Math.sin(turn * 1.7) * 11, 2, 1.6);
    }
    context.globalAlpha = 1;
};

export default {
    id: "cursorTag",
    title: "Cursor Tag",
    rule: "Touch to pass it on, right click dashes, least time as it wins",
    blurb: "Pass it on, least time wins",
    track: "chase",
    mouse: "run",

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: spots,
        pillars: placePillars(random, spots),
        its: [],
        itTime: Object.fromEntries(slots.map((slot) => [slot, 0])),
        trails: {},
        seen: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        for (const slot of game.slots) {
            if (!positions[slot]) continue;
            const trail = (game.trails[slot] ??= []);
            trail.push({ at: now, x: positions[slot].x, y: positions[slot].y });
            game.seen[slot] = { x: positions[slot].x, y: positions[slot].y };
            while (trail.length > 2 && trail[1].at <= now - rewindCap) trail.shift();
        }
        // One It, Two From 6 Players
        const wanted = game.slots.length >= 6 ? 2 : 1;
        const dropped = game.its.filter((entry) => !game.slots.includes(entry.slot) || !positions[entry.slot]);
        for (const it of dropped) game.itTime[it.slot] = itTimeOf(game, it.slot, now);
        game.its = game.its.filter((it) => game.slots.includes(it.slot) && positions[it.slot]);
        // A Dropped It Goes To The Nearest Present Runner
        for (const it of dropped) {
            const from = game.seen[it.slot];
            const nearest = game.slots.filter((slot) => positions[slot] && !isIt(game.its, slot) && slot !== it.slot).sort((first, second) => apart(positions[first]!, from ?? positions[first]!) - apart(positions[second]!, from ?? positions[second]!))[0];
            if (nearest !== undefined && from && game.its.length < wanted) game.its.push(newIt(nearest, now, null));
        }
        if (game.its.length < wanted) {
            const free = shuffle(
                game.random,
                game.slots.filter((slot) => positions[slot] && !isIt(game.its, slot)),
            );
            while (game.its.length < wanted && free.length > 1) game.its.push(newIt(free.pop()!, now, null));
        }
        // Contacts Judged With It's Lag Rewound, 100 Ms At Most
        for (const it of game.its) {
            if (now < it.frozenUntil) continue;
            const chaser = positions[it.slot]!;
            const rewound = now - Math.min(Math.max(lags[it.slot] ?? 0, 0), rewindCap);
            // The Nearest Runner In Reach Is Tagged
            const caught = game.slots
                .filter((slot) => {
                    if (!positions[slot] || isIt(game.its, slot) || (slot === it.tagger && now < it.taggerUntil)) return false;
                    return apart(chaser, positions[slot]) < touchDistance || apart(chaser, positionAt(game.trails[slot]!, rewound)) < touchDistance;
                })
                .sort((first, second) => apart(chaser, positions[first]!) - apart(chaser, positions[second]!))[0];
            if (caught === undefined) continue;
            game.itTime[it.slot] = itTimeOf(game, it.slot, now);
            Object.assign(it, newIt(caught, now, it.slot));
            effects.push({ kind: "sound", name: "tag" });
        }
    },

    view: (game) => ({ endsAt: game.endsAt, starts: game.starts, pillars: game.pillars, its: game.its, itTime: game.itTime }),

    marks: (game, now) => Object.fromEntries(game.its.map((it) => [it.slot, { it: true, frozen: now < it.frozenUntil }])),

    // It Runs 15% Faster, But Starts Frozen
    control: (view, slot, now) => {
        const it = view.its.find((entry) => entry.slot === slot);
        return { mode: "run", walls: view.pillars, at: view.starts[slot], speed: it ? itSpeedOf(it, now) : runnerSpeed, frozen: Boolean(it) && now < it!.frozenUntil };
    },

    // It Chases Nearest, Others Flee Along Edges, Both Lose Focus
    bot: (view, { slot, now, at, positions, luck }) => {
        const beat = Math.floor(now / 700);
        if (luck(`rest ${beat}`) < 0.25) return null;
        const away = { x: 200 + luck(`x ${beat}`) * (boardWidth - 400), y: 200 + luck(`y ${beat}`) * (boardHeight - 400) };
        const near = (slots: number[]) => slots.flatMap((other) => positions[other] ?? []).sort((first, second) => apart(first, at) - apart(second, at))[0];
        const mine = view.its.find((it) => it.slot === slot);
        if (mine) {
            const prey = near(Object.keys(positions).map(Number).filter((other) => !isIt(view.its, other) && (other !== mine.tagger || now >= mine.taggerUntil)));
            return prey ? { x: prey.x, y: prey.y, dash: apart(prey, at) < 260 && luck(`dash ${beat}`) < 0.4 } : away;
        }
        const chaser = near(view.its.map((it) => it.slot));
        if (!chaser || apart(chaser, at) > 520) return away;
        // Straight Away, Turned Along The Edge When Cornered
        const angle = Math.atan2(at.y - chaser.y, at.x - chaser.x) + (luck(`turn ${beat}`) - 0.5) * 1.6;
        const flee = { x: at.x + Math.cos(angle) * 300, y: at.y + Math.sin(angle) * 300 };
        const cornered = flee.x < 60 || flee.x > boardWidth - 60 || flee.y < hudHeight + 60 || flee.y > boardHeight - 60;
        return { ...(cornered ? away : flee), dash: apart(chaser, at) < 200 && luck(`dash ${beat}`) < 0.35 };
    },

    draw: (context, view, page) => {
        drawLayer(context, "cursorTag", view.pillars.map((pillar) => `${pillar.x} ${pillar.y} ${pillar.radius}`).join(), (layer) => paintPark(layer, view.pillars));
        drawDucks(context, page.now);
        drawDrift(context, view.pillars, page.now);
        // A Soft Red Glow Under Every It
        for (const it of view.its) {
            const position = page.positions?.[it.slot];
            if (position) for (const reach of [5, 3]) drawGlow(context, position.x, position.y, runnerRadius * reach, colours.danger);
        }
    },

    scoreOf: (view, slot, now) => durationText(itTimeOf(view, slot, now)),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: -itTimeOf(game, slot, game.endsAt) })),

    resultOf: (game, slot) => `${durationText(itTimeOf(game, slot, game.endsAt))} as It`,

    award: (game) => ({
        title: "Slippery",
        lines: ["Nobody laid a finger on them", "Like a bar of soap"],
        lowest: true,
        entries: game.slots.map((slot) => {
            const time = itTimeOf(game, slot, game.endsAt);
            return { slot, value: time, text: durationText(time) };
        }),
    }),
} satisfies MiniGame<CursorTagGame, CursorTagView>;

import type { MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import { lagOf } from "../Lag.ts";
import { apart, clamp, tilesOf } from "../Geometry.ts";
import { inRounds, lead } from "../Rounds.ts";
import { traceSoft } from "../Outline.ts";
import type { Shape } from "../Players.ts";
import { drawShape } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { beam, block, disc, line, shape, underfoot, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, belowCue, boardHeight, boardWidth, colours, cueTop, drawCue, drawGlow, drawLayer, drawStill, drawText, durationText, ease, fadeFor, gap, markers, pillHeight, radii, sizes, strokes, terrain, textWidth, tileGap } from "../Theme.ts";
import { cellar, drawShaft, layDisco, liveDisco } from "../Toy/Places/ColorCall.ts";
import { drawToyLayer } from "../Toy/Toys.ts";

interface Kind {
    name: string;
    colour: string;
    tint: string;
    shape: Shape;
    turned: boolean;
}

export type Task = "picture" | "name" | "not";

interface Kept {
    layout: string;
    kind: number;
    task: Task | null;
}

export interface ColorCallGame extends MiniGameState {
    random: Random;
    endsAt: number;
    starts: { [slot: number]: Point };
    number: number;
    layout: string;
    backAt: number;
    callAt: number;
    dropAt: number;
    kind: number | null;
    task: Task | null;
    decoy: number | null;
    dropping: boolean;
    last: Kept | null;
    judged: number[];
    out: { [slot: number]: number | undefined };
    safeSince: { [slot: number]: number | undefined };
    closest: { [slot: number]: number | undefined };
}

interface ColorCallView {
    endsAt: number;
    starts: { [slot: number]: Point };
    number: number;
    layout: string;
    backAt: number;
    callAt: number;
    dropAt: number;
    kind: number | null;
    task: Task | null;
    decoy: number | null;
    last: Kept | null;
    out: { [slot: number]: number | undefined };
}

export const rounds = 2;
export const length = 45000;
export const columns = 8;
export const rows = 4;
export const tileSize = 200;
export const gridLeft = (boardWidth - columns * tileSize) / 2;
export const gridTop = belowCue;

export const firstCallFor = 3000;
const callStep = 250;
export const shortestCall = 800;
export const restFor = 1000;
export const downFor = 1000;
export const rewindCap = 150;

export const trickyFrom = 3;
export const notFrom = 5;
export const trickyShare = 0.65;
const tasks: { [task in Task]: string } = { picture: "Follow the Picture", name: "Follow the Name", not: "Anything But" };

const closeFor = 500;
const symbolSize = 44;

export const kinds: Kind[] = [
    { name: "Red Cross", colour: colours.danger, tint: colours.dangerTonal, shape: "plus", turned: true },
    { name: "Green Triangle", colour: colours.good, tint: colours.goodTonal, shape: "triangle", turned: false },
    { name: "Blue Circle", colour: colours.accent, tint: colours.tonal, shape: "circle", turned: false },
    { name: "Yellow Square", colour: colours.warning, tint: colours.warningTonal, shape: "square", turned: false },
];

export const callFor = (number: number) => Math.max(shortestCall, firstCallFor - callStep * (number - 1));

export const layoutOf = (random: Random) => {
    const tiles = new Array<number>(columns * rows).fill(0);
    for (let top = 0; top < rows; top += 2) {
        for (let left = 0; left < columns; left += 2) {
            shuffle(random, [0, 1, 2, 3]).forEach((kind, place) => {
                tiles[(top + Math.floor(place / 2)) * columns + left + (place % 2)] = kind;
            });
        }
    }
    return tiles.join("");
};

export const { tileAt, centreOf } = tilesOf(gridLeft, gridTop, tileSize, columns, rows);

export const stays = (call: { kind: number | null; task: Task | null }, kind: number) => (kind === call.kind) !== (call.task === "not");

const onCalled = (game: ColorCallGame, point: Point | undefined) => {
    const tile = point ? tileAt(point) : -1;
    return tile >= 0 && stays(game, Number(game.layout[tile]));
};

const onGrid = (spot: Point): Point => ({
    x: clamp(spot.x, gridLeft + tileSize / 2, gridLeft + (columns - 0.5) * tileSize),
    y: clamp(spot.y, gridTop + tileSize / 2, gridTop + (rows - 0.5) * tileSize),
});

const drawKind = (context: Paint, kind: number, at: Point, size: number) => {
    const look = kinds[kind];
    if (!look.turned) {
        drawShape(context, look.shape, at.x, at.y, size, look.colour);
        return;
    }
    context.save();
    context.translate(at.x, at.y);
    context.rotate(Math.PI / 4);
    drawShape(context, look.shape, 0, 0, size, look.colour);
    context.restore();
};

interface Shown {
    tile: number;
    kind: number;
    alpha: number;
}

const tilesAt = (view: ColorCallView, now: number) => {
    const tiles: Shown[] = [];
    if (view.last && now < view.backAt + fadeFor)
        for (let tile = 0; tile < view.last.layout.length; tile++) {
            const kind = Number(view.last.layout[tile]);
            if (stays(view.last, kind)) tiles.push({ tile, kind, alpha: 1 });
        }
    if (now < view.backAt) return tiles;
    const shown = ease((now - view.backAt) / fadeFor);
    const dropped = view.kind !== null && now >= view.dropAt;
    for (let tile = 0; tile < view.layout.length; tile++) {
        const kind = Number(view.layout[tile]);
        if (shown > 0 && (!dropped || stays(view, kind))) tiles.push({ tile, kind, alpha: shown });
    }
    return tiles;
};

const paintTile = (context: Paint, fill: string, inset = 0, down = 0) => {
    const reach = (tileSize - tileGap) / 2 - inset;
    context.fillStyle = fill;
    context.beginPath();
    context.roundRect(-reach, down - reach, reach * 2, reach * 2, radii.inner + inset * 0.6);
    context.fill();
};

const paintGlass = (still: Paint, kind: number) => {
    paintTile(still, colours.lifted, 0, 13);
    paintTile(still, colours.surface);
    paintTile(still, alpha(kinds[kind].colour, 0.3));
    still.lineWidth = strokes.hair;
    still.strokeStyle = colours.lineStrong;
    paintTile(still, "transparent", 2);
    still.stroke();
    block(still, alpha("#ffffff", 0.16), 16 - tileSize / 2, 9 - tileSize / 2, tileSize - 32, 4, 2);
};

const drawTiles = (context: Paint, tiles: readonly Shown[], now: number) => {
    for (const { tile, kind, alpha: strength } of tiles) {
        const { x, y } = centreOf(tile);
        context.globalAlpha = strength;
        drawStill(context, `color tile ${kind}`, [x, y, tileSize + 4, tileSize + 30], (still) => paintGlass(still, kind));
        drawStill(context, `color light ${kind}`, [x + Math.cos(now / 900 + tile * 1.3) * 13, y + Math.sin(now / 1100 + tile * 2.1) * 13, tileSize - 40, tileSize - 40], (still) => drawGlow(still, 0, 0, tileSize / 2 - 20, kinds[kind].colour), 1);
        drawStill(context, `color mark ${kind}`, [x, y, symbolSize * 3, symbolSize * 3], (still) => drawKind(still, kind, { x: 0, y: 0 }, symbolSize));
    }
    context.globalAlpha = 1;
};

const fallFor = 700;
const sinkFor = 900;
const breakRandom = seeded(5);
const breaks = Array.from({ length: columns * rows }, () => {
    const reach = tileSize / 2 - tileGap / 2;
    const rim = [0, 1, 2, 3].flatMap((side): Point[] => {
        const [along, cut] = [between(breakRandom, -0.5, 0.5) * reach, side % 2 ? reach : -reach];
        return side === 0 ? [{ x: -reach, y: -reach }, { x: along, y: cut }] : side === 1 ? [{ x: reach, y: -reach }, { x: cut, y: along }] : side === 2 ? [{ x: reach, y: reach }, { x: along, y: reach }] : [{ x: -reach, y: reach }, { x: -reach, y: along }];
    });
    return { hub: { x: between(breakRandom, -36, 36), y: between(breakRandom, -36, 36) }, rim };
});

const paintFalling = (still: Paint, kind: number) => {
    paintGlass(still, kind);
    drawKind(still, kind, { x: 0, y: 0 }, symbolSize);
};

const drawSinking = (context: Paint, view: ColorCallView, isOpen: boolean, now: number) => {
    const share = view.kind === null ? -1 : (now - view.dropAt) / sinkFor;
    const falls = share < 0 || share >= 1 ? [] : [...view.layout].flatMap((digit, tile) => (stays(view, Number(digit)) ? [] : [{ ...centreOf(tile), kind: Number(digit), tile }]));
    drawShaft(context, now, isOpen, falls, share, paintFalling);
};

const drawFalling = (context: Paint, view: ColorCallView, now: number) => {
    const share = (now - view.dropAt) / fallFor;
    if (view.kind === null || share < 0 || share >= 1) return;
    const size = 1 - ease(share) * 0.72;
    kinds.forEach((look, kind) => {
        if (stays(view, kind)) return;
        context.beginPath();
        for (let tile = 0; tile < view.layout.length; tile++) {
            if (Number(view.layout[tile]) !== kind) continue;
            const { hub, rim } = breaks[tile];
            const middle = centreOf(tile);
            rim.forEach((corner, index) => {
                const next = rim[(index + 1) % rim.length];
                const piece = [hub, corner, next];
                const [centreX, centreY] = [(hub.x + corner.x + next.x) / 3, (hub.y + corner.y + next.y) / 3];
                const lag = 1 - share * 0.3 * ((index * 5 + tile) % 4);
                traceSoft(context, piece.map((point) => [middle.x + centreX * (0.5 + size * 0.5) + (point.x - centreX) * size * lag, middle.y + centreY * (0.5 + size * 0.5) + (point.y - centreY) * size * lag + share ** 2 * 26]), 8 * size);
            });
        }
        context.globalAlpha = (1 - share) ** 1.4;
        context.fillStyle = colours.surface;
        context.fill();
        context.fillStyle = alpha(look.colour, alphas.faded);
        context.fill();
        context.lineWidth = strokes.hair;
        context.strokeStyle = colours.textSoft;
        context.stroke();
    });
    context.globalAlpha = 1;
};

const gridRight = gridLeft + columns * tileSize;
const gridBottom = gridTop + rows * tileSize;
const ball = { x: 1560, y: 112, radius: 36 };

const speaker = (context: Paint, x: number, y: number) => {
    block(context, colours.chrome, x, y, 100, 150, 8);
    block(context, colours.surface, x + 4, y + 4, 92, 142, 6);
    for (const [down, reach] of [
        [38, 22],
        [98, 36],
    ]) {
        disc(context, colours.chrome, x + 50, y + down, reach);
        disc(context, colours.lifted, x + 50, y + down, reach * 0.78);
        disc(context, colours.chrome, x + 50, y + down, reach * 0.3);
    }
};

const paintClub = (context: Paint) => {
    const random = seeded(29);
    wash(context, [colours.chrome, "#191d28", colours.chrome], 0, 0, boardWidth, boardHeight);
    for (const [x, y, colour] of [
        [80, 420, colours.accentBlue],
        [1840, 420, terrain.bloom],
        [80, 900, terrain.bloom],
        [1840, 900, colours.accentBlue],
    ] as const) drawGlow(context, x, y, 330, colour);
    for (const x of [22, 1798]) for (const y of [118, 276]) speaker(context, x, y);

    block(context, alpha(colours.accentBlue, alphas.tint), gridLeft - 16, gridTop - 12, gridRight - gridLeft + 32, gridBottom - gridTop + 32, 18);
    block(context, alpha(colours.accent, alphas.soft), gridLeft - 9, gridTop - 7, gridRight - gridLeft + 18, gridBottom - gridTop + 20, 13);
    block(context, "#0b0c11", gridLeft - 5, gridTop - 4, gridRight - gridLeft + 10, gridBottom - gridTop + 13, 10);
    for (let strut = 0; strut <= columns * 2; strut++) {
        const x = gridLeft + strut * (tileSize / 2);
        line(context, alpha(colours.accentBlue, 0.07), 5, [
            [x, gridTop + 4],
            [boardWidth / 2 + (x - boardWidth / 2) * 0.8, gridBottom],
        ]);
    }
    for (let light = 0; light < 46; light++) disc(context, alpha(colours.accent, 0.1 + random() * 0.14), between(random, gridLeft + 20, gridRight - 20), between(random, gridTop + 20, gridBottom - 20), 1 + random() * 2.2);

    for (const y of [74, 92]) line(context, colours.lifted, 4, [[0, y], [boardWidth, y]]);
    context.strokeStyle = colours.lifted;
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (let x = 0; x < boardWidth; x += 28) {
        context.moveTo(x, 92);
        context.lineTo(x + 14, 74);
        context.lineTo(x + 28, 92);
    }
    context.stroke();
    for (const [x, colour] of [
        [210, colours.accentBlue],
        [620, terrain.bloom],
        [1300, colours.accentBlue],
        [1720, terrain.bloom],
    ] as const) {
        beam(context, colour, 0.2, [x, 112], [x + (x < 960 ? 120 : -120), 560], 14, 300);
        shape(context, colours.chrome, [
            [x - 9, 92],
            [x + 9, 92],
            [x + 15, 116],
            [x - 15, 116],
        ]);
        disc(context, colour, x, 115, 12, 4);
    }

    disc(context, colours.lifted, 420, 80, 15, 17);
    block(context, colours.lifted, 392, 96, 56, 40, 18);
    block(context, colours.chrome, 320, 118, 200, 34, 6);
    block(context, alpha(colours.accentBlue, alphas.soft), 328, 142, 184, 4, 2);
    for (const x of [362, 478]) {
        disc(context, colours.lifted, x, 120, 28, 9);
        disc(context, terrain.bloom, x, 120, 8, 3);
    }
    vignette(context, 0.35);
};

const dancerRandom = seeded(61);
const dancers = [
    ...[34, 108, 1812, 1886].flatMap((x) => [0, 1, 2, 3, 4].map((row) => ({ x: x + between(dancerRandom, -16, 16), y: 560 + row * 108 + between(dancerRandom, -22, 22) }))),
    ...Array.from({ length: 15 }, (_, index) => ({ x: 230 + index * 104 + between(dancerRandom, -20, 20), y: 1062 + between(dancerRandom, -8, 10) })),
].map((spot, index) => ({ ...spot, beat: between(dancerRandom, 0, 1), up: index % 3 !== 1 }));

const drawDancers = (context: Paint, now: number) => {
    const moved = dancers.map((dancer) => ({ ...dancer, lift: Math.abs(Math.sin(now / 330 + dancer.beat)) * 11, sway: Math.sin(now / 330 + dancer.beat * 6) * 7 }));
    context.strokeStyle = terrain.shade;
    context.lineWidth = 9;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    for (const { x, y, lift, sway, up, beat } of moved) {
        for (const side of [-1, 1]) {
            context.moveTo(x + side * 14 + sway * 0.4, y - 34 - lift);
            const high = up ? 46 + (side * beat > 0.4 ? 22 : 0) : 20;
            context.lineTo(x + side * 28 + sway, y - high - lift);
            context.lineTo(x + side * (up ? 20 + beat * 12 : 10) + sway * 1.8, y - high - (up ? 28 : 8) - lift);
        }
    }
    context.stroke();
    context.fillStyle = terrain.shade;
    context.beginPath();
    for (const { x, y, lift, sway } of moved) {
        context.roundRect(x - 18 + sway * 0.4, y - 42 - lift, 36, 60, 14);
        context.moveTo(x + 14 + sway, y - 56 - lift);
        context.arc(x + sway, y - 56 - lift, 14, 0, Math.PI * 2);
    }
    context.fill();
};

const drawBeams = (context: Paint, now: number) => {
    for (const [x, colour, phase] of [
        [620, terrain.bloom, 0],
        [1300, colours.accentBlue, 2],
    ] as const) beam(context, colour, 0.2, [x, 114], [x + Math.sin(now / 2300 + phase) * 760, 980], 16, 260);
};

const drawBall = (context: Paint, now: number) => {
    context.fillStyle = alpha("#ffffff", 0.12);
    context.beginPath();
    for (let speck = 0; speck < 64; speck++) {
        const angle = speck * 2.4 + now / 9000;
        const reach = 130 + speck * 17;
        const [x, y] = [boardWidth / 2 + Math.cos(angle) * reach * 1.25, boardHeight / 2 + Math.sin(angle) * reach * 0.8];
        context.moveTo(x + 5, y);
        context.arc(x, y, 5, 0, Math.PI * 2);
    }
    context.fill();
    line(context, colours.lifted, strokes.thin, [
        [ball.x, 0],
        [ball.x, ball.y],
    ]);
    drawGlow(context, ball.x, ball.y, 84, colours.accent);
    disc(context, terrain.slate, ball.x, ball.y, ball.radius);
    for (let row = -2; row <= 2; row++) {
        const [y, wide] = [ball.y + row * 14, Math.sqrt(1 - (row / 2.75) ** 2) * ball.radius];
        for (let mirror = 0; mirror < 8; mirror++) {
            const turn = ((mirror / 8 + now / 14000 + row * 0.05) % 1) * Math.PI;
            const glint = Math.max(0, Math.sin(now / 420 + mirror * 2.7 + row * 1.9)) ** 4;
            context.fillStyle = alpha("#ffffff", 0.12 + 0.75 * glint);
            context.roundRect(ball.x - Math.cos(turn) * wide - 4 * Math.sin(turn), y - 5, 8 * Math.sin(turn), 10, 2);
        }
    }
};

export const shownOf = ({ kind, task, decoy }: { kind: number; task: Task | null; decoy: number | null }) => ({ picture: task === "name" ? (decoy ?? kind) : kind, name: task === "picture" ? (decoy ?? kind) : kind });

const drawCall = (context: CanvasRenderingContext2D, view: ColorCallView, now: number) => {
    if (view.kind === null || now < view.callAt) return;
    const alpha = ease((now - view.callAt) / fadeFor) * (1 - ease((now - view.dropAt - downFor / 2) / fadeFor));
    if (alpha <= 0) return;
    const { picture, name } = shownOf({ ...view, kind: view.kind });
    const word = view.task === null ? "" : tasks[view.task];
    const wordWidth = word ? textWidth(context, word, sizes.body, 700) + gap : 0;
    const ink = kinds[picture].colour;
    context.globalAlpha = alpha;
    const box = drawCue(context, kinds[name].name, ink, word ? null : kinds[picture].tint, wordWidth + markers.card * 2);
    if (word) drawText(context, word, box.x + gap, cueTop + pillHeight / 2, { size: sizes.body, weight: 700 });
    drawKind(context, picture, { x: box.x + gap + wordWidth + markers.card, y: cueTop + pillHeight / 2 }, markers.card);
    const left = clamp((view.dropAt - now) / (view.dropAt - view.callAt), 0, 1);
    if (left > 0) line(context, ink, strokes.thin, [[box.x + gap, cueTop + pillHeight - 6], [box.x + gap + (box.width - gap * 2) * left, cueTop + pillHeight - 6]]);
    context.globalAlpha = 1;
};

export const oneFloor = {
    id: "colorCall",
    title: "Color Call",
    rules: ["Run to the tile that is called", "Later calls try to trick you"],
    blurb: "Find the called tile in time",
    track: "club",
    mouse: "run",
    air: "paper",
    twists: "all",
    noticeTop: gridTop,

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        endsAt: goAt + length,
        starts: Object.fromEntries(shuffle(random, slots).map((slot, place) => [slot, onGrid(spots[slots[place]])])),
        number: 1,
        layout: layoutOf(random),
        backAt: 0,
        callAt: goAt + restFor,
        dropAt: goAt + restFor + firstCallFor,
        kind: null,
        task: null,
        decoy: null,
        dropping: false,
        last: null,
        judged: [],
        out: {},
        safeSince: {},
        closest: {},
    }),

    tick: (game, now, positions, lags, effects) => {
        if (game.kind === null && now >= game.callAt - lead) {
            game.kind = whole(game.random, 0, kinds.length - 1);
            const tricky = game.number >= trickyFrom && game.random() < trickyShare;
            game.task = tricky ? pick(game.random, game.number >= notFrom ? ["picture", "name", "not"] : ["picture", "name"]) : null;
            game.decoy = game.task === "picture" || game.task === "name" ? (game.kind + whole(game.random, 1, kinds.length - 1)) % kinds.length : null;
            effects.push({ kind: "sound", name: "signal", at: game.callAt });
        }
        if (!game.dropping && now >= game.dropAt - lead) {
            game.dropping = true;
            effects.push({ kind: "sound", name: "drop", at: game.dropAt });
        }
        const playing = game.slots.filter((slot) => game.out[slot] === undefined && !game.judged.includes(slot));
        if (now >= game.callAt) {
            for (const slot of playing) game.safeSince[slot] = onCalled(game, positions[slot]) ? (game.safeSince[slot] ?? now) : undefined;
        }
        if (now >= game.dropAt) {
            for (const slot of playing) {
                const away = game.away?.has(slot) ?? false;
                const judgeAt = game.dropAt + lagOf(lags, slot, rewindCap);
                if (!away && now < judgeAt) continue;
                game.judged.push(slot);
                if (!away && onCalled(game, positions[slot])) {
                    const close = Math.max(0, judgeAt - (game.safeSince[slot] ?? now));
                    if (close < closeFor) game.closest[slot] = Math.min(game.closest[slot] ?? Infinity, close);
                    continue;
                }
                game.out[slot] = game.number;
                effects.push({ kind: "sound", name: "out", slot });
            }
        }
        if (game.slots.filter((slot) => game.out[slot] === undefined).length <= 1) game.endsAt = Math.min(game.endsAt, now + downFor);
        const number = game.number + 1;
        const backAt = game.dropAt + downFor;
        const callAt = backAt + restFor;
        const dropAt = callAt + callFor(number);
        if (now < backAt - lead || dropAt + rewindCap > game.endsAt) return;
        game.last = game.kind === null ? null : { layout: game.layout, kind: game.kind, task: game.task };
        game.number = number;
        game.layout = layoutOf(game.random);
        game.backAt = backAt;
        game.callAt = callAt;
        game.dropAt = dropAt;
        game.kind = null;
        game.task = null;
        game.decoy = null;
        game.dropping = false;
        game.judged = [];
        game.safeSince = {};
    },

    view: (game) => ({
        endsAt: game.endsAt,
        starts: game.starts,
        number: game.number,
        layout: game.layout,
        backAt: game.backAt,
        callAt: game.callAt,
        dropAt: game.dropAt,
        kind: game.kind,
        task: game.task,
        decoy: game.decoy,
        last: game.last,
        out: game.out,
    }),

    marks: (game) => Object.fromEntries(game.slots.map((slot) => [slot, { ghost: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot] }),

    bot: (view, { slot, now, at, luck }) => {
        if (view.kind === null || view.out[slot] !== undefined || now < view.callAt + 300 + luck(`call ${view.number}`) * 700) return null;
        const misread = view.task !== null && luck(`read ${view.number}`) < 0.25;
        const call = misread ? { kind: view.decoy ?? view.kind, task: null } : view;
        const tiles = [...view.layout].flatMap((digit, tile) => (stays(call, Number(digit)) ? [{ spot: centreOf(tile), jitter: luck(`tile ${view.number} ${tile}`) * 200 }] : []));
        const best = tiles.reduce((nearest, tile) => (apart(tile.spot, at) + tile.jitter < apart(nearest.spot, at) + nearest.jitter ? tile : nearest));
        return best.spot;
    },

    draw: (context, view, page) => {
        const tiles = tilesAt(view, page.now);
        const isLaid = drawToyLayer(context, "colorCall", "disco", layDisco, cellar);
        if (isLaid) {
            drawSinking(context, view, tiles.length < view.layout.length || tiles.some(({ alpha: strength }) => strength < 1), page.now);
            liveDisco(context, page.now);
        } else {
            drawLayer(context, "colorCall", "club", paintClub);
            drawBeams(context, page.now);
            drawDancers(context, page.now);
            drawFalling(context, view, page.now);
        }
        drawTiles(context, tiles, page.now);
        if (!isLaid) drawBall(context, page.now);
        underfoot(context, page.positions);
        drawCall(context, view, page.now);
    },

    outs: (view) => Object.keys(view.out).map(Number),

    scoreOf: (view, slot) => (view.out[slot] === undefined ? "In" : "Out"),

    done: (game, now) => now >= game.endsAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.out[slot] ?? game.number + 1 })),

    resultOf: (game, slot) => (game.out[slot] === undefined ? "Still In" : `Out at Call ${game.out[slot]}`),

    award: (game) => ({
        title: "Closest Call",
        lines: ["Made it with nothing to spare", "Lives for the last moment"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const close = game.closest[slot];
            return close === undefined ? [] : [{ slot, value: close, text: durationText(close) }];
        }),
    }),
} satisfies MiniGame<ColorCallGame, ColorCallView>;

export default inRounds(oneFloor, rounds, "closest", (points) => `${points} Outlasted`);

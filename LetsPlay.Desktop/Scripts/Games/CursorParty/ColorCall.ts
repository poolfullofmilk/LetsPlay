import type { Lags, MiniGame, MiniGameState, Point, Random } from "../Contract.ts";
import type { Shape } from "../Players.ts";
import { drawShape } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import type { Paint } from "../Scenery.ts";
import { beam, block, disc, line, shape, underfoot, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, belowCue, boardHeight, boardWidth, colours, cueTop, drawCue, drawGlow, drawLayer, drawText, durationText, ease, fadeFor, gap, markers, pillHeight, radii, sizes, strokes, terrain, textWidth, tileGap } from "../Theme.ts";

// Colour And Symbol Both, So Colour Blind Players Play
interface Kind {
    name: string;
    colour: string;
    tint: string;
    shape: Shape;
    turned: boolean;
}

// What A Call Asks: One Of Two, Or Anything But
export type Task = "picture" | "name" | "not";

// The Last Call's Safe Tiles, Fading As Fresh Ones Come
interface Kept {
    layout: string;
    kind: number;
    task: Task | null;
}

export interface ColorCallGame extends MiniGameState {
    random: Random;
    goAt: number;
    endsAt: number;
    starts: { [slot: number]: Point };

    // The Call Under Way, Its Kind Picked 150 Ms Ahead
    number: number;
    layout: string;
    backAt: number;
    callAt: number;
    dropAt: number;
    kind: number | null;

    // A Tricky Call's Task And Its Decoy Kind
    task: Task | null;
    decoy: number | null;
    dropping: boolean;
    last: Kept | null;
    judged: number[];

    // The Call Each Player Went Out At
    out: { [slot: number]: number | undefined };
    safeSince: { [slot: number]: number | undefined };
    closest: { [slot: number]: number | undefined };
}

export interface ColorCallView {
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

export const length = 45000;
export const columns = 8;
export const rows = 4;
export const tileSize = 200;
export const gridLeft = (boardWidth - columns * tileSize) / 2;
export const gridTop = belowCue;
export const callLead = 150;

// Each Call 0.25 S Shorter, 0.8 S At Least, So Slow Players Go Out
export const firstCallFor = 3000;
export const callStep = 250;
export const shortestCall = 800;
export const restFor = 1000;
export const downFor = 1000;
export const rewindCap = 150;

// Tricky From The Third Call, Anything But From The Fifth
export const trickyFrom = 3;
export const notFrom = 5;
export const trickyShare = 0.65;
const tasks: { [task in Task]: string } = { picture: "Follow the Picture", name: "Follow the Name", not: "Anything But" };

// Under The Shortest Call, So Standing Safe From The Call Is Never Close
export const closeFor = 500;
const symbolSize = 44;

export const kinds: Kind[] = [
    { name: "Red Cross", colour: colours.danger, tint: colours.dangerTonal, shape: "plus", turned: true },
    { name: "Green Triangle", colour: colours.good, tint: colours.goodTonal, shape: "triangle", turned: false },
    { name: "Blue Circle", colour: colours.accent, tint: colours.tonal, shape: "circle", turned: false },
    { name: "Yellow Square", colour: colours.warning, tint: colours.warningTonal, shape: "square", turned: false },
];

export const callFor = (number: number) => Math.max(shortestCall, firstCallFor - callStep * (number - 1));

// Each 2 By 2 Block Holds All Four Kinds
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

// The Tile Under A Point, -1 Off The Grid
export const tileAt = (point: Point) => {
    const column = Math.floor((point.x - gridLeft) / tileSize);
    const row = Math.floor((point.y - gridTop) / tileSize);
    return column < 0 || column >= columns || row < 0 || row >= rows ? -1 : row * columns + column;
};

export const centreOf = (tile: number): Point => ({ x: gridLeft + ((tile % columns) + 0.5) * tileSize, y: gridTop + (Math.floor(tile / columns) + 0.5) * tileSize });

// Whether A Kind Of Tile Stays Up After A Call
export const stays = (call: { kind: number | null; task: Task | null }, kind: number) => (kind === call.kind) !== (call.task === "not");

const onCalled = (game: ColorCallGame, point: Point | undefined) => {
    const tile = point ? tileAt(point) : -1;
    return tile >= 0 && stays(game, Number(game.layout[tile]));
};

const lagOf = (lags: Lags, slot: number) => Math.min(Math.max(lags[slot] ?? 0, 0), rewindCap);

// Runners Start On The Grid, Never Over The Void
const onGrid = (spot: Point): Point => ({
    x: Math.min(Math.max(spot.x, gridLeft + tileSize / 2), gridLeft + (columns - 0.5) * tileSize),
    y: Math.min(Math.max(spot.y, gridTop + tileSize / 2), gridTop + (rows - 0.5) * tileSize),
});

// A Kind's Symbol, The Cross Is A Turned Plus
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

// A Tile On The Floor
interface Shown {
    tile: number;
    kind: number;
    alpha: number;
}

// Old Safe Tiles Fade Out, Fresh In, Uncalled Ones Drop
const tilesAt = (view: ColorCallView, now: number) => {
    const tiles: Shown[] = [];
    if (view.last && now < view.backAt + fadeFor) {
        const left = 1 - ease((now - view.backAt) / fadeFor);
        for (let tile = 0; tile < view.last.layout.length; tile++) {
            const kind = Number(view.last.layout[tile]);
            if (stays(view.last, kind)) tiles.push({ tile, kind, alpha: left });
        }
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

// Boxes Of Tiles, Each Pulled In And Shifted As Asked
const traceTiles = (context: Paint, tiles: readonly Shown[], inset = 0, shift: (tile: number) => Point = () => ({ x: 0, y: 0 })) => {
    context.beginPath();
    for (const { tile } of tiles) {
        const { x, y } = shift(tile);
        context.roundRect(gridLeft + (tile % columns) * tileSize + tileGap / 2 + inset + x, gridTop + Math.floor(tile / columns) * tileSize + tileGap / 2 + inset + y, tileSize - tileGap - inset * 2, tileSize - tileGap - inset * 2, radii.inner + inset * 0.6);
    }
};

// Glass Slabs With A Light Wandering Under Each
const drawTiles = (context: Paint, tiles: readonly Shown[], now: number) => {
    const wander = (tile: number) => ({ x: Math.cos(now / 900 + tile * 1.3) * 13, y: Math.sin(now / 1100 + tile * 2.1) * 13 });
    for (const [strength, group] of Map.groupBy(tiles, (tile) => tile.alpha)) {
        context.globalAlpha = strength;
        traceTiles(context, group, 0, () => ({ x: 0, y: 13 }));
        context.fillStyle = colours.lifted;
        context.fill();
        traceTiles(context, group);
        context.fillStyle = colours.surface;
        context.fill();
        for (const [kind, alike] of Map.groupBy(group, (tile) => tile.kind)) {
            for (const [inset, light] of [
                [0, 0.3],
                [22, 0.07],
                [38, 0.07],
                [54, 0.08],
            ]) {
                traceTiles(context, alike, inset, inset ? wander : undefined);
                context.fillStyle = alpha(kinds[kind].colour, light);
                context.fill();
            }
        }
        context.lineWidth = strokes.hair;
        context.strokeStyle = colours.lineStrong;
        traceTiles(context, group, 2);
        context.stroke();
        context.fillStyle = alpha("#ffffff", 0.16);
        context.beginPath();
        for (const { tile } of group) context.roundRect(gridLeft + (tile % columns) * tileSize + 16, gridTop + Math.floor(tile / columns) * tileSize + 9, tileSize - 32, 4, 2);
        context.fill();
        for (const tile of group) drawKind(context, tile.kind, centreOf(tile.tile), symbolSize);
    }
    context.globalAlpha = 1;
};

// How Each Tile Breaks: A Hub And Corners Round It
const fallFor = 700;
const breakRandom = seeded(5);
const breaks = Array.from({ length: columns * rows }, () => {
    const reach = tileSize / 2 - tileGap / 2;
    const rim = [0, 1, 2, 3].flatMap((side): Point[] => {
        const [along, cut] = [between(breakRandom, -0.5, 0.5) * reach, side % 2 ? reach : -reach];
        return side === 0 ? [{ x: -reach, y: -reach }, { x: along, y: cut }] : side === 1 ? [{ x: reach, y: -reach }, { x: cut, y: along }] : side === 2 ? [{ x: reach, y: reach }, { x: along, y: reach }] : [{ x: -reach, y: reach }, { x: -reach, y: along }];
    });
    return { hub: { x: between(breakRandom, -36, 36), y: between(breakRandom, -36, 36) }, rim };
});

// Uncalled Tiles Crack, Their Pieces Shrinking Into The Dark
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
                // Each Piece Falls At Its Own Pace
                const lag = 1 - share * 0.3 * ((index * 5 + tile) % 4);
                piece.forEach((point, order) => {
                    const x = middle.x + centreX * (0.5 + size * 0.5) + (point.x - centreX) * size * lag;
                    const y = middle.y + centreY * (0.5 + size * 0.5) + (point.y - centreY) * size * lag + share ** 2 * 26;
                    if (order) context.lineTo(x, y);
                    else context.moveTo(x, y);
                });
                context.closePath();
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
    block(context, terrain.shadow, x + 6, y + 8, 100, 150, 8);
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

// The Club: The Pit, Speakers, The Truss And The Booth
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

    // Light Tubes Frame The Pit, Struts Lost In It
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

    // The Truss With Its Lamps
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

    // The Booth With Two Decks, Its Player Behind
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

// Dim Dancers Round The Floor, Bouncing To The Beat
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
            // One Hand Higher, So No Two Look Alike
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

// Beams Sweep Under The Glass, So No Tile Changes Colour
const drawBeams = (context: Paint, now: number) => {
    for (const [x, colour, phase] of [
        [620, terrain.bloom, 0],
        [1300, colours.accentBlue, 2],
    ] as const) beam(context, colour, 0.2, [x, 114], [x + Math.sin(now / 2300 + phase) * 760, 980], 16, 260);
};

// The Ball Turns, Its Specks Wandering Over Everything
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
    // Little Mirrors In Rows, Catching The Light As They Pass
    for (let row = -2; row <= 2; row++) {
        const [y, wide] = [ball.y + row * 14, Math.sqrt(1 - (row / 2.75) ** 2) * ball.radius];
        for (let mirror = 0; mirror < 8; mirror++) {
            const turn = ((mirror / 8 + now / 14000 + row * 0.05) % 1) * Math.PI;
            const glint = Math.max(0, Math.sin(now / 420 + mirror * 2.7 + row * 1.9)) ** 4;
            context.fillStyle = alpha("#ffffff", 0.12 + 0.75 * glint);
            context.fillRect(ball.x - Math.cos(turn) * wide - 4 * Math.sin(turn), y - 5, 8 * Math.sin(turn), 10);
        }
    }
};

// What A Call Shows, Decoy Included
export const shownOf = ({ kind, task, decoy }: { kind: number; task: Task | null; decoy: number | null }) => ({ picture: task === "name" ? (decoy ?? kind) : kind, name: task === "picture" ? (decoy ?? kind) : kind });

// Drains Until The Drop, Tricky Ones Say What Counts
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
    const left = Math.min(1, Math.max(0, (view.dropAt - now) / (view.dropAt - view.callAt)));
    if (left > 0) {
        context.strokeStyle = ink;
        context.lineWidth = strokes.thin;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(box.x + gap, cueTop + pillHeight - 6);
        context.lineTo(box.x + gap + (box.width - gap * 2) * left, cueTop + pillHeight - 6);
        context.stroke();
    }
    context.globalAlpha = 1;
};

export default {
    id: "colorCall",
    title: "Color Call",
    rule: "Run to the called tile, later calls try to trick you, so read them",
    blurb: "Find the called tile in time",
    track: "club",
    mouse: "run",
    noticeTop: gridTop,

    start: (slots, random, goAt, spots) => ({
        random,
        slots,
        goAt,
        endsAt: goAt + length,
        starts: Object.fromEntries(slots.map((slot) => [slot, onGrid(spots[slot])])),
        number: 1,
        layout: layoutOf(random),
        // The First Tiles Show From The Start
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
        // The Call And The Drop, Heard Together On Every Page
        if (game.kind === null && now >= game.callAt - callLead) {
            game.kind = whole(game.random, 0, kinds.length - 1);
            // Every Task Alike, The Decoy Always Another Kind
            const tricky = game.number >= trickyFrom && game.random() < trickyShare;
            game.task = tricky ? pick(game.random, game.number >= notFrom ? ["picture", "name", "not"] : ["picture", "name"]) : null;
            game.decoy = game.task === "picture" || game.task === "name" ? (game.kind + whole(game.random, 1, kinds.length - 1)) % kinds.length : null;
            effects.push({ kind: "sound", name: "signal", at: game.callAt });
        }
        if (!game.dropping && now >= game.dropAt - callLead) {
            game.dropping = true;
            effects.push({ kind: "sound", name: "drop", at: game.dropAt });
        }
        const playing = game.slots.filter((slot) => game.out[slot] === undefined && !game.judged.includes(slot));
        // When Each Runner Reached Safety, For Closest Call
        if (now >= game.callAt) {
            for (const slot of playing) game.safeSince[slot] = onCalled(game, positions[slot]) ? (game.safeSince[slot] ?? now) : undefined;
        }
        // Judged At The Drop Plus Their Lag, Away At Once
        if (now >= game.dropAt) {
            for (const slot of playing) {
                const away = game.away?.has(slot) ?? false;
                const judgeAt = game.dropAt + lagOf(lags, slot);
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
        // One Left Ends It When The Tiles Would Come Back
        if (game.slots.filter((slot) => game.out[slot] === undefined).length <= 1) game.endsAt = Math.min(game.endsAt, now + downFor);
        // Fresh Tiles 150 Ms Ahead, If The Next Drop Fits
        const number = game.number + 1;
        const backAt = game.dropAt + downFor;
        const callAt = backAt + restFor;
        const dropAt = callAt + callFor(number);
        if (now < backAt - callLead || dropAt + rewindCap > game.endsAt) return;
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

    // Out Players Are Ghosts That Touch Nothing
    marks: (game) => Object.fromEntries(game.slots.filter((slot) => game.out[slot] !== undefined).map((slot) => [slot, { ghost: true }])),

    control: (view, slot) => ({ mode: "run", at: view.starts[slot] }),

    // Runs To The Nearest Safe Tile, Sometimes Misreading
    bot: (view, { slot, now, at, luck }) => {
        if (view.kind === null || view.out[slot] !== undefined || now < view.callAt + 300 + luck(`call ${view.number}`) * 700) return null;
        const misread = view.task !== null && luck(`read ${view.number}`) < 0.25;
        const call = misread ? { kind: view.decoy ?? view.kind, task: null } : view;
        const tiles = [...view.layout].flatMap((digit, tile) => (stays(call, Number(digit)) ? [{ spot: centreOf(tile), jitter: luck(`tile ${view.number} ${tile}`) * 200 }] : []));
        const best = tiles.reduce((nearest, tile) => (Math.hypot(tile.spot.x - at.x, tile.spot.y - at.y) + tile.jitter < Math.hypot(nearest.spot.x - at.x, nearest.spot.y - at.y) + nearest.jitter ? tile : nearest));
        return best.spot;
    },

    draw: (context, view, page) => {
        drawLayer(context, "colorCall", "club", paintClub);
        drawBeams(context, page.now);
        drawDancers(context, page.now);
        drawFalling(context, view, page.now);
        drawTiles(context, tilesAt(view, page.now), page.now);
        drawBall(context, page.now);
        underfoot(context, page.positions);
        drawCall(context, view, page.now);
    },

    outs: (view) => Object.keys(view.out).map(Number),

    scoreOf: (view, slot) => (view.out[slot] === undefined ? "In" : "Out"),

    done: (game, now) => now >= game.endsAt,

    // Ranked By The Call Out At, Survivors Share First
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

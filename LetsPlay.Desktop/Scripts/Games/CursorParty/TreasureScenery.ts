// Treasure Trail's Scenery, Ground, Land, Bridges And Landmarks
import type { Point } from "../Contract.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, strokes, terrain } from "../Theme.ts";
import type { Board, Look } from "./TreasureMap.ts";

// Land Along A Trail, Shallows, Shore, Ground
export const bandWidth = 212;
export const shoreWidth = 156;
export const landWidth = 124;

// Each Map's Tones, Open Ground In To Trail
const grounds = {
    cove: { ground: terrain.water, band: terrain.shallows, shore: terrain.sand, land: terrain.grass, tuft: terrain.tuft, speck: terrain.wave },
    peak: { ground: terrain.snow, band: terrain.bank, shore: terrain.drift, land: terrain.pack, tuft: terrain.wave, speck: terrain.wave },
    temple: { ground: terrain.jungle, band: terrain.thicket, shore: terrain.moss, land: terrain.stone, tuft: terrain.slab, speck: terrain.thicket },
};

type Paint = CanvasRenderingContext2D;

const disc = (context: Paint, x: number, y: number, radiusX: number, radiusY = radiusX) => {
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
};

// A Filled Shape Through Its Corners
const shape = (context: Paint, colour: string, corners: readonly (readonly [number, number])[]) => {
    context.fillStyle = colour;
    context.beginPath();
    corners.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.closePath();
    context.fill();
};

const block = (context: Paint, colour: string, x: number, y: number, width: number, height: number, radius = 4) => {
    context.fillStyle = colour;
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
};

// A Palm, Pine Or Fern By Look
const drawTree = (context: Paint, look: Look, x: number, y: number, size: number) => {
    context.lineCap = "round";
    if (look === "peak") {
        context.fillStyle = terrain.pine;
        context.beginPath();
        for (const [top, half, base] of [
            [-46, 15, -18],
            [-30, 22, 0],
        ]) {
            context.moveTo(x, y + top * size);
            context.lineTo(x + half * size, y + base * size);
            context.lineTo(x - half * size, y + base * size);
            context.closePath();
        }
        context.fill();
        // Snow On Its Top
        shape(context, colours.textSoft, [
            [x, y - 46 * size],
            [x + 7 * size, y - 33 * size],
            [x - 7 * size, y - 33 * size],
        ]);
        return;
    }
    if (look === "cove") {
        context.strokeStyle = terrain.trunk;
        context.lineWidth = 6 * size;
        context.beginPath();
        context.moveTo(x, y);
        context.quadraticCurveTo(x + 8 * size, y - 18 * size, x + 4 * size, y - 34 * size);
        context.stroke();
    }
    // Leaves Fan Out From The Top
    const top = look === "cove" ? { x: x + 4 * size, y: y - 34 * size } : { x, y: y - 6 * size };
    context.strokeStyle = terrain.leaf;
    context.lineWidth = 7 * size;
    context.beginPath();
    for (const turn of [-2.6, -1.9, -1.2, -0.5, 0.2]) {
        context.moveTo(top.x, top.y);
        context.quadraticCurveTo(top.x + Math.cos(turn) * 16 * size, top.y + Math.sin(turn) * 16 * size - 6 * size, top.x + Math.cos(turn) * 24 * size, top.y + Math.sin(turn) * 20 * size + 6 * size);
    }
    context.stroke();
};

// A Rock, Or A Broken Pillar In The Temple
const drawStone = (context: Paint, look: Look, x: number, y: number, size: number) => {
    if (look === "temple") {
        block(context, terrain.slab, x - 9 * size, y - 30 * size, 18 * size, 30 * size, 3);
        block(context, terrain.gold, x - 12 * size, y - 34 * size, 24 * size, 7 * size, 3);
        return;
    }
    context.fillStyle = terrain.rock;
    disc(context, x, y - 7 * size, 15 * size, 10 * size);
    context.fill();
    context.fillStyle = look === "peak" ? colours.textSoft : colours.line;
    disc(context, x - 3 * size, y - 11 * size, 8 * size, 4 * size);
    context.fill();
};

// A Flame That Flickers, With Its Glow
const drawFlame = (context: Paint, x: number, y: number, now: number, seed: number) => {
    const flicker = 1 + 0.12 * Math.sin(now / 90 + seed) + 0.08 * Math.sin(now / 53 + seed * 2);
    drawGlow(context, x, y - 8, 46 * flicker, terrain.gold);
    shape(context, colours.warning, [
        [x - 7, y],
        [x, y - 22 * flicker],
        [x + 7, y],
    ]);
    context.fillStyle = colours.text;
    disc(context, x, y - 4, 3);
    context.fill();
};

// Pirate Cove, Shallows, Ship, Lighthouse, Pier, Chest, Shark, Compass
const cove = {
    under: () => {},
    over: (context: Paint, now: number) => {
        // A Ship At Anchor In The Lagoon, Rocking
        const [x, y] = [1390, 760 + Math.sin(now / 900) * 4];
        context.fillStyle = terrain.wave;
        disc(context, x, y + 16, 92, 12);
        context.fill();
        context.fillStyle = terrain.timber;
        context.beginPath();
        context.moveTo(x - 78, y - 14);
        context.quadraticCurveTo(x - 50, y + 30, x, y + 30);
        context.quadraticCurveTo(x + 56, y + 30, x + 84, y - 20);
        context.closePath();
        context.fill();
        context.strokeStyle = terrain.trunk;
        context.lineWidth = strokes.ring;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(x - 20, y - 12);
        context.lineTo(x - 20, y - 112);
        context.moveTo(x + 30, y - 14);
        context.lineTo(x + 30, y - 88);
        context.stroke();
        for (const [mast, top, wide] of [
            [-20, -106, 46],
            [30, -84, 34],
        ]) {
            context.fillStyle = colours.text;
            context.beginPath();
            context.moveTo(x + mast + 4, y + top);
            context.quadraticCurveTo(x + mast + wide + 10, y + top / 2 - 8, x + mast + wide, y - 22);
            context.lineTo(x + mast + 4, y - 22);
            context.closePath();
            context.fill();
        }
        shape(context, colours.danger, [
            [x - 20, y - 126],
            [x + 6, y - 119],
            [x - 20, y - 112],
        ]);
        // A Lighthouse On The Cape, Its Lamp Turning
        const lamp = 0.5 + 0.5 * Math.sin(now / 700);
        context.fillStyle = terrain.rock;
        disc(context, 1630, 430, 34, 14);
        context.fill();
        shape(context, colours.text, [
            [1617, 426],
            [1622, 362],
            [1638, 362],
            [1643, 426],
        ]);
        block(context, colours.danger, 1620, 382, 20, 10, 0);
        block(context, colours.danger, 1619, 406, 22, 10, 0);
        block(context, terrain.timber, 1618, 350, 24, 12, 3);
        drawGlow(context, 1630, 356, 40 + lamp * 26, colours.warning);
        context.fillStyle = colours.warning;
        disc(context, 1630, 356, 5);
        context.fill();
        // A Pier South Of The Dock, A Rowboat Beside It
        context.strokeStyle = terrain.plank;
        context.lineWidth = 9;
        context.lineCap = "butt";
        context.beginPath();
        for (let down = 0; down < 5; down++) {
            context.moveTo(676, 952 + down * 13);
            context.lineTo(724, 952 + down * 13);
        }
        context.stroke();
        context.fillStyle = terrain.trunk;
        context.beginPath();
        context.ellipse(772, 990 + Math.sin(now / 1100) * 2, 30, 11, -0.15, 0, Math.PI * 2);
        context.fill();
        // A Chest On The Sandbar
        block(context, terrain.timber, 678, 556, 40, 26, 4);
        block(context, terrain.gold, 678, 552, 40, 12, 5);
        context.fillStyle = colours.warning;
        disc(context, 698, 566, 4);
        context.fill();
        // A Shark Circling The West Lagoon
        const turn = now / 2600;
        const fin = { x: 620 + Math.cos(turn) * 60, y: 350 + Math.sin(turn) * 30 };
        const heads = Math.cos(turn + Math.PI / 2) >= 0 ? 1 : -1;
        context.strokeStyle = terrain.wave;
        context.lineWidth = strokes.thin;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(fin.x - heads * 34, fin.y + 4);
        context.lineTo(fin.x - heads * 12, fin.y + 4);
        context.stroke();
        shape(context, terrain.rock, [
            [fin.x - heads * 12, fin.y + 4],
            [fin.x + heads * 4, fin.y - 20],
            [fin.x + heads * 12, fin.y + 4],
        ]);
        // A Compass In The Corner Of The Chart
        const [roseX, roseY] = [1800, 945];
        context.strokeStyle = terrain.wave;
        context.lineWidth = strokes.hair;
        disc(context, roseX, roseY, 54);
        context.stroke();
        for (const [quarter, reach] of [
            [0, 50],
            [0.5, 34],
            [1, 50],
            [1.5, 34],
        ]) {
            const angle = quarter * Math.PI - Math.PI / 2;
            const side = angle + Math.PI / 2;
            shape(context, quarter === 0 ? colours.textSoft : terrain.wave, [
                [roseX + Math.cos(angle) * reach, roseY + Math.sin(angle) * reach],
                [roseX + Math.cos(side) * 8, roseY + Math.sin(side) * 8],
                [roseX - Math.cos(side) * 8, roseY - Math.sin(side) * 8],
            ]);
        }
    },
};

// Frost Peak, Ridges, Aurora, Lakes, Peaks, Cabin, Snowman, Igloo
const peak = {
    under: (context: Paint, now: number) => {
        // An Aurora Drifting Over The North
        for (const [band, colour] of [
            [0, colours.good],
            [1, colours.accent],
            [2, colours.good],
        ] as const) {
            context.strokeStyle = alpha(colour, 0.1);
            context.lineWidth = 26 - band * 5;
            context.lineCap = "round";
            context.beginPath();
            for (let x = 60; x <= boardWidth - 60; x += 60) {
                const y = 112 + band * 22 + Math.sin(x / 210 + now / 2400 + band) * 16;
                if (x === 60) context.moveTo(x, y);
                else context.lineTo(x, y);
            }
            context.stroke();
        }
        // Ridges In The Far Corners
        for (const [x, y, size] of [
            [105, 250, 0.9],
            [330, 172, 0.7],
            [1590, 172, 0.7],
            [1815, 250, 0.9],
            [120, 1005, 0.8],
            [1800, 1005, 0.8],
        ]) {
            shape(context, terrain.rock, [
                [x, y - 110 * size],
                [x + 84 * size, y],
                [x - 84 * size, y],
            ]);
            shape(context, colours.textSoft, [
                [x, y - 110 * size],
                [x + 26 * size, y - 76 * size],
                [x + 6 * size, y - 84 * size],
                [x - 10 * size, y - 70 * size],
                [x - 26 * size, y - 76 * size],
            ]);
        }
    },
    water: (context: Paint) => {
        // Two Frozen Lakes Under Flagged Crossings
        for (const [x, y, tilt] of [
            [440, 402, -0.12],
            [1470, 742, 0],
        ]) {
            for (const [colour, radiusX, radiusY] of [
                [terrain.ice, 172, 84],
                [terrain.shallows, 132, 58],
            ] as const) {
                context.fillStyle = colour;
                context.beginPath();
                context.ellipse(x, y, radiusX, radiusY, tilt, 0, Math.PI * 2);
                context.fill();
            }
            context.strokeStyle = terrain.wave;
            context.lineWidth = strokes.hair;
            context.beginPath();
            for (const [fromX, fromY, toX, toY] of [
                [-110, -20, -60, -38],
                [40, 42, 104, 26],
                [-90, 34, -56, 50],
                [70, -46, 110, -24],
            ]) {
                context.moveTo(x + fromX, y + fromY);
                context.lineTo(x + toX, y + toY);
            }
            context.stroke();
        }
    },
    over: (context: Paint, now: number) => {
        // A Fishing Hole On Each Lake, A Rod Over It
        for (const [x, y] of [
            [330, 425],
            [1580, 760],
        ]) {
            context.fillStyle = colours.chrome;
            disc(context, x, y, 16, 9);
            context.fill();
            context.strokeStyle = terrain.trunk;
            context.lineWidth = strokes.thin;
            context.lineCap = "round";
            context.beginPath();
            context.moveTo(x + 30, y + 6);
            context.lineTo(x + 6, y - 26);
            context.stroke();
            context.strokeStyle = terrain.wave;
            context.lineWidth = strokes.hair;
            context.beginPath();
            context.moveTo(x + 6, y - 26);
            context.lineTo(x, y);
            context.stroke();
        }
        // Snowy Peaks Either Side Of The Summit Trail
        for (const [x, y, size] of [
            [880, 440, 0.6],
            [810, 450, 0.8],
            [1090, 455, 0.8],
            [1330, 455, 0.9],
            [1200, 470, 1.2],
        ]) {
            shape(context, terrain.rock, [
                [x, y - 100 * size],
                [x + 66 * size, y],
                [x - 66 * size, y],
            ]);
            shape(context, colours.text, [
                [x, y - 100 * size],
                [x + 22 * size, y - 66 * size],
                [x + 5 * size, y - 74 * size],
                [x - 9 * size, y - 62 * size],
                [x - 22 * size, y - 66 * size],
            ]);
        }
        // A Cabin In The Valley, Smoke Rising From Its Chimney
        block(context, terrain.timber, 784, 744, 72, 46, 4);
        block(context, terrain.timber, 836, 712, 12, 26, 2);
        shape(context, colours.text, [
            [770, 748],
            [820, 710],
            [870, 748],
        ]);
        block(context, colours.warning, 810, 762, 20, 16, 2);
        for (let puff = 0; puff < 3; puff++) {
            const rise = (now / 2600 + puff / 3) % 1;
            context.fillStyle = alpha("#ffffff", 0.16 * (1 - rise));
            disc(context, 842 + Math.sin(rise * 4 + puff) * 6, 706 - rise * 46, 6 + rise * 8);
            context.fill();
        }
        // A Snowman West Of The Cabin, Igloo East
        for (const [down, size] of [
            [0, 15],
            [-20, 11],
            [-36, 8],
        ]) {
            context.fillStyle = colours.text;
            disc(context, 600, 780 + down, size);
            context.fill();
        }
        shape(context, colours.warning, [
            [600, 742],
            [614, 745],
            [600, 748],
        ]);
        context.fillStyle = colours.text;
        context.beginPath();
        context.arc(1085, 770, 28, Math.PI, 0);
        context.closePath();
        context.fill();
        context.fillStyle = colours.chrome;
        context.beginPath();
        context.arc(1085, 770, 10, Math.PI, 0);
        context.closePath();
        context.fill();
    },
};

// Lost Temple, Pools, Pyramid, Torches, Gate, Heads, Gold
const temple = {
    under: (context: Paint, now: number) => {
        for (const [x, y] of [
            [420, 380],
            [1500, 380],
            [420, 720],
            [1500, 720],
        ]) {
            block(context, terrain.pool, x - 180, y - 100, 360, 200, 40);
            // Lily Pads Drift A Little
            for (const [alongX, alongY, size] of [
                [-70, -10, 13],
                [40, 22, 16],
                [96, -28, 11],
            ]) {
                context.fillStyle = terrain.leaf;
                context.beginPath();
                context.arc(x + alongX + Math.sin(now / 1700 + alongX) * 3, y + alongY, size, 0.5, Math.PI * 2);
                context.lineTo(x + alongX, y + alongY);
                context.fill();
            }
        }
        // A Crocodile In The South West Pool
        context.fillStyle = terrain.moss;
        disc(context, 520, 742, 34, 9);
        context.fill();
        for (const eye of [500, 518]) {
            context.fillStyle = terrain.leaf;
            disc(context, eye, 734, 6);
            context.fill();
            context.fillStyle = colours.warning;
            disc(context, eye, 733, 2.5);
            context.fill();
        }
    },
    over: (context: Paint, now: number) => {
        // The Pyramid In The Court, Gem On Top
        for (const [half, top, colour] of [
            [86, 596, terrain.moss],
            [64, 572, terrain.stone],
            [42, 548, terrain.slab],
            [22, 526, terrain.gold],
        ] as const) block(context, colour, 960 - half, top - 26, half * 2, 30, 5);
        context.fillStyle = colours.hover;
        context.fillRect(952, 524, 16, 76);
        drawGlow(context, 960, 494, 30 + Math.sin(now / 600) * 6, colours.accent);
        shape(context, colours.accent, [
            [960, 482],
            [970, 494],
            [960, 506],
            [950, 494],
        ]);
        // The Gate At The Start: Two Pillars And A Lintel
        for (const side of [-1, 1]) block(context, terrain.slab, 960 + side * 48 - 9, 837, 18, 74, 3);
        block(context, terrain.gold, 898, 827, 124, 14, 4);
        // Torches Burn At The Other Doors
        [
            [104, 514],
            [196, 514],
            [912, 167],
            [1008, 167],
            [1724, 514],
            [1816, 514],
        ].forEach(([x, y], index) => {
            block(context, terrain.timber, x - 4, y, 8, 26, 2);
            drawFlame(context, x, y, now, index * 1.7);
        });
        // Stone Heads Watch From The Corners
        for (const [x, y] of [
            [120, 225],
            [1800, 225],
            [120, 875],
            [1800, 875],
        ]) {
            block(context, terrain.slab, x - 26, y - 44, 52, 78, 14);
            block(context, terrain.stone, x - 30, y - 28, 60, 9, 3);
            context.fillStyle = colours.chrome;
            for (const side of [-1, 1]) {
                disc(context, x + side * 11, y - 12, 5, 6);
                context.fill();
            }
            block(context, terrain.stone, x - 5, y - 6, 10, 20, 3);
            block(context, colours.chrome, x - 12, y + 20, 24, 4, 2);
        }
        // Pots Of Gold Beside The Altar
        for (const [x, y] of [
            [850, 548],
            [1070, 548],
        ]) {
            block(context, terrain.timber, x - 12, y - 12, 24, 22, 8);
            context.fillStyle = terrain.gold;
            disc(context, x, y - 12, 11, 5);
            context.fill();
        }
    },
};

// Drawn Under Land, On It Before Bridges, Over Both
const landmarks: { [look in Look]: { under: (context: Paint, now: number) => void; water?: (context: Paint) => void; over: (context: Paint, now: number) => void } } = { cove, peak, temple };

// A Bridge Along A Trail, Planks, Ropes Or Flags
const drawBridge = (context: Paint, look: Look, from: Point, to: Point) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const [alongX, alongY] = [(to.x - from.x) / length, (to.y - from.y) / length];
    if (look === "peak") {
        context.strokeStyle = terrain.pack;
        context.lineWidth = 46;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
        context.stroke();
        for (let walked = 46; walked < length - 30; walked += 96) {
            const [x, y] = [from.x + alongX * walked - alongY * 32, from.y + alongY * walked + alongX * 32];
            block(context, terrain.trunk, x - 2, y - 24, 4, 26, 1);
            shape(context, colours.danger, [
                [x + 2, y - 24],
                [x + 16, y - 19],
                [x + 2, y - 14],
            ]);
        }
        return;
    }
    context.strokeStyle = terrain.plank;
    context.lineWidth = 9;
    context.lineCap = "butt";
    context.beginPath();
    for (let walked = 36; walked < length - 36; walked += 16) {
        context.moveTo(from.x + alongX * walked - alongY * 22, from.y + alongY * walked + alongX * 22);
        context.lineTo(from.x + alongX * walked + alongY * 22, from.y + alongY * walked - alongX * 22);
    }
    context.stroke();
    context.strokeStyle = terrain.trunk;
    context.lineWidth = strokes.thin;
    context.lineCap = "round";
    context.beginPath();
    for (const side of [-24, 24]) {
        context.moveTo(from.x + alongX * 30 - alongY * side, from.y + alongY * 30 + alongX * side);
        context.lineTo(to.x - alongX * 30 - alongY * side, to.y - alongY * 30 + alongX * side);
    }
    context.stroke();
};

// The Map, Ground, Land, Landmarks, Trees, Rocks, Paths, Bridges
export const drawScenery = (context: Paint, board: Board, now: number): void => {
    const ground = grounds[board.look];
    const land = board.trails.filter((trail) => !trail.bridge);
    context.fillStyle = ground.ground;
    context.fillRect(0, 0, boardWidth, boardHeight);
    // Specks On Open Ground, Waves, Snow Drifts, Leaves
    context.strokeStyle = ground.speck;
    context.lineWidth = strokes.hair;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    board.specks.forEach((speck, index) => {
        const sway = board.look === "cove" ? Math.sin(now / 1300 + index) * 5 : 0;
        context.moveTo(speck.x - 14 + sway, speck.y);
        context.quadraticCurveTo(speck.x + sway, speck.y - 8, speck.x + 14 + sway, speck.y);
    });
    context.stroke();
    landmarks[board.look].under(context, now);
    // Land Hugs Every Trail But Bridges, And Bridge Islets
    for (const [colour, width] of [
        [ground.band, bandWidth],
        [ground.shore, shoreWidth],
        [ground.land, landWidth],
    ] as const) {
        context.strokeStyle = colour;
        context.fillStyle = colour;
        context.lineWidth = width;
        context.beginPath();
        for (const trail of land) trail.points.forEach((point, index) => (index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y)));
        context.stroke();
        for (const islet of board.islets) {
            disc(context, board.spaces[islet].x, board.spaces[islet].y, width / 2);
            context.fill();
        }
    }
    // Land Everywhere A Board Fills Between Its Roads
    context.fillStyle = ground.land;
    for (const fill of board.fills) {
        context.beginPath();
        fill.forEach((corner, index) => (index ? context.lineTo(corner.x, corner.y) : context.moveTo(corner.x, corner.y)));
        context.closePath();
        context.fill();
    }
    // Tufts On The Land: Grass, Sparkles Or Cracks
    context.strokeStyle = ground.tuft;
    context.lineWidth = strokes.hair;
    context.beginPath();
    for (const tuft of board.tufts) {
        context.moveTo(tuft.x - 5, tuft.y);
        context.lineTo(tuft.x - 2, tuft.y - 7);
        context.moveTo(tuft.x + 1, tuft.y);
        context.lineTo(tuft.x + 4, tuft.y - 6);
    }
    context.stroke();
    landmarks[board.look].water?.(context);
    for (const trail of board.trails) if (trail.bridge) drawBridge(context, board.look, trail.points[0], trail.points.at(-1)!);
    landmarks[board.look].over(context, now);
    for (const prop of board.props) (prop.kind === 0 ? drawTree : drawStone)(context, board.look, prop.x, prop.y, prop.size);
    // The Paths Between Spaces, Dotted
    context.strokeStyle = colours.textFaint;
    context.lineWidth = strokes.bold;
    context.lineCap = "round";
    context.setLineDash([1, 15]);
    context.beginPath();
    for (const trail of land) trail.spaces.forEach((space, index) => (index ? context.lineTo(board.spaces[space].x, board.spaces[space].y) : context.moveTo(board.spaces[space].x, board.spaces[space].y)));
    context.stroke();
    context.setLineDash([]);
    context.globalAlpha = 1;
};

// Where No Tree Or Rock Grows
export const clearings: { [look in Look]: [x: number, y: number, radius: number][] } = {
    cove: [[1630, 395, 70]],
    peak: [
        [440, 402, 190],
        [1470, 742, 190],
        [845, 410, 100],
        [1090, 420, 80],
        [1200, 410, 110],
        [1330, 420, 85],
        [822, 745, 85],
        [600, 765, 50],
        [1085, 760, 50],
    ],
    temple: [[960, 550, 130]],
};

// How Far Scatter Keeps From A Trail's Line
export const beside = { near: 42, far: landWidth / 2 - 6, open: bandWidth / 2 + 30 };

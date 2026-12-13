// Scene Pieces Shared By Every Game Drawing A Place
import type { Positions } from "./Contract.ts";
import { seeded } from "./Random.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, strokes, terrain } from "./Theme.ts";
import type { Look } from "./CursorParty/TreasureMap.ts";

export type Paint = CanvasRenderingContext2D;
export type Spot = readonly [x: number, y: number];

export const disc = (context: Paint, colour: string, x: number, y: number, radiusX: number, radiusY = radiusX, tilt = 0): void => {
    context.fillStyle = colour;
    context.beginPath();
    context.ellipse(x, y, radiusX, radiusY, tilt, 0, Math.PI * 2);
    context.fill();
};

// A Filled Shape Through Its Corners
export const shape = (context: Paint, colour: string, corners: readonly Spot[]): void => {
    context.fillStyle = colour;
    context.beginPath();
    corners.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.closePath();
    context.fill();
};

export const block = (context: Paint, colour: string, x: number, y: number, width: number, height: number, radius = 2): void => {
    context.fillStyle = colour;
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
};

// Curves Through The Middles Of Its Corners
export const traceCurve = (context: Paint, corners: readonly Spot[]): void => {
    context.beginPath();
    context.moveTo(...corners[0]);
    for (let index = 1; index < corners.length - 1; index++) {
        const [corner, next] = [corners[index], corners[index + 1]];
        const last = index === corners.length - 2;
        context.quadraticCurveTo(corner[0], corner[1], last ? next[0] : (corner[0] + next[0]) / 2, last ? next[1] : (corner[1] + next[1]) / 2);
    }
    if (corners.length === 2) context.lineTo(...corners[1]);
};

export const line = (context: Paint, colour: string, width: number, corners: readonly Spot[], cap: CanvasLineCap = "round"): void => {
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.lineCap = cap;
    context.lineJoin = "round";
    traceCurve(context, corners);
    context.stroke();
};

// A Soft Closed Pool Through Its Corners
export const pool = (context: Paint, colour: string, corners: readonly Spot[]): void => {
    const middle = (index: number): Spot => {
        const [one, other] = [corners[index % corners.length], corners[(index + 1) % corners.length]];
        return [(one[0] + other[0]) / 2, (one[1] + other[1]) / 2];
    };
    context.fillStyle = colour;
    context.beginPath();
    context.moveTo(...middle(0));
    for (let index = 1; index <= corners.length; index++) context.quadraticCurveTo(...corners[index % corners.length], ...middle(index));
    context.fill();
};

export const shadow = (context: Paint, x: number, y: number, radius: number): void => disc(context, terrain.shadow, x + radius * 0.15, y, radius, radius * 0.3);

// A Road For Looks: Plain Earth, Never The Trail's Dots
export const road = (context: Paint, colour: string, width: number, corners: readonly Spot[]): void => {
    line(context, terrain.shadow, width + 6, corners, "butt");
    line(context, colour, width, corners, "butt");
};

export const house = (context: Paint, x: number, y: number, size: number, wall: string, roof: string, lit = false): void => {
    shadow(context, x, y, 30 * size);
    block(context, wall, x - 19 * size, y - 26 * size, 38 * size, 26 * size);
    block(context, terrain.shadow, x + 4 * size, y - 26 * size, 15 * size, 26 * size);
    shape(context, roof, [
        [x - 26 * size, y - 22 * size],
        [x - 14 * size, y - 46 * size],
        [x + 14 * size, y - 46 * size],
        [x + 26 * size, y - 22 * size],
    ]);
    shape(context, terrain.shadow, [
        [x - 26 * size, y - 22 * size],
        [x - 23 * size, y - 28 * size],
        [x + 23 * size, y - 28 * size],
        [x + 26 * size, y - 22 * size],
    ]);
    block(context, terrain.timber, x - 5 * size, y - 15 * size, 10 * size, 15 * size);
    for (const side of [-13, 13]) block(context, lit ? colours.warning : terrain.water, x + (side - 3) * size, y - 18 * size, 6 * size, 7 * size, 1);
};

// A Steepled Church, Its Cross On Top
export const church = (context: Paint, x: number, y: number, size: number, wall: string, roof: string, lit = false): void => {
    house(context, x + 18 * size, y, size, wall, roof, lit);
    block(context, wall, x - 24 * size, y - 54 * size, 22 * size, 54 * size);
    shape(context, roof, [
        [x - 28 * size, y - 52 * size],
        [x - 13 * size, y - 90 * size],
        [x + 2 * size, y - 52 * size],
    ]);
    disc(context, lit ? colours.warning : terrain.water, x - 13 * size, y - 40 * size, 5 * size);
    block(context, terrain.timber, x - 18 * size, y - 16 * size, 10 * size, 16 * size);
    block(context, colours.warning, x - 14 * size, y - 100 * size, 2.5 * size, 13 * size, 0);
    block(context, colours.warning, x - 17 * size, y - 96 * size, 8.5 * size, 2.5 * size, 0);
};

// A Mountain, Lit From The Left, Snow On Top
export const mountain = (context: Paint, x: number, y: number, size: number): void => {
    const top = y - 150 * size;
    shape(context, terrain.rock, [
        [x - 100 * size, y],
        [x - 46 * size, y - 74 * size],
        [x, top],
        [x + 52 * size, y - 84 * size],
        [x + 104 * size, y],
    ]);
    shape(context, terrain.crag, [
        [x + 8 * size, y],
        [x + 18 * size, y - 60 * size],
        [x, top],
        [x + 52 * size, y - 84 * size],
        [x + 104 * size, y],
    ]);
    shape(context, terrain.cap, [
        [x, top],
        [x - 34 * size, y - 98 * size],
        [x - 20 * size, y - 104 * size],
        [x - 10 * size, y - 88 * size],
        [x + 2 * size, y - 106 * size],
    ]);
    shape(context, terrain.capShade, [
        [x, top],
        [x + 2 * size, y - 106 * size],
        [x + 14 * size, y - 90 * size],
        [x + 22 * size, y - 108 * size],
        [x + 36 * size, y - 102 * size],
    ]);
    // Drifts Bury Its Foot
    for (const [alongX, wide, high] of [
        [-70, 48, 15],
        [0, 66, 21],
        [72, 50, 16],
    ]) disc(context, terrain.snow, x + alongX * size, y + 4 * size, wide * size, high * size);
};

export const tree = (context: Paint, look: Look, x: number, y: number, size: number): void => {
    shadow(context, x, y, 13 * size);
    if (look === "peak") {
        block(context, terrain.trunk, x - 2 * size, y - 8 * size, 4 * size, 8 * size, 0);
        for (const [top, half, base] of [
            [-30, 18, -4],
            [-42, 14, -18],
            [-52, 10, -32],
        ]) {
            shape(context, terrain.pine, [
                [x, y + top * size],
                [x + half * size, y + base * size],
                [x - half * size, y + base * size],
            ]);
            // Snow Lies On The Lit Side
            shape(context, terrain.cap, [
                [x, y + top * size],
                [x - half * size, y + base * size],
                [x - half * 0.3 * size, y + (base - 5) * size],
            ]);
        }
        return;
    }
    const high = look === "cove" ? 34 : 14;
    context.strokeStyle = terrain.trunk;
    context.lineCap = "round";
    context.lineWidth = 5 * size;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + 8 * size, y - (high / 2) * size, x + 4 * size, y - high * size);
    context.stroke();
    // Leaves Fan Out From The Top, Darker Ones Behind
    const top = { x: x + 4 * size, y: y - high * size };
    for (const [colour, turns, reach] of [
        [terrain.frond, [-3, -2.2, -0.9, -0.1, 0.5], 22],
        [terrain.leaf, [-2.6, -1.9, -1.2, -0.5, 0.2], 24],
    ] as const) {
        context.strokeStyle = colour;
        context.lineWidth = 6 * size;
        context.beginPath();
        for (const turn of turns) {
            context.moveTo(top.x, top.y);
            context.quadraticCurveTo(top.x + Math.cos(turn) * 16 * size, top.y + Math.sin(turn) * 16 * size - 6 * size, top.x + Math.cos(turn) * reach * size, top.y + Math.sin(turn) * 20 * size + 6 * size);
        }
        context.stroke();
    }
};

// A Rock, Or A Broken Pillar In The Temple
export const stone = (context: Paint, look: Look, x: number, y: number, size: number): void => {
    if (look === "temple") return pillar(context, x, y, 22 * size);
    shadow(context, x, y, 16 * size);
    disc(context, terrain.crag, x, y - 6 * size, 15 * size, 10 * size);
    disc(context, look === "peak" ? terrain.cap : terrain.rock, x - 3 * size, y - 10 * size, 10 * size, 6 * size);
};

export const pillar = (context: Paint, x: number, y: number, height: number): void => {
    shadow(context, x, y, 14);
    block(context, terrain.slab, x - 8, y - height, 16, height);
    block(context, terrain.shadow, x + 2, y - height, 6, height, 0);
    block(context, terrain.slab, x - 11, y - 5, 22, 6);
    block(context, terrain.moss, x - 11, y - height - 4, 22, 6);
};

export const torch = (context: Paint, x: number, y: number): void => {
    shadow(context, x, y, 9);
    block(context, terrain.timber, x - 3, y - 26, 6, 26);
    block(context, terrain.gold, x - 7, y - 30, 14, 6);
};

// A Flame That Flickers, With Its Glow
export const flame = (context: Paint, x: number, y: number, now: number, size = 1): void => {
    const flicker = 1 + 0.12 * Math.sin(now / 90 + x) + 0.08 * Math.sin(now / 53 + x * 2);
    drawGlow(context, x, y - 8 * size, 42 * flicker * size, terrain.gold);
    shape(context, colours.warning, [
        [x - 6 * size, y],
        [x, y - 22 * flicker * size],
        [x + 6 * size, y],
    ]);
    disc(context, terrain.cap, x, y - 4 * size, 2.5 * size);
};

// Puffs Rise, Widen And Fade
export const smoke = (context: Paint, x: number, y: number, now: number, size = 1): void => {
    for (let puff = 0; puff < 3; puff++) {
        const rise = (now / 3600 + puff / 3) % 1;
        disc(context, alpha("#ffffff", 0.2 * Math.sin(rise * Math.PI)), x + Math.sin(rise * 4 + puff) * 6 * size + rise * 12 * size, y - rise * 50 * size, (5 + rise * 10) * size);
    }
};

// A Leafy Round Tree, Lit From The Left
export const oak = (context: Paint, x: number, y: number, size: number): void => {
    shadow(context, x, y, 24 * size);
    block(context, terrain.trunk, x - 3.5 * size, y - 20 * size, 7 * size, 20 * size, 0);
    disc(context, terrain.frond, x + 4 * size, y - 36 * size, 24 * size, 22 * size);
    disc(context, terrain.frond, x - 13 * size, y - 28 * size, 15 * size, 13 * size);
    disc(context, terrain.leaf, x - 4 * size, y - 41 * size, 17 * size, 14 * size);
};

// A Street Lamp, Its Light Pooled Under It When lit
export const lamp = (context: Paint, x: number, y: number, height: number, lit = true): void => {
    shadow(context, x, y, 9);
    block(context, colours.chrome, x - 2.5, y - height, 5, height);
    block(context, colours.chrome, x - 8, y - height - 4, 16, 5);
    disc(context, lit ? colours.warning : terrain.slab, x, y - height - 8, 6, 7);
    if (lit) drawGlow(context, x, y - height - 8, height * 0.75, colours.warning);
};

// Still Stars Over A Night Sky, Thinner Toward Its Foot
export const stars = (context: Paint, seed: number, left: number, top: number, width: number, height: number, count: number): void => {
    const random = seeded(seed);
    for (let star = 0; star < count; star++) disc(context, alpha("#ffffff", 0.15 + random() * 0.45), left + random() * width, top + random() ** 1.6 * height, 0.8 + random() * 1.4);
};

// Dim Seated Heads In Rows, A Show's Crowd
export const crowd = (context: Paint, seed: number, left: number, top: number, width: number, rows: number, size: number): void => {
    const random = seeded(seed);
    for (let row = 0; row < rows; row++)
        for (let x = left + (row % 2) * size; x < left + width; x += size * 2) {
            const [spotX, spotY] = [x + (random() - 0.5) * size * 0.5, top + row * size * 1.5 + (random() - 0.5) * size * 0.4];
            const colour = alpha("#ffffff", 0.05 + random() * 0.06);
            disc(context, colour, spotX, spotY, size * 0.42);
            disc(context, colour, spotX, spotY + size * 0.95, size * 0.8, size * 0.6);
        }
};

// Bulbs Hung On A Cord, Twinkling When now Is Given
export const bulbs = (context: Paint, from: Spot, to: Spot, sag: number, count: number, now = 0): void => {
    const at = (share: number): Spot => [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share + Math.sin(share * Math.PI) * sag];
    line(context, colours.chrome, strokes.hair, [0, 0.25, 0.5, 0.75, 1].map(at));
    for (let bulb = 1; bulb < count; bulb++) {
        const [x, y] = at(bulb / count);
        const light = 0.6 + 0.4 * Math.sin(now / 600 + bulb * 2.1);
        drawGlow(context, x, y + 5, 14 + 10 * light, colours.warning);
        disc(context, alpha(colours.warning, 0.5 + light / 2), x, y + 5, 4);
    }
};

// Darker Toward The Edges, So The Middle Holds The Eye
export const vignette = (context: Paint, strength: number): void => {
    const shade = context.createRadialGradient(boardWidth / 2, boardHeight / 2, boardHeight * 0.45, boardWidth / 2, boardHeight / 2, boardWidth * 0.62);
    shade.addColorStop(0, "rgba(0, 0, 0, 0)");
    shade.addColorStop(1, `rgba(0, 0, 0, ${strength})`);
    context.fillStyle = shade;
    context.fillRect(0, 0, boardWidth, boardHeight);
};

// Colour Fill Between Two Heights
export const fadeDown = (context: Paint, from: number, to: number, ...stops: readonly string[]): CanvasGradient => {
    const fill = context.createLinearGradient(0, from, 0, to);
    stops.forEach((colour, index) => fill.addColorStop(index / (stops.length - 1), colour));
    return fill;
};

// Full Moon With Seas And A Wide Glow
export const moon = (context: Paint, x: number, y: number, radius: number): void => {
    drawGlow(context, x, y, radius * 5, terrain.slate);
    drawGlow(context, x, y, radius * 2, terrain.capShade);
    disc(context, terrain.cap, x, y, radius);
    for (const [alongX, alongY, size] of [
        [-0.38, -0.22, 0.26],
        [0.22, 0.34, 0.3],
        [0.42, -0.36, 0.15],
        [-0.22, 0.52, 0.13],
        [0.02, -0.6, 0.11],
    ]) disc(context, alpha(terrain.capShade, 0.7), x + alongX * radius, y + alongY * radius, size * radius, size * radius * 0.88);
};

// A Flat Bottomed Cloud, One Even Tone
export const cloud = (context: Paint, colour: string, x: number, y: number, size: number): void => {
    context.fillStyle = colour;
    context.beginPath();
    context.roundRect(x - 90 * size, y - 24 * size, 180 * size, 24 * size, 12 * size);
    for (const [alongX, up, radius] of [
        [-44, 26, 26],
        [-4, 38, 36],
        [42, 24, 24],
    ]) {
        context.moveTo(x + (alongX + radius) * size, y - up * size);
        context.arc(x + alongX * size, y - up * size, radius * size, 0, Math.PI * 2);
    }
    context.fill();
};

// A Box Filled From Tone To Tone, Top To Bottom
export const wash = (context: Paint, tones: readonly string[], x: number, y: number, width: number, height: number): void => {
    context.fillStyle = fadeDown(context, y, y + height, ...tones);
    context.fillRect(x, y, width, height);
};

// A Beam Widening As It Fades, Its Sides Soft
export const beam = (context: Paint, colour: string, strength: number, from: Spot, to: Spot, narrow: number, wide: number): void => {
    const gradient = context.createLinearGradient(...from, ...to);
    gradient.addColorStop(0, alpha(colour, strength / 3));
    gradient.addColorStop(1, alpha(colour, 0));
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [acrossX, acrossY] = [(to[1] - from[1]) / length / 2, (from[0] - to[0]) / length / 2];
    context.fillStyle = gradient;
    for (const share of [1.12, 0.96, 0.8, 0.6]) {
        context.beginPath();
        context.moveTo(from[0] + acrossX * narrow * share, from[1] + acrossY * narrow * share);
        context.lineTo(to[0] + acrossX * wide * share, to[1] + acrossY * wide * share);
        context.lineTo(to[0] - acrossX * wide * share, to[1] - acrossY * wide * share);
        context.lineTo(from[0] - acrossX * narrow * share, from[1] - acrossY * narrow * share);
        context.fill();
    }
};

// A Tuft Of Grass, Its Blades Fanned
export const tuft = (context: Paint, colour: string, x: number, y: number, size: number): void => {
    context.strokeStyle = colour;
    context.lineWidth = 2.5 * size;
    context.lineCap = "round";
    context.beginPath();
    for (const lean of [-11, -5, 1, 7, 12]) {
        context.moveTo(x + lean * 0.3 * size, y);
        context.quadraticCurveTo(x + lean * 0.4 * size, y - 9 * size, x + lean * size, y - (17 - Math.abs(lean) * 0.4) * size);
    }
    context.stroke();
};

// A Dark Spot Under Each Runner, Clear On Bright Ground
export const underfoot = (context: Paint, positions: Positions | undefined): void => {
    for (const [reach, strength] of [
        [34, 0.18],
        [26, 0.28],
    ]) {
        context.fillStyle = alpha(colours.chrome, strength);
        context.beginPath();
        for (const spot of Object.values(positions ?? {})) {
            if (!spot) continue;
            context.moveTo(spot.x + reach, spot.y + 2);
            context.arc(spot.x, spot.y + 2, reach, 0, Math.PI * 2);
        }
        context.fill();
    }
};

// A Four Pointed Sparkle
export const glint = (context: Paint, colour: string, x: number, y: number, reach: number): void => {
    context.fillStyle = colour;
    context.beginPath();
    for (let corner = 0; corner < 8; corner++) {
        const angle = (corner * Math.PI) / 4;
        const far = corner % 2 ? reach * 0.2 : reach;
        context.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
    }
    context.fill();
};

// Dust Ring, share Runs 0 To 1 As It Settles
export const dust = (context: Paint, colour: string, x: number, y: number, reach: number, share: number): void => {
    if (share < 0 || share >= 1) return;
    const random = seeded(Math.round(reach));
    const gone = 1 - (1 - share) ** 3;
    for (let puff = 0; puff < 26; puff++) {
        const angle = (puff * Math.PI) / 13 + random() * 0.4;
        const far = reach * (0.6 + gone * (0.2 + random() * 0.5));
        disc(context, alpha(colour, 0.26 * (1 - share)), x + Math.cos(angle) * far, y + Math.sin(angle) * far - Math.sin(share * Math.PI) * 14, reach * (0.08 + 0.14 * random() ** 2 + 0.1 * share));
    }
};

// Night Laid Over A Place Painted In Daylight
export const nightfall = (context: Paint, blue: number, dark: number): void => {
    for (const shade of [alpha(terrain.water, blue), alpha(colours.chrome, dark)]) {
        context.fillStyle = shade;
        context.fillRect(0, 0, boardWidth, boardHeight);
    }
};

// A Stone Fountain, Its Bowl On A Foot
export const fountain = (context: Paint, x: number, y: number, size: number): void => {
    disc(context, terrain.shadow, x + 6 * size, y + 10 * size, 66 * size, 42 * size);
    disc(context, terrain.crag, x, y + 6 * size, 60 * size, 37 * size);
    disc(context, terrain.slab, x, y, 60 * size, 36 * size);
    disc(context, terrain.pool, x, y + 2 * size, 49 * size, 28 * size);
    disc(context, terrain.shallows, x - 8 * size, y - 2 * size, 32 * size, 16 * size);
    block(context, terrain.crag, x - 6 * size, y - 34 * size, 12 * size, 36 * size, 3 * size);
    block(context, terrain.slab, x - 6 * size, y - 34 * size, 7 * size, 36 * size, 3 * size);
    disc(context, terrain.slab, x, y - 34 * size, 24 * size, 10 * size);
    disc(context, terrain.pool, x, y - 36 * size, 18 * size, 6 * size);
};

// Its Jets, As High As strength Says
export const spray = (context: Paint, x: number, y: number, size: number, now: number, strength = 1): void => {
    const high = (14 + 26 * strength + 3 * Math.sin(now / 170)) * size;
    context.strokeStyle = alpha(terrain.cap, 0.45);
    context.lineWidth = 2.5 * size;
    context.lineCap = "round";
    context.beginPath();
    for (const aside of [-38, -20, 20, 38]) {
        context.moveTo(x, y - 36 * size);
        context.quadraticCurveTo(x + aside * 0.6 * size, y - 36 * size - high * 1.4, x + aside * size, y + (Math.abs(aside) > 30 ? -2 : 8) * size);
    }
    context.stroke();
    for (let ripple = 0; ripple < 2; ripple++) {
        const grown = (now / 1400 + ripple / 2) % 1;
        context.strokeStyle = alpha(terrain.cap, 0.3 * (1 - grown));
        context.beginPath();
        context.ellipse(x, y + 2 * size, (18 + 28 * grown) * size, (9 + 17 * grown) * size, 0, 0, Math.PI * 2);
        context.stroke();
    }
};

// Dim Stands Round A Court, radiusAt Its Reach Each Way
export const stands = (context: Paint, seed: number, x: number, y: number, radiusAt: (angle: number) => number, rows: number, size: number): void => {
    const random = seeded(seed);
    const deep = size * 2.5;
    const trace = (out: number) => {
        context.beginPath();
        for (let step = 0; step < 240; step++) {
            const angle = (step * Math.PI) / 120;
            const reach = radiusAt(angle) + out;
            context.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
        }
        context.closePath();
    };
    // Every Step Darker The Farther Back
    for (let row = rows; row >= 0; row--) {
        trace(row * deep);
        context.fillStyle = terrain.shade;
        context.fill();
        context.fillStyle = alpha(colours.chrome, Math.min(0.88, 0.3 + row * 0.07));
        context.fill();
        context.strokeStyle = alpha(terrain.drift, 0.12);
        context.lineWidth = 2;
        context.stroke();
    }
    for (let row = 0; row < rows; row++) {
        let angle = random() * 0.1;
        while (angle < Math.PI * 2) {
            const reach = radiusAt(angle) + (row + 0.5) * deep;
            angle += ((random() < 0.07 ? 5 : 2.1) * size) / reach;
            const [headX, headY] = [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
            const colour = alpha("#ffffff", (0.06 + random() * 0.07) * Math.max(0.35, 1 - row * 0.05));
            disc(context, colour, headX, headY, size * 0.42);
            disc(context, colour, headX, headY + size * 0.8, size * 0.8, size * 0.55);
        }
    }
};

// The Finish Past x In Green, Its Line Chequered Marble
export const finishLine = (context: Paint, x: number): void => {
    const square = 24;
    context.fillStyle = colours.goodTonal;
    context.fillRect(x, 0, boardWidth - x, boardHeight);
    for (const [colour, odd] of [[terrain.capShade, 0], [colours.chrome, 1]] as const) {
        context.fillStyle = colour;
        context.beginPath();
        for (let row = 0; row * square < boardHeight; row++) context.rect(x + ((row + odd) % 2) * square, row * square, square, square);
        context.fill();
    }
};

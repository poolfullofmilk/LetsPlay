import type { Point } from "../../Contract.ts";
import { apart, clamp } from "../../Geometry.ts";
import { block, disc, line, ring, shape } from "../../Scenery.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { alpha, boardHeight, boardWidth, colours, drawGlow, drawStill, strokes, terrain } from "../../Theme.ts";
import type { Wanted } from "../../Toy/Toys.ts";
import { drawToy, hasToys, isFinding } from "../../Toy/Toys.ts";
import { drawDrops, drawPool } from "../../Toy/TrailProps.ts";

const litUp = (colour: string): string => {
    const tones = [1, 3, 5].map((at) => Math.min(255, parseInt(colour.slice(at, at + 2), 16) * 1.78));
    const grey = tones[0] * 0.213 + tones[1] * 0.715 + tones[2] * 0.072;
    return `#${tones.map((tone) => Math.round(clamp(grey + (tone - grey) * 1.45, 0, 255)).toString(16).padStart(2, "0")).join("")}`;
};
export const day = Object.fromEntries(Object.entries(terrain).map(([name, colour]) => [name, colour.startsWith("#") ? litUp(colour) : colour])) as { [name in keyof typeof terrain]: string };

export const placing = <Thing extends string>(map: string, things: Record<Thing, Omit<Wanted, "key">>) => {
    const others = (): Wanted[] => Object.entries<Omit<Wanted, "key">>(things).map(([name, thing]) => ({ key: `${map} ${name}`, ...thing }));
    return (context: Paint, thing: Thing, x: number, y: number, { turn = 0, size = 1, strength = 1, wide = 1, high = 1, skew = 0, under = 0, mirrors = true } = {}): void => {
        if (strength <= 0.01) return;
        const { box, build, floats } = things[thing];
        context.save();
        context.globalAlpha *= strength;
        if (under) disc(context, "rgba(24, 58, 110, 0.22)", x + 4, y + 1, under, under * 0.42);
        context.translate(x, y);
        context.rotate(turn);
        context.transform(wide, 0, skew, high, 0, 0);
        drawToy(context, `${map} ${thing}`, 0, 0, box, build, { size, steady: true, floats, mirrors, others });
        context.restore();
    };
};

export const shy = (since: number): number => (since < 700 ? since / 700 : since < 4500 ? 1 : Math.max(0, 1 - (since - 4500) / 1100));

export const eager = (joy: number): number => joy * Math.min(1, (1 - joy) * 12);

export const bird = (context: Paint, colour: string, x: number, y: number, flap: number, size = 1): void => {
    disc(context, colour, x, y + size, 4.6 * size, 2.8 * size);
    context.strokeStyle = colour;
    context.lineWidth = 3.2 * size;
    context.beginPath();
    context.moveTo(x - 11 * size, y - flap * size);
    context.quadraticCurveTo(x - 5 * size, y - 4 * size, x, y + size);
    context.quadraticCurveTo(x + 5 * size, y - 4 * size, x + 11 * size, y - flap * size);
    context.stroke();
};

const skins = ["#f6cfa4", "#d99c6c", "#a76f4a", "#ffdcb8"];
const hairs = ["#6b4a2f", "#e8b04b", "#3a2c34", "#b9532e", "#d8d3da"];
export const folk = (context: Paint, x: number, y: number, coat: string, hat: string, now: number, joy: number, size = 1): void => {
    const [own, luck] = [coat, hat].map((colour) => parseInt(colour.slice(1), 16));
    const [look, tall] = [(own + luck) % 4, size * (0.94 + (own % 5) * 0.035)];
    const hop = Math.abs(Math.sin(now / 150 + own)) * joy * 14 * size;
    const at = (alongX: number, up: number): Spot => [x + alongX * tall, y - hop - up * tall];
    const waves = (now + own * 13) % 8000 < 1500 ? -1 : 0;
    disc(context, "rgba(0, 0, 0, 0.2)", x, y, 8 * size, 3 * size);
    for (const side of [-1, 1]) line(context, coat, 3 * tall, joy > 0 || side === waves ? [at(side * 4, 14), at(side * 9, 23 + Math.sin(now / 90 + side) * 2)] : [at(side * 4, 14), at(side * 7, 7)]);
    drawStill(context, `folk ${coat} ${hat} ${size}`, [x, y - hop, 30, 46, 16], (still) => {
        still.scale(tall, tall);
        const hair = hairs[luck % hairs.length];
        for (const side of [-1, 1]) block(still, "#4a4152", side * 2.6 - 1.8, -6, 3.6, 6, 1.5);
        if (look === 1) block(still, hair, -6.4, -26, 12.8, 16, 5);
        if (look === 1) shape(still, coat, [[-4, -17], [4, -17], [8, -4], [-8, -4]], 3);
        else block(still, coat, look === 2 ? -6.8 : -5.5, -17, look === 2 ? 13.6 : 11, 13, 4.5);
        disc(still, skins[own % skins.length], 0, -21, 5.2);
        if (look === 2) shape(still, hair, [[-5, -20], [5, -20], [3, -12], [-3, -12]], 3);
        for (const eye of [-1.8, 1.8]) disc(still, "#3a2c34", eye, -21, 0.8, 1.1);
        if (look === 3) disc(still, hat, 0, -25, 10, 3);
        shape(still, hat, look === 1 ? [[-5.8, -22], [-4, -27.5], [4, -27.5], [5.8, -22]] : look === 2 ? [[-6, -23], [0, -34], [6, -23]] : [[-6.5, -22], [-4, look === 3 ? -31 : -28], [4, look === 3 ? -31 : -28], [6.5, -22]], 4);
        if (look === 1) for (const side of [-1, 1]) disc(still, "#ffffff", 4 + side * 2, -28, 2.2, 1.6, side * 0.5);
    });
};

export const onCurve = (corners: readonly Spot[], share: number): Spot => {
    const legs = corners.length - 2;
    const leg = Math.min(legs - 1, Math.floor(share * legs));
    const part = share * legs - leg;
    const [last, corner, next] = corners.slice(leg, leg + 3);
    const at = (axis: 0 | 1) => {
        const [from, to] = [leg ? (last[axis] + corner[axis]) / 2 : last[axis], leg < legs - 1 ? (corner[axis] + next[axis]) / 2 : next[axis]];
        return (1 - part) ** 2 * from + 2 * (1 - part) * part * corner[axis] + part ** 2 * to;
    };
    return [at(0), at(1)];
};

export const flowing = (context: Paint, now: number, corners: readonly Spot[]): void => {
    for (const [side, dash, pace] of [[-7, [20, 64], 15], [7, [30, 86], 19]] as const) {
        context.setLineDash(dash);
        context.lineDashOffset = -now / pace;
        line(context, "rgba(255, 255, 255, 0.4)", 3, corners.map(([x, y]) => [x + side, y] as const));
    }
    context.setLineDash([]);
};

export const snore = (context: Paint, x: number, y: number, now: number): void => {
    for (let each = 0; each < 2; each++) {
        const rise = (now / 3400 + each / 2) % 1;
        const [left, top, reach] = [x + rise * 15 + Math.sin(rise * 6) * 3, y - rise * 32, 4 + rise * 5];
        Object.assign(context, { strokeStyle: alpha("#ffffff", Math.sin(rise * Math.PI)), lineWidth: 2.4, lineCap: "round", lineJoin: "round" });
        context.beginPath();
        context.moveTo(left, top);
        context.lineTo(left + reach, top);
        context.lineTo(left, top + reach);
        context.lineTo(left + reach, top + reach);
        context.stroke();
    }
};

export const notes = (context: Paint, x: number, y: number, now: number, colour: string): void => {
    for (let each = 0; each < 2; each++) {
        const rise = (now / 2300 + each / 2) % 1;
        const [left, top, tone] = [x + (each ? 11 : -11) + Math.sin(rise * 7 + each) * 4, y - rise * 34, alpha(colour, Math.sin(rise * Math.PI))];
        disc(context, tone, left, top, 3.6, 2.8, -0.4);
        line(context, tone, 2, [[left + 3, top - 1], [left + 3, top - 11], [left + 8, top - 7]], "butt");
    }
};

export const fromHole = (context: Paint, x: number, y: number, wide: number, paint: () => void): void => {
    context.save();
    context.beginPath();
    context.ellipse(x, y, wide, wide * 0.4, 0, 0, Math.PI);
    context.lineTo(x - wide * 2, y - wide * 5);
    context.lineTo(x + wide * 2, y - wide * 5);
    context.clip();
    paint();
    context.restore();
};

export const splash = (context: Paint, tone: string, x: number, y: number, age: number): void => {
    const since = isFinding() ? 0.5 : age;
    if (since <= 0 || since >= 1) return;
    context.save();
    context.globalAlpha *= 1 - since ** 2;
    if (hasToys()) drawPool(context, tone === "#ffd98a" ? "lava" : "sea", tone, x, y, 7 + since * 19, 2.4 + since * 7);
    else ring(context, tone, 2.4, x, y, 6 + since * 18, 2 + since * 8);
    drawDrops(context, [`prop drop ${tone}`], x, y, 18, 22, 3.8, since, 7);
    context.restore();
};

export const gustAt = (now: number, x: number): number => Math.max(0, Math.sin(now / 3700 - x / 900)) ** 4;

export const spotsAlong = (from: Point, to: Point): { length: number; at: (walked: number, side: number) => Spot } => {
    const length = apart(to, from);
    const [alongX, alongY] = [(to.x - from.x) / length, (to.y - from.y) / length];
    return { length, at: (walked, side) => [from.x + alongX * walked - alongY * side, from.y + alongY * walked + alongX * side] };
};

export const woodenBridge = (context: Paint, from: Point, to: Point): void => {
    const { length, at } = spotsAlong(from, to);
    line(context, terrain.shadow, 46, [at(34, 0), at(length - 34, 0)], "butt");
    for (let walked = 36; walked < length - 34; walked += 13) line(context, terrain.plank, 9, [at(walked, -20), at(walked, 20)]);
    for (const side of [-24, 24]) {
        line(context, terrain.trunk, strokes.thin, [at(30, side), at(length - 30, side)]);
        for (let walked = 36; walked < length - 30; walked += 52) disc(context, terrain.trunk, ...at(walked, side), 4);
    }
};

const banks = (context: Paint, now: number, pace: number, colour: string) => {
    if (hasToys()) return;
    for (let bank = 0; bank < 4; bank++) {
        const x = ((now / pace + bank * 620) % (boardWidth + 900)) - 450;
        const y = 180 + bank * 230 + Math.sin(now / 9000 + bank) * 30;
        for (const [along, high, wide] of [[-120, 14, 170], [60, -18, 210], [190, 22, 140]]) disc(context, colour, x + along, y + high, wide, wide * 0.36);
    }
};
export const cloudShadows = (context: Paint, now: number): void => banks(context, now, 34, "rgba(0, 0, 0, 0.05)");
export const mist = (context: Paint, now: number): void => banks(context, now, 60, "rgba(255, 255, 255, 0.022)");

export const fallingLeaves = (context: Paint, now: number, tones: readonly string[], count = 14): void => {
    for (let leaf = 0; leaf < count; leaf++) {
        const fall = (now / (11000 + (leaf % 5) * 1300) + leaf * 0.31) % 1;
        const x = ((leaf * 283.7) % boardWidth) + Math.sin(now / 1300 + leaf) * 46;
        disc(context, tones[leaf % tones.length], x, fall * (boardHeight + 40) - 20, 6, 2.6, Math.sin(now / 700 + leaf) * 1.2);
    }
};

export const campfire = (context: Paint, x: number, y: number) => {
    disc(context, terrain.shadow, x, y + 1, 19, 8);
    for (const stoneAt of [-14, -7, 0, 7, 14]) disc(context, terrain.rock, x + stoneAt, y + 3 - Math.abs(stoneAt) * 0.3, 4.5, 3.5);
    line(context, terrain.trunk, 5, [[x - 10, y], [x + 9, y - 7]]);
    line(context, terrain.timber, 5, [[x + 10, y], [x - 9, y - 7]]);
};

export const ship = (context: Paint, x: number, y: number, size: number, heading: 1 | -1, flag: string, tones: { [name in "trunk" | "sail" | "timber" | "plank"]: string } = terrain): void => {
    const at = (alongX: number, alongY: number): Spot => [x + alongX * size * heading, y + alongY * size];
    for (const [mast, top] of [
        [-34, -86],
        [0, -112],
        [36, -88],
    ]) {
        line(context, tones.trunk, 4 * size, [at(mast, -8), at(mast, top)]);
        for (const [low, high, wide] of [
            [-24, -56, 30],
            [-58, top + 8, 22],
        ]) {
            shape(context, tones.sail, [at(mast - 4, high), at(mast + wide * 0.5, (low + high) / 2 - 4), at(mast - 4, low)], 10 * size);
        }
    }
    shape(context, tones.timber, [at(-72, -28), at(-48, -22), at(-44, -10), at(50, -10), at(84, -24), at(66, 18), at(-62, 18)], 14 * size);
    line(context, tones.plank, 4 * size, [at(-62, -2), at(62, -2)]);
    for (const port of [-36, -14, 8, 30]) disc(context, colours.chrome, ...at(port, 7), 3 * size);
    shape(context, flag, [at(0, -126), at(-22, -119), at(0, -112)]);
};

export const fading = (context: Paint, age: number, lasts: number, draw: (share: number) => void): void => {
    if (age >= lasts) return;
    context.save();
    context.globalAlpha *= Math.min(1, age / 500, (lasts - age) / 900);
    draw(age / lasts);
    context.restore();
};

export const petals = (context: Paint, now: number, age: number): void => fading(context, age, 7000, () => fallingLeaves(context, now * 2.2, ["#ff8fb8", "#ffd166", "#ff6f91", "#fff1f5"], 60));

export const warmRain = (context: Paint, now: number, age: number): void =>
    fading(context, age, 6000, () => {
        for (let drop = 0; drop < 110; drop++) {
            const [x, y] = [(drop * 197.3) % (boardWidth + 80), ((now * 0.9 + drop * 431.7) % (boardHeight + 60)) - 30];
            line(context, drop % 5 ? "rgba(178, 235, 255, 0.55)" : "rgba(255, 170, 190, 0.8)", 3, [[x, y], [x - 8, y + 28]]);
        }
    });

export const tide = (context: Paint, now: number, age: number): void =>
    fading(context, age, 5000, (share) => {
        for (const [row, colour] of ["rgba(120, 215, 245, 0.34)", "rgba(205, 244, 255, 0.4)"].entries()) {
            const reach = Math.sin(share * Math.PI) * (330 - row * 90);
            const crest = Array.from({ length: 49 }, (_, step): Spot => [step * 40, boardHeight - reach - Math.sin(step / 3 + now / 420 + row) * 18]);
            const water = context.createLinearGradient(0, boardHeight - reach - 18, 0, boardHeight - reach + 220);
            for (const [stop, strength] of [[0, 0.6], [0.35, 0.36], [1, 0.14]] as const) water.addColorStop(stop, `rgba(92, 214, 226, ${strength})`);
            context.fillStyle = hasToys() ? water : colour;
            context.beginPath();
            context.moveTo(0, boardHeight);
            for (const spot of crest) context.lineTo(...spot);
            context.lineTo(boardWidth, boardHeight);
            context.fill();
            if (hasToys()) for (const [down, width, strength, dash] of [[1, 9, 0.95, []], [14, 4, 0.8, [150, 34, 60, 22]], [28, 3, 0.55, [70, 60, 24, 40]], [50, 2, 0.4, [40, 110]]] as const) {
                context.setLineDash([...dash]);
                line(context, `rgba(255, 255, 255, ${strength})`, width, crest.map(([x, y]) => [x, y + down] as const));
            }
            context.setLineDash([]);
        }
    });

export const skyLanterns = (context: Paint, now: number, age: number): void =>
    fading(context, age, 8000, (share) => {
        for (let each = 0; each < 26; each++) {
            const x = ((each * 331.7) % boardWidth) + Math.sin(now / 1500 + each) * 18;
            const y = boardHeight + 60 - ((share * 1.5 + ((each * 0.37) % 1)) % 1.3) * (boardHeight + 160);
            const colour = ["#ff9f43", "#ff6b6b", "#feca57"][each % 3];
            drawGlow(context, x, y, 62, colour);
            block(context, colour, x - 14, y - 18, 28, 34, 11);
            block(context, "#fff3c4", x - 6, y - 8, 12, 18, 6);
        }
    });

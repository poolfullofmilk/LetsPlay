import { ease } from "../Theme.ts";
import { clamp } from "../Geometry.ts";
import { disc, shade } from "../Scenery.ts";
import { isRecording } from "../Toy/Record.ts";

type Vector = [x: number, y: number, z: number];

const corner = 0.47;
const spots: [x: number, y: number][][] = [
    [],
    [[0, 0]],
    [[-corner, -corner], [corner, corner]],
    [[-corner, -corner], [0, 0], [corner, corner]],
    [[-corner, -corner], [corner, -corner], [-corner, corner], [corner, corner]],
    [[-corner, -corner], [corner, -corner], [0, 0], [-corner, corner], [corner, corner]],
    [[-corner, -corner], [corner, -corner], [-corner, 0], [corner, 0], [-corner, corner], [corner, corner]],
];

const turnAbout = ([x, y, z]: Vector, [axisX, axisY, axisZ]: Vector, angle: number): Vector => {
    const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
    const along = (x * axisX + y * axisY + z * axisZ) * (1 - cosine);
    return [x * cosine + (axisY * z - axisZ * y) * sine + axisX * along, y * cosine + (axisZ * x - axisX * z) * sine + axisY * along, z * cosine + (axisX * y - axisY * x) * sine + axisZ * along];
};

const ivory = [[168, 255], [152, 252], [134, 243]];
const golden = [[158, 255], [96, 214], [14, 82]];
const shadeOf = (share: number, tones: readonly (readonly number[])[]) => `rgb(${tones.map(([dark, bright]) => Math.round(dark + (bright - dark) * Math.min(share, 1))).join(", ")})`;

const outlineOf = (corners: Vector[]): Vector[] => {
    const sorted = corners.toSorted((first, second) => first[0] - second[0] || first[1] - second[1]);
    const walk = (points: Vector[]) => {
        const kept: Vector[] = [];
        for (const point of points) {
            while (kept.length > 1 && (kept.at(-1)![0] - kept.at(-2)![0]) * (point[1] - kept.at(-2)![1]) - (kept.at(-1)![1] - kept.at(-2)![1]) * (point[0] - kept.at(-2)![0]) <= 0.01) kept.pop();
            kept.push(point);
        }
        return kept.slice(0, -1);
    };
    return [...walk(sorted), ...walk(sorted.toReversed())];
};

interface DiePose {
    x: number;
    y: number;
    size: number;
    spin: number;
    tilt: number;
    lift: number;
    balance?: number;
    whirl?: number;
    gold?: boolean;
}

const slant: Vector = [0.74, -0.58, 0.34];

const cornerOn = 0.62;
const onCorner = Math.acos(1 / Math.sqrt(3));
const above = 0.95;

const light: Vector = [-0.3, -0.5, 0.81];
const slope = Math.hypot(light[0], light[1]);
const glow = 0.06;
const shareAt = ([x, y, z]: Vector) => light[0] * x + light[1] * y + light[2] * z + glow;
const joined = (...parts: [share: number, vector: Vector][]): Vector => [0, 1, 2].map((axis) => parts.reduce((sum, [share, vector]) => sum + share * vector[axis], 0)) as Vector;

const rounding = 0.15;

export const drawDie = (context: CanvasRenderingContext2D, value: number, { x, y, size, spin, tilt, lift, balance = 0, whirl = 0, gold = false }: DiePose): void => {
    const tones = gold ? golden : ivory;
    const litAt = (vector: Vector) => shadeOf(shareAt(vector), tones);
    const half = size / 2;
    const round = size * rounding;
    const flat = half - round;
    const stood = (vector: Vector) => (balance ? turnAbout(turnAbout(vector, [Math.SQRT1_2, 0, Math.SQRT1_2], balance * onCorner), [0, 1, 0], whirl) : vector);
    const pose = (vector: Vector) => turnAbout(turnAbout(turnAbout(stood(vector), slant, spin), [0, 1, 0], cornerOn * tilt), [1, 0, 0], -Math.PI / 2 + (Math.PI / 2 - above) * tilt);
    const height = Math.min(1, lift / size);
    const reach = half * (1.9 + height * 0.5);
    shade(context, x, y, reach / 1.3, undefined, 0, 0.7 * (1 - height * 0.6));
    const others = [1, 2, 3, 4, 5, 6].filter((other) => other !== value && other !== 7 - value);
    const faces = (
        [
            [value, [0, -1, 0], [1, 0, 0], [0, 0, 1]],
            [7 - value, [0, 1, 0], [1, 0, 0], [0, 0, -1]],
            [others[0], [1, 0, 0], [0, 0, -1], [0, 1, 0]],
            [7 - others[0], [-1, 0, 0], [0, 0, 1], [0, 1, 0]],
            [others[1], [0, 0, 1], [1, 0, 0], [0, 1, 0]],
            [7 - others[1], [0, 0, -1], [-1, 0, 0], [0, 1, 0]],
        ] as [value: number, out: Vector, across: Vector, down: Vector][]
    )
        .map(([number, out, across, down]) => ({ number, out: pose(out), across: pose(across), down: pose(down) }))
        .filter((face) => face.out[2] > 0.001);
    const sides = [-flat, flat];
    const corners = sides.flatMap((across) => sides.flatMap((down) => sides.map((out) => pose([across, down, out]))));
    context.save();
    context.translate(x, y - lift);
    context.lineJoin = "round";
    const isPlain = typeof Path2D === "undefined" || isRecording(context);
    const fill = (colour: string | CanvasGradient, spread: number, trace: (path: CanvasPath) => void) => {
        context.fillStyle = context.strokeStyle = colour;
        context.lineWidth = spread;
        if (isPlain) {
            context.beginPath();
            trace(context);
            context.closePath();
            context.fill();
            context.stroke();
        } else {
            const path = new Path2D();
            trace(path);
            path.closePath();
            context.fill(path);
            context.stroke(path);
        }
    };
    const seam = size * 0.006;
    fill(shadeOf(0.3, tones), round * 2 - seam * 2, (path) => outlineOf(corners).forEach(([cornerX, cornerY]) => path.lineTo(cornerX, cornerY)));
    for (const [cornerX, cornerY, deep] of corners.toSorted((first, second) => first[2] - second[2])) {
        if (deep < -flat) continue;
        const ball = (path: CanvasPath) => path.arc(cornerX, cornerY, round - seam, 0, Math.PI * 2);
        const dome = context.createRadialGradient(cornerX, cornerY, 0, cornerX, cornerY, round);
        for (const share of [0, 0.4, 0.6, 0.75, 0.87, 0.95, 1]) dome.addColorStop(share, shadeOf(glow - slope + light[2] * Math.sqrt(1 - share * share), tones));
        fill(dome, seam, ball);
        const across = context.createLinearGradient(cornerX - (light[0] / slope) * round, cornerY - (light[1] / slope) * round, cornerX + (light[0] / slope) * round, cornerY + (light[1] / slope) * round);
        across.addColorStop(0, "#000000");
        across.addColorStop(1, `rgb(${tones.map(([dark, bright]) => Math.round((bright - dark) * slope * 2)).join(", ")})`);
        context.globalCompositeOperation = "lighter";
        fill(across, seam, ball);
        context.globalCompositeOperation = "source-over";
    }
    for (const { out, across, down } of faces) {
        for (const [side, along] of [[across, down], [joined([-1, across]), down], [down, across], [joined([-1, down]), across]]) {
            const bend = side[2] > 0 ? Math.PI / 4 : Math.atan2(out[2], -side[2]);
            const normals = [0, 1, 2, 3, 4].map((step) => joined([Math.cos((bend * step) / 4), out], [Math.sin((bend * step) / 4), side]));
            const long = Math.hypot(along[0], along[1]) || 1;
            const [awayX, awayY] = [along[1] / long, -along[0] / long];
            const offs = normals.map(([normalX, normalY]) => (normalX * awayX + normalY * awayY) * round);
            const span = offs[4] - offs[0];
            if (Math.abs(span) < 0.01) continue;
            const middle = joined([flat, out], [flat, side]);
            const shine = context.createLinearGradient(middle[0] + awayX * offs[0], middle[1] + awayY * offs[0], middle[0] + awayX * offs[4], middle[1] + awayY * offs[4]);
            normals.forEach((normal, step) => shine.addColorStop(clamp((offs[step] - offs[0]) / span, 0, 1), litAt(normal)));
            fill(shine, seam, (path) => {
                for (const [end, ring] of [[-flat, normals], [flat, normals.toReversed()]] as const) {
                    for (const normal of ring) {
                        const [edgeX, edgeY] = joined([1, middle], [round, normal], [end, along]);
                        path.lineTo(edgeX, edgeY);
                    }
                }
            });
        }
    }
    for (const { number, out, across, down } of faces) {
        const radius = number === 1 ? 0.26 : 0.18;
        const side = 1.006 - rounding * 2;
        context.save();
        context.transform(across[0] * half, across[1] * half, down[0] * half, down[1] * half, out[0] * half, out[1] * half);
        context.fillStyle = litAt(out);
        context.fillRect(-side, -side, side * 2, side * 2);
        context.restore();
        context.save();
        context.translate(size * 0.009, size * 0.012);
        context.transform(across[0] * half, across[1] * half, down[0] * half, down[1] * half, out[0] * half, out[1] * half);
        for (const [spotX, spotY] of spots[number]) disc(context, "rgba(255, 255, 255, 0.62)", spotX, spotY, radius);
        context.restore();
        context.save();
        context.transform(across[0] * half, across[1] * half, down[0] * half, down[1] * half, out[0] * half, out[1] * half);
        for (const [spotX, spotY] of spots[number]) {
            const dip = context.createRadialGradient(spotX, spotY, radius * 0.2, spotX, spotY, radius);
            for (const [share, colour] of number === 1 ? ([[0, "#c81e36"], [0.75, "#a3182b"], [1, "#7d1020"]] as const) : ([[0, "#2c2c34"], [0.75, "#1b1b21"], [1, "#0c0c0f"]] as const)) dip.addColorStop(share, colour);
            disc(context, dip, spotX, spotY, radius);
        }
        context.restore();
    }
    context.restore();
};

export const poseOf = (at: { x: number; y: number }, size: number, now: number, rolledAt: number | null, tumbleFor: number): DiePose => {
    if (rolledAt === null) return { ...at, size, spin: now / 1400, tilt: 1, lift: 6 + Math.sin(now / 420) * 5 };
    const share = clamp((now - rolledAt) / tumbleFor, 0, 1);
    const hop = share < 0.55 ? Math.sin((share / 0.55) * Math.PI) : share < 0.85 ? 0.28 * Math.sin(((share - 0.55) / 0.3) * Math.PI) : 0;
    return { ...at, size, spin: (1 - ease(share)) * Math.PI * -5, tilt: 1, lift: hop * size * 0.9 };
};

export const whirledOf = (at: { x: number; y: number }, size: number, age: number): DiePose => {
    const up = (share: number) => Math.sin(clamp(share, 0, 1) * Math.PI);
    const balance = ease(age / 260) * (1 - clamp((age - 680) / 180, 0, 1) ** 2);
    return { ...at, size, spin: 0, tilt: 1, lift: (0.21 * balance + 0.5 * up(age / 300) + 0.1 * up((age - 860) / 130)) * size, balance, whirl: (1 - ease(age / 860)) * Math.PI * -6, gold: age >= 860 };
};

// One Large Die In Three Dimensions, Turning, Tumbling And Settling
import { alpha, ease } from "../Theme.ts";

type Vector = [x: number, y: number, z: number];

// Where Each Face's Spots Sit, In Half Sides
const corner = 0.5;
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

// Warm Ivory, Lighter Toward The Light
const ivoryOf = (light: number) => {
    const share = Math.min(1, Math.max(0, light));
    return `rgb(${[[138, 252], [128, 246], [112, 232]].map(([dark, bright]) => Math.round(dark + (bright - dark) * share)).join(", ")})`;
};

// The Corners On The Outside, In Order Around It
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

// spin Turns It, tilt 0 Shows Only Its Top
export interface DiePose {
    x: number;
    y: number;
    size: number;
    spin: number;
    tilt: number;
    lift: number;
}

const slant: Vector = [0.74, -0.58, 0.34];

// Seen From Above On A Corner, Top Reads First
const cornerOn = 0.62;
const above = 0.95;

export const drawDie = (context: CanvasRenderingContext2D, value: number, { x, y, size, spin, tilt, lift }: DiePose): void => {
    const half = size / 2;
    const pose = (vector: Vector) => turnAbout(turnAbout(turnAbout(vector, slant, spin), [0, 1, 0], cornerOn * tilt), [1, 0, 0], -Math.PI / 2 + (Math.PI / 2 - above) * tilt);
    // Its Shadow Stays Down, Softer The Higher It Is
    const height = Math.min(1, lift / size);
    for (const [reach, strength] of [
        [1.02, 0.2],
        [0.86, 0.26],
    ]) {
        context.fillStyle = alpha("#000000", strength * (1 - height * 0.6));
        context.beginPath();
        context.ellipse(x, y + half * 1.04, half * reach * (1 + height * 0.3), half * reach * 0.36, 0, 0, Math.PI * 2);
        context.fill();
    }
    // The Number Rolled Ends On Top, Opposites Add To 7
    const others = [1, 2, 3, 4, 5, 6].filter((other) => other !== value && other !== 7 - value);
    const faces: [value: number, out: Vector, across: Vector, down: Vector][] = [
        [value, [0, -1, 0], [1, 0, 0], [0, 0, 1]],
        [7 - value, [0, 1, 0], [1, 0, 0], [0, 0, -1]],
        [others[0], [1, 0, 0], [0, 0, -1], [0, 1, 0]],
        [7 - others[0], [-1, 0, 0], [0, 0, 1], [0, 1, 0]],
        [others[1], [0, 0, 1], [1, 0, 0], [0, 1, 0]],
        [7 - others[1], [0, 0, -1], [-1, 0, 0], [0, 1, 0]],
    ];
    const shown = faces.map(([number, out, across, down]) => ({ number, out: pose(out), across: pose(across), down: pose(down) })).filter((face) => face.out[2] > 0.001);
    // Only The Outline Is Rounded, Faces Meet In Straight Edges
    const sides = [-half, half];
    const outline = outlineOf(sides.flatMap((across) => sides.flatMap((down) => sides.map((out) => pose([across, down, out])))));
    context.save();
    context.translate(x, y - lift);
    context.beginPath();
    context.moveTo((outline.at(-1)![0] + outline[0][0]) / 2, (outline.at(-1)![1] + outline[0][1]) / 2);
    outline.forEach(([cornerX, cornerY], index) => {
        const [nextX, nextY] = outline[(index + 1) % outline.length];
        context.arcTo(cornerX, cornerY, nextX, nextY, size * 0.09);
    });
    context.closePath();
    context.clip();
    for (const face of shown) {
        context.save();
        context.translate(face.out[0] * half, face.out[1] * half);
        context.transform(face.across[0] * half, face.across[1] * half, face.down[0] * half, face.down[1] * half, 0, 0);
        const lit = -0.3 * face.out[0] - 0.5 * face.out[1] + 0.8 * face.out[2];
        const shine = context.createLinearGradient(-1, -1, 1, 1);
        shine.addColorStop(0, ivoryOf(lit + 0.12));
        shine.addColorStop(1, ivoryOf(lit - 0.14));
        context.fillStyle = shine;
        // A Hair Wider, So No Gap Shows Between Faces
        context.fillRect(-1.01, -1.01, 2.02, 2.02);
        // Spots Sunk In, Lower Rim Lit, The One Red
        for (const [spotX, spotY] of spots[face.number]) {
            const reach = face.number === 1 ? 0.27 : 0.19;
            for (const [off, size, fill] of [[0.025, reach + 0.02, "rgba(255, 255, 255, 0.7)"], [0, reach, face.number === 1 ? "#a3182b" : "#17171b"], [-0.03, reach * 0.75, "rgba(0, 0, 0, 0.28)"]] as const) {
                context.beginPath();
                context.arc(spotX + off, spotY + off, size, 0, Math.PI * 2);
                context.fillStyle = fill;
                context.fill();
            }
        }
        context.restore();
    }
    context.restore();
};

// Waiting It Turns Slowly, Rolled It Hops, Tumbles And Settles
export const poseOf = (at: { x: number; y: number }, size: number, now: number, rolledAt: number | null, tumbleFor: number): DiePose => {
    if (rolledAt === null) return { ...at, size, spin: now / 1400, tilt: 1, lift: 6 + Math.sin(now / 420) * 5 };
    const share = Math.min(1, Math.max(0, (now - rolledAt) / tumbleFor));
    // Two Hops, The Second Lower, Then Still
    const hop = share < 0.55 ? Math.sin((share / 0.55) * Math.PI) : share < 0.85 ? 0.28 * Math.sin(((share - 0.55) / 0.3) * Math.PI) : 0;
    return { ...at, size, spin: (1 - ease(share)) * Math.PI * -5, tilt: 1, lift: hop * size * 0.9 };
};

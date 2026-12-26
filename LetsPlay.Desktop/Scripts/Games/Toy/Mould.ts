import { clamp, smooth } from "../Geometry.ts";

const kinds = { clay: 0, enamel: 1, wood: 2, painted: 3, felt: 4, metal: 5, water: 6, paper: 7, cotton: 8, sand: 9, glow: 10, cloth: 11, grass: 12, glass: 13, foliage: 14, stone: 15, sea: 16, floor: 17, sky: 18, ice: 19, shadow: 255 } as const;
export type Kind = keyof typeof kinds;
export type Vec = readonly [x: number, y: number, z: number];
export type Flat = readonly [x: number, y: number];
export type Rgba = readonly [red: number, green: number, blue: number, alpha: number];

export interface Skin {
    kind: Kind;
    colour: string;
    tint?: 0 | 1 | 2;
    along?: 0 | 1 | 2;
    glow?: number;
    turn?: number;
}

const parsed = new Map<string, Rgba>();
let reader: OffscreenCanvasRenderingContext2D | null = null;
export const rgbaOf = (colour: string): Rgba => {
    const known = parsed.get(colour);
    if (known) return known;
    const read = (): Rgba => {
        if (colour.startsWith("#")) {
            const wide = colour.length < 6 ? [...colour.slice(1)].map((digit) => digit + digit).join("") : colour.slice(1);
            const at = (place: number) => (wide.length > place ? parseInt(wide.slice(place, place + 2), 16) / 255 : 1);
            return [at(0), at(2), at(4), at(6)];
        }
        if (/^(color-mix|[a-z]+$)/.test(colour)) {
            reader ??= typeof OffscreenCanvas === "undefined" ? null : new OffscreenCanvas(1, 1).getContext("2d");
            if (!reader) return [0, 0, 0, 0];
            reader.fillStyle = colour;
            return rgbaOf(String(reader.fillStyle));
        }
        const [red = 0, green = 0, blue = 0, alpha = 1] = (colour.match(/[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
        const most = colour.startsWith("color") ? 1 : 255;
        return [red / most, green / most, blue / most, alpha];
    };
    if (parsed.size > 4000) parsed.clear();
    const rgba = read();
    parsed.set(colour, rgba);
    return rgba;
};
export const packed = ([red, green, blue]: Rgba | Vec, last: number): number => (Math.round(clamp(red, 0, 1) * 255) | (Math.round(clamp(green, 0, 1) * 255) << 8) | (Math.round(clamp(blue, 0, 1) * 255) << 16) | (last << 24)) >>> 0;

export type Frame = readonly number[];
export const still: Frame = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const joined = (first: Frame, then: Frame): Frame => {
    const frame: number[] = [];
    for (let row = 0; row < 12; row += 4)
        for (let column = 0; column < 4; column++) frame.push(first[row] * then[column] + first[row + 1] * then[column + 4] + first[row + 2] * then[column + 8] + (column === 3 ? first[row + 3] : 0));
    return frame;
};
export const moved = (x: number, y: number, z = 0): Frame => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
export const sized = (x: number, y = x, z = x): Frame => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
export const spun = (turn: number, axis: 0 | 1 | 2 = 2): Frame => {
    const [across, down] = [Math.cos(turn), Math.sin(turn)];
    return axis === 2 ? [across, -down, 0, 0, down, across, 0, 0, 0, 0, 1, 0] : axis === 0 ? [1, 0, 0, 0, 0, across, -down, 0, 0, down, across, 0] : [across, 0, down, 0, 0, 1, 0, 0, -down, 0, across, 0];
};
export const placed = (...frames: readonly Frame[]): Frame => frames.reduce(joined);

export type Ridge = readonly [reach: number, up: number, outward: number, upward: number];
export const eased = (points: readonly Flat[], round: number | readonly number[], steps = 3): Ridge[] => {
    const ridges: Ridge[] = [];
    const towards = (from: Flat, to: Flat): Flat => {
        const far = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
        return [(to[0] - from[0]) / far, (to[1] - from[1]) / far];
    };
    const add = (spot: Flat, way: Flat) => ridges.push([spot[0], spot[1], way[1], -way[0]]);
    points.forEach((spot, index) => {
        const [before, after] = [points[index - 1], points[index + 1]];
        if (!before) return void add(spot, towards(spot, after));
        if (!after) return void add(spot, towards(before, spot));
        const [comes, goes] = [towards(before, spot), towards(spot, after)];
        const most = Math.min(Math.hypot(spot[0] - before[0], spot[1] - before[1]), Math.hypot(after[0] - spot[0], after[1] - spot[1])) * 0.499;
        const cut = Math.min(most, typeof round === "number" ? round : round[index]);
        for (let step = 0; step <= steps; step++) {
            const share = step / steps;
            const rest = 1 - share;
            const at = (axis: 0 | 1) => rest * rest * (spot[axis] - comes[axis] * cut) + 2 * rest * share * spot[axis] + share * share * (spot[axis] + goes[axis] * cut);
            const way = [comes[0] * rest + goes[0] * share, comes[1] * rest + goes[1] * share] as const;
            const far = Math.hypot(...way) || 1;
            add([at(0), at(1)], [way[0] / far, way[1] / far]);
        }
    });
    return ridges;
};

const sidesFor = (reach: number, least = 8): number => clamp(Math.ceil(5.7 * Math.sqrt(Math.max(0.1, reach))), least, 128);

const chanceOf = (place: number): number => {
    const mixed = Math.imul(place ^ (place >>> 13), 1274126177);
    return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
};
export const lumps = (x: number, y: number, z: number): number => {
    const homeX = Math.floor(x);
    const homeY = Math.floor(y);
    const homeZ = Math.floor(z);
    const a = smooth(x - homeX);
    const b = smooth(y - homeY);
    const c = smooth(z - homeZ);
    const west = Math.imul(homeX, 374761393);
    const east = west + 374761393;
    const north = Math.imul(homeY, 668265263);
    const south = north + 668265263;
    const low = Math.imul(homeZ, 2147483647);
    const high = low + 2147483647;
    const line = (side: number) => chanceOf(west ^ side) * (1 - a) + chanceOf(east ^ side) * a;
    return (line(north ^ low) * (1 - b) + line(south ^ low) * b) * (1 - c) + (line(north ^ high) * (1 - b) + line(south ^ high) * b) * c - 0.5;
};

export const areaOf = (loop: readonly Flat[]): number => loop.reduce((sum, [x, y], index) => sum + x * loop[(index + 1) % loop.length][1] - loop[(index + 1) % loop.length][0] * y, 0) / 2;

interface Side {
    from: Flat;
    to: Flat;
    wind: number;
}
const acrossAt = ({ from: [fromX, fromY], to: [toX, toY] }: Side, y: number) => (y >= toY ? toX : y <= fromY ? fromX : fromX + ((toX - fromX) * (y - fromY)) / (toY - fromY));

const filled = (loops: readonly (readonly Flat[])[], quad: (one: Flat, other: Flat, third: Flat, fourth: Flat) => void): void => {
    const sides = loops.flatMap((loop) =>
        loop.flatMap((from, index): Side[] => {
            const to = loop[(index + 1) % loop.length];
            return from[1] === to[1] ? [] : from[1] < to[1] ? [{ from, to, wind: -1 }] : [{ from: to, to: from, wind: 1 }];
        }),
    ).sort((one, other) => one.from[1] - other.from[1]);
    const levels = [...new Set(loops.flatMap((loop) => loop.map(([, y]) => y)))].sort((one, other) => one - other);
    let active: Side[] = [];
    let open: { left: Side; right: Side; since: number }[] = [];
    const close = ({ left, right, since }: (typeof open)[number], y: number) => quad([acrossAt(left, since), since], [acrossAt(right, since), since], [acrossAt(right, y), y], [acrossAt(left, y), y]);
    let next = 0;
    levels.forEach((y, index) => {
        const below = levels[index + 1];
        active = active.filter(({ to }) => to[1] > y);
        while (next < sides.length && sides[next].from[1] <= y) active.push(sides[next++]);
        const found: typeof open = [];
        if (below !== undefined) {
            const middle = (y + below) / 2;
            const sorted = active.map((side) => ({ side, x: acrossAt(side, middle) })).sort((one, other) => one.x - other.x);
            let [wound, left]: [number, Side | null] = [0, null];
            for (const { side } of sorted) {
                wound += side.wind;
                if (wound > 0 && !left) left = side;
                else if (wound <= 0 && left) {
                    const kept = open.find((one) => one.left === left && one.right === side);
                    found.push(kept ?? { left, right: side, since: y });
                    left = null;
                }
            }
        }
        for (const one of open) if (!found.includes(one)) close(one, y);
        open = found;
    });
};

export class Mould {
    floats = new Float32Array(6 * 1024);
    #words = new Uint32Array(this.floats.buffer);
    faces = new Uint32Array(3 * 2048);
    corners = 0;
    ends = 0;
    lamp: Rgba | null = null;
    frame: Frame = still;
    #colour = 0;
    #kind = 0;
    isWet = false;

    within(frame: Frame, shape: () => void): void {
        const before = this.frame;
        this.frame = joined(before, frame);
        shape();
        this.frame = before;
    }

    sidesFor(reach: number, least = 8): number {
        const { frame } = this;
        return sidesFor(reach * Math.hypot(frame[0], frame[4], frame[8]), least);
    }

    wear({ kind, colour, tint = 0, along = 0, glow = 0, turn = 0 }: Skin): void {
        this.isWet ||= kind === "water" || kind === "sea" || kind === "ice";
        this.#colour = packed(rgbaOf(colour), tint);
        this.#kind = (kinds[kind] | (along << 8) | (Math.round(clamp(glow, 0, 1) * 255) << 16) | ((Math.round((turn / Math.PI) * 256) & 255) << 24)) >>> 0;
    }

    dye(colour: Vec): void {
        this.#colour = packed(colour, 0);
    }

    corner(x: number, y: number, z: number, outX: number, outY: number, outZ: number): number {
        if ((this.corners + 1) * 6 > this.floats.length) {
            const grown = new Float32Array(this.floats.length * 2);
            grown.set(this.floats);
            this.floats = grown;
            this.#words = new Uint32Array(grown.buffer);
        }
        const at = this.corners * 6;
        const { floats, frame } = this;
        let [wayX, wayY, wayZ] = [outX, outY, outZ];
        if (frame === still) {
            floats[at] = x;
            floats[at + 1] = y;
            floats[at + 2] = z;
        } else {
            const [a, b, c, e, f, g, i, j, k] = [frame[0], frame[1], frame[2], frame[4], frame[5], frame[6], frame[8], frame[9], frame[10]];
            floats[at] = a * x + b * y + c * z + frame[3];
            floats[at + 1] = e * x + f * y + g * z + frame[7];
            floats[at + 2] = i * x + j * y + k * z + frame[11];
            const [ownX, ownY, ownZ] = [outX / (a * a + e * e + i * i), outY / (b * b + f * f + j * j), outZ / (c * c + g * g + k * k)];
            wayX = a * ownX + b * ownY + c * ownZ;
            wayY = e * ownX + f * ownY + g * ownZ;
            wayZ = i * ownX + j * ownY + k * ownZ;
        }
        const far = 127 / (Math.sqrt(wayX * wayX + wayY * wayY + wayZ * wayZ) || 1);
        this.#words[at + 3] = (Math.round(wayX * far) & 255) | ((Math.round(wayY * far) & 255) << 8) | ((Math.round(wayZ * far) & 255) << 16);
        this.#words[at + 4] = this.#colour;
        this.#words[at + 5] = this.#kind;
        return this.corners++;
    }

    face(first: number, second: number, third: number): void {
        if (this.ends + 3 > this.faces.length) {
            const grown = new Uint32Array(this.faces.length * 2);
            grown.set(this.faces);
            this.faces = grown;
        }
        this.faces[this.ends++] = first;
        this.faces[this.ends++] = second;
        this.faces[this.ends++] = third;
    }

    trim(): void {
        [this.floats, this.faces] = [this.floats.slice(0, this.corners * 6), this.faces.slice(0, this.ends)];
        this.#words = new Uint32Array(this.floats.buffer);
    }

    foremost(ranges: readonly (readonly [low: number, high: number])[]): number {
        if (ranges.some(([low, high]) => high - low === Infinity)) return this.ends;
        if (!ranges.length) return 0;
        const { faces, floats, ends } = this;
        const rest = new Uint32Array(ends);
        let [front, back] = [0, 0];
        for (let at = 0; at < ends; at += 3) {
            const [one, two, three] = [faces[at], faces[at + 1], faces[at + 2]];
            const [first, second, third] = [floats[one * 6 + 2], floats[two * 6 + 2], floats[three * 6 + 2]];
            const isIn = ranges.some(([low, high]) => first >= low && second >= low && third >= low && first <= high && second <= high && third <= high);
            for (const corner of [one, two, three]) isIn ? (faces[front++] = corner) : (rest[back++] = corner);
        }
        faces.set(rest.subarray(0, back), front);
        return front;
    }

    weave(columns: number, rows: number, cornerOf: (column: number, row: number) => void, closed = false): void {
        const first = this.corners;
        for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) cornerOf(column, row);
        for (let row = 0; row < rows - 1; row++)
            for (let column = 0; column < (closed ? columns : columns - 1); column++) {
                const [here, next] = [first + row * columns + column, first + row * columns + ((column + 1) % columns)];
                this.face(here, next, here + columns);
                this.face(next, next + columns, here + columns);
            }
    }

    ball(skin: Skin, x: number, y: number, z: number, wide: number, deep = wide, high = wide): void {
        this.wear(skin);
        const sides = this.sidesFor(Math.max(wide, deep, high));
        const rings = Math.ceil(sides / 2) + 1;
        this.weave(
            sides,
            rings,
            (side, ring) => {
                const [turn, rise] = [(side / sides) * Math.PI * 2, (ring / (rings - 1) - 0.5) * Math.PI];
                const [outX, outY, outZ] = [Math.cos(turn) * Math.cos(rise), Math.sin(turn) * Math.cos(rise), Math.sin(rise)];
                this.corner(x + outX * wide, y + outY * deep, z + outZ * high, outX / wide, outY / deep, outZ / high);
            },
            true,
        );
    }

    blob(skin: Skin, x: number, y: number, z: number, wide: number, deep: number, high: number, rough: number, seed: number, fine = 1.6, sides = this.sidesFor(Math.max(wide, deep, high)) + 6): void {
        this.wear(skin);
        const rings = Math.ceil(sides / 2) + 1;
        const spots = new Float32Array(sides * rings * 3);
        for (let ring = 0; ring < rings; ring++) {
            const up = Math.sin((ring / (rings - 1) - 0.5) * Math.PI);
            const out = Math.sqrt(Math.max(0, 1 - up * up));
            for (let side = 0; side < sides; side++) {
                const turn = (side / sides) * Math.PI * 2;
                const outX = Math.cos(turn) * out;
                const outY = Math.sin(turn) * out;
                const swell = 1 + rough * (1.3 * lumps(outX * fine + seed, outY * fine, up * fine) + 0.7 * lumps(outX * fine * 2.3, outY * fine * 2.3 + seed, up * fine * 2.3));
                const at = (ring * sides + side) * 3;
                spots[at] = outX * wide * swell;
                spots[at + 1] = outY * deep * swell;
                spots[at + 2] = up * high * swell;
            }
        }
        this.weave(
            sides,
            rings,
            (side, ring) => {
                const at = (ring * sides + side) * 3;
                const isPole = ring === 0 || ring === rings - 1;
                if (isPole) return this.corner(x + spots[at], y + spots[at + 1], z + spots[at + 2], 0, 0, ring - 1);
                const east = (ring * sides + ((side + 1) % sides)) * 3;
                const west = (ring * sides + ((side + sides - 1) % sides)) * 3;
                const north = at + sides * 3;
                const south = at - sides * 3;
                const ax = spots[east] - spots[west];
                const ay = spots[east + 1] - spots[west + 1];
                const az = spots[east + 2] - spots[west + 2];
                const bx = spots[north] - spots[south];
                const by = spots[north + 1] - spots[south + 1];
                const bz = spots[north + 2] - spots[south + 2];
                this.corner(x + spots[at], y + spots[at + 1], z + spots[at + 2], ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
            },
            true,
        );
    }

    box(skin: Skin, x: number, y: number, z: number, wide: number, deep: number, high: number, round = 2): void {
        this.wear(skin);
        const [halfX, halfY, halfZ] = [wide / 2, deep / 2, high / 2];
        const soft = Math.min(round, halfX * 0.98, halfY * 0.98, halfZ * 0.98);
        const steps = soft > 5 ? 5 : soft > 2 ? 4 : 3;
        const first = this.corners;
        this.weave(
            steps * 4,
            steps * 2,
            (side, ring) => {
                const [quarter, share] = [Math.floor(side / steps), (side % steps) / (steps - 1)];
                const turn = (quarter + share) * (Math.PI / 2);
                const upper = ring >= steps;
                const rise = (upper ? (ring - steps) / (steps - 1) : ring / (steps - 1) - 1) * (Math.PI / 2);
                const [outX, outY, outZ] = [Math.cos(turn) * Math.cos(rise), Math.sin(turn) * Math.cos(rise), Math.sin(rise)];
                this.corner(x + (quarter === 0 || quarter === 3 ? 1 : -1) * (halfX - soft) + outX * soft, y + (quarter < 2 ? 1 : -1) * (halfY - soft) + outY * soft, z + halfZ + (upper ? 1 : -1) * (halfZ - soft) + outZ * soft, outX, outY, outZ);
            },
            true,
        );
        for (const ring of [0, steps * 2 - 1]) {
            const at = (quarter: number) => first + ring * steps * 4 + quarter * steps;
            this.face(at(0), at(1), at(2));
            this.face(at(0), at(2), at(3));
        }
    }

    lathe(skin: Skin, x: number, y: number, z: number, ridges: readonly Ridge[], sides = this.sidesFor(Math.max(...ridges.map(([reach]) => reach))), arc = Math.PI * 2): void {
        this.wear(skin);
        const whole = arc >= Math.PI * 2;
        this.weave(
            whole ? sides : sides + 1,
            ridges.length,
            (side, ring) => {
                const turn = (side / sides) * arc;
                const [reach, up, outward, upward] = ridges[ring];
                this.corner(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach, z + up, Math.cos(turn) * outward, Math.sin(turn) * outward, upward);
            },
            whole,
        );
    }

    post(skin: Skin, x: number, y: number, z: number, reach: number, high: number, round = 2, top = reach): void {
        this.lathe({ along: 2, ...skin }, x, y, z, eased([[0, 0], [reach, 0], [top, high], [0, high]], round));
    }

    tube(skin: Skin, spots: readonly Vec[], thick: number | ((share: number) => number), sides?: number): void {
        this.wear(skin);
        const reachOf = typeof thick === "number" ? () => thick : thick;
        const around = sides ?? this.sidesFor(reachOf(0.5), 6);
        let [lastX, lastY, lastZ] = [0, 0, 0];
        const wayFrom = (from: Vec, to: Vec): Vec => {
            const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) || 1;
            return [(to[0] - from[0]) / long, (to[1] - from[1]) / long, (to[2] - from[2]) / long];
        };
        const joints = spots.flatMap((spot, place): { place: number; way: Vec }[] => {
            const [from, to] = [spots[Math.max(0, place - 1)], spots[Math.min(spots.length - 1, place + 1)]];
            const [into, on] = [wayFrom(from, spot), wayFrom(spot, to)];
            const bend = Math.acos(clamp(into[0] * on[0] + into[1] * on[1] + into[2] * on[2], -1, 1));
            if (bend < 0.45 || bend > 3 || !Math.hypot(...into) || !Math.hypot(...on)) return [{ place, way: wayFrom(from, to) }];
            const steps = Math.ceil(bend / 0.55);
            return Array.from({ length: steps + 1 }, (_, step) => {
                const [before, after] = [Math.sin((1 - step / steps) * bend) / Math.sin(bend), Math.sin((step / steps) * bend) / Math.sin(bend)];
                return { place, way: [into[0] * before + on[0] * after, into[1] * before + on[1] * after, into[2] * before + on[2] * after] };
            });
        });
        const ways = joints.map(({ way: [wayX, wayY, wayZ] }) => {
            const along = wayX * lastX + wayY * lastY + wayZ * lastZ;
            const carried = [lastX - wayX * along, lastY - wayY * along, lastZ - wayZ * along];
            const [sideX, sideY, sideZ] = Math.hypot(...carried) > 0.1 ? carried : Math.abs(wayZ) > 0.9 ? [0, wayZ, -wayY] : [wayY, -wayX, 0];
            const far = (Math.hypot(sideX, sideY, sideZ) || 1) * (sideX * lastX + sideY * lastY + sideZ * lastZ < 0 ? -1 : 1);
            [lastX, lastY, lastZ] = [sideX / far, sideY / far, sideZ / far];
            return [wayX, wayY, wayZ, lastX, lastY, lastZ, lastY * wayZ - lastZ * wayY, lastZ * wayX - lastX * wayZ, lastX * wayY - lastY * wayX] as const;
        });
        const caps = 3;
        const rings = [...Array.from({ length: caps }, (_, step) => ({ place: 0, bend: (step / caps - 1) * (Math.PI / 2) })), ...joints.map((_, place) => ({ place, bend: 0 })), ...Array.from({ length: caps }, (_, step) => ({ place: joints.length - 1, bend: ((step + 1) / caps) * (Math.PI / 2) }))];
        this.weave(
            around,
            rings.length,
            (side, ring) => {
                const { place, bend } = rings[ring];
                const [wayX, wayY, wayZ, sideX, sideY, sideZ, upX, upY, upZ] = ways[place];
                const turn = (side / around) * Math.PI * 2;
                const [across, up, on] = [Math.cos(turn) * Math.cos(bend), Math.sin(turn) * Math.cos(bend), Math.sin(bend)];
                const [outX, outY, outZ] = [sideX * across + upX * up + wayX * on, sideY * across + upY * up + wayY * on, sideZ * across + upZ * up + wayZ * on];
                const reach = reachOf(joints[place].place / Math.max(1, spots.length - 1));
                const [x, y, z] = spots[joints[place].place];
                this.corner(x + outX * reach, y + outY * reach, z + outZ * reach, outX, outY, outZ);
            },
            true,
        );
    }

    sheet(skin: Skin, columns: number, rows: number, spotOf: (across: number, down: number) => Vec, turned = 1): void {
        this.wear(skin);
        const small = 0.01;
        this.weave(columns, rows, (column, row) => {
            const [across, down] = [column / (columns - 1), row / (rows - 1)];
            const here = spotOf(across, down);
            const [east, west, south, north] = [spotOf(Math.min(1, across + small), down), spotOf(Math.max(0, across - small), down), spotOf(across, Math.min(1, down + small)), spotOf(across, Math.max(0, down - small))];
            const [ax, ay, az] = [east[0] - west[0], east[1] - west[1], east[2] - west[2]];
            const [bx, by, bz] = [south[0] - north[0], south[1] - north[1], south[2] - north[2]];
            this.corner(...here, (ay * bz - az * by) * turned, (az * bx - ax * bz) * turned, (ax * by - ay * bx) * turned);
        });
    }

    slab(skin: Skin, loops: readonly (readonly Flat[])[], z: number, high: number, round: number, steps = round > 4 ? 4 : 3, under = true): void {
        this.wear(skin);
        if (!loops.length || loops[0].length < 3) return;
        const soft = Math.min(round, high);
        const walls = loops.map((loop, index) => {
            const ordered = areaOf(loop) > 0 === !index ? loop : loop.toReversed();
            const outs = ordered.map(([x, y], place): readonly [number, number, number] => {
                const [before, after] = [ordered[(place + ordered.length - 1) % ordered.length], ordered[(place + 1) % ordered.length]];
                const [inFar, outFar] = [Math.hypot(x - before[0], y - before[1]) || 1, Math.hypot(after[0] - x, after[1] - y) || 1];
                const [inX, inY, outX, outY] = [(y - before[1]) / inFar, (before[0] - x) / inFar, (after[1] - y) / outFar, (x - after[0]) / outFar];
                const far = Math.hypot(inX + outX, inY + outY) || 1;
                const [wayX, wayY] = [(inX + outX) / far, (inY + outY) / far];
                return [wayX, wayY, Math.min(1.8, 1 / Math.max(0.3, wayX * inX + wayY * inY))];
            });
            this.weave(
                ordered.length,
                steps + 2,
                (place, ring) => {
                    const bend = ring ? ((ring - 1) / steps) * (Math.PI / 2) : 0;
                    const [x, y] = ordered[place];
                    const [outX, outY, stretch] = outs[place];
                    const drawn = soft * (1 - Math.cos(bend)) * stretch;
                    this.corner(x - outX * drawn, y - outY * drawn, ring ? z + high - soft + soft * Math.sin(bend) : z, outX * Math.cos(bend), outY * Math.cos(bend), Math.sin(bend));
                },
                true,
            );
            return { ordered, top: ordered.map(([x, y], place): Flat => [x - outs[place][0] * soft * outs[place][2], y - outs[place][1] * soft * outs[place][2]]) };
        });
        const cap = (flat: readonly (readonly Flat[])[], up: number, side: number) =>
            filled(flat, (...spots) => {
                const [one, two, three, four] = spots.map(([x, y]) => this.corner(x, y, up, 0, 0, side));
                this.face(one, side > 0 ? two : three, side > 0 ? three : two);
                this.face(one, side > 0 ? three : four, side > 0 ? four : three);
            });
        cap(walls.map(({ top }) => top), z + high, 1);
        if (under) cap(walls.map(({ ordered }) => ordered), z, -1);
    }
}

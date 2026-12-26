import { areaOf } from "./Mould.ts";
import type { Flat } from "./Mould.ts";

export type Turned = readonly [a: number, b: number, c: number, d: number, e: number, f: number];
const upright: Turned = [1, 0, 0, 1, 0, 0];

export class Outlines implements CanvasPath {
    loops: { spots: Flat[]; closed: boolean }[] = [];
    turned: () => Turned;
    #at: Flat = [0, 0];

    constructor(turned: () => Turned = () => upright) {
        this.turned = turned;
    }

    #spot(x: number, y: number): Flat {
        const [a, b, c, d, e, f] = this.turned();
        return [a * x + c * y + e, b * x + d * y + f];
    }

    #grain(): number {
        const [a, b] = this.turned();
        return Math.hypot(a, b);
    }

    beginPath(): void {
        this.loops = [];
    }

    moveTo(x: number, y: number): void {
        this.loops.push({ spots: [this.#spot(x, y)], closed: false });
        this.#at = [x, y];
    }

    lineTo(x: number, y: number): void {
        const loop = this.loops.at(-1);
        if (!loop || loop.closed) return this.moveTo(x, y);
        loop.spots.push(this.#spot(x, y));
        this.#at = [x, y];
    }

    closePath(): void {
        const loop = this.loops.at(-1);
        if (loop) loop.closed = true;
    }

    quadraticCurveTo(bendX: number, bendY: number, x: number, y: number): void {
        const [fromX, fromY] = this.#at;
        this.bezierCurveTo(fromX + (2 / 3) * (bendX - fromX), fromY + (2 / 3) * (bendY - fromY), x + (2 / 3) * (bendX - x), y + (2 / 3) * (bendY - y), x, y);
    }

    bezierCurveTo(firstX: number, firstY: number, secondX: number, secondY: number, x: number, y: number): void {
        if (!this.loops.length) this.moveTo(firstX, firstY);
        const [fromX, fromY] = this.#at;
        const long = (Math.hypot(firstX - fromX, firstY - fromY) + Math.hypot(secondX - firstX, secondY - firstY) + Math.hypot(x - secondX, y - secondY)) * this.#grain();
        const steps = Math.min(24, Math.max(3, Math.ceil(Math.sqrt(long) * 1.1)));
        for (let step = 1; step <= steps; step++) {
            const share = step / steps;
            const rest = 1 - share;
            const [a, b, c, d] = [rest ** 3, 3 * rest * rest * share, 3 * rest * share * share, share ** 3];
            this.lineTo(a * fromX + b * firstX + c * secondX + d * x, a * fromY + b * firstY + c * secondY + d * y);
        }
    }

    ellipse(x: number, y: number, wide: number, high: number, tilt: number, from: number, to: number, back = false): void {
        const around = Math.PI * 2;
        const sweep = Math.abs(to - from) >= around - 1e-6 ? (back ? -around : around) : back ? -((((from - to) % around) + around) % around) : (((to - from) % around) + around) % around;
        const steps = Math.min(96, Math.max(6, Math.ceil((Math.abs(sweep) / around) * 5.5 * Math.sqrt(Math.max(1, Math.max(wide, high) * this.#grain())))));
        const isWhole = Math.abs(sweep) >= around - 1e-6;
        const loop = this.loops.at(-1);
        if (!loop || loop.closed) this.loops.push({ spots: [], closed: false });
        const [across, up] = [Math.cos(tilt), Math.sin(tilt)];
        for (let step = 0; step <= steps - Number(isWhole); step++) {
            const turn = from + (sweep * step) / steps;
            const [alongX, alongY] = [Math.cos(turn) * wide, Math.sin(turn) * high];
            this.lineTo(x + alongX * across - alongY * up, y + alongX * up + alongY * across);
        }
        if (isWhole && this.loops.at(-1)!.spots.length <= steps + 1) this.closePath();
    }

    arc(x: number, y: number, reach: number, from: number, to: number, back = false): void {
        this.ellipse(x, y, reach, reach, 0, from, to, back);
    }

    rect(x: number, y: number, wide: number, high: number): void {
        this.moveTo(x, y);
        for (const [cornerX, cornerY] of [[x + wide, y], [x + wide, y + high], [x, y + high]]) this.lineTo(cornerX, cornerY);
        this.closePath();
    }

    roundRect(x: number, y: number, wide: number, high: number, radii: number | DOMPointInit | (number | DOMPointInit)[] = 0): void {
        const list = (Array.isArray(radii) ? radii : [radii]).map((radius) => (typeof radius === "number" ? radius : (radius.x ?? 0)));
        const [first = 0, second = first, third = first, fourth = second] = list;
        const most = Math.min(Math.abs(wide), Math.abs(high)) / 2;
        const quarter = Math.PI / 2;
        this.loops.push({ spots: [], closed: false });
        for (const [cornerX, cornerY, radius, from] of [[x, y, first, Math.PI], [x + wide, y, second, -quarter], [x + wide, y + high, third, 0], [x, y + high, fourth, quarter]]) {
            const round = Math.min(most, Math.max(0, radius));
            if (round < 0.05) this.lineTo(cornerX, cornerY);
            else this.arc(cornerX + (cornerX === x ? round : -round), cornerY + (cornerY === y ? round : -round), round, from, from + quarter);
        }
        this.closePath();
    }

    arcTo(bendX: number, bendY: number, x: number, y: number): void {
        this.quadraticCurveTo(bendX, bendY, x, y);
    }
}

export const thinned = (spots: readonly Flat[], least = 0.4): Flat[] => {
    const kept: Flat[] = [];
    for (const spot of spots) {
        const last = kept.at(-1);
        if (!last || Math.hypot(spot[0] - last[0], spot[1] - last[1]) > least) kept.push(spot);
    }
    while (kept.length > 3 && Math.hypot(kept[0][0] - kept.at(-1)![0], kept[0][1] - kept.at(-1)![1]) <= least) kept.pop();
    return kept;
};

export const isInside = (loop: readonly Flat[], x: number, y: number): boolean => {
    let inside = false;
    let before = loop[loop.length - 1];
    for (const spot of loop) {
        if (spot[1] > y !== before[1] > y && x < ((before[0] - spot[0]) * (y - spot[1])) / (before[1] - spot[1]) + spot[0]) inside = !inside;
        before = spot;
    }
    return inside;
};

export const edgeFrom = (loop: readonly Flat[], x: number, y: number): number => {
    let best = Infinity;
    for (let index = 0; index < loop.length; index++) {
        const [[ax, ay], [bx, by]] = [loop[index], loop[(index + 1) % loop.length]];
        const [alongX, alongY] = [bx - ax, by - ay];
        const share = Math.min(1, Math.max(0, ((x - ax) * alongX + (y - ay) * alongY) / (alongX * alongX + alongY * alongY || 1)));
        best = Math.min(best, (ax + alongX * share - x) ** 2 + (ay + alongY * share - y) ** 2);
    }
    return Math.sqrt(best);
};

export const evened = (loops: readonly Flat[][]): Flat[][] =>
    loops.map((loop, index) => {
        const depth = loops.reduce((sum, other, place) => sum + Number(place !== index && isInside(other, ...loop[0])), 0);
        return areaOf(loop) > 0 === (depth % 2 === 0) ? loop : loop.toReversed();
    });

export const nested = (loops: readonly Flat[][]): Flat[][][] => {
    const sorted = [...loops].sort((one, other) => Math.abs(areaOf(other)) - Math.abs(areaOf(one)));
    const groups: Flat[][][] = [];
    for (const loop of sorted) {
        const home = groups.find(([outer]) => areaOf(outer) > 0 !== areaOf(loop) > 0 && isInside(outer, ...loop[0]));
        if (home) home.push(loop);
        else groups.push([loop]);
    }
    return groups;
};

export const grownLoop = (loop: readonly Flat[], grown: number): Flat[] => {
    const ordered = areaOf(loop) > 0 ? loop : loop.toReversed();
    return thinned(
        ordered.flatMap(([x, y], index) => {
            const [before, after] = [ordered[(index + ordered.length - 1) % ordered.length], ordered[(index + 1) % ordered.length]];
            const [comes, goes] = [Math.atan2(y - before[1], x - before[0]), Math.atan2(after[1] - y, after[0] - x)];
            const swing = Math.atan2(Math.sin(goes - comes), Math.cos(goes - comes));
            const bend = swing < -3.1415 ? Math.PI : swing;
            const steps = bend > 0.2 ? Math.ceil(bend / 0.35) : 0;
            return Array.from({ length: steps + 1 }, (_, step): Flat => {
                const out = (steps ? comes + (bend * step) / steps : comes + bend / 2) - Math.PI / 2;
                return [x + Math.cos(out) * grown, y + Math.sin(out) * grown];
            });
        }),
        grown * 0.05,
    );
};

export class Field {
    readonly far: Float32Array;
    readonly left: number;
    readonly top: number;
    readonly cell: number;
    readonly columns: number;
    readonly rows: number;

    constructor(left: number, top: number, wide: number, high: number, cell: number, empty = 1e4) {
        [this.left, this.top, this.cell] = [left, top, cell];
        [this.columns, this.rows] = [Math.ceil(wide / cell) + 1, Math.ceil(high / cell) + 1];
        this.far = new Float32Array(this.columns * this.rows).fill(empty);
    }

    near([fromX, fromY]: Flat, [toX, toY]: Flat, reach: number, thick = 0, isFlatFrom = false, isFlatTo = false): void {
        const { far, left, top, cell, columns, rows } = this;
        const [alongX, alongY] = [toX - fromX, toY - fromY];
        const long = alongX * alongX + alongY * alongY || 1;
        const [low, high] = [Math.max(0, Math.floor((Math.min(fromX, toX) - reach - left) / cell)), Math.min(columns - 1, Math.ceil((Math.max(fromX, toX) + reach - left) / cell))];
        const [first, last] = [Math.max(0, Math.floor((Math.min(fromY, toY) - reach - top) / cell)), Math.min(rows - 1, Math.ceil((Math.max(fromY, toY) + reach - top) / cell))];
        for (let row = first; row <= last; row++)
            for (let column = low; column <= high; column++) {
                const x = left + column * cell - fromX;
                const y = top + row * cell - fromY;
                const along = (x * alongX + y * alongY) / long;
                const share = Math.min(1, Math.max(0, along));
                const offX = x - alongX * share;
                const offY = y - alongY * share;
                const past = isFlatFrom || isFlatTo ? Math.sqrt(long) * Math.max(isFlatFrom ? -along : -1, isFlatTo ? along - 1 : -1) : -Infinity;
                const away = Math.max(past, Math.sqrt(offX * offX + offY * offY) - thick);
                const at = row * columns + column;
                if (away < far[at]) far[at] = away;
            }
    }

    static of(loops: readonly Flat[][], left: number, top: number, wide: number, high: number, cell: number): Field {
        const field = new Field(left, top, wide, high, cell);
        const { far, columns, rows } = field;
        const winds = new Int16Array(far.length);
        for (const loop of loops)
            loop.forEach((from, index) => {
                const to = loop[(index + 1) % loop.length];
                field.near(from, to, cell * 3);
                const [low, high] = from[1] < to[1] ? [from, to] : [to, from];
                for (let row = Math.max(0, Math.ceil((low[1] - top) / cell)); row < rows && top + row * cell < high[1]; row++) {
                    const crossing = low[0] + ((high[0] - low[0]) * (top + row * cell - low[1])) / (high[1] - low[1]);
                    const column = Math.max(0, Math.ceil((crossing - left) / cell));
                    if (column < columns) winds[row * columns + column] += from[1] < to[1] ? 1 : -1;
                }
            });
        for (let row = 0; row < rows; row++)
            for (let column = 0, wound = 0; column < columns; column++) {
                const at = row * columns + column;
                wound += winds[at];
                if (wound) far[at] = -far[at];
            }
        return field;
    }

    soften(room: number, most: number): void {
        const { far, columns, rows } = this;
        for (let at = 0; at < far.length; at++) far[at] = Math.min(most, Math.max(-most, far[at]));
        const line = new Float32Array(Math.max(columns, rows));
        const smooth = (from: number, step: number, count: number) => {
            for (let place = 0; place < count; place++) line[place] = far[from + place * step];
            let sum = 0;
            for (let place = -room; place <= room; place++) sum += line[Math.max(0, place)];
            for (let place = 0; place < count; place++) {
                far[from + place * step] = sum / (room * 2 + 1);
                sum += line[Math.min(count - 1, place + room + 1)] - line[Math.max(0, place - room)];
            }
        };
        for (let pass = 0; pass < 2; pass++) {
            for (let row = 0; row < rows; row++) smooth(row * columns, 1, columns);
            for (let column = 0; column < columns; column++) smooth(column, columns, rows);
        }
    }

    contours(level = 0, slack = 0.35): Flat[][] {
        const { far, left, top, cell, columns, rows } = this;
        const next = new Map<number, number>();
        const at = (column: number, row: number) => (column < 0 || row < 0 || column >= columns || row >= rows ? 1e4 : far[row * columns + column]) - level;
        const wide = columns + 2;
        const along = (column: number, row: number, down: boolean) => ((row + 1) * wide + column + 1) * 2 + Number(down);
        for (let row = -1; row < rows; row++)
            for (let column = -1; column < columns; column++) {
                if (row >= 0 && column >= 0 && row < rows - 1 && column < columns - 1) {
                    const place = row * columns + column;
                    const inner = Number(far[place] < level) + Number(far[place + 1] < level) + Number(far[place + columns] < level) + Number(far[place + columns + 1] < level);
                    if (!inner || inner === 4) continue;
                }
                const corners = [at(column, row), at(column + 1, row), at(column + 1, row + 1), at(column, row + 1)];
                const code = corners.reduce((sum, corner, index) => sum + (corner < 0 ? 1 << index : 0), 0);
                if (!code || code === 15) continue;
                const [north, east, south, west] = [along(column, row, false), along(column + 1, row, true), along(column, row + 1, false), along(column, row, true)];
                const isFull = corners[0] + corners[1] + corners[2] + corners[3] < 0;
                const links = [[], [north, west], [east, north], [east, west], [south, east], isFull ? [north, east, south, west] : [north, west, south, east], [south, north], [south, west], [west, south], [north, south], isFull ? [east, south, west, north] : [east, north, west, south], [east, south], [west, east], [north, east], [west, north], []][code];
                for (let link = 0; link < links.length; link += 2) next.set(links[link], links[link + 1]);
            }
        const spotOf = (edge: number): Flat => {
            const down = edge % 2;
            const place = edge >> 1;
            const [column, row] = [(place % wide) - 1, Math.floor(place / wide) - 1];
            const [one, other] = [at(column, row), at(column + 1 - down, row + down)];
            const share = Math.min(1, Math.max(0, Math.abs(one) > 9e3 ? 1 : Math.abs(other) > 9e3 ? 0 : one / (one - other)));
            return [left + (column + (down ? 0 : share)) * cell, top + (row + (down ? share : 0)) * cell];
        };
        const loops: Flat[][] = [];
        while (next.size) {
            const loop: Flat[] = [];
            for (let edge = next.keys().next().value; edge !== undefined; ) {
                loop.push(spotOf(edge));
                const after = next.get(edge);
                next.delete(edge);
                edge = after !== undefined && next.has(after) ? after : undefined;
            }
            const kept = straightened(thinned(loop, cell * 0.15), slack);
            if (kept.length > 2) loops.push(kept);
        }
        return loops;
    }
}

const shapes = new Map<string, readonly Flat[][]>();
const once = (name: string, loops: readonly (readonly Flat[])[], make: () => Flat[][]): Flat[][] => {
    const [homeX, homeY] = loops[0][0];
    let key = name;
    for (const loop of loops) {
        key += "|";
        for (const [x, y] of loop) key += `${Math.round((x - homeX) * 8)},${Math.round((y - homeY) * 8)} `;
    }
    const known = shapes.get(key);
    if (known) return known.map((loop) => loop.map(([x, y]) => [x + homeX, y + homeY]));
    const made = make();
    if (shapes.size > 4000) shapes.clear();
    shapes.set(key, made.map((loop) => loop.map(([x, y]) => [x - homeX, y - homeY])));
    return made;
};

const dashed = (line: readonly Flat[], pattern: readonly number[], begun: number): Flat[][] => {
    const whole = pattern.reduce((sum, part) => sum + part, 0) || 1;
    let [place, left] = [0, ((begun % whole) + whole) % whole];
    for (; left >= pattern[place]; place = (place + 1) % pattern.length) left -= pattern[place];
    left = Math.max(0.5, pattern[place] - left);
    const parts: Flat[][] = place % 2 ? [] : [[line[0]]];
    for (let index = 1; index < line.length; index++) {
        const [[fromX, fromY], [toX, toY]] = [line[index - 1], line[index]];
        const long = Math.hypot(toX - fromX, toY - fromY);
        let gone = 0;
        while (long - gone > left) {
            gone += left;
            const spot: Flat = [fromX + ((toX - fromX) * gone) / long, fromY + ((toY - fromY) * gone) / long];
            if (place % 2) parts.push([spot]);
            else parts.at(-1)!.push(spot);
            place = (place + 1) % pattern.length;
            left = Math.max(0.5, pattern[place]);
        }
        left -= long - gone;
        if (place % 2 === 0) parts.at(-1)!.push([toX, toY]);
    }
    return parts.filter((part) => part.length > 1);
};

export const stroked = (lines: readonly (readonly Flat[])[], width: number, isFlat: boolean, pattern: readonly number[], begun: number): Flat[][] => {
    const half = width / 2;
    const parts = pattern.length ? lines.flatMap((line) => dashed(line, pattern, begun)) : lines;
    const loops: Flat[][] = [];
    const bent: (readonly Flat[])[] = [];
    for (const part of parts) {
        const line = thinned(part, Math.max(0.3, width * 0.06));
        const isClosed = line.length > 2 && Math.hypot(part.at(-1)![0] - part[0][0], part.at(-1)![1] - part[0][1]) < 0.01;
        if (isClosed) line.push(line[0]);
        if (line.length === 1) line.push([line[0][0] + 0.05, line[0][1]]);
        const [first, last] = [line[0], line.at(-1)!];
        const long = Math.hypot(last[0] - first[0], last[1] - first[1]);
        if (isClosed || (line.length > 2 && line.some(([x, y]) => Math.abs((last[0] - first[0]) * (y - first[1]) - (last[1] - first[1]) * (x - first[0])) > long * width * 0.04 + 0.01))) {
            bent.push(line);
            continue;
        }
        const turn = Math.atan2(last[1] - first[1], last[0] - first[0]);
        const steps = isFlat && long > width * 0.3 ? 1 : Math.max(4, Math.ceil(Math.sqrt(half) * 2.2));
        const end = ([x, y]: Flat, from: number) =>
            Array.from({ length: steps + 1 }, (_, step): Flat => {
                const way = from + (Math.PI * step) / steps;
                return [x + Math.cos(way) * half, y + Math.sin(way) * half];
            });
        loops.push([...end(last, turn - Math.PI / 2), ...end(first, turn + Math.PI / 2)]);
    }
    if (!bent.length) return loops;
    return [...loops, ...once(`${width} ${isFlat}`, bent, () => {
        const cell = Math.min(8, Math.max(1.4, width / 4.5));
        const [left, top, right, bottom] = boundsOf(bent);
        const rim = half + cell * 2;
        const field = new Field(left - rim, top - rim, right - left + rim * 2, bottom - top + rim * 2, cell);
        for (const line of bent) {
            const isCapped = isFlat && line[0] !== line.at(-1);
            for (let index = 1; index < line.length; index++) field.near(line[index - 1], line[index], half + cell * 1.6, half, isCapped && index === 1, isCapped && index === line.length - 1);
        }
        return field.contours();
    })];
};

const straightened = (loop: readonly Flat[], slack: number): Flat[] => {
    if (loop.length < 8) return [...loop];
    const keep = new Uint8Array(loop.length + 1);
    const spot = (index: number) => loop[index % loop.length];
    const half = loop.length >> 1;
    const open = [[0, half], [half, loop.length]];
    keep[0] = keep[half] = 1;
    while (open.length) {
        const [from, to] = open.pop()!;
        const [[ax, ay], [bx, by]] = [spot(from), spot(to)];
        const long = Math.hypot(bx - ax, by - ay) || 1;
        let [most, place] = [slack, 0];
        for (let index = from + 1; index < to; index++) {
            const [x, y] = spot(index);
            const off = Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / long;
            if (off > most || to - from > 12 && !place) [most, place] = [Math.max(off, most), index];
        }
        if (!place) continue;
        keep[place] = 1;
        open.push([from, place], [place, to]);
    }
    return loop.filter((_, index) => keep[index]);
};

export const boundsOf = (loops: readonly (readonly Flat[])[]): readonly [left: number, top: number, right: number, bottom: number] => {
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const loop of loops) for (const [x, y] of loop) [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
    return [left, top, right, bottom];
};

export const holds = (loops: readonly Flat[][], x: number, y: number): boolean => loops.reduce((inside, loop) => inside !== isInside(loop, x, y), false);
export const roundOf = (loop: readonly Flat[]): number => loop.reduce((sum, [x, y], at) => sum + Math.hypot(x - loop[(at + 1) % loop.length][0], y - loop[(at + 1) % loop.length][1]), 0);
export const shareIn = (loops: readonly Flat[][], isHome: (x: number, y: number) => boolean): number => {
    const side = areaOf(loops[0]) > 0 ? 1.2 : -1.2;
    let [inside, all] = [0, 0];
    for (const loop of loops)
        loop.forEach(([x, y], at) => {
            const [alongX, alongY] = [loop[(at + 1) % loop.length][0] - x, loop[(at + 1) % loop.length][1] - y];
            const long = Math.hypot(alongX, alongY) || 1;
            const steps = Math.ceil(long / 12);
            for (let step = 0.5; step < steps; step++, all++) inside += Number(isHome(x + (alongX * step) / steps - (alongY / long) * side, y + (alongY * step) / steps + (alongX / long) * side));
        });
    return inside / all;
};
export const joined = (loops: readonly Flat[][]): Flat[][] => {
    const [left, top, right, bottom] = boundsOf(loops);
    const [wide, high] = [right - left, bottom - top];
    const cell = Math.min(6, Math.max(1.2, Math.sqrt((wide * high) / 250000)));
    const field = Field.of(loops.map((loop) => (areaOf(loop) > 0 ? loop : loop.toReversed())), left - cell * 2, top - cell * 2, wide + cell * 4, high + cell * 4, cell);
    return field.contours(0.05).filter((loop) => Math.abs(areaOf(loop)) > 12);
};

export const without = (loops: readonly Flat[][], hole: readonly Flat[][]): Flat[][] => {
    const [left, top, right, bottom] = boundsOf(loops);
    const [wide, high, area] = [right - left, bottom - top, Math.abs(areaOf(loops[0]))];
    const cell = Math.max(Math.min(6, Math.max(1.2, (0.8 * area) / roundOf(loops[0]))), Math.sqrt((wide * high) / 250000));
    const room = [left - cell * 2, top - cell * 2, wide + cell * 4, high + cell * 4, cell] as const;
    const [field, limit] = [Field.of(loops, ...room), Field.of(hole, ...room)];
    limit.far.forEach((far, at) => (field.far[at] = Math.max(field.far[at], -far)));
    return field.contours().filter((loop) => Math.abs(areaOf(loop)) > 12);
};

const isLeft = ([fromX, fromY]: Flat, [toX, toY]: Flat, [x, y]: Flat) => (toX - fromX) * (y - fromY) > (toY - fromY) * (x - fromX);
const isCut = ([from, to]: readonly [Flat, Flat], one: Flat, other: Flat) => isLeft(from, to, one) !== isLeft(from, to, other) && isLeft(one, other, from) !== isLeft(one, other, to);

export const crossed = (loops: readonly Flat[][], home: readonly Flat[][]): Flat[][] => {
    const [one, other] = [boundsOf(loops), boundsOf(home)];
    const [left, top, right, bottom] = [Math.max(one[0], other[0]), Math.max(one[1], other[1]), Math.min(one[2], other[2]), Math.min(one[3], other[3])];
    if (left >= right || top >= bottom) return [];
    const isBox = home.length === 1 && home[0].length < 9 && home[0].every(([x, y]) => Math.min(x - other[0], other[2] - x) < 1 && Math.min(y - other[1], other[3] - y) < 1);
    if (isBox && one[0] >= other[0] && one[1] >= other[1] && one[2] <= other[2] && one[3] <= other[3]) return [...loops];
    return once("in", [...loops, ...home], () => {
        const cell = Math.min(8, Math.max(1.5, Math.sqrt((right - left) * (bottom - top)) / 70));
        if (!isBox) {
            const away = Math.max(4, cell);
            const near: (readonly [Flat, Flat])[] = [];
            for (const loop of home)
                loop.forEach((spot, at) => {
                    const next = loop[(at + 1) % loop.length];
                    if (Math.max(spot[0], next[0]) > one[0] - away && Math.min(spot[0], next[0]) < one[2] + away && Math.max(spot[1], next[1]) > one[1] - away && Math.min(spot[1], next[1]) < one[3] + away) near.push([spot, next]);
                });
            const isTouched = near.some(([[x, y]]) => x > one[0] - away && x < one[2] + away && y > one[1] - away && y < one[3] + away);
            if (!isTouched && near.every((edge) => loops.every((loop) => loop.every((spot, at) => edgeFrom(edge, ...spot) > away && !isCut(edge, spot, loop[(at + 1) % loop.length]))))) return holds(home, ...loops[0][0]) ? [...loops] : [];
        }
        const room = [left - cell * 2, top - cell * 2, right - left + cell * 4, bottom - top + cell * 4, cell] as const;
        const [field, limit] = [Field.of(loops, ...room), Field.of(home, ...room)];
        limit.far.forEach((far, at) => (field.far[at] = Math.max(field.far[at], far)));
        return field.contours();
    });
};

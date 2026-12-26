import type { Point } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { strokesOf } from "../MiniGames/Pictures.ts";
import { gloss } from "./Clay.ts";
import { flatToy, toned } from "./Front.ts";
import type { Mould, Vec } from "./Mould.ts";
import { moved, placed, sized } from "./Mould.ts";
import type { Wanted } from "./Toys.ts";

type Loop = readonly Point[];
const [cell, count, margin] = [1.25, 87, 3];
const nodes = count * count;
const spotOf = (place: number): number => place * cell - margin;
const ink = "#453a35";

const insideOf = (loop: Loop): Uint8Array => {
    const inside = new Uint8Array(nodes);
    for (let row = 1; row < count - 1; row++) {
        const y = spotOf(row) + 0.004;
        const crossed: (readonly [x: number, way: number])[] = [];
        loop.forEach((from, index) => {
            const to = loop[(index + 1) % loop.length];
            if (from.y > y !== to.y > y) crossed.push([from.x + ((to.x - from.x) * (y - from.y)) / (to.y - from.y), to.y > y ? 1 : -1]);
        });
        crossed.sort(([one], [other]) => one - other);
        crossed.reduce((wind, [x, way], index) => {
            if (wind + way && crossed[index + 1]) for (let column = Math.max(1, Math.ceil((x + margin) / cell)); column <= Math.min(count - 2, (crossed[index + 1][0] + margin) / cell); column++) inside[row * count + column] = 1;
            return wind + way;
        }, 0);
    }
    return inside;
};

const nearest = (loops: readonly Loop[], x: number, y: number): readonly [number, number] => {
    let [best, atX, atY] = [Infinity, x, y];
    for (const loop of loops)
        for (let index = 0; index < loop.length; index++) {
            const [from, to] = [loop[index], loop[(index + 1) % loop.length]];
            const [wayX, wayY] = [to.x - from.x, to.y - from.y];
            const share = clamp(((x - from.x) * wayX + (y - from.y) * wayY) / (wayX * wayX + wayY * wayY || 1), 0, 1);
            const [spotX, spotY] = [from.x + wayX * share, from.y + wayY * share];
            const far = (spotX - x) ** 2 + (spotY - y) ** 2;
            if (far < best) [best, atX, atY] = [far, spotX, spotY];
        }
    return [atX, atY];
};

const topAt = (tops: Float32Array, x: number, y: number): number => {
    const [across, down] = [clamp((x + margin) / cell, 0, count - 1.01), clamp((y + margin) / cell, 0, count - 1.01)];
    const [column, row] = [Math.floor(across), Math.floor(down)];
    const at = row * count + column;
    const [shareX, shareY] = [across - column, down - row];
    return (tops[at] * (1 - shareX) + tops[at + 1] * shareX) * (1 - shareY) + (tops[at + count] * (1 - shareX) + tops[at + count + 1] * shareX) * shareY;
};

const pillow = (mould: Mould, tone: string, loops: readonly Loop[], tops: Float32Array, most: number): void => {
    const inside = insideOf(loops[0]);
    for (const hole of loops.slice(1)) insideOf(hole).forEach((is, spot) => is && (inside[spot] = 0));
    const inner: number[] = [];
    inside.forEach((is, spot) => is && inner.push(spot));
    const swell = new Float32Array(nodes);
    for (let round = 0; round < 80; round++) for (const spot of inner) swell[spot] += 1.86 * ((swell[spot - 1] + swell[spot + 1] + swell[spot - count] + swell[spot + count] + cell * cell) / 4 - swell[spot]);
    const widest = Math.sqrt(2 * inner.reduce((far, spot) => Math.max(far, swell[spot]), 0));
    const high = clamp(widest * 0.5, 1.6, most);
    const spots = new Map<number, { at: Vec; out: [number, number, number] }>();
    const base = tops.slice();
    const spotAt = (spot: number) => {
        const known = spots.get(spot);
        if (known) return known;
        const [x, y] = [spotOf(spot % count), spotOf(Math.floor(spot / count))];
        const [atX, atY] = inside[spot] ? [x, y] : nearest(loops, x, y);
        const made: { at: Vec; out: [number, number, number] } = { at: [atX, atY, inside[spot] ? base[spot] + high * (1 - Math.exp(-Math.sqrt(2 * Math.max(0, swell[spot])) / high)) : topAt(base, atX, atY)], out: [0, 0, 0] };
        if (inside[spot]) tops[spot] = made.at[2];
        spots.set(spot, made);
        return made;
    };
    const faces: (readonly [number, number, number])[] = [];
    const cells = new Set(inner.flatMap((spot) => [spot, spot - 1, spot - count, spot - count - 1]));
    for (const spot of cells) for (const face of [[spot, spot + 1, spot + count], [spot + 1, spot + count + 1, spot + count]] as const) {
        const [one, other, third] = face.map(spotAt);
        const [ax, ay, az] = other.at.map((part, way) => part - one.at[way]);
        const [bx, by, bz] = third.at.map((part, way) => part - one.at[way]);
        const out = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
        if (out[2] < 1e-5) continue;
        faces.push(face);
        for (const corner of [one, other, third]) for (const way of [0, 1, 2]) corner.out[way] += out[way];
    }
    for (const { out } of spots.values()) { const far = Math.hypot(...out) || 1; for (const way of [0, 1, 2]) out[way] /= far; }
    const smooth = [...spots].map(([spot, { out }]) => [1, -1, count, -count].reduce<[number, number, number]>(([x, y, z], way) => { const [nextX, nextY, nextZ] = spots.get(spot + way)?.out ?? out; return [x + nextX, y + nextY, z + nextZ]; }, [out[0] * 2, out[1] * 2, out[2] * 2]));
    mould.wear(gloss(tone));
    const corners = new Map<number, number>();
    for (const [index, [spot, { at }]] of [...spots].entries()) corners.set(spot, mould.corner(...at, ...smooth[index]));
    for (const face of faces) { const [one, other, third] = face.map((spot) => corners.get(spot)!); mould.face(one, other, third); }
};

export const footOf = (word: string): number => strokesOf(word).reduce((low, { spots }) => spots.reduce((lower, { y }) => Math.max(lower, y), low), 0);
export const puffedToy = (word: string, size: number): Wanted =>
    flatToy(`puffed ${word} ${size}`, [size * 1.12, size * 1.12], (mould) => mould.within(placed(sized(size / 100), moved(-50, -50, 0)), () => {
        const tops = new Float32Array(nodes);
        const strokes = strokesOf(word);
        for (const [index, { spots, fill }] of strokes.entries()) {
            const [first] = spots;
            const far = Math.max(...spots.map(({ x, y }) => Math.hypot(x - first.x, y - first.y)));
            if (fill === "hole") continue;
            if (far < 3) { mould.ball(gloss(ink), first.x, first.y + 0.5, topAt(tops, first.x, first.y) + 0.3, 2.3, 2.5, 1.5); continue; }
            if (fill) pillow(mould, toned(fill, "#4a2c22", 0.08), [spots, ...strokes.slice(index).filter((other) => other.fill === "hole").map((other) => other.spots)], tops, index ? 7 : 15);
            else mould.tube(gloss(ink), spots.filter((_, step) => step % 3 === 0 || step === spots.length - 1).map(({ x, y }): Vec => [x, y, topAt(tops, x, y) + 0.6]), 1.5, 7);
        }
    }));

import { drawGlow, drawStill } from "../Theme.ts";
import type { Diorama } from "./Diorama.ts";
import { isNight } from "./Focus.ts";
import { blend, colourOf } from "./Isle.ts";
import { hookLamp, torch } from "./IsleModels.ts";
import { curve, lampPost, model } from "./Models.ts";
import type { Flat, Frame, Kind, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { rise } from "./Stage.ts";

export const whole = Math.PI * 2;
export const skin = (kind: Kind, colour: string): Skin => ({ kind, colour });
export const lit = (colour: string, glow: number): Skin => ({ kind: "glow", colour, glow });
export const every = <Each>(count: number, each: (step: number) => Each): Each[] => Array.from({ length: count }, (_, step) => each(step));
export const luck = (seed: number, place: number): number => lumps(seed * 5.71 + 0.5, place * 3.37 + 0.5, 4.5) + 0.5;
export const blurred = (print: OffscreenCanvasRenderingContext2D, blur: number, left: number, top: number, wide: number, high: number, draw: () => void): void => {
    print.save();
    print.beginPath();
    print.rect(left, top, wide, high);
    print.clip();
    print.filter = `blur(${blur}px)`;
    draw();
    print.restore();
};
export const timber: Skin = { kind: "wood", colour: "#a8743f" };
export const plank: Skin = { kind: "wood", colour: "#c69a66" };
export const iron: Skin = { kind: "metal", colour: "#7d8289" };
export const brass: Skin = { kind: "metal", colour: "#e0b64a" };
export const ink: Skin = { kind: "clay", colour: "#2e2a30" };

export const graded = (tones: readonly string[], steps: number): string[] =>
    Array.from({ length: steps }, (_, step) => {
        const at = (step / (steps - 1)) * (tones.length - 1);
        const place = Math.min(tones.length - 2, Math.floor(at));
        return `rgb(${blend(colourOf(tones[place]), colourOf(tones[place + 1]), at - place).map((part) => Math.round(part * 255)).join(", ")})`;
    });
export const formed = (mould: Mould, kind: Kind, columns: number, rows: number, spotOf: (across: number, down: number) => Vec, toneOf: (across: number, down: number) => Vec, closed = true, glow = 0, along: 0 | 1 | 2 = 0): void => {
    const small = 0.004;
    mould.wear({ kind, colour: "#ffffff", glow, along });
    mould.weave(
        columns,
        rows,
        (column, row) => {
            const [across, down] = [column / (closed ? columns : columns - 1), row / (rows - 1)];
            const near = Math.min(0.99, Math.max(0.01, down));
            const [east, west, south, north] = [spotOf(across + small, near), spotOf(across - small, near), spotOf(across, near + small), spotOf(across, near - small)];
            const [ax, ay, az] = [east[0] - west[0], east[1] - west[1], east[2] - west[2]];
            const [bx, by, bz] = [south[0] - north[0], south[1] - north[1], south[2] - north[2]];
            mould.dye(toneOf(across, down));
            mould.corner(...spotOf(across, down), ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
        },
        closed,
    );
};
export const bodied = (mould: Mould, kind: Kind, [columns, rows]: Flat, at: (share: number) => Vec, girth: (share: number) => Flat, toneOf: (share: number, turn: number) => Vec, [from, to]: readonly [(share: number) => number, (share: number) => number] = [() => 0, () => whole], closed = true): void => {
    const turnOf = (around: number, share: number) => from(share) + (to(share) - from(share)) * around;
    formed(mould, kind, columns, rows, (around, share) => {
        const [[x, y, z], before, after, [wide, high]] = [at(share), at(share - 0.01), at(share + 0.01), girth(share)];
        const [aheadX, aheadZ] = [after[0] - before[0], after[2] - before[2]];
        const far = Math.hypot(aheadX, aheadZ) || 1;
        const up = Math.sin(turnOf(around, share)) * high;
        return [x - (aheadZ / far) * up, y + Math.cos(turnOf(around, share)) * wide, z + (aheadX / far) * up];
    }, (around, share) => toneOf(share, turnOf(around, share)), closed);
};

export const facade = (mould: Mould, x: number, y: number, z: number, shape: () => void, turn = 0): void => mould.within(placed(moved(x, y, z), spun(turn), spun(-Math.PI / 2, 0)), shape);
export const archway = (wide: number, high: number): Flat[] => {
    const steps = Math.max(12, Math.round(wide / 6));
    return [[wide / 2, 0], [-wide / 2, 0], ...Array.from({ length: steps + 1 }, (_, step): Flat => [-Math.cos((step / steps) * Math.PI) * (wide / 2), wide / 2 - high - Math.sin((step / steps) * Math.PI) * (wide / 2)])];
};
export const doorway = (mould: Mould, x: number, y: number, z: number, wide: number, high: number, frame: Skin, leaf: Skin): void =>
    facade(mould, x, y, z, () => {
        mould.slab(frame, [archway(wide + wide * 0.34, high + wide * 0.17)], -4, 6, 1.6);
        mould.slab(leaf, [archway(wide, high)], -2, 5.4, 1);
        for (const share of [-0.24, 0.02, 0.26]) mould.box({ ...ink, colour: "#4a3527" }, wide * share, -high * 0.44, 3, 0.9, high * 0.82, 0.7, 0.3);
        for (const up of [0.2, 0.62]) mould.box(iron, 0, -high * up, 2.8, wide * 0.92, 2.4, 1.6, 0.6);
        mould.ball(brass, wide * 0.32, -high * 0.4, 4.4, 2.2);
    });
export const petalled = (mould: Mould, skin: Skin, count: number, out: number, up: number, long: number, wide: number, high: number, tilt = 0, start = 0): void => {
    for (let petal = 0; petal < count; petal++) mould.within(placed(spun(start + (petal / count) * whole), moved(out, 0, up), spun(-tilt, 1)), () => mould.ball(skin, 0, 0, 0, long, wide, high));
};
export const pendant = (mould: Mould, skin: Skin, from: Vec, to: Vec, sag: number, thick: number, steps = 14): void => mould.tube(skin, Array.from({ length: steps + 1 }, (_, step): Vec => [from[0] + ((to[0] - from[0]) * step) / steps, from[1] + ((to[1] - from[1]) * step) / steps, from[2] + ((to[2] - from[2]) * step) / steps - Math.sin((step / steps) * Math.PI) * sag]), thick, 6);

export const layWater = ({ loose }: Diorama, reachAt: (turn: number) => number, { x, y, wide, high }: { x: number; y: number; wide: number; high: number }, tones: readonly string[], level: number, kind: Kind = "water", grown = 1.08): void => {
    const [sides, rings] = [96, 13];
    const shades = tones.map(colourOf);
    loose.wear({ kind, colour: "#ffffff" });
    loose.weave(
        sides,
        rings,
        (side, ring) => {
            const [turn, share] = [(side / sides) * whole, ring / (rings - 1)];
            const at = Math.min(shades.length - 1.001, share ** 1.6 * (shades.length - 1));
            loose.dye(blend(shades[Math.floor(at)], shades[Math.floor(at) + 1], at % 1));
            loose.corner(x + Math.cos(turn) * share * grown * reachAt(turn) * wide, y + Math.sin(turn) * share * grown * reachAt(turn) * high, level, 0, 0, 1);
        },
        true,
    );
};

export const ribbon = ({ loose }: Diorama, line: readonly Flat[], sides: number, halfAt: (side: number, along: number) => number, dyed: (x: number, y: number, out: number, along: number) => number): void =>
    loose.weave(sides, line.length, (side, along) => {
        const [[x, y], [fromX, fromY], [toX, toY]] = [line[along], line[Math.max(0, along - 1)], line[Math.min(line.length - 1, along + 1)]];
        const out = (side / (sides - 1)) * 2 - 1;
        const reach = (out * halfAt(side, along)) / Math.hypot(toX - fromX, toY - fromY);
        const [atX, atY] = [x - (toY - fromY) * reach, y + (toX - fromX) * reach];
        loose.corner(atX, atY, dyed(atX, atY, out, along), 0, 0, 1);
    });

export interface OnCell {
    readonly back: number;
    readonly mid: number;
    readonly deep: number;
}
export const onCell = (half: number, high: number): OnCell => {
    const back = rise * high - half;
    return { back, mid: (back + half) / 2, deep: half - back };
};
export const sunk = (loop: readonly Flat[], high: number): Flat[] => loop.map(([x, y], at) => {
    const [before, after] = [loop.at(at - 1)!, loop[(at + 1) % loop.length]];
    return [x, y + (before[0] < x - 0.01 || after[0] > x + 0.01 ? rise * high : 0)];
});

export const squat = (loop: readonly Flat[], high: number): Flat[] => {
    const downs = loop.map(([, y]) => y);
    const [top, foot] = [Math.min(...downs), Math.max(...downs)];
    return loop.map(([x, y]) => [x, y + (rise * high * (foot - y)) / (foot - top)]);
};

export const topAt = ({ floats, faces, ends }: Mould, x: number, y: number): number => {
    let top = -Infinity;
    for (let at = 0; at < ends; at += 3) {
        const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = [0, 1, 2].map((corner) => floats.subarray(faces[at + corner] * 6, faces[at + corner] * 6 + 3));
        const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        const [one, two] = [((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area, ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area];
        if (one >= 0 && two >= 0 && one + two <= 1) top = Math.max(top, az + one * (bz - az) + two * (cz - az));
    }
    return top;
};

export type Glint = readonly [x: number, y: number, wide: number, high: number, tone: string];
export const drawPuddle = (context: CanvasRenderingContext2D, key: string, [x, y, wide, high, seed]: readonly [x: number, y: number, wide: number, high: number, seed: number], [damp, ...sky]: readonly string[], glints: readonly Glint[]): void => drawStill(context, key, [x, y, wide * 3, high * 3.6], (still) => {
    const strength = still.globalAlpha;
    const shore = (grown: number, shown: number) => {
        still.globalAlpha = strength * shown;
        still.beginPath();
        for (let step = 0; step < 160; step++) {
            const turn = (step / 160) * whole;
            const reach = 0.84 + 0.07 * Math.sin(turn * 2 + seed * 1.7) + 0.08 * Math.sin(turn * 3 + seed * 2.9) + 0.05 * Math.sin(turn * 5 + seed * 4.1);
            const [across, down] = [Math.cos(turn), Math.sin(turn)].map((share) => Math.sign(share) * Math.abs(share) ** 0.76);
            still.lineTo(across * (wide * reach + (grown - 1) * high), down * (reach + grown - 1) * high);
        }
        still.closePath();
        for (const [turn, size] of [[seed * 2.1, 0.12], [seed * 2.1 + 0.5, 0.06], [seed * 2.1 + 2.7, 0.08]]) {
            const [dropX, dropY, reach] = [Math.cos(turn) * wide * 1.32, Math.sin(turn) * high * 1.34, size * wide + (grown - 1) * high];
            still.moveTo(dropX + reach, dropY);
            still.ellipse(dropX, dropY, reach, reach * 0.66, 0, 0, whole);
        }
    };
    const across = (tones: readonly string[]) => {
        const sweep = still.createLinearGradient(-wide * 0.4, -high, wide * 0.4, high);
        tones.forEach((tone, place) => sweep.addColorStop(place / (tones.length - 1), tone));
        return sweep;
    };
    still.fillStyle = damp;
    for (const grown of [1.3, 1.23, 1.16, 1.09]) { shore(grown, 0.12); still.fill(); }
    still.save();
    still.fillStyle = across(sky);
    shore(1, 0.76);
    still.fill();
    still.clip();
    for (const [atX, atY, reachX, reachY, tone] of glints) {
        still.save();
        still.translate(atX, atY);
        still.scale(reachX / 100, reachY / 100);
        for (const reach of [60, 100]) drawGlow(still, 0, 0, reach, tone);
        still.restore();
    }
    still.lineWidth = 4;
    still.strokeStyle = across(["rgba(16, 18, 34, 0.8)", "rgba(16, 18, 34, 0.2)", "rgba(206, 214, 242, 0.1)", "rgba(206, 214, 242, 0.55)"]);
    shore(1, 1);
    still.stroke();
    still.restore();
    still.globalAlpha = strength;
}, 1);

export const mirrored = ({ loose }: Diorama, mould: Mould, frame: Frame, landing: (x: number, y: number, z: number) => Vec, toneOf: (x: number, y: number, tone: Vec) => Vec, tints: readonly string[] = [], kind: Kind = "sea"): void => {
    const { floats, faces, corners, ends } = mould;
    const words = new Uint32Array(floats.buffer);
    const worn = tints.map(colourOf);
    const first = loose.corners;
    loose.wear({ kind, colour: "#ffffff" });
    for (let corner = 0; corner < corners; corner++) {
        const at = corner * 6;
        const on = (row: number) => frame[row] * floats[at] + frame[row + 1] * floats[at + 1] + frame[row + 2] * floats[at + 2] + frame[row + 3];
        const spot = landing(on(0), on(4), Math.max(0, on(8)));
        const [word, tint] = [words[at + 4], worn[(words[at + 4] >>> 24) - 1] ?? [1, 1, 1]];
        const part = (place: 0 | 1 | 2) => (((word >>> (place * 8)) & 255) / 255) * tint[place];
        loose.dye(toneOf(spot[0], spot[1], [part(0), part(1), part(2)]));
        loose.corner(...spot, 0, 0, 1);
    }
    for (let end = 0; end < ends; end += 3) loose.face(first + faces[end], first + faces[end + 1], first + faces[end + 2]);
};

export const fieldstone = (variant: number): Mould => model(`fieldstone${variant % 6}`, (mould) => mould.blob({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, 3, 11.6, 8.4, 7.4, 0.32, (variant % 6) * 6.1, 1.3, 16));
export const flagstone = (variant: number): Mould => model(`flagstone${variant % 5}`, (mould) => mould.blob({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, 0, 15, 11.4, 3.6, 0.36, (variant % 5) * 4.7, 1.2, 20));
export const blade = (mould: Mould, skin: Skin, x: number, y: number, z: number, turn: number, out: number, high: number, wide: number): void =>
    mould.tube(skin, curve([x, y, z], [x + Math.cos(turn) * out * 0.2, y + Math.sin(turn) * out * 0.2, z + high * 0.8], [x + Math.cos(turn) * out, y + Math.sin(turn) * out, z + high], 5), (share) => wide * (1 - share * 0.86), 5);

export const lily = (variant: number): Mould =>
    model(`lily${variant % 3}`, (mould) => {
        mould.lathe({ kind: "foliage", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0, 0.4], [9, 0.6], [12.6, 1.4], [13.4, 0.8], [12.8, -0.4]], 0.6), 28, 5.7);
        for (let vein = 0; vein < 6; vein++) mould.tube({ kind: "clay", colour: "#d6f0b0", tint: 1 }, [[0, 0, 1], [Math.cos(0.4 + vein * 0.95) * 11, Math.sin(0.4 + vein * 0.95) * 11, 1.6]], 0.45, 4);
        if (variant % 3 === 1) return;
        const pink: Skin = { kind: "clay", colour: "#ffffff", tint: 2 };
        petalled(mould, pink, 8, 5, 3, 4.6, 2.2, 1.3, 0.35);
        petalled(mould, pink, 6, 3, 5, 4, 2, 1.2, 0.8, 0.4);
        mould.ball({ kind: "clay", colour: "#f6c84a" }, 0, 0, 5.4, 2.3);
    });
export const reed = (variant: number): Mould =>
    model(`reed${variant % 3}`, (mould) => {
        const kind = variant % 3;
        for (let leaf = 0; leaf < 9; leaf++) blade(mould, { kind: "grass", colour: leaf % 2 ? "#7fae4c" : "#9bc25e" }, (luck(kind, leaf) - 0.5) * 12, (luck(kind + 2, leaf) - 0.5) * 7, -2, leaf * 1.9 + kind, 9 + 9 * luck(kind, leaf + 9), 26 + 18 * luck(kind, leaf + 4), 1.7);
        for (let stalk = 0; stalk < 3 + (kind % 2); stalk++) {
            const [x, y, high] = [(stalk - 1.2) * 6.4, (luck(kind, stalk + 20) - 0.5) * 8, 36 + 15 * luck(kind, stalk + 30)];
            mould.tube({ kind: "clay", colour: "#8a9a4a" }, [[x, y, -2], [x * 1.2, y, high + 9]], 0.9, 5);
            mould.tube({ kind: "felt", colour: "#7b4a2b" }, [[x * 1.13, y, high - 10], [x * 1.19, y, high + 3]], 2.7, 9);
        }
    });

export const lanterns = (toys: Diorama, spots: readonly Flat[], { heightAt = (x: number, y: number) => toys.heightAt(x, y), lights = [() => lampPost(true, 42), torch, hookLamp] } = {}): void => {
    if (isNight()) for (const [at, [x, y]] of spots.entries()) toys.put(lights[at % lights.length](), x, y, { size: 1.3, turn: x > 960 ? Math.PI : 0, z: heightAt(x, y) });
};

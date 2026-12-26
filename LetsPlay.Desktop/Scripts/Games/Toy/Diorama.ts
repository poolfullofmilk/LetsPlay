import { clamp } from "../Geometry.ts";
import { boardHeight, boardWidth } from "../Theme.ts";
import type { Flat, Frame, Skin, Vec } from "./Mould.ts";
import { Mould, moved, placed, sized, spun } from "./Mould.ts";
import type { Camera, Copy, Lamp, Mood, Scene, Shot } from "./Stage.ts";
import { boardCamera, lean, mood, rise } from "./Stage.ts";

export interface Stand {
    size?: number;
    turn?: number;
    tint?: string;
    other?: string;
    z?: number;
    leaning?: number;
    veil?: number;
}

export interface View {
    view: Camera;
    low: Vec;
    high: Vec;
    foot?: number;
    part?: Rect;
    sharp?: Rect | null;
    horizon?: number;
    dense?: number;
}

export type Rect = readonly [left: number, top: number, right: number, bottom: number];
export interface Piece {
    mark: string;
    spot: Rect;
    high: number;
    build?: (toys: Diorama) => void;
}

interface Grown {
    mould: Mould;
    x: number;
    y: number;
    stand: Stand & { z: number };
}

const measures = new WeakMap<Mould, readonly [reach: number, high: number]>();
export const measureOf = (mould: Mould): readonly [reach: number, high: number] => {
    const known = measures.get(mould);
    if (known) return known;
    let [reach, high] = [0, 0];
    for (let at = 0; at < mould.corners * 6; at += 6) [reach, high] = [Math.max(reach, Math.hypot(mould.floats[at], mould.floats[at + 1])), Math.max(high, mould.floats[at + 2])];
    measures.set(mould, [reach, high]);
    return [reach, high];
};
const trunkHidden = 14;
const wobble = (turn: number, x: number, y: number, uneven: number): number => 1 + uneven * (Math.sin(turn * 2 + x) + 0.6 * Math.sin(turn * 3 + y));
export const bump = (share: number): number => (share >= 1 ? 0 : (1 - share * share) ** 2);
export const bulge = (x: number, y: number, wide: number, deep: number, uneven: number) => (atX: number, atY: number): number => {
    const [awayX, awayY] = [(atX - x) / wide, (atY - y) / deep];
    return bump(Math.hypot(awayX, awayY) / wobble(Math.atan2(awayY, awayX), x, y, uneven));
};

export class Diorama {
    readonly loose = new Mould();
    readonly copies = new Map<Mould, Copy[]>();
    readonly lamps: Lamp[] = [];
    readonly pieces: Piece[] = [];
    readonly #grown: Grown[] = [];
    #built = 0;
    readonly rises: ((x: number, y: number) => number)[] = [];
    blades = 0;
    top = 40;
    squash = lean;
    paint: OffscreenCanvas | null = null;
    readonly prints: (readonly [low: number, high: number])[] = [];
    isOpen = false;
    dense = 1;
    extent: readonly [wide: number, high: number] = [boardWidth, boardHeight];
    floor = -30;
    lowest = 0;

    heightAt(x: number, y: number): number {
        return this.rises.reduce((high, rise) => Math.max(high, rise(x, y)), this.lowest);
    }

    copy(mould: Mould, frame: Frame, tint = "#ffffff", other = tint, seed = 0): void {
        const copies = this.copies.get(mould) ?? [];
        copies.push({ frame: placed(this.loose.frame, frame), tint, other, seed });
        this.copies.set(mould, copies);
        if (!mould.lamp) return;
        const [lampX, lampY, lampZ, reach] = mould.lamp;
        const [across, , , x, down, , , y, up, , , z] = placed(this.loose.frame, frame, moved(lampX, lampY, lampZ));
        this.light([x, y, z], reach * Math.hypot(across, down, up), "#ffc67c", 0.45);
    }

    put(mould: Mould, x: number, y: number, { size = 1, turn = 0, tint = "#ffffff", other = tint, z = this.heightAt(x, y), leaning = 0 }: Stand = {}): void {
        this.copy(mould, placed(moved(x, y, z), sized(size, size * this.squash, size * this.squash), spun(leaning, 1), spun(turn)), tint, other, (x * 0.37 + y * 0.73) % 29);
        this.top = Math.max(this.top, z + 110 * size);
    }

    grow(mould: Mould, x: number, y: number, stand: Stand = {}): void {
        this.#grown.push({ mould, x, y, stand: { ...stand, z: stand.z ?? this.heightAt(x, y) } });
    }

    settle(): Grown[] {
        if (!this.#grown.length) return [];
        const things = [...this.copies].flatMap(([mould, copies]) => {
            const [reach, high] = measureOf(mould);
            return copies.map(({ frame }) => ({ x: frame[3], y: frame[7], reach: reach * Math.hypot(frame[0], frame[4], frame[8]), top: frame[7] - rise * (frame[11] + high * Math.hypot(frame[2], frame[6], frame[10])) }));
        });
        const free: Grown[] = [];
        for (const each of this.#grown.splice(0).sort((one, other) => other.y - one.y)) {
            const { mould, x, y, stand } = each;
            const [reach, high] = measureOf(mould).map((far) => far * (stand.size ?? 1));
            const foot = y - rise * stand.z;
            if (things.every((thing) => thing.y <= y || Math.abs(thing.x - x) > thing.reach * 0.8 + reach * 0.6 || thing.top > foot - trunkHidden)) free.unshift(each);
            else {
                this.put(mould, x, y, stand);
                things.push({ x, y, reach, top: foot - rise * this.squash * high });
            }
        }
        return free;
    }

    upright(x: number, y: number, z: number, shape: () => void, turn = 0): void {
        this.loose.within(placed(moved(x, y, z), sized(1, this.squash, this.squash), spun(turn)), shape);
    }

    facing(x: number, y: number, z: number, shape: () => void): void {
        this.loose.within(placed(moved(x, y, z), sized(1, lean, lean), spun(-Math.atan(rise), 0)), shape);
    }

    level(turn: number, shape: () => void): void {
        this.loose.within(placed(sized(1, 1, lean), spun(turn)), shape);
    }

    swell(x: number, y: number, wide: number, deep: number, rows: readonly (readonly [share: number, up: number, skin: Skin])[], uneven = 0.12): void {
        const sides = 72;
        const spot = (side: number, ring: number): Vec => {
            const turn = (side / sides) * Math.PI * 2;
            const reach = rows[ring][0] * wobble(turn, x, y, uneven);
            return [x + Math.cos(turn) * reach * wide, y + Math.sin(turn) * reach * deep, rows[ring][1]];
        };
        for (let ring = 0; ring < rows.length - 1; ring++) {
            this.loose.wear(rows[ring][2]);
            this.loose.weave(
                sides,
                2,
                (side, row) => {
                    const place = ring + row;
                    if (row) this.loose.wear({ ...rows[place][2], kind: rows[ring][2].kind });
                    const [inner, outer] = [spot(side, Math.max(0, place - 1)), spot(side, Math.min(rows.length - 1, place + 1))];
                    const run = Math.hypot(outer[0] - inner[0], outer[1] - inner[1]) || 1;
                    const turn = (side / sides) * Math.PI * 2;
                    this.loose.corner(...spot(side, place), (Math.cos(turn) * (inner[2] - outer[2])) / run, (Math.sin(turn) * (inner[2] - outer[2])) / run, 1);
                },
                true,
            );
        }
    }

    mound(skin: Skin, x: number, y: number, wide: number, deep: number, high: number, uneven = 0.12): void {
        const risen = bulge(x, y, wide, deep, uneven);
        this.rises.push((atX, atY) => risen(atX, atY) * high || this.lowest);
        this.swell(
            x,
            y,
            wide,
            deep,
            Array.from({ length: 15 }, (_, ring) => [ring / 14, bump(ring / 14) * high - (ring === 14 ? 1 : 0), skin] as const),
            uneven,
        );
        this.top = Math.max(this.top, high + 60);
    }

    lane(skin: Skin, spots: readonly Flat[], profile: readonly Flat[], z = 0): void {
        this.loose.wear(skin);
        const far = [0];
        spots.slice(1).forEach(([x, y], place) => far.push(far[place] + Math.hypot(x - spots[place][0], y - spots[place][1])));
        this.loose.weave(profile.length, spots.length, (across, along) => {
            const [from, to] = [spots[Math.max(0, along - 1)], spots[Math.min(spots.length - 1, along + 1)]];
            const long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
            const [asideX, asideY] = [-(to[1] - from[1]) / long, (to[0] - from[0]) / long];
            const [out, up] = profile[across];
            const [before, after] = [profile[Math.max(0, across - 1)], profile[Math.min(profile.length - 1, across + 1)]];
            const [slopeOut, slopeUp] = [after[0] - before[0], after[1] - before[1]];
            const [x, y] = spots[along];
            this.loose.corner(x + asideX * out, y + asideY * out, z + up, asideX * -slopeUp, asideY * -slopeUp, slopeOut);
        });
    }

    light(spot: Vec, reach: number, colour: string, power: number): void {
        this.lamps.push({ spot, reach, colour, power });
    }

    print(low = -Infinity, high = Infinity): OffscreenCanvasRenderingContext2D {
        this.prints.push([low, high]);
        return this.#printed();
    }

    openPrint(): OffscreenCanvasRenderingContext2D {
        this.isOpen = true;
        return this.#printed();
    }

    #printed(): OffscreenCanvasRenderingContext2D {
        const { dense, extent, loose } = this;
        const print = (this.paint ??= new OffscreenCanvas(Math.ceil(extent[0] * dense), Math.ceil(extent[1] * dense))).getContext("2d")!;
        print.setTransform(dense, 0, 0, dense, loose.frame[3] * dense, loose.frame[7] * dense);
        return print;
    }

    near([left, top, right, bottom]: Rect): Diorama {
        const part = new Diorama();
        Object.assign(part, { blades: this.blades, top: this.top, floor: this.floor, paint: this.paint, dense: this.dense });
        part.lamps.push(...this.lamps);
        part.prints.push(...this.prints);
        const far = 60 + 2 * this.top;
        part.pieces.push(...this.pieces.filter(({ spot }) => spot[0] < right + far && spot[2] > left - far && spot[1] < bottom + far && spot[3] > top - far));
        return part;
    }

    scene(low: Vec, high: Vec): Scene {
        while (this.#built < this.pieces.length) this.pieces[this.#built++].build?.(this);
        return { loose: this.loose, copies: this.copies, lamps: this.lamps, low, high, blades: this.blades, paint: this.prints.length ? this.paint : null, dense: this.dense, printed: this.loose.foremost(this.prints) };
    }

    shot(wide: number, high: number, rounds: number, style: Partial<Mood> = {}, { view, part = [0, 0, boardWidth, boardHeight], sharp, ...room }: Partial<View> = {}): Shot {
        const [left, top, right, bottom] = part;
        const low: Vec = room.low ?? [left - 70, top - 60, this.floor];
        const far: Vec = room.high ?? [right + 70, bottom + 60 + this.top * 0.4, clamp(this.top, 60, 320)];
        return [this.scene(low, far), view ?? boardCamera(left, top, right - left, bottom - top, low, far), wide, high, rounds, { ...mood, ...style }, part, sharp];
    }
}

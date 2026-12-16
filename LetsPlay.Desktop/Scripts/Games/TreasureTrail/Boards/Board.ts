import type { Point } from "../../Contract.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import type { Trick } from "./Tricks.ts";

export const landWidth = 124;
export const shoreWidth = 156;
export const bandWidth = 212;

export type SpaceKind = "lucky" | "again" | "gift" | "heal" | "shop";

interface TrailSpec {
    from: string;
    to: string;
    bends?: Spot[];
    bridge?: boolean;
}

interface Ground {
    open: string;
    bands: { colour: string; width: number; drop?: number }[];
    patch: string;
    tuft: string;
    speck: string;
    trail: string;
}

interface Landmark {
    x: number;
    y: number;
    room: number;
    paint: (context: Paint, x: number, y: number) => void;
}

type Grow = (context: Paint, x: number, y: number, size: number) => void;

export interface BoardEvent {
    kind: "coins" | "lights" | "gifts" | "gems" | "sale" | "care";
    name: string;
    soon: string;
    log: string;
    from?: Spot;
    paint?: (context: Paint, now: number, age: number) => void;
}

export interface BoardSpec {
    id: string;
    title: string;
    song: string;
    events: [BoardEvent, BoardEvent];
    trick: Trick;
    junctions: { [name: string]: Spot };
    trails: TrailSpec[];
    fills?: (string | Spot)[][];
    scraps?: Spot[][];
    start: string;
    lane: TrailSpec;
    lair: string;
    portals: [Spot, Spot][];
    die: Spot;
    homes: { [kind in Exclude<SpaceKind, "shop">]: Spot[] };
    night?: boolean;
    ground: Ground;
    grow: { most: number; tree: Grow; stone: Grow; woods?: (spot: Point) => boolean };
    bridge?: (context: Paint, from: Point, to: Point) => void;
    weather?: (context: Paint, now: number) => void;
    lamps: readonly (readonly [x: number, y: number, radius: number])[];
    under: (context: Paint) => void;
    detail: (context: Paint) => void;
    landmarks: Landmark[];
    bare: [x: number, y: number, radius: number][];
    moving: (context: Paint, now: number) => void;
}

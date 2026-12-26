import { clamp } from "../../Geometry.ts";
import { between, seeded } from "../../Random.ts";
import { clay, gloss } from "../Clay.ts";
import type { Rect } from "../Diorama.ts";
import type { Place, Sky, Spot } from "../Front.ts";
import { Front, splined } from "../Front.ts";
import * as indoors from "../Indoors.ts";
import { blend, colourOf, froth } from "../Isle.ts";
import { bush, crater, flower, house, tuft } from "../Models.ts";
import { earth } from "../MoonModels.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { fenced, townHouse } from "../Outdoors.ts";
import { archway, brass, iron, ink, luck, plank, timber, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import type { Thing } from "./SpotThings.ts";
import { layThing } from "./SpotThings.ts";

type Paint = CanvasRenderingContext2D;
const [left, top, wide, high] = [534, 400, 852, 610];
const far = 2600;

interface Top {
    rows: Flat;
    z: number;
    near: number;
    far: number;
}
interface Stage {
    line: number;
    bands: readonly string[];
    sun?: readonly [x: number, y: number, reach: number, tone: string, halo: string];
    mood?: Partial<Mood>;
    wall?: number;
    gated?: number;
    aloft?: boolean;
    rays?: number;
    tops?: readonly Top[];
    lay: (box: Box) => void;
}

class Box {
    readonly ponds: Rect[] = [];
    readonly place: Place;
    readonly loose: Mould;
    readonly line: number;
    readonly deep: number;

    constructor(place: Place, line: number) {
        [this.place, this.loose, this.line, this.deep] = [place, place.toys.loose, line, place.front.deep];
    }

    set(mould: Mould, x: number, row: number, stand: Parameters<Place["put"]>[3] = {}, spot?: Spot): void {
        this.place.put(mould, x + left, row + top, stand, spot);
    }

    onWall(mould: Mould, x: number, row: number, size: number, tint?: string, other?: string, away = this.deep): void {
        this.set(mould, x, row, { size, tint, other }, this.place.on(x + left, row + top, away));
    }

    flat(behind: number, shape: () => void): void {
        this.place.flat(() => this.loose.within(moved(left, top, 0), shape), this.deep + behind);
    }

    paper({ bands, sun, rays }: Stage): void {
        const shades = bands.map(colourOf);
        this.flat(430, () => {
            this.loose.wear({ kind: "paper", colour: "#ffffff" });
            this.loose.weave(57, 33, (column, line) => {
                const [x, y] = [-110 + (column / 56) * 1072, -90 + (line / 32) * (this.line + 170)];
                const at = clamp(y / this.line, 0, 0.999) * (shades.length - 1);
                const tone = blend(shades[Math.floor(at)], shades[Math.floor(at) + 1], at % 1);
                this.loose.dye(sun ? blend(tone, colourOf(sun[4]), 0.75 * Math.exp(-Math.hypot(x - sun[0], y - sun[1]) / (sun[2] * 2.6))) : rays ? blend(tone, colourOf("#eafff8"), rays * Math.max(0, Math.sin((x + y * 0.55) * 0.021) + 0.4 * Math.sin((x + y * 0.55) * 0.05)) * (1 - at / shades.length)) : tone);
                this.loose.corner(x, y, 0, 0, -1, 0.3);
            });
            if (sun) this.loose.ball({ kind: "glow", colour: sun[3], glow: 0.1 }, sun[0], sun[1], 0, sun[2], sun[2], 14);
        });
    }

    card(colour: string, behind: number, loop: readonly Flat[], kind: Skin["kind"] = "paper", thick = 10): void {
        this.flat(behind, () => this.loose.slab({ kind, colour }, [loop], 0, thick, 3));
    }

    hill(colour: string, behind: number, crest: readonly Flat[], { trees = 0, tone = colour, size = 9, kind = "felt" as Skin["kind"] } = {}): void {
        const along = splined(crest.map(([x, y]): Vec => [x, y, 0]), 7);
        this.card(colour, behind, [...along.map(([x, y]): Flat => [x, y]), [along[along.length - 1][0], this.line + 90], [along[0][0], this.line + 90]], kind);
        const random = seeded(behind * 7 + crest.length);
        this.flat(behind, () => {
            for (let tree = 0; tree < trees; tree++) {
                const [x, y] = along[Math.floor(random() * along.length)];
                const reach = size * between(random, 0.7, 1.3);
                this.loose.blob({ kind: "foliage", colour: tone }, x, y + between(random, -0.2, 2.6) * size, 9, reach, reach * 1.1, 7, 0.16, tree, 2, 14);
            }
        });
    }

    peaks(colour: string, snow: string, behind: number, spots: readonly Flat[]): void {
        this.card(colour, behind, [...spots, [spots[spots.length - 1][0], this.line + 90], [spots[0][0], this.line + 90]], "stone");
        this.flat(behind, () => {
            for (let at = 1; at < spots.length - 1; at++) {
                const [[bx, by], [x, y], [ax, ay]] = [spots[at - 1], spots[at], spots[at + 1]];
                if (y > by || y > ay) continue;
                const down = 0.4;
                const [lx, ly, rx, ry] = [x + (bx - x) * down, y + (by - y) * down, x + (ax - x) * down, y + (ay - y) * down];
                const teeth = Array.from({ length: 5 }, (_, tooth): Flat => [rx + ((lx - rx) * (tooth + 0.5)) / 5, (ly + ry) / 2 + (tooth % 2 ? -7 : 9)]);
                this.loose.slab({ kind: "cotton", colour: snow }, [[[lx - 2, ly], [x, y - 3], [rx + 2, ry], ...teeth]], 8, 6, 3);
            }
        });
    }

    land(skin: Skin, rough = 0, toneAt?: (x: number, away: number) => string): void {
        this.place.ground(skin, { rough, toneAt });
    }

    pond(x: number, row: number, [halfX, halfRow]: Flat, tones: readonly string[], rim: Skin, level = 1.6): void {
        const { place, loose } = this;
        this.ponds.push([x + left, row + top, halfX * 1.16, halfRow * 1.2]);
        const shades = tones.map(colourOf);
        const disc = (skin: Skin, grown: number, z: number, isWater: boolean) => {
            loose.wear(skin);
            loose.weave(72, 9, (side, ring) => {
                const [turn, share] = [(side / 72) * whole, ring / 8];
                const out = share * grown * (1 + 0.05 * Math.sin(turn * 3 + x) + 0.035 * Math.sin(turn * 5 + 1));
                const atRow = row + Math.sin(turn) * halfRow * out + top;
                const spot = place.on(x + Math.cos(turn) * halfX * out + left, atRow, place.front.reachOf(atRow) - far);
                if (isWater) loose.dye(blend(shades[0], shades[1], Math.max(0, share * 1.6 - 0.6)));
                loose.corner(spot.x, spot.y, z * (isWater || ring < 8 ? 1 : 0), 0, 0, 1);
            }, true);
        };
        disc(rim, 1.09, level * 0.7, false);
        disc({ kind: "water", colour: "#ffffff" }, 1, level, true);
    }

    wall(tone: string, stripe?: string, skirting = "#f3e7d2"): void {
        this.flat(0, () => {
            this.loose.box({ kind: "paper", colour: tone }, 426, this.line / 2 - 20, -12, 1120, this.line + 80, 12, 1);
            if (stripe) for (let at = -2; at < 17; at++) this.loose.box({ kind: "paper", colour: stripe }, at * 60 + 14, this.line / 2 - 20, 0, 28, this.line + 70, 1.4, 0.6);
            this.loose.box({ kind: "painted", colour: skirting }, 426, this.line - 9, 0, 1120, 22, 9, 3);
        });
    }

    under(from: number, z: number, colour: string): void {
        const { place, loose } = this;
        const [near, back] = [660, from].map((row) => place.front.reachOf(row + top) - far);
        loose.box({ kind: "clay", colour }, 960, -(near + back) / 2, -40, 2400, back - near, 40 + z, 1);
    }

    boards(tones: readonly string[], [from, to, first, last]: Rect = [-60, 912, this.line, 640], plankSize: Flat = [58, 430]): void {
        this.under(first, -3, "#6b4629");
        this.place.tiles({ kind: "floor", colour: "#ffffff" }, tones, [from + left, first + top, to + left, last + top], plankSize, { high: 1, shift: 0 });
    }

    counter(from: number, to: number, rowTop: number, rowFoot: number): { x: number; wide: number; y: number; deep: number; tall: number } {
        const away = this.place.front.reachOf(rowFoot + top) - far;
        const [one, other] = [from, to].map((x) => this.place.on(x + left, rowTop + top, away));
        return { x: (one.x + other.x) / 2, wide: other.x - one.x, y: -away, deep: this.deep - away, tall: one.z };
    }

    strewn(shapes: readonly ((variant: number) => Mould)[], count: number, [l, t, r, b]: Rect, size: Flat, tints?: readonly string[], apart = 24): void {
        this.place.strew(shapes, count, [l + left, t + top, r + left, b + top], { size, tints, apart, clumps: 0.7, skip: (px, row) => this.ponds.some(([x, y, halfX, halfRow]) => Math.hypot((px - x) / halfX, (row - y) / halfRow) < 1) });
    }

    pennants(what: "pennants" | "bulbs" | "lanterns", spots: readonly Flat[], behind: number, sag = 24, size = 0.8): void {
        this.place.strung(what, spots.map(([x, y]): Flat => [x + left, y + top]), this.deep + behind, { sag, size, seed: 3 });
    }

    fence(kind: "rails" | "railings", from: number, to: number, row: number, size: number, tint: string): void {
        const [one, other] = [from, to].map((x) => this.place.at(x + left, row + top));
        fenced(this.place.toys, kind, [[one.x, one.y], [other.x, other.y]], { size: size * one.grown, tint: this.place.tone(tint, -one.y) });
    }

    stars(count: number, foot: number, seed: number): void {
        const random = seeded(seed);
        this.flat(425, () => {
            for (let star = 0; star < count; star++) this.loose.ball({ kind: "glow", colour: star % 4 ? "#fff3d2" : "#cfdcff", glow: 0.4 }, random() * wide, random() * foot, 0.7, 1.3 + random() * 1.7, 1.3 + random() * 1.7, 0.5);
        });
    }

    curtain(from: number, to: number, crown: number, foot: number, tone: string, behind = 0, fold = 26): void {
        this.flat(behind, () => {
            const folds = (to - from) / fold;
            this.loose.sheet({ kind: "cloth", colour: tone }, Math.round(folds * 9) + 1, 10, (across, down) => [from + (to - from) * across, foot - (foot - crown) * down, 16 + (9 - 3 * down) * Math.sin(across * folds * whole) + 3 * Math.sin(across * folds * 2.3 * whole + 1)]);
        });
    }
}

const day = ["#8fcbe8", "#c3e3ea", "#f6ecd2"];
const meadow = ["#9dbb6a", "#8bb061"];
const greens = ["#7fae54", "#93b95c", "#6f9f52"];
const petals = ["#f2d56b", "#f1e6d4", "#e89ab0", "#e98a5a"];
const grass = (box: Box, count: number, area: Rect, blooms = 0): void => {
    box.strewn([tuft], count, area, [0.7, 1.15], greens, 20);
    if (blooms) box.strewn([flower], blooms, area, [0.55, 0.8], petals, 30);
};

const stages: readonly Stage[] = [
    {
        line: 248, bands: day, sun: [250, 74, 27, "#ffd45c", "#fff1c4"],
        tops: [{ rows: [424, 640], z: 14, near: -400, far: 520 }],
        lay: (box) => {
            box.hill("#9dbcc4", 260, [[-120, 236], [40, 196], [190, 226], [350, 188], [520, 232], [700, 200], [980, 236]]);
            box.hill("#84a998", 170, [[-120, 226], [30, 214], [160, 244], [400, 262], [620, 244], [740, 208], [860, 196], [980, 222]], { trees: 26, tone: "#6d9a78", size: 8 });
            box.place.water(["#8ed3d6", "#58b0c6", "#3a93b4", "#2f81a4"], box.line + top, { end: 850 });
            box.under(424, 9, "#5d3f28");
            box.place.tiles({ kind: "wood", colour: "#ffffff" }, ["#b98d5c", "#c49a68", "#ae8353", "#bf9260"], [left - 40, 426 + top, left + 892, 1034], [62, 190], { high: 14, shift: 0.5 });
            const { place, loose } = box;
            const edge = place.on(426 + left, 430 + top, place.front.reachOf(430 + top) - far - 52);
            loose.box({ kind: "wood", colour: "#94683f" }, edge.x, edge.y, -20, 1500, 26, 40, 5);
            for (const x of [30, 330, 620, 826]) {
                const spot = place.on(x + left, 437 + top, -edge.y - 18);
                loose.lathe({ kind: "wood", colour: "#7d5836" }, spot.x, spot.y, -30, eased([[0, 0], [15, 0], [14, 78], [17, 82], [17, 90], [0, 92]], [0, 1, 2, 2, 3, 0]), 26);
                for (const z of [20, 26]) loose.lathe({ kind: "cloth", colour: "#e4d3ac" }, spot.x, spot.y, z, eased([[14, 0], [18, 3], [14, 6]], 2.4), 26);
            }
        },
    },
    {
        line: 290, bands: day, sun: [560, 60, 27, "#ffd45c", "#fff1c4"],
        lay: (box) => {
            box.hill("#b7cf9a", 270, [[-120, 250], [60, 214], [260, 262], [470, 210], [680, 256], [860, 214], [980, 240]]);
            box.hill("#a3c17d", 200, [[-120, 262], [120, 262], [330, 232], [540, 268], [760, 240], [980, 266]], { trees: 22, tone: "#7fa566", size: 10 });
            box.hill("#93b56c", 140, [[-120, 292], [160, 282], [420, 292], [650, 280], [980, 292]], { trees: 12, tone: "#86a95e", size: 7 });
            box.land({ kind: "grass", colour: meadow[0] }, 0.2);
            box.place.strip({ kind: "sand", colour: "#d9bd88" }, [[250, 344, 60], [330, 404, 78], [372, 480, 120], [330, 560, 170], [280, 660, 230]].map(([x, row, broad]) => [x + left, row + top, broad] as const), 2);
            for (const [from, to] of [[-60, 315], [384, 910]]) box.fence("rails", from, to, 378, 1.02, "#f4ead8");
            grass(box, 70, [0, 400, 852, 606], 26);
        },
    },
    {
        line: 410, bands: ["#e8cfa8", "#e8cfa8"], wall: 0,
        tops: [{ rows: [496, 516], z: 42, near: 160, far: 232 }],
        lay: (box) => {
            box.wall("#d9e0c8", "#cdd7ba");
            box.boards(["#c08f5c", "#b98655", "#c99a66", "#b27f4f"]);
            box.onWall(indoors.windowView(0), 584, 226, 2.36, "#f3ead8");
            for (const [from, to] of [[462, 520], [648, 706]]) box.curtain(from, to, 26, 262, "#d98a90", -6, 20);
            box.flat(-6, () => {
                box.loose.within(placed(moved(584, 24, 22), spun(Math.PI / 2, 1)), () => box.loose.lathe(brass, 0, 0, -140, eased([[0, 0], [4, 0], [4, 280], [0, 280]], 1), 14));
                for (const x of [444, 724]) box.loose.ball(brass, x, 24, 22, 8);
            });
            box.set(indoors.rug(0), 330, 540, { size: 3, tint: "#b8564f", other: "#e8c98c" });
            const table = box.counter(462, 676, 516, 556);
            for (const side of [-1, 1]) for (const y of [-8, -62]) box.loose.post(timber, table.x + side * (table.wide / 2 - 14), table.y + y, 0, 5, table.tall - 4, 1);
            box.loose.box(plank, table.x, table.y - 35, table.tall - 8, table.wide, 78, 8, 3);
        },
    },
    {
        line: 362, bands: day, sun: [760, 60, 24, "#ffd45c", "#fff1c4"],
        lay: (box) => {
            box.hill("#a9c795", 260, [[-120, 240], [200, 200], [460, 226], [700, 190], [980, 230]], { trees: 14, tone: "#8fb17a" });
            box.land({ kind: "stone", colour: "#b3a28b" });
            box.under(366, 0.4, "#a8967f");
            box.place.tiles({ kind: "stone", colour: "#ffffff" }, ["#cdbca2", "#c2b096", "#d5c6ae", "#bdab93"], [left - 40, 372 + top, left + 892, 1030], [47, 52], { high: 1 });
            for (let at = 0; at < 8; at++) box.set(townHouse(at), 2 + at * 121, 374, { size: 2.12, tint: ["#e0c49a", "#d8a08a", "#b9cdc0", "#e3d2ae", "#c5b6cf", "#dcb385", "#b4c5d3", "#d9a79c"][at], other: at % 2 ? "#8d6a5c" : "#76808c" });
            box.pennants("pennants", [[-20, 196], [270, 178], [590, 184], [880, 170]], -330, 30, 0.8);
        },
    },
    {
        line: 272, bands: ["#6f6a94", "#b0859a", "#eda27e", "#f9d39a"], sun: [470, 170, 34, "#ffe0a0", "#ffe3b0"],
        mood: { tint: [1.12, 0.94, 0.82], dome: [0.42, 0.4, 0.5] },
        lay: (box) => {
            box.peaks("#8d7f9c", "#eadfe0", 280, [[-120, 260], [0, 130], [90, 200], [190, 104], [330, 236], [450, 262], [560, 220], [680, 96], [770, 190], [850, 130], [980, 260]]);
            box.hill("#6e7f74", 160, [[-120, 236], [100, 252], [330, 268], [560, 264], [760, 246], [980, 236]], { trees: 60, tone: "#5d7468", size: 9 });
            box.land({ kind: "grass", colour: "#8b9a63" });
            box.pond(425, 366, [264, 76], ["#6f9fb0", "#b8a6a0"], { kind: "sand", colour: "#cdb186" });
            box.place.strip({ kind: "sand", colour: "#cbb084" }, [[440, 438, 90], [420, 500, 110], [470, 560, 170], [560, 670, 300]].map(([x, row, broad]) => [x + left, row + top, broad] as const), 1.4);
            grass(box, 60, [0, 452, 852, 606], 10);
            grass(box, 18, [0, 300, 140, 440]);
            grass(box, 18, [712, 300, 852, 440]);
        },
    },
    {
        line: 408, bands: ["#a6e6e2", "#63c3d3", "#3a9bbf", "#2f7fa8"], rays: 0.34,
        mood: { tint: [0.84, 1, 1.06], dome: [0.44, 0.5, 0.56] },
        lay: (box) => {
            box.hill("#4f9fbd", 280, [[-120, 300], [40, 262], [170, 330], [360, 356], [540, 320], [700, 250], [820, 290], [980, 270]], { kind: "paper" });
            box.hill("#4289a8", 180, [[-120, 372], [80, 330], [240, 392], [470, 398], [640, 372], [780, 322], [980, 350]], { kind: "paper" });
            box.land({ kind: "sand", colour: "#e4cfa0" }, 0.35);
            box.strewn([bush], 9, [0, 412, 852, 440], [0.5, 0.9], ["#c98aa0", "#d9a56a", "#8c86bd", "#69a79a"], 60);
            const random = seeded(5);
            for (let stone = 0; stone < 16; stone++) { const [x, row] = [random() * 852, between(random, 424, 606)]; const spot = box.place.at(x + left, row + top); box.loose.blob({ kind: "stone", colour: stone % 2 ? "#b9ad9c" : "#a7a39d" }, spot.x, spot.y, spot.z, 9 + random() * 8, 7, 5, 0.2, stone, 1.6, 12); }
            box.flat(-300, () => { for (const [x, from] of [[62, 150], [440, 210], [590, 90], [838, 180]]) for (let bubble = 0; bubble < 7; bubble++) box.loose.ball({ kind: "glass", colour: "#d3f3f4" }, x + Math.sin(bubble * 1.7) * 9, from + bubble * 34, 0, 3 + (bubble % 3) * 1.5); });
        },
    },
    {
        line: 356, bands: ["#343a66", "#544f82", "#80719c"],
        mood: { tint: [1, 0.98, 1.04], dome: [0.42, 0.42, 0.52] },
        lay: (box) => {
            box.stars(70, 340, 11);
            box.onWall(earth(), 486, 330, 1.46, undefined, undefined, box.deep + 330);
            box.hill("#8f88a8", 240, [[-120, 330], [70, 300], [240, 344], [420, 356], [620, 330], [780, 296], [980, 330]], { kind: "stone" });
            box.land({ kind: "sand", colour: "#bdb6c6" }, 0.5);
            for (const [x, row, size] of [[150, 392, 0.9], [610, 382, 0.8], [300, 480, 1.5], [720, 510, 1.7], [120, 520, 1.3], [520, 540, 1.8], [420, 398, 0.7], [820, 440, 1]]) box.set(crater(), x, row, { size, tint: "#aea6ba" });
        },
    },
    {
        line: 292, bands: ["#9fcbe6", "#cfe5ee", "#f4e6dc"], sun: [700, 70, 24, "#ffe08a", "#fff3d6"],
        lay: (box) => {
            box.peaks("#93abc4", "#eef4f8", 280, [[-120, 280], [40, 150], [130, 220], [260, 110], [400, 240], [520, 160], [640, 246], [770, 120], [980, 270]]);
            box.hill("#c9dbe6", 170, [[-120, 270], [150, 250], [370, 284], [600, 262], [980, 280]], { trees: 44, tone: "#7ba596", size: 9, kind: "cotton" });
            box.land({ kind: "sand", colour: "#dfe8ee" });
            box.pond(435, 520, [185, 34], ["#9fcbdc", "#c4e2ea"], { kind: "cotton", colour: "#e9f0f4" });
            const random = seeded(8);
            box.flat(-200, () => { for (let flake = 0; flake < 60; flake++) box.loose.ball({ kind: "cotton", colour: "#ffffff" }, random() * wide, random() * 330, random() * 200, 2 + random() * 1.6); });
        },
    },
    {
        line: 454, bands: ["#c4dde0", "#c4dde0"], wall: 0,
        tops: [{ rows: [372, 410], z: 105, near: 362, far: 455 }],
        lay: (box) => {
            box.wall("#bcd9db", "#cbe3e2");
            box.boards(["#c9a06c", "#c1955f", "#d2aa78", "#ba8d58"]);
            box.pennants("pennants", [[-30, 62], [200, 40], [440, 44], [680, 38], [890, 58]], -12, 30, 1);
            const table = box.counter(22, 832, 404, 496);
            box.loose.box({ kind: "cloth", colour: "#f2e4cc" }, table.x, table.y - 58, table.tall - 6, table.wide + 10, 124, 6, 3);
            box.loose.sheet({ kind: "cloth", colour: "#f2e4cc" }, 241, 9, (across, down) => [table.x + (across - 0.5) * (table.wide + 14), table.y + 6 + Math.sin(across * 190) * (1 + 5 * (1 - down)), 16 + (table.tall - 18) * down], -1);
            for (let bow = 0; bow < 9; bow++) box.loose.sheet({ kind: "cloth", colour: "#e29a9a" }, 17, 4, (across, down) => [table.x + ((bow + across) / 9 - 0.5) * table.wide, table.y + 13, table.tall - 4 - Math.sin(across * Math.PI) * 26 - (1 - down) * 9], -1);
        },
    },
    {
        line: 322, bands: ["#f0a866", "#f6c98e", "#fbe8c2"], sun: [690, 150, 42, "#fff0c8", "#fff0cf"],
        mood: { tint: [1.1, 0.98, 0.86] },
        lay: (box) => {
            box.card("#d99c74", 280, [[-120, 420], [-120, 268], [20, 262], [44, 214], [168, 210], [196, 262], [330, 286], [470, 290], [498, 236], [560, 232], [588, 286], [980, 280], [980, 420]], "stone");
            box.hill("#d8b072", 170, [[-120, 300], [110, 292], [330, 312], [560, 298], [800, 306], [980, 292]], { trees: 26, tone: "#a9a25c", size: 8 });
            box.land({ kind: "sand", colour: "#dcb674" }, 0, (x, away) => (Math.sin(x * 0.011 + away * 0.004) + Math.sin(away * 0.013) > 0.7 ? "#cfae64" : "#deb977"));
            box.pond(355, 524, [236, 32], ["#6fb3b8", "#a9c5a2"], { kind: "sand", colour: "#b98f5c" });
            box.strewn([tuft], 90, [0, 340, 852, 606], [0.7, 1.3], ["#c2a552", "#b39a4a", "#a7a054"], 20);
        },
    },
    {
        line: 316, bands: day, sun: [160, 60, 26, "#ffd45c", "#fff1c4"], wall: -200, gated: 34,
        lay: (box) => {
            box.hill("#a9c7a0", 250, [[-120, 250], [60, 210], [240, 260], [600, 262], [800, 214], [980, 250]], { trees: 24, tone: "#86ad7c" });
            box.land({ kind: "grass", colour: meadow[0] });
            const { place, loose } = box;
            const stone = (colour: string): Skin => ({ kind: "stone", colour });
            place.flat(() => loose.within(moved(left, top, 0), () => {
                const gate: Flat[] = archway(96, 128).map(([x, y]) => [x + 420, y + 366]);
                loose.slab(stone("#c3b8a4"), [[[106, 370], [106, 150], [746, 150], [746, 370]], gate], -60, 60, 3);
                loose.slab(stone("#cbc1ae"), [[[344, 368], [344, 82], [496, 82], [496, 368]], gate], -8, 30, 3);
                for (let merlon = 0; merlon < 4; merlon++) loose.box(stone("#d2c9b7"), 361 + merlon * 39.4, 72, -30, 25, 30, 52, 3);
                loose.box(stone("#b1a591"), 420, 90, 18, 158, 9, 9, 2);
                for (let merlon = 0; merlon < 13; merlon++) loose.box(stone("#c9bfac"), 122 + merlon * 50.6, 140, -58, 30, 30, 58, 3);
                loose.box(stone("#b1a591"), 426, 160, -4, 652, 9, 9, 2);
                for (let brick = 0; brick < 54; brick++) { const [x, y] = [120 + luck(brick, 1) * 612, 178 + Math.floor(luck(brick, 2) * 11) * 17]; if (Math.abs(x - 420) > 72 || y < 220) loose.box(stone(brick % 2 ? "#b6aa95" : "#d0c6b3"), x, y, 0, 30, 13, 2.6, 1.6); }
                loose.box(ink, 420, 300, -40, 110, 140, 4, 1);
                for (let bar = 0; bar < 6; bar++) loose.box(iron, 384 + bar * 14.6, 268, -30, 4, 74, 4, 1);
            }), box.deep - 200);
            place.strip({ kind: "sand", colour: "#dcc190" }, [[420, 366, 76], [428, 430, 104], [402, 510, 160], [420, 660, 260]].map(([x, row, broad]) => [x + left, row + top, broad] as const), 1.6);
            grass(box, 66, [0, 372, 852, 606], 28);
        },
    },
    {
        line: 356, bands: day, sun: [470, 60, 24, "#ffd45c", "#fff1c4"],
        lay: (box) => {
            const { place, loose } = box;
            box.hill("#a9c795", 260, [[-120, 220], [200, 190], [460, 226], [700, 186], [980, 220]]);
            box.land({ kind: "stone", colour: "#8b8d95" });
            const pave = (from: number, to: number) => place.tiles({ kind: "stone", colour: "#ffffff" }, ["#cfc7b8", "#c6bdad", "#d8d0c2"], [left - 60, from + top, left + 912, to + top], [66, 62], { high: 4, shift: 0.5 });
            box.under(518, 1, "#a79d8d");
            pave(360, 410);
            pave(520, 650);
            for (let dash = 0; dash < 8; dash++) { const spot = place.at(24 + dash * 116 + left, 462 + top); loose.box({ kind: "painted", colour: "#efe6cf" }, spot.x, spot.y, spot.z - 2, 78, 16, 4, 1.6); }
            for (let at = 0; at < 8; at++) box.set(townHouse(at + 3), 4 + at * 121, 372, { size: 2.12, tint: ["#d9b08c", "#c7d0b0", "#e2cfa6", "#b7c6d6", "#dba797", "#e6d6b6", "#bfcfc4", "#d3b7cc"][at], other: at % 2 ? "#7a828e" : "#93705f" });
        },
    },
    {
        line: 240, bands: day, sun: [80, 84, 30, "#ffd45c", "#fff1c4"],
        lay: (box) => {
            box.hill("#9cc3b2", 220, [[420, 262], [520, 220], [600, 206], [700, 224], [800, 214], [980, 262]], { trees: 26, tone: "#7dae8d", size: 8 });
            const { place, loose } = box;
            const shore = (px: number) => 386 + top + 7 * Math.sin(px * 0.011) + 4 * Math.sin(px * 0.027 + 1);
            loose.within(moved(0, 0, -3), () => place.water(["#6fc9d6", "#48b2cb", "#54bdcd", "#8fdcd4"], box.line + top, { end: 830 }));
            place.ground({ kind: "sand", colour: "#ecd19a" }, { back: shore, rough: 0 });
            for (const [ahead, thick] of [[0, 10], [26, 5]]) froth(loose, Array.from({ length: 90 }, (_, step): Flat => { const px = 470 + step * 11; const { x, y } = place.on(px, 0, place.front.reachOf(shore(px) - ahead * 0.45) - far); return [x, y]; }), 2, 6, (share) => thick + 4 * Math.sin(share * 60), false, "#f4fbf6");
            const random = seeded(12);
            for (let stone = 0; stone < 26; stone++) { const [x, row] = [random() * 852, between(random, 420, 606)]; const spot = box.place.at(x + left, row + top); box.loose.blob({ kind: "clay", colour: ["#f4e6d2", "#d9b08c", "#e9b3a2", "#c9c2b4"][stone % 4] }, spot.x, spot.y, spot.z, 3 + random() * 3, 3.4, 2, 0.2, stone, 1.6, 9); }
        },
    },
    {
        line: 410, bands: ["#dfe6d2", "#dfe6d2"], wall: 0,
        tops: [{ rows: [300, 328], z: 139, near: 566, far: 660 }],
        lay: (box) => {
            const { place, loose } = box;
            box.wall("#e6d5a8");
            box.flat(0, () => { for (let row = 0; row < 5; row++) for (let at = 0; at < 27; at++) loose.box(gloss((row + at) % 2 ? "#e9f0e6" : "#b5d3c6"), -30 + at * 35, 208 + row * 35, 0, 33, 33, 4, 2.4); loose.box({ kind: "painted", colour: "#f3ead8" }, 426, 186, 0, 1000, 8, 8, 2); });
            box.under(410, -2, "#a98a70");
            const near = place.front.reachOf(640 + top) - far;
            for (let line = 0; line < 13; line++) for (let at = -11; at < 12; at++) { const away = near + (line + 0.5) * 66; if (away < box.deep) loose.box({ kind: "enamel", colour: (line + at) % 2 ? "#eee2c8" : "#c98d74" }, 960 + at * 66, -away, -8, 63, 63, 9, 2); }
            const table = box.counter(300, 930, 328, 442);
            loose.box({ kind: "painted", colour: "#8fb3a8" }, table.x, table.y - 60, 8, table.wide, 116, table.tall - 16, 3);
            loose.box(plank, table.x + 4, table.y - 56, table.tall - 9, table.wide + 14, 128, 9, 3);
            for (let door = 0; door < 6; door++) { const x = table.x - table.wide / 2 + (door + 0.5) * (table.wide / 6); loose.box({ kind: "painted", colour: "#a3c4b8" }, x, table.y - 2, 14, table.wide / 6 - 12, 6, table.tall - 50, 3); loose.box({ kind: "painted", colour: "#a3c4b8" }, x, table.y - 2, table.tall - 32, table.wide / 6 - 12, 6, 18, 3); loose.ball(brass, x + (door % 2 ? -1 : 1) * 36, table.y + 4, table.tall - 52, 4.4); loose.ball(brass, x, table.y + 4, table.tall - 23, 4); }
        },
    },
    {
        line: 346, bands: ["#4b4a7e", "#8d6a9c", "#e39a8c", "#f6cc92"], sun: [560, 300, 30, "#ffd99a", "#ffd9a8"],
        mood: { tint: [1.1, 0.96, 0.9], dome: [0.42, 0.4, 0.52] },
        lay: (box) => {
            box.stars(40, 200, 4);
            box.hill("#a97f94", 260, [[-120, 300], [100, 268], [320, 312], [560, 300], [760, 262], [980, 300]]);
            box.hill("#7d7a72", 170, [[-120, 326], [160, 318], [420, 336], [700, 322], [980, 330]], { trees: 34, tone: "#6c7a66", size: 11 });
            box.land({ kind: "grass", colour: "#97a068" });
            box.place.strip({ kind: "sand", colour: "#d3b27e" }, [[600, 390, 80], [470, 430, 130], [400, 500, 210], [430, 660, 330]].map(([x, row, broad]) => [x + left, row + top, broad] as const), 1.6);
            box.pennants("bulbs", [[-30, 268], [276, 250], [566, 254], [880, 262]], -30, 34, 1.2);
            grass(box, 40, [0, 420, 852, 606], 10);
        },
    },
    {
        line: 416, bands: ["#eec3c0", "#eec3c0"], wall: 0,
        tops: [{ rows: [200, 240], z: 250.6, near: 566, far: 650 }],
        lay: (box) => {
            const { loose } = box;
            box.wall("#e9c0b8", undefined, "#f4e6d4");
            box.flat(0, () => { for (let row = 0; row < 8; row++) for (let at = 0; at < 15; at++) loose.lathe({ kind: "paper", colour: "#f4dacd" }, at * 64 - 10 + (row % 2) * 32, 28 + row * 50, 0, eased([[0, 1.6], [8, 1.6], [8.6, 0]], 0.8), 20); });
            box.boards(["#cfa673", "#c79b66", "#d8b07f", "#bf925d"]);
            loose.box({ kind: "wood", colour: "#d3a566" }, 960, -615, 238, 1100, 114, 12, 3);
            for (const x of [-470, -160, 160, 470]) loose.box({ kind: "wood", colour: "#b98a52" }, 960 + x, -640, 196, 10, 58, 42, 4);
            box.set(indoors.rug(0), 430, 540, { size: 3.6, tint: "#7fa9b4", other: "#f0d9a4" });
        },
    },
    {
        line: 340, bands: ["#2f2d57", "#544a80", "#8a6d9a"], sun: [216, 130, 50, "#f6e7b6", "#a99bc0"],
        mood: { tint: [0.96, 0.96, 1.06], dome: [0.42, 0.42, 0.54] },
        lay: (box) => {
            box.stars(34, 220, 6);
            box.hill("#5d5686", 270, [[-120, 300], [120, 262], [330, 312], [560, 280], [740, 310], [980, 270]]);
            box.hill("#4c4c70", 170, [[-120, 326], [180, 318], [420, 334], [660, 316], [980, 328]], { trees: 30, tone: "#474d68", size: 12 });
            box.land({ kind: "grass", colour: "#6f8264" });
            for (const [from, to] of [[-60, 372], [448, 910]]) box.fence("railings", from, to, 346, 0.95, "#4c4a5c");
            box.flat(430, () => { for (const [x, y, reach] of [[-15, -14, 11], [15, 9, 14], [-21, 17, 7], [20, -22, 6], [1, -33, 5], [-2, 33, 6]]) box.loose.ball(clay("#dbc78f"), 216 + x, 130 + y, 14 * Math.sqrt(1 - (x * x + y * y) / 2500) - 0.9, reach, reach, 1.7); });
            box.place.strip({ kind: "stone", colour: "#a69aa6" }, [[412, 343, 58], [408, 384, 74], [396, 440, 96], [430, 520, 150], [400, 660, 240]].map(([x, row, broad]) => [x + left, row + top, broad] as const), 1.8);
            grass(box, 60, [0, 396, 852, 606]);
        },
    },
    {
        line: 316, bands: ["#8fcbe4", "#cfe3da", "#fbe6bd"], sun: [640, 80, 30, "#ffd45c", "#fff1c4"],
        mood: { tint: [1.08, 1, 0.88] },
        lay: (box) => {
            box.hill("#edcf97", 270, [[-120, 270], [80, 246], [280, 286], [520, 250], [760, 280], [980, 244]], { kind: "sand" });
            box.hill("#e2b878", 170, [[-120, 300], [190, 296], [430, 312], [640, 284], [820, 302], [980, 290]], { kind: "sand" });
            box.land({ kind: "sand", colour: "#e9c787" }, 0.3, (x, away) => (Math.sin(away * 0.045 + Math.sin(x * 0.006) * 2.4) > 0.55 ? "#e0b977" : "#ecca8b"));
            box.strewn([tuft], 34, [0, 360, 852, 606], [0.7, 1.1], ["#a9a35a", "#97a05c"], 30);
        },
    },
    {
        line: 384, bands: ["#3f6f78", "#3f6f78"], wall: 0,
        tops: [{ rows: [300, 478], z: 29, near: 322, far: 790 }],
        lay: (box) => {
            const { loose } = box;
            box.flat(0, () => loose.box({ kind: "cloth", colour: "#2f5f6b" }, 426, 180, -14, 1200, 520, 12, 1));
            box.curtain(-60, 912, -30, 392, "#4d8a94", 0, 34);
            box.curtain(-70, 42, -30, 402, "#a8434d", -60, 24);
            box.curtain(810, 922, -30, 402, "#a8434d", -60, 24);
            box.boards(["#7d5a45", "#74523e", "#86624b"], [-60, 912, 470, 640], [76, 300]);
            const edge = box.counter(-120, 972, 478, 506);
            for (let at = 0; at < 24; at++) loose.box({ kind: "floor", colour: ["#cf9f66", "#c59259", "#d8aa72"][at % 3] }, edge.x + ((at + 0.5) / 24 - 0.5) * edge.wide, edge.y - 250, edge.tall - 8, edge.wide / 24 - 2, 500, 8, 1.4);
            loose.box({ kind: "painted", colour: "#a8434d" }, edge.x, edge.y - 6, -4, edge.wide, 14, edge.tall - 2, 3);
            for (let bulb = 0; bulb < 27; bulb++) loose.ball({ kind: "glow", colour: "#ffe3a0", glow: 0.35 }, edge.x + ((bulb + 0.5) / 27 - 0.5) * edge.wide, edge.y + 5, edge.tall * 0.46, 5.4);
            box.flat(-40, () => { loose.box(iron, 426, 14, 20, 1000, 7, 7, 3); for (const x of [150, 426, 702]) { loose.box(ink, x, 24, 8, 26, 26, 28, 7); loose.ball({ kind: "glow", colour: "#ffe9b0", glow: 0.4 }, x, 38, 24, 11, 5, 11); } });
            for (const x of [-420, 0, 420]) box.place.toys.light([960 + x, edge.y - 160, 330], 420, "#ffe2ac", 0.5);
        },
    },
    {
        line: 520, bands: ["#6fb9e6", "#a3d6ee", "#dbeeee", "#f6edd6"], sun: [680, 48, 30, "#ffd45c", "#fff1c4"], aloft: true,
        lay: (box) => {
            const { loose } = box;
            box.flat(424, () => {
                for (const [arc, colour] of ["#e08a7a", "#edb878", "#ecd88c", "#a5c98c", "#8fb9d6"].entries()) {
                    const [out, inner] = [424 - arc * 17, 408 - arc * 17];
                    const bow = (reach: number, way: number) => Array.from({ length: 41 }, (_, step): Flat => { const turn = Math.PI * (1 + (way > 0 ? step : 40 - step) / 40); return [300 + Math.cos(turn) * reach, 640 + Math.sin(turn) * reach]; });
                    loose.slab({ kind: "paper", colour }, [[...bow(out, 1), ...bow(inner, -1)]], 0, 7, 2);
                }
            });
            box.hill("#a9c98c", 200, [[-120, 560], [80, 524], [300, 548], [520, 516], [720, 546], [980, 520]], { trees: 20, tone: "#86b070", size: 8 });
            box.land({ kind: "grass", colour: "#9cc06c" }, 0.6);
            for (const [x, row, look] of [[150, 556, 0], [186, 562, 1], [620, 552, 2], [650, 560, 3], [672, 552, 1]]) box.set(house(look), x, row, { size: 0.34, tint: "#f0e2c6", other: "#c4664e" });
            box.strewn([bush], 34, [0, 540, 852, 606], [0.24, 0.42], greens, 18);
        },
    },
];

const settingOf = ({ line, bands, sun, mood }: Stage, seed: number): Front => {
    const [red, green, blue] = mood?.dome ?? [0.4, 0.42, 0.47];
    const sky: Sky = { bands, haze: bands[bands.length - 1], reach: 60000, mood: { lamp: [-0.46, 0.6, 0.66], front: 1.3, exposure: 1.1, pool: [960, 640, 1100, 0.16], ...mood, dome: [red * 0.76, green * 0.76, blue * 0.76] } };
    return new Front({ foot: 1010, horizon: top + line, deep: far * (946 / (line + 336) - 1), tall: 660, sky, sun: sun && [sun[0] + left, sun[1] + top, sun[2]], seed });
};
const fronts = stages.map(settingOf);

const onWall = new Set(["clock", "painting", "banner"]);
const unhung = new Set(["cloud", "star", "balloons", "spider", ...onWall]);
const thread: Skin = { kind: "clay", colour: "#cdd2cf" };

const standOf = ({ place, line, deep }: Box, { wall, gated = 0, tops = [], aloft }: Stage, { what, x, y }: Thing): Spot => {
    const [px, row] = [x + left, y + top];
    if (onWall.has(what) && wall !== undefined && y < line) return place.on(px, row, deep + wall - 3 - (Math.abs(x - 426) < 80 ? gated : 0));
    const { eye, high: over } = place.front;
    const level = tops.find(({ rows: [from, to] }) => y >= from - 8 && y <= to + 8);
    if (level) return place.on(px, row, clamp(((over - level.z) * far) / (row - eye) - far, level.near, level.far));
    if (aloft || y < line + 4) return place.on(px, row, aloft ? 300 - y * 0.42 : deep - (wall === undefined ? 60 + 110 * (y / line) : 56 + 24 * (y / line)));
    return place.at(px, row);
};

const lay = (place: Place, stage: Stage, mirrored: boolean, things: readonly Thing[]): void => {
    const { toys } = place;
    const box = new Box(place, stage.line);
    const build = () => {
        if (stage.wall === undefined || stage.wall < 0) box.paper(stage);
        stage.lay(box);
    };
    if (mirrored) {
        toys.loose.within(placed(moved(1920, 0, 0), sized(-1, 1, 1)), build);
        for (const [at, rise] of toys.rises.entries()) toys.rises[at] = (x, y) => rise(1920 - x, y);
    } else build();
    toys.loose.isWet = false;
    for (const thing of things) {
        const spot = standOf(box, stage, thing);
        const isFlush = onWall.has(thing.what) && stage.wall !== undefined && thing.y < stage.line;
        const [x, y, z] = layThing(place, thing, spot, isFlush, stage.wall === 0 && !isFlush ? box.deep + spot.y - 6 : undefined);
        if ((stage.aloft || thing.y < stage.line + 4) && !unhung.has(thing.what) && !stage.tops?.some(({ rows: [from, to] }) => thing.y >= from - 8 && thing.y <= to + 8)) toys.loose.tube(thing.what === "pendant" ? ink : thread, [[x, y, z], [x, y, 900]], (thing.what === "pendant" ? 1.5 : 0.5) * spot.grown, 5);
    }
};

export const drawStage = (context: Paint, role: string, key: string, scene: number, mirrored: boolean, things: readonly Thing[]): boolean => fronts[scene].layer(context, role, key, (place) => lay(place, stages[scene], mirrored, things), [left, top, left + wide, top + high]);

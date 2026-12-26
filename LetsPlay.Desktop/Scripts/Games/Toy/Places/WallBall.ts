import { angleBetween, clamp, mix } from "../../Geometry.ts";
import { clay } from "../Clay.ts";
import { rack, target } from "../CourtLand.ts";
import type { Diorama } from "../Diorama.ts";
import type { Look, Spot } from "../Folk.ts";
import { crowd, person } from "../Folk.ts";
import { flatToy, showToy } from "../Front.ts";
import { paced } from "../Harbour.ts";
import { fruit } from "../Indoors.ts";
import { blend, colourOf } from "../Isle.ts";
import { torch } from "../IsleModels.ts";
import { model } from "../Models.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { brazier } from "../Outdoors.ts";
import { isInside } from "../Outlines.ts";
import { iron, lanterns, luck, whole } from "../Props.ts";
import { amphora, baldachin, dolphin, drawCloth, drawLion, fighter, gladiator, gold, grating, peacockFan, racing, sash, soldier, soldierGear, spina, tessera, tuba } from "../Rome.ts";
import type { Mood } from "../Stage.ts";

type Paint = CanvasRenderingContext2D;
interface Arena {
    sides: number;
    inner: number;
    outer: number;
    x: number;
    y: number;
}

const wall = 46;
const walk = 40;
const deep = 26;
const step = 8;
const sunny = 6;
const oval = 0.9;
const marble: Skin = { kind: "stone", colour: "#e4d3b2" };
const travertine: Skin = { kind: "stone", colour: "#cfb184" };
export const closed = ["#8f7a56", "#e6d2aa"] as const;
export const noon: Partial<Mood> = { tint: [1.04, 1, 0.93], front: 2.4, pool: [960, 545, 1150, 0.22] };

const bowlOf = ({ sides, inner, outer, x, y }: Arena) => {
    const grown = (outer * (inner + 78)) / inner;
    const reaches = Array.from({ length: sides }, (_, corner) => { const turn = ((corner - 0.5) * whole) / sides - Math.PI / 2; return Math.hypot(Math.cos(turn) * grown, (y + Math.sin(turn) * grown - 552) / oval); });
    return { x, y: 552, wide: Math.min(800, Math.max(...reaches)) };
};
type Bowl = ReturnType<typeof bowlOf>;
const rim = ({ x, y, wide }: Bowl, turn: number, out = 0): Flat => [x + Math.cos(turn) * (wide + out), y + Math.sin(turn) * (wide + out) * oval];
const inward = (turn: number): number => Math.atan2(Math.sin(turn) / oval, Math.cos(turn)) + Math.PI / 2;
const tier = (out: number): number => wall + step * Math.max(0, Math.floor((out - walk) / deep) + 1);
const slope = (out: number): number => wall + step * ((out - walk) / deep + 1);
const apartBy = (one: number, other: number): number => Math.abs(angleBetween(one, other));
const [denAt, boxAt, bandAt] = [-Math.PI + 0.46, -0.03, -0.62];
const aisles = Array.from({ length: 24 }, (_, at) => (at / 24) * whole + 0.13);

const polygon = ({ sides, inner, outer, x, y }: Arena, out: number): Flat[] => Array.from({ length: sides }, (_, corner) => {
    const turn = ((corner - 0.5) * whole) / sides - Math.PI / 2;
    const far = (outer * (inner + out)) / inner;
    return [x + Math.cos(turn) * far, y + Math.sin(turn) * far];
});

const blues = ["#275a94", "#24538b", "#2b619c", "#235087"].map(colourOf);
const pale = colourOf("#9cc6e4");
const mosaic = (toys: Diorama, arena: Arena): void => {
    const { loose } = toys;
    const { sides, inner, x, y } = arena;
    const outline = polygon(arena, 0);
    const rows = Math.round((0.38 * inner) / 9.4);
    const high = (0.38 * inner) / rows;
    const reach = clamp((0.62 * inner - 84) * 0.44, 42, 84);
    loose.wear({ kind: "enamel", colour: "#ffffff" });
    for (let row = 0; row * high < inner - 60; row++) {
        const [far, near] = [1 - (row * high + 0.5) / inner, 1 - ((row + 1) * high - 0.5) / inner];
        for (let side = 0; side < sides; side++) {
            const [[fromX, fromY], [toX, toY]] = [outline[side], outline[(side + 1) % sides]];
            const long = Math.hypot(toX - fromX, toY - fromY) * far;
            const count = Math.max(1, Math.round(long / 9.8));
            const spotAt = (share: number, size: number): Flat => [x + (mix(fromX, toX, share) - x) * size, y + (mix(fromY, toY, share) - y) * size];
            for (let place = 0; place < count; place++) {
                const [from, to] = [(place + 0.06) / count, (place + 0.94) / count];
                const seed = row * 211 + side * 37 + place;
                tessera(loose, [spotAt(from, far), spotAt(to, far), spotAt(from, near), spotAt(to, near)], blend(blues[Math.floor(luck(seed, 3) * 3.99)], pale, row === rows ? 0.62 : 0.14 * (row * high) / inner), seed);
            }
        }
    }
    const print = toys.print(-0.05, 0.05);
    print.globalAlpha = 0.86;
    const pod = sides === 3 ? 3 : 4;
    for (let swimmer = 0; swimmer < pod; swimmer++) {
        const turn = ((swimmer + 0.5) / pod) * whole;
        const far = pod === 3 ? 160 : (84 + 0.62 * inner) / 2 + 6;
        print.save();
        print.translate(x + Math.cos(turn) * far, y + Math.sin(turn) * far);
        print.rotate(turn + Math.PI / 2);
        print.scale(reach, swimmer % 2 ? reach * 0.94 : reach);
        dolphin(print, "#4f8abf", "#86b6da", "#1d3f6a");
        print.restore();
    }
    loose.lathe({ kind: "stone", colour: "#27507f" }, x, y, 0, [[0, 0.3, 0, 1], [84, 0.3, 0, 1]], 72);
    loose.wear({ kind: "enamel", colour: "#ffffff" });
    for (let ring = 0; ring < 6; ring++) {
        const [far, near] = [82.6 - ring * 8.6, 74.6 - ring * 8.6];
        const count = Math.round((far * whole) / 9);
        for (let place = 0; place < count; place++) {
            const spotAt = (share: number, reached: number): Flat => { const turn = ((place + share) / count) * whole; return [x + Math.cos(turn) * reached, y + Math.sin(turn) * reached]; };
            const ray = Math.cos((place / count) * whole * 8) > 0.92 - ring * 0.3;
            const [a, b, c, d] = [spotAt(0.06, far), spotAt(0.94, far), spotAt(0.06, near), spotAt(0.94, near)];
            tessera(loose, [a, b, c, d], blend(blues[(place * 3 + ring) % 4], pale, ring ? (ray ? 0.36 : 0.08) : 0.66), ring * 97 + place, 0.6);
        }
    }
    loose.lathe({ kind: "metal", colour: "#8a6536" }, x, y, 0.3, eased([[0, 0], [30, 0], [30, 1.4], [0, 1.4]], 0.6), 40);
    loose.lathe(marble, x, y, 1.4, eased([[0, 0], [25, 0], [24, 1.4], [0, 1.8]], 0.6), 40);
    loose.lathe({ kind: "enamel", colour: "#3a74b4" }, x, y, 3, eased([[0, 0], [9, 0], [0, 1]], 0.4), 24);
};

const kerbstone = (): Mould => model("ball kerbstone", (mould) => mould.box({ kind: "stone", colour: "#ffffff", tint: 1 }, 0, 0, -14, 44, 12, 20, 1.8));
const field = (toys: Diorama, arena: Arena): void => {
    const { loose } = toys;
    loose.slab({ kind: "sand", colour: "#cfaa71" }, [[[-80, -80], [2000, -80], [2000, 1200], [-80, 1200]], polygon(arena, 58)], -6, 6, 0);
    loose.box({ kind: "wood", colour: "#43352f" }, 960, 545, -20, 1500, 1300, 5, 0);
    loose.slab({ kind: "stone", colour: "#27507f" }, [polygon(arena, 0)], -15, 14.9, 0.2);
    mosaic(toys, arena);
    const corners = polygon(arena, 60);
    for (const [side, [fromX, fromY]] of corners.entries()) {
        const [toX, toY] = corners[(side + 1) % corners.length];
        const long = Math.hypot(toX - fromX, toY - fromY) - 18;
        const count = Math.round(long / 45);
        for (let stone = 0; stone < count; stone++) {
            const share = (9 + ((stone + 0.5) / count) * long) / (long + 18);
            toys.copy(kerbstone(), placed(moved(mix(fromX, toX, share), mix(fromY, toY, share)), spun(Math.atan2(toY - fromY, toX - fromX)), sized(long / count / 44.8, 1, 1)), ["#e9dabb", "#dccaa4", "#f0e3c8", "#d5c19a"][Math.floor(luck(stone, side) * 3.99)], undefined, stone);
        }
        loose.lathe(marble, fromX, fromY, -14, eased([[0, 0], [11, 0], [11, 23], [7, 26], [0, 27]], [0, 1, 3, 2, 0]), 28);
    }
};

const stands = (toys: Diorama, bowl: Bowl): void => {
    const { loose } = toys;
    const { x, y, wide } = bowl;
    const points: Flat[] = [];
    for (let row = 21; row >= 0; row--) points.push([wide + walk + deep * (row + 1), wall + step * (row + 1)], [wide + walk + deep * row, wall + step * (row + 1)]);
    loose.within(placed(moved(x, y), sized(1, oval, 1)), () => {
        loose.lathe(travertine, 0, 0, 0, eased([...points, [wide + walk, wall - 4]], 1.8, 2), 200);
        loose.lathe(marble, 0, 0, 0, eased([[wide + walk + 2, wall], [wide - 5, wall], [wide - 5, wall - 7], [wide, wall - 8], [wide, wall - 13]], 1.4, 2), 200);
        loose.lathe({ kind: "painted", colour: "#a8432f" }, 0, 0, 0, eased([[wide, wall - 12], [wide, 9]], 0), 200);
        loose.lathe(marble, 0, 0, 0, eased([[wide, 10], [wide - 4, 9], [wide - 4, 0]], 1, 2), 200);
    });
    for (const { x: atX, y: atY } of paced(Array.from({ length: 180 }, (_, spot) => rim(bowl, (spot / 180) * whole, -2)), 48)) if (atY < 640) loose.box(marble, atX, atY, 0, 9, 9, wall - 4, 1.6);
    for (let swag = 0; swag < 60; swag++) {
        const [from, to] = [(swag / 60) * whole, ((swag + 1) / 60) * whole];
        if (rim(bowl, from)[1] > 560) continue;
        loose.tube({ kind: "foliage", colour: "#6f8f45" }, Array.from({ length: 9 }, (_, spot): Vec => [...rim(bowl, mix(from, to, spot / 8), -7), wall - 6 - 15 * Math.sin((spot / 8) * Math.PI)]), (share) => 2 + 1.5 * Math.sin(share * Math.PI), 7);
        loose.ball({ kind: "cloth", colour: swag % 2 ? "#e2b14c" : "#c8553f" }, ...rim(bowl, from, -8), wall - 5, 3.6);
    }
    for (const [fire, turn] of [denAt - 0.26, denAt + 0.3, boxAt - 0.24, boxAt + 0.25, -1.9, 1.02, 2.12].entries()) toys.put(brazier(0), ...rim(bowl, turn, 22), { z: wall, size: 0.62 + (fire % 2) * 0.06, turn: fire, tint: "#c79a4c" });
    for (const [aisle, turn] of aisles.entries()) for (let row = 0; row < 14; row++) {
        const [atX, atY] = rim(bowl, turn, walk + deep * row);
        if (atX < -20 || atX > 1940) continue;
        loose.within(placed(moved(atX, atY, wall + step * row), spun(inward(turn))), () => { for (const half of [0, 1]) loose.box({ kind: "stone", colour: (aisle + half) % 2 ? "#cfb286" : "#d9bf94" }, 0, 6.4 - half * 13, -4, 20, 13.4, 4 + (step * (half + 1)) / 2, 1.2); });
    }
};

const isFree = (bowl: Bowl, turn: number, row: number): boolean => aisles.every((aisle) => apartBy(turn, aisle) * bowl.wide > 19) && !(apartBy(turn, boxAt) * bowl.wide < 126 && row < 5) && !(apartBy(turn, denAt) * bowl.wide < 118 && row < 4);
interface Seat {
    x: number;
    y: number;
    z: number;
    turn: number;
    way: number;
    waves: boolean;
}
const benches = new Map<number, Seat[]>();
const seatsOf = (arena: Arena): Seat[] => {
    const kept = benches.get(arena.sides);
    if (kept) return kept;
    const bowl = bowlOf(arena);
    const seats = Array.from({ length: sunny + 3 }, (_, row) => {
        const out = walk + deep * row + 7;
        return paced(Array.from({ length: 150 }, (_, spot) => rim(bowl, (spot / 150) * whole, out)), 25.5).flatMap(({ x, y }, place): Seat[] => {
            const turn = Math.atan2((y - bowl.y) / oval, x - bowl.x);
            const z = tier(out);
            const seed = row * 173 + place;
            const isSeen = x > -20 && x < 1940 && y - z * 0.75 > 40 && y - z * 0.75 < 1040;
            return isSeen && luck(seed, 1) > 0.14 && isFree(bowl, turn, row) ? [{ x: x + 3 * (luck(seed, 2) - 0.5), y, z, turn, way: inward(turn), waves: row < sunny && luck(seed, 4) < 0.32 }] : [];
        });
    }).flat();
    benches.set(arena.sides, seats);
    return seats;
};
const togas: Parameters<typeof crowd>[2] = {
    size: 0.8, up: 0.3, legs: ["sit"], wears: ["dress"], builds: [1, 1, 2, 1, 0, 1], heads: ["short", "curls", "bun", "bald", "short", "scarf", "wreath", "long", "short", "bun"],
    shirts: ["#efe2c8", "#e6d3ae", "#efe2c8", "#c9654e", "#dca653", "#86a0b0", "#b283a8", "#e9d8ba", "#8fa06a"], hats: ["#d98c6a", "#e6cf9a", "#9fb3a6"], trousers: ["#c9654e", "#dca653", "#efe2c8"], skins: ["#e9b68c", "#d19a6c", "#b97d52", "#f0c49c"],
};

const sails = ({ loose }: Diorama, bowl: Bowl): void => {
    const count = 26;
    for (let sail = 0; sail < count; sail++) {
        const [from, to] = [((sail + 0.09) / count) * whole, ((sail + 0.91) / count) * whole];
        if (Math.abs(Math.cos((from + to) / 2)) < 0.4) continue;
        const inner = walk + deep * sunny + [8, 22, 0, 15][sail % 4] + 96 * Math.max(0, Math.sin((from + to) / 2));
        const spotOf = (across: number, down: number): Vec => {
            const turn = mix(from, to, across);
            const belly = Math.sin(across * Math.PI);
            const billow = Math.abs(Math.sin(across * 5 * Math.PI)) ** 0.7;
            const out = mix(600, inner + 30 * belly - 5 * billow, down);
            const [x, y] = rim(bowl, turn, out);
            return [x, y, slope(out) + 56 - 15 * belly * (0.4 + 0.6 * down) + 11 * billow];
        };
        const isRust = sail % 2 === 1;
        loose.sheet({ kind: "cloth", colour: isRust ? "#ad5238" : "#dcc79d" }, 31, 11, spotOf, -1);
        loose.sheet({ kind: "cloth", colour: isRust ? "#dbb060" : "#ad5238" }, 31, 3, (across, down) => { const [x, y, z] = spotOf(across, 0.93 + 0.05 * down); return [x, y, z + 2]; }, -1);
        for (const seam of [0.2, 0.4, 0.6, 0.8]) loose.sheet({ kind: "cloth", colour: isRust ? "#94432c" : "#c4ab7c" }, 3, 17, (across, down) => { const [x, y, z] = spotOf(seam + (across - 0.5) * 0.014, down * 0.92); return [x, y, z + 0.7]; }, -1);
        for (const [side, turn] of [from, to].entries()) {
            const [x, y] = rim(bowl, turn, inner - 6);
            const z = slope(inner) + 56;
            loose.tube({ kind: "wood", colour: "#8a5f3c" }, [[x, y, z - 58], [x, y, z + 7]], 2.4, 8);
            loose.ball(gold, x, y, z + 9, 3.6);
            loose.tube({ kind: "cloth", colour: "#d8c396" }, Array.from({ length: 6 }, (_, spot) => { const out = mix(inner - 6, 600, spot / 5); const [ropeX, ropeY] = rim(bowl, turn + (side ? 0.012 : -0.012), out); return [ropeX, ropeY, slope(out) + 59] as Vec; }), 1.1, 6);
        }
    }
};

const floor = 68;
const grand = 1.14;
const local = (bowl: Bowl, at: number, x: number, y: number): Flat => {
    const [turn, [fromX, fromY]] = [inward(at), rim(bowl, at)];
    return [fromX + Math.cos(turn) * x - Math.sin(turn) * y, fromY + Math.sin(turn) * x + Math.cos(turn) * y];
};
const imperial = (toys: Diorama, bowl: Bowl): void => {
    const { loose } = toys;
    const [x, y] = rim(bowl, boxAt);
    const turn = inward(boxAt);
    const seat = (atX: number, atY: number) => local(bowl, boxAt, atX * grand, atY * grand);
    loose.within(placed(moved(x, y), spun(turn), sized(grand, grand, 1)), () => {
        loose.box(marble, 0, -58, 0, 196, 130, floor, 3);
        loose.box({ kind: "felt", colour: "#8d3fa0" }, 0, -48, floor - 1, 150, 92, 2.2, 0.8);
        loose.box({ kind: "felt", colour: "#e2b14c" }, 0, -48, floor - 1, 158, 100, 1.4, 0.6);
        for (let post = 0; post < 15; post++) loose.lathe(marble, -91 + post * 13, 2, floor, eased([[0, 0], [3, 0], [1.6, 3], [3, 8], [1.8, 13], [0, 13]], 0.8), 12);
        loose.box(gold, 0, 2, floor + 12.4, 194, 7, 4, 1.6);
        for (const side of [-1, 1]) {
            loose.tube(gold, [[side * 92, 4, floor + 14], [side * 92, 4, floor + 58]], 1.6, 8);
            loose.sheet({ kind: "cloth", colour: "#a8322c" }, 7, 9, (across, down) => [side * 92 + (across - 0.5) * 19, 6 + Math.sin(across * 6) * 0.8, floor + 53 - down * 25]);
            loose.tube(gold, [[side * 92 - 11, 6, floor + 53], [side * 92 + 11, 6, floor + 53]], 1.1, 6);
            loose.ball(gold, side * 92, 4, floor + 62, 5.4, 3, 4);
            for (const wing of [-1, 1]) loose.ball(gold, side * 92 + wing * 5.4, 4, floor + 66, 3, 1.6, 6);
        }
        loose.within(moved(0, 0, floor), () => baldachin(loose));
        loose.box({ kind: "wood", colour: "#6a3d2a" }, 0, -36, floor, 27, 24, 10, 2);
        loose.box(gold, 0, -47, floor, 31, 5, 38, 4);
        loose.box({ kind: "wood", colour: "#7d4a30" }, 40, -26, floor, 30, 20, 13, 2);
    });
    const people: readonly (readonly [number, number, number, Look, number])[] = [
        [0, -34, 1.12, { wears: "robe", shirt: "#7d3f98", legs: "sit", arms: "wave", head: "wreath", hat: "#d9a93f", hair: "#6b4a30", build: 2, skin: "#e9b68c", up: 0.2 }, 0],
        [-70, -30, 1, soldier, 0.1], [72, -30, 1, soldier, -0.1],
    ];
    for (const [atX, atY, size, look, facing] of people) {
        const [spotX, spotY] = seat(atX, atY);
        for (const mould of [person(look), ...(look === soldier ? [soldierGear()] : [])]) toys.put(mould, spotX, spotY, { z: floor, size: size * 1.2, turn: turn + facing });
    }
    crowd(toys, [[...seat(-42, -34), floor, turn - 0.2]], { ...togas, seed: 4, size: 1.18, wears: ["robe"], builds: [1], arms: ["lap"], heads: ["bun"], shirts: ["#e8cf9c"] });
    crowd(toys, [[...seat(24, -54), floor, turn + 0.2]], { ...togas, seed: 9, size: 1.18, legs: ["stand"], wears: ["dress"], builds: [1], arms: ["reach"], heads: ["curls"], shirts: ["#dfe3d2"], skins: ["#a0673f"] });
    toys.put(fruit(4), ...seat(40, -26), { z: floor + 13, size: 1.1, turn });
};

const pen = 74;
const den = ({ loose }: Diorama, bowl: Bowl): void => loose.within(placed(moved(...rim(bowl, denAt)), spun(inward(denAt))), () => {
    loose.box(marble, 0, -44, 0, 200, 92, pen - 2, 1);
    loose.box({ kind: "sand", colour: "#c4955a" }, 0, -44, pen - 4, 194, 88, 4, 1);
    for (const side of [-1, 1]) loose.box(marble, side * 102, -44, 0, 11, 98, pen + 20, 2.4);
    loose.box(marble, 0, -92, 0, 214, 11, pen + 24, 2.4);
    loose.lathe({ kind: "stone", colour: "#a98f6c" }, 78, -72, pen, eased([[0, 0], [10, 0], [12, 7], [10, 7], [8, 3], [0, 3]], [0, 1.4, 1, 1, 1, 0]), 24);
    loose.lathe({ kind: "water", colour: "#6fb0c8" }, 78, -72, pen + 5, [[0, 0, 0, 1], [9, 0, 0, 1]], 20);
    for (const [x, y, turn] of [[4, -20, 0.6], [16, -76, 2.2]]) loose.within(placed(moved(x, y, pen + 1.6), spun(turn)), () => { loose.tube(clay("#f0e4cb"), [[-7, 0, 0], [7, 0, 0]], 1.4, 7); for (const end of [-8, 8]) for (const side of [-1, 1]) loose.ball(clay("#f0e4cb"), end, side * 1.6, 0, 2); });
});
const pride = [{ x: -46, y: -46, lean: 0.24, isManed: true, pause: 9200 }, { x: 40, y: -48, lean: -0.3, isManed: false, pause: 12700 }];

const props = (toys: Diorama, arena: Arena, bowl: Bowl): void => {
    const { loose } = toys;
    const kerb = polygon(arena, 76);
    const rooms = Array.from({ length: 72 }, (_, at) => {
        const turn = (at / 72) * whole;
        let free = 0;
        while (free < 460 && !isInside(kerb, ...rim(bowl, turn, -free - 8))) free += 8;
        const [x, y] = rim(bowl, turn, -free * 0.52);
        return { turn, free, x, y };
    }).filter(({ x, y }) => x > 40 && x < 1880 && y > 120 && y < 950);
    for (const out of [-30, -52, -150, -172, -270, -292]) {
        let run: Vec[] = [];
        const flush = () => { if (run.length > 3) loose.tube({ kind: "sand", colour: "#b58f58" }, run, 3, 6); run = []; };
        for (let at = 0; at <= 240; at++) {
            const [x, y] = rim(bowl, (at / 240) * whole, out + 5 * Math.sin(at * 0.21));
            if (isInside(kerb, x, y)) flush();
            else run.push([x, y, -2.1]);
        }
        flush();
    }
    const taken: number[] = [denAt + 0.1, boxAt];
    const lay = (need: number, room: number, put: (x: number, y: number, way: number, free: number) => void) => {
        const best = rooms.filter(({ turn, free }) => free >= need && taken.every((other) => apartBy(turn, other) > room)).sort((one, other) => other.free - one.free)[0];
        if (!best) return;
        taken.push(best.turn);
        put(best.x, best.y, inward(best.turn), best.free);
    };
    lay(104, 0.5, (x, y, way, free) => {
        racing(toys, x, y, way, 0);
        if (free > 220) racing(toys, x + Math.cos(way) * 70 - Math.sin(way) * 70, y + Math.sin(way) * 70 + Math.cos(way) * 70, way, 1);
    });
    lay(230, 0.4, (x, y) => toys.put(spina(), x, y, { z: 0 }));
    lay(84, 0.5, (x, y) => {
        for (const side of [-1, 1]) {
            const look: Look = side > 0 ? { ...gladiator, build: 2, skin: "#a0673f", shirt: "#a0673f", trousers: "#4f7a86" } : gladiator;
            for (const mould of [person(look), fighter(look, side > 0 ? iron : gold)]) toys.put(mould, x + side * 21, y + side * 6, { z: 0, size: 1.2, turn: (x > 960 ? -Math.PI / 2 : Math.PI / 2) + side * 0.5 });
        }
    });
    lay(150, 0.36, (x, y) => { toys.put(rack(0), x - 30, y - 8, { z: 0, size: 1.05, turn: 0.2 }); toys.put(target(1), x + 44, y + 6, { z: 0, size: 0.85, turn: -0.4 }); });
    lay(60, 0.42, (x, y) => { for (const [at, [atX, atY, size, colour]] of ([[-15, 0, 1, "#b8683f"], [6, -7, 1.15, "#a55a36"], [17, 8, 0.8, "#c98455"]] as const).entries()) toys.put(amphora(at), x + atX, y + atY, { z: 0, size, tint: colour }); });
    lay(52, 0.42, (x, y, way) => {
        loose.within(placed(moved(x, y, 2), spun(way + 0.4)), () => { loose.tube({ kind: "wood", colour: "#9a6c40" }, [[-34, 0, 0], [26, 0, 0]], 1.4, 6); for (const side of [-1, 0, 1]) loose.tube(iron, [[26, side * 0.6, 0], [30, side * 5, 0], [42, side * 5, 0]], 1, 6); });
        loose.lathe({ kind: "metal", colour: "#b98a4c" }, x + 12, y + 17, 0.4, eased([[0, 0], [13, 0], [12, 2], [0, 4.6]], [0, 0.8, 3, 0]), 30);
        loose.lathe(iron, x + 12, y + 17, 3.8, eased([[0, 0], [4, 0], [0, 3]], [0, 1, 0]), 16);
    });
};

export const drawArena = (context: Paint, now: number, arena: Arena, goals: readonly (number | undefined)[]): void => {
    const bowl = bowlOf(arena);
    const shown = ([x, y]: Flat, z: number): Flat => [x, y - z * 0.75];
    for (const [at, { x, y, lean, ...lion }] of pride.entries()) drawLion(context, ...shown(local(bowl, denAt, x, y), pen), { ...lion, turn: inward(denAt) + Math.PI / 2 + lean, seed: at }, now);
    showToy(context, grating(inward(denAt), 190), ...shown(rim(bowl, denAt), pen));
    showToy(context, peacockFan, ...shown(local(bowl, boxAt, 20 * grand, -58 * grand), floor + 24), { turn: 0.3 + 0.16 * Math.sin(now / 620), size: 0.86 });

    const shouts = goals.flatMap((at, side) => (at !== undefined && now >= at && now - at < 2800 ? [{ age: now - at, from: (side / arena.sides) * whole - Math.PI / 2 }] : []));
    for (const [at, { x, y, z, turn, waves }] of seatsOf(arena).entries()) {
        if (!waves) continue;
        const idle = (now / 5200 + luck(at, 9)) % 1;
        const stir = Math.max(idle < 0.12 ? 0.45 * Math.sin((idle / 0.12) * Math.PI) : 0, ...shouts.map(({ age, from }) => Math.sin(clamp((age / 620 - apartBy(turn, from)) / 1.2, 0, 1) * Math.PI)));
        if (stir > 0.04) drawCloth(context, x, y - z * 0.75, stir, at, now);
    }
};

export const layArena = (toys: Diorama, arena: Arena): void => {
    const bowl = bowlOf(arena);
    toys.top = 240;
    field(toys, arena);
    stands(toys, bowl);
    imperial(toys, bowl);
    den(toys, bowl);
    props(toys, arena, bowl);
    lanterns(toys, [-0.86, -0.44, 0, 0.44, 0.86].flatMap((turn) => [-1, 1].map((side): Flat => [960 + side * 588 * Math.cos(turn), 540 + 588 * Math.sin(turn)])), { lights: [torch] });
    const seats = seatsOf(arena);
    for (const waves of [false, true]) for (const isRoman of [false, true]) {
        const row = seats.filter((seat, at) => seat.waves === waves && luck(at, 6) < 0.46 === isRoman);
        crowd(toys, row.map(({ x, y, z, way }): Spot => [x, y, z, way]), { ...togas, ...(isRoman ? { builds: [1], wears: ["robe"], shirts: ["#efe2c8", "#e6d3ae", "#f1e6d0"], heads: ["short", "curls", "bald", "wreath", "short", "bun"] } : {}), seed: waves ? 5 : 2, arms: waves ? ["cheer"] : ["lap", "clap"] });
        if (isRoman) for (const [at, { x, y, z, way }] of row.entries()) toys.put(sash(), x, y, { z, size: 0.8, turn: way, tint: ["#b5342b", "#8a4a9c", "#d49a3c", "#5f7f4a", "#b5342b", "#4c7a92"][at % 6] });
    }
    for (const [guard, turn] of [2.36, 2.79, 3.16, 0.36, 0.72, -0.37, -1.02, -2.05].entries()) {
        const [x, y] = rim(bowl, turn, 15);
        for (const mould of [person(soldier), soldierGear()]) toys.put(mould, x, y, { z: wall, size: 0.96, turn: inward(turn) + 0.3 * (luck(guard, 3) - 0.5) });
    }
    for (let horn = 0; horn < 5; horn++) {
        const turn = bandAt + (horn - 2) * 0.052;
        const [x, y] = rim(bowl, turn, 17);
        crowd(toys, [[x, y, wall, inward(turn)]], { ...togas, seed: horn, size: 0.98, legs: ["stand"], wears: ["dress"], builds: [1], arms: ["reach"], heads: [horn % 2 ? "curls" : "short"], shirts: [horn % 2 ? "#e9d9b8" : "#b0713a"] });
        toys.put(tuba(), x, y, { z: wall, size: 0.98, turn: inward(turn) });
    }
    sails(toys, bowl);
};

export const postToy = (context: Paint, x: number, y: number): boolean => showToy(context, flatToy("ball post", [44, 44], (mould) => {
    mould.lathe(marble, 0, 0, 0, eased([[0, 0], [13, 0], [13, 5], [11, 8], [0, 8]], [0, 1, 1.6, 1.4, 0]), 30);
    mould.lathe(gold, 0, 0, 7.6, eased([[0, 0], [7.4, 0], [5, 5], [0, 6.4]], [0, 1, 2.4, 0]), 24);
}), x, y);

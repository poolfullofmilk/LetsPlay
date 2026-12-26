import { angleBetween, clamp, mix } from "../../Geometry.ts";
import type { FromBehind } from "../Circus.ts";
import { bandstand, cannonShow, crimson, elephantToy, fenceBlock, fromBehind, gilt, handBehind, podium, popcorn, ringmaster, ropeWalker, snackSeller, tilted } from "../Circus.ts";
import type { Diorama, View } from "../Diorama.ts";
import type { Spot } from "../Folk.ts";
import { crowd } from "../Folk.ts";
import { flatToy, showToy, standing } from "../Front.ts";
import { ladder, spotlight } from "../Indoors.ts";
import { colourOf } from "../Isle.ts";
import type { Flat, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { balloonBunch, strung } from "../Outdoors.ts";
import { luck, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import { floss } from "../Sweets.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, inMood } from "../Toys.ts";
import { heart } from "../TrailToys.ts";

type Paint = CanvasRenderingContext2D;

const across = 560;
const [sine, cosine] = [320 / 560, Math.sqrt(1 - (320 / 560) ** 2)];
const [low, high]: readonly [Vec, Vec] = [[-1320, -1320, -140], [1320, 1320, 640]];
const [least, most] = [low[1] * cosine + low[2] * sine, high[1] * cosine + high[2] * sine];
const thick = most - least;
export const balcony: View = { view: { matrix: [1 / 960, 0, 0, 0, 0, -sine / 540, cosine / 540, 1 - 580 / 540, 0, (-2 * cosine) / thick, (-2 * sine) / thick, 1 + (2 * least) / thick, 0, 0, 0, 1], eye: [0, cosine, sine, 0] }, low, high };
export const evening: Partial<Mood> = { tint: [0.6, 0.48, 0.52], front: 1.6, contrast: 1.1, richness: 1.08, pool: [0, -60, 1060, 0.8] };
const seated: Partial<Mood> = { ...evening, exposure: 0.86 };
const shown = (x: number, y: number, z: number): Flat => [960 + x, 580 + sine * y - cosine * z];

const ground = -40 / cosine;
const wood: Skin = { kind: "wood", colour: "#6d4937" };
const seatsFrom = 704;
const deep = 46;
const outOf = (row: number): number => seatsFrom + deep * row;
const levelOf = (turn: number, row: number): number => ground + 10 + row * mix(27, 6, clamp((Math.sin(turn) + 0.12) / 0.6, 0, 1));
const onto = (turn: number, reach: number): Flat => [Math.cos(turn) * reach, Math.sin(turn) * reach];
const apartBy = (one: number, other: number): number => Math.abs(angleBetween(one, other));
const gate = -Math.PI / 2;
const [cannonAt, bandAt] = [-0.52, -Math.PI + 0.55];
const aisles = [-2.18, -0.98, -0.12, -3.02, 0.62, 2.5];
const parted = 72;

const [rays, inner, edge] = [24, 506, 546];
const ring = ({ loose }: Diorama, count: number, ringShare: number): void => {
    loose.lathe({ kind: "sand", colour: "#8d6c48" }, 0, 0, ground, [[0, 0, 0, 1], [1100, 0, 0, 1]], 96);
    loose.wear({ kind: "sand", colour: "#ffffff" });
    const [light, dark, rim] = ["#8391ac", "#4e5976", "#3c4562"].map(colourOf);
    for (let ray = 0; ray < rays; ray++)
        for (const [from, to, rows, tone] of [[0, inner, 65, ray % 2 ? dark : light], [inner, edge, 9, rim]] as const) {
            loose.dye(tone);
            loose.weave(7, rows, (column, row) => {
                const [turn, reach] = [gate + ((ray + column / 6 - 0.5) * whole) / rays, mix(from, to, row / (rows - 1))];
                const rake = 0.13 * Math.cos((reach / inner) * 8 * whole);
                loose.corner(...onto(turn, reach), 0, -rake * Math.cos(turn), -rake * Math.sin(turn), 1);
            });
        }
    for (let place = 0; place < count; place++) {
        const [x, y] = onto(gate + (whole * place) / count, across * ringShare);
        loose.lathe({ kind: "sand", colour: "#3f4763" }, x, y, 0, [[0, 0.5, 0, 1], [45, 0.5, 0, 1]], 48);
        loose.lathe({ kind: "painted", colour: "#c2ab86" }, x, y, 0, eased([[44, 0], [44, 1], [46, 1], [46, 0]], 0.3), 48);
    }
    loose.lathe(gilt, 0, 0, 0, eased([[545, 0], [546, 5], [558, 5], [561, 0], [561, -7], [556, -8]], [0, 2, 3, 2, 2, 0]), 160);
    loose.lathe(gilt, 0, 0, ground, eased([[556, 9], [564, 8], [565, 0]], [0, 2, 0]), 160);
    for (let panel = 0; panel < 46; panel++) {
        const [from, to] = [(panel / 46) * whole, ((panel + 1) / 46) * whole];
        if (Math.sin((from + to) / 2) < -0.05) continue;
        loose.sheet({ kind: "enamel", colour: panel % 2 ? "#7f1f2a" : "#a42d33" }, 5, 2, (share, down) => [...onto(mix(from, to, share), 559), mix(-6, ground + 6, down)]);
        const [x, y] = onto((from + to) / 2, 560);
        loose.within(placed(moved(x, y, ground / 2), spun((from + to) / 2 - Math.PI / 2), spun(-Math.PI / 2, 0)), () => loose.lathe(gilt, 0, 0, -1, eased([[0, 0], [9.4, 0], [8, 3], [6, 2.4], [0, 1.6]], [0, 0.6, 1, 0.6, 0]), 20));
        loose.ball({ kind: "glass", colour: "#c79a5e" }, x * 1.004, y * 1.004, ground / 2, 5.6);
    }
};

const benches = ({ loose }: Diorama): void => {
    for (let row = 0; row < 12; row++) {
        const [from, to] = row < 5 ? [0, whole] : [-0.22, Math.PI + 0.22];
        const columns = row < 5 ? 121 : 61;
        const turnAt = (share: number) => mix(from, to, share);
        loose.sheet({ ...wood, colour: row % 2 ? "#6d4937" : "#7a5340" }, columns, 2, (share, down) => [...onto(turnAt(share), outOf(row) + deep * (1 - down)), levelOf(turnAt(share), row)]);
        loose.sheet({ kind: "painted", colour: row % 2 ? "#4f2a35" : "#43293a" }, columns, 2, (share, down) => [...onto(turnAt(share), outOf(row)), mix(levelOf(turnAt(share), row), row ? levelOf(turnAt(share), row - 1) : ground, down)], -1);
    }
};

const families: Parameters<typeof crowd>[2] = { size: 1.12, up: 0.06, legs: ["sit"], arms: ["lap", "clap", "lap", "cheer", "lap"], wears: ["trousers", "dress"], builds: [1, 1, 2, 1, 0, 0], shirts: ["#a8564a", "#4f7596", "#b98f4a", "#5c8a68", "#8a6a94", "#c4ab84", "#6a7f94", "#a3705a"] };
const isFree = (turn: number, row: number): boolean => apartBy(turn, gate) * outOf(row) > 136 && aisles.every((aisle) => apartBy(turn, aisle) * outOf(row) > 21) && [cannonAt, bandAt].every((stage) => row > 2 || apartBy(turn, stage) * outOf(row) > 78);
const watchers = (): Spot[] =>
    Array.from({ length: 12 }, (_, row) => {
        const count = Math.floor((whole * outOf(row)) / 28);
        return Array.from({ length: count }, (__, place): Spot => {
            const turn = ((place + 0.24 * luck(row, place)) / count) * whole - Math.PI;
            return [...onto(turn, outOf(row) + 11), levelOf(turn, row), turn + Math.PI / 2];
        }).filter(([x, y, z = 0, way = 0], place) => {
            const [atX, atY] = shown(x, y, z + 30);
            return atX > -20 && atX < 1940 && atY > 30 && atY < 1064 && (atY < 890 || Math.abs(atX - 960) < 640) && (row < 5 || y > -70) && luck(row + 40, place) > 0.13 && isFree(way - Math.PI / 2, row);
        });
    }).flat();

const stairs = ({ loose }: Diorama): void => {
    for (const turn of aisles) for (let row = 0; row < 6; row++) for (const half of [0, 1]) {
        const step = levelOf(turn, row) - (row ? levelOf(turn, row - 1) : ground);
        const [x, y] = onto(turn, outOf(row) - 11 + half * 20);
        loose.within(placed(moved(x, y, levelOf(turn, row) - step), spun(turn + Math.PI / 2)), () => {
            loose.box({ kind: "wood", colour: "#8a614a" }, 0, 0, -10, 34, 24, 10.6 + (step * (half + 1)) / 2, 1.4);
            loose.box({ kind: "felt", colour: "#8a2731" }, 0, 0, (step * (half + 1)) / 2 - 0.4, 21, 24.6, 1.8, 0.7);
        });
    }
};

const front = watchers().filter(([x, y, z = 0]) => Math.abs(x) < 400 && y < 0 && z < ground + 20);
const fanHeads = ["short", "bob", "cap", "ponytail", "curls", "straw", "spiky", "bun", "long", "bald", "beanie", "bowler"] as const;
const fanShirts = ["#8f463c", "#3f6280", "#9a7639", "#4b7355", "#735679", "#a58d68", "#6f8296", "#a5614c", "#54607f", "#8c8a4c", "#9c5b6c", "#5a7d7a"];
const beats = 2;
const frontRow = (side: number, beat: number): Wanted => {
    const seats = front.filter(([x]) => x > 0 === side > 0);
    const [across, down] = [0, 1].map((axis) => seats.map(([x, y, z = 0]) => shown(x, y, z)[axis]));
    const [left, right, top, foot] = [Math.floor(Math.min(...across)) - 19, Math.ceil(Math.max(...across)) + 15, Math.floor(Math.min(...down)) - 39, Math.ceil(Math.max(...down)) + 20];
    return {
        key: `circus row ${side} ${beat}`, box: [right - left, foot - top, -(top + foot) / 2, (left + right) / 2], floats: true,
        build: (toys) => {
            for (const [seat, [, , , way = 0]] of seats.entries()) {
                const look = side * 5 + seat * 7;
                const arms = beat === beats ? "lap" : (seat + Math.floor(seat / 3) + beat) % 3 ? (["lap", "clap", "lap", "rest"] as const)[look % 4] : "cheer";
                toys.loose.within(moved(across[seat], down[seat]), () => tilted(toys, () => crowd(toys, [[0, 0, 0, way]], { ...families, seed: look, up: beat === beats ? -0.5 : 0.06, arms: [arms], builds: [([1, 0, 1, 2] as const)[(look + Math.floor(look / 3)) % 4]], wears: [look % 2 ? "dress" : "trousers"], heads: [fanHeads[look % 12]], shirts: [fanShirts[(look * 5) % 12]], hats: [fanShirts[(look * 5 + 5) % 12]] })));
            }
        },
    };
};
const frontRows = [0, 1].map((side) => Array.from({ length: beats + 1 }, (_, beat) => frontRow(side, beat)));

const tent = ({ loose }: Diorama): void => {
    loose.sheet({ kind: "glow", colour: "#1d2a5c", glow: 0.45 }, 41, 3, (share, down) => { const turn = mix(-Math.PI - 0.5, 0.5, share); return [...onto(turn, 1260), mix(620, -460, down)]; });
    const stripes = 46;
    for (let stripe = 0; stripe < stripes; stripe++) {
        const [from, to] = [mix(-Math.PI, 0, stripe / stripes), mix(-Math.PI, 0, (stripe + 1) / stripes)];
        if (apartBy((from + to) / 2, gate) < 0.5) continue;
        const [skin, other]: Skin[] = [{ kind: "cloth", colour: "#8f2a31" }, { kind: "cloth", colour: "#cdb58c" }];
        const wallAt = (share: number, up: number): Vec => [...onto(mix(from, to, share), 968 + 7 * Math.sin(share * Math.PI) - 5 * Math.sin((up - 40) / 60)), up];
        loose.sheet(stripe % 2 ? skin : other, 7, 5, (share, down) => wallAt(share, mix(252 - 12 * Math.sin(share * Math.PI), 30, down)));
        loose.sheet(stripe % 2 ? other : skin, 9, 3, (share, down) => { const [x, y, z] = wallAt(share, mix(250 - 12 * Math.sin(share * Math.PI), 226 - 14 * Math.sin(share * Math.PI), down)); return [x * 0.99, y * 0.99, z]; });
        loose.tube(gilt, Array.from({ length: 7 }, (_, spot) => { const [x, y, z] = wallAt(spot / 6, 252 - 12 * Math.sin((spot / 6) * Math.PI)); return [x * 0.988, y * 0.988, z] as Vec; }), 2.2, 6);
        if (stripe % 2) loose.ball({ kind: "glow", colour: "#ffd98c" }, ...onto(from, 956), 254, 4.6);
    }
    for (let star = 0; star < 46; star++) {
        const side = star % 2 ? 1 : -1;
        const [x, down] = [side * mix(640, 955, luck(star, 1)), mix(20, 300, luck(star, 2) ** 1.4)];
        const y = -Math.sqrt(1235 ** 2 - x ** 2);
        loose.ball({ kind: "sky", colour: star % 5 ? "#dfe6ff" : "#ffe9b8", glow: 0.7 }, x, y, (580 + sine * y - down) / cosine, 0.9 + 1.5 * luck(star, 3) ** 3);
    }
};

const portal = (toys: Diorama): void => {
    const { loose } = toys;
    const [back, top] = [-694, 98];
    loose.box({ kind: "cloth", colour: "#150b12" }, 0, back - 26, ground, 240, 4, top - ground, 1);
    for (const side of [-1, 1]) {
        loose.sheet({ kind: "cloth", colour: "#5b1a28" }, 49, 13, (share, down) => {
            const z = mix(top, ground, down);
            const open = 40 * Math.sin(clamp((z - ground) / 112, 0, 1) * Math.PI) ** 0.7;
            const x = mix(side * 116, parted + side * open, share);
            return [x, back + 6 * Math.sin(share * (side < 0 ? 62 : 26)) * (0.5 + 0.5 * down), z];
        }, -side);
        loose.lathe(crimson, side * 122, back + 4, ground, eased([[0, 0], [11, 0], [11, 8], [7, 12], [7, top - ground - 8], [10, top - ground], [0, top - ground]], [0, 2, 2, 2, 2, 2, 0]), 24);
        for (let ringed = 0; ringed < 6; ringed++) loose.lathe(gilt, side * 122, back + 4, mix(ground + 16, top - 16, ringed / 5), eased([[6, 0], [8.6, 0], [8.6, 5], [6, 5]], 1), 24);
        loose.ball(gilt, side * 122, back + 4, top + 10, 11);
    }
    for (let swag = 0; swag < 6; swag++) {
        const [from, to] = [-122 + swag * 40.7, -122 + (swag + 1) * 40.7];
        loose.sheet({ kind: "cloth", colour: "#8f2a31" }, 11, 6, (share, down) => [mix(from, to, share), back + 8 + 5 * Math.sin(down * 2.6), top + 6 - down * (12 + 20 * Math.sin(share * Math.PI))]);
        loose.tube(gilt, Array.from({ length: 11 }, (_, spot): Vec => [mix(from, to, spot / 10), back + 11, top - 6 - 20 * Math.sin((spot / 10) * Math.PI)]), 1.8, 6);
    }
    loose.box(gilt, 0, back + 6, top + 2, 256, 12, 8, 3);
    loose.within(placed(moved(0, back + 14, top + 5), spun(-Math.PI / 2, 0)), () => loose.slab({ kind: "enamel", colour: "#d8bd74" }, [Array.from({ length: 10 }, (_, point): Flat => { const reach = point % 2 ? 9 : 21; return [Math.sin(point * 0.6283) * reach, -Math.cos(point * 0.6283) * reach]; })], -3, 6, 1.6));
    loose.box({ kind: "felt", colour: "#8a2029" }, 0, -632, ground, 126, 146, 1.6, 0.8);
    for (const side of [-1, 1]) loose.box({ kind: "felt", colour: "#d0a048" }, side * 55, -632, ground, 5, 145, 2.2, 0.6);
};

const masts = (toys: Diorama): void => {
    const { loose } = toys;
    const [far, back] = [482, -474];
    for (const side of [-1, 1]) {
        const x = side * far;
        for (let band = 0; band < 16; band++) loose.lathe({ kind: "enamel", colour: band % 2 ? "#d9c49a" : "#a02c33" }, x, back, ground + band * 34, eased([[0, 0], [8, 0], [8, 34], [0, 34]], [0, 0, 0, 0]), 20);
        loose.lathe(gilt, x, back, ground, eased([[0, 0], [17, 0], [15, 8], [9, 12], [0, 12]], [0, 2, 3, 1, 0]), 24);
        loose.box(wood, x - side * 14, back + 2, 212, 52, 26, 5, 2);
        for (const rail of [-1, 1]) loose.tube(gilt, [[x - side * 38, back + rail * 11, 217], [x - side * 38, back + rail * 11, 236], [x + side * 8, back + rail * 11, 236]], 1.2, 6);
        toys.copy(ladder(2, 24), placed(moved(x + side * 22, back + 6, -34), sized(1.02)));
        toys.copy(spotlight(0), placed(moved(x - side * 6, back + 12, 148), spun(side * 0.8), sized(1.25)), "#3d3f4c");
        strung(toys, [x, back, 430], [side * 905, -330, 262], "bulbs", { sag: 60, size: 1.25, tones: ["#ffd98c", "#ffb45e", "#ffe7b8"], seed: side + 3 });
        strung(toys, [x, back, 400], [side * 130, -690, 116], "bulbs", { sag: 34, size: 1.1, tones: ["#ffd98c", "#ffe7b8", "#ffb45e"], seed: side + 6 });
        toys.light([side * 330, -300, 330], 720, "#ffd59a", 0.75);
    }
    loose.tube({ kind: "cloth", colour: "#e6d6b2" }, Array.from({ length: 15 }, (_, spot): Vec => [mix(-far + 36, far - 36, spot / 14), back, wireAt(spot / 14)]), 1.5, 6);
};
const wireAt = (share: number): number => 217 - 40 * share * (1 - share);

const near = 300;
const nearAt = (atX: number, atY: number, lift = 0): Vec => [atX - 960, (atY - 580 + cosine * near) / sine, near + lift];
const neighbour = (toys: Diorama, look: FromBehind, [x, y, z]: Vec, size: number, turn = 0): Vec => {
    const way = Math.atan2(y, x) + Math.PI / 2 + turn;
    toys.put(fromBehind(look), x, y, { z, size, turn: way });
    const [side, ahead, up] = handBehind(1, look.wide);
    return [x + size * (Math.cos(way) * side - Math.sin(way) * ahead), y + size * (Math.sin(way) * side + Math.cos(way) * ahead), z + size * up];
};
const neighbours = (toys: Diorama): void => {
    neighbour(toys, { hair: "#5d4031", shirt: "#a9794e", wide: 1.3 }, nearAt(92, 1040), 5.2);
    const [x, y, z] = neighbour(toys, { hair: "#c0693f", shirt: "#dba23c", style: "pigtails", arms: "cheer", wide: 0.9 }, nearAt(92, 1052, 104), 4.2, 0.1);
    toys.loose.tube({ kind: "clay", colour: "#e6dac0" }, [[x, y, z - 8], [x + 5, y, z + 30], [x + 1, y, z + 62]], 1, 5);
    toys.loose.ball({ kind: "enamel", colour: "#3aa39b" }, x + 1, y, z + 92, 27, 27, 32);
    neighbour(toys, { hair: "#c4723f", shirt: "#8b6bb0", style: "bun" }, nearAt(246, 1052), 5, -0.16);
    const [tubX, tubY] = nearAt(330, 1016);
    toys.put(popcorn(), tubX, tubY, { z: near, size: 6.6, turn: 0.5 });
    neighbour(toys, { hair: "#c5beb4", shirt: "#5877a8", style: "bowler", wide: 1.3, skin: "#f7d0ae" }, nearAt(1836, 1044), 5.4);
    const [handX, handY, handZ] = neighbour(toys, { hair: "#efb95c", shirt: "#cf7681", style: "ponytail", arms: "wave", wide: 0.92 }, nearAt(1690, 1056), 4.8, -0.42);
    toys.put(floss(1), handX, handY, { z: handZ - 18, size: 1.1, tint: "#eb9dbc" });
    for (const side of [-1, 1]) toys.light([side * 690, 800, 520], 760, "#ffc98a", 1.7);
};

export const layCircus = (toys: Diorama, count: number, ringShare: number): void => {
    toys.squash = 1;
    toys.top = 460;
    toys.light([0, 60, 980], 1750, "#ffe0ae", 3.4);
    toys.light([0, -600, 170], 330, "#ffb070", 0.8);
    ring(toys, count, ringShare);
    benches(toys);
    stairs(toys);
    tent(toys);
    portal(toys);
    masts(toys);
    const blocks = Math.round((whole * 652) / 52);
    for (let block = 0; block < blocks; block++) {
        const turn = (block / blocks) * whole;
        if (apartBy(turn, gate) * 652 < 74) continue;
        toys.put(fenceBlock(), ...onto(turn, 652), { z: ground, turn: turn + Math.PI / 2, tint: block % 2 ? "#98272f" : "#d8bf91", other: block % 2 ? "#a67c38" : "#98272f" });
    }
    for (const stage of [cannonAt, bandAt]) toys.put(podium(50), ...onto(stage, 748), { z: ground });
    snackSeller(toys, ...onto(0.62, outOf(2) + 14), levelOf(0.62, 2), 0.62 + Math.PI / 2 + 0.9);
    neighbours(toys);
    cannonShow(toys, ...onto(cannonAt, 748), ground + 50, 2.35, 1.06);
    bandstand(toys, ...onto(bandAt, 748), ground + 50, -0.5);
    const spots = watchers().filter((spot) => !front.some(([x, y]) => x === spot[0] && y === spot[1]));
    crowd(toys, spots, { ...families, seed: 4 });
    for (const [at, [x, y, z = 0, way = 0]] of spots.entries()) {
        const [aheadX, aheadY] = [-Math.sin(way), Math.cos(way)];
        if (luck(at, 8) < 0.12) toys.put(popcorn(), x + aheadX * 10, y + aheadY * 10, { z: z + 8, size: 1.15, turn: way });
        else if (luck(at, 8) > 0.965) crowd(toys, [[x - aheadX * 3, y - aheadY * 3, z + 30, way]], { seed: at, size: 1.02, legs: ["sit"], arms: ["cheer"], builds: [0], wears: ["trousers"] });
    }
    for (const [bunch, [turn, row]] of ([[-2.45, 1], [-0.78, 3], [0.2, 2], [3.32, 3]] as const).entries()) toys.put(balloonBunch(bunch), ...onto(turn, outOf(row) + 10), { z: levelOf(turn, row), size: 0.8, turn: bunch });
};

const seen = 0.6082;
const hubSteps = 8;
const post = (step: number): Wanted => ({
    key: `circus post ${step}`, box: [86, 158, 50], floats: true,
    build: standing(({ loose }) => {
        loose.lathe(gilt, 0, 0, 0, eased([[0, 0], [39.2, 0], [38, 6], [28, 9], [24, 13], [0, 13]], [0, 2, 3, 4, 2, 0]), 60);
        loose.lathe({ kind: "enamel", colour: "#8d1f2b" }, 0, 0, 8, [[17.6, 0, 1, 0], [17.6, 118, 1, 0]], 48);
        for (let band = 0; band < 3; band++) loose.sheet({ kind: "enamel", colour: "#d9b978" }, 6, 34, (share, down) => {
            const up = mix(10, 124, down);
            const turn = ((band + step / hubSteps) / 3) * whole + up * 0.04 + (share - 0.5) * 0.74;
            return [Math.cos(turn) * 18, Math.sin(turn) * 18, up];
        });
        for (const [up, high] of [[5, 26], [98, 23]]) loose.lathe(gilt, 0, 0, up, eased([[17, 0], [22.9, 0], [22.9, 5], [20.6, 7], [20.6, high - 7], [22.9, high - 5], [22.9, high], [17, high]], [0, 1.4, 1.4, 1, 1, 1.4, 1.4, 0]), 48);
        loose.lathe(gilt, 0, 0, 122, eased([[17, 0], [27.4, 2], [27.4, 8], [17, 9]], [0, 2, 2, 0]), 48);
        loose.lathe({ kind: "enamel", colour: "#8d1f2b" }, 0, 0, 130, eased([[25, 0], [16, 6], [6, 9], [0, 9]], [0, 4, 2, 0]), 48);
    }, seen),
});

const [rodLong, rodThick, rodWays] = [44, 9, 12];
const rodTones: Record<string, string> = { "low 0": "#ea3a52", "low 1": "#f08c9a", "high 0": "#abc8f0", "high 1": "#7fa9e6", turn: "#eca02c" };
const rod = (look: string, way: number): Wanted => {
    const turn = (way / rodWays) * Math.PI;
    const [along, aside] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
    return flatToy(`circus rod ${look} ${way}`, [rodLong * along + rodThick * 2 * aside + 6, rodLong * aside + rodThick * 2 * along + 6], (mould) => mould.within(placed(spun(turn), spun(Math.PI / 2, 1)), () => mould.lathe({ kind: "clay", colour: rodTones[look] }, 0, 0, -rodLong / 2 - 0.7, [[rodThick, 0, 1, 0], [rodThick, rodLong + 1.4, 1, 0]], 32)));
};
const rodEnd = (look: string): Wanted => flatToy(`circus rod end ${look}`, [24, 24], (mould) => mould.ball({ kind: "clay", colour: rodTones[look] }, 0, 0, 0, rodThick));
const joint = flatToy("circus joint", [30, 30], (mould) => {
    mould.lathe(gilt, 0, 0, -2, eased([[0, 0], [11.9, 0], [10.8, 5], [7.2, 6.4], [0, 6.4]], [0, 1.4, 2, 1, 0]), 32);
    mould.ball(crimson, 0, 0, 4, 5.4, 5.4, 3.4);
});
const leg = flatToy("circus leg", [36, 128, 44], (mould) => {
    mould.within(placed(moved(0, -4), spun(Math.PI / 2, 0)), () => mould.lathe({ kind: "clay", colour: rodTones["high 0"] }, 0, 0, 0, [[3, 0, 1, 0], [3, 86, 1, 0]], 16));
    mould.lathe(gilt, 0, -2, -2, eased([[0, 0], [6.4, 0], [6.4, 4], [0, 4]], 1.2), 24);
});
const bulbs = ["#ffe2a0", "#ffb02e"].map((colour) => flatToy(`circus bulb ${colour}`, [28, 28], (mould) => mould.ball({ kind: "glow", colour, glow: 0.3 }, 0, 0, 0, 11)));
const life = flatToy("circus heart", [48, 48], (mould) => mould.slab({ kind: "enamel", colour: "#ff6f96" }, [heart(18).filter((_, step) => Math.abs(step - 18) > 2)], 0, 9, 5.4));
const posts = Array.from({ length: hubSteps }, (_, step) => post(step));
const rods = new Map(Object.keys(rodTones).map((look) => [look, [...Array.from({ length: rodWays }, (_, way) => rod(look, way)), rodEnd(look)]]));
const pieces = [...posts, ...[...rods.values()].flat(), joint, leg, life, ...bulbs].sort((one, other) => other.box[1] - one.box[1]);

const atMiddle = (context: Paint, { key, box, build }: Wanted): boolean => drawToy(context, key, 0, 0, box, build, { floats: true, steady: true });
export const drawPost = (context: Paint, turned: number): boolean => {
    const share = ((turned * 3) / whole) % 1;
    return showToy(context, posts[Math.floor((share < 0 ? share + 1 : share) * hubSteps) % hubSteps], 960, 580, { others: () => pieces });
};
export const drawRod = (context: Paint, isLow: boolean, piece: number, count: number, [fromX, fromY]: Flat, [toX, toY]: Flat, flash: number): boolean => {
    const thin = isLow ? 1 : 8 / 9;
    const lying = (Math.atan2(toY - fromY, toX - fromX) + whole) % Math.PI;
    const way = Math.round((lying / Math.PI) * rodWays);
    const clear = context.globalAlpha;
    const lay = (draw: (kinds: readonly Wanted[]) => boolean): boolean => {
        if (!draw(rods.get(`${isLow ? "low" : "high"} ${piece % 2}`)!)) return false;
        context.globalAlpha = clear * flash;
        if (flash > 0) draw(rods.get("turn")!);
        context.globalAlpha = clear;
        return true;
    };
    context.save();
    context.translate((fromX + toX) / 2, (fromY + toY) / 2);
    context.rotate(lying);
    context.scale(Math.hypot(toX - fromX, toY - fromY) / rodLong, thin);
    context.rotate((-way / rodWays) * Math.PI);
    const isDrawn = lay((kinds) => atMiddle(context, kinds[way % rodWays]));
    context.restore();
    if (isDrawn && piece === count - 1) lay((kinds) => showToy(context, kinds[rodWays], toX, toY, { size: thin }));
    if (isDrawn && !piece) showToy(context, joint, fromX, fromY, { size: thin });
    return isDrawn;
};
export const drawLeg = (context: Paint, x: number, y: number): boolean => showToy(context, leg, x, y);
export const drawLife = (context: Paint, x: number, y: number, size: number): boolean => showToy(context, life, x, y, { size });
export const drawBulb = (context: Paint, x: number, y: number, size: number, warning: number): boolean => {
    const isDrawn = showToy(context, bulbs[0], x, y, { size });
    const clear = context.globalAlpha;
    context.globalAlpha = clear * warning;
    if (warning > 0) showToy(context, bulbs[1], x, y, { size });
    context.globalAlpha = clear;
    return isDrawn;
};

const elephants = [0, 1, 2].map(elephantToy);
const masters = (["reach", "wave", "cheer"] as const).map(ringmaster);
export const drawCircus = (context: Paint, now: number, warning: number): void => inMood(evening, () => {
    inMood(seated, () => { for (const [side, poses] of frontRows.entries()) showToy(context, poses[warning > 0.35 ? beats : Math.floor(now / 900 + side * 0.4) % beats], 0, Math.round(9 * warning), { others: () => frontRows.flat() }); });
    const flap = [0, 1, 2, 1][Math.floor(now / 240) % 4];
    showToy(context, elephants[now % 5200 < 1900 ? flap : 0], ...shown(parted, -676, ground), { others: () => elephants });
    showToy(context, masters[warning > 0.35 ? 2 : now % 6400 < 1500 ? 1 : 0], ...shown(-76, -642, ground), { others: () => masters });
    const share = 0.27 + 0.1 * Math.sin(now / 5200);
    showToy(context, ropeWalker, ...shown(mix(-446, 446, share), -474, wireAt(share)), { turn: 0.07 * Math.sin(now / 900) + 0.03 * Math.sin(now / 370) });
});

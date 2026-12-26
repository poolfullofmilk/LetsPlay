import { cat } from "../Beasts.ts";
import type { Diorama } from "../Diorama.ts";
import type { Look } from "../Folk.ts";
import { guest as guestAt, handOf, hat, person } from "../Folk.ts";
import { showToy } from "../Front.ts";
import { cushion, paving } from "../Indoors.ts";
import { blend, colourOf } from "../Isle.ts";
import type { Flat, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { brazier, cloudPine, of, stoneLantern } from "../Outdoors.ts";
import { iron, luck, whole } from "../Props.ts";
import { drawPlume } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import { crestLantern, drummer, feast, floorLantern, greatDrum, kimono, lanternHigh, matDeck, paperScreen, paperUmbrella, roundFan, saltBasket, sandals, strawBale, strawBarrel, tassel, waterTub, wrestler } from "../Sumo.ts";
import { drawToy, inMood, isKept, keepToys, stillOf } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
export const evening: Partial<Mood> = { lamp: [-0.5, -0.3, 0.81], spread: 0.17, tint: [1.07, 0.93, 0.76], dome: [0.35, 0.33, 0.36], front: 2.5, contrast: 1.1, richness: 1.08, pool: [960, 540, 1080, 0.44] };

const low = -64;
const [left, top, right, bottom] = [498, 78, 1422, 1002];
const cedar: Skin = { kind: "wood", colour: "#9a6238" };
const walnut: Skin = { kind: "wood", colour: "#5d3a27" };
const dark: Skin = { kind: "wood", colour: "#47302a" };
const yOf = (row: number, z: number): number => row + 0.75 * z;

const rounded = (grown: number): Flat[] =>
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([wayX, wayY], quarter) =>
        Array.from({ length: 9 }, (_, step): Flat => {
            const turn = (quarter + step / 8) * (Math.PI / 2);
            const reach = Math.max(4, 26 + grown);
            return [(wayX > 0 ? right + grown : left - grown) - wayX * reach + Math.cos(turn) * reach, (wayY > 0 ? bottom + grown : top - grown) - wayY * reach + Math.sin(turn) * reach];
        }),
    );

const layBlock = (toys: Diorama): void => {
    const { loose } = toys;
    const rows: readonly (readonly [grown: number, up: number, rough: number, tone: string])[] = [[-7, 0, 0, "#cbb18d"], [-3, -0.8, 0, "#cbb18d"], [0.5, -4, 0, "#c39d6c"], [4, -11, 0.2, "#b08659"], [8, -18, 0.6, "#a0774e"], [13, -26, 0.9, "#966d46"], [18, -35, 1, "#8b633f"], [24, -44, 1, "#80583a"], [31, -51, 1, "#765035"], [38, -58, 1.1, "#6d4931"], [46, -61, 1.7, "#66432e"], [58, low - 1, 2.6, "#5f3e2b"]];
    const steps = rounded(0).map(([x, y], place, loop) => Math.max(1, Math.round(Math.hypot(x - loop[(place + 1) % loop.length][0], y - loop[(place + 1) % loop.length][1]) / 13)));
    const spots = rows.map(([grown, up, rough]) => rounded(grown).flatMap(([x, y], place, loop) => Array.from({ length: steps[place] }, (_, step): Vec => {
        const share = step / steps[place];
        const [atX, atY] = [x + (loop[(place + 1) % loop.length][0] - x) * share, y + (loop[(place + 1) % loop.length][1] - y) * share];
        const swell = rough * (8 * lumps(atX / 58, atY / 58, grown / 34) + 2 * lumps(atX / 17, atY / 17, grown / 14));
        const far = Math.max(1, Math.hypot(Math.max(left - atX, 0, atX - right), Math.max(top - atY, 0, atY - bottom)));
        return [atX + (swell * (atX - Math.min(right, Math.max(left, atX)))) / far, atY + (swell * (atY - Math.min(bottom, Math.max(top, atY)))) / far, up + swell * 0.35];
    })));
    const [around, pale, damp] = [spots[0].length, colourOf("#c79a63"), colourOf("#3a241b")];
    loose.wear({ kind: "clay", colour: "#ffffff" });
    loose.weave(around, rows.length, (place, row) => {
        const [x, y, z] = spots[row][place];
        const [before, after] = [spots[row][(place + around - 1) % around], spots[row][(place + 1) % around]];
        const [inner, outer] = [spots[Math.max(0, row - 1)][place], spots[Math.min(rows.length - 1, row + 1)][place]];
        const [ax, ay, az, bx, by, bz] = [after[0] - before[0], after[1] - before[1], after[2] - before[2], outer[0] - inner[0], outer[1] - inner[1], outer[2] - inner[2]];
        const speck = 0.8 * Math.min(1, rows[row][2]) * lumps(x / 12, y / 12, z / 7);
        loose.dye(blend(colourOf(rows[row][3]), speck > 0 ? pale : damp, Math.min(0.5, Math.abs(speck))));
        loose.corner(x, y, z, by * az - ay * bz, ax * bz - bx * az, ay * bx - ax * by);
    }, true);
    for (let crumb = 0; crumb < 54; crumb++) {
        const [x, y] = spots[rows.length - 1][Math.floor(luck(crumb, 1) * around)];
        const reach = 2 + 4 * luck(crumb, 2) ** 2;
        loose.ball({ kind: "clay", colour: of(["#8b633f", "#6d4931", "#9c764c"], crumb) }, x + 16 * (luck(crumb, 3) - 0.35) * Math.sign(x - 960), y + 12 * (luck(crumb, 4) - 0.5), low + reach * 0.3, reach, reach * 0.9, reach * 0.8);
    }
    loose.slab({ kind: "clay", colour: "#cbb18d" }, [rounded(-6.5)], -4, 4, 0);
    const along = (x: number, y: number, z: number, turn: number, long: number, thick: number, seed: number, tone = of(["#c09a5c", "#b8925a", "#c6a266"], seed)) => toys.copy(strawBale(), placed(moved(x, y, z), spun(turn + (luck(seed, 5) - 0.5) * 0.03), sized((long - 3) / 57.2, thick, thick)), tone, "#8d6a3c", seed);
    for (let place = 0; place < 9; place++) {
        const share = left + 52 + ((place + 0.5) / 9) * (right - left - 104);
        const down = share - left + top;
        for (const [side, spot] of [[top + 17, 0], [bottom - 17, 1]] as const) along(share, side, -2.4, 0, 91, 0.98, place + spot * 11);
        for (const [side, spot] of [[left + 17, 2], [right - 17, 3]] as const) along(side, down, -2.4, Math.PI / 2, 91, 0.98, place + spot * 11);
    }
    for (const [step, [out, up]] of ([[13, -21], [34, -46]] as const).entries()) {
        for (const side of [-1, 1]) for (const y of [512, 742]) along(side < 0 ? left - out : right + out, y + step * 4, up, Math.PI / 2, 74 - step * 6, 0.95, step + side + y, "#a88450");
        along(960, bottom + out, up, 0, 96, 0.95, step + 40, "#a88450");
    }
    const print = toys.print(-1, 0.5);
    print.save();
    print.beginPath();
    print.roundRect(left, top, right - left, bottom - top, 24);
    print.clip();
    print.lineCap = "round";
    for (let patch = 0; patch < 70; patch++) {
        const [turn, far, reach] = [luck(patch, 1) * whole, 460 * Math.sqrt(luck(patch, 2)), 26 + 70 * luck(patch, 3)];
        const [x, y] = [960 + Math.cos(turn) * far, 540 + Math.sin(turn) * far];
        const soft = print.createRadialGradient(x, y, 0, x, y, reach);
        const tone = patch % 2 ? "255, 236, 200" : "140, 98, 58";
        soft.addColorStop(0, `rgba(${tone}, 0.06)`);
        soft.addColorStop(1, `rgba(${tone}, 0)`);
        print.fillStyle = soft;
        print.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
    for (let stroke = 0; stroke < 620; stroke++) {
        const isOut = stroke > 150;
        const reach = isOut ? 434 + 226 * luck(stroke, 1) ** 1.5 : 60 + 340 * Math.sqrt(luck(stroke, 1));
        const from = luck(stroke, 2) * whole;
        print.strokeStyle = stroke % 3 ? `rgba(104, 66, 32, ${isOut ? 0.24 : 0.07})` : `rgba(255, 233, 192, ${isOut ? 0.3 : 0.1})`;
        print.lineWidth = isOut ? 1.5 : 2.2;
        print.beginPath();
        print.arc(960, 540, reach, from, from + (30 + 90 * luck(stroke, 3)) / reach);
        print.stroke();
    }
    print.fillStyle = "rgba(247, 236, 212, 0.78)";
    for (const mark of [-44, 36]) { print.beginPath(); print.roundRect(960 + mark, 494, 8, 92, 2); print.fill(); }
    print.restore();
};

type Felt = readonly [from: number, to: number, back: number, front: number, tone: string];
const decks: readonly (readonly [from: number, back: number, to: number, front: number, z: number, trim: string, isAcross: boolean, felt?: Felt])[] = [
    [-40, 222, 262, 396, -8, "#4a3b5c", true],
    [-40, 456, 398, 650, -28, "#3c5148", false, [232, 392, 470, 640, "#7d332c"]],
    [-40, 726, 344, 906, -42, "#5d3230", true],
    [1716, 230, 1960, 424, -10, "#5d3230", false],
    [1522, 482, 1960, 664, -32, "#3a4a63", true, [1530, 1700, 494, 654, "#5b4660"]],
    [1586, 738, 1960, 926, -44, "#3c5148", false],
];
const layDecks = (toys: Diorama): void => {
    for (const [seed, [from, back, to, front, z, trim, isAcross, felt]] of decks.entries()) {
        matDeck(toys, [from, yOf(back, z), to, yOf(front, z)], z, low, { trim, isAcross, seed });
        if (felt) toys.loose.box({ kind: "felt", colour: felt[4] }, (felt[0] + felt[1]) / 2, yOf((felt[2] + felt[3]) / 2, z), z - 0.6, felt[1] - felt[0], felt[3] - felt[2], 1.8, 0.8);
    }
};

interface Guest {
    x: number;
    row: number;
    z: number;
    turn: number;
    look: Look;
    dress?: readonly [collar: string, sash: string];
    fan?: number;
    size?: number;
    cheers?: boolean;
    seat?: string;
}
const robe = (shirt: string, look: Look): Look => ({ legs: "floor", wears: "robe", shirt, shoes: shirt, ...look });
const plain = (shirt: string, look: Look): Look => ({ legs: "floor", shirt, trousers: "#4c4552", ...look });
const [tan, rose, umber] = ["#ecb98f", "#f0c6a4", "#b9804f"];
const guests: readonly Guest[] = [
    { x: 62, row: 322, z: -8, turn: -0.85, look: robe("#6d5a7d", { head: "bun", hair: "#cdc4ba", glasses: true, arms: "wave", skin: rose }), dress: ["#e8dabd", "#b98a3e"], fan: 0, seat: "#8a4238" },
    { x: 124, row: 290, z: -8, turn: -0.3, look: robe("#51604f", { head: "bald", hair: "#d6cfc4", beard: "moustache", skin: tan }), dress: ["#d9cba8", "#3f3a44"], seat: "#4a5b74" },
    { x: 206, row: 334, z: -8, turn: -1.15, look: robe("#b06a4a", { build: 0, head: "pigtails", hair: "#33292b", skin: rose }), dress: ["#eadcc0", "#5a7a74"], cheers: true, seat: "#b98a3e" },
    { x: 34, row: 384, z: -8, turn: -1.5, look: robe("#b5803c", { head: "bald", hair: "#6a5145", asleep: true, up: 0.42, skin: umber }), seat: "#5d4a68" },
    { x: 44, row: 546, z: -28, turn: -1, look: plain("#8d6a4a", { build: 2, head: "short", beard: "full", hair: "#4a3229", arms: "clap", skin: tan }), seat: "#5b6f52" },
    { x: 104, row: 516, z: -28, turn: -0.35, look: robe("#9c5560", { head: "bob", hair: "#33292b", arms: "carry", skin: rose }), dress: ["#ecdcbf", "#46607a"], seat: "#b98a3e" },
    { x: 172, row: 528, z: -28, turn: 0.4, look: plain("#cdb98c", { short: true, head: "spiky", hair: "#4a3229", glasses: true, arms: "reach", skin: tan }), seat: "#8a4238" },
    { x: 60, row: 622, z: -28, turn: -2.3, look: plain("#6f7f76", { head: "cap", hat: "#8a4238", skin: rose }), seat: "#4a5b74" },
    { x: 178, row: 612, z: -28, turn: -1.7, look: robe("#5a6d86", { head: "ponytail", hair: "#77492d", skin: tan }), dress: ["#ead9b4", "#a8473a"], cheers: true, seat: "#7b6a4a" },
    { x: 262, row: 560, z: -28, turn: -1.1, look: robe("#4d4a5c", { head: "flat", hat: "#8b7a5a", beard: "moustache", hair: "#c5beb4", skin: tan }), dress: ["#d9cba8", "#8a6a3a"], seat: "#c09a4e" },
    { x: 330, row: 524, z: -28, turn: -0.5, look: plain("#a9925e", { build: 2, head: "bald", hair: "#c5beb4", skin: rose, arms: "clap" }), seat: "#4f6357" },
    { x: 34, row: 812, z: -42, turn: -1, look: robe("#7a6550", { head: "short", hair: "#4a3229", skin: umber }), dress: ["#e4d4b0", "#4a5b74"], seat: "#8a4238" },
    { x: 92, row: 782, z: -42, turn: -0.4, look: robe("#5f7a72", { head: "bun", hair: "#4a3229", arms: "carry", skin: rose }), dress: ["#ecdcbf", "#b0654a"], seat: "#c09a4e" },
    { x: 154, row: 800, z: -42, turn: -1.2, look: plain("#c98f52", { build: 0, short: true, wears: "shorts", head: "spiky", hair: "#33292b", skin: tan }), cheers: true, seat: "#5d4a68" },
    { x: 100, row: 866, z: -42, turn: -2.5, look: plain("#8f5a50", { head: "long", hair: "#a55f3d", skin: rose }), seat: "#5b6f52" },
    { x: 226, row: 788, z: -42, turn: -0.8, look: plain("#66707c", { head: "bowler", hat: "#4a3d3c", beard: "moustache", hair: "#77492d", skin: tan }), seat: "#7b6a4a" },
    { x: 306, row: 824, z: -42, turn: -1.4, look: plain("#b59a72", { short: true, head: "curls", hair: "#33292b", skin: umber }), cheers: true, seat: "#8a4238" },
    { x: 1768, row: 330, z: -10, turn: 0.95, look: robe("#466059", { build: 1, head: "short", hair: "#33292b", glasses: true, skin: tan }), dress: ["#e4d4b0", "#8a6a3a"], cheers: true, seat: "#8a4238" },
    { x: 1862, row: 312, z: -10, turn: 0.35, look: robe("#a56a72", { head: "bun", hair: "#77492d", arms: "wave", skin: rose }), dress: ["#ecdcbf", "#4d6178"], fan: 1, seat: "#c09a4e" },
    { x: 1884, row: 398, z: -10, turn: 1.7, look: plain("#7f7250", { build: 2, head: "beanie", hat: "#6d3f3a", beard: "full", hair: "#a55f3d", skin: tan }), seat: "#4a5b74" },
    { x: 1640, row: 548, z: -32, turn: 0.75, look: plain("#94634a", { build: 2, head: "straw", hat: "#d9b66c", beard: "moustache", hair: "#4a3229", arms: "hips", skin: tan }), seat: "#5b6f52" },
    { x: 1570, row: 598, z: -32, turn: 1.25, look: robe("#c0924c", { head: "bob", hair: "#4a3229", skin: umber }), dress: ["#f0e2c4", "#6d4a5c"], cheers: true, seat: "#4f6357" },
    { x: 1788, row: 540, z: -32, turn: -0.35, look: robe("#5b6b86", { head: "ponytail", hair: "#33292b", arms: "carry", skin: rose }), dress: ["#ead9b4", "#b0654a"], seat: "#c09a4e" },
    { x: 1876, row: 548, z: -32, turn: 0.6, look: robe("#6a5145", { head: "bald", hair: "#d6cfc4", beard: "full", skin: tan }), dress: ["#d9cba8", "#46607a"], seat: "#8a4238" },
    { x: 1772, row: 622, z: -32, turn: 1.9, look: plain("#a8b08a", { build: 0, head: "short", hair: "#77492d", skin: rose }), cheers: true, seat: "#5d4a68" },
    { x: 1660, row: 792, z: -44, turn: 0.9, look: robe("#58505f", { head: "scarf", hat: "#b98a4e", skin: rose }), dress: ["#e4d4b0", "#8a4238"], seat: "#5b6f52" },
    { x: 1730, row: 772, z: -44, turn: 0.2, look: plain("#cfc09c", { head: "peaked", hat: "#4a5b6d", hair: "#4a3229", glasses: true, skin: umber }), seat: "#c09a4e" },
    { x: 1850, row: 800, z: -44, turn: 0.7, look: robe("#87604f", { build: 1, head: "curls", hair: "#c5beb4", arms: "wave", skin: tan }), dress: ["#ecdcbf", "#51604f"], fan: 2, seat: "#4a5b74" },
    { x: 1900, row: 872, z: -44, turn: 1.5, look: plain("#6f8078", { build: 2, head: "short", hair: "#4a3229", beard: "moustache", skin: rose }), cheers: true, seat: "#8a4238" },
];
const tables: readonly (readonly [kind: number, x: number, row: number, z: number, turn: number, size: number])[] = [
    [1, 130, 336, -8, 0.06, 1.55], [3, 112, 570, -28, 0.3, 1.7], [2, 308, 586, -28, -0.12, 1.5], [0, 96, 824, -42, 0.05, 1.55], [4, 246, 846, -42, -0.2, 1.45],
    [2, 1822, 352, -10, 0.14, 1.5], [4, 1622, 604, -32, 0.08, 1.45], [1, 1842, 602, -32, -0.1, 1.55], [0, 1718, 822, -44, 0.16, 1.5], [3, 1826, 866, -44, 0.9, 1.4],
];
const [boyX, boyRow] = [1640, 884];
const sizeOf = ({ look, x, row, size = 2.05 }: Guest): number => size * (0.96 + 0.08 * luck(x, row));
const seated = (toys: Diorama, guest: Guest, x: number, y: number, z: number, isUp = false): void => {
    const { look, turn, dress, seat } = guest;
    const size = sizeOf(guest);
    const lift = seat ? 5 : 0;
    const stand = { size, turn, z: z + lift };
    if (seat) toys.put(cushion(0), x, y, { size: size * 0.98, turn: turn + 0.3 * (luck(guest.row, 3) - 0.5), z, tint: seat, other: "#d9c08a" });
    guestAt(toys, isUp ? { ...look, arms: "cheer", up: -0.1 } : look, x, y, stand);
    if (dress) toys.put(kimono(look.build === 0 ? 0 : 1), x, y, { ...stand, tint: dress[0], other: dress[1] });
};

const layWalls = (toys: Diorama): void => {
    const { loose } = toys;
    const y = 104;
    const panels = [-26, 66, 152, 282, 372, 466, 1454, 1548, 1642, 1734, 1826, 1950];
    for (const [place, x] of panels.entries()) {
        loose.box(dark, x, y, low, 9, 9, 220, 1.6);
        if (![2, 5, 11].includes(place)) paperScreen(toys, x, panels[place + 1], y, low);
    }
    loose.box({ kind: "glow", colour: "#3f5f92", glow: 0.12 }, 217, y - 58, low, 190, 2, 220, 0);
    loose.box({ kind: "cotton", colour: "#b9cbe2" }, 217, y - 30, low - 2, 190, 56, 8, 3);
    for (const [x, deep, size] of [[176, -22, 1.1], [262, -34, 1.35]] as const) toys.put(cloudPine(x > 200 ? 1 : 0), x, y + deep, { size, z: low + 6, tint: "#48685c" });
    toys.put(stoneLantern(1), 218, y - 12, { size: 0.72, z: low + 6, tint: "#a9b2bd" });
    for (const [x, deep, reach] of [[190, -10, 17], [244, -8, 13], [222, -40, 22]] as const) loose.ball({ kind: "cotton", colour: "#c5d5e8" }, x, y + deep, low + 6, reach, 10, 7);
    for (const [from, to] of [[-40, 470], [1450, 1960]]) {
        loose.box(dark, (from + to) / 2, y + 3, 52, to - from, 5, 110, 1);
        for (const [up, high] of [[46, 12], [126, 9]]) loose.box(cedar, (from + to) / 2, y + 5, up, to - from, 11, high, 2);
        loose.box(cedar, (from + to) / 2, y + 3, low, to - from, 12, 5, 1.4);
    }
};

const beat = 2300;
const pyramid = { x: 354, row: 268, size: 2.2 };
const drum = { x: 1604, row: 262, size: 2.15, z: -46 };
const lanterns: readonly (readonly [x: number, hook: number, kind: number, size: number, tint: string, other: string])[] = [[40, 84, 1, 1.75, "#ffb765", "#8e3b34"], [150, 66, 0, 1.5, "#ffc47a", "#4a3350"], [470, 60, 2, 1.55, "#ffbd6e", "#8e3b34"], [1470, 72, 0, 1.45, "#ffc47a", "#33466a"], [1722, 62, 2, 1.7, "#ffbd6e", "#8e3b34"], [1846, 88, 1, 2, "#ffb765", "#4a3350"]];
const layThings = (toys: Diorama): void => {
    const { loose } = toys;
    const stand = yOf(pyramid.row, low);
    loose.box(dark, pyramid.x, stand - 6, low, 182, 52, 9, 1.6);
    const labels = ["#e6d4b0", "#c5a878", "#8ea0a4", "#e0c296", "#a85e48"];
    for (let row = 0, seed = 0; row < 4; row++) for (let place = 0; place < 4 - row; place++, seed++) toys.put(strawBarrel((seed * 3 + row) % 5), pyramid.x + (place - (3 - row) / 2) * 43, stand - row * 5, { size: pyramid.size, z: low + 9 + row * 21 * pyramid.size * 0.8, turn: (luck(seed, 4) - 0.5) * 0.36, tint: of(labels, seed * 2 + row), other: of(["#43365a", "#8a3a30", "#e6d4b0", "#4f6650", "#e6d4b0"], seed * 2 + row) });
    const [drumY, foot] = [yOf(drum.row, drum.z), drum.z - 2];
    loose.box(walnut, drum.x - 14, drumY - 4, low, 206, 118, foot - low, 2);
    loose.box({ kind: "felt", colour: "#7d332c" }, drum.x - 14, drumY - 4, foot - 1, 198, 110, 3, 1);
    toys.put(greatDrum(), drum.x + 20, drumY - 18, { size: drum.size, turn: 0.75, z: drum.z });
    for (const [x, row, kind, turn, seat] of [[404, 706, 0, -1.05, "#5d4a68"], [1494, 716, 1, 1.05, "#8a4238"]] as const) {
        const y = yOf(row, low);
        for (const layer of [0, 1]) toys.put(cushion(0), x, y, { size: 2.9 - layer * 0.1, turn: turn + layer * 0.12, z: low + layer * 13, tint: layer ? seat : "#c09a4e", other: "#d9c08a" });
        toys.put(wrestler(kind), x, y, { size: 2.05, turn, z: low + 26 });
    }
    for (const [x, row, turn] of [[416, 414, -1.2], [1492, 432, 1.15]] as const) {
        const y = yOf(row, low);
        toys.put(cushion(0), x, y, { size: 2.3, turn, z: low, tint: "#5b4660", other: "#d9c08a" });
        const look = robe("#3b3440", { head: turn < 0 ? "short" : "bald", hair: "#c5beb4", skin: turn < 0 ? tan : rose, arms: "lap", up: 0.1 });
        guestAt(toys, look, x, y, { size: 2.1, turn, z: low + 7 });
        toys.put(kimono(1), x, y, { size: 2.1, turn, z: low + 7, tint: "#e4d4b0", other: "#6a5f58" });
    }
    toys.put(saltBasket(), 420, yOf(934, low), { size: 1.8, z: low });
    toys.put(waterTub(), 384, yOf(988, low), { size: 1.6, z: low, turn: 0.4 });
    toys.put(waterTub(), 1500, yOf(906, low), { size: 1.75, z: low, turn: 2.5 });
    toys.put(saltBasket(), 1496, yOf(982, low), { size: 1.6, z: low, turn: 1.2 });
    for (const [x, row, z, kind, size] of [[236, 262, -8, 0, 1.6], [382, 492, -28, 1, 1.55], [318, 758, -42, 0, 1.45], [1734, 262, -10, 1, 1.6], [1716, 516, -32, 0, 1.5], [1606, 764, -44, 1, 1.4], [1938, 760, -44, 0, 1.6]] as const) {
        toys.put(floorLantern(kind), x, yOf(row, z), { size, z, turn: luck(x, 1) * 0.5 });
        toys.light([x, yOf(row, z) + 6, z + 30], 190, "#ffb765", 0.62);
    }
    for (const [x, hook, kind, size] of lanterns) toys.light([x, 130, -hook * 0.4 + 20], 230 * (size / 1.7), "#ffb765", 0.5 + kind * 0.05);
    const kettle = yOf(700, low);
    toys.put(brazier(2), 1562, kettle, { size: 1.1, z: low });
    loose.within(placed(moved(1562, kettle, low + 36), sized(1.5, 1.2, 1.2)), () => { loose.lathe(iron, 0, 0, 0, eased([[0, 0], [7, 0], [9, 5], [5, 11], [0, 12]], [0, 2, 4, 2, 0]), 26); loose.ball(iron, 0, 0, 13, 1.6); loose.tube(iron, [[8, 0, 5], [13, 0, 8], [14, 0, 12]], (share) => 2 - share, 8); loose.tube(iron, Array.from({ length: 11 }, (_, step): Vec => [Math.cos((step / 10) * Math.PI) * 6.6, 0, 9 + Math.sin((step / 10) * Math.PI) * 9]), 0.8, 6); });
    toys.light([1562, kettle, low + 40], 130, "#ff9a4a", 0.7);
    toys.put(cushion(2), 1540, yOf(794, low), { size: 2.3, z: low, tint: "#4a5b74", other: "#d9c08a" });
    toys.put(cat(3, "sleep"), 1540, yOf(790, low), { size: 1.25, z: low + 11, turn: 0.5 });
    for (const [x, row, size, turn, lean, tint, other] of [[196, 992, 1.75, 0.5, 0.42, "#9a4a38", "#e6d4b0"], [300, 978, 1.4, 2, -0.5, "#4a5b74", "#d9c08a"]] as const) toys.copy(paperUmbrella(), placed(moved(x, yOf(row, low), low + 8), sized(size, size * 0.8, size * 0.8), spun(lean, 1), spun(0.36, 0), spun(turn), moved(0, 0, -8)), tint, other);
    for (const [place, tint] of ["#8a4238", "#c09a4e", "#4f6357", "#5d4a68", "#b98a3e", "#4a5b74"].entries()) toys.put(cushion(0), 1880 + 3 * luck(place, 1), yOf(1004, low), { size: 2.2, turn: 0.3 * luck(place, 2), z: low + place * 11, tint, other: "#d9c08a" });
    for (const [seed, [x, row]] of ([[36, 446], [92, 446], [204, 448], [30, 684], [124, 686], [236, 686], [300, 684], [52, 934], [146, 936], [1760, 474], [1846, 476], [1614, 700], [1706, 698], [1800, 700], [1906, 698], [1664, 958], [1780, 960]] as const).entries()) toys.copy(sandals(seed), moved(x, yOf(row, low), low));
};

export const layDojo = (toys: Diorama): void => {
    Object.assign(toys, { lowest: low, floor: low - 24, top: 150 });
    paving(toys, "boards", [-60, -40, 1980, 1200], { size: 46, tones: ["#54352a", "#5c3b2b", "#4e3127", "#583a2c"], grout: "#33231e", z: low - 3 });
    layWalls(toys);
    layBlock(toys);
    layDecks(toys);
    layThings(toys);
    for (const [kind, x, row, z, turn, size] of tables) toys.put(feast(kind), x, yOf(row, z), { size, z, turn });
    for (const guest of guests) if (!guest.cheers) seated(toys, guest, guest.x, yOf(guest.row, guest.z), guest.z);
    const host = guests[20];
    const crown = sizeOf(host);
    for (const [place, what] of (["bowler", "cap"] as const).entries()) toys.copy(hat(what), placed(moved(host.x + place * 2, yOf(host.row, host.z), host.z + 5 + (34 + place * 7.4) * crown * 0.8), sized(crown, crown * 0.8, crown * 0.8), spun((place ? -1 : 1) * 0.16, 1), spun(host.turn + place)), place ? "#8a4238" : "#4f5a4c");
};

const kinds = 22;
const bales = Array.from({ length: kinds }, (_, kind) => {
    const turn = (kind / kinds) * Math.PI;
    return { key: `sumo bale ${kind}`, box: [84, 84] as const, build: (toys: Diorama): void => toys.copy(strawBale(), placed(moved(0, 1), spun(turn + Math.PI / 2), sized(1.03, 1.08, 1.12)), "#dfa94c", "#a27236") };
});
export const drawBales = (context: Paint, { x: middleX, y: middleY, radius }: { x: number; y: number; radius: number }): boolean => {
    context.strokeStyle = "rgba(44, 20, 8, 0.32)";
    context.lineWidth = 17;
    context.beginPath();
    context.arc(middleX + 2, middleY + 5, radius, 0, whole);
    context.stroke();
    keepToys(context, thrown, 1, true);
    if (!keepToys(context, bales, 1, true)) return false;
    const { a, b, c, d, e, f } = context.getTransform();
    const share = radius / 420;
    for (const [kind, { key }] of bales.entries()) {
        const still = stillOf(context, key);
        if (!still || !isKept(still)) continue;
        const [across, down] = [Math.cos((kind / kinds) * Math.PI), Math.sin((kind / kinds) * Math.PI)];
        const [wide, slant, high] = [share * down * down + across * across, (1 - share) * across * down, share * across * across + down * down];
        for (const side of [1, -1]) {
            const [x, y] = [middleX + side * across * radius, middleY + side * down * radius];
            context.setTransform(a * wide + c * slant, b * wide + d * slant, a * slant + c * high, b * slant + d * high, a * x + c * y + e, b * x + d * y + f);
            context.drawImage(still.sheet, still.left, still.top, still.wide, still.tall, -42, -42, 84, 84);
        }
    }
    context.setTransform(a, b, c, d, e, f);
    return true;
};

const fans = guests.flatMap((guest) => {
    if (guest.fan === undefined) return [];
    const [x, y, z] = handOf(guest.look, 1);
    const [size, across, down] = [sizeOf(guest), Math.cos(guest.turn), Math.sin(guest.turn)];
    return [{ kind: guest.fan, fan: roundFan(guest.fan), x: guest.x + size * (x * across - y * down), y: guest.row - 3.75 + 0.8 * size * (x * down + y * across - 0.75 * z) }];
});
const hung = (context: Paint, x: number, y: number, turn: number, draw: () => void): void => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    draw();
    context.restore();
};
const tassels = ([[560, 224, "#3b6b52"], [1360, 217, "#97352e"], [1366, 966, "#ddcfb4"], [560, 960, "#3d3642"]] as const).map(([x, row, tint]) => ({ x, row, key: `sumo tassel ${tint}`, build: (toys: Diorama): void => toys.put(tassel(), 0, 0, { size: 2.6, z: 14, tint }) }));
const lamps = lanterns.map(([x, hook, kind, size, tint, other]) => ({ x, hook, up: lanternHigh(kind) * size * 0.6, key: `sumo lantern ${x}`, build: (toys: Diorama): void => toys.put(crestLantern(kind), 0, 0, { size, z: 0, tint, other }) }));
const strikes = ([0, 1, 2] as const).map((hit) => ({ key: `sumo drummer ${hit}`, box: [110, 122, 16, 32] as const, build: (toys: Diorama): void => drummer(toys, 0, 0, 0, 0.75 - Math.PI, drum.size, hit) }));
const leans = 6;
const boys = Array.from({ length: leans * 2 + 1 }, (_, step) => step / leans - 1).map((lift, step) => ({ key: `sumo boy ${step}`, box: [114, 86, 8, 17] as const, build: (toys: Diorama): void => toys.copy(person({ build: 0, legs: "ride", arms: "hips", wears: "shorts", shirt: "#d9c08a", trousers: "#8a4238", head: "short", hair: "#33292b", skin: tan, up: 0 }), placed(sized(2.5, 2, 2), spun(lift * 0.36, 1), spun(0.62))) }));
const cheerers = guests.flatMap((guest, at) => (guest.cheers ? [{ x: guest.x, row: guest.row, late: luck(at, 2) * 160, poses: [false, true].map((isUp) => ({ key: `sumo guest ${at} ${isUp}`, box: [102, 102, 10, 10] as const, build: (toys: Diorama): void => seated(toys, guest, 0, 0, 0, isUp) })) }] : []));
const pots = [[1562, 650, 1], [116, 530, 1.3]] as const;
export const liveDojo = (context: Paint, now: number, cheer: number, isRolling: boolean): void => {
    for (const [x, y, wide] of pots) drawPlume(context, "#fff0dc", x, y + 12, now + x, 0.4 * wide, { strong: 0.45, wind: 0.2, count: 5 });
    context.fillStyle = "#3a2822";
    for (const { x, hook } of lamps) context.fillRect(x - 1, 0, 2, hook + 2);
    inMood(evening, () => {
        const strike = strikes[(isRolling ? [1, 0, 2, 0] : [1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0])[Math.floor(now / (isRolling ? 150 : beat / 12)) % (isRolling ? 4 : 12)]];
        drawToy(context, strike.key, drum.x - 62, drum.row + 14, strike.box, strike.build, { steady: true, others: () => strikes });
        for (const { x, row, late, poses } of cheerers) {
            const share = (cheer - late) / 740;
            const isUp = share > 0 && share < 1;
            const { key, box, build } = poses[isUp ? 1 : 0];
            drawToy(context, key, x, row - (isUp ? 11 * Math.abs(Math.sin(share * whole)) : 0), box, build, { steady: true, others: () => poses });
        }
        const lean = ([[0, -1], [1500, 1]] as const).reduce((sum, [from, side]) => sum + side * Math.sin(Math.PI * Math.min(1, Math.max(0, ((now % 5200) - from) / 1100))), 0);
        const boy = boys[Math.round((1 + lean) * leans)];
        drawToy(context, boy.key, boyX, boyRow, boy.box, boy.build, { steady: true, others: () => boys });
        for (const { kind, fan, x, y } of fans) showToy(context, fan, x, y, { turn: 0.25 + 0.34 * Math.sin(now / 260 + kind * 2), size: 1.5 });
        for (const { x, hook, up, key, build } of lamps) hung(context, x, hook, 0.05 * Math.sin(now / 1500 + x), () => drawToy(context, key, 0, up, [70, 80, 29], build, { steady: true, floats: true }));
        for (const { x, row, key, build } of tassels) drawToy(context, key, x + 1.6 * Math.sin(now / 1900 + x), row, [150, 186, 30, 41], build, { steady: true });
    });
};

const thrown = ["#8a4238", "#4a5b74", "#b98a3e", "#5d4a68"].map((tint, kind) => ({ key: `sumo thrown ${kind}`, box: [90, 90] as const, floats: true, build: (toys: Diorama): void => toys.put(cushion(0), 0, 0, { size: 1.75, turn: 0.4, tint, other: "#d9c08a" }) }));
export const flyCushion = (context: Paint, kind: number, x: number, y: number, turn: number): boolean => showToy(context, thrown[kind % 4], x, y, { turn, others: () => thrown });

import type { Point, Wall } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { seeded } from "../../Random.ts";
import { alpha } from "../../Theme.ts";
import { heron, rabbit, swan } from "../Beasts.ts";
import type { Diorama, Stand } from "../Diorama.ts";
import { person } from "../Folk.ts";
import { showToy } from "../Front.ts";
import { beehive, bench, gnome, mallard } from "../GardenLand.ts";
import { basket } from "../Indoors.ts";
import { colourOf, sampled } from "../Isle.ts";
import { bush, flower, rock, tree, tuft } from "../Models.ts";
import type { Flat, Mould, Vec } from "../Mould.ts";
import { moved, placed, sized, spun } from "../Mould.ts";
import { dinghy } from "../Obstacles.ts";
import { fenced, footbridge, gateway, nest, of } from "../Outdoors.ts";
import { pollard } from "../PolderLand.ts";
import { fieldstone, lanterns, lily, luck, reed, whole } from "../Props.ts";
import type { Rung } from "../SailLand.ts";
import { groundOf, landingStage, layBed, layDeep, layIslet, layShore, seaOf, sunkenBicycle } from "../SailLand.ts";
import { drawBank } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToyLayer, inMood, inWeather, keepToys } from "../Toys.ts";
import { batsman, daffodils, drawDamselfly, drawMill, duckBeats, duckKid, floatLog, layBoulder, layReeds, motherDuck, softly, swanHouse, swimRaft, twigNest, waterMill, weepingWillow, wicket } from "../VillageLand.ts";

type Paint = CanvasRenderingContext2D;
type Thing = readonly [thing: Mould, x: number, y: number, stand?: Stand];
interface PondPlan {
    key: string;
    tone: number;
    solids: readonly (Wall & { kind: string })[];
    shore: readonly Flat[];
    pads: readonly (readonly [x: number, y: number, size: number, turn: number, flower: number])[];
}

const waters = [
    ["#93ab74", "#5c9f7c", "#2b8c82", "#12787a", "#08666f", "#045a66"],
    ["#9db48a", "#5ca59a", "#2690a2", "#0f7a96", "#08678a", "#045a7c"],
    ["#8ba364", "#559760", "#2a8064", "#126f59", "#0a624f", "#065647"],
    ["#a5ab84", "#6a9e8e", "#358898", "#1c728a", "#11607c", "#0a5470"],
];
const banked = {
    foam: "#cfddb8",
    surf: 0.34,
    farAt: (x: number, y: number) => (x > 1806 && y > 590 && y < 816 ? 46 : 300),
    rungs: [[1.14, -8, "sand", "#6d6243"], [1.03, -1.4, "sand", "#7b6d49"], [0.96, 2, "sand", "#9a8557"], [0.88, 5, "grass", "#6f9c44"], [0.74, 6.4, "grass", "#7cab4a"], [0.6, 8, "grass", "#83b24e"], [0.4, 9.6, "grass", "#89b852"], [0.2, 10.4, "grass", "#89b852"], [0, 10.6, "grass", "#8cba54"]],
} satisfies { rungs: readonly Rung[]; [other: string]: unknown };
const channel: readonly Flat[] = [[1808, 632], [1846, 622], [1960, 600], [2100, 596], [2100, 806], [1960, 802], [1852, 794], [1806, 784]];

const dressings: readonly (() => readonly Thing[])[] = [
    () => [[tree(1), 0.02, 0.02, { size: 0.92, tint: "#f0bccb" }], [daffodils(0), -0.52, 0.3], [daffodils(1), 0.42, 0.46], [daffodils(2), -0.1, 0.62, { size: 0.9 }]],
    () => [[pollard(1), -0.12, 0, { size: 0.86, tint: "#8fbb52" }], [mallard(1), 0.44, 0.28, { size: 0.62, turn: 2.7 }], [flower(1), -0.5, 0.4, { size: 1.1, tint: "#f4efe0" }], [flower(0), 0, 0.6, { size: 1, tint: "#f4efe0" }]],
    () => [[tree(4), -0.16, -0.06, { size: 0.86, tint: "#7ab54c" }], [bush(1), 0.44, 0.12, { size: 0.62, tint: "#93bf55" }], [daffodils(3), 0.02, 0.56], [daffodils(0), 0.36, 0.5, { size: 0.9 }]],
    () => [[heron(0, true), 0.3, 0.1, { size: 0.84 }], [bush(2), -0.3, -0.1, { size: 0.86, tint: "#6fa84a" }], [bush(3), -0.02, -0.34, { size: 0.7, tint: "#88b850" }], [reed(1), -0.56, 0.36, { size: 0.5 }], [daffodils(1), 0, 0.5]],
    () => [[gnome(), 0.08, 0.04, { size: 0.5, tint: "#5c8f9c" }], [bush(4), -0.4, -0.24, { size: 0.8, tint: "#7ab54c" }], [reed(2), 0.52, -0.2, { size: 0.5 }], [daffodils(2), -0.44, 0.36], [daffodils(5), 0.46, 0.42, { size: 0.9 }]],
    () => [[tree(6), 0.14, 0, { size: 0.84, tint: "#f4d3dc" }], [rabbit(0), -0.44, 0.24, { size: 0.6 }], [flower(1), 0.3, 0.56, { size: 1, tint: "#e8c0ea" }], [flower(0), -0.16, 0.56, { size: 1.1, tint: "#e8c0ea" }]],
];
const wood = (): readonly Thing[] => [[tree(2), -0.4, -0.3, { size: 1.24, tint: "#6fae4a" }], [tree(5), 0.36, -0.42, { size: 1.1, tint: "#f0bccb" }], [pollard(2), 0.5, 0.16, { size: 1.1, tint: "#93bf55" }], [tree(3), -0.02, 0.1, { size: 1.3, tint: "#83b84e" }], [bush(0), -0.62, 0.2, { size: 0.9, tint: "#6aa548" }], [rabbit(1), -0.3, 0.52, { size: 0.7 }], [rabbit(0), -0.16, 0.6, { size: 0.6, turn: 2.6 }], ...[0, 1, 2, 3, 4, 5].map((clump): Thing => [daffodils(clump), Math.cos(clump * 0.7 + 0.3) * 0.7, Math.sin(clump * 0.7 + 0.3) * 0.7])];

const frame = (): readonly Thing[] => [
    [waterMill(), 62, 196, { size: 1.02, tint: "#d3ab62" }],
    [weepingWillow(), 62, 962, { size: 1.12, tint: "#9cc456" }],
    [swanHouse(), 1874, 322, { size: 1 }], [nest(2), 1860, 384, { size: 1.2 }], [swan(), 1858, 380, { size: 1.02, z: 10 }],
    [bench(1), 44, 552, { size: 0.94, turn: -1.2, tint: "#b98a5a" }], [person({ legs: "sit", arms: "reach", wears: "robe", shirt: "#33303c", head: "short", hair: "#d5cfc4", glasses: true }), 52, 552, { size: 1.24, turn: -1.1, z: 13 }],
    [mallard(0), 88, 514, { size: 0.66, turn: 2.9 }], [mallard(1), 78, 604, { size: 0.62, turn: -2.4 }],
    [beehive(), 30, 380, { size: 0.62 }], [beehive(), 74, 366, { size: 0.56 }], [tree(1), 22, 690, { size: 1.04, tint: "#f0bccb" }], [tree(4), 40, 792, { size: 0.86, tint: "#7ab54c" }],
    [gateway(3), 1496, 92, { size: 0.94, tint: "#ffffff", other: "#e58aa0" }],
    [wicket(), 1706, 120, { size: 1.4 }], [wicket(), 1848, 176, { size: 1.4 }],
    [person({ legs: "walk", arms: "cheer", wears: "trousers", shirt: "#eee7d4", trousers: "#eee7d4", head: "short", hair: "#77492d" }), 1880, 158, { size: 1.24, turn: 1.9 }],
    [tree(3), 1902, 236, { size: 1, tint: "#83b84e" }], [bush(0), 1904, 452, { size: 0.9, tint: "#6aa548" }], [pollard(3), 1896, 540, { size: 0.9, tint: "#93bf55" }],
    [dinghy(2), 1866, 926, { size: 0.5, turn: 1.1 }], [tree(5), 1908, 1010, { size: 1.1, tint: "#f0bccb" }], [bush(2), 1838, 1012, { size: 0.86, tint: "#88b850" }], [tree(6), 1900, 880, { size: 0.8, tint: "#7ab54c" }],
];

const laySolid = (toys: Diorama, solid: PondPlan["solids"][number], which: number, solids: number): void => {
    const { x, y } = solid;
    if (solid.radius !== undefined) {
        const { radius } = solid;
        if (solid.kind === "rock") return layBoulder(toys, { x, y, radius }, which);
        layIslet(toys, banked, { x, y, radius });
        const size = radius / 54;
        for (const [thing, across, down, stand = {}] of radius > 140 ? wood() : of(dressings, which + solids)()) {
            const [atX, atY] = [x + across * radius, y + down * radius];
            toys.put(thing, atX, atY, { z: groundOf(banked, { x, y, radius }, atX, atY), ...stand, size: (stand.size ?? 1) * (radius > 140 ? 1 : size) });
        }
        for (let bit = 0; bit < radius / 9; bit++) {
            const [turn, isStone] = [bit * 2.4 + x + luck(bit, y), bit % 5 < 3];
            const out = radius * (isStone ? 1.01 : 0.93) + 3 * luck(bit, x);
            const [atX, atY] = [x + Math.cos(turn) * out, y + Math.sin(turn) * out];
            if (isStone) toys.put(fieldstone(bit + which), atX, atY, { size: 0.4 + 0.4 * luck(bit, x + 1), turn: bit, tint: of(["#a59c8a", "#8f8a7c", "#b8ad92"], bit), z: -1.5 });
            else toys.put(reed(bit + which), atX, atY, { size: 0.36 + 0.16 * luck(bit, y + 2), turn: bit, z: 1 });
        }
        for (let blades = 0; blades < radius / 7; blades++) { const [turn, out] = [blades * 2.4 + x, radius * (0.5 + 0.34 * luck(blades, y))]; toys.put(tuft(), x + Math.cos(turn) * out, y + Math.sin(turn) * out, { size: 0.8 + 0.7 * luck(blades, x), tint: "#7cab4a", z: 7 }); }
        return;
    }
    const { width, height, kind } = solid;
    const [middleX, middleY, isFlat, long, thick] = [x + width / 2, y + height / 2, width > height, Math.max(width, height), Math.min(width, height)];
    const laid = (mould: Mould, stretch: Vec = [1, 1, 1], down = 0): void => toys.copy(mould, placed(moved(middleX, middleY + down, 0), spun((isFlat ? 0 : Math.PI / 2) + (which % 3 === 1 ? Math.PI : 0)), sized(...stretch)));
    if (kind === "log") laid(floatLog(long, thick));
    else if (kind === "raft") {
        laid(swimRaft(of(["#c8604c", "#4f7fa0", "#d9a13c", "#7c9e5a"], which), which % 2 > 0));
        if (which % 2) toys.put(basket(2), middleX + (which % 3 === 1 ? 50 : -50), middleY - 18, { size: 0.86, turn: which, z: 9 });
    } else if (kind === "boat") laid(dinghy(of([0, 1, 3, 4], which)), [1.023, 0.85, 0.6], 11);
    else if (kind === "jetty") toys.copy(landingStage(long, thick - 4), placed(moved(isFlat ? x + width : middleX, isFlat ? middleY : y + height, 0), spun(isFlat ? 0 : Math.PI / 2)));
    else layReeds(toys, solid);
};

const layPond = (toys: Diorama, { tone, solids, shore, pads }: PondPlan): void => {
    toys.floor = -14;
    toys.blades = 8;
    const from = shore.findIndex(([x, y]) => x > 1700 && y > 600);
    const last = shore.findLastIndex(([x, y]) => x > 1700 && y > 600 && y < 790);
    const rim = softly([...shore.slice(0, from), ...channel, ...shore.slice(last + 1)]);
    const field = seaOf(solids.flatMap((solid) => {
        if (solid.radius !== undefined) return [{ x: solid.x, y: solid.y, radius: solid.kind === "rock" ? 29 : solid.radius }];
        if (solid.kind !== "reeds") return [];
        const { x, y, width, height } = solid;
        return Array.from({ length: Math.ceil(Math.max(width, height) / 40) }, (_, at) => ({ x: width > height ? Math.min(x + width - 24, x + 24 + at * 40) : x + width / 2, y: width > height ? y + height / 2 : Math.min(y + height - 24, y + 24 + at * 40), radius: 25 }));
    }), rim);
    layDeep(toys, waters[tone], field);
    layBed(toys, ["#2c5636", "#8d8763", "#a59c78", "#6e7a55"], sunkenBicycle, (x, y) => (Math.abs((x - 960) / 846) ** 5 + Math.abs((y - 561) / 438) ** 5 > 1 ? 0 : solids.some((solid) => (solid.radius !== undefined ? Math.hypot(x - solid.x, y - solid.y) < solid.radius + 100 : x > solid.x - 110 && x < solid.x + solid.width + 110 && y > solid.y - 70 && y < solid.y + solid.height + 70)) ? Math.min(60, sampled(field, x, y)) : sampled(field, x, y)));
    layShore(toys, banked, rim);
    const lawn = toys.print(4.4, 30);
    lawn.save();
    lawn.beginPath();
    lawn.rect(-200, -200, 2400, 1500);
    for (const [at, [x, y]] of rim.entries()) at ? lawn.lineTo(x, y) : lawn.moveTo(x, y);
    lawn.clip("evenodd");
    Object.assign(lawn, { lineCap: "round", lineJoin: "round" });
    for (let stripe = 0; stripe < 12; stripe++) { lawn.fillStyle = alpha(stripe % 2 ? "#d9f07a" : "#2f6a2a", 0.13); lawn.beginPath(); lawn.moveTo(1560 + stripe * 34, 40); lawn.lineTo(1594 + stripe * 34, 40); lawn.lineTo(1654 + stripe * 34, 214); lawn.lineTo(1620 + stripe * 34, 214); lawn.fill(); }
    for (const [tint, strength, wide] of [["#d8cf86", 0.55, 34], ["#e4dc9c", 0.5, 24]] as const) { Object.assign(lawn, { strokeStyle: alpha(tint, strength), lineWidth: wide, lineCap: "butt" }); lawn.beginPath(); lawn.moveTo(1694, 118); lawn.lineTo(1866, 186); lawn.stroke(); }
    for (const [x, y] of [[1720, 128], [1838, 175]]) { Object.assign(lawn, { strokeStyle: alpha("#fbf6e4", 0.85), lineWidth: 2.6, lineCap: "round" }); lawn.beginPath(); lawn.moveTo(x + 7, y - 17); lawn.lineTo(x - 7, y + 17); lawn.stroke(); }
    for (const [tint, strength, wide] of [["#8b7446", 0.5, 25], ["#c2a672", 0.85, 17], ["#d7be8a", 0.5, 8]] as const) for (const way of [[[30, 250], [50, 330], [70, 450], [38, 540], [36, 640], [66, 720], [54, 860]], [[1896, 268], [1896, 400], [1866, 480], [1868, 604]], [[1868, 820], [1872, 900], [1840, 962], [1880, 1080]]] as const) {
        Object.assign(lawn, { strokeStyle: alpha(tint, strength), lineWidth: wide });
        lawn.beginPath();
        for (const [at, [x, y]] of way.entries()) { const [toX, toY] = way[Math.min(way.length - 1, at + 1)]; if (at) lawn.quadraticCurveTo(x, y, (x + toX) / 2, (y + toY) / 2); else lawn.moveTo(x, y); }
        lawn.stroke();
    }
    lawn.restore();
    const race: readonly Vec[] = [[-20, 240, 12.4], [60, 240, 12.4], [90, 241, 11.6], [106, 242, 10], [118, 244, 8.2], [132, 246, 6.2], [144, 249, 3.6], [156, 252, 0.4], [170, 255, -2.4], [186, 259, -10]];
    toys.loose.wear({ kind: "sea", colour: "#ffffff" });
    toys.loose.weave(5, race.length, (across, step) => {
        const [x, y, z] = race[step];
        toys.loose.dye(colourOf(waters[tone][step < 5 ? 2 : step < 7 ? 1 : 0]));
        toys.loose.corner(x - (step > 6 ? 4 : 0) * (across - 2) ** 2, y + (across - 2) * (step > 6 ? 7.6 : 5.6), z, 0.3 * Math.sin(step * 2 + across), 0.2, 1);
    });
    for (let place = 0; place < 26; place++) { const [x, isLow] = [place * 6.4 - 8, place % 2]; toys.put(fieldstone(place), x, (x > 118 ? 247 : 241) + (isLow ? 14 : -13), { size: 0.56, z: 6, turn: place, tint: of(["#b9ab8e", "#a3987f", "#cbbd9e"], place) }); }
    for (let board = -7; board < 8; board++) toys.loose.box({ kind: "stone", colour: "#8b7a5c" }, 1868, 712 + board * 16, 19.2 * (1 - (board / 7.5) ** 2) - 3.4, 42, 17, 5, 0.4);
    toys.copy(footbridge(0, 252), placed(moved(1868, 712, 0), sized(1.62, 0.96, 0.8), spun(Math.PI / 2)), "#d6c39a", "#b9a780");
    fenced(toys, "wall", [[318, 88], [700, 82], [1100, 82], [1462, 90]], { size: 0.92, tint: "#d9c69c" });
    fenced(toys, "wall", [[1530, 90], [1580, 88]], { size: 0.92, tint: "#d9c69c" });
    for (let leaf = 0; leaf < 34; leaf++) { const x = 330 + 1120 * ((leaf * 0.618) % 1); if (leaf % 3) toys.put(bush(leaf), x, 88 + 3 * luck(leaf, 1), { size: 0.36 + 0.3 * luck(leaf, 2), tint: of(["#4f8a3f", "#5c9a45", "#437c3c"], leaf), z: 8 + 12 * (leaf % 2) }); else toys.put(tree(leaf), x, 52 + 8 * luck(leaf, 3), { size: 0.5, tint: of(["#f0bccb", "#7ab54c", "#f4d3dc", "#93bf55"], leaf / 3) }); }
    for (const [thing, x, y, stand] of frame()) toys.put(thing, x, y, { z: 9, ...stand });
    batsman(toys, 1734, 122, 1.24, 9);
    lanterns(toys, [[92, 420], [860, 98], [1846, 420], [70, 690], [1440, 100], [1842, 900], [430, 104], [196, 1000]], { heightAt: () => 9 });
    for (const [place, isle] of solids.entries()) laySolid(toys, isle, place, solids.length);
    const free = (x: number, y: number, far: number): boolean => solids.every((solid) => (solid.radius !== undefined ? Math.hypot(x - solid.x, y - solid.y) > solid.radius + far : x < solid.x - far || x > solid.x + solid.width + far || y < solid.y - far || y > solid.y + solid.height + far));
    for (const [at, [x, y, size, turn, isFlower]] of pads.entries()) if (free(x, y, size + 14)) toys.copy(lily(isFlower ? 0 : 1), placed(moved(x, y, 0), sized(size / 13, size / 13, 1.2), spun(turn)), of(["#6aa648", "#5a9a48", "#7bb052"], at), at % 2 ? "#f6cfda" : "#f3e3a2");
    const random = seeded(64 + tone);
    for (let leaf = 0; leaf < 40; leaf++) {
        const [x, y] = [200 + 1520 * random(), 180 + 760 * random()];
        if (tone === 1 || !free(x, y, 24)) continue;
        if (tone === 2 && leaf % 3 === 0) toys.copy(lily(1), placed(moved(x, y, 0), sized(1.5, 1.5, 1), spun(leaf)), "#5f9f48");
        else if (tone === 3) toys.loose.ball({ kind: "clay", colour: of(["#f0bccb", "#f4d3dc", "#eab0c0"], leaf) }, x, y, 0, 4.4, 3, 0.8);
    }
    let bed = 0;
    for (let clump = 0; clump < 190; clump++) {
        if (clump % 5 === 0) bed = random();
        const [at, out] = [Math.floor(((bed + 0.026 * (random() - 0.5) + 1) % 1) * shore.length), 14 + 26 * random()];
        const [[x, y], [toX, toY], share] = [shore[at], shore[(at + 1) % shore.length], random()];
        const [spotX, spotY] = [x + (toX - x) * share, y + (toY - y) * share];
        const far = Math.hypot(spotX - 960, spotY - 561);
        const [atX, atY] = [spotX + ((spotX - 960) / far) * out, spotY + ((spotY - 561) / far) * out];
        if ((atX > 1780 && atY > 590 && atY < 830) || (atX < 190 && atY > 200 && atY < 280) || (atX > 1690 && atY < 190) || (atX > 1790 && atY > 280 && atY < 430)) continue;
        const kind = clump % 10;
        if (kind < 3) toys.put(reed(clump), spotX + ((spotX - 960) / far) * 6, spotY + ((spotY - 561) / far) * 6, { size: (atY > 900 ? 0.46 : 0.66) + 0.3 * random(), turn: random() * 6, z: 1 });
        else if (kind < 7) toys.put(daffodils(clump), atX, atY, { size: 0.9 + 0.4 * random(), z: 5 });
        else if (kind < 9) toys.put(tuft(), atX, atY, { size: 1.2 + random(), tint: "#76a647", z: 5 });
        else toys.put(rock(clump), spotX, spotY, { size: 0.3 + 0.3 * random(), turn: clump, tint: of(["#a59c8a", "#918d84"], clump / 10), z: -1 });
    }
};

const flies = [["#3d7f93", [[330, 226], [420, 300], [262, 330], [384, 196]]], ["#6f7fb4", [[1636, 236], [1540, 300], [1690, 330], [1600, 190]]], ["#b3593f", [[1536, 896], [1640, 850], [1450, 930], [1560, 790]]], ["#4f8a5c", [[306, 876], [420, 930], [250, 800], [350, 820]]]] as const;

const drawLife = (context: Paint, now: number, since: number): void => {
    drawMill(context, 90, 212, now);
    for (let crumb = 0; crumb < 4; crumb++) {
        const share = (now / 2600 + crumb * 0.06) % 1;
        const [landX, landY] = [134 + 11 * crumb, 540 + ((crumb * 17) % 32)];
        if (share < 0.3) {
            const flown = share / 0.3;
            context.fillStyle = "#e9cf94";
            context.beginPath();
            context.arc(76 + (landX - 76) * flown, 536 + (landY - 536) * flown - Math.sin(flown * Math.PI) * 26, 2.4, 0, whole);
            context.fill();
        } else {
            Object.assign(context, { strokeStyle: alpha("#ffffff", 0.4 * (1 - share)), lineWidth: 1.6 });
            context.beginPath();
            context.ellipse(landX, landY, (share - 0.3) * 24, (share - 0.3) * 17, 0, 0, whole);
            context.stroke();
        }
    }
    for (const [which, [tone, spots]] of flies.entries()) drawDamselfly(context, tone, spots, now + which * 900);
    const mist = 1 - clamp((since - 1500) / 6500, 0, 1);
    if (mist > 0) for (let veil = 0; veil < 12; veil++) {
        context.globalAlpha = 0.42 * mist;
        const wide = 620 + 130 * (veil % 3);
        drawBank(context, "#e6efe6", veil, 160 + ((veil * 613) % 1600) + (1 - mist) * 90, 190 + ((veil * 277) % 740) - (1 - mist) * 46, wide, wide * 0.5);
    }
    context.globalAlpha = 1;
};
const daylight: Partial<Mood> = { tint: [1.05, 1.01, 0.93] };
export const drawPond = (context: Paint, plan: PondPlan, now: number, since: number): boolean => {
    if (!drawToyLayer(context, "duckLine", plan.key, (toys) => layPond(toys, plan), daylight)) return false;
    inWeather(daylight, () => drawLife(context, now, since));
    inMood(level, () => keepToys(context, [...mothers, ...kids], 1, true));
    return true;
};

const level: Partial<Mood> = { lamp: [-0.12, 0.42, 0.9] };
const [mothers, kids] = [motherDuck, duckKid].map((made) => Array.from({ length: duckBeats }, (_, beat): Wanted => made(beat)));
const swum = (context: Paint, poses: readonly Wanted[], beat: number, x: number, y: number, turn: number, size: number): boolean => {
    let isKept = false;
    inMood(level, () => (isKept = keepToys(context, poses, 1, true) && showToy(context, poses[((beat % duckBeats) + duckBeats) % duckBeats], x, y, { turn, size })), true);
    return isKept;
};
export const drawMotherDuck = (context: Paint, { x, y }: Point, angle: number, gone: number): boolean => swum(context, mothers, Math.floor(gone / 26), x, y, angle, 1);
export const drawDuckKid = (context: Paint, x: number, y: number, angle: number, gone: number, size: number): boolean => swum(context, kids, Math.floor(gone / 13), x, y, angle, size);
export const drawNest = (context: Paint, colour: string, { x, y }: Point): boolean => showToy(context, twigNest(colour), x, y);

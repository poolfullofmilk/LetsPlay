import { clamp } from "../../Geometry.ts";
import { evened } from "../../Outline.ts";
import { looks } from "../../Players.ts";
import { disc } from "../../Scenery.ts";
import { alpha, drawGlow, drawLayer, drawStill, pressFor, shownFor } from "../../Theme.ts";
import type { Diorama } from "../Diorama.ts";
import type { Look } from "../Folk.ts";
import { crowd, guest, handOf } from "../Folk.ts";
import type { Sky } from "../Front.ts";
import { Front, Place, showToy, standing } from "../Front.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { pelican } from "../LagoonLand.ts";
import { blowUp, drawBillows, drawJets, drawSteam } from "../Blaze.ts";
import type { Dusk } from "../DuskSky.ts";
import { paintDusk } from "../DuskSky.ts";
import { annex, binoculars, canopy, crawler, draped, drumYoke, fieldCamera, frostTank, gantry, heavyRocket, launchMount, microphone, peering, rocketHall, searchDrum, shardOf, shoreGrass, skyDish, vanSide, waterBulb, windHair, windPalm } from "../LaunchLand.ts";
import type { Water } from "../Mirror.ts";
import { layMirror } from "../Mirror.ts";
import { bush, rock } from "../Models.ts";
import type { Flat, Skin, Vec } from "../Mould.ts";
import { lumps, moved, placed, sized, spun } from "../Mould.ts";
import { coolBox } from "../Outback.ts";
import { car, floodlight, of } from "../Outdoors.ts";
import { fieldstone, luck, whole } from "../Props.ts";
import { woven } from "../SeaLand.ts";
import type { Box, Wanted } from "../Toys.ts";
import { drawToyLayer, hasLayer, inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
export const rocketX = 720;
export const levelOf = (share: number): number => 652 - 410 * clamp(share, 0, 1);
export const tower = { left: 596, right: 648, rungs: [100, 200, 300, 500, 1000] };
export const display = { x: 884, y: 300, width: 392, height: 250 };
export const blastFor = 1400;

const dusk: Sky = { bands: ["#0a0f2e", "#e08347"], haze: "#7d4f6b", reach: 5600, mood: { lamp: [-0.6, 0.36, 0.71], tint: [0.9, 0.66, 0.68], dome: [0.3, 0.28, 0.46], front: 1.4, contrast: 1.08, richness: 1.1 } };
const coast = new Front({ foot: 750, horizon: 660, sky: dusk, seed: 12 });
const shoreOf = (px: number): number => 787 + 5 * Math.sin(px / 171 + 1) + 3 * Math.sin(px / 63 + 2);
const bankRow = (px: number): number => (px < 960 ? 874 + 230 * smooth(400, 790, px) + 7 * Math.sin(px / 74) : 868 + 240 * smooth(610, 260, px - 960) + 7 * Math.sin(px / 81 + 2));

const evening: Dusk = {
    bands: [[0, "#070a24"], [0.2, "#12153f"], [0.42, "#30255e"], [0.6, "#643a6c"], [0.76, "#a04e69"], [0.89, "#d06f58"], [1, "#eda057"]],
    end: 662,
    glow: [290, 676, 430],
    shade: "#1a1344",
    banks: [[300, 560, 300, 17], [40, 604, 260, 13], [560, 612, 210, 9], [820, 578, 180, 8], [250, 484, 200, 9], [1180, 600, 240, 9], [1560, 440, 270, 12], [1400, 520, 190, 8], [620, 500, 120, 5], [1840, 560, 230, 11], [90, 420, 150, 7]],
    bodies: ["#43306a", "#74406c", "#a3535f"],
    rims: ["#c9677a", "#f08d5c", "#ffc873"],
    moon: [404, 322, 17],
    star: [1376, 214],
    clear: [960, 112],
};

const framed = (left: number, top: number, wide: number, high: number, round: number): Flat[] => [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([wayX, wayY, corner]) => Array.from({ length: 8 }, (_, step): Flat => {
    const turn = ((corner + step / 7) * Math.PI) / 2;
    return [left + wide / 2 + wayX * (wide / 2 - round) + Math.cos(turn) * round, top + high / 2 + wayY * (high / 2 - round) + Math.sin(turn) * round];
}));
const rim = evened(framed(display.x - 8, display.y - 8, display.width + 16, display.height + 16, 18), 1);
export const bulbSpots = Array.from({ length: 44 }, (_, bulb) => rim[Math.round((bulb / 44) * rim.length)]);
const steel: Skin = { kind: "metal", colour: "#6f7388" };
const layDisplay = (place: Place): void => {
    const { loose } = place.toys;
    const { x, y, width, height } = display;
    place.flat(() => {
        for (const post of [x + 60, x + width - 60]) {
            loose.box(steel, post, 650, 4, 16, 190, 14, 4);
            loose.box({ kind: "stone", colour: "#8d8590" }, post, 730, -6, 42, 24, 32, 5);
            loose.tube(steel, [[post, 660, 8], [post + (post > 1080 ? -46 : 46), 568, 8]], 4, 8);
        }
        loose.box(steel, 1080, 604, 5, 262, 9, 9, 3);
        loose.slab({ kind: "enamel", colour: "#4a4f6d" }, [framed(x - 16, y - 16, width + 32, height + 32, 26)], -14, 36, 6);
        loose.slab({ kind: "clay", colour: "#101428" }, [framed(x, y, width, height, 16)], 20, 3.4, 1.4);
        for (const [atX, atY] of bulbSpots) loose.ball({ kind: "clay", colour: "#23263c" }, atX, atY, 21, 7, 7, 3);
        for (const [atX, tilt] of [[930, 0.2], [1080, 0], [1230, -0.2]]) {
            loose.tube(steel, [[atX, 286, 4], [atX, 268, 8], [atX + tilt * 20, 262, 26]], 2.4, 7);
            loose.ball({ kind: "enamel", colour: "#4a4f6d" }, atX + tilt * 20, 264, 28, 9, 6, 6);
            loose.ball({ kind: "glow", colour: "#ffe2ad", glow: 0.6 }, atX + tilt * 20, 268.5, 28, 7, 3, 4.4);
        }
    }, 22);
};

const [grass, worn, sand, wet] = ["#2f4c4c", "#56604f", "#a07a6a", "#5c4555"].map(colourOf);
const layIsland = (place: Place): void => {
    const { toys } = place;
    const { loose } = toys;
    toys.top = 700;
    place.water(["#f0a45e", "#c26a5c", "#7c4a6c", "#46386a"], 651.4, { end: 740, mirror: [[290, 300, 60, "#ffcf86", 0.7]] });
    place.range([[1084, 668], [1140, 655], [1240, 640], [1380, 628], [1520, 634], [1680, 612], [1830, 622], [2080, 600]], 2700, { colour: "#33304f", kind: "foliage", rough: 0.5, soft: 14, deep: 240 });
    place.range([[-160, 636], [-40, 634], [70, 645], [150, 654], [196, 666]], 3200, { colour: "#5a3650", kind: "foliage", rough: 0.4, deep: 240 });
    place.hill("#6a4055", 470, 645, 96, 3300, "foliage");
    const packed = (tone: Vec) => `rgb(${tone.map((part) => Math.round(part * 51) * 5).join(", ")})`;
    place.ground({ kind: "grass", colour: "#3d5a52" }, { edge: shoreOf, back: (px) => 692 + 4 * Math.sin(px / 130), lip: 13, rough: 0.12, toneAt: (x, away) => {
        const patch = lumps(x / 130, away / 160, 3) + 0.4 * lumps(x / 40, away / 50, 8);
        const inland = away + 459;
        return packed(blend(blend(wet, sand, smooth(4, 50, inland)), blend(grass, worn, smooth(-0.1, 0.34, patch)), smooth(60, 170, inland + 90 * patch)));
    } });
    for (const row of [745, 757]) place.strip({ kind: "stone", colour: row > 750 ? "#9a8583" : "#8c7a7e" }, [[-60, row - 8, 11], [240, row - 4, 11], [540, row, 12], [900, row + 1, 12], [1240, row, 12], [1560, row - 8, 11], [1990, row - 16, 10]], 2.4);

    const palms = [[0, -14, 704, 1.16], [2, 124, 700, 0.9], [1, 336, 701, 1.12], [3, 480, 706, 0.8], [2, 1322, 712, 0.96], [0, 1382, 704, 0.86], [3, 1486, 710, 1], [1, 1912, 714, 1.3], [3, 892, 706, 0.6], [1, 1262, 704, 0.62]] as const;
    for (const [variant, px, row, size] of palms) place.put(windPalm(variant), px, row, { size, tint: of(["#3f7a5c", "#4c8660", "#35705c"], px), turn: 0.3 * (luck(variant, px) - 0.5) });
    place.strew([bush, (look) => bush((look + 1) % 4)], 46, [-20, 700, 1940, 716], { size: [0.5, 1.05], tints: ["#33645a", "#447657", "#2c5a58"], apart: 40, z: -1, skip: (px) => px > 1540 && px < 1880 });
    place.put(waterBulb(), 70, 712, { size: 1.06 });
    place.put(frostTank(2), 168, 716, { size: 1.1, turn: 0.2 });
    place.put(frostTank(0), 282, 724, { size: 1.02 });
    place.put(frostTank(1), 402, 718, { size: 0.94 });
    place.put(annex(), 1896, 712, { size: 1 });
    place.put(rocketHall(), 1702, 722, { size: 1 });
    place.put(crawler(), 1404, 757, { size: 0.86, turn: 0.02 });

    const { high, eye } = coast;
    toys.copy(launchMount(), moved(rocketX, 0, high - 698 + eye));
    loose.within(moved(622, -32, 12), () => {
        const levels = tower.rungs.map((amount) => high - levelOf(Math.log10(amount / 100)) + eye - 12);
        gantry(loose, high - 206 + eye - 12, levels);
    });
    place.flat(() => {
        for (const amount of tower.rungs) {
            const row = levelOf(Math.log10(amount / 100));
            loose.slab({ kind: "metal", colour: "#7d8094" }, [framed(492, row - 19, 90, 38, 11)], 0, 5, 2);
            loose.slab({ kind: "clay", colour: "#171b34" }, [framed(494.6, row - 16.4, 84.8, 32.8, 8.4)], 4, 2.6, 1);
        }
    }, 2);
    layDisplay(place);
    place.put(drumYoke(), 474, 734, { size: 1.1 });
    place.put(drumYoke(), 858, 742, { size: 1.1 });

    const bunker = place.at(1080, 718);
    loose.within(placed(moved(bunker.x, bunker.y, bunker.z), sized(bunker.grown)), () => {
        loose.box({ kind: "stone", colour: "#6c6a80" }, 0, 0, -6, 210, 80, 48, 9);
        loose.box({ kind: "stone", colour: "#85819a" }, 0, 0, 40, 224, 92, 9, 4);
        for (let pane = 0; pane < 7; pane++) loose.box(pane === 4 ? { kind: "glass", colour: "#3d4a66" } : { kind: "glow", colour: "#ffd08a", glow: 0.3 }, -78 + pane * 26, 40.4, 14, 21, 2, 17, 2);
        loose.post(steel, 58, 0, 46, 5, 26, 1.4);
    });
    for (let post = 0; post < 9; post++) {
        const px = 210 + post * 178 + 30 * luck(post, 5);
        if (Math.abs(px - 720) < 150) continue;
        const { x, y, z } = place.at(px, 771);
        loose.post(steel, x, y, z - 2, 1.6, 11, 0.6);
        loose.ball({ kind: "glow", colour: "#bfe6ff", glow: 0.6 }, x, y, z + 11, 3, 3, 3);
    }
    const men = [[1650, 728, 0.4], [1688, 730, -0.6], [1758, 726, 0.9], [1300, 764, -1.2], [1540, 760, 1.3], [560, 760, -0.8]] as const;
    crowd(toys, men.map(([px, row, turn]) => { const { x, y, z } = place.at(px, row); return [x, y, z, turn] as const; }), { seed: 5, size: 0.56, heads: ["hard"], hats: ["#d9a13c", "#e4ddd2"], shirts: ["#c9702f", "#5f7f95"], arms: ["rest", "hips", "wave"] });
    place.strew([fieldstone, (look) => rock(look % 4)], 34, [-20, 770, 1940, 784], { size: [0.3, 0.9], tints: ["#7a6270", "#8d7078", "#5f4c62"], apart: 40, z: -2 });

    const shine = (px: number, row: number, away: number, reach: number, tone: string, strength: number) => { const { x, y, z } = place.on(px, row, away); toys.light([x, y, z], reach, tone, strength); };
    for (const px of [606, 834]) shine(px, 676, -110, 190, "#ffe6c0", 1.5);
    shine(1702, 664, 120, 270, "#ffc070", 2.2);
    shine(1702, 716, 40, 170, "#ffb45c", 1.3);
    shine(1080, 600, -60, 240, "#ffb648", 1.5);
    shine(1080, 706, 250, 150, "#ffc47a", 1);
    shine(1488, 672, -400, 130, "#ffc47a", 1.2);
    shine(300, 640, 60, 200, "#ffd9b0", 1.1);
    shine(420, 660, 40, 160, "#ffd9b0", 0.9);
    for (const row of [652, 456, 242]) shine(560, row - 40, -60, 170, "#ffd3a0", 0.9);
};

const bankAt = (x: number, y: number): number => {
    const reach = 2600 - y;
    const row = coast.eye + (2600 * coast.high) / reach;
    const px = 960 + ((x - 960) * 2600) / reach;
    const inland = row - bankRow(px);
    return inland <= 0 ? 0 : 12 * (1 - Math.exp(-inland / 13)) + 7 * smooth(10, 110, inland) * (lumps(px / 130, row / 50, 2) + 0.5);
};
const [dry, damp, blown] = ["#b58c72", "#64485a", "#8f6a62"].map(colourOf);
const layBanks = (place: Place): void => {
    const { toys } = place;
    toys.top = 260;
    toys.rises.push(bankAt);
    for (const [from, to] of [[-90, 800], [1200, 2010]]) woven(toys.loose, { kind: "sand", colour: "#ffffff" }, Array.from({ length: 26 }, (_, line) => Array.from({ length: 76 }, (_, column): Vec => {
        const px = from + ((to - from) * column) / 75;
        const row = Math.min(1160, bankRow(px) - 2 + 292 * (line / 25) ** 1.7);
        const { x, y } = place.on(px, row, coast.reachOf(row) - 2600);
        return [x, y, line ? bankAt(x, y) : -14];
    })), ([x, y]) => {
        const reach = 2600 - y;
        const [px, row] = [960 + ((x - 960) * 2600) / reach, coast.eye + (2600 * coast.high) / reach];
        return blend(blend(damp, dry, smooth(3, 30, row - bankRow(px) + 9 * lumps(px / 30, row / 12, 5))), blown, smooth(0.02, 0.32, lumps(px / 110, row / 34, 6)));
    }, false);
    const bed = (from: number, to: number, count: number, seed: number) => {
        for (let tuft = 0; tuft < count; tuft++) {
            const px = from + (to - from) * luck(seed, tuft * 1.7);
            const row = bankRow(px) + 6 + 26 * luck(tuft, seed + 2) ** 2;
            if (row < 1060) place.put(shoreGrass(tuft), px, row, { size: 1.1 + 1.1 * luck(tuft, seed + 5), tint: of(["#6d8a58", "#57795a", "#8a8a5a"], tuft), z: -1 });
        }
    };
    bed(-10, 560, 30, 4);
    bed(1390, 1930, 28, 9);
    for (const [variant, px, row, size, tint] of [[1, 590, 958, 1.5, "#6d5868"], [0, 640, 992, 1, "#7f6672"], [3, 1330, 976, 1.7, "#6d5868"], [2, 1382, 938, 1, "#7f6672"], [4, 236, 1012, 1.2, "#8a7078"], [5, 1894, 1010, 1.6, "#7a6270"]] as const) place.put(fieldstone(variant), px, row, { size, tint, turn: variant, z: -3 });
    place.put(coolBox(), 492, 1000, { size: 0.82, turn: 0.4 });
};

const lagoon: Water = { shoreOf, squeeze: 2.3, tones: ["#8f5163", "#573a68", "#2b2553", "#151640"], shown: [0.84, 0.5], glint: "#ffb98c", rim: "#ffd6a8", seed: 6 };
const mirrorRow = (row: number): number => shoreOf(rocketX) + (shoreOf(rocketX) - row) / lagoon.squeeze;
const lamps = [[606, 690, 60], [834, 690, 60], [1702, 660, 170], [1632, 574, 40], [1702, 574, 40], [1772, 574, 40], [1486, 672, 40], [930, 268, 40], [1080, 268, 40], [1230, 268, 40], [70, 398, 22], [1852, 560, 22]] as const;
const feet = [[122, 950, 142, 17], [54, 955, 34, 8], [184, 957, 34, 8], [197, 960, 24, 7], [358, 982, 142, 18], [296, 989, 34, 8], [428, 987, 34, 8], [1745, 972, 142, 17], [1682, 977, 34, 8], [1816, 975, 34, 8], [1624, 981, 26, 6], [1412, 1000, 28, 7], [1466, 1002, 44, 9], [1563, 990, 28, 7]] as const;
const drawScene = (context: Paint): boolean => {
    const [back, front] = ["cashOut place", "cashOut banks"];
    const lay = (own: Paint) => coast.layer(own, back, "", layIsland);
    const wade = (own: Paint) => drawToyLayer(own, front, "", (toys) => layBanks(new Place(toys, coast)), coast.mood, { ...coast.view, view: { ...coast.view.view, focus: coast.reachOf(975) } });
    if (!hasLayer(context, back, "") || !hasLayer(context, front, "")) return lay(context) && wade(context);
    drawLayer(context, "cashOut coast", "", (own) => {
        paintDusk(own, evening);
        lay(own);
        own.save();
        own.globalCompositeOperation = "lighter";
        for (const [px, row, reach] of lamps) { own.globalAlpha = 0.42; drawGlow(own, px, row, reach, row < 420 && reach < 30 ? "#ff6a4c" : "#ffa850"); }
        own.restore();
        layMirror(own, lagoon);
        wade(own);
        for (const [px, row, wide, high] of feet) {
            own.save();
            own.translate(px, row);
            own.scale(1, high / wide);
            const dark = own.createRadialGradient(0, 0, 0, 0, 0, wide);
            for (const [at, shown] of [[0, 0.62], [0.55, 0.4], [1, 0]]) dark.addColorStop(at, alpha("#24101f", shown));
            own.fillStyle = dark;
            own.fillRect(-wide, -wide, wide * 2, wide * 2);
            own.restore();
        }
        own.strokeStyle = lagoon.rim!;
        own.lineCap = own.lineJoin = "round";
        for (const [from, to] of [[-10, 700], [1270, 1930]]) for (let px = from, run = 0; px < to; run++) {
            const long = 20 + 64 * luck(run, from + 3);
            own.globalAlpha = 0.14 + 0.36 * luck(run, 7);
            own.lineWidth = 1 + 1.6 * luck(run, 9);
            own.beginPath();
            for (let along = px; along < Math.min(to, px + long); along += 6) own.lineTo(along, bankRow(along) - 5 + 1.6 * Math.sin(along / 11));
            own.stroke();
            px += long + 6 + 20 * luck(run, 5);
        }
        own.globalAlpha = 1;
    }, null);
    return true;
};

const tip = 0.15;
const scene = (key: string, box: Box, build: (toys: Diorama) => void, lean = tip): Wanted => ({ key: `launch ${key}`, box, floats: true, build: standing(build, lean) });
const rocket = scene("rocket", [96, 180, 36, 0], (toys) => toys.put(heavyRocket(), 0, 0), 0);
const bright = { lamp: [-0.55, 0.4, 0.73], tint: [1.04, 0.92, 0.88], dome: [0.42, 0.38, 0.5], front: 1.6, exposure: 1.06 } as const;
const drum = scene("searchlight", [56, 56, 0, 0], (toys) => toys.put(searchDrum(), 0, 0), 0.5);
const radar = scene("radar", [84, 44, 14, 0], (toys) => {
    toys.loose.sheet({ kind: "enamel", colour: "#8f94ab" }, 17, 7, (across, down) => [(across - 0.5) * 74, 9 * (across * 2 - 1) ** 2 + 5 * (down * 2 - 1) ** 2, 4 + (down - 0.5) * 24 * (1 - 0.7 * (across * 2 - 1) ** 4) + 12]);
    toys.loose.tube(steel, [[0, 0, 2], [0, 12, 14], [0, 22, 16]], 1.6, 6);
}, 0);
const canopies = looks.map(({ colour }): Wanted => scene(`canopy ${colour}`, [56, 40, 8, 0], (toys) => toys.put(canopy(colour), 0, 0), -0.1));
const shards = [0, 1, 2, 3].map((kind) => scene(`shard ${kind}`, [64, 64, 0, 0], (toys) => toys.put(shardOf(kind), 0, 0), 0.2));

const [dad, girl, boy, mum]: Look[] = [
    { build: 2, legs: "floor", shirt: "#7a95ab", head: "short", hair: "#4a3229", up: 0.34, skin: "#ecb98f" },
    { build: 0, legs: "floor", shirt: "#d9a45c", head: "pigtails", hair: "#a55f3d", arms: "reach", up: 0.4 },
    { build: 0, legs: "sit", shirt: "#8a9e80", head: "cap", hat: "#b5573f", up: 0.36, skin: "#a0673f" },
    { build: 1, legs: "stand", shirt: "#a68aa0", head: "ponytail", hair: "#33292b", up: 0.34, skin: "#a0673f", wears: "dress" },
];
const spotted = (toys: Diorama, look: Look, x: number, y: number, z: number, turn: number, size = 2): void => {
    guest(toys, peering(look), x, y, { size, turn, z, cell: 1.6 });
    toys.put(binoculars(look), x, y, { size, turn, z });
};
const cheering = (look: Look): Look => {
    const glad: Look = { ...look, arms: "cheer" };
    const [x, y, z] = handOf(glad, 1);
    return { ...glad, hands: [[[x + 1, y, z - 6.2], [x + 2.6, y, z + 2.6]], [[x + 1.4, y, z - 5.4], [x + 1.6, y, z + 4.4]]] };
};
const families = [0, 1].flatMap((cheers) => {
    const shown = (look: Look): Look => (cheers ? cheering(look) : look);
    return [
        scene(`family ${cheers}`, [300, 270, 104, 0], (toys) => {
            toys.put(car(0), 0, 0, { size: 1.95, tint: "#c2a06f", turn: -0.1 });
            toys.loose.within(moved(-28, 0, 101), () => draped(toys.loose, [0, 0, 0], 92, 88, ["#b5503f", "#ead9bd"]));
            if (cheers) guest(toys, shown(dad), -48, 4, { size: 2, turn: -2.2, z: 103, cell: 1.6 });
            else spotted(toys, dad, -48, 4, 103, -1.8);
            guest(toys, shown(girl), -2, -2, { size: 2, turn: -2.5, z: 103, cell: 1.6 });
        }),
        scene(`estate ${cheers}`, [300, 270, 104, 0], (toys) => {
            toys.put(car(1), 0, 0, { size: 1.9, tint: "#5b8790", turn: 0.12 });
            guest(toys, shown(boy), -56, 4, { size: 2, turn: -2, z: 126, cell: 1.6 });
            if (cheers) guest(toys, shown(mum), 74, 54, { size: 2.05, turn: -2.5, z: 0, cell: 1.6 });
            else spotted(toys, mum, 70, 56, 0, -1.7, 2.05);
        }),
    ];
});
const anchorwoman: Look = { build: 1, shirt: "#cb5a45", trousers: "#33364a", head: "bald", skin: "#f7d0ae", up: 0.05, hands: [[[11.6, -1, 25.4], [20, -3.4, 32.6]], [[9.8, 4, 19.4], [6, 9.4, 23.4]]] };
const filming: Look = { build: 2, shirt: "#5d6b83", trousers: "#4a4350", head: "cap", hat: "#33364a", arms: "carry", up: 0.1, skin: "#cf9364", beard: "full" };
const reporter = scene("reporter", [130, 160, 62, 0], (toys) => {
    guest(toys, anchorwoman, 0, 0, { size: 2.1, turn: 0.42, z: 0, cell: 1.4 });
    toys.put(windHair(anchorwoman), 0, 0, { size: 2.1, turn: 0.42, z: 0 });
    toys.put(microphone(anchorwoman), 0, 0, { size: 2.1, turn: 0.42, z: 0 });
    toys.light([-50, 90, 110], 170, "#ffe6c4", 1.7);
});
const crew = scene("crew", [170, 160, 60, 0], (toys) => {
    guest(toys, filming, -30, -6, { size: 2.1, turn: -1.5, z: 0, cell: 1.6 });
    toys.put(fieldCamera(), 26, 4, { size: 2.1, turn: 0.1 });
});
const van = scene("van", [300, 330, 128, 0], (toys) => {
    toys.put(car(2, true), 0, 0, { size: 2, tint: "#d8cfc4", other: "#cb5a45", turn: Math.PI - 0.12 });
    toys.loose.within(placed(spun(-0.12), sized(2)), () => vanSide(toys.loose));
    skyDish(toys.loose, 34, -4, 131, 78);
    toys.put(floodlight(), -118, 60, { size: 0.86, turn: 0.4 });
    toys.light([-96, 90, 96], 170, "#ffe6c4", 1.2);
});
const swayed = [0, 1, 2, 3].map((beat) => scene(`palm ${beat}`, [450, 590, 235, 80], (toys) => toys.put(windPalm(0, beat - 1.5), 0, 0, { size: 2.3, tint: "#3a7058" }), 0.06));
const waiting = scene("pelican", [150, 170, 50, 0], (toys) => toys.put(pelican(0), 0, 0, { size: 1.3, turn: -0.5 }), 0.12);
const kept = [...families, reporter, crew, van, ...swayed, waiting, drum, radar];

const hairline = -84;
const drawLife = (context: Paint, now: number, cheers: boolean): void => {
    context.save();
    context.globalAlpha = 0.42;
    context.translate(638 + Math.sin(now / 700), 962);
    context.scale(1, -0.62);
    showToy(context, waiting, 0, 0);
    context.restore();
    showToy(context, waiting, 638, 958);
    context.fillStyle = alpha("#ffd3a6", 0.3);
    context.beginPath();
    for (let glint = 0; glint < 9; glint++) {
        const beat = Math.sin(now / 1100 + glint * 2.3);
        if (beat < 0.05) continue;
        const [x, y, long] = [700 + ((glint * 167) % 600), 806 + ((glint * 71) % 190), 34 * beat];
        context.moveTo(x + long, y);
        context.ellipse(x, y, long, 1.3 * Math.min(1, beat * 2), 0, 0, whole);
    }
    context.fill();
    const turned = clamp(shownFor("launch families", String(cheers), now) / 260, 0, 1);
    const glad = cheers ? turned : 1 - turned;
    for (const [family, x, y, pace] of [[1, 122, 952, 160], [0, 356, 984, 150]]) for (const [pose, share] of [[0, 1 - glad], [2, glad]]) {
        context.globalAlpha = Math.min(1, 2 * share);
        if (share > 0) showToy(context, families[family + pose], x, y - glad * 1.5 * Math.abs(Math.sin(now / pace + 1 - family)));
    }
    context.globalAlpha = 1;
    const beat = Math.sin(now / 1100) + 0.4 * Math.sin(now / 470);
    const [bend, pose] = [1.5 + 1.1 * beat, clamp(Math.round(1.5 + 1.1 * beat), 0, 3)];
    context.save();
    context.transform(1, 0, 0.0124 * (pose - bend), 1, 1806, 938);
    showToy(context, swayed[pose], 0, 0, { turn: 0.008 * beat });
    context.restore();
    showToy(context, van, 1742, 974);
    showToy(context, crew, 1440, 1002);
    const gust = 0.06 * Math.sin(now / 150) + 0.04 * Math.sin(now / 87);
    for (const [from, to, bent] of [[-170, hairline, gust], [hairline - 1, 30, 0]]) {
        context.save();
        context.translate(1562, 990);
        context.beginPath();
        context.rect(-90, from, 180, to - from);
        context.clip();
        context.transform(1, 0, bent, 1, -bent * hairline, 0);
        showToy(context, reporter, 0, 0);
        context.restore();
    }
};
const paintBeam = (still: Paint): void => {
    still.filter = `blur(${9 * still.getTransform().a}px)`;
    for (const [near, far, shown] of [[13, 78, 0.6], [6, 42, 0.5]]) {
        const fade = still.createLinearGradient(0, 330, 0, -330);
        for (const [at, share] of [[0, 1], [0.4, 0.55], [1, 0]]) fade.addColorStop(at, alpha("#ffe9cf", shown * share));
        still.fillStyle = fade;
        still.beginPath();
        for (const [px, row] of [[-near, 330], [near, 330], [far, -330], [-far, -330]]) still.lineTo(px, row);
        still.fill();
    }
    still.filter = "none";
};
export const drawBulbsLit = (context: Paint, colour: string, step: number): void => {
    const [middleX, middleY] = [display.x + display.width / 2, display.y + display.height / 2];
    drawStill(context, `halo launch bulbs ${colour} ${step}`, [middleX, middleY, display.width + 60, display.height + 60], (still) => {
        for (const [bulb, [x, y]] of bulbSpots.entries()) {
            if ((bulb + step) % 4) continue;
            const [atX, atY] = [960 + (x - 960) * 1.0081 - middleX, coast.eye + (y - coast.eye) * 1.0081 - middleY];
            drawGlow(still, atX, atY, 17, colour);
            disc(still, alpha(colour, 0.95), atX, atY, 5.4);
            disc(still, alpha("#ffffff", 0.45), atX - 1.2, atY - 1.6, 1.7);
        }
    }, 1);
};
const drawBeams = (context: Paint, now: number): void => {
    for (const [x, y, side] of [[474, 716, 1], [858, 724, -1]]) {
        const lean = side * (0.3 + 0.06 * Math.sin(now / 2300 + x));
        context.save();
        context.globalAlpha = 0.27;
        context.translate(x, y);
        context.rotate(lean);
        drawStill(context, "halo launch beam", [0, -330, 230, 720], paintBeam, 0.5);
        context.restore();
        drawGlow(context, x, y, 40, "#ffe0b0");
        showToy(context, drum, x, y, { turn: lean });
    }
    context.save();
    const turn = Math.cos(now / 1500);
    context.translate(1138, 650);
    context.scale(0.16 + 0.84 * Math.abs(turn), 1);
    showToy(context, radar, 0, 0);
    context.restore();
    const blink = Math.max(0, Math.sin(now / 420)) ** 2;
    if (blink < 0.01) return;
    context.globalAlpha = blink;
    for (const [x, y, tone] of [[622, 168, "#ff5a40"], [1302, 667, "#ffab3a"], [1500, 646, "#ffab3a"]] as const) drawGlow(context, x, y, 26, tone);
    context.globalAlpha = 1;
};
export const drawCoast = (context: Paint, now: number, cheers: boolean, shine: string): boolean => {
    if (!drawScene(context)) return false;
    context.save();
    context.globalCompositeOperation = "lighter";
    context.globalAlpha = 0.3 + 0.03 * Math.sin(now / 700);
    context.translate(display.x + display.width / 2, mirrorRow(display.y + display.height * 0.42));
    context.scale(1, 0.4);
    drawGlow(context, 0, 0, 150, shine);
    context.restore();
    inMood(coast.mood, () => {
        keepToys(context, kept, 1, true);
        drawBeams(context, now);
        drawLife(context, now, cheers);
    });
    inMood(bright, () => keepToys(context, [rocket, ...canopies, ...shards], 1, true));
    return true;
};

const jets = [[0, 19, 1], [-30.4, 8.6, 0.7], [30.4, 8.6, 0.7]] as const;
const drawTwin = (context: Paint, x: number, y: number, now: number): void => {
    context.save();
    context.globalAlpha = 0.5;
    context.translate(x + 1.6 * Math.sin(now / 420), mirrorRow(y));
    context.scale(1, -1 / lagoon.squeeze);
    inMood(bright, () => showToy(context, rocket, 0, 0));
    context.restore();
};
export const drawFlight = (context: Paint, x: number, y: number, burn: number, now: number): void => {
    drawTwin(context, x, y, now);
    if (burn > 0) {
        context.save();
        context.globalCompositeOperation = "lighter";
        context.globalAlpha = 0.8 * Math.min(1, burn * 8);
        drawGlow(context, x, y + 76, 140 + 150 * burn, "#ff7a2c");
        context.translate(x, Math.max(mirrorRow(y + 90), 800));
        context.scale(1, 1.7);
        drawGlow(context, 0, 0, 54 + 30 * burn, "#ff9440");
        context.restore();
        context.save();
        context.beginPath();
        context.rect(0, 0, 1920, 699);
        context.clip();
        context.globalAlpha = Math.min(1, burn * 8);
        drawJets(context, x, y + 44, jets, (52 * Math.min(1, burn * 8) + 100 * burn) * (1 + 0.1 * Math.sin(now / 31) + 0.06 * Math.sin(now / 17)), 699);
        context.restore();
    }
    inMood(bright, () => showToy(context, rocket, x, y));
};
export const drawRising = (context: Paint, risen: number, now: number): void => {
    const y = levelOf(0) + 170 * (1 - risen);
    for (const top of [mirrorRow(699), 0]) {
        context.save();
        context.beginPath();
        context.rect(0, top, 1920, top || 699);
        context.clip();
        if (top) drawTwin(context, rocketX, y, now);
        else inMood(bright, () => showToy(context, rocket, rocketX, y));
        context.restore();
    }
};
export const drawPlume = (context: Paint, flown: number, now: number, strength: number, puffs: readonly (readonly [passed: number, row: number])[]): void => {
    if (flown <= 0 || strength <= 0) return;
    for (const [puff, [passed, row]] of puffs.entries()) {
        const age = flown - passed;
        if (age <= 0) break;
        context.globalAlpha = Math.min(1, strength * 2.4) * Math.min(1, age / 160);
        drawSteam(context, 1 - smooth(300, 700, age), puff, rocketX + Math.sin(now / 900 + passed) * Math.min(7, age / 300), Math.min(702, row + 78), { size: (0.25 + 0.14 * smooth(0, 2400, age)) * (1 - 0.66 * smooth(2400, 8200, age)) * (0.35 + 0.65 * strength), turn: 0.7 * Math.sin(passed) });
    }
    drawBillows(context, rocketX, 724, flown, now, strength);
    context.globalAlpha = 1;
};
export const drawCanopy = (context: Paint, colour: string, x: number, y: number, open: number, lean: number): void => {
    context.save();
    context.translate(x + lean, y);
    context.scale(0.78 * (0.3 + 0.7 * open), 0.78 * (0.4 + 0.6 * open));
    inMood(bright, () => showToy(context, canopies[looks.findIndex((look) => look.colour === colour)], 0, 0, { turn: lean * 0.03 }));
    context.restore();
};
export const drawBurst = (context: Paint, y: number, age: number): void => {
    const share = age / blastFor;
    if (share < 0 || share >= 1) return;
    context.save();
    context.globalCompositeOperation = "lighter";
    context.globalAlpha = 1 - share;
    context.translate(rocketX, mirrorRow(y));
    context.scale(1, 0.6);
    drawGlow(context, 0, 0, 300, "#ff7a34");
    context.restore();
    context.globalAlpha = Math.max(0, 1 - age / pressFor);
    inMood(bright, () => showToy(context, rocket, rocketX, y));
    context.globalAlpha = 1;
    blowUp(context, rocketX, y, share, shards, bright);
};

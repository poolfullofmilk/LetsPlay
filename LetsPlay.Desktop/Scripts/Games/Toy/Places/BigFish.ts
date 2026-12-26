import { clamp } from "../../Geometry.ts";
import { beam } from "../../Scenery.ts";
import { fish } from "../Beasts.ts";
import { cannon } from "../CourtLand.ts";
import type { Place, Sky } from "../Front.ts";
import { flatToy, Front, toned } from "../Front.ts";
import { vase } from "../Indoors.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import { crystal, rock } from "../Models.ts";
import type { Frame, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun, still } from "../Mould.ts";
import { cargo, coil, pot } from "../Obstacles.ts";
import { car, column } from "../Outdoors.ts";
import { brass, iron, luck } from "../Props.ts";
import { barnacled, drawLegs, galleon, hullFromBelow, legToys, marbled, marbleHead, shipWheel, smoker, temple, torn, tyre } from "../SeaFinds.ts";
import type { Guest } from "../SeaFolk.ts";
import { crumbToys, drawBubble, drawCrumbToy, drawFryToy, drawGuest, drawJellyToy, drawTuft, drawWeed, fryToys, jellyToys, puffer, roundFish, roundSize, shark, tuftToys, weedToys, whale } from "../SeaFolk.ts";
import type { Block, Sun, Tone } from "../SeaLand.ts";
import { anemone, behind, beside, clam, cliff, coralHead, corals, crested, dressed, faded, glints, hollow, kelp, lid, limb, loaf, mixOf, mussels, netted, pillar, plates, reefRock, reefTints, reefTips, seaFan, seaGrass, shine, swim, swimToys, tubeWorms } from "../SeaLand.ts";
import { bottle, starfish } from "../Seaside.ts";
import { anchor, chest } from "../Shores.ts";
import { drawPlume } from "../Smoke.ts";
import { keepToys, type Wanted } from "../Toys.ts";
import { bicycle } from "../Wheels.ts";
import { crystals } from "../WinterLand.ts";

type Paint = CanvasRenderingContext2D;
interface Sea {
    water: string;
    mirrored: boolean;
    solids: readonly Block[];
    den: Block;
}
interface Water {
    sky: Sky;
    sun: Sun;
    ray: readonly [colour: string, strength: number];
    land: (place: Place, sun: Sun) => void;
    spire: (place: Place, solid: Block, index: number) => void;
    den: (place: Place, den: Block, roof: Block) => void;
    guest: Guest;
    tall?: number;
    grass: string;
    weeds?: readonly (readonly [px: number, high: number])[];
}

const foot = 1006;
const coldTints = ["#f08a5d", "#f3c64f", "#e8637a", "#e9e2c8", "#a7cf8a"];

const icy = (tones: readonly string[]): Tone => (x, row, noise) => blend(blend(colourOf(tones[0]), colourOf(tones[1]), clamp(0.5 + noise * 1.1, 0, 1)), colourOf(tones[2]), 0.7 * smooth(0.12, 0.3, lumps(x / 60, row / 90, 7)));
const packIce = (x: number, away: number): number => {
    const crack = Math.min(Math.abs(lumps(x / 330, away / 260, 11)), Math.abs(lumps(x / 210 + 5, away / 170, 17)) * 1.3);
    return lumps(x / 140, away / 110, 3) * 0.7 + 0.8 * smooth(0.07, 0.01, crack) - 0.3;
};
const holes: readonly Vec[] = [[430, 210, 120], [1420, 620, 210], [930, 1500, 260], [140, 1500, 220]];
const holeAt = (x: number, away: number): number => Math.max(...holes.map(([atX, atAway, reach]) => smooth(1.05, 0.86, Math.hypot(x - atX, (away - atAway) * 1.1) / reach + 0.12 * lumps(x / 40, away / 40, 9))));
const deckTo = 1050;
const smokers = [[210, 480, 74, 900], [1560, 430, 84, 1100], [1010, 560, 60, 1700], [600, 590, 54, 1500], [1790, 560, 90, 500]] as const;

const waters: { [water: string]: Water } = {
    reef: {
        guest: "turtle",
        sky: { bands: ["#b4f1ea", "#5fd0dd", "#2d9fcc", "#2f8fc0"], haze: "#58b3da", reach: 2300, sun: ["#fff8d8", "#eafff0", 0.85], mood: { lamp: [-0.34, 0.42, 0.84], tint: [0.98, 1.02, 0.96], dome: [0.44, 0.52, 0.58], front: 1.4, exposure: 1.3 } },
        sun: [1060, -150, 74],
        ray: ["#f2fff0", 0.2],
        grass: "#7fb85a",
        land: (place, sun) => {
            lid(place, -46, sun, (x, away, dent) => blend(colourOf("#7fe0e6"), colourOf("#fbfff0"), clamp(netted(x / 170, away / 120, 2) * 0.9 + dent * 0.5, 0, 1)));
            crested(place, [[-200, 470], [40, 400], [230, 520], [420, 600], [700, 575], [930, 650], [1190, 640], [1400, 545], [1640, 480], [1850, 380], [2100, 460]], 2900, "#b79fc4", [corals[0], corals[3], seaFan, corals[2]], { count: 27, size: [1.7, 3.3], tints: reefTints, others: reefTips, rough: 1, soft: 16, glow: 0.1 });
            crested(place, [[-200, 560], [90, 540], [300, 630], [520, 672], [800, 690], [1120, 690], [1380, 660], [1600, 590], [1800, 520], [2100, 520]], 1800, "#c79aa8", [corals[0], plates, corals[2], seaFan, corals[1]], { count: 36, size: [1.3, 2.7], deep: 90, seed: 7, tints: reefTints, others: reefTips, rough: 1.2, soft: 12, glow: 0.07 });
            place.ground({ kind: "sand", colour: "#f4dca6" }, { rough: 1.5, toneAt: glints(place, "#fffbe2", 3)("#eed29a") });
            for (const [px, row, wide, high, count, seed] of [[300, 806, 120, 90, 22, 1], [1500, 800, 150, 120, 26, 2], [1130, 782, 90, 60, 16, 3], [720, 790, 80, 46, 14, 4], [1770, 846, 170, 200, 34, 5], [520, 850, 80, 54, 14, 6], [1250, 868, 96, 60, 16, 7]]) reefRock(place, px, row, [wide, wide * 0.7, high], count, [0.9, 1.7], seed);
            reefRock(place, 24, 960, [190, 150, 330], 46, [1.3, 2.7], 11);
            reefRock(place, 1900, 985, [150, 120, 250], 34, [1.3, 2.5], 12);
            place.strew([...corals, plates, seaGrass, anemone, rock], 44, [230, 850, 1720, 985], { size: [0.55, 1.35], tints: reefTints, others: reefTips, apart: 62, clumps: 1.6 });
            place.strew([starfish, rock], 12, [60, 960, 1860, 1050], { size: [0.6, 1.1], tints: ["#ea6f63", "#f2a13f", "#c9a58c"], apart: 90 });
            place.put(clam(), 250, 985, { size: 1.3, turn: 0.15, tint: "#3f7fd8", other: "#57d6c2" });
            place.put(anemone(1), 1690, 985, { size: 1.9, tint: "#e87fb0", other: "#fff0c8" });
            for (const [px, up, size] of [[1650, 74, 1.5], [1720, 98, 1.2]]) place.put(fish(0), px, 985, { size, z: up, turn: px > 1700 ? Math.PI : 0 });
        },
        spire: (place, solid, index) => {
            pillar(place, solid, mixOf(index ? ["#8a5f86", "#b583a2", "#dcae9c"] : ["#96604f", "#cf8d73", "#efc29a"]), { rough: 1.2, seed: solid.x, layer: 118 });
            dressed(place, solid, [corals[1], anemone, plates, corals[2], corals[0]], { count: 13, size: [0.62, 1.15], tints: reefTints, others: reefTips, seed: index + 3, tilt: 0.85 });
        },
        den: (place, den, roof) => {
            const tone = mixOf(["#80597c", "#ac7b96", "#dba694"]);
            hollow(place, den, tone, "#35466e", "#ffd9a0");
            loaf(place, roof, mixOf(["#a3503f", "#e07a5c", "#ffc08f"]), { deep: 104 });
            dressed(place, { ...den, y: den.y + den.height, height: foot - den.y - den.height }, [anemone, corals[1], corals[2]], { count: 7, size: [0.5, 0.9], tints: reefTints, others: reefTips, seed: 8, tilt: 0.7 });
            for (const [share, size, kind] of [[0.12, 0.5, 0], [0.5, 0.62, 1], [0.86, 0.5, 2]]) place.toys.copy([anemone(0), corals[1](0), corals[2](0)][kind], placed(moved(roof.x + roof.width * share, 52, foot - roof.y - 22), spun(Math.PI / 2), spun(1, 1), sized(size)), reefTints[kind * 2], reefTips[kind * 2]);
        },
    },
    wreck: {
        guest: "manta",
        grass: "#8aa86a",
        sky: { bands: ["#b3e6cf", "#58b3ae", "#2b7f94", "#2a7488"], haze: "#3a8796", reach: 1900, sun: ["#fff3c4", "#f4ffd9", 0.8], mood: { lamp: [-0.4, 0.42, 0.81], tint: [1, 1, 0.9], dome: [0.4, 0.5, 0.52], front: 1.3, exposure: 1.12 } },
        sun: [620, -150, 80],
        ray: ["#f3ffdc", 0.2],
        land: (place, sun) => {
            lid(place, -46, sun, (x, away, dent) => blend(colourOf("#7ccfc0"), colourOf("#fbffe4"), clamp(netted(x / 190, away / 130, 5) * 0.8 + dent * 0.5, 0, 1)));
            place.range([[-200, 560], [150, 600], [420, 690], [800, 700], [1200, 690], [1500, 610], [1760, 520], [2100, 480]], 2800, { colour: "#8fb0a8", rough: 0.9, soft: 24, glow: 0.1 });
            place.ground({ kind: "sand", colour: "#d8c090" }, { rough: 1.7, toneAt: glints(place, "#fdf6d2", 8, 0.7)("#d2b985") });
            galleon(place);
            place.strew([rock, corals[0], seaGrass, corals[2]], 34, [30, 838, 1890, 990], { size: [0.6, 1.5], tints: ["#8d9b8a", "#c9805e", "#7fa06a", "#d9a45c"], others: ["#e7dcb8"], apart: 78, clumps: 1.7 });
            place.put(anchor(), 172, 975, { size: 2.5, turn: 0.3, z: -8 });
            place.put(chest(), 1742, 978, { size: 2.7, turn: -0.35, z: -4 });
            for (let coin = 0; coin < 26; coin++) place.toys.loose.within(placed(moved(1690 + 150 * luck(3, coin), 26 + 44 * luck(4, coin), 1.4), spun(luck(5, coin) - 0.5, 0)), () => place.toys.loose.lathe(brass, 0, 0, 0, eased([[0, 0], [7, 0], [7, 2.6], [0, 2.6]], 0.8), 14));
            for (const [variant, px, row, turn] of [[0, 1560, 962, 0.5], [1, 420, 945, 2.7]]) place.put(cannon(variant), px, row, { size: 1.5, turn, z: -6, leaning: 0.12 });
            place.put(cargo(2), 60, 930, { size: 1.7, turn: 0.4, z: -10 });
            beside(place, shipWheel(), 1868, 965, placed(moved(0, 0, 27), spun(-0.4), spun(-0.35, 0)), 1.7);
        },
        spire: (place, solid, index) => {
            const { x, y, width } = solid;
            const { loose } = place.toys;
            if (index < 2) torn(place, solid, index);
            pillar(place, solid, (atX, row, noise) => blend(blend(colourOf("#b98552"), colourOf("#83583a"), clamp(0.4 + 1.3 * lumps(atX / 9 + x, row / 240, 3) + noise * 0.3, 0, 1)), colourOf("#5f8f6c"), 0.6 * smooth(880, 1000, row + noise * 90)), { kind: "wood", along: 2, deep: 0.5, round: 6, square: 1, seed: x, end: 30, uneven: 0.012 });
            for (const [band, row] of [y + 74, y + 196, y + 330, y + 470].entries()) if (row < 940) loose.within(placed(moved(x + width / 2, 0, foot - row), sized(1, 1.5, 1)), () => loose.lathe(band % 2 ? { kind: "cloth", colour: "#dcc391" } : { ...iron, colour: "#6f747c" }, 0, 0, 0, eased([[width * 0.44, -9], [width * 0.54, -7], [width * 0.54, 7], [width * 0.44, 9]], 2.4), 26));
            dressed(place, solid, [mussels, corals[1]], { count: 7, size: [0.4, 0.66], tints: ["#e8b06a", "#d9735c"], others: ["#fff0c8"], seed: index, tilt: 1.3, from: 0.5 });
        },
        den: (place, den, roof) => {
            hollow(place, den, mixOf(["#7d7768", "#a89c82", "#d6c59c"]), "#33485c", "#ffce7e");
            loaf(place, roof, (x, row, noise) => {
                const strake = (row - roof.y) / 11;
                return blend(colourOf(row > roof.y + 27 ? "#d9d0b4" : strake % 2 < 1 ? "#c9573f" : "#b34a38"), colourOf("#6b3a30"), clamp((strake % 1 < 0.16 ? 0.7 : 0) + noise * 0.5, 0, 1));
            }, { kind: "painted", deep: 84, rough: 0.3 });
            place.toys.loose.box({ kind: "wood", colour: "#8a5c3a" }, roof.x + roof.width / 2, 0, foot - roof.y - 7, roof.width - 40, 13, 9, 3);
            dressed(place, { ...den, y: den.y + den.height, height: foot - den.y - den.height }, [mussels, corals[1], anemone], { count: 6, size: [0.5, 0.8], tints: ["#e8b06a", "#d9735c", "#8fb37a"], others: ["#fff0c8"], seed: 5, tilt: 0.8 });
        },
    },
    canyon: {
        guest: "seaCow",
        sky: { bands: ["#fff0bd", "#a6e6c6", "#48b8b8", "#319dab"], haze: "#62b6b2", reach: 1900, sun: ["#fff3c4", "#fff6cf", 0.95], mood: { lamp: [-0.3, 0.44, 0.85], tint: [1.12, 1, 0.8], dome: [0.44, 0.46, 0.5], front: 1.3, exposure: 1.1 } },
        sun: [930, -120, 110],
        ray: ["#fff6c9", 0.26],
        grass: "#a9b545",
        weeds: [[46, 800], [128, 600], [214, 440], [1712, 500], [1800, 860], [1884, 660]],
        land: (place, sun) => {
            const layers = ["#b4553c", "#d9804f", "#c4663f", "#eaa869", "#a84f45", "#dd8f5c"];
            lid(place, -46, sun, (x, away, dent) => blend(colourOf("#cfe8a8"), colourOf("#fffbe0"), clamp(netted(x / 180, away / 130, 5) * 0.8 + dent * 0.5, 0, 1)));
            place.ground({ kind: "sand", colour: "#dc9d6b" }, { rough: 1.8, toneAt: glints(place, "#ffe9b8", 6, 0.7)("#d3925f") });
            cliff(place, [[380, 3300], [640, 2500], [770, 3400]], { tones: layers, seed: 8, rough: 90, glow: 0.12 });
            cliff(place, [[1110, 3400], [1260, 2300], [1620, 3200]], { tones: layers, seed: 9, rough: 90, glow: 0.12 });
            cliff(place, [[-420, -60], [-60, 260], [180, 700], [330, 1500], [470, 2500], [430, 3400]], { tones: layers, seed: 2, rough: 130, ledge: 80, glow: 0.07 });
            cliff(place, [[2340, -60], [1980, 260], [1770, 640], [1590, 1500], [1450, 2500], [1500, 3400]], { tones: layers, seed: 3, rough: 130, ledge: 80, glow: 0.07 });
            for (const [x, width, height, seed] of [[-90, 640, 150, 3], [1380, 640, 170, 8]] as const) behind(place, 420, () => loaf(place, { x, y: -30, width, height }, faded(place, 500, mixOf(layers.slice(0, 4))), { deep: 170, sag: 40, rough: 3.4, square: 0.7, seed }));
            place.strew([kelp], 26, [250, 768, 1660, 850], { size: [0.55, 1.1], tints: ["#a3b545", "#8aa544", "#b9b650"], apart: 40, turn: 0.8 });
            place.strew([kelp], 9, [180, 880, 420, 930], { size: [0.8, 1.35], tints: ["#a3b545", "#8aa544"], apart: 46, turn: 0.8 });
            place.strew([kelp], 9, [1540, 880, 1760, 930], { size: [0.8, 1.35], tints: ["#a3b545", "#b9b650"], apart: 46, turn: 0.8 });
            place.strew([seaGrass, rock, seaGrass, corals[3]], 60, [40, 830, 1890, 1040], { size: [0.7, 1.7], tints: ["#8fae4c", "#a8b84f", "#c06f4a"], others: ["#ffd9a0"], apart: 44, clumps: 1.4 });
            for (const [px, row, size, tint] of [[1846, 905, 1.7, "#b98ae8"], [1794, 925, 1.2, "#7fd0e0"], [1890, 940, 1.4, "#e58ac4"]] as const) place.put(crystal(Math.round(size * 10) % 5), px, row, { size, tint });
            const { x, y, z } = place.at(1842, 890);
            shine(place, [x, y + 60, z + 70], 260, "#c99aff", 1.6);
        },
        spire: (place, solid, index) => {
            const layers = ["#a04a38", "#d77c4c", "#bd603d", "#eeb072", "#a04a38", "#d98a57"].map(colourOf);
            pillar(place, solid, (atX, row, noise) => { const at = row / 52 + noise * 0.7 + index * 2 + 20; return blend(blend(layers[Math.floor(at) % 6], layers[Math.floor(at + 1) % 6], smooth(0.6, 1, at % 1)), [0.2, 0.12, 0.2], 0.2 * Math.max(0, -noise)); }, { rough: 1.2, seed: solid.x, flare: 0.5, layer: 52, notch: 0.09, square: 0.62, round: 14 });
            dressed(place, solid, [corals[3], seaGrass, anemone, corals[0]], { count: 9, size: [0.6, 1.05], tints: ["#f0b04a", "#8fae4c", "#e87f5c", "#d765a8"], others: ["#fff0c0", "#ffd0b0"], seed: index + 1, tilt: 0.75 });
        },
        den: (place, den, roof) => {
            const tone = mixOf(["#8f4538", "#c96f49", "#ecab70"]);
            hollow(place, den, tone, "#5c3038", "#ffbe98", 1.6);
            loaf(place, roof, tone, { deep: 108, rough: 1.4 });
            for (const [share, size, tint] of [[0.16, 0.62, "#c79aef"], [0.4, 0.42, "#8fd8e8"], [0.66, 0.5, "#e79acb"], [0.86, 0.66, "#c79aef"]] as const) place.toys.copy(crystal(Math.round(share * 10)), placed(moved(den.x + den.width * share, -46, foot - den.y - den.height - 4), sized(size)), tint);
        },
    },
    ruins: {
        guest: "whale",
        grass: "#8fbf8a",
        sky: { bands: ["#d9f5ff", "#8fcdf0", "#5b9fdc", "#5c97d2"], haze: "#76aede", reach: 2700, sun: ["#fffbe6", "#ffffff", 0.8], mood: { lamp: [-0.46, 0.42, 0.78], tint: [1.04, 1, 0.92], dome: [0.42, 0.48, 0.6], front: 1.35, exposure: 1.12 } },
        sun: [820, -150, 86],
        ray: ["#fdfff0", 0.24],
        land: (place, sun) => {
            lid(place, -46, sun, (x, away, dent) => blend(colourOf("#a5dcf4"), colourOf("#ffffff"), clamp(netted(x / 180, away / 130, 9) * 0.85 + dent * 0.5, 0, 1)));
            place.range([[-200, 560], [120, 520], [380, 600], [640, 660], [1000, 690], [1330, 640], [1600, 560], [1820, 500], [2100, 540]], 3600, { colour: "#a9b6e0", rough: 0.8, soft: 24, glow: 0.13 });
            place.ground({ kind: "sand", colour: "#eedcb4" }, { rough: 0.5, toneAt: glints(place, "#fffdee", 4, 0.7)("#e6d2a8") });
            place.tiles({ kind: "stone", colour: "#ffffff" }, ["#f0e4cc", "#e3d4b8", "#d8cbb4", "#eadfca"], [690, 790, 1230, 1120], [104, 84], { high: 3 });
            temple(place);
            for (let pair = 0; pair < 6; pair++) for (const side of [-1, 1]) {
                const [away, look] = [340 + pair * 430, (pair * 2 + (side > 0 ? 1 : 0)) % 7];
                const isBroken = look === 2 || look === 5;
                const [x, y] = [960 + side * 700, -away];
                place.toys.put(column(isBroken ? 3 : pair % 2), x, y, { size: 4.1, turn: side * 0.3 + pair, tint: place.tone("#fbf1de", away), z: place.toys.heightAt(x, y) - 12 });
                if (!isBroken && pair < 5 && look !== 1) place.toys.loose.box({ kind: "stone", colour: place.tone("#efe3cc", away + 210) }, x, y - 215, 448, 96, 470, 46, 8);
            }
            beside(place, marbleHead(), 190, 978, placed(moved(0, 0, -14), spun(-0.5), spun(0.2, 1)), 2.05);
            place.put(fish(1), 128, 978, { size: 1.3, z: 118, turn: Math.PI + 0.3 });
            for (const [variant, px, row, size, lean] of [[0, 1812, 975, 2.5, 0.1], [2, 1742, 1000, 1.9, 1.35], [1, 1880, 1010, 1.8, -0.1]]) place.put(vase(variant), px, row, { size, leaning: lean, z: lean > 1 ? 16 : -4 });
            place.put(column(3), 1700, 930, { size: 1.9, turn: 0.3, tint: "#fbf1de", z: -8 });
            place.strew([seaGrass, rock, corals[0], seaGrass], 40, [30, 850, 660, 1030], { size: [0.6, 1.4], tints: ["#7fb58a", "#93b77a", "#d8c9a8", "#e58a6f"], others: ["#ffe2c6"], apart: 58, clumps: 1.5 });
            place.strew([seaGrass, rock, corals[2], seaGrass], 40, [1260, 850, 1900, 1030], { size: [0.6, 1.4], tints: ["#7fb58a", "#93b77a", "#d8c9a8", "#c98ac0"], others: ["#ffe2c6"], apart: 58, clumps: 1.5 });
        },
        spire: (place, solid, index) => {
            marbled(place, solid);
            dressed(place, solid, [anemone, seaGrass, corals[1]], { count: 5, size: [0.4, 0.62], tints: ["#7fb58a", "#e58a6f", "#f0c25c"], others: ["#fff3d8"], seed: index + 2, tilt: 0.7, from: 0.62 });
        },
        den: (place, den, roof) => {
            hollow(place, den, mixOf(["#a99b86", "#d9caac", "#f3e8d0"]), "#3d5288", "#ffe2a8");
            const { loose } = place.toys;
            const stone: Skin = { kind: "stone", colour: "#efe3cb" };
            const middle = roof.x + roof.width / 2;
            loose.box(stone, middle, -30, foot - roof.y - 40, roof.width, 150, 40, 7);
            loose.box({ kind: "stone", colour: "#fbf2df" }, middle, -30, foot - roof.y - 9, roof.width, 158, 9, 3);
            for (let block = 0; block < 7; block++) {
                const x = roof.x + 27 + (block * (roof.width - 54)) / 6;
                for (const shift of [-7, 0, 7]) loose.box({ kind: "stone", colour: "#d6c6a4" }, x + shift, 45, foot - roof.y - 34, 4.6, 4, 23, 1.4);
                if (block < 6) loose.lathe({ kind: "painted", colour: "#c9694f" }, x + (roof.width - 54) / 12, 0, 0, [], 3);
            }
            for (const side of [-1, 1]) for (const away of [-62]) loose.post({ kind: "stone", colour: "#e6d9be" }, middle + side * (roof.width / 2 - 34), away, foot - den.y - den.height - 6, 24, den.height + 10, 4);
        },
    },
    ice: {
        guest: "penguins",
        tall: 940,
        grass: "#d9905e",
        sky: { bands: ["#e6fdff", "#a9e6ee", "#5fbdd2", "#4aa3bd"], haze: "#69b7cb", reach: 2100, sun: ["#ffffff", "#ffffff", 0.55], mood: { lamp: [-0.36, 0.44, 0.82], tint: [0.94, 1.02, 1.04], dome: [0.46, 0.54, 0.62], front: 1.3, exposure: 1.12 } },
        sun: [430, -90, 80],
        ray: ["#f4ffff", 0.3],
        land: (place, sun) => {
            lid(place, -34, sun, (x, away, dent) => {
                const hole = holeAt(x, away);
                return blend(blend(colourOf("#5fb2cd"), colourOf("#e9fbff"), clamp(0.36 + dent * 0.62, 0, 1)), colourOf("#fffbe6"), hole);
            }, { wave: 74, reach: 2300, glow: 0.23, dentAt: (x, away) => packIce(x, away) - holeAt(x, away) * 0.9 });
            place.range([[-200, 590], [140, 628], [420, 664], [700, 680], [1040, 684], [1260, 662], [1480, 630], [1700, 588], [2100, 560]], 2600, { colour: "#b9d8e0", rough: 0.9, soft: 18, glow: 0.06 });
            place.ground({ kind: "sand", colour: "#d8dcc4", glow: 0.05 }, { rough: 1.7, toneAt: glints(place, "#fbfff0", 12, 0.7)("#cfd4bc") });
            for (const [px, wide, tip, away, seed] of [[250, 170, 300, 1100, 1], [1720, 230, 380, 1000, 4], [50, 230, 420, 900, 6]]) {
                const top = place.front.eye + ((place.front.high - foot - 30) * 2600) / (2600 + away);
                const ice = icy(["#b9e8f4", "#effdff", "#8fd2e6"]);
                behind(place, away, () => place.toys.loose.within(moved(0, 0, -top), () => pillar(place, { x: px - wide / 2, y: 0, width: wide, height: tip - top }, faded(place, away * 1.7, (x, row, noise) => blend(ice(x, row, noise), colourOf("#e9fbff"), smooth(80, 10, row))), { kind: "clay", rough: 2.4, seed, flare: 0.5, round: 60, square: 0.9, glow: 0.17 })));
            }
            for (const [px, row, size, tints] of [[1720, 960, 1, coldTints], [1500, 850, 0.8, coldTints], [330, 880, 0.9, coldTints], [120, 985, 1.1, coldTints]] as const) coralHead(place, px, row, [120 * size, 80 * size, 62 * size], "#8fa2a6", [corals[2], anemone, corals[0], seaFan], { count: 20, size: [0.7, 1.4], tints, others: ["#fff6dc", "#ffe0cc"], seed: Math.round(px / 100) });
            place.strew([starfish, rock, corals[2], anemone, starfish], 60, [30, 840, 1890, 1045], { size: [0.5, 1.2], tints: ["#f08a5d", "#8fa0a8", "#f3c64f", "#e8637a", "#e9e2c8"], others: ["#fff6dc"], apart: 62 });
            for (const [px, row, size] of [[1610, 905, 1.6], [560, 868, 1.2]]) place.put(crystals(px % 3), px, row, { size, z: -8 });
        },
        spire: (place, solid, index) => {
            if (solid.y) {
                pillar(place, solid, mixOf(["#5d7383", "#869aa6", "#b9c4c4"]), { rough: 1.5, seed: solid.x, round: 34 });
                dressed(place, solid, [anemone, corals[2], starfish, corals[1]], { count: 12, size: [0.6, 1.05], tints: coldTints, others: ["#fff6dc", "#ffe0cc"], seed: 4, tilt: 0.8 });
                return;
            }
            pillar(place, solid, icy(["#a9e2f2", "#effdff", "#7fcbe2"]), { kind: "enamel", rough: 2.2, seed: solid.x + index, flare: 0.8, round: 30, square: 0.86, uneven: 0.03, glow: 0.04 });
        },
        den: (place, den, roof) => {
            hollow(place, den, mixOf(["#6d8696", "#9db1ba", "#cfdcdc"]), "#2f6f92", "#c9f6ff", 1.4);
            loaf(place, roof, icy(["#b4e6f4", "#f4feff", "#8fd3e6"]), { kind: "enamel", deep: 100, rough: 1.3 });
            dressed(place, { ...den, y: den.y + den.height, height: foot - den.y - den.height }, [anemone, starfish, corals[2]], { count: 7, size: [0.5, 0.85], tints: coldTints, others: ["#fff6dc"], seed: 6, tilt: 0.8 });
        },
    },
    vents: {
        guest: "submarine",
        grass: "#e8483f",
        sky: { bands: ["#4a5a9c", "#36407f", "#2d3068", "#35305f"], haze: "#3a3b72", reach: 1900, sun: ["#8fa8e8", "#8fb0f0", 0.4], mood: { lamp: [-0.44, 0.4, 0.8], tint: [0.66, 0.7, 1], dome: [0.4, 0.38, 0.56], front: 1.4, exposure: 1.12, richness: 1.1 } },
        sun: [1300, -200, 90],
        ray: ["#a8c0ff", 0.1],
        land: (place, sun) => {
            lid(place, -46, sun, (x, away, dent) => blend(colourOf("#46558f"), colourOf("#8ea2e0"), clamp(netted(x / 210, away / 140, 7) * 0.6 + dent * 0.4, 0, 1)));
            place.range([[-200, 540], [120, 470], [330, 590], [610, 660], [900, 680], [1230, 668], [1500, 590], [1740, 480], [2100, 520]], 2500, { colour: "#5d4a78", rough: 1.1, soft: 12 });
            place.ground({ kind: "stone", colour: "#6b5570" }, { rough: 1.9, toneAt: (x, away) => { const vein = smooth(0.05, 0.012, Math.abs(lumps(x / 260, away / 150, 21))); return toned(toned("#5f4a68", "#7b6078", lumps(x / 90, away / 70, 3) + 0.5), "#ff7a3a", vein * smooth(1500, 200, away) * 0.9); } });
            for (const [px, top, wide, away] of smokers) smoker(place, { x: px - wide / 2, y: top, width: wide, height: 1080 - top }, away, px);
            for (const [px, row, size, count] of [[96, 975, 1.5, 7], [1846, 985, 1.6, 7], [1450, 905, 1.1, 5], [420, 900, 1.1, 5], [1130, 890, 0.9, 4], [790, 900, 0.9, 4]]) for (let clump = 0; clump < count; clump++) place.put(tubeWorms(clump), px + (luck(px, clump) - 0.5) * 210 * size, row + (luck(px + 1, clump) - 0.5) * 34, { size: size * (0.7 + 0.6 * luck(px + 2, clump)), tint: clump % 3 ? "#e8483f" : "#ff8a5c", other: "#ffb09a", turn: clump });
            place.strew([rock, rock, starfish], 30, [30, 850, 1890, 1045], { size: [0.8, 2], tints: ["#6b5674", "#7d6480", "#54465f", "#e8a0a0"], apart: 80 });
            for (const [px, row] of [[96, 960], [1846, 965], [900, 930]]) { const { x, y, z } = place.at(px, row); shine(place, [x, y + 50, z + 90], 330, "#ff8a5a", 1.2); }
        },
        spire: (place, solid, index) => {
            smoker(place, solid, 0, solid.x + index);
            dressed(place, solid, [tubeWorms, mussels, anemone], { count: 5, size: [0.4, 0.62], tints: ["#e8483f", "#ff8a5c"], others: ["#ffd9c0"], seed: index, tilt: 0.6, from: 0.6 });
        },
        den: (place, den, roof) => {
            const tone = mixOf(["#4b3c58", "#6d5670", "#94747e"]);
            hollow(place, den, tone, "#5a2f4c", "#ffa25a", 2.2);
            loaf(place, roof, (x, row, noise) => blend(tone(x, row, noise), colourOf("#ff8a45"), 0.85 * smooth(0.05, 0.01, Math.abs(lumps(x / 46, row / 30, 5))) + 0.3 * smooth(roof.y + 28, roof.y + 40, row)), { deep: 106, rough: 1.6 });
            dressed(place, { ...den, y: den.y + den.height, height: foot - den.y - den.height }, [tubeWorms, mussels], { count: 6, size: [0.4, 0.62], tints: ["#e8483f", "#ff8a5c"], others: ["#ffd9c0"], seed: 3, tilt: 0.5 });
        },
    },
    harbour: {
        guest: "sunfish",
        grass: "#9aa84c",
        sky: { bands: ["#f6f4be", "#aee0b4", "#5dbaa4", "#43998e"], haze: "#86cbb2", reach: 850, sun: ["#fff3c0", "#fff6c4", 0.9], mood: { lamp: [-0.4, 0.46, 0.8], tint: [1.08, 1.04, 0.84], dome: [0.42, 0.5, 0.48], front: 1.3, exposure: 1.1 } },
        sun: [1240, -60, 110],
        ray: ["#fff6c0", 0.34],
        land: (place, sun) => {
            const [plankTone, seam, sky] = ["#77613f", "#fff2b4", "#fff8d0"].map(colourOf);
            lid(place, -40, sun, (x, away, dent) => {
                if (away > deckTo) return blend(colourOf("#d9dc92"), sky, clamp(netted(x / 170, away / 130, 5) * 0.8 + dent * 0.5, 0, 1));
                const at = x / 86 + 40;
                return blend(blend(plankTone, [0.24, 0.2, 0.14], 0.6 * luck(Math.floor(at), 3)), seam, at % 1 < 0.1 ? 0.9 : 0);
            }, { wave: 10 });
            const { loose } = place.toys;
            for (const away of [60, 420, 800]) loose.box({ kind: "wood", colour: place.tone("#6b5437", away) }, 960, -away, foot + 6, 3400, 34, 40, 5);
            place.ground({ kind: "sand", colour: "#d6c48c", glow: 0.04 }, { rough: 1.5, toneAt: glints(place, "#fbf2b8", 14, 0.6)("#cdbb82") });
            for (const [row2, away] of [300, 640, 1000].entries()) for (const x of [-480, 80, 640, 1200, 1760, 2320]) {
                const at = x + (row2 % 2) * 150 + 40 * luck(x, row2);
                const px = 960 + ((at - 960) * 2600) / (2600 + away);
                if (px > -60 && px < 1980 && (away > 500 || px < 200 || px > 1720)) barnacled(place, { x: px - 13, y: 0, width: 26, height: 1080 }, away, x + row2);
            }
            place.put(car(4), 1592, 868, { size: 1.9, turn: -0.35, tint: "#c96f4f", other: "#e9ddb8", z: -16, leaning: -0.12 });
            beside(place, bicycle(0), 236, 978, placed(moved(0, 0, 3), spun(0.25), spun(-0.42, 0)), 2.5, "#4f86a8", "#e0b35c");
            for (const [x, row, lean] of [[420, 905, 1.2], [1770, 980, 1.1]]) beside(place, tyre(), x, row, placed(moved(0, 0, 20), spun(lean, 0)), 1.2);
            place.put(coil(0), 1862, 1000, { size: 1.5 });
            place.put(pot(1), 86, 940, { size: 2.4, turn: 0.4 });
            place.put(bottle(), 720, 960, { size: 0.9, turn: 0.5, z: -4 });
            place.strew([seaGrass, rock, seaGrass, mussels], 60, [30, 850, 1890, 1045], { size: [0.7, 1.6], tints: ["#7f9a48", "#93a552", "#8a8768"], apart: 56, clumps: 1.5 });
            hullFromBelow(place, 1500, 520, "#d8563f", 0.4);
        },
        spire: (place, solid, index) => {
            barnacled(place, solid, 0, solid.x + index);
            dressed(place, solid, [mussels, mussels, anemone, starfish], { count: 13, size: [0.6, 0.95], tints: ["#f0a04c", "#d96f5c", "#e9d28a"], others: ["#fff3cf"], seed: index, tilt: 1.35, from: 0.5 });
        },
        den: (place, den, roof) => {
            hollow(place, den, mixOf(["#6f6a58", "#99917a", "#c4b99a"]), "#3c5a50", "#ffe08a");
            loaf(place, roof, mixOf(["#8b8672", "#b3ab92", "#d8cfb2"]), { deep: 96, rough: 0.5, square: 0.2 });
            dressed(place, { ...roof, y: roof.y + 4, height: 30 }, [mussels, anemone, mussels], { count: 7, size: [0.5, 0.75], tints: ["#f0a04c", "#d96f5c"], others: ["#fff3cf"], seed: 9, tilt: 1.3 });
            for (const side of [0.18, 0.82]) place.toys.loose.tube({ kind: "clay", colour: "#9a5a3c" }, [[roof.x + roof.width * side, 40, foot - roof.y - 14], [roof.x + roof.width * side + 8, 62, foot - roof.y - 4], [roof.x + roof.width * side + 20, 78, foot - roof.y - 16]], 3, 7);
        },
    },
};

const fronts = Object.fromEntries(Object.entries(waters).map(([name, { sky, sun, tall = 1030 }], place) => [name, new Front({ foot, horizon: 720, sky, sun, deep: 3000, tall, seed: 3 + place })]));
const flip: Frame = [-1, 0, 0, 1920, 0, 1, 0, 0, 0, 0, 1, 0];

const tufts = [[34, 1012, 1.5], [91, 990, 1.1], [262, 1002, 1.2], [317, 962, 0.8], [1586, 960, 0.8], [1641, 1004, 1.3], [1748, 992, 1], [1853, 1014, 1.5], [1902, 996, 1.2]] as const;
const roomAt = (solids: readonly Block[], mirrored: boolean, px: number): number => Math.min(...solids.slice(2).map(({ x, width }) => Math.abs((mirrored ? 1920 - x - width / 2 : x + width / 2) - px - 76)));

export const drawDepths = (context: Paint, { water, mirrored, solids, den }: Sea, now: number): boolean => {
    const [front, { sun, ray, land, spire, den: cave, guest, grass, weeds = [] }] = [fronts[water], waters[water]];
    if (!front.layer(context, "bigFish land", `${water} ${mirrored}`, (place) => place.toys.loose.within(mirrored ? flip : still, () => land(place, sun)))) return false;
    const from = mirrored ? 1920 - sun[0] : sun[0];
    for (let each = 0; each < 6; each++) {
        const lean = (each - 2.5) * 210 + Math.sin(now / 5600 + each * 1.7) * 60;
        beam(context, ray[0], ray[1] * (0.8 + 0.4 * Math.sin(now / 2700 + each * 2)), [from + lean * 0.4, -70], [from + lean * 1.9 - 160, 980], 46, 230);
    }
    context.save();
    if (mirrored) context.transform(-1, 0, 0, 1, 1920, 0);
    keepToys(context, [...tuftToys(grass), ...(weeds.length ? weedToys(grass) : []), ...(water === "harbour" ? legToys() : [])], 1, true);
    if (water === "vents") for (const [px, top, , away] of smokers) drawPlume(context, ["#8f7da8", "#43345f"], px, top - 4, now + px * 13, (2.2 * 2600) / (2200 + away), { strong: 0.95, count: 10, takes: 11000 });
    drawGuest(context, guest, now);
    if (water === "harbour") drawLegs(context, [330, 560, 800, 1040, 1270, 1500].reduce((best, px) => (roomAt(solids, mirrored, px) > roomAt(solids, mirrored, best) ? px : best)), 46, now);
    for (const [px, high] of weeds) drawWeed(context, grass, px, foot + 24, high, now);
    if (water !== "vents") for (const [px, low, size] of tufts) drawTuft(context, grass, px, low, size, now);
    context.restore();
    const isDrawn = front.layer(context, "bigFish field", JSON.stringify([water, solids]), (place) => {
        place.ground({ kind: "shadow", colour: "#ffffff" }, { rough: 1.5 });
        const [roof, , ...spires] = solids;
        for (const [index, solid] of spires.entries()) spire(place, solid, index);
        cave(place, den, roof);
    });
    if (isDrawn && water === "vents") for (const { x, y, width } of solids.slice(2)) for (let each = 0; each < 7; each++) {
        const rise = (now / 3200 + each / 7) % 1;
        drawBubble(context, x + width / 2 + Math.sin(now / 420 + each * 2) * (6 + rise * 20), y - 16 - rise * 280, 5 + rise * 9, 0.75 * (1 - rise ** 3));
    }
    return isDrawn;
};

interface Tones {
    body: string;
    fins: string;
    stripes?: string;
}
const mouths = ([1, -1] as const).map((facing): Wanted => flatToy(`sea fish mouth ${facing}`, [38, 46], (mould) => mould.within(spun(facing * 0.62, 1), () => {
    mould.lathe({ kind: "enamel", colour: "#94465a" }, 0, 0, 0, eased([[8, 0], [16, 0], [16, 6], [8, 5]], 2.4), 26);
    mould.ball({ kind: "clay", colour: "#3a1526" }, 0, 0, 2.4, 11.4, 11.4, 1.6);
    mould.ball({ kind: "enamel", colour: "#e27684" }, 0, 5.4, 3.4, 6, 4, 1.4);
})));
export const guestsAhead = (context: Paint, players: readonly Tones[], bream: Tones): boolean =>
    keepToys(context, [...[...players, bream].map(({ body, fins, stripes }) => roundFish(body, fins, stripes)), shark, whale, puffer].flatMap(swimToys).concat(mouths, fryToys(), jellyToys(), crumbToys()), 1, true);
export const fishToy = (context: Paint, x: number, y: number, { side, turn, beat, size, chew }: { side: number; turn: number; beat: number; size: number; chew: number }, { body, fins, stripes }: Tones): boolean => {
    const [squeeze, open] = [Math.max(0.3, Math.abs(side)), Math.sin(chew * Math.PI)];
    if (!swim(context, roundFish(body, fins, stripes), x, y, { side, turn, beat, size: size / roundSize, squeeze })) return false;
    if (open < 0.1) return true;
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.scale((size / roundSize) * squeeze, size / roundSize);
    limb(context, mouths[side < 0 ? 1 : 0], (side < 0 ? -0.92 : 0.92) * roundSize, 0.25 * roundSize, { wide: 0.6 + 0.4 * open, tall: open });
    context.restore();
    return true;
};
export const frySwim = (context: Paint, shown: readonly { x: number; y: number; side: number; size: number; seen: number; gold: boolean }[], now: number): boolean => {
    for (const [place, { x, y, side, size, seen, gold }] of shown.entries()) {
        context.globalAlpha = seen;
        const isDrawn = drawFryToy(context, x, y, { gold, side, beat: now / 55 + place * 1.7, size });
        context.globalAlpha = 1;
        if (!isDrawn) return false;
    }
    return true;
};
export const sharkToy = (context: Paint, { x, y }: { x: number; y: number }, turn: number, left: boolean, now: number): boolean => swim(context, shark, x, y, { side: left ? -1 : 1, turn: left ? turn - Math.PI : turn, beat: now / 90 });
export const whaleToy = (context: Paint, x: number, y: number, way: number, tip: number, now: number): boolean => swim(context, whale, x, y, { side: way, turn: tip * way, beat: now / 420 });
export const jellyToy = drawJellyToy;
export const crumbToy = (context: Paint, shown: readonly { x: number; y: number }[]): boolean => shown.every(({ x, y }, index) => drawCrumbToy(context, x, y, index, x * 0.02));
export const pufferToy = (context: Paint, x: number, y: number, size: number, now: number, turn = 0): boolean => swim(context, puffer, x, y, { turn, beat: now / 90, size: size / roundSize });

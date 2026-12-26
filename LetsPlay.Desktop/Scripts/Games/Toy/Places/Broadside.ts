import type { Pillar, Point } from "../../Contract.ts";
import { clamp } from "../../Geometry.ts";
import { playerColours } from "../../Players.ts";
import { fireball } from "../../Scenery.ts";
import { cannon } from "../CourtLand.ts";
import { agave, boulders, camel, campfire, saguaro } from "../DesertLand.ts";
import type { Diorama, Stand } from "../Diorama.ts";
import { person } from "../Folk.ts";
import { flagToy, flatToy, showToy } from "../Front.ts";
import { karst } from "../Harbour.ts";
import { barrel, covePalm, hut, lighthouse } from "../IsleModels.ts";
import { froth, sampled, smooth } from "../Isle.ts";
import { tent } from "../FrostPeakModels.ts";
import { hutOnStilts, wreck } from "../LagoonLand.ts";
import { banana, domeTree, fern, lostPyramid, roofTree, stoneHead, treeFern } from "../LostTempleModels.ts";
import { lightUp } from "../Light.ts";
import { bush, house, palm, pine, rock, tuft } from "../Models.ts";
import type { Flat, Mould } from "../Mould.ts";
import { lumps } from "../Mould.ts";
import { cargo, dinghy, seal } from "../Obstacles.ts";
import { footbridge, longBoat, of } from "../Outdoors.ts";
import { snowRock } from "../PoolLand.ts";
import { luck, whole } from "../Props.ts";
import type { Rung } from "../SailLand.ts";
import { armPoses, bulged, deepWhale, eddy, floe, groundOf, hammock, hullHouse, hullLine, landingStage, layBed, layDeep, layIslet, layLace, layShore, limeTown, loopOf, mangrove, pennantOf, pennants, seaFort, seaOf, shoal, sunkenColumns, sunkenRing, sunkenShip, surfs, swimPhases, tentacle, wader, wakes, warship } from "../SailLand.ts";
import { drift, netRack } from "../Shores.ts";
import { gull, gullPhases } from "../Seaside.ts";
import { drawPlume, drawPoof, drawPuff, steam } from "../Smoke.ts";
import { drop } from "../Splash.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy, drawToyLayer, hasToys, inMood, keepToys } from "../Toys.ts";
import { cabin } from "../WinterLand.ts";
import { staveChurch } from "../WoodLand.ts";

type Paint = CanvasRenderingContext2D;
type Thing = readonly [thing: Mould, x: number, y: number, stand?: Stand];
interface Land {
    deeps: readonly string[];
    bed: readonly [weed: string, ...corals: string[]];
    sunken: Parameters<typeof layBed>[2];
    foam: string;
    mood: Partial<Mood>;
    rungs: readonly Rung[];
    stones: readonly string[];
    fort: Parameters<typeof seaFort>;
    cover: string;
    climbs: number;
    tree: (which: number) => readonly [Mould, Stand];
    isles: readonly (() => readonly Thing[])[];
    corners: () => readonly Thing[];
}

const tall = (which: number, size: number): number => size * (0.82 + 0.36 * luck(which, 7));
const sandy = (wet: string, damp: string, dry: string, low: string, high: string): readonly Rung[] => [[1.16, -8, "sand", wet], [1.03, -1.4, "sand", wet], [0.95, 1.6, "sand", damp], [0.82, 4.4, "sand", dry], [0.68, 6, "sand", dry], [0.64, 6.2, "grass", low], [0.58, 9.6, "grass", low], [0.4, 12, "grass", high], [0, 13.4, "grass", high]];

const lands: { [coast: string]: Land } = {
    palms: {
        deeps: ["#d3dfae", "#7fcfb4", "#2fa9ab", "#0d8699", "#056f89", "#045f7c"],
        bed: ["#1f7a58", "#c97f6c", "#c99c62", "#8f86a0"],
        sunken: sunkenShip(150, 50),
        foam: "#f7fffb",
        mood: {},
        rungs: sandy("#c2a87e", "#e2cc9a", "#f1dfb0", "#6da84b", "#86bd52"),
        stones: ["#a39a8d", "#8f8a84", "#b3a795"],
        fort: ["#d8c39c", "#dcc391", "#c9583c", "cone"],
        cover: "",
        climbs: 1,
        tree: (which) => [which % 5 === 4 ? bush(which) : which % 2 ? covePalm(which % 4) : palm(which), { size: tall(which, which % 5 === 4 ? 0.8 : 0.86), tint: of(["#5cb84a", "#74c24c", "#4aa84e", "#8fc24a"], which * 7) }],
        isles: [
            () => [[covePalm(1), -0.46, 0.02, { size: 0.78, tint: "#62b84a" }], [covePalm(0), 0.5, 0, { size: 0.84, tint: "#7cc44e", turn: 0.2 }], [hammock(), 0.02, 0.2, { size: 0.94 }], [cargo(1), 0.12, 0.66, { size: 0.34 }]],
            () => [[lighthouse(), 0.06, 0, { size: 0.72 }], [covePalm(3), -0.46, 0.18, { size: 0.7, tint: "#69b84c" }], [rock(3), 0.5, 0.36, { size: 0.5, tint: "#a39a8d" }], [bush(1), 0.36, -0.28, { size: 0.5, tint: "#7dbb4e" }]],
            () => [[wreck(false), 0.02, 0.2, { size: 0.58, turn: -0.3 }], [palm(2), -0.32, -0.3, { size: 0.86, tint: "#58b04a" }], [cargo(0), 0.52, 0.4, { size: 0.3 }]],
            () => [[palm(0), -0.3, -0.16, { size: 1, tint: "#6bbd4b" }], [covePalm(2), 0.3, 0, { size: 0.8, tint: "#86c650" }], [cargo(2), -0.2, 0.5, { size: 0.34 }], [cargo(3), 0.22, 0.54, { size: 0.32 }]],
        ],
        corners: () => [[hut(1), 42, 112, { size: 0.86, turn: 0.4 }], [covePalm(1), 12, 168, { size: 0.8, tint: "#62b84a" }], [cargo(4), 74, 86, { size: 0.36 }], [lighthouse(), 1888, 128, { size: 0.62 }], [rock(2), 1862, 96, { size: 0.5, tint: "#a39a8d" }], [covePalm(0), 1912, 176, { size: 0.7, tint: "#7cc44e" }], [dinghy(1), 1872, 966, { size: 0.42, turn: -0.9 }], [palm(1), 1908, 930, { size: 0.9, tint: "#5cb84a" }], [hut(0), 26, 962, { size: 0.8, turn: -0.3 }], [cargo(0), 66, 994, { size: 0.36 }], [covePalm(3), 8, 912, { size: 0.76, tint: "#74c24c" }]],
    },
    fjord: {
        deeps: ["#8fcfd6", "#4fa9c4", "#1f80b0", "#0f68a0", "#0a578e", "#084a7c"],
        bed: ["#1d5a5e", "#7f97a0", "#94a9ae", "#6d8590"],
        sunken: sunkenShip(176, 34),
        foam: "#eef6fa",
        mood: { tint: [0.95, 0.99, 1.05], dome: [0.4, 0.47, 0.57] },
        rungs: [[1.16, -8, "stone", "#5a6a74"], [1.03, -1.4, "stone", "#74828a"], [0.96, 4, "stone", "#929ca2"], [0.91, 8, "stone", "#9ea6aa"], [0.9, 10, "cotton", "#d6e1ea"], [0.76, 13.6, "cotton", "#dfe8f0"], [0.4, 17, "cotton", "#e6edf3"], [0, 18, "cotton", "#e6edf3"]],
        stones: ["#75808a", "#66727e", "#8b949b"],
        fort: ["#9aa3ac", "#dfe7ee", "#eef3f8", "snow"],
        cover: "#ffffff",
        climbs: 3,
        tree: (which) => [which % 4 === 3 ? snowRock(which) : pine(which, which % 3 > 0), { size: tall(which, which % 4 === 3 ? 0.62 : 0.86), tint: of(["#3f7a5c", "#4f8a62", "#356b54"], which * 5) }],
        isles: [
            () => [[staveChurch(), 0.04, -0.06, { size: 0.3 }], [pine(0, true), -0.52, 0.1, { size: 0.66 }], [pine(6, true), 0.56, 0.06, { size: 0.56 }]],
            () => [[snowRock(1), -0.26, -0.22, { size: 0.8 }], [seal(1), 0.12, 0.3, { size: 0.46, turn: 0.2 }], [seal(0), -0.4, 0.42, { size: 0.36, turn: 2.8 }], [snowRock(2), 0.5, -0.12, { size: 0.5 }]],
            () => [[cabin(false), 0.04, -0.06, { size: 0.3 }], [netRack(), 0.06, 0.6, { size: 0.42 }], [pine(5, true), -0.6, -0.1, { size: 0.6 }]],
            () => ([[-0.34, -0.2, 0.86, 5], [0.24, -0.3, 1, 6], [0.02, 0.1, 0.72, 2], [-0.46, 0.24, 0.56, 7], [0.5, 0.16, 0.66, 3]] as const).map(([x, y, size, which]): Thing => [pine(which, which > 4), x, y, { size, tint: "#41785c" }]),
        ],
        corners: () => [[staveChurch(), 38, 124, { size: 0.36 }], [pine(1, true), 10, 176, { size: 0.8, tint: "#3f7a5c" }], [pine(3, true), 78, 84, { size: 0.6, tint: "#4f8a62" }], [cabin(false), 1884, 126, { size: 0.34 }], [snowRock(4), 1846, 92, { size: 0.9 }], [pine(2, true), 1912, 178, { size: 0.74, tint: "#356b54" }], [longBoat(7), 52, 996, { size: 0.36, turn: -0.6, tint: "#7a5138", other: "#b5483f" }], [snowRock(5), 14, 940, { size: 0.9 }], [snowRock(6), 1884, 964, { size: 1.1 }], [pine(4, true), 1908, 920, { size: 0.8, tint: "#4f8a62" }], [pine(7, true), 1852, 1004, { size: 0.6, tint: "#3f7a5c" }]],
    },
    jungle: {
        deeps: ["#d2d79c", "#84c79c", "#34a287", "#0f8273", "#046e66", "#03605c"],
        bed: ["#25573f", "#7f8f58", "#9a9a62", "#5f8052"],
        sunken: sunkenRing,
        foam: "#eef6e6",
        mood: { tint: [1.02, 1.02, 0.94] },
        rungs: sandy("#a99b6c", "#c4b37f", "#d3c18c", "#4e8f44", "#64a547"),
        stones: ["#8f937f", "#7d8574", "#a3a38a"],
        fort: ["#a9a88e", "#b3a77c", "#7a9c4c", "creepers"],
        cover: "#6aa84a",
        climbs: 1.4,
        tree: (which) => [[roofTree, domeTree, banana, treeFern][which % 4](which), { size: tall(which, [0.9, 0.9, 0.8, 0.84][which % 4]), tint: of(["#4f9a44", "#6bb04a", "#3f8a4a", "#86b84a"], which * 5) }],
        isles: [
            () => [[lostPyramid(), 0, -0.02, { size: 0.36, tint: "#5fa64a" }], [fern(1), -0.6, 0.36, { size: 0.8, tint: "#6bb04a" }], [fern(2), 0.6, 0.3, { size: 0.7, tint: "#4f9a44" }]],
            () => [[stoneHead(), 0.08, 0.02, { size: 0.6 }], [treeFern(1), -0.5, 0, { size: 0.76, tint: "#5fa64a" }], [banana(0), 0.6, -0.1, { size: 0.6, tint: "#86b84a" }]],
            () => [[hutOnStilts(), 0.1, -0.02, { size: 0.62 }], [banana(1), -0.54, 0.1, { size: 0.76, tint: "#79b84a" }], [fern(0), 0.5, 0.46, { size: 0.8, tint: "#5fa64a" }]],
            () => [[roofTree(1), -0.16, -0.2, { size: 0.86, tint: "#4f9a44" }], [domeTree(2), 0.36, -0.06, { size: 0.68, tint: "#6bb04a" }], [treeFern(0), -0.42, 0.24, { size: 0.6, tint: "#86b84a" }], [mangrove(2), 0.56, 0.6, { size: 0.5, tint: "#5fa64a", z: 0 }]],
        ],
        corners: () => [[karst(0), 30, 128, { size: 0.42 }], [footbridge(3, 130), 1868, 128, { size: 0.86, turn: 0.86, z: 16 }], [karst(1), 1888, 966, { size: 0.36 }], [lostPyramid(), 20, 966, { size: 0.3, tint: "#5fa64a" }], ...([[60, 118], [20, 180], [1846, 996], [76, 1004], [48, 930], [1896, 906], [1908, 186]] as const).map(([x, y]): Thing => [mangrove(x), x, y, { size: 0.7, tint: x % 4 ? "#5fa04a" : "#78b04c", z: 0 }])],
    },
    desert: {
        deeps: ["#e4d5a0", "#97cbbb", "#4aa3bd", "#1f78ae", "#0f5f9c", "#0a4f8a"],
        bed: ["#2a7a68", "#cf8a6c", "#d3a468", "#a88484"],
        sunken: sunkenColumns,
        foam: "#fbfdf4",
        mood: { tint: [1.05, 1, 0.93] },
        rungs: [[1.16, -8, "sand", "#b98a5c"], [1.03, -1.4, "sand", "#c4956a"], [0.95, 1.6, "sand", "#d6a876"], [0.82, 4.4, "sand", "#e6bd8a"], [0.66, 7, "sand", "#e9bc82"], [0.4, 10, "sand", "#e0a96d"], [0, 11.4, "sand", "#e0a96d"]],
        stones: ["#c06a43", "#a85a3a", "#cf8152"],
        fort: ["#d9a468", "#e2b57c", "#f4ead6", "dome"],
        cover: "",
        climbs: 2,
        tree: (which) => [which % 3 === 0 ? boulders(which) : which % 3 === 1 ? saguaro(which) : covePalm(which % 3), { size: tall(which, [0.62, 0.5, 0.8][which % 3]), tint: "#6aa84a" }],
        isles: [
            () => [...([[-0.66, 0.5, 0, 0.2], [-0.3, 0.74, 1, 0.5], [0.02, 0.5, 2, 0], [0.4, 0.66, 0, 2.9], [0.06, 1.02, 1, 2.6], [-0.5, 1.04, 2, -0.2], [0.62, 1.04, 0, 0.3], [0.96, 0.62, 2, 2.7]] as const).map(([x, y, which, turn]): Thing => [wader(which), x, y, { size: 0.8 + 0.1 * (which % 2), turn }]), [covePalm(2), 0.1, -0.36, { size: 0.84, tint: "#62a84a" }], [covePalm(1), -0.34, -0.1, { size: 0.66, tint: "#7cb84e" }], [agave(0), 0.56, -0.2, { size: 0.46 }]],
            () => [[boulders(2), -0.04, -0.14, { size: 0.86 }], [saguaro(2), 0.56, 0.2, { size: 0.5 }], [boulders(3), -0.52, 0.3, { size: 0.42 }]],
            () => [[covePalm(0), -0.4, -0.1, { size: 0.84, tint: "#6aa84a" }], [covePalm(1), 0.36, -0.28, { size: 0.76, tint: "#80b84e" }], [camel(), 0.06, 0.38, { size: 0.62 }]],
            () => [[boulders(0), -0.3, -0.1, { size: 0.76 }], [boulders(1), 0.36, 0.1, { size: 0.6 }], [saguaro(4), -0.02, 0.46, { size: 0.46 }], [agave(2), 0.5, -0.36, { size: 0.42 }]],
        ],
        corners: () => [[limeTown(), 38, 122, { size: 0.92 }], [covePalm(1), 8, 186, { size: 0.7, tint: "#6aa84a" }], [boulders(1), 1884, 132, { size: 0.94 }], [boulders(4), 1840, 90, { size: 0.7 }], [saguaro(1), 1910, 184, { size: 0.5 }], [longBoat(5), 46, 990, { size: 0.34, turn: -0.5, tint: "#c96a4a", other: "#f4ead6" }], [covePalm(2), 10, 938, { size: 0.76, tint: "#80b84e" }], [longBoat(5), 1868, 988, { size: 0.32, turn: -2.5, tint: "#4f86a6", other: "#f0dcb8" }], [camel(), 1896, 926, { size: 0.6, turn: 2.8 }]],
    },
};

const isReef = ({ radius }: Pillar): boolean => radius <= 28;

const layReef = (toys: Diorama, { stones, foam, climbs }: Land, isle: Pillar, which: number): void => {
    for (const [across, down, size] of [[-12, 4, 0.72], [13, 5, 0.66], [1, -6, 1.02]]) {
        const [grown, kind] = [size * (0.92 + 0.2 * luck(which, across)), which + across + 20];
        const isSnowy = climbs === 3;
        toys.put(isSnowy ? snowRock(kind) : rock(kind), isle.x + across, isle.y + down, { size: grown * (isSnowy ? 0.66 : 1), turn: which * 1.7 + across, z: -5, tint: isSnowy ? "#ffffff" : of(stones, kind) });
    }
    froth(toys.loose, loopOf(isle, 1, 30), 0.4, 1.8, (_, x, y) => 1.4 + 6 * Math.max(0, lumps(x / 12, y / 11, 4) + 0.36), true, foam);
};

const rolesOf = (isles: readonly Pillar[]): readonly (Pillar | undefined)[] & { readonly 0: Pillar } => {
    const [first, ...rest] = isles.filter((isle) => !isReef(isle));
    const sorted = rest.toSorted((one, other) => other.radius - one.radius);
    return [first, sorted[0], sorted.length > 1 ? sorted[sorted.length - 1] : undefined];
};

const fortress = ({ stones, fort, climbs }: Land): Thing[] => [
    [seaFort(...fort), 0, 0.05, { size: 1.12 }],
    [house(2), 0.15, 0.02, { size: 0.42, z: 11, tint: "#f1e6d2", other: climbs === 3 ? "#e9f0f6" : fort[3] === "creepers" ? "#8b6a45" : "#c4603f" }],
    ...([[0.57, -0.42, -0.72], [-0.57, -0.42, Math.PI + 0.72], [0.58, 0.41, 0.6], [-0.58, 0.41, Math.PI - 0.6]] as const).map(([x, y, turn]): Thing => [cannon(0), x, y, { size: 0.36, turn, z: 31 }]),
    ...([[-0.78, 0.22, 0.5], [0.84, -0.1, 0.42], [-0.36, 0.74, 0.4], [0.46, 0.76, 0.52]] as const).map(([x, y, size]): Thing => [rock(x * 90), x, y, { size, turn: x * 90, tint: of(stones, x * 90) }]),
];
const dressed = (land: Land, isle: Pillar, roles: ReturnType<typeof rolesOf>, which: number, turn: number): readonly Thing[] => {
    if (isle === roles[0]) return fortress(land);
    if (isle === roles[2]) return land.climbs === 3 ? [[tent(), -0.28, -0.24, { size: 1.06, turn: 0.4, tint: "#d8563f" }], [pine(2, true), 0.5, -0.34, { size: 0.6, tint: "#4f8a62" }], [campfire(), 0.42, 0.3, { size: 0.32 }]] : [[hut(0), -0.24, -0.2, { size: 0.86, turn: 0.2 }], [drift(1), 0.5, 0.52, { size: 0.42, turn: 0.5 }], [campfire(), 0.4, 0.34, { size: 0.3 }]];
    if (isle !== roles[1]) return land.isles[turn % land.isles.length]();
    const [tree, stand] = land.tree(which);
    return [[landingStage(46), -0.86, 0.26, { size: 1, z: 0 }], [hullHouse(land.cover), 0.12, -0.04, { size: 0.94 }], [barrel(), 0.02, 0.62, { size: 0.9 }], [barrel(), 0.42, 0.56, { size: 0.84 }], [barrel(), 0.56, 0.4, { size: 0.9 }], [tree, -0.5, -0.42, { ...stand, size: (stand.size ?? 1) * 0.8 }]];
};

const layCoast = (toys: Diorama, land: Land, isles: readonly Pillar[], shore: readonly Flat[]): void => {
    toys.floor = -14;
    const field = seaOf(isles, shore);
    layDeep(toys, land.deeps, field);
    layBed(toys, land.bed, land.sunken, (x, y) => sampled(field, x, y));
    layLace(toys, isles, shore, 0.62);
    layShore(toys, land, shore);
    toys.rises.push((x, y) => isles.reduce((high, isle) => (isReef(isle) ? high : Math.max(high, groundOf(land, isle, x, y))), 0));
    const roles = rolesOf(isles);
    let turn = Math.floor(roles[0].x) % land.isles.length;
    for (const [which, isle] of isles.entries()) {
        const { x, y, radius } = isle;
        if (isReef(isle)) {
            layReef(toys, land, isle, which);
            continue;
        }
        layIslet(toys, land, isle);
        for (const [thing, across, down, { size = 1, ...stand } = {}] of dressed(land, isle, roles, which, turn)) toys.put(thing, x + across * radius, y + down * radius, { ...stand, size: size * (isle === roles[0] ? radius / 84 : radius / 58) });
        if (!roles.includes(isle)) turn++;
        for (let pebble = 0; pebble < 7; pebble++) {
            const [around, share] = [luck(which, pebble) * whole, 0.76 + 0.16 * luck(pebble, which + 3)];
            if (land.climbs === 3) toys.put(snowRock(pebble), x + Math.cos(around) * radius * 0.95, y + Math.sin(around) * radius * 0.95, { size: (0.24 + 0.34 * luck(which + 5, pebble)) * (radius / 58), turn: around, z: 0 });
            else if (pebble % 3) toys.put(rock(pebble), x + Math.cos(around) * radius * share, y + Math.sin(around) * radius * share, { size: 0.12 + 0.14 * luck(which + 5, pebble), turn: around, tint: of(land.stones, pebble) });
            else if (land.climbs < 2) toys.put(tuft(), x + Math.cos(around) * radius * 0.56, y + Math.sin(around) * radius * 0.56, { size: 1 + luck(which, pebble), tint: land.rungs[7][3] });
        }
    }
    for (const [thing, x, y, stand] of land.corners()) toys.put(thing, x, y, { z: 5 * land.climbs, ...stand });
    if (land.climbs === 3) for (const [pack, [x, y]] of ([[300, 92], [628, 86], [1090, 96], [1560, 90], [236, 1000], [742, 994], [1190, 1002], [1608, 992]] as const).entries()) for (let ice = 0; ice < 5 + (pack % 3); ice++) {
        const [turn, out] = [ice * 2.4 + pack, Math.sqrt(ice) * 24];
        toys.put(floe(pack + ice), x + Math.cos(turn) * out * 1.9, y + Math.sin(turn) * out * 0.34, { size: (ice ? 0.95 - 0.11 * ice : 1.25) * (0.8 + 0.4 * luck(pack, ice)), turn: pack * 1.7 + ice, z: 0 });
    }
    for (let x = -10, which = 0; x < 1940; which++) {
        for (const isLow of [false, true]) {
            if (!isLow && (x < 90 || x > 1830)) continue;
            const [thing, { size = 1, ...stand }] = land.tree(which * 2 + Number(isLow) + 1);
            toys.put(thing, x + 20 * luck(which, 2), isLow ? 1058 + 18 * luck(which, 4) : 22 + 26 * luck(which, 6), { ...stand, size: size * (isLow ? 0.72 : 1), turn: which * 1.3, z: 8 * (isLow ? 1 : land.climbs) });
        }
        x += 42 + 62 * luck(which, 9);
    }
};

const hermits = [false, true].map((isCold) => [0, 1].map((step): Wanted => ({ key: `broad hermit ${isCold} ${step}`, box: [44, 64, 16], build: (toys) => toys.put(person({ legs: "stand", arms: step ? "cheer" : "wave", ...(isCold ? { wears: "trousers", shirt: "#b5483f", trousers: "#4a4f63", head: "beanie", hat: "#e0b04a" } : { wears: "robe", shirt: "#a8794c", head: "straw", hat: "#e2c069" }), beard: "full", hair: "#e6e0d2" }), 0, 0, { size: 1.02, turn: step * 0.24, z: 0 }) })));
const gulls = Array.from({ length: gullPhases }, (_, phase): Wanted => ({ key: `gull ${phase}`, box: [110, 110], build: gull(phase), floats: true }));
const [whales, shoals] = [deepWhale, shoal].map((swimmer) => Array.from({ length: swimPhases }, (_, phase) => swimmer(phase)));

export const drawCoast = (context: Paint, coast: string, isles: readonly Pillar[], rim: readonly Flat[], now: number): boolean => {
    const land = lands[coast];
    if (!drawToyLayer(context, "broadside", `${coast} ${JSON.stringify(isles)}`, (toys) => layCoast(toys, land, isles, bulged(rim)), land.mood)) return false;
    keepToys(context, [ironBall, drop], 1, true);
    const base = context.globalAlpha;
    const [first, tavern, hermit] = rolesOf(isles);
    const isWhale = land.climbs === 3;
    for (const swimmer of isWhale ? [0] : [0, 1, 2]) {
        const at = (when: number): Flat => [960 + 760 * Math.sin(when / 23000 + swimmer * 2.2), 540 + 290 * Math.sin(when / 14300 + swimmer * 3.7)];
        const [[x, y], [toX, toY]] = [at(now), at(now + 400)];
        const free = isles.reduce((least, isle) => Math.min(least, Math.hypot(x - isle.x, y - isle.y) - isle.radius), Infinity);
        context.globalAlpha = base * 0.34 * smooth(50, isWhale ? 190 : 120, free);
        if (free > 50) showToy(context, (isWhale ? whales : shoals)[Math.floor(now / (isWhale ? 640 : 260)) % swimPhases], x, y, { turn: Math.atan2(toY - y, toX - x), size: isWhale ? 1 : 0.8, others: () => (isWhale ? whales : shoals) });
    }
    for (const [place, isle] of isles.entries()) {
        if (isReef(isle)) continue;
        for (const late of [0, 0.5]) {
            const share = (now / 5200 + late + isle.x / 700) % 1;
            context.globalAlpha = base * 0.62 * Math.sin(share * Math.PI);
            showToy(context, surfs[place % 3], isle.x, isle.y, { size: (isle.radius * 1.045 + 28 - share * 24) / 100, turn: place, others: () => surfs });
        }
    }
    context.globalAlpha = base;
    const grown = first.radius / 84;
    flagToy(context, "#d8473f", first.x - 13 * grown, first.y - (land.fort[3] === "creepers" ? 50 : 58) * grown, now, { wide: 30, high: 17, drop: 16 });
    if (tavern) drawPlume(context, steam, tavern.x + tavern.radius * 0.5, tavern.y - tavern.radius * 0.88, now, 0.3 * (tavern.radius / 58));
    if (hermit) {
        drawPlume(context, steam, hermit.x + hermit.radius * 0.36, hermit.y + hermit.radius * 0.1, now + 900, 0.26);
        const own = hermits[Number(isWhale)];
        const { key, box, build } = own[now % 4200 < 1900 ? Math.floor(now / 210) % 2 : 0];
        drawToy(context, key, hermit.x - 2, hermit.y + hermit.radius * 0.42 - 8, box, build, { steady: true, others: () => own });
    }
    return true;
};

export const drawSurf = (context: Paint, strength: number, x: number, y: number, reach: number): boolean => {
    const base = context.globalAlpha;
    context.globalAlpha = base * clamp(strength * 1.5, 0, 1);
    const isDrawn = showToy(context, surfs[Math.round(x) % 3], x, y, { size: reach / 100, turn: y, others: () => surfs });
    context.globalAlpha = base;
    return isDrawn;
};

const cycled = (beat: number, count: number): number => ((Math.floor((beat / whole) * count) % count) + count) % count;
export const drawSeaGull = (context: Paint, x: number, y: number, turn: number, beat: number): boolean => showToy(context, gulls[cycled(beat, gullPhases)], x, y, { turn, size: 0.8, others: () => gulls });

export const drawEddy = (context: Paint, { x, y }: Point, now: number, grown: number): boolean => {
    context.save();
    context.globalAlpha *= 0.72;
    const isDrawn = showToy(context, eddy, x, y, { turn: now / 620, size: grown });
    context.restore();
    return isDrawn;
};
export const drawFogBank = (context: Paint, { x, y, radius }: Pillar, now: number, shown: number): boolean => {
    if (!hasToys()) return false;
    context.save();
    context.globalAlpha = shown * 0.85;
    for (const [ring, [count, out, reach]] of ([[10, 0.68, 0.48], [6, 0.36, 0.6], [1, 0, 0.72]] as const).entries()) for (let puff = 0; puff < count; puff++) {
        const turn = (puff / count) * whole + ring + (now / 24000) * (ring % 2 ? -1 : 1);
        drawPuff(context, ["#e6eef3", "#93a8b9"], puff + ring, x + Math.cos(turn) * out * radius, y + Math.sin(turn) * out * radius, radius * reach * (1 + 0.06 * Math.sin(now / 1700 + puff * 2)), 0.6 * Math.sin(puff * 2 + now / 9000));
    }
    context.restore();
    return true;
};
const arms = [-1, 1].map((side) => Array.from({ length: armPoses }, (_, pose) => tentacle(side, pose)));
export const drawTentacle = (context: Paint, x: number, y: number, side: number, up: number, now: number): boolean => {
    const poses = arms[side > 0 ? 1 : 0];
    return showToy(context, poses[up < 0.94 ? clamp(Math.round((up - 0.22) / 0.22), 0, 3) : 4 + cycled(now / 150, 4)], x, y, { others: () => poses });
};

const ironBall = flatToy("broad ball", [34, 34], (mould) => mould.ball({ kind: "enamel", colour: "#343a42" }, 0, 0, 0, 12));
export const drawIronBall = (context: Paint, x: number, y: number, reach: number): boolean => showToy(context, ironBall, x, y, { size: reach / 12 });
export const drawMuzzle = (context: Paint, x: number, y: number, reach: number, left: number): boolean => {
    if (!hasToys()) return false;
    lightUp(context, [x, y, 30], 120 + reach * 8, "#ffc878", 5 * left);
    const base = context.globalAlpha;
    context.globalAlpha = base * left;
    drawPuff(context, "#e9e6dc", Math.round(x + y), x, y, reach * 1.4, x + y);
    context.globalAlpha = base;
    return true;
};
export const drawShipSmoke = (context: Paint, x: number, y: number, now: number, size: number): boolean => {
    if (!hasToys()) return false;
    drawPlume(context, steam, x, y, now, size * 0.44);
    return true;
};

const powderSmoke = "#5b5f66";
export const drawBang = (context: Paint, x: number, y: number, reach: number, share: number): boolean => {
    if (!hasToys()) return false;
    drawPoof(context, powderSmoke, x, y, reach, share);
    if (share < 0.45) fireball(context, x, y, reach * (0.5 + share), 1 - share / 0.45);
    return true;
};

export { hullLine as planked };
const level: Partial<Mood> = { lamp: [-0.1, 0.5, 0.86] };
const guns = flatToy("broad guns", [82, 26, -8], (mould) => { for (const x of [-28, 0, 28]) mould.tube({ kind: "enamel", colour: "#2b2f36" }, [[x, -10, 0], [x, 5, 0], [x, 5.2, 0], [x, 8, 0]], (share) => (share > 0.5 ? 5 : 3.6), 9); });
const fleets = new Map<string, { hulls: Wanted[]; flags: Wanted[] }>();
const fleetOf = (slot: number, colour: string): { hulls: Wanted[]; flags: Wanted[] } => {
    const key = `${slot % 5} ${colour}`;
    const known = fleets.get(key) ?? { hulls: [0, 1, 2].map((harm) => flatToy(`broad ship ${key} ${harm}`, [172, 100, 0, 4], (mould) => warship(mould, slot, colour, harm, colour === playerColours[8]))), flags: Array.from({ length: pennants }, (_, step) => pennantOf(colour, step)) };
    fleets.set(key, known);
    return known;
};
export const drawHull = (context: Paint, slot: number, colour: string, planks: number, now: number, recoil: number): boolean => {
    const { hulls, flags } = fleetOf(slot, colour);
    let isKept = false;
    inMood(level, () => (isKept = keepToys(context, [...hulls, ...flags, ...wakes, guns], 1, true)), true);
    if (!isKept) return false;
    inMood(level, () => {
        const base = context.globalAlpha;
        context.globalAlpha = base * 0.7;
        showToy(context, wakes[Math.floor(now / 170 + slot) % wakes.length], 0, 0);
        context.globalAlpha = base;
        for (const side of [-1, 1]) {
            context.save();
            context.scale(1, side);
            showToy(context, guns, 0, 24 - recoil * 6);
            context.restore();
        }
        showToy(context, flags[Math.floor(now / 110 + slot * 2) % pennants], -50, 0);
        showToy(context, hulls[3 - clamp(planks, 1, 3)], 0, 0);
    }, true);
    return true;
};

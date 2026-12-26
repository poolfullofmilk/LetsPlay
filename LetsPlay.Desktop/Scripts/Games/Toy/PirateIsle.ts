import type { Board } from "../TreasureTrail/Map.ts";
import type { Diorama } from "./Diorama.ts";
import type { Isle, IsleLook } from "./Isle.ts";
import { blend, chance, colourOf, froth, layIsle, mesa, pick, seaLevel, smooth } from "./Isle.ts";
import { bird, cat, hen } from "./Beasts.ts";
import { cannon } from "./CourtLand.ts";
import { sunflower } from "./GardenLand.ts";
import { barrel, cabbage, castle, coveBoot, covePalm, coveStone, crate, hookLamp, hut, lighthouse, mill, pumpkin, scarecrow, sheep, skull, stall, torch, volcano, wake, well, wheat } from "./IsleModels.ts";
import { campTent } from "./LostTempleModels.ts";
import { hibiscus, pelican, wreck } from "./LagoonLand.ts";
import { boat, bush, church, curve, flower, house, lampPost, model, mushroom, oak, pine, rock, tree, tuft } from "./Models.ts";
import type { Flat, Mould, Skin } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { archRock, dinghy, seal } from "./Obstacles.ts";
import { bale, barn, stoneLantern, streetLamp } from "./Outdoors.ts";
import { bottle } from "./Seaside.ts";
import { drift, fishBox, marram, netRack, thrift, timbers } from "./Shores.ts";
import { layBridge } from "./TrailToys.ts";

const [meadow, sunny, shady, hay, lime, jungle, dune] = ["#7fbf45", "#a5cf52", "#4f9440", "#c9c65a", "#b4d84a", "#46a358", "#c3c878"].map(colourOf);

const look: IsleLook = {
    shore: 150,
    beach: (x, y) => 24 + 30 * (lumps(x / 96, y / 96, 2.5) + 0.35),
    grass: (x, y) => {
        const plain = blend(meadow, sunny, smooth(-0.25, 0.4, lumps(x / 130, y / 130, 4.5)));
        const wood = smooth(280, 120, Math.hypot(x - 60, y - 160)) + smooth(200, 90, Math.hypot(x - 300, (y - 120) * 1.6));
        const field = Math.max(smooth(190, 90, Math.hypot(x - 250, y - 690)), smooth(170, 90, Math.hypot(x - 450, (y - 756) * 1.3)), smooth(130, 70, Math.hypot(x - 40, y - 680)));
        const west = blend(blend(plain, shady, Math.min(0.8, wood)), hay, field * (0.5 + 0.5 * lumps(x / 40, y / 40, 7.5)));
        const tropic = blend(jungle, lime, smooth(-0.3, 0.3, lumps(x / 88, y / 74, 9.5)));
        return blend(blend(west, dune, 0.7 * smooth(820, 900, y) * smooth(470, 620, x) * smooth(1560, 1440, x)), tropic, smooth(1440, 1560, x) * smooth(500, 600, y));
    },
    sand: ["#f3dcab", "#d9b27c"],
    road: ["#e6c795", "#b98d5c"],
    paving: ["#e9dcc2", "#d8c4a2", "#c9b79a", "#e0c9a4", "#bfb3a2"],
    sea: [
        [0, "#a9efdf"],
        [16, "#74e0da"],
        [44, "#35c1d3"],
        [90, "#1fa0cd"],
        [170, "#1c80be"],
        [320, "#1c65a8"],
    ],
    foam: "#f7fffb",
    bumps: 11,
    shoals: [[1030, 326, 1], [1062, 344, 0.7], [1446, 226, 1.1], [1476, 241, 0.66], [822, 420, 0.8], [1000, 806, 0.9], [1034, 816, 0.6], [1880, 566, 0.9], [736, 70, 1.3], [770, 88, 0.8], [1396, 706, 0.8], [560, 1050, 1], [1716, 236, 1]],
};

const greens = ["#5aa640", "#6fb848", "#87c24c", "#4a9448", "#9acb52", "#3f8a4c"];
const deep = ["#3f8a46", "#4a9a48", "#357a44", "#5aa448", "#2f7048"];
const blooms = ["#ff7d9c", "#ffd23f", "#ffffff", "#b58cff", "#ff9a4a", "#6fc3ff"];
const greys = ["#b9b0a4", "#a89f98", "#c8bca8", "#9c958f"];

const growPalm = (toys: Diorama, x: number, y: number, size: number, variant: number): void =>
    toys.grow(covePalm(variant), x, y, { size, turn: (chance(x, y, 4) - 0.5) * (variant === 2 ? 0.8 : 5), tint: ["#5cb84a", "#8cc84c", "#4aa552", "#74c24c", "#9bd04a", "#58b04e"][variant + (chance(x, y, 5) > 0.5 ? 1 : 0)], leaning: (chance(x, y, 6) - 0.5) * 0.24 });

const plant = (toys: Diorama, x: number, y: number, kind: "wood" | "park" | "coast"): void => {
    const [which, variant, size, turn] = [chance(x, y, 1), Math.floor(chance(x, y, 2) * 4), 0.78 + 0.46 * chance(x, y, 3), chance(x, y, 4) * 6.3];
    const tone = (variant / 4 + Math.round(chance(x, y, 5))) / 2;
    const leaning = (chance(x, y, 6) - 0.5) * 0.16;
    if (kind === "coast") return growPalm(toys, x, y, size * 1.04, Math.floor(which * 5));
    if (kind === "wood") {
        if (which < 0.36) return toys.grow(pine(variant), x, y, { size: size * 1.05, turn, tint: pick(deep, tone), leaning });
        if (which < 0.52) return toys.grow(oak(variant), x, y, { size, turn, tint: pick(deep, tone), leaning });
        if (which < 0.87) return toys.grow(tree(variant), x, y, { size, turn, tint: pick(greens, tone), leaning });
        return toys.grow(tree(variant), x, y, { size: size * 0.92, turn, tint: pick(["#f0a03c", "#e8783c", "#f3c84a", "#f6a8c4"], tone), leaning });
    }
    if (which < 0.34) return toys.grow(tree(variant), x, y, { size: size * 0.9, turn, tint: pick(greens, tone), leaning });
    if (which < 0.52) return toys.grow(oak(variant), x, y, { size: size * 0.86, turn, tint: pick(greens, tone), leaning });
    if (which < 0.6) return toys.grow(tree(variant), x, y, { size: size * 0.8, turn, tint: "#f6a8c4", leaning });
    toys.put(bush(variant), x, y, { size: size * 1.1, turn, tint: pick(greens, tone) });
};

const patch = (toys: Diorama, x: number, y: number, wide: number, tall: number, turn: number, crop: (variant: number) => Mould, tints: readonly string[], gap: readonly [across: number, down: number], size = 1): void => {
    const { loose } = toys;
    const frame = placed(moved(x, y, 0.4), spun(turn));
    loose.within(frame, () => {
        loose.box({ kind: "sand", colour: "#94643c" }, 0, 0, -4, wide, tall, 7, 3);
        for (let row = 0; row * gap[1] < tall - 10; row++) loose.tube({ kind: "sand", colour: "#a87446" }, [[-wide / 2 + 6, -tall / 2 + 8 + row * gap[1], 2.6], [wide / 2 - 6, -tall / 2 + 8 + row * gap[1], 2.6]], 3.2, 8);
        for (const side of [-1, 1]) {
            for (let post = 0; post <= Math.round(wide / 24); post++) loose.box({ kind: "wood", colour: "#c99a62" }, -wide / 2 + (post * wide) / Math.round(wide / 24), side * (tall / 2 + 3), -2, 3, 3, 12, 0.8);
            loose.box({ kind: "wood", colour: "#dcb27a" }, 0, side * (tall / 2 + 3), 5, wide + 4, 1.8, 2.6, 0.6);
        }
    });
    for (let row = 0; row * gap[1] < tall - 10; row++)
        for (let place = 0; place * gap[0] < wide - 14; place++) {
            const [atX, atY] = [-wide / 2 + 9 + place * gap[0] + chance(place, row + x, 1) * 3, -tall / 2 + 8 + row * gap[1] + chance(place, row + y, 2) * 2];
            const share = chance(place + x, row, 3);
            toys.put(crop(Math.floor(chance(place, row + x, 5) * 3)), x + Math.cos(turn) * atX - Math.sin(turn) * atY, y + Math.sin(turn) * atX + Math.cos(turn) * atY, { size: size * (0.82 + 0.34 * share), turn: share * 6, tint: pick(tints, chance(place, row + y, 4)), z: 4 });
        }
};

const spiralShell = (): Mould => model("shell", (mould) => mould.lathe({ kind: "enamel", colour: "#ffffff", tint: 1 }, 0, 0, 0, eased([[0, 0], [5, 0], [3, 4], [0, 6]], 1.4), 9));
export const starfish = (): Mould => model("starfish", (mould) => {
    for (let arm = 0; arm < 5; arm++) mould.within(spun((arm / 5) * Math.PI * 2), () => mould.tube({ kind: "clay", colour: "#ffffff", tint: 1 }, [[0, 0, 1.4], [8, 0, 1]], (share) => 2.7 - 1.7 * share, 8));
});
export const parasol = (): Mould => model("parasol", (mould) => {
    mould.within(spun(0.24, 1), () => {
        mould.post({ kind: "wood", colour: "#d9a566" }, 0, 0, -2, 1.1, 42, 0.5);
        for (let part = 0; part < 8; part++) mould.sheet({ kind: "cloth", colour: "#ffffff", tint: part % 2 ? 1 : 2 }, 5, 7, (across, down) => {
            const turn = ((part + across) / 8) * Math.PI * 2;
            return [Math.cos(turn) * down * 24, Math.sin(turn) * down * 24, 41 - 11 * down ** 1.8 - Math.sin(across * Math.PI) * down * 1.6];
        });
        mould.ball({ kind: "enamel", colour: "#f0c04a" }, 0, 0, 42, 1.8);
    });
});

const flag = (toys: Diorama, x: number, y: number, colour: string): void =>
    toys.upright(x, y, toys.heightAt(x, y), () => {
        toys.loose.post({ kind: "wood", colour: "#d9a566" }, 0, 0, 0, 1.3, 42, 0.5);
        toys.loose.sheet({ kind: "cloth", colour }, 12, 4, (across, down) => [across * 22, Math.sin(across * 6) * 2.4 * across, 41 - down * 13 - across * 2]);
    });

const shoreThings = (toys: Diorama, isle: Isle): void => {
    const { loose } = toys;
    const lay = (x: number, y: number, shape: () => void, turn = 0) => {
        const [slantX, slantY] = [[12, 0], [0, 12]].map(([aside, down]) => (toys.heightAt(x + aside, y + down) - toys.heightAt(x - aside, y - down)) / 24);
        loose.within(placed([1, 0, 0, x, 0, 1, 0, y, slantX, slantY, 1, toys.heightAt(x, y)], sized(1, 1, 0.8), spun(turn)), shape);
    };
    for (const [x, y, turn, one, other] of [[806, 966, 0.3, "#e8453c", "#fff3dc"], [1078, 868, -0.4, "#2f8fd6", "#fff3dc"], [1674, 282, 0.2, "#f5a623", "#fff3dc"]] as const) {
        toys.put(parasol(), x, y, { turn, tint: one, other });
        lay(x + 21, y + 13, () => {
            loose.box({ kind: "cloth", colour: one }, 0, 0, 0, 15, 30, 1.6, 0.7);
            loose.box({ kind: "cloth", colour: other }, 0, 0, 0.5, 5, 30.2, 1.5, 0.6);
        }, turn + 0.4);
    }
    lay(884, 980, () => {
        for (const [x, y, reach, high] of [[0, 0, 7, 13], [-10, 3, 5, 9], [10, 4, 5, 10], [2, 9, 4.4, 7]]) {
            loose.lathe({ kind: "sand", colour: "#e6c184" }, x, y, 0, eased([[0, 0], [reach, 0], [reach * 0.8, high], [0, high]], 1), 16);
            loose.lathe({ kind: "sand", colour: "#efcf96" }, x, y, high, eased([[0, 0], [reach * 0.86, 0], [0.6, reach * 1.3], [0, reach * 1.3]], 0.8), 14);
        }
        loose.sheet({ kind: "cloth", colour: "#e8453c" }, 6, 3, (across, down) => [across * 8, 0, 29 - down * 5]);
        loose.post({ kind: "wood", colour: "#8a5a34" }, 0, 0, 20, 0.6, 9, 0.3);
    });
    [[820, 1012, "#ff8a5c"], [1192, 1006, "#ffb23e"], [560, 962, "#ff7d9c"], [1350, 256, "#ff8a5c"], [966, 572, "#ffb23e"], [1760, 962, "#ff7d9c"], [676, 214, "#ff8a5c"]].forEach(([x, y, tint], place) => toys.put(place % 3 ? starfish() : spiralShell(), ...ashore(isle, Number(x), Number(y), 12), { tint: String(tint), turn: place * 1.7, size: 0.9 + (place % 3) * 0.2 }));
    lay(1334, 356, () => {
        for (const turn of [0.75, -0.75]) loose.within(spun(turn), () => loose.box({ kind: "enamel", colour: "#e2303a" }, 0, 0, 0.4, 30, 7, 2.4, 1.1));
    }, 0.1);
    toys.upright(1303, 376, toys.heightAt(1303, 376), () => {
        loose.within(spun(0.34, 1), () => {
            loose.post({ kind: "wood", colour: "#c08a50" }, 0, 0, 6, 1.5, 28, 0.6);
            loose.box({ kind: "wood", colour: "#8a5a34" }, 0, 0, 33, 10, 2.6, 2.6, 0.8);
            loose.box({ kind: "metal", colour: "#c3cad2" }, 0, 0, -3, 10, 2.2, 13, 1);
        });
    });
};

const ashore = (isle: Isle, x: number, y: number, least: number): Flat => {
    let [atX, atY] = [x, y];
    for (let step = 0; step < 24 && isle.inland(atX, atY) < least; step++) {
        const [slopeX, slopeY] = [isle.inland(atX + 6, atY) - isle.inland(atX - 6, atY), isle.inland(atX, atY + 6) - isle.inland(atX, atY - 6)];
        const long = Math.hypot(slopeX, slopeY) || 1;
        [atX, atY] = [atX + (slopeX / long) * 4, atY + (slopeY / long) * 4];
    }
    return [atX, atY];
};

const palms = (toys: Diorama, isle: Isle): void => {
    ([[712, 336, 1], [742, 446, 0.92], [700, 184, 1.04], [728, 208, 0.82], [574, 148, 1], [724, 560, 0.9], [612, 960, 1.05], [640, 978, 0.84], [986, 1000, 1.06], [1016, 1010, 0.8], [1240, 1004, 1], [1486, 984, 1.02], [1460, 996, 0.8], [1640, 986, 1.08], [1836, 916, 1], [1862, 890, 0.82], [1880, 700, 1], [1384, 596, 0.94], [1390, 860, 1], [930, 862, 0.92], [1268, 356, 0.86], [1282, 260, 0.96], [1700, 372, 0.92], [1590, 268, 0.86], [866, 622, 0.9], [1090, 498, 0.8], [1196, 494, 0.74], [1812, 548, 0.72]] as const).forEach(([wantedX, wantedY, size], place) => {
        const [x, y] = ashore(isle, wantedX, wantedY, 17);
        growPalm(toys, x, y, size * 1.02, (place * 3 + 1) % 5);
        if (place % 4 === 1) toys.put(bush(place % 4), x + 16, y + 7, { size: 0.5, tint: pick(greens, chance(x, y, 2)), turn: place });
        if (place % 5 === 2) toys.put(rock(place % 4), x - 15, y + 8, { size: 0.5, tint: pick(greys, chance(x, y, 2)), turn: place });
    });
};

const beds = (toys: Diorama): void => {
    ([[176, 330, 26, 12, 0], [336, 322, 22, 14, 3], [206, 424, 34, 9, 1], [452, 276, 12, 20, 2], [470, 346, 20, 8, 4], [560, 374, 34, 9, 1], [610, 402, 16, 12, 0], [640, 470, 10, 24, 3], [452, 540, 12, 22, 4], [536, 628, 20, 8, 2], [352, 610, 26, 12, 5], [246, 506, 40, 10, 3], [330, 520, 22, 10, 0], [330, 760, 26, 10, 1], [540, 800, 18, 22, 5], [560, 716, 14, 20, 0], [252, 748, 24, 9, 4], [100, 560, 12, 26, 1], [96, 780, 14, 26, 0], [150, 940, 20, 12, 3], [454, 922, 14, 9, 5]] as const).forEach(([x, y, wide, tall, tone], bed) => {
        for (let bloom = 0; bloom < 6 + (bed % 4) * 2; bloom++) {
            const [out, turn] = [Math.sqrt(chance(bloom, bed, 1)), chance(bloom, bed, 2) * 6.3];
            const [atX, atY] = [x + Math.cos(turn) * out * wide, y + Math.sin(turn) * out * tall];
            toys.put(flower(bloom % 4), atX, atY, { size: 0.92 + 0.46 * chance(bloom, bed, 3), tint: blooms[(tone + (bloom % 5 === 4 ? 2 : 0)) % blooms.length], turn: bloom });
            if (bloom % 3 === 0) toys.put(tuft(), atX + 5, atY - 3, { size: 0.9, turn: bloom, tint: pick(greens, chance(bloom, bed, 4)) });
        }
        if (bed % 2) toys.put(bush(bed % 4), x + wide * 0.7, y - tall * 0.4, { size: 0.5 + 0.24 * chance(x, y, 5), turn: bed, tint: pick(greens, chance(x, y, 6)) });
    });
};

const village = (toys: Diorama): void => {
    const { loose } = toys;
    const cobbles: Skin = { kind: "stone", colour: "#d6c6a8" };
    loose.within(moved(530, 520, -1), () => loose.lathe({ kind: "sand", colour: "#d8b683" }, 0, 0, 0, eased([[52, -4], [50, 1.4], [0, 1.6]], 2), 48));
    for (let ring = 0; ring < 5; ring++)
        for (let place = 0; place < 7 + ring * 7; place++) {
            const turn = ((place + ring * 0.4) / (7 + ring * 7)) * Math.PI * 2;
            const reach = 11 + ring * 8.6;
            const share = chance(ring * 9 + place, 3, 1);
            loose.within(placed(moved(530 + Math.cos(turn) * reach, 520 + Math.sin(turn) * reach, 0.4), spun(turn)), () => loose.box({ ...cobbles, colour: pick(["#e2d4b8", "#cdbb9c", "#d8c8a8", "#c2b294"], share) }, 0, 0, 0, 7.2, 6.6 + share, 2.2, 1.3));
        }
    toys.put(well(), 530, 518, { size: 1, turn: 0.15 });
    for (const [x, y, variant, size, turn, tint, other] of [
        [468, 455, 0, 1.12, 0.12, "#fff1d6", "#d6462f"],
        [566, 436, 2, 1.08, -0.1, "#ffe0b0", "#3a7fc4"],
        [614, 520, 1, 1.1, -0.2, "#f7e9d2", "#e07b2a"],
        [588, 608, 3, 1.06, 0.1, "#fbe3c4", "#2f9a8c"],
        [474, 590, 2, 0.98, 0.16, "#fff1d6", "#b8425e"],
    ] as const) toys.put(house(variant), x, y, { size, turn, tint, other });
    toys.put(stall(0), 524, 570, { turn: 0.05, size: 0.92 });
    toys.put(stall(1), 566, 540, { turn: -0.35, size: 0.86 });
    toys.put(stall(2), 487, 522, { turn: 0.3, size: 0.86 });
    toys.put(lampPost(false, 40), 508, 484, {});
    toys.put(lampPost(false, 40), 226, 850, {});
    toys.put(streetLamp(2), 440, 566, { size: 0.42, tint: "#7a4f2c" });
    toys.put(stoneLantern(0), 452, 326, { size: 0.42 });
    toys.put(cat(0, "sit"), 552, 568, { size: 0.5, turn: -0.6 });
    toys.put(cannon(0), 340, 396, { size: 0.42, turn: -0.3 });
    toys.put(barrel(), 641, 548, {});
    toys.put(barrel(), 632, 556, { size: 0.86 });
    toys.put(crate(), 441, 474, { turn: 0.3 });
    toys.put(church(), 488, 310, { turn: -0.06, size: 0.92, tint: "#fff5e2", other: "#3f74b8" });
    toys.put(house(1), 58, 316, { size: 0.98, turn: 0.2, tint: "#f0dcc0", other: "#7a9a3c" });
    toys.put(house(3), 40, 508, { size: 1.02, turn: -0.14, tint: "#fff1d6", other: "#d9562f" });
};

const farm = (toys: Diorama): void => {
    const { loose } = toys;
    toys.mound({ kind: "grass", colour: "#97c94f" }, 288, 584, 62, 46, 22, 0.08);
    toys.put(mill(), 288, 584, { size: 1.05 });
    patch(toys, 398, 716, 104, 62, -0.5, wheat, ["#f0c648", "#f7d560", "#e2b23c"], [8.6, 9.4], 1.08);
    patch(toys, 484, 742, 66, 56, 0.22, cabbage, ["#8fcf4a", "#a9dc5c", "#76bb48"], [13, 13]);
    patch(toys, 420, 808, 74, 40, 0.18, pumpkin, ["#ffffff"], [15, 15], 0.94);
    patch(toys, 44, 702, 78, 62, 0.08, wheat, ["#e8d06a", "#f0dc80", "#d8bc50"], [9, 10]);
    patch(toys, 48, 622, 70, 48, -0.08, cabbage, ["#c86aa8", "#b85a9a", "#dc8abc"], [13, 13]);
    toys.put(scarecrow(), 452, 690, { turn: 0.2 });
    toys.put(barn(), 74, 800, { size: 0.62, turn: 0.16, tint: "#c4452f", other: "#6d5a55" });
    for (const [x, y, size, variant] of [[116, 822, 0.4, 0], [336, 762, 0.36, 1], [246, 690, 0.42, 0], [536, 706, 0.34, 1]] as const) toys.put(bale(variant), x, y, { size, turn: x });
    for (const [x, y, variant] of [[108, 846, 0], [124, 840, 1], [322, 640, 2]] as const) toys.put(hen(variant, variant === 1), x, y, { size: 0.46, turn: variant * 2 });
    for (const [x, y] of [[348, 800], [360, 806], [352, 814], [372, 798], [20, 660], [34, 664]] as const) toys.put(sunflower(x % 3), x, y, { size: 0.44, turn: (x % 5) * 0.2 - 0.4, tint: pick(["#ffd23f", "#ffb92e"], chance(x, y, 1)) });
    ([[236, 622, 2, -0.5], [262, 648, 0, 3.3], [350, 566, 1, -0.4]] as const).forEach(([x, y, variant, turn]) => toys.put(sheep(variant), x, y, { turn, size: 0.92 + 0.12 * chance(x, y, 3) }));
    for (const [x, y] of [[214, 540], [207, 562], [200, 584]]) loose.box({ kind: "wood", colour: "#c99a62" }, x, y, -2, 4, 4, 19, 1);
    for (const up of [7, 13]) loose.tube({ kind: "wood", colour: "#dcb27a" }, [[214, 540, up], [200, 584, up]], 1.4, 6);
    toys.upright(334, 622, toys.heightAt(334, 622), () => {
        loose.lathe({ kind: "cloth", colour: "#eac65c" }, 0, 0, 0, eased([[0, 0], [14, 0], [15, 9], [8, 22], [1, 27], [0, 27]], [0, 1, 5, 6, 1, 0], 5), 20);
        loose.tube({ kind: "wood", colour: "#8a5a34" }, [[13, 8, 0], [2, 6, 30]], 1, 6);
    });
};

const wood = (toys: Diorama): void => {
    const { loose } = toys;
    toys.put(campTent(), 84, 250, { size: 0.56, turn: -0.5 });
    for (const [x, y, turn] of [[112, 268, 0.4], [50, 262, 2.1]]) loose.within(placed(moved(x, y, toys.heightAt(x, y) + 4), spun(turn)), () => {
        loose.tube({ kind: "wood", colour: "#8a5f3f", along: 0 }, [[-15, 0, 0], [15, 0, 0.6]], 5.4, 12);
        for (const side of [-1, 1]) loose.ball({ kind: "wood", colour: "#e6c08a" }, side * 16.4, 0, 0.2, 1.6, 4.9, 4.9);
    });
    ([[116, 244, "#e2383a"], [62, 276, "#f08a2a"], [306, 128, "#e2383a"], [292, 134, "#f08a2a"]] as const).forEach(([x, y, tint], place) => toys.put(mushroom(place % 4), x, y, { size: 0.42 + 0.12 * (place % 3), tint }));
};

const totem = (): Mould => model("totem", (mould) => {
    for (const [place, colour] of ["#d8502f", "#2f9a8c", "#f0a828"].entries()) {
        const z = place * 17;
        mould.post({ kind: "wood", colour }, 0, 0, z, 9.4 - place * 0.8, 17.4, 2.4, 8.6 - place * 0.8);
        for (const side of [-1, 1]) {
            mould.ball({ kind: "enamel", colour: "#fff6e2" }, side * 3.8, 7.4 - place * 0.7, z + 11, 2.9, 2.2, 2.9);
            mould.ball({ kind: "enamel", colour: "#2b2430" }, side * 3.8, 9 - place * 0.7, z + 11, 1.4, 1.2, 1.6);
        }
        mould.box({ kind: "enamel", colour: "#fff6e2" }, 0, 7.8 - place * 0.7, z + 3, 8.4, 2.4, 3, 0.9);
    }
    for (const side of [-1, 1]) mould.within(placed(moved(side * 8, 0, 42), spun(side * -0.4, 1)), () => mould.box({ kind: "wood", colour: "#f0a828" }, side * 6, 0, -2, 15, 3, 6, 1.6));
    mould.lathe({ kind: "foliage", colour: "#5cb84a" }, 0, 0, 51, eased([[0, 0], [5, 1], [8, 9], [2, 5], [0, 12]], 1), 9);
});

const torches = [[1534, 700], [1626, 780], [1760, 838], [1548, 850], [700, 900], [1190, 896]] as const;
const pond = (toys: Diorama, x: number, y: number, wide: number, deep: number): void =>
    toys.swell(x, y, wide, deep, [[1.24, 0.6, { kind: "sand", colour: "#e2c08c" }], [1.1, 2.6, { kind: "sand", colour: "#e9cd9c" }], [1, 0.8, { kind: "sea", colour: "#7fe3dc" }], [0.6, 0.6, { kind: "sea", colour: "#36bdd2" }], [0, 0.6, { kind: "sea", colour: "#1f9ccb" }]].map(([share, up, skin]) => [share, Number(up) + 6, skin] as [number, number, Skin]), 0.14);

const falls = (toys: Diorama): void => {
    mesa(toys, 34, 398, 48, 24, 50, "#9a948c", "#6aa948", 5);
    pond(toys, 46, 440, 27, 12);
    toys.upright(44, 420, 2, () => {
        for (let strip = 0; strip < 5; strip++) toys.loose.sheet({ kind: "water", colour: strip % 2 ? "#d9f5fb" : "#9fdcf0" }, 4, 14, (across, down) => [(strip + across - 2.5) * (3.4 + 1.2 * down) + Math.sin(down * 5 + strip) * 0.8, 3 + 12 * down ** 0.5, 61 - 60 * down ** 1.8]);
    });
    for (const [x, y, size] of [[14, 436, 0.5], [80, 432, 0.42], [72, 452, 0.34]] as const) toys.put(rock(x % 4), x, y, { size, turn: x, tint: pick(greys, chance(x, y, 1)) });
};

const outpost = (toys: Diorama): void => {
    const { loose } = toys;
    const ground = (x: number, y: number) => toys.heightAt(x, y);
    pond(toys, 1582, 786, 34, 21);
    for (const [x, y, size] of [[1550, 798, 0.5], [1616, 774, 0.6], [1606, 804, 0.36], [1556, 770, 0.4]] as const) toys.put(rock(Math.floor(x) % 4), x, y, { size, tint: pick(greys, chance(x, y, 1)), z: 5, turn: x });
    toys.put(totem(), 1646, 838, { turn: 0.12, size: 0.96 });
    for (const [x, y] of torches) toys.put(torch(), x, y, { turn: x });
    toys.put(bird(1), 1558, 726, { size: 0.42, z: 44, turn: 0.4 });
    toys.upright(1656, 690, ground(1656, 690), () => {
        for (let stoneAt = 0; stoneAt < 9; stoneAt++) loose.blob({ kind: "stone", colour: "#a89f98" }, Math.cos((stoneAt / 9) * Math.PI * 2) * 13, Math.sin((stoneAt / 9) * Math.PI * 2) * 12, 1.4, 4, 3.6, 3, 0.4, stoneAt, 1.4, 12);
        for (const turn of [0.4, 1.5, 2.6]) loose.within(spun(turn), () => loose.tube({ kind: "wood", colour: "#7f5330" }, [[-10, 0, 1.6], [9, 0, 6]], 2.2, 8));
    });
    for (const [x, y, turn] of [[1628, 704, 0.9], [1684, 712, -0.8]] as const) loose.within(placed(moved(x, y, ground(x, y) + 4), spun(turn)), () => loose.tube({ kind: "wood", colour: "#a8703f" }, [[-13, 0, 0], [13, 0, 0]], 4.2, 10));
    for (const [x, y, size, variant] of [[1514, 814, 0.72, 4], [1716, 850, 0.7, 3], [1770, 770, 0.62, 4]] as const) growPalm(toys, x, y, size, variant);
    toys.put(dinghy(5), 1582, 652, { size: 0.36, turn: 0.24 });
    toys.put(timbers(), 1540, 634, { size: 0.36, turn: 0.1 });
    toys.put(barrel(), 1532, 748, {});
    toys.put(barrel(), 1541, 756, { size: 0.84 });
    toys.put(crate(), 1740, 716, { turn: 0.5 });
    toys.put(crate(), 1752, 726, { turn: 1.1, size: 0.78 });
    toys.put(barrel(), 1736, 732, { size: 0.9 });
    toys.upright(1738, 676, ground(1738, 676), () => {
        for (const x of [-19, 19]) loose.post({ kind: "wood", colour: "#8a5a34" }, x, 0, 0, 1.7, 28, 0.6);
        loose.tube({ kind: "cloth", colour: "#f2d9a0" }, curve([-19, 0, 26], [0, 0, 14], [19, 0, 26], 8), 0.8, 5);
        for (const [x, colour] of [[-11, "#e8453c"], [0, "#fff3dc"], [11, "#2f86d0"]] as const) loose.sheet({ kind: "cloth", colour }, 5, 6, (across, down) => [x + (across - 0.5) * 9, Math.sin(down * 3) * 1.2, 20 - down * 13]);
    });
};

const rockCoast = (toys: Diorama): void =>
    look.shoals.forEach(([x, y, size], place) => {
        toys.put(rock(place % 4), x, y, { size, turn: place * 1.7, tint: pick(greys, chance(x, y, 1)), z: -16 });
        toys.loose.within(moved(x + 2, y, -13), () => {
            wake(toys.loose, size * 23, size * 16, place);
            for (const side of [0, 1, 2]) {
                const [from, long, reach] = [place * 2.1 + side * 2.2, 0.7 + 0.8 * chance(x, side, 3), size * (31 + 6 * chance(x, side, 5))];
                froth(toys.loose, Array.from({ length: 14 }, (_, step): Flat => [Math.cos(from + (step / 13) * long) * reach, Math.sin(from + (step / 13) * long) * reach * 0.72]), 0, 0.5, (share) => 1.7 * Math.sin(Math.PI * share) ** 0.75 + 0.05);
            }
        });
    });

export const berths: readonly Flat[] = [[298, 874], [254, 884], [338, 888], [390, 914], [212, 900], [340, 926], [296, 916], [252, 928], [424, 940], [376, 954]];
export const coveSpace = (variant: number, x: number, y: number): Mould =>
    coveStone(x > 1480 && y > 540 ? "tiki" : x > 690 || (x > 440 && y > 860) ? "shell" : x < 240 || (y < 230 && x < 480) ? "log" : y > 560 ? (variant % 2 ? "mill" : "field") : "paved", variant % 3);

const harbour = (toys: Diorama): void => {
    for (const [x, y, turn] of [[738, 572, 0], [874, 606, 2.8], [712, 284, 3.4], [1606, 306, 0.2]] as const) toys.put(hookLamp(), x, y, { turn });
    toys.put(netRack(), 718, 592, { size: 0.5, turn: 0.1 });
    toys.put(fishBox(0), 710, 616, { size: 0.62, turn: 0.2 });
    toys.put(fishBox(3), 726, 612, { size: 0.62, turn: -0.3 });
    toys.put(pelican(0), 790, 566, { size: 0.5, z: -14 });
    toys.put(seal(0), 1002, 804, { size: 0.42, z: 3, turn: -0.3 });
    toys.put(bottle(), 864, 556, { size: 0.5, turn: 0.7 });
    toys.put(wreck(), 1354, 982, { size: 0.56, z: -13, turn: 0.2 });
    toys.put(archRock(), 1816, 262, { size: 0.42, z: -16 });
    for (const side of [-1, 1]) toys.loose.within(moved(1816 + side * 34, 265, -13), () => wake(toys.loose, 19, 12, 5 + side));
    for (const [x, y, turn, tint] of [[1308, 352, 0.6, "#7a5a3c"], [1317, 345, 2.4, "#4d5568"]] as const) toys.put(coveBoot(), x, y, { size: 0.8, turn, tint });
    for (const [x, y, size] of [[560, 950, 0.5], [664, 946, 0.44], [820, 936, 0.5], [880, 954, 0.42], [1000, 962, 0.5], [1160, 962, 0.46], [1244, 968, 0.4], [1500, 940, 0.5], [1590, 958, 0.44], [1810, 906, 0.5], [1862, 780, 0.46], [716, 480, 0.44], [690, 230, 0.42], [1360, 270, 0.4], [1690, 340, 0.4]] as const) toys.put(marram(Math.floor(x) % 4), x, y, { size, turn: x });
    for (const [x, y] of [[1484, 700], [1756, 906], [930, 590], [622, 940]] as const) toys.put(thrift(Math.floor(x) % 3), x, y, { size: 0.62, turn: x });
    for (const [x, y, turn] of [[730, 540, 0.8], [1130, 962, 0.2], [1846, 860, 1.8]] as const) toys.put(drift(Math.floor(x) % 3), x, y, { size: 0.42, turn });
    for (const [x, y, size] of [[1520, 676, 0.9], [1716, 660, 1], [1772, 810, 0.9], [1566, 870, 1], [1690, 868, 0.86], [1518, 806, 1], [1640, 742, 0.8]] as const) toys.put(hibiscus(Math.floor(x) % 3), x, y, { size, turn: x, tint: pick(["#ff5a6e", "#ffb13c", "#ff7dc0"], chance(x, y, 3)) });
};

const strewn = (toys: Diorama, board: Board, isle: Isle, taken: readonly (readonly [x: number, y: number, reach: number])[]): void => {
    const isTaken = (x: number, y: number, room: number) => taken.some(([atX, atY, reach]) => Math.hypot(atX - x, (atY - y) * 1.15) < reach + room);
    const grown: Flat[] = [];
    const isApart = (x: number, y: number, room: number) => grown.every(([atX, atY]) => Math.hypot(atX - x, (atY - y) * 1.5) > room);
    for (let row = 0; row < 58; row++)
        for (let column = 0; column < 96; column++) {
            const [x, y] = [column * 20 + 20 * chance(column, row, 7) + (row % 2) * 10, 40 + row * 18 + 18 * chance(column, row, 8)];
            const inland = isle.inland(x, y);
            if (inland < 9 || y > 1066) continue;
            const isWood = (x < 150 && y < 420) || (y < 176 && x > 150 && x < 470) || (x < 110 && y > 860);
            const chanced = chance(column, row, 9);
            const room = isWood ? 25 : 62;
            if (chanced < (isWood ? 0.86 : inland < 34 ? 0.16 : 0.26) && !isTaken(x, y, isWood ? 8 : 20) && isApart(x, y, room) && isle.isClear(x, y, 21, 62)) {
                grown.push([x, y]);
                plant(toys, x, y, isWood ? "wood" : inland < 44 || x > 700 ? "coast" : "park");
            } else if (inland > 30 && isle.offRoad(x, y) > 7 && !isTaken(x, y, 0) && board.spaces.every((spot) => Math.hypot(spot.x - x, spot.y - y) > 40)) {
                if (chanced > 0.9) toys.put(flower(row % 4), x, y, { size: 0.66 + 0.36 * chance(column, row, 2), tint: pick(blooms, lumps(x / 60, y / 60, 3.5) + 0.5) });
                else if (chanced > 0.84) toys.put(bush(column % 4), x, y, { size: 0.42 + 0.34 * chance(column, row, 2), turn: chanced * 60, tint: pick(greens, chance(column, row, 3)) });
                else if (chanced > 0.81) toys.put(rock(row % 4), x, y, { size: 0.32 + 0.4 * chance(column, row, 2), turn: chanced * 90, tint: pick(greys, chance(column, row, 3)) });
                else if (chanced > 0.7) toys.put(tuft(), x, y, { size: 0.8 + 0.5 * chance(column, row, 2), turn: chanced * 40, tint: pick(greens, chance(column, row, 3)) });
            }
        }
};

export const pirateIsle = (toys: Diorama, board: Board): void => {
    toys.blades = 5;
    toys.top = 130;
    toys.lowest = seaLevel;
    const isle = layIsle(toys, board, look);
    for (const { points, bridge } of board.trails) if (bridge) layBridge(toys, points, 44, 44, ["#b9793f", "#a96c37", "#c88b4e", "#9a6233"]);
    mesa(toys, 252, 366, 78, 47, 24, "#b49a78", "#8cc653", 1);
    toys.put(castle(), 252, 358, { z: 23.4, size: 0.98 });
    mesa(toys, 1694, 786, 46, 32, 26, "#a3968a", "#8cc653", 2);
    toys.put(lighthouse(), 1694, 782, { z: 25.4, size: 1.05 });
    village(toys);
    farm(toys);
    wood(toys);
    falls(toys);
    toys.put(skull(), 1124, 387, { z: -8, size: 0.98 });
    toys.put(volcano(44, 122), 1846, 456, { z: -7, size: 0.84 });
    toys.put(hut(0), 1562, 726, { turn: 0.16 });
    toys.put(hut(1), 1604, 838, { turn: -0.2, size: 0.94 });
    outpost(toys);
    shoreThings(toys, isle);
    palms(toys, isle);
    beds(toys);
    rockCoast(toys);
    toys.put(boat(false), 700, 842, { size: 0.8, turn: -0.5, tint: "#e2453a", z: -14 });
    layBridge(toys, [{ x: 664, y: 292 }, { x: 726, y: 296 }], 0, 0, ["#b9793f", "#a96c37", "#c88b4e"], 0.6);
    layBridge(toys, [{ x: 1282, y: 290 }, { x: 1224, y: 284 }], 0, 0, ["#b9793f", "#a96c37", "#c88b4e"], 0.6);
    toys.put(crate(), 690, 638, { turn: 0.4, size: 0.9 });
    flag(toys, 452, 958, "#17a58c");
    berths.forEach(([x, y], seat) => toys.put(coveStone("log", seat % 3), x, y + 11, { size: 0.5, turn: seat * 2.1, tint: pick(["#f1e8d6", "#e2ddd6", "#f4e6cc"], chance(x, y, 2)) }));
    harbour(toys);
    strewn(toys, board, isle, [[252, 366, 88], [488, 292, 44], [530, 520, 128], [288, 570, 74], [398, 716, 66], [484, 742, 46], [420, 808, 48], [44, 702, 54], [48, 622, 46], [58, 306, 32], [40, 500, 34], [88, 262, 52], [306, 126, 20], [1694, 760, 58], [1562, 726, 36], [1604, 838, 34], [1656, 690, 40], [1566, 646, 50], [1582, 786, 46], [1646, 830, 22], [1744, 720, 26], [1738, 676, 28], [1124, 392, 72], [950, 616, 26], [1334, 356, 34], [1334, 330, 34], [806, 966, 34], [884, 980, 26], [1078, 868, 34], [1674, 282, 34], [1838, 470, 96], [316, 916, 132], [452, 958, 22], [1354, 985, 60], [1816, 262, 70], [700, 620, 44], [340, 396, 26], [440, 566, 14], [552, 568, 16], [1300, 350, 20], [74, 824, 60], [226, 850, 14], [700, 900, 12], [1190, 896, 12], [40, 412, 56], [104, 372, 18]]);
};

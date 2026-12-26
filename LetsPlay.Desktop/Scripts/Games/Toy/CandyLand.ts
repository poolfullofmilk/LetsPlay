import type { Point, Random } from "../Contract.ts";
import { clamp, mix } from "../Geometry.ts";
import type { Course } from "../MiniGames/MiniGolf.ts";
import { between, pick } from "../Random.ts";
import type { Diorama } from "./Diorama.ts";
import type { Coat, Ground, Laid, Lake, Land, Thing } from "./GolfCourse.ts";
import { along, boxed, closed, curbDown, curbHigh, drop, layBorder, layGround, layRing, markSpot, of, oval, soft, whole } from "./GolfCourse.ts";
import { cane, lollipop } from "./Models.ts";
import type { Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, spun } from "./Mould.ts";
import { bar, berry, biscuit, bonbon, chocolate, cone, cookie, cream, cupcake, doughnut, duck, floss, gingerHouse, gingerMan, gumdrop, gummyBear, macaron, marshmallow, rosette, sugars, wafer } from "./Sweets.ts";

const [houseFoot, houseScale] = [74, 1.62];
export const gingerChimney = (mark: Course["mark"]): Point => markSpot(mark, houseFoot, houseScale, [35.4, -12.5, 161]);

const sweetThings: readonly Thing[] = [
    ["lollipop", (toys, x, y, z, random, place) => {
        const [size, tint] = [between(random, 1.65, 2.1), of(["#f06a9c", "#5cb4e2", "#f0a63c", "#9a78d8", "#e9574f"], place)];
        toys.put(lollipop(place), x, y, { z, size, turn: between(random, -0.35, 0.35), tint, leaning: between(random, -0.09, 0.09) });
        if (place % 3 === 0) toys.put(lollipop(place + 1), x + pick(random, [-34, 36]), y + between(random, 8, 18), { z, size: size * 0.66, turn: between(random, -0.4, 0.4), tint: of(["#8fcf5a", "#f3a83a", "#5fb7dd"], place), leaning: between(random, -0.16, 0.16) });
        for (let drop = 0; drop < 2; drop++) toys.put(gumdrop(place + drop), x + (drop ? 22 : -20), y + 6 + drop * 5, { z, size: between(random, 0.45, 0.7), tint: sugars[(place * 2 + 1) % sugars.length] });
    }],
    ["cupcake", (toys, x, y, z, random, place) => {
        toys.put(cupcake(place), x, y, { z, size: between(random, 1.6, 2), turn: between(random, -1, 1), tint: of(["#5fb7dd", "#f3a83a", "#8fcf5a", "#c55a7c", "#8a5232"], place), other: of([cream, "#f4b6cc", "#a9d8c4", "#c99a72"], place) });
        if (place % 2) toys.put(berry(place), x + 38, y + 10, { z, size: 1.1, turn: random() * 6 });
    }],
    ["gumdrops", (toys, x, y, z, random, place) => {
        const count = 2 + (place % 3);
        for (let drop = 0; drop < count; drop++) toys.put(gumdrop(place + drop), x + (drop - (count - 1) / 2) * 30 + between(random, -4, 4), y + (drop % 2 ? 9 : -6), { z, size: between(random, 0.95, 1.5), turn: random(), tint: sugars[(place + drop * 2) % sugars.length] });
    }],
    ["cane", (toys, x, y, z, random, place) => {
        toys.put(cane(place), x - 8, y, { z, size: between(random, 1.25, 1.6), turn: pick(random, [0, 0.2, Math.PI - 0.2]), tint: of(["#d63a4c", "#3f9d6b", "#d63a4c"], place), leaning: between(random, -0.14, 0.14) });
        if (place % 2) toys.put(cane(place + 1), x + 20, y + 9, { z, size: between(random, 0.85, 1.1), turn: Math.PI - 0.2, tint: "#3f9d6b", leaning: 0.12 });
        toys.put(gumdrop(place), x + 6, y + 12, { z, size: 0.7, tint: sugars[(place * 2 + 1) % sugars.length] });
    }],
    ["floss", (toys, x, y, z, random, place) => toys.put(floss(place), x, y, { z, size: between(random, 1.55, 1.95), turn: random() * 6, tint: of(["#f4a3c4", "#a4cdf2", "#cbaeee", "#f7b9b0"], place) })],
    ["doughnut", (toys, x, y, z, random, place) => toys.put(doughnut(place), x, y, { z, size: between(random, 1.35, 1.7), turn: between(random, -0.6, 0.6), tint: of(["#f07fa8", chocolate, "#f6ead9", "#7fc3b2"], place) })],
    ["macaron", (toys, x, y, z, random, place) => toys.put(macaron(place), x, y, { z, size: between(random, 1, 1.35), turn: random() * 3, tint: of(["#9cc96e", "#ea8fa8", "#c9a2dc", "#8a5a3c", "#eec25f"], place), other: cream })],
    ["cone", (toys, x, y, z, random, place) => toys.put(cone(place), x, y, { z, size: between(random, 1.4, 1.75), turn: random(), tint: of(["#f4a7bd", "#f6ead9", "#a8d6bd"], place), other: of([chocolate, "#f0c56a"], place) })],
    ["bar", (toys, x, y, z, random, place) => toys.put(bar(place), x, y, { z, size: between(random, 1.4, 1.8), turn: between(random, -0.7, 0.7) })],
    ["bonbon", (toys, x, y, z, random, place) => {
        for (let sweet = 0; sweet < 1 + (place % 2); sweet++) toys.put(bonbon(place + sweet), x + sweet * 34 - 8, y + sweet * 16, { z, size: between(random, 1.05, 1.35), turn: between(random, -1.2, 1.2), tint: sugars[(place + sweet * 3) % sugars.length] });
    }],
    ["marshmallow", (toys, x, y, z, random, place) => toys.put(marshmallow(place), x, y, { z, size: between(random, 1, 1.3), turn: between(random, -0.6, 0.6) })],
    ["cookie", (toys, x, y, z, random, place) => {
        toys.put(cookie(place), x, y, { z: z + 1, size: between(random, 1.2, 1.6), turn: random() * 6 });
        toys.put(cookie(place), x + pick(random, [-22, 22]), y + 12, { z: z + 7, size: between(random, 1, 1.3), turn: random() * 6, leaning: pick(random, [-0.3, 0.3]) });
    }],
];

const candyCoat: Coat = {
    felt: ["#5cb491", "#66bf9b"],
    curb: { kind: "clay", colour: "#ad7544" },
    deco: (toys, line, random) =>
        along(line, () => between(random, 26, 34), (x, y, _turn, place) => toys.loose.ball({ kind: "clay", colour: cream }, x, y + curbDown, curbHigh + 0.4, 4.6 + (place % 3) * 0.5, 4.6 + (place % 3) * 0.5, 2.9)),
    pond: ["#9fdfe6", "#58b8d6", "#3688b6"],
    bank: { kind: "clay", colour: "#ead3bd" },
    pebbles: (toys, x, y, random, place) => toys.loose.ball({ kind: "enamel", colour: place % 4 === 1 ? pick(random, sugars) : pick(random, ["#f3e2d0", "#eccfd6", "#d9c4b2"]) }, x, y, 2, between(random, 6, 10), between(random, 5, 8), between(random, 4, 6)),
    floats: (toys, one, other, place) => {
        if (place % 2) {
            toys.put(duck(), other[0] - 6, other[1] + 4, { z: -13, size: 0.98, turn: 2.8 });
            for (const [across, down, tint] of [[4, -2, "#f07fa8"], [30, 6, "#f0b04a"], [15, 13, "#8fcf5a"]] as const) toys.put(doughnut(0), one[0] + across, one[1] + down, { z: -11, size: 0.36, turn: across, tint });
            return;
        }
        toys.put(doughnut(0), one[0], one[1], { z: -14, size: 0.82, turn: 0.4, tint: place ? "#8fd0b4" : "#f07fa8" });
        toys.put(marshmallow(0), other[0], other[1], { z: -16, size: 0.62, turn: 0.5 });
    },
    sand: ["#d8b58a", "#c79d70"],
    ice: ["#8fc4d8", "#b8dde6"],
    chevron: { kind: "felt", colour: "#d8efe2" },
    straw: { kind: "enamel", colour: cream },
    tee: ({ loose }, x, y) => {
        loose.slab({ kind: "clay", colour: biscuit }, [boxed(x, y + 1, 38, 38, 9), oval(x, y + 1, 5, 5, 18)], -0.5, 3, 1.4);
        for (let side = 0; side < 4; side++) for (let tooth = 0; tooth < 6; tooth++) loose.within(moved(x, y + 1), () => loose.within(spun((side * Math.PI) / 2), () => loose.ball({ kind: "clay", colour: biscuit }, (tooth - 2.5) * 12.4, 37, 0.8, 5, 3.4, 1.8)));
        loose.lathe({ kind: "clay", colour: cream }, x, y + 1, 2.2, eased([[25, 0], [25, 1.4], [29, 1.4], [29, 0]], 0.7), 44);
    },
    bumper: (mould, radius) => {
        mould.lathe({ kind: "enamel", colour: "#f7ede4" }, 0, 0, -1, eased([[0, 0], [radius, 0], [radius, 16], [0, 17]], [0, 5, 6, 0], 5), 52);
        for (let arm = 0; arm < 6; arm++)
            mould.sheet({ kind: "enamel", colour: "#d8375a" }, 9, 4, (far, side) => {
                const turn = (arm / 6) * whole + far * 0.9 + (side - 0.5) * (0.12 + far * 0.4);
                const out = far * (radius - 0.6);
                const up = far > 0.86 ? 15.4 - ((far - 0.86) / 0.14) ** 2 * 5 : 16.3;
                return [Math.cos(turn) * out, Math.sin(turn) * out, up];
            });
    },
};

const cakeWall = (toys: Diorama, ground: Ground, { course, random }: Laid): void => {
    const { loose } = toys;
    layRing(toys, ground, course, [47, 7, 3], { kind: "sand", colour: "#d79c58" }, -drop - 8, 22, 2.4);
    layRing(toys, ground, course, [48.5, 7, 3], { kind: "enamel", colour: "#b23450" }, -24, 5, 2.4);
    layRing(toys, ground, course, [47, 7, 3], { kind: "sand", colour: "#d79c58" }, -20, 12, 1.6);
    const icing: Skin = { kind: "clay", colour: cream };
    layRing(toys, ground, course, [52, 12, 3], icing, -10, 9, 5);
    for (const loop of ground.outline(52, 12, 3).flat()) {
        along(closed(loop), () => between(random, 17, 64), (x, y, turn) => {
            const [outX, outY] = [Math.sin(turn), -Math.cos(turn)];
            if (outY < 0.3) return;
            const [long, thick] = [between(random, 0, 1) ** 2 * 24 + 3, between(random, 5.4, 11)];
            loose.tube(icing, [[x - outX * 5, y - outY * 5, -6], [x, y, -8], [x + outX * 1.4, y + outY * 1.4, -9 - long]], (share) => thick * (1 - 0.18 * Math.sin(share * Math.PI)), 10);
        });
    }
};

const chocolateLake = (toys: Diorama, { farAt, heightAt, reachAt }: Ground, { x, y, wide, high }: Lake, random: Random): void => {
    const { loose } = toys;
    const flow: Skin[] = ["#512c19", "#613721", "#75452b", "#8d5a3a"].map((colour) => ({ kind: "enamel", colour }));
    const [level, sides, rings, bend] = [-drop + 3, 132, 36, 6];
    loose.weave(
        sides,
        rings,
        (side, ring) => {
            const turn = (side / sides) * whole;
            const edge = (Math.max(0, ring - (rings - 1 - bend)) / bend) * (Math.PI / 2);
            const share = (Math.min(1, ring / (rings - 1 - bend)) * 0.95 + 0.05 * Math.sin(edge)) * reachAt(turn);
            const [atX, atY] = [x + Math.cos(turn) * share * wide, y + Math.sin(turn) * share * high];
            loose.wear(flow[ring < 15 ? 0 : ring < 21 ? 1 : ring < 26 ? 2 : 3]);
            const highAt = (aside: number, down: number) => {
                const [awayX, awayY] = [atX + aside - x - 6, (atY + down - y - 4) * 1.36];
                return (5.4 + 9 * lumps((atX + aside) / 74, (atY + down) / 60, 3)) * Math.sin(Math.hypot(awayX, awayY) / 9.4 - Math.atan2(awayY, awayX) + 3 * lumps((atX + aside) / 90, (atY + down) / 90, 8));
            };
            const calm = Math.cos(edge);
            loose.corner(atX, atY, level - 9 * (1 - calm), (highAt(-1, 0) - highAt(1, 0)) * calm + 2 * Math.sin(edge) * Math.cos(turn), (highAt(0, -1) - highAt(0, 1)) * calm + 2 * Math.sin(edge) * Math.sin(turn), 0.2 + 1.8 * calm);
        },
        true,
    );
    for (let arm = 0; arm < 3; arm++) {
        const swirl = Array.from({ length: 34 }, (_, step): Vec => {
            const [turn, far] = [(arm / 3) * whole + step * 0.115 - 0.5, 0.05 + (step / 33) ** 1.15 * [0.66, 0.5, 0.58][arm]];
            return [x + 6 + Math.cos(turn) * far * wide, y + 4 + Math.sin(turn) * far * high, level - 1];
        });
        loose.tube({ kind: "clay", colour: cream }, swirl, (share) => 0.8 + 5.4 * Math.sin(Math.min(1, share * 1.3 + 0.24) * 2.6) * (1 - share * 0.72), 9);
    }
    toys.put(doughnut(2), x - wide * 0.52, y + high * 0.4, { z: -drop - 4, size: 1.15, turn: 0.5, tint: "#7fc3b2" });
    toys.put(marshmallow(0), x + wide * 0.56, y - high * 0.26, { z: -drop - 6, size: 0.9, turn: 0.7 });
    for (const [across, down, leaning, size] of [[-0.66, -0.06, -0.5, 1.15], [-0.6, -0.2, -0.2, 1]]) toys.put(wafer(), x + wide * across, y + high * down, { z: -drop - 10, size, leaning });
    toys.put(cookie(0), x + wide * 0.66, y + high * 0.42, { z: -drop, size: 1.45, turn: 1, leaning: -0.18 });
    let place = 0;
    for (let turn = 0.2; turn < whole; turn += random() < 0.24 ? between(random, 0.4, 0.7) : between(random, 0.07, 0.2)) {
        const out = between(random, 1.1, 1.24) * reachAt(turn) * (random() < 0.2 ? 1.12 : 1);
        const [atX, atY] = [x + Math.cos(turn) * wide * out, y + Math.sin(turn) * high * out];
        place++;
        if (farAt(atX, atY) < 54) continue;
        const z = heightAt(atX, atY);
        if (place % 8 === 3) toys.put(rosette(place), atX, atY, { z: z - 2, size: between(random, 1.2, 1.7), turn, tint: place % 3 ? "#f8e9d8" : "#f2b3c4", other: "#e8485f" });
        else if (place % 11 === 6) toys.put(berry(0), atX, atY, { z, size: between(random, 1.3, 1.6), turn });
        else loose.ball({ kind: place % 3 ? "sand" : "enamel", colour: of(["#f3e2d0", "#e8a9bb", "#b98058", "#f3e2d0", "#8a5232"], place) }, atX, atY, z + 2, between(random, 5, 13), between(random, 5, 10), between(random, 4, 7));
    }
};

const bigCup = (toys: Diorama, { x, y }: Point): void => {
    const { loose } = toys;
    const china: Skin = { kind: "enamel", colour: "#efe6da" };
    toys.upright(x, y, -drop, () => {
        loose.lathe(china, 0, 0, 0, eased([[0, 0], [52, 0], [96, 9], [122, 17], [119, 20], [92, 13], [50, 6], [0, 6]], [0, 4, 14, 2, 2, 14, 6, 0], 4), 96);
        loose.lathe({ kind: "enamel", colour: "#5fb1c9" }, 0, 0, 0.6, eased([[109, 16.2], [114, 18.6], [117, 19.8]], 0.4), 96);
        loose.lathe(china, 0, 0, 6, eased([[0, 0], [36, 0], [40, 6], [64, 24], [74, 60], [78, 84], [74, 84], [70, 62], [0, 58]], [0, 2, 4, 20, 14, 1.6, 1.6, 2, 0], 5), 84);
        loose.lathe({ kind: "enamel", colour: "#5fb1c9" }, 0, 0, 6, eased([[75.4, 62], [77.6, 73]], 0.2), 84);
        loose.lathe({ kind: "enamel", colour: "#6a3d28" }, 0, 0, 74, eased([[0, 0], [73, 0], [73, 1]], 0.2), 72);
        loose.tube(china, Array.from({ length: 15 }, (_, step): Vec => [-(70 + Math.sin((step / 14) * Math.PI) * 34), 8, 32 + (step / 14) * 42 + Math.sin((step / 14) * Math.PI * 2) * -6]), 6.4, 14);
        for (const [across, down, turn, reach] of [[-20, 14, 0.4, 19], [22, 22, 1.2, 17], [10, -22, 2, 18], [-34, -20, 0.9, 15]]) loose.within(placed(moved(across, down, 74), spun(turn), spun(0.16, 1)), () => loose.lathe({ kind: "clay", colour: across > 0 ? "#f1bccb" : "#f7ece0" }, 0, 0, -6, eased([[0, 0], [reach * 0.84, 0], [reach * 0.84, 20], [0, 20]], [0, 5, 6, 0], 4), 30));
    }, 0.5);
};

const pinks = Array.from({ length: 12 }, (_, step): Skin => ({ kind: "paper", colour: `rgb(${[mix(211, 230, step / 11), mix(133, 160, step / 11), mix(164, 186, step / 11)].map(Math.round).join(", ")})` }));
export const candyLand: Land = {
    coat: candyCoat,
    sign: [{ kind: "clay", colour: biscuit }, "#2b211f"],
    basin: 28,
    relief: (x, y, seed) => {
        const [column, row] = [Math.floor(x / 270), Math.floor(y / 230)];
        const [awayX, awayY] = [x - (column + 0.5 + 0.3 * lumps(column * 3.7, row * 2.9, seed)) * 270, y - (row + 0.5 + 0.3 * lumps(column * 2.3, row * 4.1, seed + 9)) * 230];
        const far = Math.hypot(awayX, awayY * 1.16);
        return 9 * lumps(x / 170, y / 140, seed) + 5 * Math.sin(far / 11 + Math.atan2(awayY, awayX) * (column % 2 ? 1 : -1)) * soft((120 - far) / 50) * soft(far / 14);
    },
    lay: (toys, laid, ground) => {
        const { course, random } = laid;
        layGround(toys, (x, y) => pinks[Math.round(clamp(0.5 + lumps(x / 230, y / 170, 4) * 1.3, 0, 1) * 11)], ground.heightAt);
        cakeWall(toys, ground, laid);
        layBorder(course, ground, random, [2, 24, 35, 104], (x, y, _turn, place) => {
            const [size, turn, kind] = [between(random, 0.84, 1.42), random() * 6, Math.floor(random() * 10)];
            if (kind === 0) return toys.put(macaron(0), x, y, { z: -1, size: size * 0.72, tint: of(["#9cc96e", "#ea8fa8", "#c9a2dc", "#eec25f"], place), other: cream });
            if (kind < 3) return toys.put(berry(place), x, y, { z: -1, size: size * 1.2, turn });
            if (kind === 3) return toys.put(gumdrop(place), x, y, { z: -1, size: size * 0.66, tint: sugars[place % sugars.length] });
            toys.put(rosette(place), x, y, { z: -1.6, size, turn, tint: of(["#f8e9d8", "#f2b3c4", "#f8e9d8", "#f5d9a8", "#f2b3c4"], place * 3), other: of(["#e8485f", "#f3e6d4", "#8fcf5a"], place) });
            if (kind === 4) toys.put(berry(place), x, y, { z: 14 * size, size: 0.86, turn });
        });
        if (ground.lake) chocolateLake(toys, ground, ground.lake, random);
        for (let sprinkle = 0; sprinkle < 420; sprinkle++) {
            const [x, y, turn] = [between(random, -20, 1940), between(random, 70, 1090), random() * Math.PI];
            if (ground.farAt(x, y) < 60 || lumps(x / 96, y / 80, 40) < between(random, -0.1, 0.24)) continue;
            const z = ground.heightAt(x, y) + 1.6;
            const colour = pick(random, sugars);
            if (sprinkle % 5) toys.loose.tube({ kind: "enamel", colour }, [[x - Math.cos(turn) * 5.4, y - Math.sin(turn) * 5.4, z], [x + Math.cos(turn) * 5.4, y + Math.sin(turn) * 5.4, z]], 2.3, 7);
            else toys.loose.ball({ kind: "enamel", colour }, x, y, z, 6.4, 6.4, 3.2);
        }
    },
    landmark: (toys, { x, y, size }) => toys.put(gingerHouse(), x, y + houseFoot * size, { z: -drop, size: houseScale * size, turn: 0.1 }),
    corner: bigCup,
    singles: [(toys, x, y, z) => toys.put(gingerMan(), x, y, { z, size: 1.5, turn: 0.16 }), (toys, x, y, z) => toys.put(gummyBear(), x, y, { z, size: 1.35, turn: 0.16 })],
    things: sweetThings,
};

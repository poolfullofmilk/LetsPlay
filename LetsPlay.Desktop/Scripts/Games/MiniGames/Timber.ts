import type { BySlot, DrawPage, MiniGame, MiniGameState, Random } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { drawMarkers, drawShape } from "../Players.ts";
import { between, pick, seeded, whole } from "../Random.ts";
import { answerFor, answerSlack, zeros, allHidden } from "../Rounds.ts";
import { type Paint, type Spot, block, cloud, disc, fadeDown, flood, glint, line, moon, mountain, oak, palm, pine, pool, ring, rocks, shade, shadow, shape, smoke, stars, traceCurve, tuft, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, drawFinds, drawGlow, drawLayer, drawPlate, drawPop, drawProgressRing, drawRound, drawStill, ease, fadeFor, pointerSize, sizes, strokes, terrain } from "../Theme.ts";
import { axeToy, camps, chipToy, drawDust, drawValley, legsToy } from "../Toy/Places/Timber.ts";
import { crownToy, pieceToy, stumpToy } from "../Toy/Places/TimberTrees.ts";
import { hasToys, layAhead } from "../Toy/Toys.ts";

type Cut = [at: number, side: number];

interface Jack {
    chops: number;
    points: number;
    side: number;
    at: number;
    heard: number;
    until: number;
    cracked: boolean;
    cuts: Cut[];
}

export interface TimberGame extends MiniGameState {
    trees: { wood: number; tree: string }[];
    round: number;
    at: number;
    felled: number;
    jacks: { [slot: number]: Jack };
    streaks: BySlot;
    longest: BySlot;
}

interface TimberView {
    endsAt: number | null;
    round: number;
    at: number;
    wood: number;
    tree: string;
    next: number | null;
    jacks: { [slot: number]: Jack };
}

export const rounds = 4;
export const treeFor = 15000;
export const chopLeast = 80;
export const dizzyFor = 1000;
export const treeLength = 200;
export const goldPays = 3;
export const icedPays = 2;
const fallFor = 900;
const fallenFor = 600;
export const landFor = 1500;
export const betweenFor = fallFor + fallenFor + landFor;
const dropFor = 450;
const streakLeast = 40;
const middle = boardWidth / 2;

export interface Wood {
    name: string;
    place: "autumn" | "winter" | "summer" | "shore" | "night";
    bark: [light: string, base: string, dark: string];
    mark: "grain" | "dashes" | "rings" | "stripes" | "faces" | "ribs" | "vines" | "dots" | "plates" | "knots";
    limb: "puffs" | "frond" | "needles" | "candy" | "slim" | "wing" | "arm" | "bare" | "snake" | "nest" | "shelf";
    leaves: [dark: string, body: string, light: string];
    gaps: [least: number, most: number];
    runs: [least: number, most: number];
    turn: number;
    gold?: number;
    iced?: number;
    bald?: boolean;
    dressed?: string[];
}

export const woods: Wood[] = [
    { name: "Autumn Oak", place: "autumn", bark: ["#b98458", "#94623e", "#6b452c"], mark: "grain", limb: "puffs", leaves: ["#c8502e", terrain.lava, colours.warning], gaps: [1, 2], runs: [1, 3], turn: 0.5 },
    { name: "Birch", place: "autumn", bark: ["#f1ede2", "#d6d0c0", "#948d7d"], mark: "dashes", limb: "puffs", leaves: ["#b67a14", "#e0a92e", "#fbe08a"], gaps: [1, 1], runs: [3, 6], turn: 0.8 },
    { name: "Redwood", place: "autumn", bark: ["#c06a4a", "#984c33", "#693021"], mark: "plates", limb: "needles", leaves: ["#24573f", "#35765a", "#5da07c"], gaps: [2, 5], runs: [4, 7], turn: 0.7 },
    { name: "Honey Tree", place: "autumn", bark: ["#cf9a56", "#a87336", "#744b20"], mark: "grain", limb: "nest", leaves: ["#7a7a26", "#a3a238", "#d6cd68"], gaps: [1, 2], runs: [1, 3], turn: 0.6, gold: 0.14 },
    { name: "Frozen Fir", place: "winter", bark: ["#93a5ba", "#6f8198", "#4b5a70"], mark: "grain", limb: "needles", leaves: ["#35687a", "#4b8b9c", "#8cc3cd"], gaps: [1, 2], runs: [1, 2], turn: 0.6, iced: 0.34, dressed: [terrain.cap] },
    { name: "Candy Cane", place: "winter", bark: ["#ffffff", "#efe7e2", "#b9a9a6"], mark: "stripes", limb: "candy", leaves: ["#b04c66", "#dd7f98", "#ffdbe4"], gaps: [1, 1], runs: [1, 1], turn: 1, bald: true },
    { name: "Christmas Tree", place: "winter", bark: ["#a9794f", "#835836", "#593a23"], mark: "grain", limb: "needles", leaves: ["#205c38", "#2f8050", "#5cae75"], gaps: [1, 2], runs: [2, 4], turn: 1, gold: 0.12, dressed: ["#f0c14f", "#d56a55", "#7fb4d8"] },
    { name: "Bamboo", place: "summer", bark: ["#c6dc82", "#97b653", "#627f36"], mark: "rings", limb: "slim", leaves: ["#4b7f37", "#70a94c", "#b0d877"], gaps: [3, 6], runs: [1, 2], turn: 0.7 },
    { name: "Cherry Tree", place: "summer", bark: ["#94707a", "#70505b", "#4b333d"], mark: "dashes", limb: "puffs", leaves: ["#b45d85", "#dc8fb3", "#fbd3e3"], gaps: [1, 4], runs: [1, 4], turn: 0.5, gold: 0.1 },
    { name: "Apple Tree", place: "summer", bark: ["#a98a62", "#826543", "#57402a"], mark: "grain", limb: "puffs", leaves: ["#38713a", "#54984c", "#8fc86f"], gaps: [1, 3], runs: [2, 3], turn: 0.6, gold: 0.17, dressed: ["#c8503f", "#e08a4a"] },
    { name: "Jungle Tree", place: "summer", bark: ["#94906a", "#6f6b48", "#48452c"], mark: "vines", limb: "snake", leaves: ["#2c6a43", "#418f58", "#79be74"], gaps: [1, 3], runs: [1, 1], turn: 0.5 },
    { name: "Palm", place: "shore", bark: ["#d3ab79", "#ae8554", "#795733"], mark: "rings", limb: "frond", leaves: ["#1f6340", "#35895a", "#8bd07a"], gaps: [2, 4], runs: [1, 1], turn: 0.5, gold: 0.17 },
    { name: "Cactus", place: "shore", bark: ["#8fc07a", "#639a58", "#3d6b3c"], mark: "ribs", limb: "arm", leaves: ["#3d6b3c", "#639a58", "#e58fb4"], gaps: [1, 1], runs: [1, 3], turn: 0.9, bald: true },
    { name: "Totem Pole", place: "shore", bark: ["#d08f5a", "#a96a3c", "#744323"], mark: "faces", limb: "wing", leaves: ["#3f8a8a", "#e0b04d", "#c25d48"], gaps: [2, 2], runs: [2, 2], turn: 1, bald: true },
    { name: "Haunted Tree", place: "night", bark: ["#8c7fa6", "#665a80", "#40375a"], mark: "knots", limb: "bare", leaves: ["#40375a", "#665a80", "#f0a24a"], gaps: [1, 2], runs: [1, 1], turn: 0.5, bald: true },
    { name: "Giant Mushroom", place: "night", bark: ["#f3e7d4", "#d6c4ac", "#98866f"], mark: "dots", limb: "shelf", leaves: ["#7a4f94", "#a274bd", "#f0dff8"], gaps: [1, 1], runs: [2, 3], turn: 1 },
];

export const treeOf = (random: Random, { gaps, runs, turn, gold = 1 / 14, iced = 0 }: Wood): string => {
    let [tree, side] = ["ooo", random() < 0.5 ? "l" : "r"];
    const grow = (kind: string) => (tree += random() < gold ? kind.toUpperCase() : random() < iced ? { o: "x", l: "a", r: "d" }[kind] : kind);
    while (tree.length < treeLength) {
        for (let left = whole(random, ...runs); left > 0; left--) grow(side);
        for (let left = whole(random, ...gaps); left > 0; left--) grow("o");
        if (random() < turn) side = side === "l" ? "r" : "l";
    }
    return tree.slice(0, treeLength);
};

const treesOf = (random: Random): { wood: number; tree: string }[] => {
    const chosen: number[] = [];
    while (chosen.length < rounds) {
        const last = woods[chosen.at(-1) ?? -1];
        chosen.push(pick(random, [...woods.keys()].filter((wood) => !chosen.includes(wood) && woods[wood].place !== last?.place)));
    }
    return chosen.map((wood) => ({ wood, tree: treeOf(random, woods[wood]) }));
};

const pieceAt = (tree: string, place: number) => tree[place % tree.length];
export const branchOf = (tree: string, place: number): number => ({ l: -1, a: -1, r: 1, d: 1 })[pieceAt(tree, place).toLowerCase()] ?? 0;
export const isGold = (tree: string, place: number): boolean => pieceAt(tree, place) === pieceAt(tree, place).toUpperCase();
export const isIced = (tree: string, place: number): boolean => "xad".includes(pieceAt(tree, place));
export const sideOf = (x: number): number => (x < middle ? -1 : 1);

const pressed = (tree: string, jack: Jack, side: number, at: number): Jack => {
    if (at < jack.until || at < jack.at + chopLeast) return { ...jack, heard: at };
    if (branchOf(tree, jack.chops) === side) return { ...jack, side, at, heard: at, until: at + dizzyFor };
    if (isIced(tree, jack.chops) && !jack.cracked) return { ...jack, side, at, heard: at, cracked: true };
    const chops = jack.chops + 1;
    const cuts: Cut[] = [[at, side], ...jack.cuts.slice(0, 2)];
    if (branchOf(tree, chops) === side) return { ...jack, chops, side, at, heard: at, until: at + dizzyFor, cracked: false, cuts };
    return { ...jack, chops, side, at, heard: at, cracked: false, cuts, points: jack.points + (isGold(tree, jack.chops) ? goldPays : isIced(tree, jack.chops) ? icedPays : 1) };
};

let taps: { key: string; last: number; list: { side: number; at: number }[] } = { key: "", last: 0, list: [] };
export const jackOn = (view: TimberView, { you, now, clickedAt, pointer }: Pick<DrawPage, "you" | "now" | "clickedAt" | "pointer">): Jack | undefined => {
    const said = view.jacks[you ?? -1];
    if (!said) return undefined;
    const key = `${you} ${view.at}`;
    if (taps.key !== key) taps = { key, last: 0, list: [] };
    if (pointer && clickedAt !== undefined && clickedAt !== taps.last) {
        taps.last = clickedAt;
        if (clickedAt >= view.at && clickedAt < view.at + treeFor) taps.list.push({ side: sideOf(pointer.x), at: Math.round(clickedAt) });
    }
    taps.list = taps.list.filter((tap) => tap.at > said.heard + answerSlack && now - tap.at < answerFor);
    return taps.list.reduce<Jack>((jack, tap) => pressed(view.tree, jack, tap.side, tap.at), said);
};

const ground = 902;
const high = 104;
const half = 76;
const bark = { light: "#b98458", base: "#94623e", dark: "#6b452c", grain: "#e8c08c" };

const acrossOf = (context: Paint, stops: readonly string[]) => {
    const fill = context.createLinearGradient(-half, 0, half, 0);
    stops.forEach((colour, index) => fill.addColorStop(index / (stops.length - 1), colour));
    return fill;
};

type At = (along: number, up: number) => Spot;

const drawPuffs = (context: Paint, [dark, body, light]: Wood["leaves"], at: At, fruit: readonly string[] = []) => {
    for (const [tone, puffs] of [[dark, [[176, -16, 28], [232, 4, 34], [196, 36, 32], [258, 26, 26]]], [body, [[178, -12, 20], [224, 12, 27], [196, 42, 23], [252, 32, 19]]], [light, [[186, 46, 10], [222, 24, 13], [168, -6, 8]]]] as const) for (const [along, up, reach] of puffs) disc(context, tone, ...at(along, up), reach, reach * 0.86);
    fruit.forEach((tone, index) => [[236, -14], [184, 14], [262, 22]].forEach(([along, up], spot) => spot % fruit.length === index && disc(context, tone, ...at(along, up), 12)));
};

const limbs: { [limb in Wood["limb"]]: (context: Paint, wood: Wood, at: At, side: number) => void } = {
    puffs: (context, { bark: [, base, dark], leaves, dressed }, at) => {
        line(context, dark, 30, [at(half - 12, -3), at(150, 5), at(206, 18)]);
        line(context, base, 22, [at(half - 12, 0), at(150, 8), at(206, 21)]);
        line(context, dark, 10, [at(134, 4), at(160, -14), at(184, -18)]);
        drawPuffs(context, leaves, at, dressed);
    },
    frond: (context, { bark: [, , dark], leaves: [deep, body, light] }, at) => {
        const spine = (share: number): Spot => at(64 + share * 214, 8 + Math.sin(share * 2.5) * 40 - share * 22);
        for (const [tone, lean] of [[deep, -34], [body, 30]] as const)
            for (let leaf = 1; leaf < 8; leaf++) {
                const [x, y] = spine(leaf / 7.4);
                const [tipX] = spine(leaf / 7.4 + 0.14);
                line(context, tone, 21, [[x, y], [tipX, y - lean * (1.3 - leaf / 11)]]);
            }
        line(context, light, 8, [spine(0), spine(0.5), spine(1)]);
        for (const [along, up] of [[92, -10], [114, -4]]) disc(context, dark, ...at(along, up), 15);
    },
    needles: (context, { bark: [, , dark], leaves: [deep, body, light], dressed = [] }, at) => {
        line(context, dark, 22, [at(half - 12, 0), at(150, 6)]);
        for (const [tone, drop, reach] of [[deep, 0, 290], [body, 12, 262]] as const) shape(context, tone, [at(half - 4, 34 + drop * 0.6), at(170, 40 + drop * 0.3), at(reach, -2 + drop), at(232, -16 + drop), at(226, -32 + drop), at(176, -22 + drop), at(160, -42 + drop), at(118, -24 + drop), at(98, -36 + drop), at(half - 6, -16 + drop)], 10);
        for (const [along, up] of [[110, 22], [160, 22], [210, 12]]) line(context, light, 6, [at(along, up), at(along + 22, up - 12)]);
        if (dressed.length === 1) shape(context, dressed[0], [at(half + 2, 38), at(170, 44), at(276, 8), at(214, 22), at(150, 24), at(98, 16)], 10);
        else dressed.forEach((tone, index) => disc(context, tone, ...at(118 + index * 56, -26 + (index % 2) * 10), 13));
    },
    candy: (context, { bark: [light], leaves: [deep, body, pale] }, at) => {
        for (const [tone, width] of [[deep, 24], [light, 14]] as const) line(context, tone, width, [at(half - 12, 0), at(200, 4)]);
        disc(context, deep, ...at(226, 8), 52);
        disc(context, body, ...at(226, 8), 46);
        ring(context, pale, 8, ...at(226, 8), 31);
        ring(context, pale, 7, ...at(226, 8), 12);
        disc(context, alpha("#ffffff", 0.5), ...at(210, 32), 8);
    },
    slim: (context, { leaves: [deep, body, light] }, at, side) => {
        line(context, deep, 9, [at(half - 12, -6), at(140, 10), at(206, 34)]);
        for (const [tone, along, up, lean] of [[deep, 150, -16, 0.5], [deep, 226, 10, 0.5], [body, 178, 32, -0.4], [body, 240, 36, -0.1], [light, 132, 30, -0.7], [body, 196, 4, 0.25]] as const) disc(context, tone, ...at(along, up), 44, 11, lean * side);
    },
    wing: (context, { leaves, bark: [, , dark] }, at, side) => {
        leaves.forEach((tone, plank) => {
            const [x, y] = at(half - 10, 40 - plank * 30);
            const long = 208 - plank * 46;
            block(context, dark, side > 0 ? x : x - long, y - 2, long, 30, 13);
            block(context, tone, side > 0 ? x : x - long + 5, y, long - 5, 24, 11);
        });
        for (const along of [116, 152, 188]) disc(context, terrain.sail, ...at(along, 28), 6);
    },
    arm: (context, { bark: [light, base, dark], leaves: [, , flower] }, at) => {
        for (const [tone, width] of [[dark, 54], [base, 46]] as const) line(context, tone, width, [at(half - 16, -14), at(188, -14), at(216, 6), at(220, 48)]);
        line(context, light, 6, [at(94, -2), at(180, -2), at(204, 14), at(208, 44)]);
        for (const [along, up] of [[110, -26], [142, -8], [174, -28], [232, 8], [214, 30]]) line(context, terrain.sail, 4, [at(along, up), at(along + 11, up + 9)]);
        for (let petal = 0; petal < 5; petal++) disc(context, flower, ...at(220 + Math.cos(petal * 1.257) * 12, 78 + Math.sin(petal * 1.257) * 12), 11);
        disc(context, colours.warning, ...at(220, 78), 8);
    },
    bare: (context, { bark: [, base, dark], leaves: [, , glow] }, at) => {
        for (const [tone, width] of [[dark, 26], [base, 16]] as const) {
            line(context, tone, width, [at(half - 12, -4), at(136, 14), at(184, 2), at(250, 30)]);
            line(context, tone, width * 0.6, [at(146, 10), at(168, 40), at(206, 50)]);
            line(context, tone, width * 0.6, [at(196, 6), at(224, -10), at(268, -8)]);
        }
        line(context, dark, 4, [at(184, 0), at(184, -20)]);
        drawGlow(context, ...at(184, -36), 64, glow);
        block(context, dark, at(184, 0)[0] - 15, at(0, -18)[1], 30, 38, 9);
        block(context, glow, at(184, 0)[0] - 10, at(0, -23)[1], 20, 28, 6);
    },
    snake: (context, { bark: [, , dark], leaves }, at, side) => {
        line(context, dark, 26, [at(half - 12, 0), at(160, 8), at(212, 16)]);
        drawPuffs(context, leaves, (along, up) => at(along * 0.86 + 24, up * 0.7 + 18));
        for (const [tone, width] of [["#8a6a1f", 27], ["#d8b440", 20]] as const) line(context, tone, width, [at(104, 24), at(126, -18), at(158, 26), at(190, -22), at(226, -14), at(250, -34)]);
        disc(context, "#8a6a1f", ...at(262, -40), 25, 19, side * 0.3);
        disc(context, "#d8b440", ...at(262, -39), 21, 15, side * 0.3);
        disc(context, terrain.sail, ...at(262, -32), 6);
        disc(context, colours.chrome, ...at(264, -32), 3);
        line(context, "#b1463a", 4, [at(282, -46), at(298, -50)]);
    },
    nest: (context, { bark: [, base, dark], leaves }, at) => {
        line(context, dark, 26, [at(half - 12, 6), at(160, 16), at(238, 26)]);
        line(context, base, 18, [at(half - 12, 8), at(160, 18), at(238, 28)]);
        drawPuffs(context, leaves, (along, up) => at(along * 0.7 + 96, up * 0.55 + 30));
        for (const [up, wide] of [[6, 24], [-10, 36], [-28, 42], [-46, 34], [-60, 20]]) {
            disc(context, "#9a6a1c", ...at(178, up - 3), wide, 14);
            disc(context, "#e3ac3d", ...at(178, up), wide - 2, 12);
        }
        disc(context, terrain.timber, ...at(178, -32), 11, 9);
        for (const [along, up] of [[126, -24], [228, -44], [232, -10]]) {
            disc(context, alpha("#ffffff", 0.7), ...at(along - 3, up + 8), 6, 8);
            disc(context, colours.warning, ...at(along, up), 10, 7);
            block(context, colours.chrome, at(along, 0)[0] - 2, at(0, up)[1] - 6, 4, 12, 2);
        }
    },
    shelf: (context, { leaves: [deep, body, spot], bark: [, base] }, at) => {
        shape(context, base, [at(half - 14, 2), at(250, 4), at(190, -22), at(half - 14, -30)], 14);
        for (const [tone, lift] of [[deep, 0], [body, 8]] as const) shape(context, tone, [at(half - 14, lift * 0.4), at(half - 14, 40), at(130, 58), at(206, 48), at(262, 22), at(274, lift * 0.6)], 18);
        for (const [along, up, reach] of [[112, 34, 11], [164, 38, 14], [216, 26, 10]]) disc(context, spot, ...at(along, up), reach, reach * 0.8);
    },
};

const marks: { [mark in Wood["mark"]]: (context: Paint, wood: Wood, random: Random, place: number) => void } = {
    grain: (context, { bark: [, , dark] }, random) => {
        for (let groove = 0; groove < 5; groove++) {
            const [x, y, long] = [between(random, -58, 58), -between(random, 34, high - 16), between(random, 16, 38)];
            line(context, alpha(dark, 0.75), 5, [[x, y], [x + between(random, -4, 4), y + long / 2], [x, Math.min(-10, y + long)]]);
        }
    },
    dashes: (context, _wood, random) => {
        for (let dash = 0; dash < 6; dash++) {
            const [x, y] = [between(random, -62, 30), -between(random, 14, high - 14)];
            line(context, alpha(colours.chrome, 0.55), between(random, 4, 8), [[x, y], [x + between(random, 14, 34), y + between(random, -2, 2)]]);
        }
    },
    rings: (context, { bark: [light, , dark] }) => {
        block(context, dark, -half - 5, -high - 4, half * 2 + 10, 15, 8);
        block(context, light, -half - 2, -high - 2, half * 2 + 4, 6, 3);
        line(context, alpha("#ffffff", 0.25), 8, [[-44, -80], [-44, -24]]);
    },
    stripes: (context, { leaves: [deep, body] }) => {
        context.save();
        context.beginPath();
        context.roundRect(-half, -high + 1, half * 2, high - 2, 12);
        context.clip();
        for (const y of [-118, -66, -14]) {
            line(context, deep, 27, [[-96, y + 34], [96, y - 34]]);
            line(context, body, 21, [[-96, y + 32], [96, y - 36]]);
        }
        context.restore();
    },
    faces: (context, { leaves, bark: [, , dark] }, _random, place) => {
        const [brow, beak, mouth] = [leaves[place % 3], leaves[(place + 1) % 3], leaves[(place + 2) % 3]];
        for (const side of [-1, 1]) {
            disc(context, terrain.sail, side * 32, -68, 17);
            disc(context, colours.chrome, side * 30, -66, 8);
            line(context, brow, 10, [[side * 54, -86 - (place % 2) * 8], [side * 14, -90 + (place % 2) * 8]]);
        }
        block(context, dark, -42, -34, 84, 22, 10);
        block(context, mouth, -38, -31, 76, 16, 8);
        for (const tooth of [-20, 0, 20]) block(context, terrain.sail, tooth - 7, -31, 14, 9, 3);
        shape(context, beak, [[-14, -62], [14, -62], [0, -36]], 6);
    },
    ribs: (context, { bark: [light, , dark] }) => {
        for (const x of [-40, 0, 40]) {
            line(context, alpha(dark, 0.5), 7, [[x, -high + 12], [x, -12]]);
            for (const y of [-80, -46, -20]) line(context, terrain.sail, 4, [[x + 14, y], [x + 24, y - 8]]);
        }
        line(context, alpha(light, 0.8), 6, [[-62, -high + 16], [-62, -16]]);
    },
    vines: (context, { leaves: [deep, body], bark: [, , dark] }, random) => {
        line(context, alpha(dark, 0.7), 5, [[-30, -80], [-34, -50], [-28, -20]]);
        const lean = between(random, -20, 20);
        line(context, deep, 10, [[-half + 4, -70 + lean], [0, -46], [half - 4, -60 - lean]]);
        for (const [x, y] of [[-38, -54], [8, -40], [44, -50]]) disc(context, body, x, y, 14, 8, 0.6);
    },
    dots: (context, { bark: [, , dark] }, random) => {
        for (let dot = 0; dot < 6; dot++) disc(context, alpha(dark, 0.4), between(random, -56, 56), -between(random, 16, high - 16), between(random, 4, 9), between(random, 3, 6));
        line(context, alpha("#ffffff", 0.4), 8, [[-50, -84], [-50, -26]]);
    },
    plates: (context, { bark: [light, , dark] }) => {
        for (const [x, tone] of [[-52, dark], [-24, light], [4, dark], [30, light], [56, dark]] as const) line(context, alpha(tone, 0.65), 8, [[x, -high + 10], [x + 4, -54], [x, -10]]);
    },
    knots: (context, { bark: [light, , dark] }, random) => {
        const [x, y] = [between(random, -30, 30), -between(random, 44, 62)];
        for (const [reach, tone] of [[26, dark], [18, light], [12, colours.chrome]] as const) disc(context, tone, x, y, reach * 0.8, reach);
        line(context, alpha(dark, 0.8), 6, [[-56, -90], [-60, -50], [-52, -14]]);
        line(context, alpha(dark, 0.8), 6, [[58, -84], [54, -46], [60, -16]]);
    },
};

const drawPiece = (context: Paint, wood: Wood, tree: string, place: number, trunk: CanvasGradient, gold: CanvasGradient, sway: number, full: boolean, cracked: boolean) => {
    const random = seeded(place + 1);
    const side = branchOf(tree, place);
    const golden = isGold(tree, place);
    if (side) limbs[wood.limb](context, wood, (along, up) => [side * along, -high * 0.5 - up + (sway * along) / 240], side);
    block(context, golden ? "#b4690e" : wood.bark[2], 8 - half, -high - 5, half * 2 - 16, 14);
    context.fillStyle = golden ? gold : trunk;
    context.beginPath();
    context.roundRect(-half, -high + 1, half * 2, high - 2, 12);
    context.fill();
    if (golden) {
        for (let groove = 0; groove < (full ? 4 : 1); groove++) {
            const [x, y] = [between(random, -58, 58), -between(random, 40, high - 16)];
            line(context, alpha(terrain.lava, 0.5), 5, [[x, y], [x, y + 26]]);
        }
        glint(context, "#ffffff", 34, -high * 0.66, 15);
    } else if (full || wood.bald) marks[wood.mark](context, wood, random, place);
    if (!isIced(tree, place)) return;
    const ice = alpha("#bfe6f5", cracked ? 0.35 : 0.72);
    block(context, ice, -half - 12, -high + 2, half * 2 + 24, high - 4, 16);
    line(context, alpha("#ffffff", 0.8), 7, [[-half + 6, -high + 24], [-half + 30, -high + 14]]);
    if (cracked) for (const crack of [[[-60, -84], [-20, -60], [-34, -30], [4, -14]], [[70, -70], [26, -56], [40, -24]]] as Spot[][]) line(context, "#ffffff", 5, crack);
    else for (const [x, long] of [[-56, 18], [-20, 28], [24, 20], [58, 26]]) line(context, alpha("#e8f8ff", 0.9), 9, [[x, -4], [x, long - 8]]);
};

const drawStump = (context: Paint, { bark: [, , dark] }: Wood, trunk: CanvasGradient) => {
    shade(context, 0, 8, 190, 24, 0, 0.42);
    context.fillStyle = trunk;
    context.beginPath();
    context.moveTo(-half, -4);
    context.bezierCurveTo(-half, 8, -half - 22, 14, -half - 50, 20);
    context.quadraticCurveTo(0, 36, half + 50, 20);
    context.bezierCurveTo(half + 22, 14, half, 8, half, -4);
    context.fill();
    for (const x of [-52, 6, 50]) line(context, alpha(dark, 0.7), 5, [[x, 4], [x * 1.25, 18]]);
};

const drawAxe = (context: Paint, turn: number) => {
    if (axeToy(context, turn)) return;
    context.save();
    context.translate(16, -52);
    context.rotate(turn);
    line(context, bark.grain, 9, [[-10, 6], [30, -10], [62, -34]]);
    shape(context, terrain.capShade, [[46, -48], [60, -54], [92, -30], [84, -6], [64, -14], [58, -26]], 10);
    line(context, terrain.cap, 5, [[90, -26], [88, -18], [82, -8]]);
    context.restore();
};

const drawLumberjack = (context: Paint, slot: number, jack: Jack, now: number, place: Wood["place"]) => {
    const { side, at, until, cuts } = jack;
    const age = now - at;
    const dizzy = now < until;
    const before = dizzy ? side : (cuts[1]?.[1] ?? side);
    const across = ease(age / 110);
    const x = (before + (side - before) * across) * 178;
    const hop = before === side ? 0 : Math.sin(across * Math.PI) * 26;
    const swing = Math.max(0, 1 - age / 190);
    const squash = dizzy ? 10 * (1 - ease(age / 300)) + 4 : 0;
    context.save();
    context.translate(x, -hop);
    if (hasToys()) camps[place].front.cast(context, 0, 10 + hop, 58, 96, { up: hop });
    else shade(context, 0, 12 + hop, 46, 10, 0, 0.4);
    if (!legsToy(context)) for (const foot of [-16, 16]) {
        line(context, colours.chrome, 9, [[foot * 0.8, -30], [foot, -4]]);
        block(context, terrain.trunk, foot - 12, -8, 25, 17, 8);
    }
    context.save();
    context.scale(-side, 1);
    drawAxe(context, dizzy ? 1.5 : -1.1 + swing * 1.45);
    context.restore();
    drawMarkers(context, [{ slot, x: dizzy ? 4 * Math.sin(now / 130) : 0, y: -62 + squash, size: 37, mood: dizzy ? "bump" : undefined }]);
    if (dizzy) for (let star = 0; star < 4; star++) drawShape(context, "star", Math.cos(now / 210 + (star * Math.PI) / 2) * 48, -112 + Math.sin(now / 210 + (star * Math.PI) / 2) * 13, 8, colours.warning);
    context.restore();
};

const chipFor = 420;
const drawCuts = (context: Paint, wood: Wood, tree: string, { chops, cuts }: Jack, now: number, trunk: CanvasGradient, gold: CanvasGradient, whole: boolean) => {
    const [, body] = wood.bark;
    for (const [back, [at, side]] of cuts.entries()) {
        const age = now - at;
        const place = chops - 1 - back;
        if (age < 0 || age > chipFor * 1.6) continue;
        const share = age / (chipFor * 1.6);
        const base = context.globalAlpha;
        if (whole) {
            context.save();
            context.globalAlpha = base * Math.min(1, (1 - share) * 3);
            context.translate(-side * (40 + age * 1.15), -age * 0.5 + age * age * 0.0016 - high / 2);
            context.rotate(-side * age * 0.0052);
            context.translate(0, high / 2);
            if (!pieceToy(context, wood, place, branchOf(tree, place), isGold(tree, place), 0, true)) drawPiece(context, wood, tree, place, trunk, gold, 0, true, true);
            context.restore();
        }
        if (age > chipFor) continue;
        const random = seeded(Math.round(at));
        for (let chip = 0; chip < (whole ? 11 : 3); chip++) {
            const [speedX, speedY] = [side * between(random, 0.05, 0.5), -between(random, 0.12, 0.6)];
            context.globalAlpha = base * (1 - age / chipFor);
            const [chipX, chipY, turn] = [side * half + speedX * age, -high / 2 + speedY * age + age * age * 0.0015, age / 60 + chip];
            if (!chipToy(context, body, chip, chipX, chipY, turn)) disc(context, wood.bark[chip % 3 ? 0 : 1], chipX, chipY, 7, 4, turn);
        }
        context.globalAlpha = base;
    }
};

const drawTree = (context: Paint, slot: number, view: TimberView, jack: Jack, now: number, x: number, y: number, size: number, pieces: number) => {
    const { tree } = view;
    const wood = woods[view.wood];
    const { chops, at, side, until, cuts, cracked } = jack;
    const [light, body, dark] = wood.bark;
    const trunk = acrossOf(context, [body, light, body, dark]);
    const gold = acrossOf(context, ["#f5b544", "#fde68a", "#f5b544", "#d97706"]);
    const fallen = Math.max(0, now - view.at - treeFor) / fallFor;
    const lying = Math.min(1, fallen ** 2);
    const left = fallen && view.round < rounds ? Math.max(0, Math.min(1, (fallFor + fallenFor - fallen * fallFor) / fadeFor)) : 1;
    const landed = view.round > 1 ? Math.max(0, (now - view.at + landFor - 150) / dropFor) : 1;
    const above = landed < 1 ? ((1 - landed ** 2) * (y + 100)) / size : 0;
    const lifted = cuts.length ? high * (1 - ease((now - cuts[0][0]) / 110)) : 0;
    const struck = now < until && now - at < 300 ? Math.sin((now - at) / 22) * 12 * (1 - (now - at) / 300) : 0;
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    const base = context.globalAlpha;
    const isToy = hasToys();
    if (isToy) camps[wood.place].front.cast(context, 0, 16, half * 2.3, Math.min(pieces * high, 620), { up: above, strength: 0.34 * (1 - lying) });
    if (lying) {
        const long = pieces * high * Math.sin((lying * Math.PI) / 2);
        shade(context, -side * (half + long / 2), 6, long / 2, 20, 0, 0.42 * lying * left);
    }
    context.save();
    context.translate(0, -above);
    if (!stumpToy(context, wood)) drawStill(context, `stump ${wood.name}`, [0, 0, 500, 110, -8], (still) => drawStump(still, wood, trunk));
    if (fallen) {
        context.globalAlpha = base * left;
        context.translate(-side * half, 0);
        context.rotate(-side * lying * Math.PI * 0.5);
        context.translate(side * half, 0);
    }
    for (let step = 0; step < pieces; step++) {
        const up = isToy ? step : pieces - 1 - step;
        context.save();
        context.translate(0, -up * high - lifted);
        const [place, sway, icy] = [chops + up, up ? 0 : struck, !up && cracked];
        if (isToy) {
            const branch = branchOf(tree, place);
            context.save();
            if (sway) context.rotate((branch * sway) / 240);
            const isShown = pieceToy(context, wood, place, branch, isGold(tree, place), isIced(tree, place) ? (icy ? 2 : 1) : 0);
            context.restore();
            if (isShown) {
                context.restore();
                continue;
            }
        }
        const paint = (still: Paint) => drawPiece(still, wood, tree, place, trunk, gold, sway, size === 1, icy);
        if (sway) paint(context);
        else drawStill(context, `${wood.name} ${place} ${branchOf(tree, place)} ${isGold(tree, place)} ${isIced(tree, place)} ${icy}`, [0, 0, ...(branchOf(tree, place) ? ([640, 340] as const) : ([220, 200] as const)), high / 2], paint);
        context.restore();
    }
    if (size < 1 && !wood.bald && !crownToy(context, wood, -pieces * high - lifted)) for (const [tone, shrink] of [[wood.leaves[0], 1], [wood.leaves[1], 0.8], [wood.leaves[2], 0.36]] as const) for (const [aside, up, reach] of [[-70, 0, 74], [74, 10, 78], [0, 70, 92]]) disc(context, tone, aside * 0.9 - (1 - shrink) * 20, -pieces * high - lifted - 20 - up - (1 - shrink) * 26, reach * shrink, reach * shrink * 0.86);
    context.restore();
    if (isToy) {
        const [down, hit] = [(fallen - 1) * fallFor, (landed - 1) * dropFor];
        for (let share = 0.1; share < 1; share += size === 1 ? 0.16 : 0.4) drawDust(context, wood.place, -side * (half + share * pieces * high), down);
        if (view.round > 1) for (const way of [-1, 1]) drawDust(context, wood.place, way * half, hit);
    }
    drawCuts(context, wood, tree, jack, now, trunk, gold, size === 1);
    drawLumberjack(context, slot, jack, now, wood.place);
    context.restore();
};

const mill = { x: 1668, y: 636, wheelX: 1512, wheelY: 606, wheel: 76 };
const river = { top: 622, foot: 694 };

const paintMill = (context: Paint) => {
    const { x, y } = mill;
    shadow(context, x, y + 6, 190);
    block(context, terrain.crag, x - 150, y - 34, 320, 44, 6);
    for (let stone = 0; stone < 16; stone++) disc(context, alpha(stone % 2 ? terrain.rock : terrain.cliff, 0.7), x - 134 + (stone % 8) * 41, y - 22 + Math.floor(stone / 8) * 18, 16, 8);
    block(context, terrain.trunk, x - 140, y - 160, 300, 132, 6);
    for (let plank = 0; plank < 9; plank++) line(context, alpha(terrain.timber, 0.6), 3, [[x - 136, y - 146 + plank * 14], [x + 156, y - 146 + plank * 14]]);
    shape(context, terrain.tile, [[x - 168, y - 152], [x - 96, y - 244], [x + 122, y - 244], [x + 188, y - 152]], 18);
    for (let row = 0; row < 4; row++) line(context, terrain.shadow, 3, [[x - 150 + row * 18, y - 170 - row * 22], [x + 170 - row * 17, y - 170 - row * 22]]);
    block(context, terrain.crag, x + 66, y - 296, 34, 70, 6);
    block(context, terrain.slab, x + 60, y - 302, 46, 14, 5);
    block(context, terrain.timber, x - 24, y - 112, 84, 84, 8);
    block(context, alpha(colours.warning, 0.5), x - 16, y - 104, 68, 70, 6);
    for (const bar of [x - 100, x + 94]) {
        block(context, terrain.timber, bar - 4, y - 128, 48, 48, 6);
        block(context, alpha(colours.warning, 0.75), bar + 2, y - 122, 36, 36, 4);
        line(context, terrain.timber, 5, [[bar + 20, y - 122], [bar + 20, y - 88]]);
    }
    disc(context, terrain.capShade, x + 18, y - 62, 26);
    disc(context, terrain.crag, x + 18, y - 62, 7);
    line(context, terrain.trunk, 22, [[x - 60, y - 36], [x + 96, y - 36]]);
};

const paintLogs = (context: Paint, x: number, y: number, size: number, rows: number) => {
    const random = seeded(x);
    shade(context, x, y + 4, rows * 48 * size, 22 * size, 0, 0.4);
    for (let row = 0; row < rows; row++)
        for (let log = 0; log < rows - row; log++) {
            const [logX, logY, reach] = [x + (log - (rows - row - 1) / 2) * 62 * size, y - 28 * size - row * 53 * size, between(random, 28, 31) * size];
            disc(context, terrain.timber, logX, logY, reach);
            disc(context, terrain.plank, logX, logY, reach * 0.82);
            for (const share of [0.58, 0.34]) ring(context, alpha(terrain.trunk, 0.8), 2.5 * size, logX, logY, reach * share);
            disc(context, terrain.trunk, logX + 1, logY, reach * 0.12);
        }
};

const scenes: { [place in Wood["place"]]: { sky: string[]; hills: string[]; peaks: boolean; pines: number; trees: string[][]; earth: string[]; bank: string; litter: string[]; blades: string[] } } = {
    autumn: { sky: [alpha(terrain.slate, 0.2), alpha(terrain.drift, 0.5), alpha(terrain.gold, 0.75), alpha(terrain.lava, 0.5)], hills: [terrain.crag, terrain.lane, terrain.field], peaks: true, pines: 0.5, trees: [[terrain.tile, terrain.lava], [terrain.lane, terrain.crop], [terrain.lava, terrain.gold], [terrain.field, terrain.crop]], earth: [terrain.moss, terrain.crown, terrain.canopy, terrain.thicket], bank: terrain.lane, litter: [terrain.lava, terrain.gold, terrain.tile, terrain.crop], blades: [terrain.leaf, terrain.crop, terrain.moss] },
    winter: { sky: [terrain.slate, terrain.pack, terrain.drift, alpha(terrain.bloom, 0.55)], hills: [terrain.pack, terrain.drift, terrain.capShade], peaks: true, pines: 0.9, trees: [[terrain.drift, terrain.cap], [terrain.pack, terrain.capShade]], earth: [terrain.capShade, terrain.drift, terrain.powder, terrain.pack], bank: terrain.cap, litter: [terrain.cap, terrain.sail], blades: [terrain.cap, terrain.pack] },
    summer: { sky: [terrain.macaw, terrain.cascade, terrain.capShade, terrain.crop], hills: [terrain.slate, terrain.tuft, terrain.leaf], peaks: true, pines: 0.2, trees: [[terrain.frond, terrain.leaf], [terrain.crown, terrain.frond], [terrain.canopy, terrain.tuft], [terrain.field, terrain.crop]], earth: [terrain.frond, terrain.meadow, terrain.crown, terrain.canopy], bank: terrain.sand, litter: [terrain.sail, terrain.bloom, terrain.gold], blades: [terrain.leaf, terrain.crop, terrain.tuft] },
    shore: { sky: [terrain.macaw, terrain.cascade, terrain.plaster, terrain.gold], hills: [terrain.cascade, terrain.shallows, terrain.tuft], peaks: false, pines: 0, trees: [], earth: [terrain.sand, terrain.thatch, terrain.sand, terrain.lane], bank: terrain.plaster, litter: [terrain.sail, terrain.plaster, terrain.bloom], blades: [terrain.crop, terrain.tuft] },
    night: { sky: ["#171c3e", "#262c58", "#403c6c", "#5b4a6a"], hills: [terrain.shade, terrain.snow, terrain.jungle], peaks: true, pines: 0.8, trees: [[terrain.canopy, terrain.pine]], earth: [terrain.pine, terrain.canopy, terrain.thicket, terrain.jungle], bank: terrain.reed, litter: [terrain.lichen, terrain.moss], blades: [terrain.moss, terrain.pine] },
};

const paintCamp = (context: Paint, place: Wood["place"]) => {
    const { sky, hills, peaks, pines, trees, earth, bank, litter, blades } = scenes[place];
    const random = seeded(29);
    flood(context, terrain.slate);
    wash(context, sky, 0, 0, boardWidth, 560);
    if (place === "night") {
        stars(context, 12, 0, 60, boardWidth, 420, 120);
        moon(context, 420, 230, 62);
    } else drawGlow(context, 420, 400, 620, place === "winter" ? terrain.cap : colours.warning);
    if (place !== "night") for (const [x, y, size] of [[260, 190, 1.3], [760, 150, 0.9], [1210, 210, 1.2], [1690, 170, 1]]) cloud(context, alpha(terrain.sail, 0.28), x, y, size);
    if (peaks) for (const [x, size] of [[120, 1.9], [520, 1.5], [1330, 1.7], [1800, 2]]) mountain(context, x, 520, size);
    for (const [tone, foot, lift] of [[hills[0], 470, 46], [hills[1], 520, 40], [hills[2], 560, 30]] as const) {
        context.fillStyle = alpha(tone, 0.9);
        context.beginPath();
        context.moveTo(0, 700);
        for (let x = 0; x <= boardWidth; x += 40) context.lineTo(x, foot + Math.sin(x / 230 + foot) * lift * 0.6 + Math.sin(x / 97 + foot) * lift * 0.25);
        context.lineTo(boardWidth, 700);
        context.fill();
    }
    for (let row = 0; row < 3; row++)
        for (let x = -20 - row * 14; x < boardWidth + 40; x += between(random, 34, 78)) {
            const free = x > mill.x - 260 && x < mill.x + 230;
            const [y, size] = [566 + row * 24 + between(random, -8, 8), between(random, 0.9, 1.5) + row * 0.12];
            if (free && row) continue;
            if (place === "shore" && (row || random() < 0.5)) continue;
            if (place === "shore") palm(context, x, y + 4, size * 1.5);
            else if (random() < pines) pine(context, x, y, size, place === "winter");
            else {
                const [tone, light] = pick(random, trees);
                block(context, terrain.trunk, x - 4, y - 24 * size, 8, 24 * size, 0);
                for (const [aside, up, reach] of [[-11, 30, 16], [11, 32, 17], [0, 46, 19]]) disc(context, tone, x + aside * size, y - up * size, reach * size, reach * size * 0.9);
                for (const [aside, up, reach] of [[-12, 34, 8], [2, 50, 11]]) disc(context, light, x + aside * size, y - up * size, reach * size, reach * size * 0.8);
            }
        }
    context.fillStyle = fadeDown(context, river.top, river.foot, terrain.shallows, terrain.pool, terrain.water);
    context.fillRect(0, river.top, boardWidth, river.foot - river.top);
    paintMill(context);
    wash(context, earth, 0, river.foot - 8, boardWidth, boardHeight - river.foot + 8);
    traceCurve(context, Array.from({ length: 34 }, (_, step): Spot => [step * 60 - 20, river.foot - 4 + Math.sin(step * 1.7) * 6]));
    context.lineWidth = 16;
    context.strokeStyle = bank;
    context.stroke();
    pool(context, alpha(bank, 0.55), [[420, 900], [560, 800], [960, 770], [1370, 800], [1500, 910], [1300, 1010], [960, 1040], [600, 1010]]);
    pool(context, alpha(terrain.trunk, 0.4), [[640, 910], [760, 850], [960, 836], [1170, 850], [1290, 915], [1140, 976], [960, 990], [770, 976]]);
    for (let patch = 0; patch < 40; patch++) disc(context, alpha(pick(random, earth), 0.3), random() * boardWidth, between(random, 720, 1060), between(random, 40, 120), between(random, 8, 20));
    for (let leaf = 0; leaf < 260; leaf++) disc(context, alpha(pick(random, litter), 0.7), random() * boardWidth, between(random, 716, 1070), between(random, 4, 8), between(random, 2, 4), random() * 3);
    for (let blade = 0; blade < 90; blade++) tuft(context, alpha(pick(random, blades), 0.6), random() * boardWidth, between(random, 712, 1060), between(random, 0.6, 1.2));
    for (const [x, y, size] of [[30, 752, 1.5], [1896, 760, 1.6]]) place === "shore" ? palm(context, x, y, size * 1.6) : place === "winter" ? pine(context, x, y, size * 1.5, true) : oak(context, x, y, size);
    paintLogs(context, 150, 1046, 1.15, 2);
    paintLogs(context, 1756, 1050, 1.2, 2);
    paintLogs(context, 1306, 728, 0.62, 3);
    for (const [x, y, size] of [[610, 1012, 1.2], [1330, 1016, 1.4], [330, 742, 0.9], [1440, 736, 0.8]]) rocks(context, x, y, size);
    shadow(context, 470, 1012, 48);
    block(context, terrain.trunk, 430, 964, 80, 50, 10);
    disc(context, terrain.plank, 470, 966, 40, 14);
    for (const share of [0.66, 0.36]) ring(context, terrain.trunk, 3, 470, 966, 40 * share, 14 * share);
    line(context, terrain.plank, 9, [[476, 962], [508, 918], [548, 884]]);
    shape(context, terrain.rock, [[452, 934], [474, 926], [492, 954], [478, 972], [456, 966]], 8);
    vignette(context, 0.34);
};

const drawLog = (context: Paint, x: number, y: number, long: number) => {
    block(context, alpha("#ffffff", 0.22), x - long / 2 - 8, y + 6, long + 18, 5, 3);
    block(context, bark.dark, x - long / 2, y - 13, long, 24, 12);
    block(context, bark.base, x - long / 2 + 6, y - 11, long - 18, 9, 5);
    disc(context, bark.grain, x + long / 2 - 4, y - 1, 8, 11);
    disc(context, bark.light, x + long / 2 - 4, y - 1, 4, 6);
};

const drawCamp = (context: Paint, place: Wood["place"], round: number, now: number) => {
    if (drawValley(context, place, round % 2, now)) return;
    drawLayer(context, "timber", place, (layer) => paintCamp(layer, place), place === "night" ? 1.35 : 1.55);
    for (let ripple = 0; ripple < 22; ripple++) block(context, alpha(terrain.cap, 0.2 + 0.2 * Math.sin(now / 700 + ripple * 1.9)), ((ripple * 197 + now / 26) % (boardWidth + 120)) - 100, river.top + 12 + ((ripple * 17) % 50), 30 + (ripple % 4) * 14, 3, 2);
    for (const [log, long] of [150, 112, 170, 130].entries()) drawLog(context, ((log * 560 + now / 24) % (boardWidth + 400)) - 200, river.top + 26 + (log % 2) * 22 + 2 * Math.sin(now / 600 + log), long);
    const { wheelX, wheelY, wheel } = mill;
    context.save();
    context.translate(wheelX, wheelY);
    context.rotate(-now / 1500);
    drawStill(context, "mill wheel", [0, 0, wheel * 2 + 40, wheel * 2 + 40], (still) => {
        ring(still, bark.dark, 13, 0, 0, wheel);
        ring(still, bark.base, 6, 0, 0, wheel * 0.74);
        for (let spoke = 0; spoke < 8; spoke++) {
            still.rotate(Math.PI / 4);
            line(still, bark.base, 8, [[8, 0], [wheel - 4, 0]]);
            block(still, bark.light, wheel - 12, -14, 24, 28, 6);
        }
        disc(still, bark.dark, 0, 0, 13);
    });
    context.restore();
    for (let drop = 0; drop < 8; drop++) {
        const share = (now / 900 + drop / 8) % 1;
        disc(context, alpha(terrain.cap, 0.6 * (1 - share)), wheelX - wheel + 6 - share * 22 - (drop % 3) * 6, wheelY + 4 + share * share * 50, 5 - share * 2);
    }
    smoke(context, mill.x + 83, mill.y - 306, now, 2.1);
    smoke(context, mill.x + 86, mill.y - 312, now + 1700, 1.7);
};

const drawAhead = (context: Paint, wood: Wood, round: number, now: number) => {
    drawCamp(context, wood.place, round, now);
    stumpToy(context, wood);
    crownToy(context, wood, 0);
    pieceToy(context, wood, 0, 0, false, 0);
    chipToy(context, wood.bark[1], 0, 0, 0, 0);
};

const placesOf = (count: number): number[] => {
    const onLeft = Math.ceil(count / 2);
    return Array.from({ length: count }, (_, place) => {
        const [spot, total, from] = place < onLeft ? [place, onLeft, 60] : [place - onLeft, count - onLeft, 1330];
        return from + (530 * (spot + 0.5)) / total;
    });
};

const drawHint = (context: Paint, side: number, hovered: boolean, strength: number) => {
    const base = context.globalAlpha;
    const x = middle + side * 400;
    context.globalAlpha = base * strength * (hovered ? 1 : alphas.soft);
    drawPlate(context, side < 0 ? "Left" : "Right", x, 560, sizes.heading);
    line(context, colours.text, strokes.bold, [[x + side * 76, 538], [x + side * 100, 560], [x + side * 76, 582]]);
    context.globalAlpha = base;
};

export default {
    id: "timber",
    title: "Timber",
    rules: ["Click left or right to chop that side", "Mind the branches"],
    blurb: "Chop fast and dodge the branches",
    track: "western",
    mouse: "point",
    air: "leaves",
    noticeTop: belowRound,

    start: (slots, random, goAt): TimberGame => ({
        slots,
        trees: treesOf(random),
        round: 1,
        at: Math.round(goAt),
        felled: 0,
        jacks: Object.fromEntries(slots.map((slot) => [slot, { chops: 0, points: 0, side: -1, at: 0, heard: 0, until: 0, cracked: false, cuts: [] }])),
        streaks: zeros(slots),
        longest: zeros(slots),
    }),

    tick: (game, now, _positions, _lags, effects) => {
        const over = now - game.at - treeFor;
        if (over >= 0 && game.felled < game.round) {
            game.felled = game.round;
            effects.push({ kind: "sound", name: "whistle" }, { kind: "sound", name: "boom", at: game.at + treeFor + fallFor });
        }
        if (over < fallFor + fallenFor || game.round === rounds) return;
        game.round += 1;
        game.at += treeFor + betweenFor;
        for (const slot of game.slots) game.jacks[slot] = { ...game.jacks[slot], chops: 0, at: 0, until: 0, cracked: false, cuts: [] };
        effects.push({ kind: "sound", name: "drop", at: game.at - landFor + 150 + dropFor }, { kind: "note", text: `Tree ${game.round}, ${woods[game.trees[game.round - 1].wood].name}` });
    },

    click: (game, slot, message, now, effects) => {
        const before = game.jacks[slot];
        if (!before || !isClick(message) || !game.slots.includes(slot) || game.away?.has(slot)) return;
        const seen = Math.round(now - message.lag);
        if (seen < game.at || seen >= game.at + treeFor) return;
        const after = pressed(game.trees[game.round - 1].tree, before, sideOf(message.x), seen);
        game.jacks[slot] = after;
        if (after.until > before.until) {
            game.streaks[slot] = 0;
            effects.push({ kind: "sound", name: "bump", slot });
        } else if (after.points > before.points) {
            game.streaks[slot] += 1;
            game.longest[slot] = Math.max(game.longest[slot], game.streaks[slot]);
            effects.push({ kind: "sound", name: after.points - before.points === goldPays ? "coin" : "dig", slot });
        } else if (after.cracked && !before.cracked) effects.push({ kind: "sound", name: "tick", slot });
    },

    view: (game, now) => ({ endsAt: game.round === 1 || now >= game.at ? game.at + treeFor : null, round: game.round, at: game.at, ...game.trees[game.round - 1], next: game.trees[game.round]?.wood ?? null, jacks: Object.fromEntries(game.slots.map((slot) => [slot, game.jacks[slot]])) }),

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, luck }) => {
        const jack = view.jacks[slot];
        if (!jack || now >= view.at + treeFor) return null;
        const { chops, at, until, side } = jack;
        const free = (way: number) => branchOf(view.tree, chops) !== way && branchOf(view.tree, chops + 1) !== way;
        const right = free(side) ? side : -side;
        const key = `${chops} ${until}`;
        const way = luck(`slip ${key}`) < 0.02 + 0.04 * luck("hand") ? -right : right;
        const wait = 60 + 190 * luck("pace") + 130 * luck(key);
        return { x: middle + way * 34, y: 640, click: now >= Math.max(view.at + 250, at + wait, until + 120) };
    },

    draw: (context, view, page) => {
        const { now, you, pointer } = page;
        const wood = woods[view.wood];
        const next = woods[view.next ?? -1];
        if (next) layAhead(`timber ${view.round + 1} ${view.at}`, () => drawAhead(context, next, view.round + 1, now));
        drawCamp(context, wood.place, view.round, now);
        chipToy(context, wood.bark[1], 0, -400, -400, 0);
        const mine = jackOn(view, page);
        const slots = Object.keys(view.jacks).map(Number);
        const shown = mine ? you! : slots.reduce((best, slot) => (view.jacks[slot].points > view.jacks[best].points ? slot : best), slots[0]);
        const others = slots.filter((slot) => slot !== shown);
        const places = placesOf(others.length);
        const size = Math.min(0.33, 1.3 / Math.ceil(others.length / 2));
        others.forEach((slot, place) => drawTree(context, slot, view, view.jacks[slot], now, places[place], 850, size, 4));
        others.forEach((slot, place) => drawFinds(context, [{ slot, text: String(view.jacks[slot].points) }], places[place], 874));
        const jack = mine ?? view.jacks[shown];
        if (!jack) return;
        drawTree(context, shown, view, jack, now, middle, ground, 1, 9);
        if (!mine) drawFinds(context, [{ slot: shown, text: page.players?.find((player) => player.slot === shown)?.name }], middle, ground + 40);
        const { side, until, at, cuts, chops } = jack;
        const left = until - now;
        if (left > 0) drawPop(context, "Bonk", middle + side * 178, ground - 190, now - at, colours.danger);
        if (cuts.length && now >= until && isGold(view.tree, chops - 1)) drawPop(context, `+${goldPays}`, middle + side * 178, ground - 150, now - cuts[0][0], colours.warning);
        drawRound(context, view.round, rounds);
        const named = Math.min(view.round > 1 ? (now - view.at + landFor) / fadeFor : 1, (view.at + 300 - now) / fadeFor);
        if (named > 0) {
            context.globalAlpha = ease(named);
            drawPlate(context, wood.name, middle, 320, sizes.display);
            context.globalAlpha = 1;
        }
        const fallen = now - view.at - treeFor;
        if (fallen > 0) {
            context.globalAlpha = Math.max(0, Math.min(1, fallen / fadeFor, view.round === rounds ? 1 : (fallFor + fallenFor - fallen) / fadeFor));
            drawPlate(context, "Timber", middle, 420, sizes.huge * (1.3 - 0.3 * ease(fallen / fadeFor)));
            context.globalAlpha = 1;
        }
        if (!mine || !pointer) return;
        const told = view.round > 1 ? 0 : chops < 2 ? 1 : 1 - ease((now - (cuts[0]?.[0] ?? now)) / fadeFor);
        if (told > 0) for (const way of [-1, 1]) drawHint(context, way, sideOf(pointer.x) === way, told);
        if (left > 0) drawProgressRing(context, pointer.x, pointer.y, pointerSize + strokes.ring, 1 - left / dizzyFor, colours.danger);
        drawMarkers(context, [{ slot: shown, ...pointer, size: pointerSize, alpha: left > 0 ? alphas.soft : 1 }]);
    },

    scoreOf: (view, slot) => String(view.jacks[slot]?.points ?? 0),

    done: (game, now) => game.round === rounds && now >= game.at + treeFor + fallFor + fallenFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.jacks[slot]?.points ?? 0 })),

    resultOf: (game, slot) => countText(game.jacks[slot]?.points ?? 0, "Point"),

    award: (game) => ({
        title: "Tree Surgeon",
        lines: ["Not one branch saw it coming", "The forest asked for mercy"],
        lowest: false,
        entries: game.slots.filter((slot) => game.longest[slot] >= streakLeast).map((slot) => ({ slot, value: game.longest[slot], text: `${game.longest[slot]} in a Row` })),
    }),
} satisfies MiniGame<TimberGame, TimberView>;

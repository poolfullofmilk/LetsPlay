import type { Point } from "../Contract.ts";
import { type Paint, block } from "../Scenery.ts";
import { depths, domed, drawShadowOf, drawText, sizes, textWidth } from "../Theme.ts";
import { bounceIn } from "../Toon.ts";
import { curveOf, doodles, dot, outlines, ring } from "./Drawings.ts";

type Knot = [x: number, y: number, sharp?: 1];
type Part = string | Knot[];

const pairs = (numbers: number[], sharp: boolean): Knot[] => Array.from({ length: numbers.length / 2 }, (_, index) => (sharp ? [numbers[index * 2], numbers[index * 2 + 1], 1] : [numbers[index * 2], numbers[index * 2 + 1]]));
const line = (...numbers: number[]): Knot[] => pairs(numbers, true);
const bend = (...numbers: number[]): Knot[] => pairs(numbers, false);
const cut = (...numbers: number[]): Knot[] => pairs([...numbers, numbers[0], numbers[1]], true);
const blob = (...numbers: number[]): Knot[] => pairs([...numbers, numbers[0], numbers[1]], false);
const box = (x: number, y: number, width: number, height: number): Knot[] => cut(x, y, x + width, y, x + width, y + height, x, y + height);
const flipped = (part: Knot[]): Knot[] => part.map(([x, y, sharp]) => (sharp ? [100 - x, y, sharp] : [100 - x, y]));

const ink = "#4a4038";
const [white, cream, red, orange, yellow, gold, green, leaf, blue, sky, pink, purple, brown, wood, bread, steel, slate, skin] = ["#fbf8ef", "#f3efe2", "#e5685a", "#f2a07b", "#f3cf72", "#f0b94a", "#9fce8e", "#7fb56c", "#8fb8e8", "#bfe0f2", "#e6a3bf", "#c0a0e0", "#a9744c", "#d9a066", "#e6b877", "#c9d1d8", "#6b7280", "#f0c3a0"];
const hole = "hole";

const claw: Knot[] = [[14, 44, 1], [4, 30], [10, 14], [16, 28, 1], [24, 14], [28, 32], [14, 44, 1]];
const bow: Knot[] = [[50, 26, 1], [30, 22], [26, 6], [42, 8], [50, 26, 1]];
const frond: Knot[] = [[46, 26, 1], [26, 8], [4, 26, 1], [26, 22], [46, 26, 1]];
const rod = (x: number, y: number, toX: number, toY: number, wide = 6): Knot[] => {
    const far = Math.hypot(toX - x, toY - y) * 2;
    const [over, down] = [((toY - y) / far) * wide, ((x - toX) / far) * wide];
    return cut(x + over, y + down, toX + over, toY + down, toX - over, toY - down, x - over, y - down);
};
const arch = (reach: number): Knot[] => {
    const side = (far: number) => Array.from({ length: 9 }, (_, turn): Knot => [50 - Math.cos((turn * Math.PI) / 8) * far, 84 - Math.sin((turn * Math.PI) / 8) * far * 1.3]);
    return [...side(reach), ...side(reach - 8).reverse(), side(reach)[0]];
};
const rays = Array.from({ length: 17 }, (_, ray): Knot => {
    const far = ray % 2 ? 33 : 48;
    return [50 + Math.cos((ray * Math.PI) / 8) * far, 50 + Math.sin((ray * Math.PI) / 8) * far, 1];
});
const inner = (knots: Knot[], share: number): Knot[] => knots.map(([x, y]) => [50 + (x - 50) * share, 54 + (y - 54) * share, 1]);
const [ear, floppy, wing] = [cut(17, 16, 29, 27, 15, 36), blob(28, 16, 34, 15, 42, 36, 36, 37), cut(84, 52, 97, 60, 97, 72, 84, 67)];

const pictures: { [word: string]: Part[] } = {
    Cat: [orange, outlines.cat, pink, ear, flipped(ear), cream, ring(50, 72, 18, 12), red, cut(45, 64, 55, 64, 50, 70), dot(34, 50), dot(66, 50), line(26, 70, 8, 66), line(26, 75, 10, 79), line(74, 70, 92, 66), line(74, 75, 90, 79), bend(43, 75, 47, 79, 50, 75, 53, 79, 57, 75)],
    Duck: [yellow, outlines.duck, orange, [[4, 34, 1], [12, 31], [21, 28, 1], [25, 37], [24, 45, 1], [4, 34, 1]], gold, [[46, 62, 1], [62, 58], [84, 54, 1], [74, 74], [56, 78], [46, 62, 1]], dot(38, 20)],
    Rabbit: ["#d9c4ae", outlines.rabbit, pink, floppy, flipped(floppy), white, ring(50, 82, 13, 10), red, cut(46, 73, 54, 73, 50, 78), dot(42, 62), dot(58, 62), bend(44, 82, 47, 86, 50, 82, 53, 86, 56, 82)],
    Fish: [orange, outlines.fish, gold, blob(56, 32, 62, 42, 62, 58, 56, 68, 52, 58, 52, 42), white, ring(80, 45, 6), dot(81, 45), bend(88, 57, 84, 59, 80, 57)],
    Snail: [bread, [[6, 44, 1], [18, 44, 1], [24, 64], [44, 76], [98, 88, 1], [30, 91], [12, 82], [6, 62], [6, 44, 1]], "#c9733f", ring(58, 48, 29), bend(60, 48, 66, 44, 68, 54, 56, 60, 46, 48, 56, 32, 76, 40, 76, 60), line(9, 46, 5, 26), line(15, 46, 21, 26), dot(5, 25), dot(21, 25), bend(9, 68, 13, 72, 18, 70)],
    Butterfly: [pink, outlines.butterfly, yellow, ring(76, 26, 8, 9), ring(24, 26, 8, 9), purple, ring(71, 72, 8), ring(29, 72, 8), ink, ring(50, 48, 4, 20), bend(50, 30, 45, 18, 36, 14), bend(50, 30, 55, 18, 64, 14)],
    Octopus: [purple, outlines.octopus, pink, ring(33, 44, 5, 3), ring(67, 44, 5, 3), dot(40, 34), dot(60, 34), bend(44, 44, 50, 49, 56, 44)],
    Dinosaur: [green, outlines.dinosaur, leaf, ring(54, 54, 6, 5), ring(69, 60, 5, 4), ring(42, 63, 5, 4), dot(14, 17), bend(6, 25, 11, 27, 16, 25)],
    Spider: [slate, ring(50, 60, 22, 20), ring(50, 36, 14, 12), red, cut(50, 50, 57, 60, 50, 70, 43, 60), white, ring(44, 34, 5), ring(56, 34, 5), dot(44, 35), dot(56, 35), ...doodles.animals.Spider.slice(2)],
    Snake: [green, [[4, 82, 1], [18, 58], [34, 68], [47, 74], [56, 56], [60, 32], [78, 20], [95, 28], [93, 40], [78, 38], [73, 50], [70, 72], [56, 90], [36, 84], [22, 74], [4, 82, 1]], leaf, ring(64, 58, 4), ring(57, 80, 4), ring(34, 76, 3), dot(84, 28), line(94, 35, 99, 38)],
    Turtle: [green, ring(89, 50, 10, 9), box(22, 60, 13, 17), box(60, 60, 13, 17), leaf, [[10, 64, 1], [20, 36], [46, 22], [72, 36], [82, 64, 1], [10, 64, 1]], wood, cut(46, 30, 57, 38, 53, 51, 39, 51, 35, 38), cut(28, 44, 34, 57, 18, 59), cut(64, 44, 74, 59, 58, 57), dot(92, 47), bend(88, 55, 92, 57, 96, 54)],
    Pig: ["#cf86a4", cut(21, 34, 17, 8, 44, 22), flipped(cut(21, 34, 17, 8, 44, 22)), pink, ring(50, 54, 38, 34), "#cf86a4", ring(50, 62, 15, 11), dot(45, 61), dot(55, 61), dot(34, 44), dot(66, 44), bend(40, 78, 50, 83, 60, 78)],
    Apple: [red, outlines.apple.slice(0, -1), leaf, [[54, 16, 1], [64, 3], [86, 4, 1], [75, 17], [54, 16, 1]], line(50, 28, 53, 8), bend(20, 48, 21, 37, 29, 30)],
    Mushroom: [cream, [[39, 48, 1], [34, 93, 1], [66, 93, 1], [61, 48, 1], [39, 48, 1]], red, [[6, 52, 1], [16, 22], [50, 8], [84, 22], [94, 52, 1], [6, 52, 1]], white, ring(36, 32, 8, 7), ring(64, 28, 7, 6), ring(79, 43, 5, 4), ring(19, 43, 5, 4)],
    Pizza: [yellow, [[12, 28, 1], [50, 14], [88, 28, 1], [50, 97, 1], [12, 28, 1]], wood, [[8, 26, 1], [50, 3], [92, 26, 1], [86, 36, 1], [50, 19], [14, 36, 1], [8, 26, 1]], red, ring(38, 42, 8, 7), ring(63, 46, 8, 7), ring(50, 70, 7), leaf, ring(50, 33, 4, 3), ring(50, 55, 4, 3)],
    "Ice Cream": [wood, cut(28, 44, 72, 44, 50, 98), line(37, 62, 56, 82), line(63, 62, 44, 82), pink, [[22, 44, 1], [24, 20], [50, 8], [76, 20], [78, 44, 1], [64, 52], [50, 45], [36, 52], [22, 44, 1]], red, ring(50, 8, 7), line(36, 26, 40, 30), line(61, 22, 65, 27), line(50, 34, 55, 36)],
    Banana: [yellow, doodles.food.Banana[0], brown, cut(12, 25, 24, 19, 21, 8, 13, 11), cut(94, 65, 89, 53, 95, 52, 99, 61), bend(20, 32, 34, 58, 60, 70, 86, 61)],
    Carrot: [leaf, cut(45, 30, 26, 10, 41, 15, 50, 1, 59, 15, 74, 10, 55, 30), orange, [[30, 34, 1], [50, 98, 1], [70, 34, 1], [50, 26], [30, 34, 1]], line(35, 48, 46, 50), line(64, 58, 54, 61), line(43, 70, 50, 72)],
    Cake: [bread, box(12, 52, 76, 40), pink, box(12, 72, 76, 9), white, [[8, 50, 1], [92, 50, 1], [88, 62], [78, 69], [68, 58], [56, 70], [44, 58], [32, 70], [20, 60], [8, 50, 1]], blue, box(46, 26, 8, 25), yellow, [[50, 5, 1], [57, 17], [50, 27], [43, 17], [50, 5, 1]], red, ring(26, 47, 6), ring(74, 47, 6)],
    Lollipop: [white, box(47, 58, 6, 41), red, ring(50, 32, 30), white, ring(50, 32, 21), red, ring(50, 32, 12)],
    Moon: [yellow, outlines.moon, gold, ring(27, 38, 5), ring(24, 60, 4), ring(38, 79, 4)],
    Star: [gold, outlines.star, yellow, inner(outlines.star, 0.56)],
    Lightning: [gold, outlines.lightning],
    Raindrop: [blue, outlines.drop, sky, blob(34, 62, 40, 58, 41, 70, 46, 80, 38, 78)],
    "Pine Tree": [brown, box(42, 80, 16, 17), leaf, cut(50, 4, 72, 30, 61, 30, 84, 56, 67, 56, 94, 83, 6, 83, 33, 56, 16, 56, 39, 30, 28, 30)],
    Cactus: [green, outlines.cactus, pink, ring(50, 6, 8, 5), wood, cut(28, 80, 72, 80, 66, 98, 34, 98), line(46, 18, 46, 72), line(54, 18, 54, 72)],
    Sun: [gold, rays, yellow, ring(50, 50, 27), dot(41, 46), dot(59, 46), bend(40, 57, 50, 63, 60, 57)],
    Cloud: [white, doodles.outside.Cloud[0]],
    Flower: [leaf, box(47, 56, 6, 42), [[50, 88, 1], [62, 70], [80, 70, 1], [70, 86], [50, 88, 1]], pink, ...doodles.outside.Flower.slice(1, 6), yellow, ring(50, 34, 10)],
    Rainbow: [red, arch(48), orange, arch(40), yellow, arch(32), green, arch(24), blue, arch(16), white, blob(2, 84, 10, 72, 22, 74, 30, 84, 22, 94, 8, 94), flipped(blob(2, 84, 10, 72, 22, 74, 30, 84, 22, 94, 8, 94))],
    Snowman: [white, ring(50, 74, 24), ring(50, 36, 17), red, cut(35, 48, 65, 48, 66, 56, 34, 56), slate, box(37, 2, 26, 18), box(28, 17, 44, 6), orange, cut(50, 34, 70, 39, 50, 42), dot(44, 31), dot(56, 31), dot(50, 68), dot(50, 80)],
    Car: [red, outlines.car, sky, cut(39, 30, 49, 30, 49, 46, 29, 46), cut(54, 30, 64, 30, 74, 46, 54, 46), slate, ring(26, 75, 12), ring(76, 75, 12), steel, ring(26, 75, 5), ring(76, 75, 5), yellow, ring(92, 59, 4, 5)],
    Plane: [blue, outlines.plane, white, ring(50, 16, 4, 7), red, wing, flipped(wing), cut(56, 80, 70, 92, 70, 98, 50, 92, 30, 98, 30, 92, 44, 80)],
    Rocket: [red, outlines.rocket, white, [[50, 4, 1], [65, 26], [65, 76, 1], [35, 76, 1], [35, 26], [50, 4, 1]], red, cut(50, 4, 61, 20, 39, 20), sky, ring(50, 40, 9)],
    Sailboat: [wood, box(46, 4, 5, 66), white, cut(54, 8, 90, 60, 54, 60), red, cut(43, 18, 43, 60, 16, 60), brown, cut(6, 68, 94, 68, 76, 93, 24, 93)],
    Bicycle: [slate, ring(21, 70, 20), ring(79, 70, 20), hole, ring(21, 70, 14), ring(79, 70, 14), red, rod(21, 70, 37, 42), rod(37, 42, 67, 42), rod(67, 42, 48, 70), rod(48, 70, 21, 70), rod(48, 70, 35, 32), rod(79, 70, 65, 28), brown, box(25, 27, 19, 6), line(64, 28, 76, 22)],
    "Hot Air Balloon": [red, doodles.travel["Hot Air Balloon"][0], yellow, [[50, 2, 1], [36, 36], [46, 70, 1], [54, 70, 1], [64, 36], [50, 2, 1]], brown, box(41, 82, 18, 16), line(41, 70, 43, 82), line(59, 70, 57, 82)],
    Train: [slate, cut(66, 22, 84, 22, 80, 48, 70, 48), green, box(36, 46, 56, 30), red, box(8, 26, 32, 50), box(4, 20, 40, 8), sky, box(15, 34, 18, 16), slate, ring(24, 84, 11), ring(50, 84, 11), ring(76, 84, 11), steel, ring(24, 84, 4), ring(50, 84, 4), ring(76, 84, 4), gold, ring(91, 57, 5)],
    House: [cream, box(20, 44, 60, 50), red, cut(3, 48, 50, 5, 97, 48), brown, box(41, 64, 18, 30), sky, box(25, 56, 11, 13), box(64, 56, 11, 13)],
    Castle: [steel, outlines.castle, red, cut(18, 2, 32, 8, 18, 14), cut(82, 2, 96, 8, 82, 14), slate, ring(18, 46, 4, 7), ring(82, 46, 4, 7), line(18, 2, 18, 18), line(82, 2, 82, 18)],
    Bridge: [blue, blob(2, 90, 26, 86, 50, 90, 74, 86, 98, 90, 96, 98, 4, 98), red, rod(1, 64, 99, 64, 7), rod(26, 14, 26, 88, 7), rod(74, 14, 74, 88, 7), doodles.places.Bridge[3], ...[14, 38, 50, 62, 86].map((x) => line(x, 50 + Math.abs(x - 50) * 0.02, x, 62))],
    Lighthouse: [white, cut(34, 96, 42, 34, 58, 34, 66, 96), red, cut(40, 48, 60, 48, 61.5, 60, 38.5, 60), cut(36.8, 74, 63.2, 74, 64.7, 86, 35.3, 86), yellow, box(42, 19, 16, 15), slate, box(37, 32, 26, 5), red, cut(35, 19, 50, 3, 65, 19), slate, ring(50, 95, 30, 5)],
    Tent: [red, cut(4, 84, 50, 12, 96, 84), cream, cut(50, 14, 72, 84, 28, 84), brown, cut(50, 44, 63, 84, 37, 84), line(50, 14, 50, 3)],
    Windmill: [cream, cut(36, 97, 43, 42, 57, 42, 64, 97), red, [[39, 45, 1], [42, 31], [50, 27], [58, 31], [61, 45, 1], [39, 45, 1]], brown, box(45, 80, 10, 17), white, ...doodles.places.Windmill.slice(1, 5), gold, ring(50, 38, 5)],
    Key: [gold, outlines.key, hole, ring(22, 50, 7)],
    Umbrella: [red, outlines.umbrella.slice(0, 11), bend(50, 42, 50, 82, 41, 94, 30, 84), bend(50, 6, 37, 24, 36, 51), bend(50, 6, 63, 24, 64, 51)],
    Mug: [blue, outlines.mug, hole, [[71, 42, 1], [83, 41], [81, 55], [69, 60, 1], [71, 42, 1]], white, cut(14, 38, 70, 38, 69, 52, 15, 52)],
    Bell: [brown, ring(50, 88, 8), gold, ring(50, 8, 6), yellow, outlines.bell, gold, cut(12, 80, 20, 70, 80, 70, 88, 80)],
    Crown: [gold, outlines.crown, "#dfa030", cut(12.5, 74, 87.5, 74, 86, 85, 14, 85), red, ring(50, 57, 6, 8), blue, ring(28, 65, 5), ring(72, 65, 5), yellow, ring(6, 26, 5), ring(50, 12, 6), ring(94, 26, 5)],
    Glasses: [slate, ring(26, 52, 22), ring(74, 52, 22), rod(44, 48, 56, 48, 5), sky, ring(26, 52, 16), ring(74, 52, 16), line(6, 45, 1, 34), line(94, 45, 99, 34)],
    Clock: [brown, ring(50, 50, 46), cream, ring(50, 50, 38), line(50, 23, 50, 50, 68, 61), line(50, 15, 50, 19), line(85, 50, 81, 50), line(50, 85, 50, 81), line(15, 50, 19, 50)],
    Candle: [white, box(40, 42, 20, 48), yellow, [[50, 4, 1], [61, 22], [50, 36], [39, 22], [50, 4, 1]], orange, [[50, 16, 1], [55, 26], [50, 34], [45, 26], [50, 16, 1]], gold, [[18, 88, 1], [82, 88, 1], [72, 97], [28, 97], [18, 88, 1]], line(50, 42, 50, 34)],
    Ladder: [wood, ...[14, 32, 50, 68, 86].map((y) => rod(34, y, 66, y)), brown, rod(34, 99, 34, 1, 8), rod(66, 99, 66, 1, 8)],
    "Light Bulb": [yellow, doodles.things["Light Bulb"][0], steel, box(38, 70, 24, 10), box(40, 80, 20, 9), slate, box(44, 89, 12, 8), line(43, 66, 43, 46, 50, 53, 57, 46, 57, 66)],
    Envelope: [cream, box(6, 22, 88, 58), "#ddcfb0", cut(6, 22, 94, 22, 50, 58), red, ring(50, 54, 8)],
    Hammer: [wood, box(43, 30, 14, 69), steel, doodles.things.Hammer[1]],
    Heart: [red, outlines.heart, "#f2a59c", blob(18, 38, 17, 26, 27, 18, 33, 24, 24, 30)],
    Arrow: [yellow, outlines.arrow],
    Robot: [steel, outlines.robot, sky, box(36, 12, 28, 18), red, ring(41, 57, 4), yellow, ring(50, 57, 4), green, ring(59, 57, 4), slate, box(36, 66, 28, 6), dot(43, 19), dot(57, 19), line(44, 26, 56, 26), line(50, 6, 50, 1)],
    Ghost: [white, doodles.signs.Ghost[0], ink, ring(38, 40, 5, 8), ring(62, 40, 5, 8), pink, ring(28, 54, 5, 3), ring(72, 54, 5, 3), bend(43, 56, 50, 61, 57, 56)],
    Eye: [white, doodles.signs.Eye[0], blue, ring(50, 50, 19), ink, ring(50, 50, 9), white, ring(56, 43, 4)],
    "Music Note": [purple, rod(40, 82, 40, 17, 7), rod(88, 72, 88, 5, 7), cut(37, 16, 91, 3, 91, 17, 37, 30), ring(27, 82, 16, 12), ring(75, 72, 16, 12)],
    Anchor: [slate, ring(50, 12, 11), hole, ring(50, 12, 5), slate, rod(50, 22, 50, 92, 9), rod(28, 36, 72, 36, 8), [[4, 58, 1], [18, 64, 1], [30, 80], [50, 86], [70, 80], [82, 64, 1], [96, 58, 1], [82, 88], [50, 99], [18, 88], [4, 58, 1]]],
    Sausage: [orange, blob(10, 34, 20, 28, 28, 38, 50, 54, 74, 48, 84, 40, 94, 48, 88, 64, 52, 80, 18, 62, 8, 44), line(3, 24, 13, 34), line(98, 36, 89, 43), bend(26, 50, 44, 63, 62, 64)],
    Donut: [wood, ring(50, 52, 45, 41), pink, ring(50, 48, 38, 33), hole, ring(50, 49, 13, 11), line(24, 42, 30, 36), line(42, 24, 49, 26), line(66, 28, 72, 34), line(76, 52, 76, 60), line(58, 70, 65, 67), line(34, 66, 40, 71), line(22, 56, 24, 63)],
    Cheese: [yellow, cut(6, 56, 94, 46, 94, 84, 6, 84), "#f9e3a4", cut(6, 56, 66, 22, 94, 46), "#dfac45", ring(28, 70, 8), ring(56, 62, 6), ring(74, 73, 7), ring(62, 37, 6, 4)],
    "Fried Egg": [white, blob(20, 30, 44, 14, 70, 20, 90, 36, 84, 60, 92, 78, 66, 84, 44, 92, 22, 80, 8, 62, 14, 44), gold, ring(50, 50, 18), bend(41, 46, 45, 40, 52, 38)],
    Burger: [bread, [[8, 42, 1], [14, 18], [50, 6], [86, 18], [92, 42, 1], [8, 42, 1]], green, [[4, 44, 1], [18, 56], [30, 46], [42, 56], [54, 46], [66, 56], [80, 46], [96, 44, 1], [92, 60, 1], [8, 60, 1], [4, 44, 1]], "#8f5a3c", box(8, 58, 84, 14), bread, [[8, 73, 1], [92, 73, 1], [86, 92], [14, 92], [8, 73, 1]], line(34, 20, 38, 23), line(52, 15, 56, 17), line(66, 23, 70, 25), line(46, 29, 50, 31)],
    Watermelon: [leaf, [[3, 34, 1], [97, 34, 1], [84, 76], [50, 93], [16, 76], [3, 34, 1]], red, [[12, 34, 1], [88, 34, 1], [76, 68], [50, 81], [24, 68], [12, 34, 1]], line(32, 46, 33, 51), line(50, 48, 50, 53), line(67, 46, 66, 51), line(42, 62, 43, 67), line(59, 62, 58, 67)],
    Cherries: [red, ring(28, 74, 20), ring(71, 70, 20), bend(30, 55, 38, 30, 58, 8), bend(71, 50, 68, 28, 58, 8), leaf, [[58, 8, 1], [76, 1], [94, 14, 1], [76, 20], [58, 8, 1]]],
    Pineapple: [gold, ring(50, 65, 26, 32), line(30, 50, 60, 94), line(44, 35, 74, 78), line(70, 50, 40, 94), line(56, 35, 26, 78), leaf, cut(50, 38, 28, 28, 39, 24, 30, 7, 45, 17, 50, 1, 55, 17, 70, 7, 61, 24, 72, 28)],
    Broccoli: ["#c5dba6", cut(40, 54, 60, 54, 64, 96, 36, 96), leaf, blob(20, 60, 6, 46, 14, 28, 30, 26, 38, 8, 62, 6, 70, 24, 88, 28, 95, 46, 80, 62, 62, 57, 50, 64, 38, 57), bend(30, 42, 38, 36, 46, 42), bend(56, 32, 64, 27, 72, 35)],
    Taco: [green, [[10, 56, 1], [14, 34], [28, 30], [36, 14], [50, 18], [62, 10], [74, 26], [88, 34], [92, 56, 1], [10, 56, 1]], yellow, [[4, 84, 1], [12, 50], [50, 28], [88, 50], [96, 84, 1], [4, 84, 1]], dot(34, 62), dot(52, 52), dot(68, 66), dot(48, 74)],
    Popcorn: ["#fbf0cc", blob(18, 42, 6, 30, 18, 16, 34, 20, 42, 4, 58, 6, 66, 18, 82, 16, 94, 30, 82, 44), red, cut(14, 40, 86, 40, 75, 97, 25, 97), white, cut(32, 40, 44, 40, 46, 97, 38, 97), cut(56, 40, 68, 40, 62, 97, 54, 97)],
    Cookie: [wood, ring(50, 50, 44), "#7a5138", ring(34, 32, 7, 6), ring(64, 28, 6), ring(50, 54, 7, 6), ring(74, 58, 7, 6), ring(30, 70, 6), ring(58, 78, 6)],
    Toilet: [cream, box(22, 4, 40, 40), [[22, 48, 1], [92, 48, 1], [86, 68], [64, 78, 1], [68, 97, 1], [32, 97, 1], [34, 76, 1], [22, 48, 1]], sky, ring(58, 47, 35, 7), line(30, 14, 41, 14)],
    "Toilet Paper": [white, [[30, 8, 1], [70, 8, 1], [84, 20], [88, 42], [84, 64], [70, 76, 1], [30, 76, 1], [30, 8, 1]], cut(64, 77, 88, 44, 90, 97, 64, 97), cream, ring(30, 42, 18, 34), "#b98d63", ring(30, 42, 6, 12)],
    Sock: [orange, [[32, 4, 1], [66, 4, 1], [66, 50], [86, 70], [88, 88], [68, 96], [42, 86], [30, 64], [32, 4, 1]], white, box(32, 16, 34, 9), box(32, 33, 34, 9), bend(34, 68, 48, 62, 52, 80)],
    Underpants: [white, [[4, 20, 1], [96, 20, 1], [94, 48], [68, 62], [60, 86, 1], [40, 86, 1], [32, 62], [6, 48], [4, 20, 1]], blue, cut(4, 18, 96, 18, 96, 30, 4, 30), red, ring(22, 43, 5), ring(43, 49, 5), ring(64, 43, 5), ring(82, 41, 5), ring(51, 70, 5)],
    Boot: [brown, [[28, 4, 1], [62, 4, 1], [60, 48], [92, 66], [95, 88, 1], [28, 88, 1], [28, 4, 1]], "#5f4330", box(25, 86, 72, 11), line(44, 22, 61, 20), line(44, 34, 61, 32), line(45, 46, 60, 44)],
    "Top Hat": [slate, ring(50, 82, 47, 12), [[26, 80, 1], [20, 14], [50, 6], [80, 14], [74, 80], [50, 87], [26, 80, 1]], red, [[24, 60, 1], [50, 67], [76, 60, 1], [75, 76, 1], [50, 84], [25, 76, 1], [24, 60, 1]]],
    Mustache: ["#8a5a3c", [[50, 40, 1], [64, 28], [80, 42], [98, 30, 1], [92, 62], [70, 72], [50, 54, 1], [30, 72], [8, 62], [2, 30, 1], [20, 42], [36, 28], [50, 40, 1]], bend(62, 44, 72, 54, 86, 54), bend(38, 44, 28, 54, 14, 54)],
    Toothbrush: [white, box(60, 38, 35, 24), blue, blob(4, 64, 30, 59, 60, 61, 92, 60, 98, 67, 92, 73, 60, 73, 30, 76, 6, 74), green, blob(60, 37, 66, 24, 76, 30, 84, 20, 96, 32, 94, 38), line(71, 42, 71, 58), line(83, 42, 83, 58)],
    Teapot: [pink, ring(46, 60, 33, 29), [[74, 64, 1], [88, 48], [99, 40, 1], [92, 30, 1], [80, 36], [71, 45, 1], [74, 64, 1]], [[26, 35, 1], [46, 25], [66, 35, 1], [26, 35, 1]], ring(46, 19, 6), bend(16, 48, 0, 42, 2, 74, 20, 78), bend(28, 52, 38, 44, 46, 44)],
    "Frying Pan": [brown, cut(62, 42, 94, 10, 99, 18, 70, 52), slate, ring(38, 62, 35, 33), "#4f5661", ring(38, 62, 26, 24), white, blob(28, 54, 44, 48, 54, 60, 48, 74, 34, 76, 24, 66), gold, ring(39, 62, 7)],
    Scissors: [steel, cut(34, 72, 70, 2, 77, 12, 44, 76), cut(66, 72, 30, 2, 23, 12, 56, 76), red, ring(28, 83, 15, 13), ring(72, 83, 15, 13), hole, ring(28, 83, 7, 6), ring(72, 83, 7, 6), dot(50, 43)],
    Bomb: [slate, cut(54, 30, 68, 22, 76, 34, 62, 42), ring(44, 64, 33), bend(71, 27, 76, 12, 88, 14), gold, cut(88, 2, 91, 11, 99, 14, 91, 18, 88, 27, 85, 18, 77, 14, 85, 11), bend(22, 60, 26, 48, 36, 42)],
    Balloon: [red, [[50, 70, 1], [22, 50], [20, 20], [50, 2], [80, 20], [78, 50], [50, 70, 1]], cut(50, 70, 42, 78, 58, 78), bend(50, 78, 60, 85, 42, 91, 52, 99), bend(32, 34, 34, 20, 44, 13)],
    Gift: [blue, box(12, 42, 76, 54), box(6, 26, 88, 17), red, box(43, 26, 14, 70), bow, flipped(bow)],
    Trophy: [gold, [[24, 6, 1], [76, 6, 1], [72, 44], [50, 62], [28, 44], [24, 6, 1]], cut(43, 60, 57, 60, 60, 78, 40, 78), brown, cut(28, 78, 72, 78, 77, 96, 23, 96), bend(24, 14, 4, 12, 10, 40, 30, 44), bend(76, 14, 96, 12, 90, 40, 70, 44), white, outlines.star.map(([x, y]): Knot => [38 + x * 0.24, 15 + y * 0.24, 1])],
    Guitar: [brown, cut(54, 38, 84, 6, 93, 14, 62, 46), orange, ring(57, 46, 18), ring(33, 69, 27, 26), ink, ring(44, 58, 8), line(22, 70, 32, 80), line(27, 75, 88, 10)],
    Drum: [red, [[10, 38, 1], [10, 78], [50, 94], [90, 78], [90, 38, 1], [10, 38, 1]], white, ring(50, 38, 40, 14), line(10, 52, 24, 84, 38, 60, 50, 92, 62, 60, 76, 84, 90, 52), line(58, 36, 92, 4), line(42, 36, 8, 6)],
    Chair: [wood, box(24, 4, 46, 42), bread, cut(20, 48, 78, 48, 88, 62, 14, 62), wood, box(16, 62, 9, 35), box(77, 62, 9, 35), line(38, 10, 38, 40), line(55, 10, 55, 40)],
    Bathtub: [sky, ring(24, 42, 12), ring(58, 42, 13), ring(40, 34, 14), white, [[4, 50, 1], [96, 50, 1], [88, 80], [70, 88], [30, 88], [12, 80], [4, 50, 1]], line(86, 50, 86, 22, 74, 22, 74, 30), line(28, 88, 23, 97), line(72, 88, 77, 97)],
    "Trash Can": [steel, cut(20, 30, 80, 30, 72, 97, 28, 97), [[10, 30, 1], [16, 17], [50, 11], [84, 17], [90, 30, 1], [10, 30, 1]], bend(40, 12, 50, 1, 60, 12), line(38, 42, 41, 86), line(62, 42, 59, 86), line(50, 42, 50, 86)],
    Magnet: [red, [[12, 8, 1], [36, 8, 1], [36, 54], [50, 67], [64, 54], [64, 8, 1], [88, 8, 1], [88, 60], [50, 94], [12, 60], [12, 8, 1]], steel, box(12, 8, 24, 19), box(64, 8, 24, 19)],
    Skull: [cream, [[50, 4], [82, 16], [92, 46], [78, 66], [70, 70, 1], [70, 94, 1], [30, 94, 1], [30, 70, 1], [22, 66], [8, 46], [18, 16], [50, 4]], ink, ring(33, 46, 10, 11), ring(67, 46, 10, 11), cut(50, 57, 44, 68, 56, 68), line(43, 80, 43, 93), line(57, 80, 57, 93)],
    Bone: [cream, [[26, 41, 1], [20, 24], [4, 32], [9, 50, 1], [4, 68], [20, 76], [26, 59, 1], [74, 59, 1], [80, 76], [96, 68], [91, 50, 1], [96, 32], [80, 24], [74, 41, 1], [26, 41, 1]]],
    Alien: [green, [[50, 97], [26, 74], [10, 42], [22, 14], [50, 4], [78, 14], [90, 42], [74, 74], [50, 97]], ink, blob(18, 38, 34, 41, 43, 58, 27, 57), flipped(blob(18, 38, 34, 41, 43, 58, 27, 57)), bend(42, 77, 50, 82, 58, 77)],
    UFO: [sky, [[28, 44, 1], [32, 22], [50, 14], [68, 22], [72, 44, 1], [28, 44, 1]], steel, ring(50, 54, 47, 16), yellow, ring(22, 54, 5), ring(50, 60, 5), ring(78, 54, 5), line(34, 72, 24, 97), line(66, 72, 76, 97)],
    Submarine: [yellow, cut(34, 46, 38, 24, 60, 24, 62, 46), cut(88, 64, 99, 48, 99, 82), ring(47, 66, 43, 25), line(49, 24, 49, 8, 62, 8), sky, ring(24, 64, 8), ring(48, 64, 8), ring(72, 64, 8)],
    Bus: [yellow, box(4, 20, 92, 58), sky, box(11, 29, 18, 20), box(34, 29, 18, 20), box(57, 29, 14, 20), box(76, 29, 14, 40), slate, ring(26, 79, 11), ring(72, 79, 11), line(4, 62, 72, 62)],
    Helicopter: [green, cut(62, 46, 98, 34, 98, 44, 64, 64), ring(40, 58, 30, 22), sky, [[13, 56, 1], [22, 42], [38, 37, 1], [38, 58, 1], [13, 56, 1]], line(6, 22, 78, 22), line(42, 22, 42, 37), line(94, 22, 98, 54), line(16, 92, 68, 92), line(28, 78, 26, 92), line(54, 78, 56, 92)],
    Skateboard: [pink, [[2, 36], [16, 48, 1], [84, 48, 1], [98, 36], [96, 52], [86, 60, 1], [14, 60, 1], [4, 52], [2, 36]], yellow, ring(26, 72, 11), ring(74, 72, 11)],
    "Bowling Ball": [purple, ring(50, 50, 45), ink, ring(42, 28, 5), ring(60, 26, 5), ring(56, 42, 5), bend(14, 54, 20, 72, 34, 82)],
    Dice: [white, box(10, 34, 54, 58), cream, cut(10, 34, 34, 10, 90, 10, 64, 34), "#ddd5c3", cut(64, 34, 90, 10, 90, 66, 64, 92), ink, ring(24, 49, 5), ring(50, 77, 5), ring(37, 63, 5), ring(50, 22, 7, 4), ring(77, 40, 4, 6), ring(77, 62, 4, 6)],
    Camera: [slate, cut(32, 28, 39, 12, 61, 12, 68, 28), box(76, 19, 12, 9), steel, box(4, 27, 92, 60), slate, ring(50, 57, 22), sky, ring(50, 57, 13), bend(43, 54, 46, 49, 51, 48)],
    Television: [brown, box(6, 28, 88, 60), sky, box(14, 36, 58, 44), yellow, ring(83, 47, 5), ring(83, 63, 5), line(28, 4, 50, 28, 74, 4), line(22, 88, 18, 97), line(78, 88, 82, 97)],
    Phone: [slate, box(27, 2, 46, 96), blue, box(32, 12, 36, 70), white, ring(50, 90, 4), box(38, 22, 24, 12), box(38, 40, 16, 12)],
    Plunger: [wood, box(45, 2, 10, 54), red, [[42, 54, 1], [58, 54, 1], [74, 66], [80, 94, 1], [20, 94, 1], [26, 66], [42, 54, 1]], bend(34, 84, 34, 74, 42, 66)],
    Whale: [blue, [[4, 62], [12, 42], [40, 34], [64, 48], [80, 52], [83, 38, 1], [70, 24, 1], [86, 28, 1], [99, 16, 1], [97, 42], [90, 68], [66, 84], [30, 86], [10, 78], [4, 62]], dot(24, 56), bend(6, 72, 20, 74, 34, 66), bend(36, 32, 36, 14, 22, 10), bend(36, 32, 36, 14, 50, 10)],
    Penguin: [orange, cut(24, 97, 48, 97, 38, 86), cut(76, 97, 52, 97, 62, 86), slate, ring(50, 52, 32, 44), white, ring(50, 64, 21, 29), ring(41, 30, 6), ring(59, 30, 6), gold, cut(42, 38, 58, 38, 50, 49), dot(41, 30), dot(59, 30)],
    Frog: [green, [[8, 60], [12, 42], [20, 24], [36, 20], [44, 34], [56, 34], [64, 20], [80, 24], [88, 42], [92, 60], [74, 84], [50, 90], [26, 84], [8, 60]], white, ring(28, 34, 9), ring(72, 34, 9), dot(28, 34), dot(72, 34), bend(20, 62, 50, 78, 80, 62)],
    Bear: [brown, ring(22, 22, 14), ring(78, 22, 14), ring(50, 54, 41, 39), bread, ring(50, 68, 18, 14), ink, ring(50, 62, 6, 4), dot(34, 46), dot(66, 46), bend(42, 72, 50, 77, 58, 72)],
    Jellyfish: [purple, [[10, 52, 1], [14, 20], [50, 3], [86, 20], [90, 52, 1], [76, 58], [63, 51], [50, 58], [37, 51], [24, 58], [10, 52, 1]], bend(24, 60, 18, 74, 30, 84, 24, 98), bend(42, 58, 36, 74, 46, 84, 40, 98), bend(59, 58, 65, 74, 55, 84, 61, 98), bend(77, 60, 83, 74, 71, 84, 77, 98), dot(38, 32), dot(62, 32), bend(44, 40, 50, 43, 56, 40)],
    Crab: [red, claw, flipped(claw), ring(50, 64, 30, 21), white, ring(41, 36, 6), ring(59, 36, 6), dot(41, 36), dot(59, 36), line(16, 44, 26, 54), line(84, 44, 74, 54), line(42, 42, 44, 46), line(58, 42, 56, 46), line(26, 78, 10, 92), line(38, 84, 28, 97), line(74, 78, 90, 92), line(62, 84, 72, 97), bend(42, 70, 50, 75, 58, 70)],
    Bee: [sky, ring(42, 24, 14, 20), ring(64, 24, 14, 20), ink, cut(82, 54, 98, 60, 82, 66), yellow, ring(50, 60, 37, 25), ink, cut(40, 37, 50, 36, 50, 84, 40, 83), cut(62, 38, 71, 41, 71, 79, 62, 82), dot(25, 54), bend(22, 42, 18, 32, 8, 32), bend(20, 66, 25, 71, 31, 69)],
    Volcano: [cream, blob(34, 24, 24, 14, 38, 2, 56, 8, 72, 2, 80, 16, 66, 26, 50, 20), brown, cut(3, 95, 35, 34, 65, 34, 97, 95), orange, [[35, 34, 1], [65, 34, 1], [72, 52], [62, 48], [57, 70], [48, 52], [42, 60], [30, 46], [35, 34, 1]]],
    Island: ["#f2dca4", ring(50, 87, 47, 11), brown, [[42, 86, 1], [46, 54], [40, 26, 1], [51, 26, 1], [58, 54], [55, 86, 1], [42, 86, 1]], leaf, frond, [[46, 26, 1], [66, 6], [94, 22, 1], [68, 21], [46, 26, 1]], [[46, 26, 1], [24, 34], [16, 58, 1], [34, 40], [46, 26, 1]], [[46, 26, 1], [70, 32], [82, 54, 1], [60, 38], [46, 26, 1]]],
    Pyramid: ["#f0cd84", cut(3, 90, 46, 8, 70, 90), "#cfa052", cut(46, 8, 97, 80, 70, 90), line(34, 34, 53, 34), line(23, 56, 60, 56), line(11, 77, 66, 77), line(40, 56, 41, 77), line(28, 77, 27, 89)],
    "Magic Wand": [slate, cut(6, 90, 56, 38, 63, 45, 13, 97), gold, outlines.star.map(([x, y]): Knot => [44 + x * 0.54, 1 + y * 0.54, 1]), ...[[26, 28], [86, 70], [36, 10]].map(([x, y]) => cut(x, y - 8, x + 2, y - 2, x + 8, y, x + 2, y + 2, x, y + 8, x - 2, y + 2, x - 8, y, x - 2, y - 2))],
    Sword: [steel, cut(42, 62, 42, 16, 50, 1, 58, 16, 58, 62), gold, box(26, 61, 48, 10), brown, box(45, 71, 10, 18), gold, ring(50, 92, 7), line(50, 14, 50, 56)],
    Broom: [brown, box(46, 1, 9, 54), yellow, cut(40, 54, 61, 54, 80, 97, 20, 97), red, cut(37, 60, 63, 60, 67, 69, 33, 69), line(38, 76, 34, 92), line(50, 76, 50, 92), line(62, 76, 66, 92)],
    Tooth: [white, [[26, 6], [50, 14], [74, 6], [92, 28], [82, 58], [72, 96], [60, 90], [50, 66], [40, 90], [28, 96], [18, 58], [8, 28], [26, 6]], dot(36, 34), dot(64, 34), bend(40, 46, 50, 53, 60, 46)],
    Lips: [red, [[3, 48, 1], [30, 22], [50, 34, 1], [70, 22], [97, 48, 1], [72, 78], [50, 85], [28, 78], [3, 48, 1]], white, [[14, 48, 1], [34, 44], [50, 48], [66, 44], [86, 48, 1], [66, 56], [50, 58], [34, 56], [14, 48, 1]]],
    Foot: [skin, [[38, 97], [26, 82], [36, 58], [24, 40], [40, 28], [70, 36], [74, 58], [64, 86], [52, 98], [38, 97]], ring(26, 19, 11, 14), ring(44, 13, 8, 10), ring(58, 15, 7, 9), ring(70, 22, 6, 8), ring(80, 32, 5, 7)],
    Potato: ["#c79a63", blob(12, 54, 24, 24, 54, 14, 86, 32, 93, 62, 72, 86, 36, 90, 16, 76), dot(34, 42), dot(58, 32), dot(74, 54), dot(46, 66), dot(66, 74), dot(26, 62)],
    Pickle: ["#8fb85e", blob(22, 22, 38, 4, 56, 16, 74, 52, 82, 84, 66, 97, 48, 86, 28, 50), dot(38, 22), dot(46, 40), dot(58, 56), dot(50, 64), dot(66, 78), dot(34, 38)],
    Pillow: [sky, [[4, 18, 1], [50, 27], [96, 18, 1], [89, 50], [96, 82, 1], [50, 75], [4, 82, 1], [11, 50], [4, 18, 1]], bend(16, 30, 26, 36, 36, 37), bend(84, 70, 74, 64, 64, 63)],
    "Garden Gnome": [blue, [[16, 97, 1], [24, 66], [50, 54], [76, 66], [84, 97, 1], [16, 97, 1]], skin, ring(50, 46, 18, 13), white, [[28, 44, 1], [30, 70], [50, 92], [70, 70], [72, 44, 1], [62, 56], [50, 54], [38, 56], [28, 44, 1]], red, [[50, 1, 1], [74, 40], [50, 35], [26, 40], [50, 1, 1]], skin, ring(50, 50, 6, 5), dot(42, 44), dot(58, 44)],
    Sheep: [white, blob(18, 62, 5, 48, 14, 30, 28, 26, 36, 10, 54, 8, 68, 15, 82, 20, 90, 36, 95, 54, 82, 68, 66, 78, 50, 82, 32, 78), slate, ring(50, 50, 18, 21), white, ring(43, 46, 5), ring(57, 46, 5), dot(43, 46), dot(57, 46), line(34, 80, 34, 97), line(66, 80, 66, 97)],
    "Disco Ball": [steel, ring(50, 60, 37), white, cut(35, 47, 48, 49, 48, 65, 33, 63), pink, cut(53, 71, 66, 68, 61, 85, 53, 88), sky, cut(70, 46, 78, 43, 83, 59, 72, 62), yellow, cut(18, 66, 29, 68, 33, 83, 22, 79), line(50, 23, 50, 1), bend(13, 60, 50, 69, 87, 60), bend(20, 40, 50, 47, 80, 40), bend(20, 80, 50, 89, 80, 80), bend(50, 23, 31, 60, 50, 97), bend(50, 23, 69, 60, 50, 97)],
    Sandwich: [bread, cut(6, 46, 50, 8, 94, 46), green, [[4, 48, 1], [20, 60], [35, 50], [50, 60], [65, 50], [80, 60], [96, 48, 1], [4, 48, 1]], red, box(8, 60, 84, 9), yellow, cut(5, 69, 95, 69, 72, 80, 60, 70), bread, box(6, 72, 88, 16)],
    Noodles: [yellow, [[14, 50, 1], [18, 30], [34, 38], [44, 22], [58, 34], [72, 24], [86, 50, 1], [14, 50, 1]], red, [[6, 48, 1], [94, 48, 1], [80, 84], [62, 94, 1], [38, 94, 1], [20, 84], [6, 48, 1]], bend(26, 46, 32, 38, 42, 44), bend(50, 44, 60, 36, 70, 44), line(58, 40, 92, 2), line(68, 40, 99, 10)],
    Sushi: [white, blob(10, 66, 16, 52, 50, 46, 84, 52, 92, 66, 84, 84, 50, 88, 14, 84), orange, [[3, 58], [20, 32], [60, 22], [94, 38], [98, 58], [72, 52], [38, 52], [3, 58]], bend(28, 34, 34, 42, 32, 51), bend(48, 27, 54, 36, 52, 49), bend(68, 26, 74, 36, 74, 51)],
    Milkshake: [white, blob(20, 38, 22, 20, 40, 22, 50, 8, 62, 22, 78, 20, 80, 38), pink, cut(24, 36, 76, 36, 67, 97, 33, 97), red, ring(46, 10, 7), line(62, 22, 74, 1), bend(36, 52, 38, 72, 41, 86)],
    "Crystal Ball": [purple, ring(50, 42, 39), brown, cut(26, 76, 74, 76, 86, 97, 14, 97), yellow, outlines.star.map(([x, y]): Knot => [34 + x * 0.34, 24 + y * 0.34, 1]), bend(20, 40, 24, 26, 34, 17)],
    "Treasure Chest": [brown, box(6, 46, 88, 46), [[6, 46, 1], [10, 22], [30, 12], [70, 12], [90, 22], [94, 46, 1], [6, 46, 1]], gold, box(18, 46, 9, 46), box(73, 46, 9, 46), ring(50, 48, 9, 11), dot(50, 48)],
    Shark: ["#9db4c9", [[2, 60], [24, 42], [44, 38], [54, 10, 1], [64, 38], [82, 46], [98, 24, 1], [93, 54], [99, 80, 1], [80, 62], [50, 76], [20, 74], [2, 60]], white, cut(8, 64, 14, 72, 20, 65, 26, 73, 32, 65, 38, 72, 42, 63), dot(24, 52), bend(50, 48, 46, 56, 50, 66)],
    Elephant: ["#aeb8c4", ring(18, 38, 17, 25), ring(82, 38, 17, 25), ring(50, 42, 30, 34), [[40, 60, 1], [41, 84], [54, 98], [70, 92, 1], [67, 83, 1], [59, 84], [60, 60, 1], [40, 60, 1]], dot(38, 40), dot(62, 40), line(43, 72, 58, 72), line(44, 82, 57, 80)],
    Lion: ["#cf8038", blob(50, 2, 68, 10, 88, 12, 90, 32, 98, 50, 88, 68, 86, 88, 66, 90, 50, 98, 34, 90, 14, 88, 12, 68, 2, 50, 10, 32, 12, 12, 32, 10), yellow, ring(50, 52, 31, 30), ink, cut(43, 56, 57, 56, 50, 64), dot(37, 46), dot(63, 46), bend(38, 68, 45, 72, 50, 65, 55, 72, 62, 68)],
    Panda: [slate, ring(20, 20, 15), ring(80, 20, 15), white, ring(50, 54, 43, 40), slate, blob(22, 44, 34, 36, 42, 48, 30, 60), flipped(blob(22, 44, 34, 36, 42, 48, 30, 60)), ring(50, 66, 7, 5), white, ring(34, 47, 4), ring(66, 47, 4), bend(40, 76, 50, 81, 60, 76)],
    Bed: [brown, box(2, 22, 9, 72), box(89, 40, 9, 54), white, box(11, 60, 78, 18), blob(12, 58, 14, 44, 34, 42, 38, 58), blue, [[34, 60, 1], [44, 48], [89, 50, 1], [89, 76, 1], [34, 76, 1], [34, 60, 1]]],
    Toaster: [bread, [[26, 40, 1], [24, 16], [34, 5], [50, 10], [66, 5], [76, 16], [74, 40, 1], [26, 40, 1]], steel, [[8, 90, 1], [6, 54], [18, 36], [82, 36], [94, 54], [92, 90, 1], [8, 90, 1]], line(94, 60, 99, 60), line(20, 90, 20, 97), line(80, 90, 80, 97), red, ring(50, 66, 8)],
};

export const pictureWords = Object.keys(pictures);
export const bodyOf = (word: string): Knot[] => pictures[word].find((part) => typeof part !== "string")!;

interface Stroke {
    spots: Point[];
    fill: string | null;
}

const drawn = new Map<string, Stroke[]>();

export const strokesOf = (word: string): Stroke[] => {
    const known = drawn.get(word);
    if (known) return known;
    let fill: string | null = null;
    const strokes: Stroke[] = [];
    for (const part of pictures[word] ?? []) {
        if (typeof part === "string") fill = part;
        else {
            const [first, last] = [part[0], part.at(-1)!];
            const gap = Math.hypot(first[0] - last[0], first[1] - last[1]);
            const round = gap < 0.1 && !first[2];
            const spots = round ? curveOf([part.at(-2)!, ...part, part[1]]).slice(12, -12) : curveOf(part);
            strokes.push({ spots, fill: part.length > 2 && gap < 0.1 ? fill : null });
        }
    }
    drawn.set(word, strokes);
    return strokes;
};

export const drawPicture = (context: Paint, word: string, x: number, y: number, size: number, paper = cream, isToy = false): void => {
    context.save();
    context.translate(x - size / 2, y - size / 2);
    context.scale(size / 100, size / 100);
    context.lineCap = context.lineJoin = "round";
    for (const [index, { spots, fill }] of strokesOf(word).entries()) {
        context.beginPath();
        for (const spot of spots) context.lineTo(spot.x, spot.y);
        if (fill) {
            context.fillStyle = index ? (fill === hole ? paper : fill) : domed(context, fill, 50, 50, 60);
            context.fill();
        }
        const isEdged = isToy && fill && fill !== hole && fill !== ink;
        context.lineWidth = isEdged ? 2.2 : isToy ? 3 : 4;
        context.strokeStyle = isEdged ? `color-mix(in srgb, ${fill} 68%, #3a1f14)` : ink;
        context.stroke();
    }
    context.restore();
};

export const drawSign = (context: CanvasRenderingContext2D, text: string, x: number, y: number, age: number): void => {
    const width = textWidth(context, text, sizes.heading, 700) + 64;
    const size = Math.max(0.01, bounceIn((age - 200) / 360));
    context.save();
    context.translate(x, y);
    context.rotate(-0.035 + Math.sin(age / 700) * 0.012);
    context.scale(size, size);
    drawShadowOf(context, depths.slight, () => context.roundRect(-width / 2, -32, width, 64, 20));
    block(context, "#f3cf72", -width / 2, -32, width, 64, 20);
    block(context, "#b5473c", -width / 2 + 6, -26, width - 12, 52, 15);
    drawText(context, text, 0, 2, { size: sizes.heading, weight: 700, align: "center" });
    context.restore();
};

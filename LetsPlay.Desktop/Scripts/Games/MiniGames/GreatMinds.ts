import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import { drawMarker, drawMarkers } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { answerFor, firstAfter, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { type Paint, type Spot, beam, block, bulbs, disc, fadeDown, flood, frame, line, ring, shade, shadow, shape, vignette } from "../Scenery.ts";
import { type Box, alpha, alphas, belowRound, boardHeight, boardWidth, colours, countText, domed, drawBoxes, drawFinds, drawGlow, drawLayer, drawOutline, drawRound, drawStill, drawText, ease, fadeFor, gap, markers, pointerSize, pressFor, radii, shownFor, sizes, strokes, tagHeight, terrain, textWidth } from "../Theme.ts";
import { bounceIn, drawBurst } from "../Toon.ts";
import { drawHouse, drawSheet, readySheet, stirHouse } from "../Toy/Places/GreatMinds.ts";
import { layAhead } from "../Toy/Toys.ts";
import { drawPicture, pictureWords } from "./Pictures.ts";

interface Question {
    round: number;
    text: string;
    words: string[];
    at: number;
    until: number;
}

export interface GreatMindsGame extends MiniGameState {
    questions: string[];
    words: string[];
    worth: number;
    round: number;
    question: Question | null;
    picks: BySlot;
    seen: BySlot;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    agreed: BySlot;
}

interface GreatMindsView {
    endsAt: number;
    round: number;
    question: Question | null;
    picked: number[];
    picks: BySlot | null;
    first: number[];
    endedAt: number | null;
    worth: number;
    points: BySlot;
}

interface GreatMindsSecret {
    pick: number | null;
}

export const rounds = 10;
export const pickFor = 7000;
export const showFor = 2800;
export const choicesIn = (round: number): number => (round <= 2 ? 3 : round <= 6 ? 4 : 5);
const choicesBefore = (round: number): number => (round > 1 ? choicesIn(round - 1) + choicesBefore(round - 1) : 0);
export const mostWords = choicesBefore(rounds + 1);
const lastFactor = 2;
export const pairWorth = 2;
export const agreedLeast = 3;

export const questions = [
    [
        "Who would you take on a first date?",
        "Which is the most romantic?",
        "Who would ruin a wedding?",
        "Who gives the best hugs?",
        "Who would your mom not let in?",
        "Who would you trust with a secret?",
        "Who talks behind your back?",
        "Who never texts back?",
        "Who would you marry for the money?",
        "What do you get your ex?",
        "Who would flirt with the waiter?",
        "Who cries at every movie?",
        "Who is your grandma's best friend?",
        "What do you bring to meet the parents?",
        "Who kisses the worst?",
        "Who would ruin a first date?",
    ],
    [
        "Who ate the last slice?",
        "Which is secretly evil?",
        "Who is wanted in three countries?",
        "What would a burglar leave behind?",
        "Who did it in the library?",
        "What would you smuggle in your coat?",
        "Who would lie in court?",
        "What would a pirate steal?",
        "Who is planning something?",
        "What would you hide from the police?",
        "Who would break out of jail first?",
        "Who sold you a broken car?",
        "What is the perfect disguise?",
        "Who started the fire?",
        "Who cheats at cards?",
        "What would you blame for the smell?",
    ],
    [
        "What is under your bed?",
        "What would scare a ghost?",
        "What do you not want to sit on?",
        "What hurts most to step on?",
        "What do you not want in your soup?",
        "What should never fall from the sky?",
        "What would you hide from?",
        "What makes grown men cry?",
        "What would start a zombie plague?",
        "Who do you not want behind you?",
        "What should never grow that big?",
        "What do you not want to wake up next to?",
        "What do you not want in your shoe?",
        "What would ruin a nap?",
        "What goes bump in the night?",
        "What will end the world?",
    ],
    [
        "Who would win a fight?",
        "Who would win a dance contest?",
        "Who would win a staring contest?",
        "Who is the worst driver?",
        "Who would win a race up the stairs?",
        "Who comes last at everything?",
        "Who is the strongest for its size?",
        "Who would win at hide and seek?",
        "Who would lose to a toddler?",
        "Who would win at karaoke?",
        "Who deserves a gold medal?",
        "Who would knock out a bear?",
        "Who would win a pie contest?",
        "Who would fall off the podium?",
        "Who is the best goalkeeper?",
        "What could you throw the farthest?",
    ],
    [
        "Who should be president?",
        "Who would be the worst boss?",
        "Who is always late for work?",
        "Who would make the best teacher?",
        "Who would you never let babysit?",
        "Who belongs on a banknote?",
        "Who deserves a statue?",
        "Who needs a vacation the most?",
        "Who would fail a job interview?",
        "Who is the laziest?",
        "Who would make a terrible doctor?",
        "Who would give the longest speech?",
        "Who should fly the plane?",
        "Who would you vote off the island?",
        "Who is secretly a genius?",
        "Who would make the best spy?",
    ],
    [
        "What would make the worst hat?",
        "What would make the best tattoo?",
        "What would make the worst pillow?",
        "Who looks best in a tuxedo?",
        "What would you wear to a party?",
        "What would make the worst bikini?",
        "What do you not want up your nose?",
        "Who needs a haircut?",
        "Who would look good with a beard?",
        "What would you use as a towel?",
        "What would make the worst shoes?",
        "What would you hide under your hat?",
        "What would look best in gold?",
        "What is the worst thing to hug?",
        "What would make the best costume?",
        "What do you scratch your back with?",
    ],
    [
        "What tastes best with ketchup?",
        "What should never be deep fried?",
        "What would you eat for a million?",
        "What is in the school lunch?",
        "What would ruin a pizza?",
        "What would you put in a smoothie?",
        "What do you feed a dragon?",
        "What is the worst ice cream flavor?",
        "What would a goat eat first?",
        "What goes best with breakfast?",
        "What should be made of chocolate?",
        "What would you order by mistake?",
        "What is the secret ingredient?",
        "What would you never share?",
        "What is stuck between your teeth?",
        "What is best served cold?",
    ],
    [
        "What would you take to an island?",
        "What would you show an alien first?",
        "What belongs in space?",
        "What should be on a flag?",
        "What may never go on a plane?",
        "What would you ride to school?",
        "What is at the end of the rainbow?",
        "What lives at the bottom of the sea?",
        "What would you bury for 100 years?",
        "What would sink the fastest?",
        "What would you take camping?",
        "What would you find on Mars?",
        "What should be ten times bigger?",
        "What would you shoot to the moon?",
        "What would you follow into a cave?",
        "What does a lost dog bring home?",
    ],
    [
        "What would a wizard own?",
        "What would you be for a day?",
        "What is watching you right now?",
        "What should be able to talk?",
        "What is your spirit animal?",
        "What did you dream about last night?",
        "What would you wish for?",
        "What is inside a black hole?",
        "What is a robot afraid of?",
        "What would a vampire buy?",
        "What has magic powers?",
        "Who is the next superhero?",
        "What is the meaning of life?",
        "What is in a witch's handbag?",
        "What killed the dinosaurs?",
        "What would a ghost miss the most?",
    ],
    [
        "What is the worst birthday present?",
        "What would you never lend out?",
        "What smells the worst?",
        "What annoys the neighbors most?",
        "What is the hardest to wrap?",
        "What would break first?",
        "Who would be the worst roommate?",
        "What does not belong in a bathroom?",
        "What would you wake a friend with?",
        "What is always in the way?",
        "What do you have too many of?",
        "What could you not live without?",
        "What would make a good doorbell?",
        "What is blocking the toilet?",
        "What would fit in your ear?",
        "What is worth the most money?",
    ],
];

const bold = ["Dinosaur", "Rocket", "Robot", "Castle", "Octopus", "Ghost", "Cat", "Toilet", "Crown", "Underpants", "Pizza", "Alien", "Spider", "Bomb", "Pig", "Shark", "Skull", "Garden Gnome", "Plunger", "Lion"];

const cardBottom = 728;
const apartIn = (count: number): number => Math.min(372, 1400 / count);
export const cardBox = (place: number, count: number): Box => {
    const width = apartIn(count) - gap * 1.5;
    const height = Math.min(416, width + 104);
    return { x: boardWidth / 2 + (place - (count - 1) / 2) * apartIn(count) - width / 2, y: cardBottom - height, width, height, radius: radii.pill };
};

export const orderOf = (round: number, slot: number): number[] => shuffle(seeded(round * 131 + slot * 17 + 3), [...Array(choicesIn(round)).keys()]);

export const cardAt = (round: number, slot: number, spot: Point): number => {
    const order = orderOf(round, slot);
    const place = order.findIndex((_, each) => {
        const box = cardBox(each, order.length);
        return Math.abs(spot.x - box.x - box.width / 2) <= apartIn(order.length) / 2 && Math.abs(spot.y - box.y - box.height / 2) <= box.height / 2 + gap;
    });
    return order[place] ?? -1;
};

const startRound = (game: GreatMindsGame, effects: Effect[]) => {
    game.round += 1;
    const from = choicesBefore(game.round);
    game.question = { round: game.round, text: game.questions[game.round - 1], words: game.words.slice(from, from + choicesIn(game.round)), at: game.nextAt, until: game.nextAt + pickFor };
    game.picks = {};
    game.seen = {};
    game.endedAt = null;
    effects.push({ kind: "sound", name: "flip", at: game.nextAt }, { kind: "note", text: `Started Round ${game.round}` });
};

const groupsOf = (picks: BySlot, round: number): number[][] => [...Array(choicesIn(round)).keys()].map((choice) => Object.keys(picks).map(Number).filter((slot) => picks[slot] === choice));

const firstOf = ({ picks, seen, round }: Pick<GreatMindsGame, "picks" | "seen" | "round">): number[] =>
    groupsOf(picks, round).flatMap((group) => {
        const soonest = Math.min(...group.map((slot) => seen[slot]));
        return group.length > 1 ? group.filter((slot) => seen[slot] === soonest) : [];
    });

const worthOf = (round: number, matches: number): number => matches * (round === rounds ? lastFactor : 1);

const settle = (game: GreatMindsGame, round: number, now: number, effects: Effect[]) => {
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + showFor;
    const [groups, first] = [groupsOf(game.picks, round), firstOf(game)];
    const biggest = Math.max(2, ...groups.map((group) => group.length));
    for (const group of groups) {
        for (const slot of group) {
            game.points[slot] = (game.points[slot] ?? 0) + worthOf(round, (group.length - 1) * game.worth + (first.includes(slot) ? 1 : 0));
            if (group.length === biggest) game.agreed[slot] = (game.agreed[slot] ?? 0) + 1;
            effects.push({ kind: "sound", name: group.length > 1 ? "match" : "miss", slot });
        }
    }
    effects.push({ kind: "note", text: `Settled Round ${round}, ${groups.map((group) => group.length).join(" ")}` });
};

const isSecret = (value: unknown): value is GreatMindsSecret => typeof value === "object" && value !== null && "pick" in value && (value.pick === null || typeof value.pick === "number");

let tapped: { clickedAt: number; round: number; choice: number } | null = null;

export const yourPick = (question: Question, { you, now, clickedAt, pointer, secret }: Pick<DrawPage, "you" | "now" | "clickedAt" | "pointer" | "secret">): number | null => {
    if (you === undefined) return null;
    if (isSecret(secret) && secret.pick !== null) return secret.pick;
    if (pointer && clickedAt !== undefined && clickedAt !== tapped?.clickedAt) tapped = { clickedAt, round: question.round, choice: clickedAt >= question.at && clickedAt < question.until ? cardAt(question.round, you, pointer) : -1 };
    return tapped && tapped.round === question.round && tapped.choice >= 0 && now < tapped.clickedAt + answerFor ? tapped.choice : null;
};

const cork = { x: 236, y: 140, width: 1448, height: 770 };
const signY = 224;
const porthole: Spot = [112, 336];
const floorY = 946;

const paintWall = (context: Paint) => {
    const random = seeded(64);
    flood(context, terrain.timber);
    for (let row = 0; row < 19; row++) {
        const y = row * 52 - 12;
        for (let x = -between(random, 0, 300); x < boardWidth; ) {
            const wide = between(random, 320, 620);
            block(context, alpha(pick(random, [terrain.trunk, terrain.plank, terrain.lane]), between(random, 0.35, 0.62)), x + 2, y + 2, wide - 4, 48, 6);
            for (const grain of [14, 30]) line(context, alpha(terrain.timber, 0.45), strokes.hair, [[x + 20, y + grain], [x + wide * 0.4, y + grain + between(random, -7, 7)], [x + wide - 20, y + grain]]);
            if (random() < 0.5) ring(context, alpha(terrain.timber, alphas.soft), strokes.thin, x + wide * between(random, 0.2, 0.8), y + 25, 13, 7);
            for (const nail of [14, wide - 16]) disc(context, alpha(colours.chrome, alphas.soft), x + nail, y + 26, 3);
            x += wide;
        }
    }
    context.fillStyle = fadeDown(context, 0, floorY, alpha(colours.chrome, 0.5), alpha(colours.chrome, 0.16), alpha(colours.chrome, 0.28));
    context.fillRect(0, 0, boardWidth, floorY);
};

const paintFloor = (context: Paint) => {
    const random = seeded(8);
    context.fillStyle = fadeDown(context, floorY, boardHeight, terrain.trunk, terrain.timber);
    context.fillRect(0, floorY, boardWidth, boardHeight - floorY);
    for (let seam = -12; seam <= 12; seam++) line(context, alpha(colours.chrome, alphas.faded), strokes.thin, [[960 + seam * 90, floorY], [960 + seam * 132, boardHeight]]);
    shade(context, 960, floorY, 1100, 22, 0, 0.5);
    for (const [reach, colour] of [[430, terrain.tile], [380, terrain.sail], [330, terrain.slate], [230, terrain.sail], [180, terrain.tile]] as const) disc(context, colour, 960, 1040, reach, reach * 0.17);
    for (const [x, y, turn, colour] of [[360, 1008, -0.16, terrain.macaw], [452, 1024, 0.2, terrain.gold], [1520, 1012, 0.12, terrain.tile]] as const) {
        context.save();
        context.translate(x, y);
        context.rotate(turn);
        block(context, colour, -56, -24, 112, 48, 6);
        block(context, terrain.sail, -48, -17, 46, 34, 4);
        for (const [along, down] of [[6, -17], [6, 2]]) block(context, terrain.sail, along, down, 42, 15, 4);
        disc(context, colours.chrome, -26, 2, 10, 8);
        line(context, terrain.sail, 4, [[-34, -8], [-26, -14], [-18, -8]]);
        context.restore();
        random();
    }
};

const hours = [
    { sky: [terrain.macaw, terrain.drift, terrain.cap], bright: 1.6, ray: 0.34 },
    { sky: [terrain.bloom, terrain.lava, terrain.gold], bright: 1.45, ray: 0.26 },
    { sky: [terrain.shade, terrain.pool, terrain.macaw], bright: 1.2, ray: 0.12 },
];
const hourOf = (round: number): number => (round <= 4 ? 0 : round <= 7 ? 1 : 2);

const paintPorthole = (context: Paint, hour: number) => {
    const [x, y] = porthole;
    disc(context, terrain.timber, x, y, 112);
    disc(context, terrain.plank, x, y, 104);
    for (let bolt = 0; bolt < 8; bolt++) disc(context, terrain.gold, x + Math.cos(bolt * 0.785 + 0.39) * 95, y + Math.sin(bolt * 0.785 + 0.39) * 95, 5);
    context.save();
    context.beginPath();
    context.arc(x, y, 84, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = fadeDown(context, y - 84, y + 84, ...hours[hour].sky);
    context.fillRect(x - 90, y - 90, 180, 180);
    if (hour === 2) for (const [along, down, size] of [[-52, -20, 3], [-30, 4, 2], [58, -34, 3], [64, 2, 2], [-8, -30, 2]]) disc(context, terrain.cap, x + along, y + down, size);
    for (const [along, down, size] of [[-50, 64, 44], [10, 78, 50], [66, 60, 40]]) disc(context, terrain.crown, x + along, y + down, size, size * 0.8);
    line(context, terrain.trunk, 13, [[x - 96, y + 26], [x - 10, y + 36], [x + 96, y + 22]]);
    context.restore();
};

const paintShelf = (context: Paint) => {
    const shelfY = 640;
    for (const x of [44, 180]) shape(context, terrain.timber, [[x - 8, shelfY], [x + 8, shelfY], [x + 8, shelfY + 44]], 4);
    block(context, terrain.plank, 12, shelfY, 206, 18, 6);
    for (const [index, colour] of [terrain.tile, terrain.macaw, terrain.gold, terrain.moss, terrain.bloom].entries()) block(context, colour, 24 + (index % 2) * 6, shelfY - 15 - index * 14, 92, 13, 4);
    block(context, alpha(terrain.cap, alphas.faded), 142, shelfY - 78, 56, 78, 14);
    for (let marble = 0; marble < 12; marble++) disc(context, [terrain.macaw, terrain.gold, terrain.tile, terrain.leaf][marble % 4], 154 + (marble % 4) * 11, shelfY - 10 - Math.floor(marble / 4) * 12, 6);
    block(context, terrain.gold, 138, shelfY - 88, 64, 14, 6);
    shadow(context, 104, 930, 70);
    for (const foot of [52, 108, 158]) line(context, terrain.timber, 10, [[106, 800], [foot, 928]]);
    context.save();
    context.translate(106, 792);
    context.rotate(-0.62);
    for (const [from, wide, half, colour] of [[-74, 66, 15, terrain.gold], [-12, 62, 20, terrain.tile], [46, 60, 26, terrain.gold], [100, 12, 31, terrain.plank]] as const) block(context, colour, from, -half, wide, half * 2, 6);
    context.restore();
};

const trunkX = 1806;

const paintTrunk = (context: Paint) => {
    const random = seeded(31);
    shade(context, trunkX, 520, 130, 620, 0, 0.42);
    shape(context, terrain.trunk, [[trunkX - 70, -40], [trunkX + 66, -40], [trunkX + 60, 420], [trunkX + 74, 700], [trunkX + 112, 1100], [trunkX - 118, 1100], [trunkX - 78, 700], [trunkX - 64, 420]], 60);
    for (let groove = 0; groove < 20; groove++) {
        const [x, y, long] = [trunkX + between(random, -54, 50), between(random, 40, 930), between(random, 50, 130)];
        line(context, alpha(random() < 0.6 ? terrain.timber : terrain.plank, alphas.soft), between(random, 4, 8), [[x, y], [x + between(random, -8, 8), y + long / 2], [x + between(random, -5, 5), y + long]]);
    }
    for (const [reach, colour] of [[34, terrain.timber], [25, terrain.plank], [15, terrain.timber]] as const) disc(context, colour, trunkX - 14, 330, reach * 0.8, reach);
    for (const side of [-46, 46]) line(context, terrain.thatch, 8, [[trunkX + side, 470], [trunkX + side * 1.04, 720], [trunkX + side * 0.98, 1000]]);
    for (let rung = 0; rung < 7; rung++) {
        const y = 520 + rung * 74;
        block(context, terrain.plank, trunkX - 62, y, 124, 18, 8);
        for (const side of [-46, 46]) disc(context, terrain.thatch, trunkX + side, y + 9, 10, 12);
    }
    disc(context, colours.chrome, trunkX, 1000, 92, 20);
};

const paintCork = (context: Paint) => {
    const random = seeded(17);
    const { x, y, width, height } = cork;
    block(context, terrain.timber, x - 22, y - 22, width + 44, height + 44, 30);
    block(context, terrain.plank, x - 16, y - 16, width + 32, height + 32, 26);
    block(context, terrain.timber, x - 5, y - 5, width + 10, height + 10, 18);
    block(context, terrain.trunk, x, y, width, height, 14);
    for (let crumb = 0; crumb < 1500; crumb++) disc(context, alpha(pick(random, [terrain.timber, terrain.thatch, terrain.plank]), between(random, 0.2, 0.6)), x + 10 + random() * (width - 20), y + 10 + random() * (height - 20), between(random, 1.5, 5), between(random, 1.2, 3.4), random() * 3);
    context.lineWidth = 14;
    context.strokeStyle = alpha(colours.chrome, 0.16);
    frame(context, x + 7, y + 7, width - 14, height - 14, 12);
    context.save();
    context.translate(350, 226);
    context.rotate(-0.09);
    shape(context, terrain.sail, [[-78, -54], [80, -50], [76, 54], [-74, 50]], 8);
    shape(context, terrain.gold, [[-50, -26], [-6, -38], [44, -20], [54, 20], [6, 36], [-46, 22]], 22);
    context.setLineDash([7, 9]);
    line(context, terrain.tile, 4, [[-34, 14], [-8, -20], [10, 14], [34, -4]]);
    context.setLineDash([]);
    for (const side of [-1, 1]) line(context, terrain.tile, 5, [[28, -4 - side * 7], [42, -4 + side * 7]]);
    disc(context, terrain.tile, 0, -46, 8);
    context.restore();
    context.save();
    context.translate(1574, 228);
    context.rotate(0.08);
    block(context, terrain.sail, -70, -58, 140, 116, 8);
    context.fillStyle = fadeDown(context, -48, 24, terrain.macaw, terrain.drift);
    context.fillRect(-60, -48, 120, 78);
    block(context, terrain.frond, -60, 14, 120, 16, 0);
    block(context, terrain.trunk, -8, -18, 16, 40, 4);
    disc(context, terrain.crown, 0, -26, 34, 22);
    block(context, terrain.plank, -20, -26, 40, 22, 4);
    disc(context, terrain.tile, 0, -50, 8);
    context.restore();
    const wide = 1010;
    for (const side of [-1, 1]) line(context, terrain.timber, 5, [[960 + side * 380, y - 8], [960 + side * 400, signY - 40]]);
    block(context, terrain.timber, 960 - wide / 2, signY - 50, wide, 100, 18);
    block(context, terrain.shade, 960 - wide / 2 + 9, signY - 41, wide - 18, 82, 14);
    for (const side of [-1, 1]) disc(context, terrain.gold, 960 + side * (wide / 2 - 26), signY, 6);
};

const paintHouse = (context: Paint, hour: number) => {
    paintWall(context);
    paintFloor(context);
    paintTrunk(context);
    paintPorthole(context, hour);
    paintShelf(context);
    paintCork(context);
    beam(context, terrain.cap, hours[hour].ray, [porthole[0] + 60, porthole[1] + 10], [1180, 1010], 130, 420);
    vignette(context, 0.4);
};

const drawOwl = (context: Paint, awake: number, now: number) => {
    const [x, y] = [porthole[0] + 22, porthole[1] + 2];
    context.save();
    context.beginPath();
    context.arc(...porthole, 84, 0, Math.PI * 2);
    context.clip();
    for (const [along, down, size, phase] of [[-70, -54, 34, 0], [-34, -78, 38, 1.4], [40, -82, 34, 2.6], [78, -50, 30, 3.8]]) {
        const sway = Math.sin(now / 900 + phase) * 4;
        for (const [side, lean] of [[-14, 0.5], [12, -0.6], [0, 1.4]]) disc(context, side ? "#5f9d56" : "#79b568", porthole[0] + along + side + sway, porthole[1] + down + sway * 0.5, size * 0.62, size * 0.36, lean + sway * 0.02);
    }
    for (const foot of [-8, 8]) disc(context, "#d9a441", x + foot, y + 33, 6, 4);
    disc(context, "#94704e", x, y, 27, 33);
    disc(context, "#d8c19b", x, y + 10, 17, 20);
    for (const side of [-1, 1]) disc(context, "#7a5a3d", x + side * 24, y + 6, 8, 20, side * -0.2);
    context.translate(x, y - 20);
    context.rotate(Math.sin(now / 1500) * 0.14 + awake * 0.5);
    disc(context, "#94704e", 0, 0, 27, 22);
    for (const side of [-1, 1]) {
        shape(context, "#94704e", [[side * 10, -14], [side * 24, -32], [side * 26, -8]], 6);
        disc(context, "#f4ead2", side * 11, -1, 11);
        const open = Math.sin(now / 420) > -0.985 ? 1 : 0.15;
        disc(context, colours.chrome, side * 11, -1, 5.5 + awake * 2, (5.5 + awake * 2) * open);
    }
    shape(context, "#d9a441", [[-5, 4], [5, 4], [0, 14]], 3);
    context.restore();
};

const drawLantern = (context: Paint, now: number) => {
    context.save();
    context.translate(1708, 56);
    context.rotate(Math.sin(now / 1200) * 0.05);
    drawGlow(context, 0, 128, 190 + 10 * Math.sin(now / 210), colours.warning);
    line(context, terrain.timber, 5, [[0, 0], [0, 84]]);
    ring(context, "#8d9096", 5, 0, 94, 15);
    block(context, "#8d9096", -25, 100, 50, 12, 6);
    disc(context, "#ffe7a8", 0, 136, 23, 27);
    const flicker = 1 + 0.1 * Math.sin(now / 130);
    shape(context, colours.warning, [[-9, 150], [0, 118 - 8 * flicker], [9, 150]], 8);
    for (const side of [-22, 22]) line(context, "#8d9096", 4, [[side, 108], [side * 1.14, 136], [side, 164]]);
    block(context, "#8d9096", -28, 160, 56, 13, 6);
    context.restore();
};

const pins = ["#6f9fd0", "#d9694f", "#d9b04a", "#6fae6a"];

const papers = ["#f6f1e4", "#d8ebf2", "#f7dfd6", "#e0eed2", "#f5e7b8", "#e6ddf3"];

const drawCard = (context: Paint, box: Box, place: number, round: number, word: string, grown: number, edging: string | null, edged: number) => {
    const paper = papers[round % papers.length];
    context.save();
    context.translate(box.x + box.width / 2, box.y + 20);
    context.rotate([-0.018, 0.012, -0.01, 0.02, -0.014][(place + round) % 5]);
    context.scale(grown, grown);
    const flat = { x: -box.width / 2, y: -20, width: box.width, height: box.height, radius: box.radius };
    const pin = pins[(place + round) % pins.length];
    const isToy = drawSheet(context, hourOf(round), box, paper, pin);
    if (!isToy) {
        drawBoxes(context, [flat], { fill: paper });
        block(context, terrain.shade, flat.x + 12, flat.y + box.height - 84, box.width - 24, 72, 14);
    }
    const wide = box.height - 152;
    drawStill(context, `splash picture ${word} ${wide} ${paper}`, [0, (box.height - 84) / 2 - 12, wide + 16, wide + 16], (still) => drawPicture(still, word, 0, 0, wide, paper));
    const size = Math.min(sizes.heading, (sizes.heading * (box.width - 56)) / textWidth(context, word, sizes.heading, 700));
    drawText(context, word, 0, flat.y + box.height - 46, { size, weight: 700, align: "center" });
    if (!isToy) {
        disc(context, "rgba(0, 0, 0, 0.18)", 3, -2, 13, 11);
        disc(context, domed(context, pin, 0, -6, 12), 0, -6, 12);
    }
    context.globalAlpha *= edged;
    if (edging) drawOutline(context, flat, edging);
    context.restore();
};

const drawCards = (context: CanvasRenderingContext2D, view: GreatMindsView, question: Question, page: DrawPage) => {
    const { now, you } = page;
    const [order, age, gone] = [orderOf(question.round, you ?? -1), now - question.at, view.endedAt === null ? -1 : now - view.endedAt];
    if (age < 0) return;
    const fade = gone < 0 || question.round === rounds ? 1 : ease((showFor - lead - gone) / fadeFor);
    const groups = view.picks && groupsOf(view.picks, question.round);
    const biggest = groups ? Math.max(2, ...groups.map((group) => group.length)) : 0;
    const settled = ease(gone / fadeFor);
    context.globalAlpha = fade * settled;
    const tops = order.flatMap((choice, place) => (groups?.[choice]?.length === biggest ? [cardBox(place, order.length)] : []));
    for (const box of tops) for (const reach of [290, 330]) drawGlow(context, box.x + box.width / 2, box.y + box.height / 2 + 30, reach + 14 * Math.sin(now / 200), colours.warning);
    const mine = groups ? (view.picks?.[you ?? -1] ?? null) : yourPick(question, page);
    const hovered = mine === null && !groups && now < question.until && page.pointer && you !== undefined ? cardAt(question.round, you, page.pointer) : -1;
    const hover = ease(shownFor("greatMindsHover", hovered < 0 ? null : hovered, now) / pressFor);
    const chosen = ease(shownFor("greatMindsPick", mine === null ? null : `${question.round} ${mine}`, now) / fadeFor);
    order.forEach((choice, place) => {
        const group = groups?.[choice] ?? [];
        const most = groups !== null && group.length === biggest;
        const box = cardBox(place, order.length);
        const x = box.x + box.width / 2;
        const waiting = mine !== null && mine !== choice ? 1 - 0.35 * chosen : 1;
        context.globalAlpha = fade * (waiting + ((group.length ? 1 : 0.5) - waiting) * settled);
        const [edging, edged] = most ? [colours.warning, settled] : choice === mine ? [colours.accent, chosen] : choice === hovered ? [colours.textSoft, hover] : [null, 0];
        drawCard(context, box, place, question.round, question.words[choice], bounceIn((age - place * 60) / 340) + (choice === hovered ? 0.02 * hover : 0) + (most ? 0.03 * bounceIn(gone / 300) : 0), edging, edged);
        context.globalAlpha = fade;
        if (choice === mine && settled < 1 && you !== undefined) drawMarker(context, you, box.x + box.width - 30, box.y + 34, markers.card * 1.3 * Math.max(0, bounceIn(chosen)) * (1 - settled));
        if (!group.length) return;
        context.globalAlpha = fade * settled;
        drawFinds(
            context,
            [...group].sort((one, other) => Number(view.first.includes(other)) - Number(view.first.includes(one))).map((slot) => ({ slot, text: view.first.includes(slot) ? `First +${worthOf(question.round, 1)}` : undefined })),
            x,
            cardBottom + gap * 1.5,
            group.length > 1 ? colours.goodTonal : null,
            apartIn(order.length) - gap,
        );
        drawText(context, group.length > 1 ? `${countText(worthOf(question.round, (group.length - 1) * view.worth), "Point")} Each` : "No Match", x, cardBottom + gap * 3 + tagHeight + sizes.title / 2, { size: sizes.title, weight: 700, align: "center" });
    });
    context.globalAlpha = fade;
    for (const box of tops) drawBurst(context, box.x + box.width / 2, box.y + box.height / 2, 300, colours.warning, gone / 900, 18);
    context.globalAlpha = 1;
};

export default {
    id: "greatMinds",
    title: "Great Minds",
    rules: ["Pick what the others pick", "Each match is a point", "The first gets one more"],
    blurb: "Pick what everyone else picks",
    track: "party",
    mouse: "point",
    air: "glitter",
    noticeTop: belowRound,
    luckySpots: () => [[112, 500], [130, 900], [1806, 420], [1806, 740]].map(([x, y]) => ({ x, y })),

    start: (slots, random, goAt) => ({
        slots,
        questions: shuffle(random, questions.map((group) => pick(random, group))),
        words: shuffle(random, pictureWords).slice(0, mostWords),
        worth: slots.length === 2 ? pairWorth : 1,
        round: 0,
        question: null,
        picks: {},
        seen: {},
        endedAt: null,
        nextAt: Math.round(goAt) + firstAfter,
        points: zeros(slots),
        agreed: zeros(slots),
    }),

    tick: (game, now, positions, lags, effects) => {
        const question = game.question;
        if (!question || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        const everyone = now >= question.at && game.slots.every((slot) => game.away?.has(slot) || game.picks[slot] !== undefined);
        if (everyone || now >= question.until + grace) settle(game, question.round, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const question = game.question;
        if (!question || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.picks[slot] !== undefined) return;
        const seen = now - message.lag;
        const choice = cardAt(question.round, slot, message);
        if (choice < 0 || seen < question.at || seen >= question.until) return;
        game.picks[slot] = choice;
        game.seen[slot] = seen;
        effects.push({ kind: "sound", name: "tick", slot });
    },

    view: (game) => ({
        endsAt: game.endedAt === null && game.question ? game.question.until : game.nextAt,
        round: game.round,
        question: game.question,
        picked: Object.keys(game.picks).map(Number),
        picks: game.endedAt === null ? null : game.picks,
        first: game.endedAt === null ? [] : firstOf(game),
        endedAt: game.endedAt,
        worth: game.worth,
        points: game.points,
    }),

    secret: (game, slot): GreatMindsSecret => ({ pick: game.picks[slot] ?? null }),

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, luck }) => {
        const question = view.question;
        if (!question || view.picks || view.picked.includes(slot) || now < question.at + 1400 + luck(`late ${question.round}`) * 3600) return null;
        const draws = question.words.map((word, choice) => (bold.includes(word) ? 1.3 : 0.7) * (0.5 + luck(`${question.round} ${choice}`)));
        const box = cardBox(orderOf(question.round, slot).indexOf(draws.indexOf(Math.max(...draws))), draws.length);
        return { x: box.x + box.width * (0.3 + 0.4 * luck(`x ${question.round}`)), y: box.y + box.height * (0.3 + 0.4 * luck(`y ${question.round}`)), click: true };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const question = view.question;
        const hour = hourOf(view.round);
        const next = hourOf(view.round + 1);
        layAhead(`greatMinds ${next}`, () => drawHouse(context, { ...cork, radius: 0 }, signY, next) && stirHouse(context, now, next, null));
        const isToy = drawHouse(context, { ...cork, radius: 0 }, signY, hour);
        if (isToy) {
            const quickest = question && view.picks && view.first.length ? cardBox(orderOf(question.round, you ?? -1).indexOf(view.picks[view.first[0]]), choicesIn(question.round)) : null;
            stirHouse(context, now, hour, quickest && view.endedAt !== null ? { x: quickest.x + quickest.width / 2, since: now - view.endedAt } : null);
            for (const round of [view.round, view.round + 1]) if (round > 0 && round <= rounds) readySheet(context, hourOf(round), cardBox(0, choicesIn(round)), papers[round % papers.length], pins);
        } else {
            drawLayer(context, "greatMinds", String(hour), (layer) => paintHouse(layer, hour), hours[hour].bright);
            bulbs(context, [-10, 96], [cork.x + 20, cork.y - 8], 60, 5, now);
            for (const from of [cork.x + 20, 960]) bulbs(context, [from, cork.y - 8], [from + 704, cork.y - 8], 26, 12, now);
            drawOwl(context, view.endedAt === null ? 0 : Math.sin(clamp((now - view.endedAt) / 1400, 0, 1) * Math.PI), now);
            drawLantern(context, now);
        }
        drawRound(context, Math.max(view.round, 1), rounds, isToy);
        if (question && now >= question.at) {
            const size = Math.min(sizes.display, (sizes.display * 890) / textWidth(context, question.text, sizes.display, 700));
            context.globalAlpha = Math.min(ease((now - question.at) / fadeFor), view.endedAt === null || question.round === rounds ? 1 : ease((view.endedAt + showFor - lead - now) / fadeFor));
            drawText(context, question.text, boardWidth / 2, signY, { size, weight: 700, align: "center" });
            if (view.endedAt !== null) context.globalAlpha = 1 - ease((now - view.endedAt) / fadeFor);
            if (question.round === rounds) drawText(context, "Double", boardWidth / 2, 872, { size: sizes.title, weight: 700, align: "center" });
            drawFinds(context, view.picked.map((slot) => ({ slot })), boardWidth / 2, cardBottom + gap * 1.5);
            context.globalAlpha = 1;
            drawCards(context, view, question, page);
        }
        const spot = you === undefined ? undefined : page.positions?.[you];
        if (you !== undefined && spot) drawMarkers(context, [{ slot: you, x: spot.x, y: spot.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Hive Mind",
        lines: ["Never had a thought of their own", "Says what everyone is thinking"],
        lowest: false,
        entries: game.slots.filter((slot) => (game.agreed[slot] ?? 0) >= agreedLeast).map((slot) => ({ slot, value: game.agreed[slot], text: countText(game.agreed[slot], "Round") })),
    }),
} satisfies MiniGame<GreatMindsGame, GreatMindsView>;

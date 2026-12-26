import { drawIcon } from "../Icons.ts";
import type { Icon } from "../Icons.ts";
import { countText, depths, domed, drawShadowOf, drawStill, font, shadowRoom, strokes, colours } from "../Theme.ts";
import { ballSteps, balloonReach, bombReach, bootSteps, harms, healItem, luckyStars, magnetReach, mapReach, purseStars, reaches, rockets, rushSteps, trailSteps } from "./Turn.ts";
import type { Item } from "./Turn.ts";
import type { Corner } from "../Outline.ts";
import { block, disc, line, shape } from "../Scenery.ts";

const heartsText = (item: Item) => countText(harms[item]!, "heart");

export const itemTexts: { [item in Item]: { title: string; short: string; about: string | string[] } } = {
    twice: { title: "Double Dice", short: "Roll two dice this go", about: "Roll two dice this go and walk their sum" },
    triple: { title: "Triple Dice", short: "Roll three dice this go", about: "Roll three dice this go and walk their sum" },
    number: { title: "Lucky Die", short: "Pick your own number", about: "Pick the number you roll this go" },
    boots: { title: "Speed Boots", short: `Walk ${bootSteps} steps more`, about: `Walk ${bootSteps} steps more than you roll this go` },
    again: { title: "Encore", short: "Go twice in a row", about: "Have another whole go right after this one" },
    balloon: { title: "Balloon", short: "Fly close to a gem", about: `Fly to ${balloonReach} steps from the farthest gem before you roll` },
    swap: { title: "Swap", short: "Trade places with a rival", about: "Trade places with a rival before you roll" },
    cannon: { title: "Cannon", short: "Fires you far away", about: "Fires you onto a random space far away before you roll" },
    twister: { title: "Whirlwind", short: "Shuffles all the players", about: ["Everyone lands where somebody else stood", "Only players by the start stay where they are"] },
    stars: { title: "Star Trail", short: `A star every ${trailSteps} steps`, about: `Every ${trailSteps} steps you walk this go give you a star` },
    gold: { title: "Golden Touch", short: "Gems count double", about: "Every gem you take this go counts double" },
    magnet: { title: "Magnet", short: "Pulls in a gem nearby", about: `Pulls in a gem within ${magnetReach} steps of your landing` },
    map: { title: "Treasure Map", short: "A new gem lands nearby", about: `A new gem lands about ${mapReach} steps from you before you roll` },
    quake: { title: "Earthquake", short: "Moves every gem", about: ["Every gem jumps to a new space", `One of them lands about ${mapReach} steps from you`] },
    slots: { title: "Slot Machine", short: "Spin for a random prize", about: [`Always wins ${luckyStars} or ${luckyStars * 2} stars or an item`, "With luck all your hearts or a treasure"] },
    box: { title: "Mystery Box", short: "Becomes a random item", about: ["Turns into any item you could use now", "You use that one at once"] },
    shield: { title: "Shield", short: "Blocks the next bad thing", about: ["Blocks the next weapon or thief", "It also stops the ghost and anything left on a space"] },
    mirror: { title: "Mirror", short: "Sends an attack back", about: ["The next weapon aimed at you hits whoever used it", "A thief gets nothing"] },
    heal: { title: "First Aid", short: `Heals ${healItem} hearts`, about: `Gives you back ${healItem} hearts` },
    trade: { title: "Heart Swap", short: "Trade hearts with a rival", about: "Pick a rival with more hearts than you and trade" },
    trap: { title: "Trap", short: `Takes ${luckyStars} stars from a rival`, about: ["Leave it on your space", `The next rival to stop there gives you ${luckyStars} stars`] },
    mine: { title: "Mine", short: `Costs a rival ${heartsText("mine")}`, about: ["Leave it on your space", `The next rival to stop there loses ${heartsText("mine")}`] },
    banana: { title: "Banana Peel", short: "Stops a rival's walk", about: ["Leave it on your space", "The next rival to walk over it slips and stops there"] },
    sling: { title: "Slingshot", short: `${heartsText("sling")} within ${reaches.sling} steps`, about: `A rival you pick within ${reaches.sling} steps loses ${heartsText("sling")}` },
    rocket: { title: "Rocket", short: `${heartsText("rocket")} from anyone`, about: `Any rival you pick loses ${heartsText("rocket")}` },
    bomb: { title: "Bomb", short: `${heartsText("bomb")} to all close by`, about: `Every rival within ${bombReach} steps of you loses ${heartsText("bomb")}` },
    storm: { title: "Thunderstorm", short: `${heartsText("storm")} from every rival`, about: `Every rival loses ${heartsText("storm")}` },
    bowl: { title: "Bowling Ball", short: `${heartsText("bowl")} from all it hits`, about: [`Rolls ${ballSteps} steps towards the nearest rival and on`, `Every rival on its way loses ${heartsText("bowl")}`] },
    fireworks: { title: "Fireworks", short: `${rockets} hits on random rivals`, about: [`Each of ${rockets} rockets takes ${heartsText("fireworks")} from a random rival`, "It can hit the same one again"] },
    slow: { title: "Hourglass", short: "Halves a rival's next roll", about: "A rival you pick walks half of what they roll next" },
    pocket: { title: "Pickpocket", short: `An item within ${reaches.pocket} steps`, about: `Take an item from a rival you pick within ${reaches.pocket} steps` },
    purse: { title: "Star Grab", short: `${purseStars} stars within ${reaches.purse} steps`, about: `Take ${purseStars} stars from a rival you pick within ${reaches.purse} steps` },
    thief: { title: "Gem Thief", short: `A treasure within ${reaches.thief} steps`, about: `Take a treasure from a rival you pick within ${reaches.thief} steps` },
    whistle: { title: "Ghost Whistle", short: "Sends the ghost to a rival", about: ["The ghost hunts a rival you pick this round", `It comes up to ${rushSteps} steps`] },
    ufo: { title: "UFO", short: "Carries a rival away", about: "Drops a rival you pick onto a random space far away" },
};

const tones = { move: "#3b82f6", gather: colours.coin, safe: "#059669", hurt: "#dc2626", rob: "#9333ea" };

const looks: { [item in Item]: { tone: keyof typeof tones; icon: Icon | null; count?: string } } = {
    twice: { tone: "move", icon: "dice", count: "2" },
    triple: { tone: "move", icon: "dice", count: "3" },
    number: { tone: "move", icon: "pin" },
    boots: { tone: "move", icon: "run" },
    again: { tone: "move", icon: "replay" },
    balloon: { tone: "move", icon: null },
    swap: { tone: "move", icon: "swap" },
    cannon: { tone: "move", icon: null },
    twister: { tone: "move", icon: null },
    stars: { tone: "gather", icon: "sparkles" },
    gold: { tone: "gather", icon: "diamond", count: "2" },
    magnet: { tone: "gather", icon: null },
    map: { tone: "gather", icon: "map" },
    quake: { tone: "gather", icon: null },
    slots: { tone: "gather", icon: null },
    box: { tone: "gather", icon: null },
    shield: { tone: "safe", icon: "shield" },
    mirror: { tone: "safe", icon: "reply" },
    heal: { tone: "safe", icon: "heart" },
    trade: { tone: "safe", icon: null },
    trap: { tone: "hurt", icon: null },
    mine: { tone: "hurt", icon: "mine" },
    banana: { tone: "hurt", icon: null },
    sling: { tone: "hurt", icon: "aim" },
    rocket: { tone: "hurt", icon: "rocket" },
    bomb: { tone: "hurt", icon: null },
    storm: { tone: "hurt", icon: "bolt" },
    bowl: { tone: "hurt", icon: null },
    fireworks: { tone: "hurt", icon: null },
    slow: { tone: "rob", icon: "hourglass" },
    pocket: { tone: "rob", icon: "hand" },
    purse: { tone: "rob", icon: "stars" },
    thief: { tone: "rob", icon: "diamond" },
    whistle: { tone: "rob", icon: null },
    ufo: { tone: "rob", icon: null },
};

const white = "#ffffff";

const glyphs: { [item in Item]?: (context: CanvasRenderingContext2D, tone: string) => void } = {
    whistle: (context, tone) => {
        context.beginPath();
        context.moveTo(-0.7, 0.8);
        context.lineTo(-0.7, -0.15);
        context.arc(0, -0.15, 0.7, Math.PI, 0);
        context.lineTo(0.7, 0.8);
        for (const wave of [0.35, 0, -0.35, -0.7]) context.quadraticCurveTo(wave + 0.17, 0.4, wave, 0.8);
        context.fill();
        for (const side of [-1, 1]) disc(context, tone, side * 0.27, -0.15, 0.13, 0.19);
    },
    balloon: (context) => {
        disc(context, white, 0, -0.28, 0.62);
        for (const side of [-1, 1]) line(context, white, 0.12, [[side * 0.48, 0.1], [side * 0.18, 0.6]]);
        block(context, white, -0.24, 0.56, 0.48, 0.34, 0.1);
    },
    magnet: (context) => {
        context.lineCap = "butt";
        context.lineWidth = 0.42;
        context.beginPath();
        context.moveTo(-0.52, 0.36);
        context.lineTo(-0.52, -0.18);
        context.arc(0, -0.18, 0.52, Math.PI, Math.PI * 2);
        context.lineTo(0.52, 0.36);
        context.stroke();
        for (const side of [-1, 1]) block(context, white, side * 0.52 - 0.21, 0.5, 0.42, 0.3, 0.1);
    },
    bomb: (context) => {
        disc(context, white, -0.1, 0.16, 0.62);
        line(context, white, 0.16, [[0.26, -0.34], [0.4, -0.84], [0.78, -0.66]]);
    },
    trap: (context) => {
        for (const side of [-1, 1]) {
            context.beginPath();
            context.ellipse(0, side * 0.16, 0.95, 0.72, 0, 0, Math.PI, side < 0);
            context.lineTo(-0.62, side * 0.16);
            context.ellipse(0, side * 0.16, 0.62, 0.4, 0, Math.PI, 0, side > 0);
            context.closePath();
            context.fill();
            for (const tooth of [-0.42, 0, 0.42]) {
                const root = side * (tooth ? 0.48 : 0.62);
                shape(context, white, [[tooth - 0.18, root], [tooth + 0.18, root], [tooth * 0.9, side * 0.06]], 0.12);
            }
        }
    },
    slots: (context, tone) => {
        line(context, white, 0.15, [[0.6, 0.16], [0.88, 0.16], [0.88, -0.36]]);
        disc(context, white, 0.88, -0.5, 0.2);
        disc(context, white, -0.12, -0.44, 0.56, 0.46);
        block(context, white, -0.84, -0.5, 1.44, 1.1, 0.14);
        block(context, white, -0.98, 0.52, 1.72, 0.36, 0.12);
        block(context, tone, -0.7, -0.34, 1.16, 0.66, 0.08);
        for (const reel of [0, 1, 2]) {
            const x = -0.51 + reel * 0.39;
            block(context, white, x - 0.155, -0.27, 0.31, 0.52, 0.05);
            line(context, tone, 0.09, [[x - 0.08, -0.15], [x + 0.08, -0.15]]);
            line(context, tone, 0.09, [[x + 0.08, -0.15], [x - 0.02, 0.14]]);
        }
    },
    box: (context, tone) => {
        block(context, white, -0.76, -0.4, 1.52, 1.28, 0.08);
        block(context, tone, -0.94, -0.46, 1.88, 0.1, 0);
        block(context, white, -0.92, -0.88, 1.84, 0.44, 0.09);
        line(context, tone, 0.2, [[-0.27, 0.06], [-0.24, -0.18], [0.27, -0.2], [0.27, 0.12], [0.01, 0.2], [0, 0.36]]);
        disc(context, tone, 0, 0.63, 0.13);
    },
    cannon: (context, tone) => {
        line(context, white, 0.54, [[-0.42, 0.24], [0.5, -0.44]], "butt");
        line(context, white, 0.76, [[0.46, -0.41], [0.68, -0.57]], "butt");
        disc(context, white, -0.5, 0.3, 0.3);
        disc(context, tone, -0.14, 0.42, 0.5);
        disc(context, white, -0.14, 0.42, 0.42);
        disc(context, tone, -0.14, 0.42, 0.14);
    },
    twister: (context) => {
        for (const [down, reach, off] of [[-0.74, 0.86, 0], [-0.36, 0.66, 0.1], [0.02, 0.46, -0.06], [0.38, 0.24, 0.08]]) line(context, white, 0.24, [[off - reach, down - 0.05], [off, down + 0.13], [off + reach, down - 0.05]]);
        disc(context, white, 0, 0.8, 0.15);
    },
    quake: (context) => {
        shape(context, white, [[-1, 0.12], [-0.34, 0.12], [-0.06, 0.4], [-0.24, 0.58], [-0.04, 0.94], [-1, 0.94]], 0.05);
        shape(context, white, [[1, 0.12], [0.3, 0.12], [0.26, 0.4], [0.06, 0.6], [0.16, 0.94], [1, 0.94]], 0.05);
        drawIcon(context, "diamond", 0, -0.42, 0.62, white);
        for (const side of [-1, 1]) line(context, white, 0.14, [[side * 0.8, -0.1], [side * 0.9, -0.42], [side * 0.8, -0.74]]);
    },
    ufo: (context, tone) => {
        shape(context, "rgba(255, 255, 255, 0.55)", [[-0.36, 0.16], [0.36, 0.16], [0.68, 0.96], [-0.68, 0.96]], 0.1);
        disc(context, white, 0, -0.34, 0.44, 0.46);
        disc(context, tone, 0, -0.06, 1.02, 0.36);
        disc(context, white, 0, -0.02, 0.96, 0.32);
        for (const light of [-0.54, 0, 0.54]) disc(context, tone, light, light ? 0 : 0.06, 0.1);
    },
    bowl: (context, tone) => {
        disc(context, white, -0.6, 0.44, 0.27, 0.48);
        line(context, white, 0.2, [[-0.6, 0.2], [-0.6, -0.44]], "butt");
        disc(context, white, -0.6, -0.56, 0.19, 0.25);
        block(context, tone, -0.82, -0.3, 0.44, 0.11, 0);
        disc(context, tone, 0.27, 0.22, 0.74);
        disc(context, white, 0.27, 0.22, 0.64);
        for (const [x, y] of [[0.1, -0.08], [0.43, -0.12], [0.3, 0.19]]) disc(context, tone, x, y, 0.115);
    },
    banana: (context, tone) => {
        const along = (share: number, off: number): Corner => [-0.22 + Math.cos(share * 2.3) * (1 + off), -0.5 + Math.sin(share * 2.3) * (1 + off)];
        const shares = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1];
        const wide = (share: number) => 0.08 + 0.24 * Math.sin(share * Math.PI);
        shape(context, white, [...shares.map((share) => along(share, wide(share))), ...shares.toReversed().map((share) => along(share, -wide(share)))], 0.12);
        line(context, white, 0.2, [along(0.02, 0), [0.72, -0.84]]);
        line(context, tone, 0.08, [0.22, 0.4, 0.6, 0.8].map((share) => along(share, 0.02)));
    },
    fireworks: (context) => {
        const middle = -0.2;
        for (let ray = 0; ray < 8; ray++) {
            const [x, y] = [Math.sin((ray * Math.PI) / 4), Math.cos((ray * Math.PI) / 4)];
            if (ray) line(context, white, 0.17, [[x * 0.24, middle + y * 0.24], [x * 0.5, middle + y * 0.5]]);
            if (ray) disc(context, white, x * 0.76, middle + y * 0.76, 0.11);
        }
        line(context, white, 0.2, [[0, 0.12], [0.02, 0.5], [-0.12, 0.92]]);
    },
    trade: (context) => {
        for (const side of [-1, 1]) {
            drawIcon(context, "heart", side * 0.4, side * 0.4, 0.62, white);
            line(context, white, 0.13, [[side * 0.2, side * -0.66], [side * 0.72, side * -0.76], [side * 0.72, side * -0.34]]);
            shape(context, white, [[side * 0.5, side * -0.38], [side * 0.94, side * -0.38], [side * 0.72, side * -0.08]], 0.05);
        }
    },
};

export const toneOf = (item: Item): string => tones[looks[item].tone];

export const drawItem = (context: CanvasRenderingContext2D, item: Item, x: number, y: number, size: number, owner?: string): void => {
    const { tone, icon, count } = looks[item];
    const reach = owner ? size + strokes.thin : size;
    const room = reach * 2.4 + shadowRoom(depths.slight);
    drawStill(context, `item ${item} ${size} ${owner}`, [x, y, room, room], (still) => {
        still.lineJoin = still.lineCap = "round";
        drawShadowOf(still, depths.slight, () => still.arc(0, 0, reach, 0, Math.PI * 2));
        for (const [radius, fill] of [[reach, owner ?? tones[tone]], [size, domed(still, tones[tone], 0, 0, size)]] as const) disc(still, fill, 0, 0, radius);
        if (icon) drawIcon(still, icon, 0, 0, size * 0.72, white);
        else {
            still.save();
            still.scale(size * 0.62, size * 0.62);
            still.strokeStyle = still.fillStyle = white;
            glyphs[item]!(still, tones[tone]);
            still.restore();
        }
        if (!count) return;
        disc(still, `color-mix(in srgb, ${tones[tone]} 45%, black)`, size * 0.72, size * 0.66, size * 0.46);
        still.font = font(size * 0.7, 700);
        still.textAlign = "center";
        still.textBaseline = "middle";
        still.fillStyle = white;
        still.fillText(count, size * 0.72, size * 0.7);
    });
};

import { drawIcon } from "../Icons.ts";
import type { Icon } from "../Icons.ts";
import { depths, domed, drawShadowOf, font, strokes, colours } from "../Theme.ts";
import { balloonReach, bombReach, bootSteps, harms, healItem, luckyStars, magnetReach, mapReach, purseStars, reaches, rushSteps, trailSteps } from "./Turn.ts";
import type { Item } from "./Turn.ts";
import { disc, block, shape } from "../Scenery.ts";

const heartsText = (item: Item) => (harms[item] === 1 ? "1 heart" : `${harms[item]} hearts`);

export const itemTexts: { [item in Item]: { title: string; short: string; about: string | string[] } } = {
    twice: { title: "Double Dice", short: "Roll two dice this go", about: "Roll two dice this go and walk their sum" },
    triple: { title: "Triple Dice", short: "Roll three dice this go", about: "Roll three dice this go and walk their sum" },
    number: { title: "Lucky Die", short: "Pick your own number", about: "Pick the number you roll this go" },
    boots: { title: "Speed Boots", short: `Walk ${bootSteps} steps more`, about: `Walk ${bootSteps} steps more than you roll this go` },
    again: { title: "Encore", short: "Go twice in a row", about: "Have another whole go right after this one" },
    balloon: { title: "Balloon", short: "Fly close to a gem", about: `Fly to ${balloonReach} steps from the farthest gem before you roll` },
    swap: { title: "Swap", short: "Trade places with a rival", about: "Trade places with a rival before you roll" },
    stars: { title: "Star Trail", short: `A star every ${trailSteps} steps`, about: `Every ${trailSteps} steps you walk this go give you a star` },
    gold: { title: "Golden Touch", short: "Gems count double", about: "Every gem you take this go counts double" },
    magnet: { title: "Magnet", short: "Pulls in a gem nearby", about: `Pulls in a gem within ${magnetReach} steps of your landing` },
    map: { title: "Treasure Map", short: "A new gem lands nearby", about: `A new gem lands about ${mapReach} steps from you before you roll` },
    shield: { title: "Shield", short: "Blocks the next bad thing", about: ["Blocks the next weapon or thief", "It stops a trap and the ghost too"] },
    mirror: { title: "Mirror", short: "Sends an attack back", about: ["The next weapon aimed at you hits whoever used it", "A thief gets nothing"] },
    heal: { title: "First Aid", short: `Heals ${healItem} hearts`, about: `Gives you back ${healItem} hearts` },
    trap: { title: "Trap", short: `Takes ${luckyStars} stars from a rival`, about: ["Leave it on your space", `The next rival to stop there gives you ${luckyStars} stars`] },
    mine: { title: "Mine", short: `Costs a rival ${heartsText("mine")}`, about: ["Leave it on your space", `The next rival to stop there loses ${heartsText("mine")}`] },
    sling: { title: "Slingshot", short: `${heartsText("sling")} within ${reaches.sling} steps`, about: `A rival you pick within ${reaches.sling} steps loses ${heartsText("sling")}` },
    rocket: { title: "Rocket", short: `${heartsText("rocket")} from anyone`, about: `Any rival you pick loses ${heartsText("rocket")}` },
    bomb: { title: "Bomb", short: `${heartsText("bomb")} to all close by`, about: `Every rival within ${bombReach} steps of you loses ${heartsText("bomb")}` },
    storm: { title: "Thunderstorm", short: `${heartsText("storm")} from every rival`, about: `Every rival loses ${heartsText("storm")}` },
    slow: { title: "Hourglass", short: "Halves a rival's next roll", about: "A rival you pick walks half of what they roll next" },
    pocket: { title: "Pickpocket", short: `An item within ${reaches.pocket} steps`, about: `Take an item from a rival you pick within ${reaches.pocket} steps` },
    purse: { title: "Star Grab", short: `${purseStars} stars within ${reaches.purse} steps`, about: `Take ${purseStars} stars from a rival you pick within ${reaches.purse} steps` },
    thief: { title: "Gem Thief", short: `A treasure within ${reaches.thief} steps`, about: `Take a treasure from a rival you pick within ${reaches.thief} steps` },
    whistle: { title: "Ghost Whistle", short: "Sends the ghost after a rival", about: [`The ghost hunts a rival you pick this round`, `It comes up to ${rushSteps} steps`] },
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
    stars: { tone: "gather", icon: "sparkles" },
    gold: { tone: "gather", icon: "diamond", count: "2" },
    magnet: { tone: "gather", icon: null },
    map: { tone: "gather", icon: "map" },
    shield: { tone: "safe", icon: "shield" },
    mirror: { tone: "safe", icon: "reply" },
    heal: { tone: "safe", icon: "heart" },
    trap: { tone: "hurt", icon: null },
    mine: { tone: "hurt", icon: "mine" },
    sling: { tone: "hurt", icon: "aim" },
    rocket: { tone: "hurt", icon: "rocket" },
    bomb: { tone: "hurt", icon: null },
    storm: { tone: "hurt", icon: "bolt" },
    slow: { tone: "rob", icon: "hourglass" },
    pocket: { tone: "rob", icon: "hand" },
    purse: { tone: "rob", icon: "stars" },
    thief: { tone: "rob", icon: "diamond" },
    whistle: { tone: "rob", icon: null },
};

const drawGlyph = (context: CanvasRenderingContext2D, item: Item, x: number, y: number, size: number) => {
    context.strokeStyle = "#ffffff";
    context.fillStyle = "#ffffff";
    if (item === "whistle") {
        context.beginPath();
        context.moveTo(x - size * 0.7, y + size * 0.8);
        context.lineTo(x - size * 0.7, y - size * 0.15);
        context.arc(x, y - size * 0.15, size * 0.7, Math.PI, 0);
        context.lineTo(x + size * 0.7, y + size * 0.8);
        for (const wave of [0.35, 0, -0.35, -0.7]) context.quadraticCurveTo(x + size * (wave + 0.17), y + size * 0.4, x + size * wave, y + size * 0.8);
        context.fill();
        for (const side of [-1, 1]) disc(context, tones.rob, x + side * size * 0.27, y - size * 0.15, size * 0.13, size * 0.19);
    } else if (item === "balloon") {
        context.lineWidth = size * 0.12;
        disc(context, "#ffffff", x, y - size * 0.28, size * 0.62);
        context.beginPath();
        for (const side of [-1, 1]) {
            context.moveTo(x + side * size * 0.48, y + size * 0.1);
            context.lineTo(x + side * size * 0.18, y + size * 0.6);
        }
        context.stroke();
        block(context, "#ffffff", x - size * 0.24, y + size * 0.56, size * 0.48, size * 0.34, size * 0.1);
    } else if (item === "magnet") {
        context.lineCap = "butt";
        context.lineWidth = size * 0.42;
        context.beginPath();
        context.moveTo(x - size * 0.52, y + size * 0.36);
        context.lineTo(x - size * 0.52, y - size * 0.18);
        context.arc(x, y - size * 0.18, size * 0.52, Math.PI, Math.PI * 2);
        context.lineTo(x + size * 0.52, y + size * 0.36);
        context.stroke();
        for (const side of [-1, 1]) block(context, "#ffffff", x + side * size * 0.52 - size * 0.21, y + size * 0.5, size * 0.42, size * 0.3, size * 0.1);
    } else if (item === "bomb") {
        disc(context, "#ffffff", x - size * 0.1, y + size * 0.16, size * 0.62);
        context.lineWidth = size * 0.16;
        context.beginPath();
        context.moveTo(x + size * 0.26, y - size * 0.34);
        context.quadraticCurveTo(x + size * 0.4, y - size * 0.84, x + size * 0.78, y - size * 0.66);
        context.stroke();
    } else {
        for (const side of [-1, 1]) {
            context.beginPath();
            context.ellipse(x, y + side * size * 0.16, size * 0.95, size * 0.72, 0, 0, Math.PI, side < 0);
            context.lineTo(x - size * 0.62, y + side * size * 0.16);
            context.ellipse(x, y + side * size * 0.16, size * 0.62, size * 0.4, 0, Math.PI, 0, side > 0);
            context.closePath();
            context.fill();
            for (const tooth of [-0.42, 0, 0.42]) {
                const root = y + side * size * (tooth ? 0.48 : 0.62);
                shape(context, "#ffffff", [[x + size * (tooth - 0.18), root], [x + size * (tooth + 0.18), root], [x + size * tooth * 0.9, y + side * size * 0.06]], size * 0.12);
            }
        }
    }
};

export const drawItem = (context: CanvasRenderingContext2D, item: Item, x: number, y: number, size: number, owner?: string): void => {
    const { tone, icon, count } = looks[item];
    context.save();
    context.lineJoin = "round";
    context.lineCap = "round";
    const reach = owner ? size + strokes.thin : size;
    drawShadowOf(context, depths.slight, () => context.arc(x, y, reach, 0, Math.PI * 2));
    for (const [radius, fill] of [[reach, owner ?? tones[tone]], [size, domed(context, tones[tone], x, y, size)]] as const) disc(context, fill, x, y, radius);
    if (icon) drawIcon(context, icon, x, y, size * 0.72, "#ffffff");
    else drawGlyph(context, item, x, y, size * 0.62);
    if (count) {
        disc(context, `color-mix(in srgb, ${tones[tone]} 45%, black)`, x + size * 0.72, y + size * 0.66, size * 0.46);
        context.font = font(size * 0.7, 700);
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = "#ffffff";
        context.fillText(count, x + size * 0.72, y + size * 0.7);
    }
    context.restore();
};

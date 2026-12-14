// Treasure Trail's Items: What Each Says And How It Looks
import { drawShape } from "../Players.ts";
import { colours, drawGem, font, strokes } from "../Theme.ts";
import type { Item } from "./TreasureTurn.ts";

export const itemTexts: { [item in Item]: { title: string; short: string; about: string } } = {
    twice: { title: "Double Dice", short: "Roll two dice this go", about: "Roll two dice this go and walk their sum" },
    number: { title: "Lucky Die", short: "Pick your own number", about: "Pick the number you roll this go, 1 to 6" },
    again: { title: "Encore", short: "Go twice in a row", about: "Have another whole go right after this one" },
    stars: { title: "Star Trail", short: "A star for every step", about: "Every step you walk this go gives you a star" },
    gold: { title: "Golden Touch", short: "Gems count double", about: "Every gem you take this go counts double" },
    balloon: { title: "Balloon", short: "Fly close to a gem", about: "Fly to 3 steps from the gem farthest away, then roll" },
    shield: { title: "Shield", short: "Blocks a trap or ghost", about: "Blocks the next trap or ghost, then breaks" },
    magnet: { title: "Magnet", short: "Pulls in a gem nearby", about: "Pulls in the nearest gem within 3 steps of where you land this go" },
    swap: { title: "Swap", short: "Trade places with a rival", about: "Trade places with a rival you pick, then roll" },
    trap: { title: "Trap", short: "Leave it on this space", about: "Leave it on your space, the next rival to stop there gives you 3 stars" },
};

const dieOf = (context: CanvasRenderingContext2D, x: number, y: number, half: number, turn: number, spots: readonly (readonly [x: number, y: number])[], colour: string) => {
    context.save();
    context.translate(x, y);
    context.rotate(turn);
    context.fillStyle = colour;
    context.beginPath();
    context.roundRect(-half, -half, half * 2, half * 2, half * 0.35);
    context.fill();
    context.fillStyle = colours.chrome;
    for (const [spotX, spotY] of spots) {
        context.beginPath();
        context.arc(spotX * half, spotY * half, half * 0.2, 0, Math.PI * 2);
        context.fill();
    }
    context.restore();
};

// Each Within size Around Its Middle, In colour If Given
export const drawItem = (context: CanvasRenderingContext2D, item: Item, x: number, y: number, size: number, colour: string = colours.text): void => {
    context.save();
    context.lineJoin = "round";
    context.lineCap = "round";
    if (item === "twice") {
        dieOf(context, x + size * 0.38, y - size * 0.3, size * 0.52, 0.3, [[0, 0]], colours.textSoft);
        dieOf(context, x - size * 0.34, y + size * 0.26, size * 0.58, -0.2, [[-0.45, -0.45], [0, 0], [0.45, 0.45]], colour);
    } else if (item === "number") {
        dieOf(context, x, y, size * 0.8, 0, [[-0.45, -0.5], [-0.45, 0], [-0.45, 0.5], [0.45, -0.5], [0.45, 0], [0.45, 0.5]], colours.warning);
    } else if (item === "again") {
        // Two Arrows Chasing Each Other Round
        context.strokeStyle = colour === colours.text ? "#f472b6" : colour;
        context.lineWidth = Math.max(strokes.hair, size * 0.24);
        for (const turn of [0, Math.PI]) {
            const tip = turn + 2.3;
            context.beginPath();
            context.arc(x, y, size * 0.7, turn, tip);
            const [endX, endY] = [x + Math.cos(tip) * size * 0.7, y + Math.sin(tip) * size * 0.7];
            context.moveTo(endX + Math.cos(tip - 0.5) * size * 0.46, endY + Math.sin(tip - 0.5) * size * 0.46);
            context.lineTo(endX, endY);
            context.lineTo(endX - Math.cos(tip + 0.9) * size * 0.46, endY - Math.sin(tip + 0.9) * size * 0.46);
            context.stroke();
        }
    } else if (item === "stars") {
        // A Star With Two Small Ones In Its Wake
        drawShape(context, "star", x + size * 0.28, y - size * 0.24, size * 0.7, colours.warning);
        drawShape(context, "star", x - size * 0.42, y + size * 0.34, size * 0.38, colours.warning, 0.75);
        drawShape(context, "star", x - size * 0.84, y + size * 0.78, size * 0.22, colours.warning, 0.5);
    } else if (item === "gold") {
        // A Gem With Its Count
        drawGem(context, x, y, size * 0.92);
        context.fillStyle = colours.chrome;
        context.font = font(size * 0.8, 700);
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText("2", x, y + size * 0.04);
    } else if (item === "balloon") {
        // Striped, With Its Basket Under It
        context.strokeStyle = colours.textSoft;
        context.lineWidth = strokes.hair;
        context.beginPath();
        context.moveTo(x - size * 0.45, y + size * 0.1);
        context.lineTo(x - size * 0.18, y + size * 0.72);
        context.moveTo(x + size * 0.45, y + size * 0.1);
        context.lineTo(x + size * 0.18, y + size * 0.72);
        context.stroke();
        for (const [tone, wide] of [
            [colours.danger, 0.72],
            [colours.text, 0.42],
            [colours.danger, 0.16],
        ] as const) {
            context.fillStyle = tone;
            context.beginPath();
            context.ellipse(x, y - size * 0.28, size * wide, size * 0.72, 0, 0, Math.PI * 2);
            context.fill();
        }
        context.fillStyle = colours.warning;
        context.fillRect(x - size * 0.22, y + size * 0.66, size * 0.44, size * 0.32);
    } else if (item === "shield") {
        context.fillStyle = colours.accent;
        context.beginPath();
        context.moveTo(x, y - size);
        context.quadraticCurveTo(x + size * 0.45, y - size * 0.62, x + size * 0.82, y - size * 0.62);
        context.quadraticCurveTo(x + size * 0.86, y + size * 0.5, x, y + size);
        context.quadraticCurveTo(x - size * 0.86, y + size * 0.5, x - size * 0.82, y - size * 0.62);
        context.quadraticCurveTo(x - size * 0.45, y - size * 0.62, x, y - size);
        context.fill();
        context.fillStyle = colours.hover;
        context.beginPath();
        context.moveTo(x, y - size);
        context.quadraticCurveTo(x + size * 0.45, y - size * 0.62, x + size * 0.82, y - size * 0.62);
        context.quadraticCurveTo(x + size * 0.86, y + size * 0.5, x, y + size);
        context.fill();
    } else if (item === "magnet") {
        for (const [tone, from, to] of [
            [colours.danger, Math.PI, Math.PI * 2],
        ] as const) {
            context.strokeStyle = tone;
            context.lineCap = "butt";
            context.lineWidth = size * 0.5;
            context.beginPath();
            context.moveTo(x - size * 0.58, y + size * 0.45);
            context.lineTo(x - size * 0.58, y - size * 0.2);
            context.arc(x, y - size * 0.2, size * 0.58, from, to);
            context.lineTo(x + size * 0.58, y + size * 0.45);
            context.stroke();
        }
        context.fillStyle = colours.text;
        for (const side of [-1, 1]) context.fillRect(x + side * size * 0.58 - size * 0.25, y + size * 0.45, size * 0.5, size * 0.42);
    } else if (item === "swap") {
        // Two Arrows Passing Each Other
        context.lineWidth = Math.max(strokes.hair, size * 0.2);
        for (const [side, tone] of [
            [1, colours.good],
            [-1, colours.warning],
        ] as const) {
            const row = y - side * size * 0.38;
            context.strokeStyle = tone;
            context.beginPath();
            context.moveTo(x - side * size * 0.8, row);
            context.lineTo(x + side * size * 0.8, row);
            context.moveTo(x + side * size * 0.38, row - size * 0.34);
            context.lineTo(x + side * size * 0.8, row);
            context.lineTo(x + side * size * 0.38, row + size * 0.34);
            context.stroke();
        }
    } else {
        // Two Jaws Full Of Teeth, About To Shut
        context.fillStyle = colour;
        for (const side of [-1, 1]) {
            context.beginPath();
            context.ellipse(x, y + side * size * 0.12, size, size * 0.9, 0, 0, Math.PI, side < 0);
            context.lineTo(x - size * 0.66, y + side * size * 0.3);
            for (let tooth = 0; tooth < 4; tooth++) {
                context.lineTo(x + size * (tooth * 0.33 - 0.5), y + side * size * 0.02);
                context.lineTo(x + size * (tooth * 0.33 - 0.33), y + side * size * 0.42);
            }
            context.closePath();
            context.fill();
        }
    }
    context.restore();
};

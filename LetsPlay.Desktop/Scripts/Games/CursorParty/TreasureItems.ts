// Treasure Trail's Items: What Each Says And How It Looks
import { colours, strokes } from "../Theme.ts";
import type { Item } from "./TreasureTurn.ts";

export const itemTexts: { [item in Item]: { title: string; short: string; about: string } } = {
    twice: { title: "Double Dice", short: "Roll two dice this go", about: "Roll two dice this go and walk their sum" },
    number: { title: "Lucky Die", short: "Pick your own number", about: "Pick the number you roll this go, 1 to 6" },
    shield: { title: "Shield", short: "Blocks one bad thing", about: "Blocks the next snare, trap, cannonball or ghost, then breaks" },
    magnet: { title: "Magnet", short: "Pulls in a gem nearby", about: "Pulls in the nearest gem within 3 steps of where you land this go" },
    swap: { title: "Swap", short: "Trade places with a rival", about: "Trade places with a rival you pick, then roll" },
    trap: { title: "Trap", short: "Leave it on this space", about: "Leave it on your space, the next rival there gives you 3 stars and sits out a turn" },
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

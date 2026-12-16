// The Moving Garden Behind The Menus, And Lobby Faces
import { drawParty } from "./Games/CursorParty/PartyScenery.ts";
import { drawLook, playerColours, playerShapes } from "./Games/Players.ts";
import { boardHeight, boardWidth } from "./Games/Theme.ts";
import { drawAir, drawTrailOf, hats, trails } from "./Games/Toon.ts";

// Who Hops Across The Wooden Floor
const walkers = Array.from({ length: 7 }, (_, place) => ({ look: { shape: playerShapes[place], colour: playerColours[place], hat: (place * 3) % hats.length }, trail: (place * 2) % trails.length, pace: 0.045 + (place % 3) * 0.018, home: place * 310, row: 850 + (place % 3) * 78, size: 34 + (place % 3) * 7 }));

const paintGarden = (canvas: HTMLCanvasElement, now: number) => {
    const context = canvas.getContext("2d")!;
    const [width, height] = [Math.round(canvas.clientWidth * devicePixelRatio), Math.round(canvas.clientHeight * devicePixelRatio)];
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    // Covers The Window, Cut Evenly Where Its Shape Differs
    const scale = Math.max(width / boardWidth, height / boardHeight);
    context.setTransform(scale, 0, 0, scale, (width - boardWidth * scale) / 2, height - boardHeight * scale);
    drawParty(context, now);
    walkers.forEach(({ look, trail, pace, home, row, size }, place) => {
        const x = ((home + now * pace) % 2200) - 140;
        const y = row - Math.abs(Math.sin(now / 300 + place)) * 46;
        drawTrailOf(context, 100 + place, trail, { x, y }, size);
        context.fillStyle = "rgba(0, 0, 0, 0.25)";
        context.beginPath();
        context.ellipse(x, row + size * 1.1, size * 0.9, size * 0.28, 0, 0, Math.PI * 2);
        context.fill();
        drawLook(context, look, place, x, y, size, 1, { angle: 0 });
    });
    drawAir(context, "fruitSlice", now);
};

// data-look Holds Shape, Colour, Hat And Trail By Number
const paintFace = (canvas: HTMLCanvasElement, now: number, place: number) => {
    const [shape, colour, hat = 0, trail = 0] = (canvas.dataset.look ?? "").split(",").map(Number);
    const size = Math.round(canvas.clientWidth * devicePixelRatio);
    const context = canvas.getContext("2d");
    if (!context || !size || !playerShapes[shape] || !playerColours[colour]) return;
    if (canvas.width !== size) Object.assign(canvas, { width: size, height: size });
    context.setTransform(size / 100, 0, 0, size / 100, 0, 0);
    context.clearRect(0, 0, 100, 100);
    const hop = canvas.dataset.still === undefined ? Math.abs(Math.sin(now / 340 + place)) * 6 : 0;
    const spot = trail ? { x: 50 + Math.cos(now / 300) * 18, y: 60 + Math.sin(now / 300) * 12 } : { x: 50, y: 62 - hop };
    drawTrailOf(context, 200 + place, trail, spot, trail ? 12 : 26);
    drawLook(context, { shape: playerShapes[shape], colour: playerColours[colour], hat }, place, spot.x, spot.y, trail ? 14 : 26);
};

// Half The Screen's Frames Are Plenty Behind A Menu
let frame = 0;
const paint = (now: number) => {
    requestAnimationFrame(paint);
    if (frame++ % 2) return;
    const garden = document.getElementById("garden");
    if (garden instanceof HTMLCanvasElement) paintGarden(garden, now);
    document.querySelectorAll<HTMLCanvasElement>("canvas[data-look]").forEach((canvas, place) => paintFace(canvas, now, place));
};
requestAnimationFrame(paint);

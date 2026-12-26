import { drawLook, playerColours, playerShapes } from "./Games/Players.ts";
import { calm } from "./Games/Toy/Alive.ts";
import { asToys, openShop } from "./Games/Toy/Toys.ts";

const paint = (canvas: HTMLCanvasElement, mood = calm.mood) => {
    const { look = "" } = canvas.dataset;
    const [shape, colour, hat = 0] = look.split(",").map(Number);
    const size = Math.round(canvas.clientWidth * devicePixelRatio) * 2;
    const context = canvas.getContext("2d");
    if (!canvas.isConnected || !context || !size || !playerShapes[shape] || !playerColours[colour]) return;
    if (canvas.width !== size || canvas.height !== size) Object.assign(canvas, { width: size, height: size });
    context.setTransform(size / 100, 0, 0, size / 100, 0, 0);
    const worn = { look: { shape: playerShapes[shape], colour: playerColours[colour], hat }, x: 50, y: hat ? 60 : 50, size: 26 };
    const isDone = asToys(
        context,
        "look",
        `${look} ${size}`,
        () => worn,
        () => {
            context.clearRect(0, 0, 100, 100);
            drawLook(context, worn.look, worn.x, worn.y, worn.size, 1, false, { ...calm, mood });
        },
    );
    if (!isDone) requestAnimationFrame(() => paint(canvas));
};

const blinking = new WeakSet<HTMLCanvasElement>();
const blink = (canvas: HTMLCanvasElement) => {
    if (!canvas.isConnected) return void blinking.delete(canvas);
    paint(canvas, "blink");
    setTimeout(paint, 130, canvas);
    setTimeout(blink, 3000 + Math.random() * 3000, canvas);
};

openShop();
const sizes = new ResizeObserver((entries) => entries.forEach(({ target }) => paint(target as HTMLCanvasElement)));
new MutationObserver(() => {
    for (const canvas of document.querySelectorAll<HTMLCanvasElement>("canvas[data-look]")) {
        sizes.observe(canvas, { box: "device-pixel-content-box" });
        paint(canvas);
        if (!canvas.matches(".player-face") || blinking.has(canvas)) continue;
        blinking.add(canvas);
        setTimeout(blink, 1500 + Math.random() * 4500, canvas);
    }
}).observe(document.getElementById("app")!, { subtree: true, childList: true, attributeFilter: ["data-look"] });

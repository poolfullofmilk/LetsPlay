import { drawLook, playerColours, playerShapes } from "./Games/Players.ts";

const paint = (canvas: HTMLCanvasElement) => {
    const [shape, colour, hat = 0] = (canvas.dataset.look ?? "").split(",").map(Number);
    const size = Math.round(canvas.clientWidth * devicePixelRatio) * 2;
    const context = canvas.getContext("2d");
    if (!context || !size || !playerShapes[shape] || !playerColours[colour]) return;
    Object.assign(canvas, { width: size, height: size });
    context.setTransform(size / 100, 0, 0, size / 100, 0, 0);
    drawLook(context, { shape: playerShapes[shape], colour: playerColours[colour], hat }, 50, hat ? 60 : 50, 26);
};

const sizes = new ResizeObserver((entries) => entries.forEach(({ target }) => paint(target as HTMLCanvasElement)));
new MutationObserver(() => {
    for (const canvas of document.querySelectorAll<HTMLCanvasElement>("canvas[data-look]")) {
        sizes.observe(canvas, { box: "device-pixel-content-box" });
        paint(canvas);
    }
}).observe(document.getElementById("app")!, { subtree: true, childList: true, attributeFilter: ["data-look"] });

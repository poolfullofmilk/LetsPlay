import { check, connect, finish } from "./cdp.mjs";
import { setTimeout as wait } from "node:timers/promises";

const [only = "", width = 1920, height = 1080, seconds = 5, quality = "Maximum"] = process.argv.slice(2);
const page = await connect(9401);
await page.send("Emulation.setDeviceMetricsOverride", { width: Number(width), height: Number(height), deviceScaleFactor: 1, mobile: false });
await page.evaluate(`(() => {
    const make = document.createElement.bind(document);
    window.pictures = [];
    document.createElement = (name, ...rest) => {
        const made = make(name, ...rest);
        if (name === "canvas") window.pictures.push(made);
        return made;
    };
})()`);
const browser = new WebSocket((await (await fetch("http://localhost:9401/json/version")).json()).webSocketDebuggerUrl);
await new Promise((resolve) => (browser.onopen = resolve));
const graphicsTime = () =>
    new Promise((resolve) => {
        browser.onmessage = ({ data }) => resolve(JSON.parse(data).result.processInfo.find(({ type }) => type === "GPU").cpuTime * 1000);
        browser.send(JSON.stringify({ id: 1, method: "SystemInfo.getProcessInfo" }));
    });
const cutOff = `window.pictures.splice(0).filter((picture) => {
    const { width, height } = picture;
    const paint = width > 8 && width < 0.8 * document.getElementById("board").width && picture.getContext("2d");
    if (!paint) return false;
    return [[0, 0, width, 1], [0, height - 1, width, 1], [0, 0, 1, height], [width - 1, 0, 1, height]].some((edge) => paint.getImageData(...edge).data.some((value, index) => index % 4 === 3 && value > 12));
}).length`;
const openGuide = async () => {
    await page.until(`Boolean(document.querySelector('[aria-label="Games Guide"]'))`, 20);
    await page.evaluate(`document.querySelector('[aria-label="Games Guide"]').click()`);
    await page.until(`Boolean(document.querySelector(".guide-mini"))`, 10);
};

await openGuide();
await page.evaluate(`window.letsPlayGraphics(${JSON.stringify(quality)})`);
const titles = (await page.evaluate(`[...document.querySelectorAll(".guide-mini")].map((each) => each.innerText.trim())`)).filter((title) => !only || only.split(",").includes(title));
for (const title of titles) {
    if (!(await page.evaluate(`Boolean(document.querySelector(".guide-mini"))`))) await openGuide();
    await page.evaluate(`[...document.querySelectorAll(".guide-mini")].find((each) => each.innerText.trim() === ${JSON.stringify(title)}).click()`);
    await page.until(`document.querySelector(".guide-page h6")?.innerText.trim() === ${JSON.stringify(title)}`, 10);
    await page.clickText(".mud-dialog button", "Practice");
    await page.until(`window.letsPlay.peek()?.board?.phase === "play"`, 40);
    const before = await graphicsTime();
    const { frames, slow, worst, sharp } = await page.evaluate(`new Promise((resolve) => {
        const waits = [];
        let last = performance.now();
        const from = last;
        requestAnimationFrame(function loop(time) {
            waits.push(time - last);
            last = time;
            if (time - from < ${Number(seconds) * 1000}) return requestAnimationFrame(loop);
            const board = document.getElementById("board");
            resolve({ frames: waits.length / ${Number(seconds)}, slow: waits.filter((each) => each > 25).length, worst: Math.max(...waits), sharp: board.width / board.getBoundingClientRect().width });
        });
    })`);
    const graphics = ((await graphicsTime()) - before) / (frames * seconds);
    const cut = await page.evaluate(cutOff);
    check(title, frames >= 57 && sharp > (quality === "Low" ? 0.79 : 0.99) && !cut, `${frames.toFixed(0)} frames a second, ${slow} slow, ${worst.toFixed(0)} ms at worst, ${graphics.toFixed(1)} ms of graphics a frame, ${Math.round(sharp * 100)}% sharp, ${cut} cut off`);
    await page.clickText("button", "Stop Practice");
    await page.until(`window.letsPlay.peek() === null || !window.letsPlay.peek()?.board`, 10);
    await wait(500);
}
finish();

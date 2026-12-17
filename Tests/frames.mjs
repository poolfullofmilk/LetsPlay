import { check, connect, finish } from "./cdp.mjs";
import { setTimeout as wait } from "node:timers/promises";

const [only = "", width = 1920, height = 1080, seconds = 5] = process.argv.slice(2);
const page = await connect(9401);
await page.send("Emulation.setDeviceMetricsOverride", { width: Number(width), height: Number(height), deviceScaleFactor: 1, mobile: false });
const openGuide = async () => {
    await page.until(`Boolean(document.querySelector('[aria-label="Games Guide"]'))`, 20);
    await page.evaluate(`document.querySelector('[aria-label="Games Guide"]').click()`);
    await page.until(`Boolean(document.querySelector(".guide-mini"))`, 10);
};

await openGuide();
const titles = (await page.evaluate(`[...document.querySelectorAll(".guide-mini")].map((each) => each.innerText.trim())`)).filter((title) => !only || only.split(",").includes(title));
for (const title of titles) {
    if (!(await page.evaluate(`Boolean(document.querySelector(".guide-mini"))`))) await openGuide();
    await page.evaluate(`[...document.querySelectorAll(".guide-mini")].find((each) => each.innerText.trim() === ${JSON.stringify(title)}).click()`);
    await page.until(`document.querySelector(".guide-page h6")?.innerText.trim() === ${JSON.stringify(title)}`, 10);
    await page.clickText(".mud-dialog button", "Practice");
    await page.until(`window.letsPlay.peek()?.board?.phase === "play"`, 40);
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
    check(title, frames >= 57 && sharp > 0.99, `${frames.toFixed(0)} frames a second, ${slow} slow, ${worst.toFixed(0)} ms at worst, ${Math.round(sharp * 100)}% sharp`);
    await page.clickText("button", "Stop Practice");
    await page.until(`window.letsPlay.peek() === null || !window.letsPlay.peek()?.board`, 10);
    await wait(500);
}
finish();

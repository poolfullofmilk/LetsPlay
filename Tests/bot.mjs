// Plays Against You: Starts Your Host Window And One Bot Friend On The Latest Build
// node Tests/bot.mjs [-NoBuild] [-Server ws://localhost:5181/letsplay]
// Click Host Party In The Host Window, The Bot Joins, Readies And Plays At Random
import { connect } from "./cdp.mjs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const script = path.join(import.meta.dirname, "Start-Copies.ps1");
console.log("Building and starting the host and the bot...");
console.log(execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script, "-Friends", "1", ...process.argv.slice(2)], { encoding: "utf8" }).trim());

const host = await connect(9401);
const bot = await connect(9402);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pick = (low, high) => low + Math.random() * (high - low);
console.log("Ready: click Host Party in the window named Host. Ctrl+C stops the bot.");

// A Closed Window Answers Nothing, So The Bot Stops With It
setInterval(() => Promise.all([9401, 9402].map((port) => fetch(`http://localhost:${port}/json`))).catch(() => {
    console.log("A window closed, the bot stops");
    process.exit(0);
}), 2000);

// Board Pixels To Page Pixels, Letterboxed Like Board.ts
const boardBox = () => bot.evaluate(`(() => { const r = document.getElementById("board")?.getBoundingClientRect(); if (!r || !r.width) return null; const s = Math.min(r.width / 1920, r.height / 1080); return { left: r.left + (r.width - 1920 * s) / 2, top: r.top + (r.height - 1080 * s) / 2, s }; })()`);
const mouse = (type, at, button = "none") => bot.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button, clickCount: button === "none" ? 0 : 1 });
const click = async (at, button = "left") => {
    await mouse("mousePressed", at, button);
    await wait(40);
    await mouse("mouseReleased", at, button);
};

let tried = "";
let triedAt = 0;
let readyAt = 0;
const aim = { x: 960, y: 540 };
const target = { x: 960, y: 540 };
let lastState = "";

for (;;) {
    try {
        // Silent, So Only Your Window Makes Sound
        await bot.evaluate("window.letsPlayVolume?.(0, 0)");
        const look = await bot.evaluate(`({ home: !!document.querySelector('input[placeholder="482 913 275"]'), ready: [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === "Ready"), peek: window.letsPlay?.peek?.() ?? null })`);
        const state = look.home ? "home" : (look.peek?.phase ?? "?");
        if (state !== lastState) console.log(`Bot: ${state}`);
        lastState = state;

        if (look.home) {
            // Joins Whatever Code Your Window Shows, Again After 10 S If It Failed
            const code = await host.evaluate(`document.querySelector(".code-row .tabular, .app-bar .tabular")?.textContent.trim() ?? ""`).catch(() => "");
            if (/^\d{3} \d{3} \d{3}$/.test(code) && (code !== tried || Date.now() - triedAt > 10000)) {
                tried = code;
                triedAt = Date.now();
                console.log(`Bot: joining ${code}`);
                await bot.evaluate(`(() => { const input = document.querySelector('input[placeholder="482 913 275"]'); input.focus(); input.select(); })()`);
                await bot.send("Input.insertText", { text: code });
                await wait(200);
                await bot.clickText("button", "Join");
            }
            await wait(500);
            continue;
        }

        if (look.ready) {
            // Readies A Moment After The Lobby Shows, Like A Person
            readyAt ||= Date.now() + pick(1500, 4000);
            if (Date.now() > readyAt) {
                await bot.clickText("button", "Ready");
                readyAt = 0;
            }
            await wait(300);
            continue;
        }
        readyAt = 0;

        const box = look.peek?.board ? await boardBox() : null;
        if (!box) {
            await wait(300);
            continue;
        }

        // Wanders Toward A Fresh Target, Clicks And Dashes Now And Then
        for (let frame = 0; frame < 30; frame++) {
            if (Math.hypot(target.x - aim.x, target.y - aim.y) < 30 || Math.random() < 0.01) Object.assign(target, { x: pick(100, 1820), y: pick(120, 980) });
            aim.x += (target.x - aim.x) * 0.12;
            aim.y += (target.y - aim.y) * 0.12;
            const at = { x: box.left + aim.x * box.s, y: box.top + aim.y * box.s };
            await mouse("mouseMoved", at);
            if (Math.random() < 0.03) await click(at);
            if (Math.random() < 0.01) await click(at, "right");
            await wait(16);
        }
    } catch (error) {
        // A Copy Closed Or Reloading: Says So And Keeps Trying
        console.log(`Bot: ${error.message.slice(0, 120)}`);
        await wait(1000);
    }
}

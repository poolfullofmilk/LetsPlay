// A Friend Killed And Back, Then A Late Joiner
// Needs Four Copies: Tests\Start-Copies.ps1 -Friends 3, Then 1 If -ForceTurn
import { connect } from "./cdp.mjs";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [folder = ".", forceTurn = "0"] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const exe = path.join(root, "LetsPlay.Desktop/bin/Debug/net11.0-windows10.0.26100.0/LetsPlay.Desktop.exe");
const work = path.join(process.env.TEMP, "LetsPlay Tests");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const results = [];
const check = (name, passed, detail = "") => {
    results.push(passed);
    console.log(`${passed ? "PASS" : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`);
};
const peek = (page) => page.evaluate("window.letsPlay?.peek?.() ?? null");
const mouse = async (page, x, y) => {
    const box = await page.evaluate(`(() => { const r = document.getElementById("board").getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; })()`);
    await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.left + (x / 1920) * box.width, y: box.top + (y / 1080) * box.height, button: "none" });
};
const join = async (friend, code) => {
    await friend.until(`!!document.querySelector('input[placeholder="482 913 275"]')`, 40);
    await friend.evaluate(`(() => { const input = document.querySelector('input[placeholder="482 913 275"]'); input.focus(); input.select(); })()`);
    await friend.send("Input.insertText", { text: code });
    await wait(200);
    await friend.clickText("button", "Join");
    return friend.until(`window.letsPlay?.peek?.()?.you != null`, 60).catch(() => false);
};
const jiggle = async (friends, rounds = 3) => {
    for (let round = 0; round < rounds; round++) {
        await Promise.all(friends.map((friend, index) => mouse(friend, 300 + index * 400 + round * 50, 300 + round * 80).catch(() => {})));
        await wait(120);
    }
};

const [host, amy, ben, cleo] = await Promise.all([9401, 9402, 9403, 9404].map((port) => connect(port)));

// 1. Host, Amy And Ben Start Cursor Party
await host.until(`[...document.querySelectorAll("button")].some((each) => each.textContent.trim() === "Host Party")`, 30);
await host.clickText("button", "Host Party");
const code = await host.until(`document.querySelector(".code-row .tabular, .app-bar .tabular")?.textContent.trim()`, 30);
const joined = await Promise.all([amy, ben].map((friend) => join(friend, code)));
check("Amy And Ben Join", joined.every(Boolean));

// Ready Only Once The Host's Lobby Shows Both Linked: A Slow PC Draws It Late, And A Ready Before That Missed
await host.until(`(() => { const shown = [...document.querySelectorAll(".player-row")]; return shown.length === 3 && shown.slice(1).every((row) => /[0-9]ms/.test(row.innerText)); })()`, 40).catch(() => false);
await host.evaluate(`letsPlay.choose("cursorParty")`);
await wait(300);
for (const page of [host, amy, ben]) await page.clickText("button", "Ready");
const playing = await host.until(`window.letsPlay.peek()?.board?.phase === "play"`, 60).catch(() => false);
check("Plays A Mini Game", Boolean(playing));
await jiggle([amy, ben]);

// 2. Ben's App Dies, Comes Back And Rejoins
const slot = (await peek(ben)).you;
execFileSync("powershell", ["-NoProfile", "-Command", `$browser = Get-CimInstance Win32_Process -Filter "Name = 'msedgewebview2.exe'" | Where-Object { $_.CommandLine -match '--remote-debugging-port=9403' } | Select-Object -First 1; Stop-Process -Id $browser.ParentProcessId -Force`], { windowsHide: true });
const killedAt = Date.now();
await wait(1500);
const held = (await peek(host)).players;
spawn(exe, [], { env: { ...process.env, LETSPLAY_ROOT: path.join(work, "sandbox-2"), LETSPLAY_DEBUG_PORT: "9403", LETSPLAY_FORCE_TURN: forceTurn === "1" ? "1" : "", LETSPLAY_QUIET: "1" }, detached: true, stdio: "ignore" }).unref();
let back = null;
for (let tries = 0; tries < 120 && !back; tries++) {
    await wait(250);
    try {
        const targets = await (await fetch("http://127.0.0.1:9403/json")).json();
        if (targets.some((target) => target.type === "page" && target.url.startsWith("https://"))) back = await connect(9403, "https://");
    } catch {
        // Not Up Yet
    }
}

// A Restarted App Still Knows The Code
await back?.until(`[...document.querySelectorAll("button")].some((each) => each.textContent.trim() === "Rejoin")`, 40).catch(() => false);
await back?.clickText("button", "Rejoin");
const rejoined = back && (await back.until(`window.letsPlay?.peek?.()?.you != null`, 60).catch(() => false));
const after = back && (await peek(back));
const seconds = (Date.now() - killedAt) / 1000;
check("Holds The Seat Meanwhile", held === 3, `${held} players on the host`);
check("Rejoins Within 30 S", Boolean(rejoined) && seconds < 30, `${seconds.toFixed(1)} s`);
check("Keeps The Same Seat", after?.you === slot, `slot ${slot} then ${after?.you}`);
const counted = await host.until(`window.letsPlay.peek()?.players === 3`, 10).catch(() => false);
check("Counts No Duplicate", Boolean(counted), `${(await peek(host)).players} players`);
const steering = await back?.until(`window.letsPlay.peek()?.board?.phase != null`, 20).catch(() => false);
check("Shows The Running Game Again", Boolean(steering), (await peek(back))?.board?.phase ?? "-");

// Amy Leaves, Then Rejoins With One Press, The Code Still There
const amySlot = (await peek(amy)).you;
await amy.clickText("button", "Leave Party");
await amy.until(`!!document.querySelector(".mud-dialog")`, 5);
await amy.clickText(".mud-dialog button", "Yes");
const offered = await amy.until(`[...document.querySelectorAll("button")].some((each) => each.textContent.trim() === "Rejoin")`, 15).catch(() => false);
await amy.shot(path.join(folder, "Rejoin.png"));
await amy.clickText("button", "Rejoin");
await amy.until(`window.letsPlay.peek()?.board?.phase != null`, 30).catch(() => false);
check("Rejoins With One Press", Boolean(offered) && (await peek(amy))?.you === amySlot, `slot ${amySlot} then ${(await peek(amy))?.you}`);

// 3. Cleo Joins Late, Watches Until The Next Mini Game
const late = await join(cleo, code);
const watching = late && (await cleo.until(`(() => { const look = window.letsPlay.peek()?.board; return look?.phase != null && look.mode === "none"; })()`, 20).catch(() => false));
check("Late Joiner Watches", Boolean(watching), JSON.stringify((await peek(cleo))?.board ?? null).slice(0, 80));
await cleo.shot(path.join(folder, "Late Joiner.png"));
let next = false;
for (let tries = 0; tries < 240 && !next; tries++) {
    await jiggle([amy, back ?? ben], 1);
    const look = (await peek(cleo))?.board;
    next = ["ready", "warmUp", "play"].includes(look?.phase) && look.mode !== "none";
    if (!next) await wait(400);
}

check("Late Joiner Plays The Next Mini Game", next, JSON.stringify((await peek(cleo))?.board ?? null).slice(0, 80));
check("Counts Four Players", (await peek(host)).players === 4);

// 4. The Host Ends It
await host.clickText("button", "End Party");
await host.until(`!!document.querySelector(".mud-dialog")`, 5);
await host.clickText(".mud-dialog button", "Yes");
const home = await Promise.all([amy, back ?? ben, cleo].map((friend) => friend.until(`!document.getElementById("board") || window.letsPlay.peek() == null`, 15).catch(() => false)));
check("Sends Every Friend Home", home.every(Boolean));
const failed = results.filter((passed) => !passed).length;
console.log(failed ? `${failed} Of ${results.length} Failed` : `All ${results.length} Passed`);
process.exit(failed ? 1 : 0);

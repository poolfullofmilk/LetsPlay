// A Host And Friends Through A Whole Party, Over DevTools
// Start The Copies First: Tests\Start-Copies.ps1 -Friends 3
import { connect } from "./cdp.mjs";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [folder, friendCount = "3", game = "cursorParty", route = "Direct|Relayed"] = process.argv.slice(2);
if (folder) fs.mkdirSync(folder, { recursive: true });
const pages = [];
for (let index = 0; index <= Number(friendCount); index++) pages.push(await connect(9401 + index));
const [host, ...friends] = pages;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const results = [];
const check = (name, passed, detail = "") => {
    results.push(passed);
    console.log(`${passed ? "PASS" : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`);
};
const peek = (page) => page.evaluate("window.letsPlay?.peek?.() ?? null");
const shot = (page, name) => folder && page.shot(path.join(folder, `${name}.png`));
const rows = () => host.evaluate(`[...document.querySelectorAll(".player-row")].map((row) => row.innerText.replace(/\\s+/g, " ").trim())`);
const centreOf = async (page, x, y) => {
    // Board Pixels To Page Pixels
    const box = await page.evaluate(`(() => { const r = document.getElementById("board").getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; })()`);
    return { x: box.left + (x / 1920) * box.width, y: box.top + (y / 1080) * box.height };
};
const mouse = async (page, type, x, y) => {
    const at = await centreOf(page, x, y);
    await page.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: type === "mouseMoved" ? "none" : "left", clickCount: 1 });
};

// Every Copy's Window By Debug Port, Found Once: The Search Takes Seconds On A Laptop
const found = execFileSync("powershell", ["-NoProfile", "-Command", `ConvertTo-Json -Compress -InputObject @(Get-CimInstance Win32_Process -Filter "Name = 'msedgewebview2.exe'" | ForEach-Object { if ($_.CommandLine -match '--remote-debugging-port=([0-9]+)') { @{ port = [int]$Matches[1]; window = [long](Get-Process -Id $_.ParentProcessId -ErrorAction SilentlyContinue).MainWindowHandle } } })`], { windowsHide: true, encoding: "utf8" });
const windows = new Map(JSON.parse(found).filter(({ window }) => window).map(({ port, window }) => [port, window]));

// A Copy's Window: Minimise Or Restore, Never Activated
const onWindow = (port, call) =>
    execFileSync("powershell", ["-NoProfile", "-Command", `Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern bool ShowWindow(System.IntPtr window, int how);'; $window = [System.IntPtr]${windows.get(port)}; [W.U]::${call} | Out-Null`], { windowsHide: true });

// 1. The Host Opens A Party
await host.until(`!!window.letsPlay && [...document.querySelectorAll("button")].some((each) => each.textContent.trim() === "Host Party")`, 30);
await host.clickText("button", "Host Party");
const code = await host.until(`document.querySelector(".code-row .tabular, .app-bar .tabular")?.textContent.trim()`, 30);
check("Shows A Code", /^\d{3} \d{3} \d{3}$/.test(code), code);

// 2. Friends Join At Once, Let In One By One
await Promise.all(
    friends.map(async (friend) => {
        await friend.until(`!!document.querySelector('input[placeholder="482 913 275"]')`, 30);
        await friend.evaluate(`(() => { const input = document.querySelector('input[placeholder="482 913 275"]'); input.focus(); input.select(); })()`);
        await friend.send("Input.insertText", { text: code });
        await wait(200);
        await friend.clickText("button", "Join");
    })
);
const joined = await Promise.all(friends.map((friend) => friend.until(`!!document.getElementById("board")`, 60).catch(() => false)));
check("Lets Every Friend In", joined.every(Boolean), `${joined.filter(Boolean).length} of ${friends.length}`);
const linked = await host.until(`(() => { const shown = [...document.querySelectorAll(".player-row")]; return shown.length === ${pages.length} && shown.slice(1).every((row) => new RegExp(${JSON.stringify(route)}).test(row.innerText) && /[0-9]ms/.test(row.innerText)); })()`, 40).catch(() => false);
check("Shows Each Route And Ping", linked, (await rows()).join(" | "));
await shot(host, "Lobby");

// 3. Everyone Ready, The Game Starts On Every Page
await host.evaluate(`letsPlay.choose(${JSON.stringify(game)})`);
await wait(300);
for (const page of pages) await page.clickText("button", "Ready");
const started = await Promise.all(pages.map((page) => page.until(`window.letsPlay.peek()?.board?.phase`, 30).catch(() => null)));
check("Starts On Every Page", started.every(Boolean), started.join(", "));

// 4. Dots Arrive About 60 Times A Second
const dotsRate = async (page) => {
    const before = (await peek(page))?.board?.dots ?? 0;
    await wait(2000);
    return (((await peek(page))?.board?.dots ?? 0) - before) / 2;
};
const rates = await Promise.all(friends.map(dotsRate));
check("Sends Dots 60 Times A Second", rates.every((rate) => rate >= 45), rates.map((rate) => rate.toFixed(0)).join(", "));

// 5. Minimised, The Host Keeps Its Pace, Taking No Focus
onWindow(9401, "ShowWindow($window, 7)");
await wait(1500);
const hidden = await dotsRate(friends[0]);
onWindow(9401, "ShowWindow($window, 4)");
check("Keeps Its Pace Minimised", hidden >= 45, `${hidden.toFixed(0)} a second`);

// 6. Both Games: A Mini Game Starts, Friends Show
// Each Board Clicked Once On The Ready Screen, Which Waits 15 s At Most
if (await host.until(`window.letsPlay.peek()?.board?.phase === "ready"`, 20).catch(() => false)) {
    for (const page of pages) {
        await mouse(page, "mousePressed", 960, 540);
        await mouse(page, "mouseReleased", 960, 540);
    }
}
const playing = await host.until(`window.letsPlay.peek()?.board?.phase === "play"`, 40).catch(() => false);
check("Picks And Warms Up A Mini Game", Boolean(playing));
// Moves Until Every Friend Shows, 10 S At Most
let seen = 0;
for (let move = 0; move < 100 && seen < friends.length; move++) {
    await Promise.all(friends.map((friend, index) => mouse(friend, "mouseMoved", 400 + index * 120 + (move % 10) * 40, 400 + (move % 10) * 30)));
    await wait(100);
    seen = (await peek(host))?.board?.others ?? 0;
}
check("Shows Every Friend On The Host", seen === friends.length, `${seen} of ${friends.length}`);
await shot(friends[0], "Playing");
await shot(host, "Hosting");

// 7. A Friend Leaves, Their Seat Frees
const leaver = friends.at(-1);
await leaver.clickText("button", "Leave Party");

// A Game Asks Before Anyone Leaves
await leaver.until(`!!document.querySelector(".mud-dialog")`, 5);
await shot(leaver, "Confirm");
await leaver.clickText(".mud-dialog button", "Leave Party");
const freed = await host.until(`window.letsPlay.peek()?.players === ${pages.length - 1}`, 10).catch(() => false);
check("Frees A Seat When A Friend Leaves", Boolean(freed));

// 8. The Host Ends It, Every Friend Goes Home
await host.clickText("button", "End Party");
await host.until(`!!document.querySelector(".mud-dialog")`, 5);
await host.clickText(".mud-dialog button", "End Party");
const home = await Promise.all(friends.slice(0, -1).map((friend) => friend.until(`!document.getElementById("board")`, 15).catch(() => false)));
check("Sends Every Friend Home", home.every(Boolean));

for (const page of pages) page.close();
const failed = results.filter((passed) => !passed).length;
console.log(failed ? `${failed} Of ${results.length} Failed` : `All ${results.length} Passed`);
process.exit(failed ? 1 : 0);

import { check, connect, finish } from "./cdp.mjs";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";

const [folder, friendCount = "3", game = "cursorParty", route = "Direct|Relayed"] = process.argv.slice(2);
if (folder) fs.mkdirSync(folder, { recursive: true });
const pages = [];
for (let index = 0; index <= Number(friendCount); index++) pages.push(await connect(9401 + index));
const [host, ...friends] = pages;
const shot = (page, name) => folder && page.shot(path.join(folder, `${name}.png`));
const rows = () => host.evaluate(`[...document.querySelectorAll(".player-row")].map((row) => row.innerText.replace(/\\s+/g, " ").trim())`);

const found = execFileSync("powershell", ["-NoProfile", "-Command", `ConvertTo-Json -Compress -InputObject @(Get-CimInstance Win32_Process -Filter "Name = 'msedgewebview2.exe'" | ForEach-Object { if ($_.CommandLine -match '--remote-debugging-port=([0-9]+)') { @{ port = [int]$Matches[1]; window = [long](Get-Process -Id $_.ParentProcessId -ErrorAction SilentlyContinue).MainWindowHandle } } })`], { windowsHide: true, encoding: "utf8" });
const windows = new Map(JSON.parse(found).filter(({ window }) => window).map(({ port, window }) => [port, window]));

const onWindow = (port, call) =>
    execFileSync("powershell", ["-NoProfile", "-Command", `Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern bool ShowWindow(System.IntPtr window, int how);'; $window = [System.IntPtr]${windows.get(port)}; [W.U]::${call} | Out-Null`], { windowsHide: true });

const code = await host.host();
check("Shows A Code", /^\d{3} \d{3} \d{3}$/.test(code), code);

const joined = await Promise.all(friends.map((friend) => friend.join(code)));
check("Lets Every Friend In", joined.every(Boolean), `${joined.filter(Boolean).length} of ${friends.length}`);
const linked = await host.until(`(() => { const shown = [...document.querySelectorAll(".player-row")]; return shown.length === ${pages.length} && shown.slice(1).every((row) => new RegExp(${JSON.stringify(route)}).test(row.innerText) && /[0-9]ms/.test(row.innerText)); })()`, 40).catch(() => false);
check("Shows Each Route And Ping", linked, (await rows()).join(" | "));
await shot(host, "Lobby");

await host.evaluate(`letsPlay.choose(${JSON.stringify(game)})`);
await wait(300);
for (const page of pages) await page.clickText("button", "Ready");
const started = await Promise.all(pages.map((page) => page.until(`window.letsPlay.peek()?.board?.phase`, 30).catch(() => null)));
check("Starts On Every Page", started.every(Boolean), started.join(", "));

const dotsRate = async (page) => {
    const before = (await page.peek())?.board?.dots ?? 0;
    await wait(2000);
    return (((await page.peek())?.board?.dots ?? 0) - before) / 2;
};
const rates = await Promise.all(friends.map(dotsRate));
check("Sends Dots 60 Times A Second", rates.every((rate) => rate >= 45), rates.map((rate) => rate.toFixed(0)).join(", "));

onWindow(9401, "ShowWindow($window, 7)");
await wait(1500);
const hidden = await dotsRate(friends[0]);
onWindow(9401, "ShowWindow($window, 4)");
check("Keeps Its Pace Minimised", hidden >= 45, `${hidden.toFixed(0)} a second`);

if (await host.until(`window.letsPlay.peek()?.board?.phase === "ready"`, 20).catch(() => false)) {
    for (const page of pages) {
        await page.mouse("mousePressed", 960, 540);
        await page.mouse("mouseReleased", 960, 540);
    }
}
const playing = await host.until(`window.letsPlay.peek()?.board?.phase === "play"`, 40).catch(() => false);
check("Picks And Warms Up A Mini Game", Boolean(playing));
let seen = 0;
for (let move = 0; move < 100 && seen < friends.length; move++) {
    await Promise.all(friends.map((friend, index) => friend.mouse("mouseMoved", 400 + index * 120 + (move % 10) * 40, 400 + (move % 10) * 30)));
    await wait(100);
    seen = (await host.peek())?.board?.others ?? 0;
}
check("Shows Every Friend On The Host", seen === friends.length, `${seen} of ${friends.length}`);
await shot(friends[0], "Playing");
await shot(host, "Hosting");

const leaver = friends.at(-1);
await leaver.leave("Leave", () => shot(leaver, "Confirm"));
const freed = await host.until(`window.letsPlay.peek()?.players === ${pages.length - 1}`, 10).catch(() => false);
check("Frees A Seat When A Friend Leaves", Boolean(freed));

for (const friend of friends.slice(1, -1)) await friend.leave("Leave");
await host.until(`window.letsPlay.peek()?.players === 2`, 10).catch(() => false);
await host.leave("End");
const home = await friends[0].until(`!document.getElementById("board")`, 15).catch(() => false);
check("Sends The Last Friend Home", Boolean(home));

for (const page of pages) page.close();
finish();

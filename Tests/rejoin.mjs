import { check, connect, finish } from "./cdp.mjs";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";

const [folder = ".", forceTurn = "0"] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
const root = path.join(import.meta.dirname, "..");
const exe = path.join(root, "LetsPlay.Desktop/bin/Debug/net11.0-windows10.0.26100.0/LetsPlay.Desktop.exe");
const work = path.join(process.env.TEMP, "LetsPlay Tests");

const jiggle = async (friends, rounds = 3) => {
    for (let round = 0; round < rounds; round++) {
        await Promise.all(friends.map((friend, index) => friend.mouse("mouseMoved", 300 + index * 400 + round * 50, 300 + round * 80).catch(() => {})));
        await wait(120);
    }
};

const [host, amy, ben, cleo] = await Promise.all([9401, 9402, 9403, 9404].map((port) => connect(port)));

const code = await host.host();
const joined = await Promise.all([amy, ben].map((friend) => friend.join(code)));
check("Amy And Ben Join", joined.every(Boolean));

await host.until(`(() => { const shown = [...document.querySelectorAll(".player-row")]; return shown.length === 3 && shown.slice(1).every((row) => /[0-9]ms/.test(row.innerText)); })()`, 40).catch(() => false);
await host.evaluate(`letsPlay.choose("cursorParty")`);
await wait(300);
for (const page of [host, amy, ben]) await page.clickText("button", "Ready");
const playing = await host.until(`window.letsPlay.peek()?.board?.phase === "play"`, 60).catch(() => false);
check("Plays A Mini Game", Boolean(playing));
await jiggle([amy, ben]);

const slot = (await ben.peek()).you;
execFileSync("powershell", ["-NoProfile", "-Command", `$browser = Get-CimInstance Win32_Process -Filter "Name = 'msedgewebview2.exe'" | Where-Object { $_.CommandLine -match '--remote-debugging-port=9403' } | Select-Object -First 1; Stop-Process -Id $browser.ParentProcessId -Force`], { windowsHide: true });
const killedAt = Date.now();
await wait(1500);
const held = (await host.peek()).players;
spawn(exe, [], { env: { ...process.env, LETSPLAY_ROOT: path.join(work, "sandbox-2"), LETSPLAY_DEBUG_PORT: "9403", LETSPLAY_FORCE_TURN: forceTurn === "1" ? "1" : "", LETSPLAY_QUIET: "1" }, detached: true, stdio: "ignore" }).unref();
let back = null;
for (let tries = 0; tries < 120 && !back; tries++) {
    await wait(250);
    back = await connect(9403, "https://").catch(() => null);
}

await back?.until(`[...document.querySelectorAll("button")].some((each) => each.textContent.trim() === "Rejoin")`, 40).catch(() => false);
await back?.clickText("button", "Rejoin");
const rejoined = back && (await back.until(`window.letsPlay?.peek?.()?.you != null`, 60).catch(() => false));
const after = back && (await back.peek());
const seconds = (Date.now() - killedAt) / 1000;
check("Holds The Seat Meanwhile", held === 3, `${held} players on the host`);
check("Rejoins Within 30 S", Boolean(rejoined) && seconds < 30, `${seconds.toFixed(1)} s`);
check("Keeps The Same Seat", after?.you === slot, `slot ${slot} then ${after?.you}`);
const counted = await host.until(`window.letsPlay.peek()?.players === 3`, 10).catch(() => false);
check("Counts No Duplicate", Boolean(counted), `${(await host.peek()).players} players`);
const steering = await back?.until(`window.letsPlay.peek()?.board?.phase != null`, 20).catch(() => false);
check("Shows The Running Game Again", Boolean(steering), (await back.peek())?.board?.phase ?? "-");

const amySlot = (await amy.peek()).you;
await amy.leave("Leave");
const offered = await amy.until(`[...document.querySelectorAll("button")].some((each) => each.textContent.trim() === "Rejoin")`, 15).catch(() => false);
await amy.shot(path.join(folder, "Rejoin.png"));
await amy.clickText("button", "Rejoin");
await amy.until(`window.letsPlay.peek()?.board?.phase != null`, 30).catch(() => false);
check("Rejoins With One Press", Boolean(offered) && (await amy.peek())?.you === amySlot, `slot ${amySlot} then ${(await amy.peek())?.you}`);

const late = await cleo.join(code);
const watching = late && (await cleo.until(`(() => { const look = window.letsPlay.peek()?.board; return look?.phase != null && look.mode === "none"; })()`, 20).catch(() => false));
check("Late Joiner Watches", Boolean(watching), JSON.stringify((await cleo.peek())?.board ?? null).slice(0, 80));
await cleo.shot(path.join(folder, "Late Joiner.png"));
let next = false;
for (let tries = 0; tries < 240 && !next; tries++) {
    await jiggle([amy, back ?? ben], 1);
    const look = (await cleo.peek())?.board;
    next = ["ready", "warmUp", "play"].includes(look?.phase) && look.mode !== "none";
    if (!next) await wait(400);
}

check("Late Joiner Plays The Next Mini Game", next, JSON.stringify((await cleo.peek())?.board ?? null).slice(0, 80));
check("Counts Four Players", (await host.peek()).players === 4);

await host.leave("End");
const home = await Promise.all([amy, back ?? ben, cleo].map((friend) => friend.until(`!document.getElementById("board") || window.letsPlay.peek() == null`, 15).catch(() => false)));
check("Sends Every Friend Home", home.every(Boolean));
finish();

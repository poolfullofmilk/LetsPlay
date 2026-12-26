import { check, connect, finish, kill } from "./cdp.mjs";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";

const [folder = "."] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
const [sam, ...friends] = await Promise.all([9401, 9402, 9403, 9404].map((port) => connect(port)));
const codeOf = (page) => page.evaluate(`document.querySelector(".app-bar .tabular")?.textContent.trim() ?? null`).catch(() => null);
const hostsOf = async (pages) => {
    const codes = await Promise.all(pages.map(codeOf));
    return pages.filter((_, index) => /^\d{3} \d{3} \d{3}$/.test(codes[index] ?? ""));
};
const goesOn = async (pages, seconds) => {
    const from = Date.now();
    while (Date.now() - from < seconds * 1000) {
        await wait(250);
        const looks = await Promise.all(pages.map((page) => page.peek().catch(() => null)));
        const [host, ...more] = await hostsOf(pages);
        if (host && !more.length && looks.every((look) => look?.board?.phase != null && look.players === looks[0].players)) return { host, seconds: (Date.now() - from) / 1000 };
    }
    return null;
};
const shot = (page, name) => page.shot(path.join(folder, `${name}.png`));

const code = await sam.host();
const joined = [];
for (const friend of friends) joined.push(await friend.join(code));
check("Three Friends Join", joined.every(Boolean));
await sam.until(`[...document.querySelectorAll(".player-row")].slice(1).filter((row) => /[0-9]ms/.test(row.innerText)).length === 3`, 40).catch(() => false);
await sam.evaluate(`letsPlay.choose("cursorParty")`);
await wait(300);
for (const page of [sam, ...friends]) await page.clickText("button", "Ready");
await sam.until(`window.letsPlay.peek()?.board?.phase === "play"`, 60).catch(() => false);
const seats = await Promise.all(friends.map(async (friend) => (await friend.peek())?.you));

await sam.leave("Leave Party", () => shot(sam, "Leave As Host"));
const left = await goesOn(friends, 30);
check("The Host Leaves And The Party Plays On", left !== null, left ? `${left.seconds.toFixed(1)} s` : JSON.stringify(await Promise.all(friends.map((friend) => friend.peek()))));
const kept = await Promise.all(friends.map(async (friend) => (await friend.peek())?.you));
check("Every Friend Keeps Their Seat", kept.join() === seats.join(), `${seats} then ${kept}`);
await wait(1500);
await shot(left?.host ?? friends[0], "New Host");
await shot(friends.find((friend) => friend !== left?.host), "Friend Of The New Host");

const next = left?.host ?? friends[0];
const back = await sam.join((await codeOf(next)) ?? "");
check("The Old Host Comes Back As A Friend In Their Own Seat", Boolean(back) && (await sam.peek())?.you === 0, `seat ${(await sam.peek())?.you}`);
await next.until(`window.letsPlay.peek()?.players === 4`, 15).catch(() => false);
await next.until(`window.letsPlay.peek()?.board?.phase === "play"`, 90).catch(() => false);

kill(9401 + [sam, ...friends].indexOf(next));
const others = [sam, ...friends].filter((page) => page !== next);
const crashed = await goesOn(others, 40);
check("The New Host's App Is Killed And The Party Plays On", crashed !== null, crashed ? `${crashed.seconds.toFixed(1)} s` : JSON.stringify(await Promise.all(others.map((other) => other.peek()))));

const last = others.find((page) => page !== crashed?.host);
const seat = (await last.peek())?.you;
await last.leave("Leave Party");
await last.until(`[...document.querySelectorAll("button")].some((each) => each.textContent.trim() === "Rejoin")`, 15).catch(() => false);
await last.clickText("button", "Rejoin");
await last.until(`window.letsPlay.peek()?.board?.phase != null`, 30).catch(() => false);
check("Rejoin Knows The New Host's Code", (await last.peek())?.you === seat, `seat ${seat} then ${(await last.peek())?.you}`);
finish();

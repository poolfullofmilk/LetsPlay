import { connect } from "./cdp.mjs";
import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
const webRoot = path.join(root, "LetsPlay.Desktop", "wwwroot");
const lookRoot = path.join(root, "LetsShared.Look", "wwwroot");
const lookPath = "/_content/LetsShared.Look/";
const option = (name, fallback) => {
    const index = process.argv.indexOf(`--${name}`);
    return index > 0 ? process.argv[index + 1] : fallback;
};
const count = Number(option("count", 6));
const only = option("only", null);
const out = path.resolve(option("out", path.join(webRoot, "Guide")));
const time = process.argv.includes("--time");
const wait = option("wait", null);
const seed = option("seed", null);
const map = option("map", null);

const shots = {
    cursorParty: { phase: "choosing", waitMs: 1500 },
    treasureTrail: { phase: "board", waitMs: 11200 },
    lightTrails: { waitMs: 3600, seed: 14 },
    mazeRace: { waitMs: 22000, seed: 5 },
    sumoRing: { waitMs: 1300, seed: 7 },
    colorCall: { waitMs: 12600, seed: 5 },
    treasureDig: { waitMs: 24000, seed: 5 },
    statues: { waitMs: 4000, seed: 9 },
    quickDraw: { waitMs: 1780, seed: 7 },
    blindStop: { waitMs: 2600, seed: 7 },
    cupShuffle: { waitMs: 6900, seed: 7 },
    memoryLights: { waitMs: 1700, seed: 7 },
    musicalChairs: { waitMs: 4100, seed: 1 },
    towerStack: { waitMs: 15000, seed: 5 },
    spinJump: { waitMs: 29500, seed: 11 },
    slalom: { waitMs: 30000, seed: 12 },
    loneWolf: { waitMs: 4400, seed: 7 },
    pairUp: { waitMs: 8000, seed: 3 },
    lapDash: { waitMs: 16000, seed: 7 },
    blendIn: { waitMs: 20000, seed: 5 },
    jaywalk: { waitMs: 9000, seed: 7 },
    wallBall: { waitMs: 12000, seed: 7 },
    slideShot: { waitMs: 6800, seed: 7 },
    sketchIt: { waitMs: 51000, seed: 3 },
    caveFlight: { waitMs: 7000, seed: 4 },
    beatDrop: { waitMs: 9760, seed: 2 },
    kingOfTheHill: { waitMs: 6000, seed: 7 },
    cursorTag: { waitMs: 9000, seed: 7 },
    coinRush: { waitMs: 26000, seed: 7 },
    gemHeist: { waitMs: 6000, seed: 3 },
    meteorShower: { waitMs: 9000, seed: 7 },
    thinIce: { waitMs: 7500, seed: 4 },
    paintGrab: { waitMs: 10060, seed: 11 },
    headCount: { waitMs: 5300, seed: 7 },
    wordTrap: { waitMs: 15900, seed: 7 },
    oddOneOut: { waitMs: 12000, seed: 3 },
    targetRush: { waitMs: 14000, seed: 1 },
    cashOut: { waitMs: 4700, seed: 2 },
    steadyHand: { waitMs: 6000, seed: 5 },
    pipeRush: { waitMs: 22000, seed: 5 },
    sheepdog: { waitMs: 24000, seed: 7 },
    fairShare: { waitMs: 7300, seed: 1 },
    foodFight: { waitMs: 8300, seed: 12 },
    fruitSlice: { waitMs: 34150, seed: 9 },
    goldenGoal: { waitMs: 11640, seed: 9 },
    hoops: { waitMs: 16080, seed: 8 },
    shortFuse: { waitMs: 6000, seed: 1 },
    chainReaction: { waitMs: 4200, seed: 21 },
    glassBridge: { waitMs: 7600, seed: 11 },
    orderUp: { waitMs: 36960, seed: 11 },
    drawAndGuess: { waitMs: 7500, seed: 8 },
    tugOfWar: { waitMs: 10150, seed: 7 },
    rockPaperScissors: { waitMs: 14000, seed: 9 },
    miniGolf: { waitMs: 54000, seed: 14 },
    duckLine: { waitMs: 38000, seed: 3 },
    hotPotato: { waitMs: 4200, seed: 5 },
    bigFish: { waitMs: 13500, seed: 4 },
    timber: { waitMs: 20500, seed: 4 },
    ghostMunch: { waitMs: 14000, seed: 5 },
    mineSweep: { waitMs: 22000, seed: 5 },
    broadside: { waitMs: 20000, seed: 3 },
    greatMinds: { waitMs: 22500, seed: 5 },
    highTide: { waitMs: 14000, seed: 4 },
    goneFishing: { waitMs: 12000, seed: 7 },
    midnightSnack: { waitMs: 54500, seed: 5 },
    jellyPop: { waitMs: 32000, seed: 7 },
    balloonBash: { waitMs: 65500, seed: 5 },
    plinko: { waitMs: 32300, seed: 7 },
    dontSpill: { waitMs: 33000, seed: 7 },
    switchTrack: { waitMs: 46000, seed: 9 },
    spotTheDifference: { waitMs: 8000, seed: 5 },
    numberRush: { waitMs: 46500, seed: 5 },
    windShot: { waitMs: 68000, seed: 7 },
    keepyUppy: { waitMs: 52000, seed: 4 },
    untangle: { waitMs: 20500, seed: 8 },
    safeCracker: { waitMs: 22000, seed: 5 },
    blindAuction: { waitMs: 19500, seed: 7 },
    bossBattle: { waitMs: 38000, seed: 7 },
};

execSync("npx tsc -p tsconfig.json", { cwd: root, stdio: "inherit" });
const types = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".woff2": "font/woff2" };
const server = http.createServer((request, response) => {
    const url = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const file = url === "/guide.html" ? path.join(import.meta.dirname, "guide.html") : url.startsWith(lookPath) ? path.join(lookRoot, url.slice(lookPath.length)) : path.join(webRoot, url);
    if (!file.startsWith(webRoot) && !file.startsWith(lookRoot) && !file.endsWith("guide.html")) return response.writeHead(403).end();
    fs.readFile(file, (error, data) => (error ? response.writeHead(404).end() : response.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" }).end(data)));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;

const debugPort = 9500 + Math.floor(Math.random() * 90);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "letsplay-guide-"));
const edge = spawn(path.join(process.env["ProgramFiles(x86)"], "Microsoft", "Edge", "Application", "msedge.exe"), ["--headless=new", "--guest", "--disable-sync", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, "--window-size=1920,1080", "--force-device-scale-factor=1", "--hide-scrollbars", "--mute-audio", `http://127.0.0.1:${port}/guide.html`], { stdio: "ignore" });
try {
    let page = null;
    for (let tries = 0; !page && tries < 50; tries++) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        page = await connect(debugPort, "guide.html").catch(() => null);
    }
    await page.until(`document.title === "Ready"`, 30);
    fs.mkdirSync(out, { recursive: true });
    const games = [...(await page.evaluate("games()")), "treasureTrail", "cursorParty"].filter((id) => !only || only.split(",").includes(id));
    for (const game of games) {
        await page.evaluate(`document.title = "Old"`);
        await page.send("Page.reload");
        await page.until(`document.title === "Ready"`, 30);
        if (time) {
            const cost = await page.evaluate(`shoot(${JSON.stringify({ game, count, ...(shots[game] ?? {}), waitMs: 10000, measure: true })})`);
            const shown = (kind) => `${kind} ${cost[kind].average.toFixed(2)} ms average, ${cost[kind].most.toFixed(1)} at most`;
            console.log(`${game}: ${shown("draw")}; ${shown("beat")}`);
            continue;
        }
        const started = Date.now();
        const url = await page.evaluate(`shoot(${JSON.stringify({ game, count, ...(shots[game] ?? {}), ...(wait ? { waitMs: Number(wait) } : {}), ...(seed ? { seed: Number(seed) } : {}), ...(map ? { map } : {}) })})`);
        const file = path.join(out, `${game}.webp`);
        fs.writeFileSync(file, Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
        console.log(`${game}: ${(fs.statSync(file).size / 1024).toFixed(0)} KB in ${((Date.now() - started) / 1000).toFixed(1)} s`);
    }
    for (const map of time ? [] : (await page.evaluate("maps()")).filter((id) => !only || only.split(",").includes(id))) {
        const url = await page.evaluate(`preview(${JSON.stringify(map)})`);
        const file = path.join(out, `${map}.webp`);
        fs.writeFileSync(file, Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
        console.log(`${map}: ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
    }
    page.send("Browser.close");
    await new Promise((resolve) => setTimeout(resolve, 500));
    page.close();
} finally {
    edge.kill();
    server.close();
    if (edge.exitCode === null) await new Promise((resolve) => edge.once("exit", resolve));
    try {
        fs.rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
    } catch (error) {
        console.warn(`Could not delete Edge profile ${profile}: ${error.code}`);
    }
}

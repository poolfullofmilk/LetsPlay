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
const full = process.argv.includes("--full");
const kind = full ? "png" : "webp";
const wait = option("wait", null);
const seed = option("seed", null);
const map = option("map", null);
const weather = process.argv.includes("--weather") ? { weather: option("weather") } : {};
const old = process.argv.includes("--old");
const worker = process.argv.includes("--worker");
const wanted = new URLSearchParams({ ...(old && { old }), ...(worker && { worker }), ...(option("quality") && { quality: option("quality") }) });

const shots = {
    cursorParty: { phase: "choosing", waitMs: 1500 },
    treasureTrail: { phase: "board", waitMs: 307500, seed: 4 },
    lightTrails: { waitMs: 34000, seed: 14 },
    mazeRace: { waitMs: 22000, seed: 9 },
    sumoRing: { waitMs: 900, seed: 15 },
    colorCall: { waitMs: 4200, seed: 8 },
    treasureDig: { waitMs: 20000, seed: 4 },
    statues: { waitMs: 6200, seed: 9 },
    quickDraw: { waitMs: 2780, seed: 7 },
    blindStop: { waitMs: 2600, seed: 7 },
    cupShuffle: { waitMs: 6900, seed: 7 },
    memoryLights: { waitMs: 3500, seed: 7 },
    musicalChairs: { waitMs: 5400, seed: 3 },
    towerStack: { waitMs: 29000, seed: 2 },
    spinJump: { waitMs: 17300, seed: 3 },
    slalom: { waitMs: 20500, seed: 33 },
    loneWolf: { waitMs: 4500, seed: 7 },
    pairUp: { waitMs: 9500, seed: 6 },
    lapDash: { waitMs: 18500, seed: 9 },
    blendIn: { waitMs: 20000, seed: 5 },
    jaywalk: { waitMs: 5000, seed: 7 },
    wallBall: { waitMs: 12000, seed: 7 },
    slideShot: { waitMs: 5300, seed: 21 },
    sketchIt: { waitMs: 51000, seed: 3 },
    caveFlight: { waitMs: 3000, seed: 6 },
    beatDrop: { waitMs: 12000, seed: 2 },
    kingOfTheHill: { waitMs: 5400, seed: 3 },
    cursorTag: { waitMs: 9000, seed: 23 },
    coinRush: { waitMs: 29000, seed: 12 },
    gemHeist: { waitMs: 16000, seed: 3 },
    meteorShower: { waitMs: 15750, seed: 7 },
    thinIce: { waitMs: 11500, seed: 8 },
    paintGrab: { waitMs: 10060, seed: 11 },
    headCount: { waitMs: 22000, seed: 7 },
    wordTrap: { waitMs: 17400, seed: 7 },
    oddOneOut: { waitMs: 11300, seed: 3 },
    targetRush: { waitMs: 34000, seed: 6 },
    cashOut: { waitMs: 16500, seed: 2 },
    steadyHand: { waitMs: 9000, seed: 36 },
    pipeRush: { waitMs: 44500, seed: 5 },
    sheepdog: { waitMs: 17000, seed: 3 },
    fairShare: { waitMs: 12000, seed: 1 },
    foodFight: { waitMs: 8300, seed: 12 },
    fruitSlice: { waitMs: 9000, seed: 5 },
    goldenGoal: { waitMs: 22000, seed: 9 },
    hoops: { waitMs: 26320, seed: 3 },
    shortFuse: { waitMs: 5000, seed: 2 },
    chainReaction: { waitMs: 4500, seed: 21 },
    glassBridge: { waitMs: 7200, seed: 5 },
    orderUp: { waitMs: 21700, seed: 11 },
    drawAndGuess: { count: 4, waitMs: 10200, seed: 8 },
    tugOfWar: { waitMs: 10150, seed: 7 },
    rockPaperScissors: { waitMs: 24500, seed: 14 },
    miniGolf: { waitMs: 54000, seed: 157 },
    duckLine: { waitMs: 29000, seed: 4 },
    hotPotato: { waitMs: 4200, seed: 5 },
    bigFish: { waitMs: 35000, seed: 9 },
    timber: { waitMs: 20500, seed: 4 },
    ghostMunch: { waitMs: 14000, seed: 5 },
    mineSweep: { waitMs: 14560, seed: 5 },
    broadside: { waitMs: 24000, seed: 10 },
    greatMinds: { waitMs: 45000, seed: 4 },
    highTide: { waitMs: 14000, seed: 4 },
    goneFishing: { waitMs: 9000, seed: 21 },
    midnightSnack: { waitMs: 30000, seed: 9 },
    jellyPop: { waitMs: 17450, seed: 22 },
    balloonBash: { waitMs: 34000, seed: 3 },
    plinko: { waitMs: 32300, seed: 7 },
    dontSpill: { waitMs: 43000, seed: 2 },
    switchTrack: { waitMs: 46000, seed: 9 },
    spotTheDifference: { waitMs: 15000, seed: 11 },
    numberRush: { waitMs: 7600, seed: 9 },
    windShot: { waitMs: 25000, seed: 8 },
    keepyUppy: { waitMs: 40000, seed: 15 },
    untangle: { waitMs: 31000, seed: 8 },
    safeCracker: { waitMs: 47000, seed: 4 },
    blindAuction: { waitMs: 19500, seed: 7 },
    bossBattle: { waitMs: 57000, seed: 3 },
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

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "letsplay-guide-"));
const edge = spawn(path.join(process.env["ProgramFiles(x86)"], "Microsoft", "Edge", "Application", "msedge.exe"), ["--headless=new", "--guest", "--disable-sync", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--window-size=1920,1080", "--force-device-scale-factor=1", "--hide-scrollbars", "--mute-audio", `http://127.0.0.1:${port}/guide.html?${wanted}`], { stdio: "ignore" });
try {
    let page = null;
    for (let tries = 0; !page && tries < 50; tries++) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        page = await fs.promises
            .readFile(path.join(profile, "DevToolsActivePort"), "utf8")
            .then((text) => connect(text.split("\n")[0], "guide.html"))
            .catch(() => null);
    }
    await page.until(`document.title === "Ready"`, 30);
    fs.mkdirSync(out, { recursive: true });
    const games = [...(await page.evaluate("games()")), "treasureTrail", "cursorParty"].filter((id) => !only || only.split(",").includes(id));
    for (const game of games) {
        await page.evaluate(`document.title = "Old"`);
        await page.send("Page.reload");
        await page.until(`document.title === "Ready"`, 30);
        if (time) {
            const cost = await page.evaluate(`shoot(${JSON.stringify({ game, count, ...(shots[game] ?? {}), ...weather, waitMs: 10000, measure: true })})`);
            const shown = (kind) => `${kind} ${cost[kind].average.toFixed(2)} ms average, ${cost[kind].most.toFixed(1)} at most`;
            console.log(`${game}: ${shown("draw")}; ${shown("beat")}`);
            continue;
        }
        const started = Date.now();
        const url = await page.evaluate(`shoot(${JSON.stringify({ game, count, full, ...(shots[game] ?? {}), ...(wait ? { waitMs: Number(wait) } : {}), ...(seed ? { seed: Number(seed) } : {}), ...(map ? { map } : {}), ...weather })})`);
        const file = path.join(out, `${game}${old ? "-old" : ""}.${kind}`);
        fs.writeFileSync(file, Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
        console.log(`${game}: ${(fs.statSync(file).size / 1024).toFixed(0)} KB in ${((Date.now() - started) / 1000).toFixed(1)} s`);
        if (worker) for (const line of await page.evaluate("late()")) console.log(`  ${line.slice(0, 300)}`);
    }
    for (const map of time || worker ? [] : (await page.evaluate("maps()")).filter((id) => !only || only.split(",").includes(id))) {
        const url = await page.evaluate(`preview(${JSON.stringify(map)}, ${full})`);
        const file = path.join(out, `${map}${old ? "-old" : ""}.${kind}`);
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

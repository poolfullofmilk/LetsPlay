import { connect } from "./cdp.mjs";
import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const [script, out] = process.argv.slice(2);
const root = path.join(import.meta.dirname, "..");
const webRoot = path.join(root, "LetsPlay.Desktop", "wwwroot");
execSync("npx tsc -p tsconfig.json", { cwd: root, stdio: "inherit" });
const types = { ".js": "text/javascript", ".html": "text/html" };
const server = http.createServer((request, response) => {
    const url = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const file = url === "/bench.html" ? path.join(import.meta.dirname, "bench.html") : path.join(webRoot, url);
    fs.readFile(file, (error, data) => (error ? response.writeHead(404).end() : response.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" }).end(data)));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const debugPort = 9600 + Math.floor(Math.random() * 90);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "letsplay-bench-"));
const edge = spawn(path.join(process.env["ProgramFiles(x86)"], "Microsoft", "Edge", "Application", "msedge.exe"), ["--headless=new", "--guest", "--disable-sync", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, "--window-size=1920,1080", "--force-device-scale-factor=1", "--mute-audio", `http://127.0.0.1:${server.address().port}/bench.html`], { stdio: "ignore" });
try {
    let page = null;
    for (let tries = 0; !page && tries < 50; tries++) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        page = await connect(debugPort, "bench.html").catch(() => null);
    }
    await page.until(`document.title === "Ready"`, 30);
    const shown = await page.evaluate(`(async () => { try { ${fs.readFileSync(script, "utf8")} } catch (error) { return { said: String(error.stack ?? error).slice(0, 3000) }; } })()`);
    const { said, pictures = {} } = shown ?? {};
    if (said) console.log(typeof said === "string" ? said : JSON.stringify(said, null, 1));
    for (const [name, url] of Object.entries(pictures)) {
        fs.mkdirSync(out, { recursive: true });
        fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
    }
    page.send("Browser.close");
    await new Promise((resolve) => setTimeout(resolve, 500));
    page.close();
} finally {
    edge.kill();
    server.close();
    if (edge.exitCode === null) await new Promise((resolve) => edge.once("exit", resolve));
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
}

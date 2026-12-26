import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { setTimeout as wait } from "node:timers/promises";

const results = [];
export const check = (name, passed, detail = "") => {
    results.push(passed);
    console.log(`${passed ? "PASS" : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`);
};
export const finish = () => {
    const failed = results.filter((passed) => !passed).length;
    console.log(failed ? `${failed} Of ${results.length} Failed` : `All ${results.length} Passed`);
    process.exit(failed ? 1 : 0);
};

const onCopy = (port, act) => execFileSync("powershell", ["-NoProfile", "-Command", `$browser = Get-CimInstance Win32_Process -Filter "Name = 'msedgewebview2.exe'" | Where-Object { $_.CommandLine -match '--remote-debugging-port=${port}' } | Select-Object -First 1; $copy = Get-Process -Id $browser.ParentProcessId; ${act}`], { windowsHide: true });
export const kill = (port) => onCopy(port, "Stop-Process -InputObject $copy -Force");
export const show = (port, how) => onCopy(port, `Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern bool ShowWindow(System.IntPtr window, int how);'; [W.U]::ShowWindow($copy.MainWindowHandle, ${how}) | Out-Null`);

export async function connect(address, url = "") {
    const port = String(address).includes(":") ? address : `localhost:${address}`;
    const targets = await (await fetch(`http://${port}/json`)).json();
    const page = targets.find((target) => target.type === "page" && target.url.includes(url));
    const socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => ((socket.onopen = resolve), (socket.onerror = reject)));
    let next = 0;
    const pending = new Map();
    const drop = (gone) => {
        for (const answer of pending.values()) answer({ gone });
        pending.clear();
    };
    socket.onclose = () => drop("the browser went away");
    socket.onmessage = ({ data }) => {
        const message = JSON.parse(data);
        if (message.method === "Inspector.targetCrashed") drop("the page crashed");
        pending.get(message.id)?.(message);
        pending.delete(message.id);
    };
    const send = (method, params = {}) =>
        new Promise((resolve) => {
            if (socket.readyState !== WebSocket.OPEN) return resolve({ gone: "the browser went away" });
            const id = ++next;
            pending.set(id, resolve);
            socket.send(JSON.stringify({ id, method, params }));
        });
    const evaluate = async (expression) => {
        const reply = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        if (reply.gone) throw new Error(`${port}: ${reply.gone}`);
        if (reply.result?.exceptionDetails) throw new Error(`${port}: ${JSON.stringify(reply.result.exceptionDetails).slice(0, 400)}`);
        return reply.result?.result?.value;
    };
    const shot = async (path) => {
        const reply = await send("Page.captureScreenshot", { format: "png" });
        fs.writeFileSync(path, Buffer.from(reply.result.data, "base64"));
    };
    const until = async (expression, seconds = 20) => {
        for (let waited = 0; waited < seconds * 10; waited++) {
            const value = await evaluate(expression).catch(() => null);
            if (value) return value;
            await wait(100);
        }
        throw new Error(`${port}: timed out on ${expression}`);
    };
    const find = (selector, text) => `[...document.querySelectorAll(${JSON.stringify(selector)})].find((each) => each.textContent.trim() === ${JSON.stringify(text)})`;
    const clickText = async (selector, text) => {
        const at = await evaluate(`(() => { const box = ${find(selector, text)}?.getBoundingClientRect(); return box && { x: box.left + box.width / 2, y: box.top + box.height / 2 }; })()`);
        if (at) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x + Math.random() * 2, y: at.y, button: "none" });
        return evaluate(`(() => { const hit = ${find(selector, text)}; if (!hit) return false; hit.click(); return true; })()`);
    };
    const peek = () => evaluate("window.letsPlay?.peek?.() ?? null");
    const mouse = async (type, x, y) => {
        const box = await evaluate(`(() => { const r = document.getElementById("board").getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; })()`);
        await send("Input.dispatchMouseEvent", { type, x: box.left + (x / 1920) * box.width, y: box.top + (y / 1080) * box.height, button: type === "mouseMoved" ? "none" : "left", clickCount: 1 });
    };
    const host = async () => {
        await until(`!!window.letsPlay && !!(${find("button", "Host Party")})`, 30);
        await clickText("button", "Host Party");
        return until(`document.querySelector(".code-row .tabular, .app-bar .tabular")?.textContent.trim()`, 30);
    };
    const join = async (code) => {
        const field = `document.querySelector('input[placeholder="482 913 275"]')`;
        await until(`!!${field}`, 40);
        await evaluate(`(() => { const input = ${field}; input.focus(); input.select(); })()`);
        await send("Input.insertText", { text: code });
        await wait(200);
        await clickText("button", "Join");
        return until(`window.letsPlay?.peek?.()?.you != null`, 60).catch(() => false);
    };
    const leave = async (text, look) => {
        await evaluate(`document.querySelector('[aria-label="Settings"]').click()`);
        await until(find(".mud-dialog button", text) + " != null", 5);
        await clickText(".mud-dialog button", text);
        await until(find(".mud-dialog button", "Yes") + " != null", 5);
        await look?.();
        await clickText(".mud-dialog button", "Yes");
    };
    return { send, evaluate, shot, until, clickText, peek, mouse, host, join, leave, close: () => socket.close() };
}

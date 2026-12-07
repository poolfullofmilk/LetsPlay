// Drives A LetsPlay Page Over The DevTools Protocol
import fs from "node:fs";

export async function connect(address, url = "") {
    // A Port Here, Or Another PC's Host And Port
    const port = String(address).includes(":") ? address : `localhost:${address}`;
    const targets = await (await fetch(`http://${port}/json`)).json();
    const page = targets.find((target) => target.type === "page" && target.url.includes(url));
    const socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => ((socket.onopen = resolve), (socket.onerror = reject)));
    let next = 0;
    const pending = new Map();
    const listeners = new Map();
    socket.onmessage = ({ data }) => {
        const message = JSON.parse(data);
        if (message.id && pending.has(message.id)) {
            pending.get(message.id)(message);
            pending.delete(message.id);
        } else if (message.method && listeners.has(message.method)) {
            listeners.get(message.method)(message.params);
        }
    };
    const on = (method, listener) => listeners.set(method, listener);
    const send = (method, params = {}) =>
        new Promise((resolve) => {
            const id = ++next;
            pending.set(id, resolve);
            socket.send(JSON.stringify({ id, method, params }));
        });
    const evaluate = async (expression) => {
        const reply = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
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
            await new Promise((resolve) => setTimeout(resolve, 100));
        }
        throw new Error(`${port}: timed out on ${expression}`);
    };
    // A Real Mouse Move Onto It First: Clicks From Script Are No Input, So Players Would Go Away After 60 S
    const find = (selector, text) => `[...document.querySelectorAll(${JSON.stringify(selector)})].find((each) => each.textContent.trim() === ${JSON.stringify(text)})`;
    const clickText = async (selector, text) => {
        const at = await evaluate(`(() => { const box = ${find(selector, text)}?.getBoundingClientRect(); return box && { x: box.left + box.width / 2, y: box.top + box.height / 2 }; })()`);
        if (at) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x + Math.random() * 2, y: at.y, button: "none" });
        return evaluate(`(() => { const hit = ${find(selector, text)}; if (!hit) return false; hit.click(); return true; })()`);
    };
    return { send, on, evaluate, shot, until, clickText, close: () => socket.close() };
}

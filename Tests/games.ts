// Every Game Rule, Checked In Node Without A Browser
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Effect } from "../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { lookOf, looks, placementPoints, playerColours, playerShapes, useLooks } from "../LetsPlay.Desktop/Scripts/Games/Players.ts";
import { seeded, shuffle, whole } from "../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { accept, bump, claimSlack, creditSeconds, dashCooldown, dashSlack, newRunner, openFor, runnerRadius, runnerSpeed, shove, startDash, step, sweep } from "../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { countText, durationText } from "../LetsPlay.Desktop/Scripts/Games/Theme.ts";

// What Each Game's Checks Get From Here
export type Check = (name: string, passed: boolean, detail?: string) => void;
export type FakeContext = CanvasRenderingContext2D & { calls: { count: number } };
export interface Harness {
    check: Check;
    fakeContext: () => FakeContext;
}

const folder = path.dirname(fileURLToPath(import.meta.url));
const [only] = process.argv.slice(2);
const results: string[] = [];
const check: Check = (name, passed, detail = "") => {
    const line = `${passed ? "PASS" : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`;
    results.push(line);
    if (!passed || !only) console.log(line);
};

// A Canvas Context Taking Every Call, So Drawing Never Throws
const fakeContext = (): FakeContext => {
    const calls = { count: 0 };
    const target: { [name: string | symbol]: unknown } = { measureText: (text: unknown) => ({ width: String(text).length * 12 }), createLinearGradient: () => ({ addColorStop: () => {} }), createRadialGradient: () => ({ addColorStop: () => {} }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), calls };
    // Only What A Canvas Needs, So The Type Is Asserted
    return new Proxy(target, {
        get: (object, name) => (name in object ? object[name] : () => calls.count++),
        set: (object, name, value) => ((object[name] = value), true),
    }) as unknown as FakeContext;
};

// Still Layers Are Painted Once Here Too
Object.assign(globalThis, { document: { createElement: () => ({ getContext: fakeContext }) } });

// The Shared Pieces Every Game Leans On
const sharedChecks = () => {
    const first = seeded(42);
    const second = seeded(42);
    const same = Array.from({ length: 50 }, () => first() === second()).every(Boolean);
    const spread = Array.from({ length: 1000 }, seeded(7));
    check("a seed replays the same numbers", same && spread.every((value) => value >= 0 && value < 1));
    const dice = Array.from({ length: 2000 }, () => whole(seeded(9), 1, 6));
    check("whole includes both ends", dice.every((value) => value >= 1 && value <= 6));
    check("shuffle keeps every item", shuffle(seeded(3), [1, 2, 3, 4, 5]).sort().join() === "1,2,3,4,5");
    // LetsClip's Own Cases: Zero Parts Left Out, The Unit Against The Number
    const durations = [0, 250, 30300, 59960, 65200, 3725000].map(durationText);
    check("a time reads as LetsClip writes it", durations.join() === "0s,0.3s,30.3s,1m,1m5.2s,1h2m5s", durations.join());
    check("a count takes its noun, one or many", countText(1, "Hit") === "1 Hit" && countText(3, "Hit") === "3 Hits" && countText(0, "Catch", "Catches") === "0 Catches" && countText(1, "Catch", "Catches") === "1 Catch");

    check("ten looks, all different", new Set(looks.map((look) => look.colour)).size === 10 && new Set(looks.map((look) => look.shape)).size === 10 && lookOf(11) === looks[1]);
    // A Shape And A Colour Claimed Apart Make One Look, Half A Claim Or A Wild Number Counts For Nothing
    useLooks({ 0: { shape: 3, colour: 7 }, 1: { shape: 4 }, 2: { shape: 1.5, colour: 2 }, 3: { shape: 10, colour: 0 } });
    const claimed = [lookOf(0), lookOf(1), lookOf(2), lookOf(3)];
    check("a claimed shape and colour make one look, anything half or out of range is the seat's own", claimed[0].shape === "diamond" && claimed[0].colour === "#a78bfa" && claimed[1] === looks[1] && claimed[2] === looks[2] && claimed[3] === looks[3], JSON.stringify(claimed));
    useLooks({});
    check("no claims leave every seat its own look", lookOf(0) === looks[0] && playerShapes.length === 10 && playerColours.length === 10);
    const points = placementPoints([
        { slot: 0, score: 10 },
        { slot: 1, score: 7 },
        { slot: 2, score: 7 },
        { slot: 3, score: 1 },
    ]);
    check("placement points share ties", points[0] === 4 && points[1] === 2 && points[2] === 2 && points[3] === 1, JSON.stringify(points));

    // 900 Px A Second, Whatever The Frame Rate
    const runner = newRunner({ x: 200, y: 500 });
    for (let frame = 0; frame < 60; frame++) step(runner, { x: 1800, y: 500 }, 1000 / 60, frame * (1000 / 60));
    check("a runner covers 900 px a second", Math.abs(runner.x - 200 - runnerSpeed) < 2, `${(runner.x - 200).toFixed(1)} px`);
    const dasher = newRunner({ x: 200, y: 500 });
    const dashed = startDash(dasher, 0);
    const again = startDash(dasher, 1000);
    for (let frame = 0; frame < 18; frame++) step(dasher, { x: 1800, y: 500 }, 1000 / 60, frame * (1000 / 60));
    // A Stun Takes The Steering, A Shove Still Carries
    const knocked = newRunner({ x: 500, y: 500 });
    const held = newRunner({ x: 500, y: 500 });
    knocked.stunUntil = held.stunUntil = 600;
    shove(knocked, 3000, 0, 0);
    for (let frame = 0; frame < 36; frame++) {
        step(knocked, { x: 200, y: 500 }, 1000 / 60, frame * (1000 / 60));
        step(held, { x: 200, y: 500 }, 1000 / 60, frame * (1000 / 60));
    }
    check("a stun takes the steering, a shove still carries", knocked.x > 1150 && held.x === 500, `shoved to ${knocked.x.toFixed(0)}, held at ${held.x}`);
    // A Steered Runner Never Stops, Turning 8 Rad/s At Most Toward An Aim Behind It
    const steered = { ...newRunner({ x: 960, y: 540 }), heading: 0 };
    let turned = 0;
    let slowest = Infinity;
    for (let frame = 0; frame < 60; frame++) {
        const before = { x: steered.x, y: steered.y, heading: steered.heading };
        step(steered, { x: steered.x - 200, y: steered.y + 1 }, 1000 / 60, frame * (1000 / 60), { speed: 480, steer: { turn: 8, heading: 0 } });
        turned = Math.max(turned, Math.abs(steered.heading - before.heading));
        slowest = Math.min(slowest, Math.hypot(steered.x - before.x, steered.y - before.y));
    }
    check("a steered runner turns no faster than 8 rad/s and never stops", turned <= 8 / 60 + 1e-9 && turned > 8 / 60 - 1e-9 && Math.abs(slowest - 8) < 0.01, `${(turned * 60).toFixed(2)} rad/s at most, ${slowest.toFixed(2)} px a frame at least`);
    check("a dash doubles speed, then waits 4 s", dashed && !again && dasher.x - 200 > runnerSpeed * 0.3 * 1.9 && startDash(dasher, dashCooldown), `${(dasher.x - 200).toFixed(0)} px in 0.3 s`);

    // A Dash Counts Up To 50 Ms Early
    const signalled = newRunner({ x: 200, y: 500 });
    const taken = [0, 849, 850, 1749, 1750].map((at) => startDash(signalled, at, 900, dashSlack));
    check("the host takes a dash 50 ms early at most, and the next wait is never shorter for it", taken.join() === "true,false,true,false,true", taken.join());
    // Slots May Come In Another Order Each Tick
    const pauses = {};
    const pushes: Effect[] = [];
    bump([0, 1], { 0: { x: 500, y: 500, dashing: true, from: { x: 470, y: 500 } }, 1: { x: 530, y: 500 } }, pauses, 1000, pushes);
    bump([1, 0], { 0: { x: 535, y: 500, dashing: true, from: { x: 500, y: 500 } }, 1: { x: 530, y: 500 } }, pauses, 1017, pushes);
    check("a shove stands whichever way round the next tick names the two", pushes.filter((effect) => effect.kind === "push" && effect.slot === 1).length === 1, `${pushes.filter((effect) => effect.kind === "push").length} pushes`);

    // A Hold Touched On The Way Keeps The Runner
    const caught = newRunner({ x: 300, y: 500 });
    for (let frame = 0; frame < 60; frame++) step(caught, { x: 900, y: 520 }, 1000 / 60, frame * (1000 / 60), { holds: [{ x: 600, y: 520, radius: 40 }] });
    check("a runner touching a hold stands in its middle at once, never past it", Math.hypot(caught.x - 600, caught.y - 520) < 0.01, `${caught.x.toFixed(0)}, ${caught.y.toFixed(0)}`);
    const opens = [openFor({ 0: 66, 1: 66 }, [0, 1], 0, 150), openFor({ 0: 66, 1: 100 }, [0, 1], 0, 150), openFor({ 0: 66, 1: 100 }, [0, 1], 1, 150), openFor({ 0: 66, 1: 400 }, [0, 1], 0, 150)];
    check("a claim settles at once unless someone slower could have been first, then waits their lag at most", opens.join() === `0,${34 + claimSlack},0,150`, opens.join());

    // Walls Block, Pillars Push Round
    const wall = { x: 600, y: 300, width: 40, height: 400 };
    const slid = sweep({ x: 500, y: 500 }, { x: 800, y: 520 }, runnerRadius, [wall]);
    check("a wall blocks a runner", slid.x <= 600 - runnerRadius + 0.5, `stopped at ${slid.x.toFixed(1)}`);
    const pillar = sweep({ x: 500, y: 500 }, { x: 700, y: 505 }, runnerRadius, [{ x: 600, y: 500, radius: 40 }]);
    check("a pillar pushes a runner round it", Math.hypot(pillar.x - 600, pillar.y - 500) >= 40 + runnerRadius - 0.5);
    const rounding = newRunner({ x: 500, y: 500 });
    for (let frame = 0; frame < 120; frame++) step(rounding, { x: 700, y: 512 }, 1000 / 60, frame * (1000 / 60), { walls: [{ x: 600, y: 500, radius: 40 }] });
    check("a runner aimed past a pillar slides round to the far side", Math.hypot(rounding.x - 700, rounding.y - 512) < 2, `${rounding.x.toFixed(0)}, ${rounding.y.toFixed(0)}`);

    // The Host Allows Speed Plus Slack, Never A Teleport
    const fair = accept({ x: 500, y: 500 }, { x: 530, y: 500 }, 33, {});
    const cheat = accept({ x: 500, y: 500 }, { x: 1500, y: 500 }, 33, {});
    check("the host takes a fair report", fair.x === 530 && !fair.touched);
    check("the host cuts a teleport short", cheat.x < 500 + runnerSpeed * creditSeconds + 2, `reached ${cheat.x.toFixed(0)}`);

    // No Report Rate Beats The Speed
    const flood = (hertz: number, seconds: number) => {
        const flooder = newRunner({ x: 100, y: 500 });
        let last = 0;
        for (let time = 1000 / hertz; time <= seconds * 1000; time += 1000 / hertz) {
            const taken = accept(flooder, { x: 1900, y: 500 }, time - last, {});
            last = time;
            Object.assign(flooder, { x: taken.x, y: taken.y });
        }
        return flooder.x - 100;
    };
    const ceiling = (seconds: number) => runnerSpeed * (seconds * 1.1 + creditSeconds) + 1;
    const floods = [30, 60, 120, 1000].map((hertz) => flood(hertz, 1.2));
    check("no report rate beats the speed", floods.every((travelled) => travelled <= ceiling(1.2)), `${floods.map((travelled) => travelled.toFixed(0)).join(", ")} px in 1.2 s, legit ${runnerSpeed * 1.2}`);
    const jitter = seeded(5);
    const honest = newRunner({ x: 100, y: 500 });
    let sentAt = 0;
    let arrivedAt = 0;
    let clipped = 0;
    for (let report = 1; report <= 200; report++) {
        sentAt += 1000 / 30;
        const arrival = Math.max(arrivedAt + 1, sentAt + jitter() * 60);
        const claimed = { x: Math.min(100 + (runnerSpeed * sentAt) / 1000, 1900), y: 500 };
        const taken = accept(honest, claimed, arrival - arrivedAt, {});
        if (Math.abs(taken.x - claimed.x) > 0.5) clipped++;
        Object.assign(honest, { x: taken.x, y: taken.y });
        arrivedAt = arrival;
        if (claimed.x >= 1900) break;
    }
    check("an honest 30 Hz stream with jittered arrivals is never clipped", clipped === 0, `${clipped} clipped`);
    const frozen = accept({ x: 500, y: 500 }, { x: 520, y: 500 }, 33, { frozen: true });
    check("a frozen runner stays put", frozen.x === 500);
};

sharedChecks();

// Each Game's Own Checks, One File Each, Then The Engine
const files = readdirSync(path.join(folder, "Games"))
    .filter((name) => name.endsWith(".ts"))
    .map((name) => path.join(folder, "Games", name));
for (const file of [...files, path.join(folder, "Engine.ts")]) {
    const name = path.basename(file);
    if (only && !name.toLowerCase().includes(only.toLowerCase())) continue;
    const started = Date.now();
    try {
        const module: { run: (harness: Harness) => Promise<void> } = await import(pathToFileURL(file).href);
        await module.run({ check, fakeContext });
    } catch (error) {
        check(`${name} ran to the end`, false, error instanceof Error ? error.stack : String(error));
    }
    console.log(`${name} took ${((Date.now() - started) / 1000).toFixed(1)} s`);
}

const passed = results.filter((line) => line.startsWith("PASS")).length;
console.log(`${passed} of ${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);

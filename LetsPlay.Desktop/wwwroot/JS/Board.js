// The Board: The Host Runs Games, Every Page Draws Them
import { boardWidth, boardHeight, hudHeight, colours, depths, drawBoxes, drawNotice, noticeLog, drawText, drawTimerIn, ease, fadeFor, fitText, gap, pillHeight, pressFor, radii, sizes, tagHeight, textWidth, timerWidth } from "./Games/Theme.js";
import { lookOf, drawMarker, drawMarkers, drawShape } from "./Games/Players.js";
import { newRunner, step, accept, startDash, shove, runnerRadius, dashCooldown } from "./Games/Runner.js";

const tickMilliseconds = 1000 / 60;
const viewEvery = 50;
const reportEvery = 1000 / 30;
const drawEvery = 12;
const snapDistance = 20;
const staleDistance = 60;

// Twice The Longest Lag: After That A Snapped Runner Takes Any Report Again
const staleFor = 300;

// The Host Sees Its Board A Frame Late Like Everyone, So It Is Judged With The Frame Each Friend's Lag Already Holds
const hostFrame = 16;
const starTurn = 1200;
const centre = { x: boardWidth / 2, y: boardHeight / 2 };

// Runners And The Cursor Stay Below The Hud
const hudWall = { x: 0, y: -boardHeight, width: boardWidth, height: boardHeight + hudHeight };
const fenced = (control) => ({ ...control, walls: [...(control.walls ?? []), hudWall] });
const now = () => performance.now();

const finite = (value) => typeof value === "number" && Number.isFinite(value);
const onBoard = (point) => ({ x: Math.min(Math.max(point.x, 0), boardWidth), y: Math.min(Math.max(point.y, 0), boardHeight) });

// Short Tones, No Sound Files
const tones = { hit: [660, 0.08], miss: [180, 0.12], tag: [520, 0.15], bank: [880, 0.12], crash: [110, 0.4], splash: [400, 0.2], finish: [990, 0.3], win: [784, 0.5] };
let audio;
const play = (name) => {
    const tone = tones[name];
    if (!tone) return;
    audio ??= new AudioContext();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = tone[0];
    gain.gain.setValueAtTime(0.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + tone[1]);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + tone[1]);
};

// One Page: Draws The View, Steers Its Own Mouse
const pageOf = ({ canvas, you, module, send, nameOf }) => {
    const context = canvas.getContext("2d");
    const page = { view: null, secret: null, dots: {}, cursor: null, offset: null, lag: 0, pointer: { ...centre }, runner: null, driving: null, dash: false, lastReport: 0, lastFrame: now(), moved: false, hits: [], control: { mode: "none" }, dotsCount: 0 };
    page.now = () => now() + (page.offset ?? 0);

    const fit = () => {
        // The Board Keeps 16:9, Letterboxed When Full Screen
        const rect = canvas.getBoundingClientRect();
        const scale = Math.min(rect.width / boardWidth, rect.height / boardHeight) || 1;
        return { left: rect.left + (rect.width - boardWidth * scale) / 2, top: rect.top + (rect.height - boardHeight * scale) / 2, scale };
    };

    const toBoard = (event) => {
        const box = fit();
        return onBoard({ x: (event.clientX - box.left) / box.scale, y: (event.clientY - box.top) / box.scale });
    };

    const onMove = (event) => {
        if (document.pointerLockElement === canvas) {
            // Locked, The Mouse Moves A Pointer Kept On The Board
            const { scale } = fit();
            page.pointer = onBoard({ x: page.pointer.x + event.movementX / scale, y: page.pointer.y + event.movementY / scale });
        } else {
            page.pointer = toBoard(event);
        }

        page.moved = true;
    };

    const onDown = (event) => {
        const mode = page.control.mode;
        if (event.button === 2) {
            if (mode === "run" && page.runner && startDash(page.runner, page.now())) page.dash = true;
            return;
        }

        if (event.button !== 0) return;
        const at = document.pointerLockElement === canvas ? page.pointer : toBoard(event);
        const hit = page.hits.find((box) => at.x >= box.x && at.x <= box.x + box.width && at.y >= box.y && at.y <= box.y + box.height);
        if (hit) {
            Object.assign(page, { pressKey: hit.key, pressAt: now() });
            return send(hit.message);
        }

        if (mode === "point") send({ kind: "click", x: at.x, y: at.y });
        if ((mode === "run" || mode === "drive") && document.pointerLockElement !== canvas) canvas.requestPointerLock?.()?.catch?.(() => {});
    };

    const noMenu = (event) => event.preventDefault();
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("contextmenu", noMenu);

    page.effect = (effect) => {
        const target = effect.cursor ? page.driving : page.runner;
        if (!target) return;
        if (effect.kind === "snap") {
            Object.assign(target, { x: effect.x, y: effect.y });

            // A Game's Snap Moves Your Aim, A Correction Does Not
            if (!effect.correction) page.pointer = { x: effect.x, y: effect.y };
        } else if (!effect.cursor && effect.kind === "push") shove(target, effect.x, effect.y, page.now());
        else if (!effect.cursor && effect.kind === "stun") target.stunUntil = effect.until;
    };

    const steer = (milliseconds) => {
        // The Host's Own Rules, Run Here At Once
        const control = (page.control = page.view ? module.control(page.view, page.secret, you, page.now()) : { mode: "none" });
        const mode = control.mode;
        if (mode !== "run" && mode !== "drive" && document.pointerLockElement === canvas) document.exitPointerLock();
        canvas.style.cursor = mode === "none" ? "default" : "none";
        if (mode === "run") {
            page.runner ??= newRunner(control.at ?? centre);
            step(page.runner, page.pointer, milliseconds, page.now(), fenced(control));
            report({ kind: "run", x: page.runner.x, y: page.runner.y, dash: page.dash });
        } else {
            page.runner = null;
        }

        if (mode === "drive" && control.active) {
            if (!page.driving) {
                // Taking Over Where The Cursor Is, No Jump
                page.driving = newRunner(page.cursor ?? control.at ?? centre);
                page.pointer = { x: page.driving.x, y: page.driving.y };
            }

            step(page.driving, page.pointer, milliseconds, page.now(), fenced(control));
            report({ kind: "drive", x: page.driving.x, y: page.driving.y });
        } else {
            page.driving = null;
        }

        if (mode === "point" && page.moved) report({ kind: "point", x: page.pointer.x, y: page.pointer.y });
    };

    const report = (message) => {
        // 2 Ms Of Slack, Or A 60 Hz Screen's Second Frame Just Misses And Reports Drop To 20 A Second
        if (now() - page.lastReport < reportEvery - 2) return;
        page.lastReport = now();
        page.moved = false;
        page.dash = false;
        send(message);
    };

    const draw = () => {
        const { scale } = fit();
        const width = Math.max(1, Math.round(boardWidth * scale * devicePixelRatio));
        const height = Math.max(1, Math.round(boardHeight * scale * devicePixelRatio));
        if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
        context.setTransform(width / boardWidth, 0, 0, height / boardHeight, 0, 0);
        context.fillStyle = colours.surface;
        context.fillRect(0, 0, boardWidth, boardHeight);
        if (!page.view) return drawText(context, "Starting", boardWidth / 2, boardHeight / 2, { size: sizes.heading, weight: 700, colour: colours.textSoft, align: "center" });
        const positions = { ...page.dots };
        if (page.runner) positions[you] = { x: page.runner.x, y: page.runner.y, dashing: page.now() < page.runner.dashUntil };
        if (page.control.mode === "point") positions[you] = { ...page.pointer };
        positions.cursor = page.driving ? { x: page.driving.x, y: page.driving.y } : page.cursor;
        noticeLog.bottom = 0;
        module.draw(context, page.view, page.secret, { now: page.now(), positions, you });
        drawPlayers(positions);
        if (page.runner || page.driving) {
            // A Faint Ring Where Your Runner Is Heading
            context.beginPath();
            context.arc(page.pointer.x, page.pointer.y, 8, 0, Math.PI * 2);
            context.lineWidth = 3;
            context.strokeStyle = colours.textFaint;
            context.stroke();
        }

        // Asks For The Click That Captures The Mouse
        if ((page.control.mode === "run" || page.control.mode === "drive") && document.pointerLockElement !== canvas) drawNotice(context, { text: "Click To Capture Your Mouse", top: Math.max(hudHeight + gap * 2 + pillHeight, noticeLog.bottom + gap) });

        page.hits = [];
        const panel = module.panel(page.view, page.secret, you, page.now());
        if (panel) drawPanel(panel);
        else page.panelTitle = null;
    };

    const drawPlayers = (positions) => {
        const pointing = page.control.mode === "point";
        const size = pointing ? 12 : runnerRadius;
        const markers = [];
        const tags = [];
        const dizzy = [];
        for (const [key, position] of Object.entries(positions)) {
            const slot = Number(key);
            if (!Number.isInteger(slot) || !position) continue;
            const mark = page.view.marks?.[slot] ?? {};
            if (mark.hidden) continue;
            // Your Own Stun Shows At Once, Others' With The View
            const stunned = mark.stunned || mark.frozen || (slot === you && page.runner && page.now() < page.runner.stunUntil);
            const alpha = mark.ghost && slot !== you ? 0.35 : stunned ? 0.6 : 1;
            if (stunned || mark.knocked) dizzy.push({ x: position.x, y: position.y, alpha: mark.ghost && slot !== you ? 0.5 : 1 });
            if (position.dashing) drawShape(context, lookOf(slot).shape, position.x, position.y, size * 1.6, lookOf(slot).colour, 0.25);
            if (mark.it) {
                context.beginPath();
                context.arc(position.x, position.y, size + 10, 0, Math.PI * 2);
                context.lineWidth = 5;
                context.strokeStyle = colours.danger;
                context.stroke();
            }

            // A Thin Ring Fills Round Your Own Runner While Its Dash Recharges
            const charging = slot === you && page.runner ? (page.runner.readyAt - page.now()) / dashCooldown : 0;
            if (charging > 0) {
                context.beginPath();
                context.arc(position.x, position.y, size + 6, -Math.PI / 2, -Math.PI / 2 + (1 - charging) * Math.PI * 2);
                context.lineWidth = 3;
                context.strokeStyle = colours.textFaint;
                context.stroke();
            }

            markers.push({ slot, x: position.x, y: position.y, size, alpha });
            const name = fitText(context, nameOf(slot) ?? "", 240, sizes.label, 500);
            if (!name) continue;
            const tagWidth = textWidth(context, name, sizes.label, 500) + 24;
            // Flip Above Near The Score Row
            const below = position.y + size + 12;
            tags.push({ x: Math.min(Math.max(position.x - tagWidth / 2, gap), boardWidth - gap - tagWidth), y: below + tagHeight > boardHeight - hudHeight ? position.y - size - 12 - tagHeight : below, width: tagWidth, height: tagHeight, radius: radii.pill, tint: slot === you ? colours.tonal : null, name, you: slot === you, alpha });
        }

        // Three Gold Stars Circle The Head Of Whoever Is Stunned, Frozen Or Knocked By A Dash, On A Tilted Ring:
        // Behind The Runner And Smaller On The Far Side, In Front And Larger On The Near Side, A Turn Every 1.2 S
        const drawStars = (front) => {
            for (const spot of dizzy) {
                for (let star = 0; star < 3; star++) {
                    const angle = (page.now() / starTurn + star / 3) * Math.PI * 2;
                    const depth = Math.sin(angle);
                    if (depth >= 0 !== front) continue;
                    drawShape(context, "star", spot.x + Math.cos(angle) * (size + 10), spot.y - size * 0.45 + depth * size * 0.42, 7 + depth * 2, colours.warning, spot.alpha * (0.8 + depth * 0.2));
                }
            }
        };
        drawStars(false);
        drawMarkers(context, markers);
        drawStars(true);
        // Name Tags Under Each, Faded Ones Without A Shadow
        drawBoxes(
            context,
            tags.filter((tag) => tag.alpha >= 1),
        );
        for (const tag of tags) {
            context.globalAlpha = tag.alpha;
            if (tag.alpha < 1) drawBoxes(context, [tag], { depth: null });
            drawText(context, tag.name, tag.x + tag.width / 2, tag.y + tagHeight / 2, { size: sizes.label, weight: 500, colour: tag.you ? colours.accent : colours.text, align: "center" });
            context.globalAlpha = 1;
        }
    };

    // Row Fills And Text By State, Tonal At 20%
    const states = {
        on: [colours.tonal, colours.accent],
        red: [colours.dangerTonal, colours.danger],
        orange: [colours.warningTonal, colours.warning],
        win: [colours.goodTonal, colours.good],
        off: [colours.line, colours.textFaint],
    };

    const drawPanel = (panel) => {
        // Fading Card Over The Board With Clickable Rows
        const time = now();
        if (panel.title !== page.panelTitle) {
            page.panelTitle = panel.title;
            page.panelSince = time;
        }

        const items = panel.items ?? [];
        const columns = items.length > 6 ? 2 : 1;
        const perColumn = Math.ceil(items.length / columns);
        const width = columns === 2 ? 1120 : 800;
        const inside = 32;
        const rowHeight = 56;
        const rowGap = 12;
        const height = inside * 2 + pillHeight + (panel.text ? 44 : 0) + (items.length ? 24 + perColumn * (rowHeight + rowGap) - rowGap : 0) + (panel.action ? 24 + pillHeight : 0);
        const left = (boardWidth - width) / 2;
        const top = Math.max(hudHeight + gap, (boardHeight - height) / 2);
        context.globalAlpha = ease((time - page.panelSince) / fadeFor);
        drawBoxes(context, [{ x: left, y: top, width, height, radius: radii.panel }], { fill: colours.popover, depth: depths.panel });
        let y = top + inside;
        const timed = panel.endsAt != null;
        const timer = timed ? timerWidth(context) : 0;
        drawText(context, fitText(context, panel.title ?? "", width - inside * 2 - timer - gap, sizes.heading, 700), left + inside, y + pillHeight / 2, { size: sizes.heading, weight: 700 });
        if (timed) {
            const box = { x: left + width - inside - timer, y, width: timer, height: pillHeight, radius: radii.pill };
            drawBoxes(context, [box], { depth: null });
            drawTimerIn(context, box, panel.endsAt - page.now());
        }

        y += pillHeight;
        if (panel.text) {
            drawText(context, fitText(context, panel.text, width - inside * 2, sizes.body), left + inside, y + 8 + 18, { size: sizes.body, colour: colours.textSoft });
            y += 44;
        }

        y += 24;
        const columnWidth = (width - inside * 2 - gap * (columns - 1)) / columns;
        items.forEach((item, index) => {
            const column = Math.floor(index / perColumn);
            const box = { x: left + inside + column * (columnWidth + gap), y: y + (index % perColumn) * (rowHeight + rowGap), width: columnWidth, height: rowHeight };
            const [fill, ink] = states[item.state] ?? [colours.line, colours.text];
            context.fillStyle = fill;
            context.beginPath();
            context.roundRect(box.x, box.y, box.width, box.height, radii.inner);
            context.fill();
            shade(box, item.message ? `item ${item.id ?? index}` : null);
            let textLeft = box.x + 20;
            if (Number.isInteger(item.slot)) {
                drawMarker(context, item.slot, box.x + 32, box.y + rowHeight / 2, 12);
                textLeft = box.x + 60;
            }

            const detailWidth = item.detail ? textWidth(context, item.detail, sizes.label) : 0;
            drawText(context, fitText(context, item.label ?? "", box.x + box.width - 20 - detailWidth - 16 - textLeft, sizes.body, 500), textLeft, box.y + rowHeight / 2, { size: sizes.body, weight: 500, colour: ink });
            if (item.detail) drawText(context, item.detail, box.x + box.width - 20, box.y + rowHeight / 2, { size: sizes.label, colour: colours.textSoft, align: "right" });
            if (item.message) page.hits.push({ ...box, message: item.message, key: `item ${item.id ?? index}` });
        });

        if (panel.action) {
            const label = panel.action.label ?? "";
            const buttonWidth = Math.max(200, textWidth(context, label, sizes.body, 500) + 64);
            const box = { x: left + width - inside - buttonWidth, y: top + height - inside - pillHeight, width: buttonWidth, height: pillHeight, radius: radii.pill };
            drawBoxes(context, [box], { fill: colours.accent });
            shade(box, "action");
            drawText(context, label, box.x + buttonWidth / 2, box.y + pillHeight / 2, { size: sizes.body, weight: 500, colour: colours.chrome, align: "center" });
            page.hits.push({ ...box, message: panel.action.message, key: "action" });
        }

        context.globalAlpha = 1;
    };

    // Hover Darkens Over 150 Ms, Press For 120 Ms
    const shade = (box, key) => {
        if (!key) return;
        const time = now();
        const over = page.pointer.x >= box.x && page.pointer.x <= box.x + box.width && page.pointer.y >= box.y && page.pointer.y <= box.y + box.height;
        if (over && page.hoverKey !== key) Object.assign(page, { hoverKey: key, hoverSince: time });
        if (!over && page.hoverKey === key) page.hoverKey = null;
        const hover = over ? ease((time - page.hoverSince) / fadeFor) : 0;
        const press = page.pressKey === key ? 1 - ease((time - page.pressAt) / pressFor) : 0;
        if (hover + press <= 0) return;
        const before = context.globalAlpha;
        context.globalAlpha = before * Math.min(1, hover + press);
        context.fillStyle = colours.hover;
        context.beginPath();
        context.roundRect(box.x, box.y, box.width, box.height, box.radius ?? radii.inner);
        context.fill();
        if (press > 0) {
            context.globalAlpha = before * press;
            context.fill();
        }

        context.globalAlpha = before;
    };

    let frame = requestAnimationFrame(function loop() {
        frame = requestAnimationFrame(loop);

        // Fast Screens Skip Frames, Steering Keeps The Real Time
        const milliseconds = now() - page.lastFrame;
        if (milliseconds < drawEvery) return;
        page.lastFrame = now();
        steer(milliseconds);
        draw();
    });

    // What Tests Read, Nothing A Friend Could Not See
    page.peek = () => ({ phase: page.view?.phase ?? null, mode: page.control.mode, active: Boolean(page.control.active), locked: document.pointerLockElement === canvas, cursor: page.driving ? { x: page.driving.x, y: page.driving.y } : page.cursor, dots: page.dotsCount, others: Object.keys(page.dots).length });

    page.stop = () => {
        cancelAnimationFrame(frame);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("contextmenu", noMenu);
        if (document.pointerLockElement === canvas) document.exitPointerLock();
        // Full Screen Ends With The Game, Or The Lobby Fills The Monitor With No Title Bar
        if (document.fullscreenElement === canvas) document.exitFullscreen().catch(() => {});
        canvas.style.cursor = "default";
    };
    return page;
};

// A Friend's Board: Draws The Host's View, Reports Moves
const guestBoard = ({ module, canvas, you, send, nameOf }) => {
    const page = pageOf({ canvas, you, module, send, nameOf });
    const sync = (hostTime) => {
        // The Host's Clock, Half A Round Trip Behind What Arrives
        const sample = hostTime + page.lag - now();
        page.offset = page.offset == null ? sample : page.offset * 0.9 + sample * 0.1;
    };
    return {
        receive: (message) => {
            if (message.t === "view") {
                // The Secret Comes With Its View, So The Two Never Disagree
                page.view = message.view;
                page.secret = message.secret ?? null;
                if (finite(message.now)) sync(message.now);
            } else if (message.t === "effect" && message.effect) page.effect(message.effect);
            else if (message.t === "sound") play(message.name);
        },
        dots: (message) => {
            if (message.t !== "dots" || !message.dots) return;
            const { cursor, ...dots } = message.dots;
            page.dots = dots;
            page.cursor = cursor ?? null;
            page.dotsCount++;
            if (finite(message.now)) sync(message.now);
        },
        lag: (slot, milliseconds) => {
            if (slot === you && finite(milliseconds)) page.lag = milliseconds;
        },
        peek: () => page.peek(),
        stop: () => page.stop(),
    };
};

// The Host's Board: Steps The Game, Sends Each Page's Share
const hostBoard = ({ module, canvas, players, seed, lags: startLags, send, over, nameOf }) => {
    const lags = { ...startLags, 0: hostFrame };
    const runners = {};
    const pointers = {};
    const sentSecrets = {};
    let cursor = null;
    let state = module.start(players, { seed, now: now() });
    let view = module.view(state, now());
    let viewJson = "";
    let viewAt = 0;
    let ended = false;
    const slots = () => (view.players ?? players).map((player) => player.slot);
    const secretOf = (slot) => module.secret(state, slot, now());
    const page = pageOf({ canvas, you: 0, module, send: (message) => input(0, message), nameOf });
    page.offset = hostFrame;

    const toAll = (message, fast = false) => {
        for (const slot of slots()) if (slot !== 0) send(slot, message, fast);
    };

    const input = (slot, message) => {
        // A Friend's Message Is Checked Before The Game Sees It
        if (!message || typeof message !== "object" || JSON.stringify(message).length > 2000) return;
        const time = now();
        const control = module.control(view, secretOf(slot), slot, time);
        if (message.kind === "point") {
            if (control.mode === "point" && finite(message.x) && finite(message.y)) pointers[slot] = onBoard(message);
        } else if (message.kind === "run") {
            if (control.mode !== "run" || !finite(message.x) || !finite(message.y)) return;
            // A Runner Starts Where The Game Says, Never Where Claimed
            const runner = (runners[slot] ??= Object.assign(newRunner(control.at ?? centre), { reportedAt: time }));
            // The Dash Counts Even On A Report Dropped As Stale, The Page Already Began It
            if (message.dash === true) startDash(runner, time);
            if (stale(slot, runner, message, false)) return;
            const pushing = time - runner.pushAt < 300 ? Math.hypot(runner.pushX, runner.pushY) * 0.3 : 0;
            const frozen = control.frozen || time < runner.stunUntil;
            const accepted = accept(runner, onBoard(message), time - runner.reportedAt, { ...fenced(control), frozen, dashing: time < runner.dashUntil, slack: pushing });
            runner.reportedAt = time;
            Object.assign(runner, { x: accepted.x, y: accepted.y });
            if (Math.hypot(accepted.x - message.x, accepted.y - message.y) > snapDistance) effectTo(slot, { slot, kind: "snap", correction: true, x: accepted.x, y: accepted.y });
        } else if (message.kind === "drive") {
            if (control.mode !== "drive" || !control.active || !finite(message.x) || !finite(message.y)) return;
            cursor ??= Object.assign(newRunner(control.at ?? centre), { reportedAt: time });
            if (stale(slot, cursor, message, true)) return;
            const accepted = accept(cursor, onBoard(message), time - cursor.reportedAt, fenced(control));
            Object.assign(cursor, { x: accepted.x, y: accepted.y, reportedAt: time });
        } else if (message.kind === "click") {
            if (control.mode === "point" && finite(message.x) && finite(message.y)) state = module.input(state, slot, { kind: "click", ...onBoard(message), lag: lags[slot] ?? 0 }, time);
        } else {
            state = module.input(state, slot, message, time);
        }
    };

    const effectTo = (slot, effect) => {
        if (slot === 0) page.effect(effect);
        else send(slot, { t: "effect", effect });
    };

    // After A Game's Snap, Reports Sent Before The Page Saw It Would Drag The Runner Back (A Second Lava Splash At 40 Ms Ping):
    // Dropped Until One Comes From Near The Snap, And That Page Is Snapped Again So It Always Gets There
    const stale = (slot, target, message, shared) => {
        if (target.snappedAt == null) return false;
        if (now() - target.snappedAt < staleFor && Math.hypot(message.x - target.x, message.y - target.y) > staleDistance) {
            effectTo(slot, { slot, kind: "snap", cursor: shared, correction: true, x: target.x, y: target.y });
            return true;
        }
        target.snappedAt = null;
        return false;
    };

    const tick = () => {
        if (ended) return;
        const time = now();
        const positions = {};
        let driven = false;
        for (const slot of slots()) {
            const mode = module.control(view, secretOf(slot), slot, time).mode;
            const runner = runners[slot];
            if (mode === "run" && runner) positions[slot] = { x: runner.x, y: runner.y, dashing: time < runner.dashUntil };
            else if (mode === "point" && pointers[slot]) positions[slot] = { ...pointers[slot] };
            if (mode !== "run") delete runners[slot];
            if (mode !== "point") delete pointers[slot];
            driven ||= mode === "drive";
        }

        // The Shared Cursor Only Lives While A Drive Lasts
        if (!driven) cursor = null;
        if (cursor) positions.cursor = { x: cursor.x, y: cursor.y };
        state = module.tick(state, time, positions, lags);
        for (const effect of state.effects ?? []) {
            if (effect.kind === "sound" && Number.isInteger(effect.slot)) {
                // A Player's Own Sound Plays On Their Page Alone
                if (effect.slot === 0) play(effect.name);
                else send(effect.slot, { t: "sound", name: effect.name });
            } else if (effect.kind === "sound") {
                play(effect.name);
                toAll({ t: "sound", name: effect.name });
            } else if (effect.cursor) {
                if (effect.kind === "snap") cursor = Object.assign(newRunner(effect), { reportedAt: time, snappedAt: time });
                // To The Driver's Page Alone: The Slot Says Who Drives, And No Other Page Moves
                if (Number.isInteger(effect.slot)) effectTo(effect.slot, effect);
            } else if (Number.isInteger(effect.slot)) {
                const runner = runners[effect.slot];
                if (runner && effect.kind === "snap") Object.assign(runner, { x: effect.x, y: effect.y, snappedAt: time });
                if (runner && effect.kind === "push") shove(runner, effect.x, effect.y, time);
                if (runner && effect.kind === "stun") runner.stunUntil = effect.until;
                effectTo(effect.slot, effect);
            }
        }

        if (state.effects) state.effects.length = 0;
        view = module.view(state, time);
        page.view = view;
        page.secret = secretOf(0);
        page.dots = Object.fromEntries(Object.entries(positions).filter(([key]) => key !== "cursor" && key !== "0"));
        page.cursor = positions.cursor ?? null;

        // The View Checked 20 Times A Second, A Page's Secret When It Changes, Always In One Message So They Never Disagree
        let fresh = false;
        if (time - viewAt >= viewEvery) {
            viewAt = time;
            const json = JSON.stringify(view);
            fresh = json !== viewJson;
            viewJson = json;
        }

        for (const slot of slots()) {
            if (slot === 0) continue;
            const secret = JSON.stringify(secretOf(slot) ?? null);
            if (!fresh && secret === sentSecrets[slot]) continue;
            sentSecrets[slot] = secret;
            send(slot, { t: "view", view, secret: JSON.parse(secret), now: time });
        }

        // Whole Pixels Are Plenty On The Wire, A Third Of The Bytes
        const dots = Object.fromEntries(Object.entries(positions).map(([key, spot]) => [key, { ...spot, x: Math.round(spot.x), y: Math.round(spot.y) }]));
        toAll({ t: "dots", now: time, dots }, true);
        if (module.over(state)) {
            ended = true;
            over();
        }
    };

    const timer = setInterval(tick, tickMilliseconds);
    return {
        input,
        join: (player) => (state = module.join(state, player, now())),
        leave: (slot) => (state = module.leave(state, slot, now())),
        away: (slot, away) => (state = module.away(state, slot, away, now())),
        lag: (slot, milliseconds) => finite(milliseconds) && (lags[slot] = milliseconds),
        peek: () => page.peek(),
        resend: (slot) => {
            // A Late Or Returning Friend Gets View And Secret On The Next Tick
            delete sentSecrets[slot];
        },
        stop: () => {
            ended = true;
            clearInterval(timer);
            page.stop();
        },
    };
};

export const createBoard = (options) => (options.host ? hostBoard(options) : guestBoard(options));

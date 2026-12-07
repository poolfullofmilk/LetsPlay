import { drawMarker } from "./Players.js";

// The Board Every Page Draws, Scaled To Its Window
export const boardWidth = 1920;
export const boardHeight = 1080;
export const hudHeight = 72;

// The App's Tokens, Nothing Else
export const colours = {
    page: "#202020",
    surface: "#2a2a2a",
    chrome: "#141414",
    lifted: "#3f3f3f",
    line: "rgba(255, 255, 255, 0.10)",
    lineStrong: "rgba(255, 255, 255, 0.15)",
    text: "rgba(255, 255, 255, 0.85)",
    textSoft: "rgba(255, 255, 255, 0.60)",
    textFaint: "rgba(255, 255, 255, 0.35)",
    glass: "rgba(20, 20, 20, 0.66)",
    popover: "rgba(42, 42, 42, 0.92)",
    hover: "rgba(0, 0, 0, 0.12)",
    accent: "#b1d1fe",
    accentBlue: "#3d8bfd",
    tonal: "rgba(61, 139, 253, 0.20)",
    tonalHover: "rgba(61, 139, 253, 0.30)",
    warning: "#f5b544",
    danger: "#f2645a",
    good: "#5cc98c",
    dangerTonal: "rgba(242, 100, 90, 0.20)",
    warningTonal: "rgba(245, 181, 68, 0.20)",
    goodTonal: "rgba(92, 201, 140, 0.20)",
};

// Text Sizes, Radii And Spacing On One Scale
export const sizes = { label: 24, body: 28, title: 32, heading: 40, display: 72 };
export const radii = { board: 30, panel: 20, pill: 15, inner: 10, small: 6 };
export const gap = 16;
// Side Margin, So Pills In A Top Or Bottom Corner Clear The Board's Rounded Corners
export const edge = 48;
export const pillHeight = 56;
export const tagHeight = 36;
const pillTop = (hudHeight - pillHeight) / 2;
const padding = 20;

// Two Depths Only
export const depths = {
    slight: { y: 2, blur: 8, spread: 0, colour: "rgba(0, 0, 0, 0.25)" },
    panel: { y: 8, blur: 24, spread: -10, colour: "rgba(0, 0, 0, 0.60)" },
};

// Fades Take 150 Ms, Presses 120 Ms, Eased Out
export const fadeFor = 150;
export const pressFor = 120;
export const ease = (share) => 1 - (1 - Math.min(1, Math.max(0, share))) ** 3;

// Timer Drains And Turns Amber In The Last 10 S
export const hurryFor = 10000;

export const font = (size, weight = 400) => `${weight} ${size}px Nunito, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;

export const drawText = (context, text, x, y, { size = sizes.label, weight = 400, colour = colours.text, align = "left", baseline = "middle" } = {}) => {
    context.font = font(size, weight);
    context.fillStyle = colour;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(text, x, y);
};

export const textWidth = (context, text, size, weight = 400) => {
    context.font = font(size, weight);
    return context.measureText(String(text)).width;
};

// Cut With An Ellipsis To Fit, Nothing Under Two Letters
export const fitText = (context, text, width, size, weight = 400) => {
    let fitted = String(text);
    if (textWidth(context, fitted, size, weight) <= width) return fitted;
    // Cut By Code Points, Never Inside An Emoji
    const letters = [...fitted];
    while (letters.length > 2 && context.measureText(`${letters.join("")}…`).width > width) letters.pop();
    return letters.length > 2 ? `${letters.join("").trimEnd()}…` : "";
};

// Seconds Left As 0:42, Never Below Zero
export const timeText = (milliseconds) => {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

// The Plain Surface With A Faint Grid, Under Every Game
export const drawSurface = (context, gridSize = 120) => {
    context.fillStyle = colours.surface;
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.strokeStyle = "rgba(255, 255, 255, 0.04)";
    context.lineWidth = 2;
    context.beginPath();
    for (let x = gridSize; x < boardWidth; x += gridSize) {
        context.moveTo(x, 0);
        context.lineTo(x, boardHeight);
    }
    for (let y = gridSize; y < boardHeight; y += gridSize) {
        context.moveTo(0, y);
        context.lineTo(boardWidth, y);
    }
    context.stroke();
};

// Depth As Three Soft Layers, Never A Blur
const softLayers = {
    slight: [
        [0, 0.12],
        [4, 0.08],
        [8, 0.05],
    ],
    panel: [
        [24, 0.2],
        [40, 0.12],
        [56, 0.06],
    ],
};

export const drawShadowOf = (context, depth, outline) => {
    const base = context.globalAlpha;
    context.save();
    context.translate(0, depth.y);
    context.beginPath();
    outline(depth.spread);
    context.fillStyle = "#000000";
    context.strokeStyle = "#000000";
    context.lineJoin = "round";
    for (const [width, alpha] of depth === depths.panel ? softLayers.panel : softLayers.slight) {
        context.globalAlpha = base * alpha;
        if (width) {
            context.lineWidth = width;
            context.stroke();
        } else context.fill();
    }
    context.restore();
};

export const drawShadows = (context, boxes, depth = depths.slight) => {
    if (!boxes.length) return;
    drawShadowOf(context, depth, (spread) => {
        for (const box of boxes) context.roundRect(box.x - spread, box.y - spread, box.width + spread * 2, box.height + spread * 2, Math.max(0, box.radius + spread));
    });
};

// Floating Boxes: Shadow Once, Glass Once, Then Tints
export const drawBoxes = (context, boxes, { fill = colours.glass, depth = depths.slight } = {}) => {
    if (!boxes.length) return;
    if (depth) drawShadows(context, boxes, depth);
    context.fillStyle = fill;
    context.beginPath();
    for (const box of boxes) context.roundRect(box.x, box.y, box.width, box.height, box.radius);
    context.fill();
    for (const box of boxes) {
        if (!box.tint) continue;
        context.fillStyle = box.tint;
        context.beginPath();
        context.roundRect(box.x, box.y, box.width, box.height, box.radius);
        context.fill();
    }
};

// Ring Drains Over The Last 10 S, Blue To Amber
const hurryOf = (left) => ease((hurryFor - left) / fadeFor);

const drawClock = (context, x, y, left) => {
    const hurry = hurryOf(left);
    const share = Math.min(1, Math.max(0, left / hurryFor));
    context.lineWidth = 5;
    context.lineCap = "round";
    context.strokeStyle = colours.line;
    context.beginPath();
    context.arc(x, y, 11, 0, Math.PI * 2);
    context.stroke();
    if (share <= 0) return;
    for (const [colour, alpha] of [
        [colours.accent, 1 - hurry],
        [colours.warning, hurry],
    ]) {
        if (alpha <= 0) continue;
        context.globalAlpha = alpha;
        context.strokeStyle = colour;
        context.beginPath();
        context.arc(x, y, 11, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2);
        context.stroke();
    }
    context.globalAlpha = 1;
};

const drawTime = (context, x, y, left) => {
    const hurry = hurryOf(left);
    const text = timeText(left);
    if (hurry < 1) drawText(context, text, x, y, { size: sizes.title, weight: 700, colour: colours.text, align: "center" });
    if (hurry <= 0) return;
    context.globalAlpha = hurry;
    drawText(context, text, x, y, { size: sizes.title, weight: 700, colour: colours.warning, align: "center" });
    context.globalAlpha = 1;
};

// A Fixed Width, So Ticking Digits Never Shift It
export const timerWidth = (context) => padding * 2 + 22 + 12 + textWidth(context, "00:00", sizes.title, 700);

// The Timer Inside A Box Already Drawn
export const drawTimerIn = (context, box, left) => {
    const middle = box.y + box.height / 2;
    drawClock(context, box.x + padding + 11, middle, left);
    drawTime(context, box.x + padding + 34 + (box.width - padding * 2 - 34) / 2, middle, left);
};

// Bottom Row: Each Player's Shape, Name And Score, You Tinted
const drawScores = (context, scores, you) => {
    const count = scores.length;
    const width = Math.min(320, (boardWidth - edge * 2 - (count - 1) * gap) / count);
    const top = boardHeight - pillTop - pillHeight;
    const left = (boardWidth - (count * width + (count - 1) * gap)) / 2;
    const boxes = scores.map((score, place) => ({ x: left + place * (width + gap), y: top, width, height: pillHeight, radius: radii.pill, tint: score.slot === you ? colours.tonal : null }));
    drawBoxes(context, boxes);
    const middle = top + pillHeight / 2;
    scores.forEach((score, place) => {
        const box = boxes[place];
        const value = String(score.value);
        context.globalAlpha = score.away ? 0.35 : 1;
        drawMarker(context, score.slot, box.x + padding + 10, middle, 11);
        const valueWidth = textWidth(context, value, sizes.label, 700);
        drawText(context, value, box.x + box.width - padding, middle, { size: sizes.label, weight: 700, align: "right" });

        // Away Reads As A Word After The Name
        const awayWidth = score.away ? textWidth(context, "Away", sizes.label, 500) + 12 : 0;
        const room = box.width - padding * 2 - 32 - valueWidth - 12 - awayWidth;
        const name = room > 40 ? fitText(context, score.name ?? "", room, sizes.label, 500) : "";
        if (name) drawText(context, name, box.x + padding + 32, middle, { size: sizes.label, weight: 500, colour: score.slot === you ? colours.accent : colours.textSoft });
        if (score.away) context.globalAlpha = 1;
        if (score.away) drawText(context, "Away", box.x + box.width - padding - valueWidth - 12, middle, { size: sizes.label, weight: 500, colour: colours.warning, align: "right" });
        context.globalAlpha = 1;
    });
};

// Lowest Notice Drawn This Frame, So Hints Stack Below It
export const noticeLog = { bottom: 0 };

// One Line Under The Top Row, Light Blue Or Soft
export const drawNotice = (context, notice) => {
    const width = textWidth(context, notice.text, sizes.body, 700) + padding * 2 + 16;
    const box = { x: (boardWidth - width) / 2, y: notice.top ?? hudHeight + gap, width, height: pillHeight, radius: radii.pill, tint: notice.soft ? null : colours.tonal };
    noticeLog.bottom = Math.max(noticeLog.bottom, box.y + box.height);
    drawBoxes(context, [box]);
    drawText(context, notice.text, boardWidth / 2, box.y + pillHeight / 2, { size: sizes.body, weight: 700, colour: notice.soft ? colours.textSoft : colours.accent, align: "center" });
};

// Floating Glass: Title Left, Rule Centred, Time Right, Scores Below
export const drawHud = (context, { title, rule, endsAt, now, scores, you, notice }) => {
    const boxes = [];
    const titleWidth = title ? textWidth(context, title, sizes.title, 700) + padding * 2 : 0;
    const titleBox = title && { x: edge, y: pillTop, width: titleWidth, height: pillHeight, radius: radii.pill };
    if (titleBox) boxes.push(titleBox);
    const timed = endsAt != null && now != null;
    const timerBox = timed && { x: boardWidth - edge - timerWidth(context), y: pillTop, width: timerWidth(context), height: pillHeight, radius: radii.pill };
    if (timerBox) boxes.push(timerBox);
    let ruleBox = null;
    let ruleText = "";
    if (rule) {
        // Centred On The Board, Pushed Clear Of Title And Timer
        const from = edge + (titleBox ? titleWidth + gap : 0);
        const to = boardWidth - edge - (timerBox ? timerBox.width + gap : 0);
        ruleText = fitText(context, rule, to - from - padding * 2, sizes.body, 500);
        const width = textWidth(context, ruleText, sizes.body, 500) + padding * 2;
        const x = Math.min(Math.max((boardWidth - width) / 2, from), to - width);
        ruleBox = { x, y: pillTop, width, height: pillHeight, radius: radii.pill };
        boxes.push(ruleBox);
    }
    drawBoxes(context, boxes);
    const middle = pillTop + pillHeight / 2;
    if (titleBox) drawText(context, title, titleBox.x + padding, middle, { size: sizes.title, weight: 700 });
    if (ruleBox) drawText(context, ruleText, ruleBox.x + ruleBox.width / 2, middle, { size: sizes.body, weight: 500, align: "center" });
    if (timerBox) drawTimerIn(context, timerBox, endsAt - now);
    if (scores?.length) drawScores(context, scores, you);
    if (notice) drawNotice(context, notice);
};

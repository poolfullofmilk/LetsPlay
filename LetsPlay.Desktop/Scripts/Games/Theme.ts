import type { ScorePill } from "./Contract.ts";
import { drawMarker } from "./Players.ts";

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
// Side Margin, So Corner Pills Clear The Board's Rounded Corners
export const edge = 48;
export const pillHeight = 56;
export const tagHeight = 36;
const pillTop = (hudHeight - pillHeight) / 2;
const padding = 20;

// Two Depths Only, Even On Every Side
export const depths = {
    slight: { reach: 24, alpha: 0.18 },
    panel: { reach: 40, alpha: 0.22 },
};

export type Depth = typeof depths.slight;

// A Rounded Box, Tinted Over The Glass By tint
export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    tint?: string | null;
}

export interface TextStyle {
    size?: number;
    weight?: number;
    colour?: string;
    align?: CanvasTextAlign;
    baseline?: CanvasTextBaseline;
}

export interface Notice {
    text: string;
    top?: number;
    soft?: boolean;
}

// What drawHud Shows, Every Part Left Out When Missing
export interface Hud {
    title?: string | null;
    rule?: string | null;
    endsAt?: number | null;
    now?: number | null;
    scores?: ScorePill[] | null;
    you?: number;
    notice?: Notice | null;
}

// Fades Take 150 Ms, Presses 120 Ms, Eased Out
export const fadeFor = 150;
export const pressFor = 120;
export const ease = (share: number): number => 1 - (1 - Math.min(1, Math.max(0, share))) ** 3;

// Timer Drains And Turns Amber In The Last 10 S
export const hurryFor = 10000;

export const font = (size: number, weight = 400): string => `${weight} ${size}px Nunito, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;

export const drawText = (context: CanvasRenderingContext2D, text: string, x: number, y: number, { size = sizes.label, weight = 400, colour = colours.text, align = "left", baseline = "middle" }: TextStyle = {}): void => {
    context.font = font(size, weight);
    context.fillStyle = colour;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(text, x, y);
};

export const textWidth = (context: CanvasRenderingContext2D, text: string | number, size: number, weight = 400): number => {
    context.font = font(size, weight);
    return context.measureText(String(text)).width;
};

// Cut With An Ellipsis To Fit, Nothing Under Two Letters
export const fitText = (context: CanvasRenderingContext2D, text: string | number, width: number, size: number, weight = 400): string => {
    let fitted = String(text);
    if (textWidth(context, fitted, size, weight) <= width) return fitted;
    // Cut By Code Points, Never Inside An Emoji
    const letters = [...fitted];
    while (letters.length > 2 && context.measureText(`${letters.join("")}…`).width > width) letters.pop();
    return letters.length > 2 ? `${letters.join("").trimEnd()}…` : "";
};

// Seconds Left As 0:42, Never Below Zero
export const timeText = (milliseconds: number): string => {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

// The Plain Surface With A Faint Grid, Under Every Game
export const drawSurface = (context: CanvasRenderingContext2D, gridSize = 120): void => {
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

// Depth As Soft Rings Round The Outline, Never A Blur
const rings = 6;

export const drawShadowOf = (context: CanvasRenderingContext2D, depth: Depth, outline: () => void): void => {
    const base = context.globalAlpha;
    context.save();
    context.beginPath();
    outline();
    context.strokeStyle = "#000000";
    context.lineJoin = "round";
    // Rings Reach Further With Equal Shares, Darkest At The Edge
    context.globalAlpha = base * (1 - (1 - depth.alpha) ** (1 / rings));
    for (let ring = 1; ring <= rings; ring++) {
        context.lineWidth = (depth.reach * 2 * ring) / rings;
        context.stroke();
    }
    context.restore();
};

export const drawShadows = (context: CanvasRenderingContext2D, boxes: readonly Box[], depth: Depth = depths.slight): void => {
    if (!boxes.length) return;
    drawShadowOf(context, depth, () => {
        for (const box of boxes) context.roundRect(box.x, box.y, box.width, box.height, box.radius);
    });
};

// Floating Boxes: Shadow Once, Glass Once, Then Tints
export const drawBoxes = (context: CanvasRenderingContext2D, boxes: readonly Box[], { fill = colours.glass, depth = depths.slight }: { fill?: string; depth?: Depth | null } = {}): void => {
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
const hurryOf = (left: number): number => ease((hurryFor - left) / fadeFor);

const drawClock = (context: CanvasRenderingContext2D, x: number, y: number, left: number): void => {
    const base = context.globalAlpha;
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
    ] as const) {
        if (alpha <= 0) continue;
        context.globalAlpha = base * alpha;
        context.strokeStyle = colour;
        context.beginPath();
        context.arc(x, y, 11, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2);
        context.stroke();
    }
    context.globalAlpha = base;
};

const drawTime = (context: CanvasRenderingContext2D, x: number, y: number, left: number): void => {
    const base = context.globalAlpha;
    const hurry = hurryOf(left);
    const text = timeText(left);
    if (hurry < 1) drawText(context, text, x, y, { size: sizes.title, weight: 700, colour: colours.text, align: "center" });
    if (hurry <= 0) return;
    context.globalAlpha = base * hurry;
    drawText(context, text, x, y, { size: sizes.title, weight: 700, colour: colours.warning, align: "center" });
    context.globalAlpha = base;
};

// A Fixed Width, So Ticking Digits Never Shift It
export const timerWidth = (context: CanvasRenderingContext2D): number => padding * 2 + 22 + 12 + textWidth(context, "00:00", sizes.title, 700);

// The Timer Inside A Box Already Drawn
export const drawTimerIn = (context: CanvasRenderingContext2D, box: Box, left: number): void => {
    const middle = box.y + box.height / 2;
    drawClock(context, box.x + padding + 11, middle, left);
    drawTime(context, box.x + padding + 34 + (box.width - padding * 2 - 34) / 2, middle, left);
};

// Bottom Row: Each Player's Shape, Name And Score, You Tinted
const drawScores = (context: CanvasRenderingContext2D, scores: readonly ScorePill[], you?: number): void => {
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

// The Last 3 S Count Down, Then Go Shows Briefly
export const countFrom = 3;
export const goFor = 600;

// A Big Count In The Middle, Each Fading In
export const drawCount = (context: CanvasRenderingContext2D, text: string, age: number): void => {
    const radius = 112;
    const shown = ease(age / fadeFor);
    // Solid Disc Fades In Once, No Game Shows Through
    context.globalAlpha = text === String(countFrom) ? shown : 1;
    drawBoxes(context, [{ x: boardWidth / 2 - radius, y: boardHeight / 2 - radius, width: radius * 2, height: radius * 2, radius }], { fill: colours.chrome, depth: depths.panel });
    context.globalAlpha = shown;
    drawText(context, text, boardWidth / 2, boardHeight / 2 + 4, { size: text.length > 2 ? sizes.display : 112, weight: 700, colour: colours.accent, align: "center" });
    context.globalAlpha = 1;
};

// Lowest Notice Drawn This Frame, So Hints Stack Below It
export const noticeLog = { bottom: 0 };

// One Line Under The Top Row, Light Blue Or Soft
export const drawNotice = (context: CanvasRenderingContext2D, notice: Notice): void => {
    const width = textWidth(context, notice.text, sizes.body, 700) + padding * 2 + 16;
    const box = { x: (boardWidth - width) / 2, y: notice.top ?? hudHeight + gap, width, height: pillHeight, radius: radii.pill, tint: notice.soft ? null : colours.tonal };
    noticeLog.bottom = Math.max(noticeLog.bottom, box.y + box.height);
    drawBoxes(context, [box]);
    drawText(context, notice.text, boardWidth / 2, box.y + pillHeight / 2, { size: sizes.body, weight: 700, colour: notice.soft ? colours.textSoft : colours.accent, align: "center" });
};

// Floating Glass: Title Left, Rule Centred, Time Right, Scores Below
export const drawHud = (context: CanvasRenderingContext2D, { title, rule, endsAt, now, scores, you, notice }: Hud): void => {
    const boxes: Box[] = [];
    const titleWidth = title ? textWidth(context, title, sizes.title, 700) + padding * 2 : 0;
    const titleBox = title && { x: edge, y: pillTop, width: titleWidth, height: pillHeight, radius: radii.pill };
    if (titleBox) boxes.push(titleBox);
    const timed = endsAt != null && now != null;
    const timerBox = timed && { x: boardWidth - edge - timerWidth(context), y: pillTop, width: timerWidth(context), height: pillHeight, radius: radii.pill };
    if (timerBox) boxes.push(timerBox);
    let ruleBox: Box | null = null;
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

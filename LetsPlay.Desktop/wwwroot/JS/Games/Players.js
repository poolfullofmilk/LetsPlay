import { depths, drawShadowOf } from "./Theme.js";

// Eight Colour And Shape Pairs, Never Colour Alone
export const looks = [
    { colour: "#e69f00", shape: "circle" },
    { colour: "#56b4e9", shape: "square" },
    { colour: "#009e73", shape: "triangle" },
    { colour: "#f0e442", shape: "diamond" },
    { colour: "#d55e00", shape: "star" },
    { colour: "#cc79a7", shape: "hexagon" },
    { colour: "#f2f2f2", shape: "plus" },
    { colour: "#a78bfa", shape: "ring" },
];

export const lookOf = (slot) => looks[slot % looks.length];

// One Per Player Beaten Plus One, Ties Beat The Same
export const placementPoints = (standings) => {
    const points = {};
    for (const standing of standings) {
        points[standing.slot] = 1 + standings.filter((other) => other.score < standing.score).length;
    }
    return points;
};

// Adds The Outline To The Current Path
export const trace = (context, shape, x, y, size) => {
    if (shape === "circle") {
        context.moveTo(x + size, y);
        context.arc(x, y, size, 0, Math.PI * 2);
    } else if (shape === "ring") {
        // A Ring Is Two Circles, The Inner One Reversed
        context.moveTo(x + size * 1.2, y);
        context.arc(x, y, size * 1.2, 0, Math.PI * 2);
        context.moveTo(x + size * 0.72, y);
        context.arc(x, y, size * 0.72, 0, Math.PI * 2, true);
    } else if (shape === "square") {
        context.roundRect(x - size * 0.82, y - size * 0.82, size * 1.64, size * 1.64, size * 0.3);
    } else if (shape === "diamond") {
        context.moveTo(x, y - size * 1.1);
        context.lineTo(x + size * 1.1, y);
        context.lineTo(x, y + size * 1.1);
        context.lineTo(x - size * 1.1, y);
        context.closePath();
    } else if (shape === "plus") {
        const arm = size * 0.38;
        const reach = size;
        context.moveTo(x - arm, y - reach);
        context.lineTo(x + arm, y - reach);
        context.lineTo(x + arm, y - arm);
        context.lineTo(x + reach, y - arm);
        context.lineTo(x + reach, y + arm);
        context.lineTo(x + arm, y + arm);
        context.lineTo(x + arm, y + reach);
        context.lineTo(x - arm, y + reach);
        context.lineTo(x - arm, y + arm);
        context.lineTo(x - reach, y + arm);
        context.lineTo(x - reach, y - arm);
        context.lineTo(x - arm, y - arm);
        context.closePath();
    } else {
        // Triangle, Star And Hexagon Are Regular Polygons
        const corners = shape === "triangle" ? 3 : shape === "star" ? 10 : 6;
        const reach = shape === "triangle" ? size * 1.2 : size * 1.05;
        for (let corner = 0; corner < corners; corner++) {
            const angle = -Math.PI / 2 + (corner * Math.PI * 2) / corners;
            const length = shape === "star" && corner % 2 ? reach * 0.5 : reach;
            const pointX = x + Math.cos(angle) * length;
            const pointY = y + Math.sin(angle) * length + (shape === "triangle" ? size * 0.2 : 0);
            if (corner === 0) context.moveTo(pointX, pointY);
            else context.lineTo(pointX, pointY);
        }
        context.closePath();
    }
};

// Soft Corners: Filled, Then Stroked Round In The Same Colour
export const drawShape = (context, shape, x, y, size, colour, alpha = 1) => {
    const before = context.globalAlpha;
    context.globalAlpha = before * alpha;
    context.beginPath();
    trace(context, shape, x, y, size);
    context.fillStyle = colour;
    context.fill();
    if (shape !== "circle" && shape !== "ring") {
        context.lineJoin = "round";
        context.lineWidth = size * 0.3;
        context.strokeStyle = colour;
        context.stroke();
    }
    context.globalAlpha = before;
};

export const drawMarker = (context, slot, x, y, size, alpha = 1) => {
    const look = lookOf(slot);
    drawShape(context, look.shape, x, y, size, look.colour, alpha);
};

// Many Markers Under One Shadow, Faded Ones Without
export const drawMarkers = (context, markers) => {
    const solid = markers.filter((marker) => (marker.alpha ?? 1) >= 1);
    if (solid.length) {
        drawShadowOf(context, depths.slight, () => {
            for (const marker of solid) trace(context, lookOf(marker.slot).shape, marker.x, marker.y, marker.size);
        });
    }
    for (const marker of markers) drawMarker(context, marker.slot, marker.x, marker.y, marker.size, marker.alpha ?? 1);
};

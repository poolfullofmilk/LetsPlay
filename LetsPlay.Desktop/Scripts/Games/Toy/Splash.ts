import { flatToy } from "./Front.ts";
import { luck } from "./Props.ts";
import { drawPuff } from "./Smoke.ts";
import { drawToy, hasToys } from "./Toys.ts";

export const drop = flatToy("water drop", [26, 26], (mould) => mould.ball({ kind: "glass", colour: "#c6eaf8" }, 0, 0, 0, 9));
const foam = ["#ffffff", "#b4d3e2"] as const;
const fall = 1200;

export const drawSplash = (context: CanvasRenderingContext2D, x: number, y: number, high: number, age: number, flat = 0.3): boolean => {
    if (!hasToys()) return false;
    const [time, base, wide] = [age / 1000, context.globalAlpha, Math.sqrt(high)];
    const share = time / (2 * Math.sqrt((2 * high) / fall));
    if (share <= 0 || share >= 1) return true;
    context.globalAlpha = base * Math.min(1, share * 12) * (1 - share) ** 1.3;
    for (let puff = 0; puff < 7; puff++) {
        const [turn, out] = [puff * 2.4 + x, wide * (1 + 4 * luck(puff, 2)) * (0.4 + share)];
        drawPuff(context, foam, puff, x + Math.cos(turn) * out, y + Math.sin(turn) * out * flat - 6 * wide * luck(puff, 4) * share * (1 - share), wide * (1.3 + 1.9 * share), turn);
    }
    context.globalAlpha = base;
    for (let each = 0; each < 14; each++) {
        const [turn, rise] = [each * 2.4 + x, high * (0.2 + 0.8 * luck(each, 3))];
        const up = Math.sqrt(2 * fall * rise) * time - (fall / 2) * time ** 2;
        if (up <= 0) continue;
        const out = high * (0.12 + (0.3 + 0.5 * luck(each, 5)) * share);
        drawToy(context, drop.key, x + Math.cos(turn) * out, y + Math.sin(turn) * out * flat - up, drop.box, drop.build, { floats: true, steady: true, mirrors: false, size: (wide / 17) * (0.45 + 1.1 * luck(each, 7) ** 2) });
    }
    return true;
};

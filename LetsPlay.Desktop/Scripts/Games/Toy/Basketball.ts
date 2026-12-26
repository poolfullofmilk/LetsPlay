import { flatToy, showToy } from "./Front.ts";
import type { Mould, Vec } from "./Mould.ts";
import { placed, spun } from "./Mould.ts";
import { brass, every, skin, whole } from "./Props.ts";
import type { Wanted } from "./Toys.ts";

type Paint = CanvasRenderingContext2D;

const netSteps = 24;
const net = (step: number): Wanted => flatToy(`basket net ${step}`, [112, 106, -41], (mould) => {
    const age = -350 * Math.log(1 - Math.min(step, netSteps - 0.2) / netSteps);
    const [swing, wide] = [Math.sin(age / 62) * Math.exp(-age / 330), Math.exp(-(((age - 110) / 90) ** 2))];
    for (let cord = 0; cord < 12; cord++) for (const way of [-1, 1]) mould.tube(skin("cloth", Math.sin((cord * Math.PI) / 6) < -0.1 ? "#cfc6ba" : "#efe7da"), every(9, (knot): Vec => {
        const down = knot / 8;
        const angle = ((cord + way * knot * 0.5) * Math.PI) / 6;
        const reach = 48 - 20 * Math.sqrt(down) + wide * 12 * Math.sin(down * Math.PI);
        return [Math.cos(angle) * reach + swing * 16 * down * down, Math.sin(angle) * 9 * (1 - down * 0.4) + 84 * down * (1 - Math.abs(swing) * 0.16), Math.sin(angle) * reach * 0.6];
    }), 1.15, 5);
});
const halfHoop = (mould: Mould, isFront: boolean): void => mould.tube(skin("enamel", isFront ? "#d2512c" : "#b0472c"), every(21, (step): Vec => {
    const turn = (step / 20) * Math.PI * (isFront ? 1 : -1);
    return [Math.cos(turn) * 50, Math.sin(turn) * 9, Math.sin(turn) * 40];
}), 5, 10);
const rim: Wanted = flatToy("basket rim", [124, 40], (mould) => halfHoop(mould, true));
const board: Wanted = flatToy("basket board", [250, 200, 62, 60], (mould) => {
    halfHoop(mould, false);
    const grey = skin("metal", "#7b8189");
    mould.box(grey, 114, -79, -8, 72, 10, 16, 2.4);
    mould.tube(grey, [[78, -6, 0], [146, -76, 0]], 3, 8);
    mould.box(skin("metal", "#5f666f"), 155, -80, -14, 36, 48, 30, 5);
    for (const [x, y] of [[143, -96], [167, -96], [143, -64], [167, -64]]) mould.ball(brass, x, y, 15.4, 2.6, 2.6, 1.6);
    mould.box(skin("enamel", "#d2512c"), 59, 1, -7, 18, 10, 14, 2);
    mould.box(skin("enamel", "#e2d9c8"), 73, -63, -44, 14, 174, 88, 3);
    mould.box(skin("enamel", "#c9573a"), 68, -48, -42, 4.4, 52, 87.4, 1);
});
const ballSteps = 10;
const ball = (step: number, golden: boolean): Wanted => flatToy(`basket ball ${golden} ${step}`, [58, 58], (mould) => {
    mould.ball(skin("clay", golden ? "#e3a62c" : "#d8662c"), 0, 0, 0, 24);
    const seam = (spotOf: (turn: number) => Vec): void => mould.tube(skin("clay", golden ? "#8a5a1e" : "#4a2c26"), every(41, (at) => spotOf((at / 40) * whole)), 1.25, 5);
    mould.within(placed(spun((step / ballSteps) * whole), spun(0.42, 1), spun(-0.3, 0)), () => {
        seam((turn) => [Math.cos(turn) * 23, Math.sin(turn) * 23, 0]);
        seam((turn) => [0, Math.cos(turn) * 23, Math.sin(turn) * 23]);
        for (const side of [-1, 1]) seam((turn) => {
            const x = side * (11 + 6 * Math.cos(turn * 2));
            const out = Math.sqrt(23 * 23 - x * x);
            return [x, Math.cos(turn) * out, Math.sin(turn) * out];
        });
    });
});

export const drawToyBall = (context: Paint, x: number, y: number, turn: number, golden: boolean): boolean => {
    const step = Math.round((turn / whole) * ballSteps);
    return showToy(context, ball(((step % ballSteps) + ballSteps) % ballSteps, golden), x, y, { turn: turn - (step / ballSteps) * whole, others: () => every(ballSteps * 2, (other) => ball(other % ballSteps, other >= ballSteps)) });
};
export const drawToyBoard = (context: Paint, x: number, ring: number): boolean => showToy(context, board, x, ring);
export const drawToyNet = (context: Paint, x: number, ring: number, age: number): boolean => {
    const step = Math.round((1 - Math.exp(-Math.max(0, age) / 350)) * netSteps);
    return showToy(context, net(step), x, ring, { others: () => every(netSteps + 1, net) }) && showToy(context, rim, x, ring);
};

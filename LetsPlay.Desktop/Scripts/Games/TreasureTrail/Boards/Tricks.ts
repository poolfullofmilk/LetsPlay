import { drawRainbow, rainbowBands, rainbowEnd } from "../../Toy/CloudCastleLife.ts";
import { drawFerry } from "../../Toy/CoveLife.ts";
import { drawBrokenIce } from "../../Toy/FrostPeakLife.ts";
import { drawMonorail } from "../../Toy/NeonHarborLife.ts";
import { drawTide } from "../../Toy/LavaLagoonLife.ts";
import { drawTempleDoor } from "../../Toy/LostTempleLife.ts";
import type { Point } from "../../Contract.ts";
import { countText, drawGlow, ease, strokes } from "../../Theme.ts";
import { block, disc, glint, line, shape, shade } from "../../Scenery.ts";
import type { Paint, Spot } from "../../Scenery.ts";
import { drawBurst } from "../../Toon.ts";

export interface TrickState {
    round: number;
    wear: number;
}

export interface Rider extends Point {
    back: boolean;
    by: number;
    past: number;
}

interface Scene {
    trails: { points: Point[]; shut: number }[];
    state: TrickState;
    before: TrickState;
    share: number;
    rider: Rider | null;
    quiet: number;
}

export interface Trick {
    title: string;
    trails: [from: string, to: string][];
    sinks?: boolean;
    sweeps?: (points: readonly Point[], shut: number) => number;
    shut?: (state: TrickState, trail: number) => boolean;
    wears?: boolean;
    glows?: boolean;
    rested?: (wear: number) => number;
    ride?: { from: string; to: string; stars: number; rise: number; open: (state: TrickState, back: boolean) => boolean };
    about: (state: TrickState) => { text: string; about: string | string[]; bad?: boolean };
    paint: (context: Paint, scene: Scene, now: number) => void;
}

const inner = (points: readonly Point[]): Spot[] => points.slice(1, -1).map(({ x, y }) => [x, y]);

const flood = (context: Paint, points: readonly Point[], share: number, rim: string, fill: string, wide: number) => {
    if (share <= 0) return;
    const over = inner(points);
    for (const [colour, width] of [[rim, wide], [fill, wide - 12]] as const) line(context, colour, width * share, over.length > 1 ? over : [over[0], [over[0][0] + 1, over[0][1]]]);
};

export const boat = (context: Paint, x: number, y: number, now: number): void => {
    const rock = Math.sin(now / 700) * 2;
    disc(context, "rgba(255, 255, 255, 0.35)", x, y + 20, 62, 17);
    shape(context, "#7a4a2b", [[x - 58, y - 2 + rock], [x - 40, y + 24], [x + 40, y + 24], [x + 58, y - 2 + rock]], 12);
    shape(context, "#a86a3d", [[x - 58, y - 3 + rock], [x - 52, y + 7], [x + 52, y + 7], [x + 58, y - 3 + rock]], 6);
    line(context, "#7a4a2b", 5, [[x - 30, y], [x - 30, y - 74 + rock]]);
    shape(context, "#fff3d6", [[x - 26, y - 70 + rock], [x + 22, y - 22], [x - 26, y - 14]], 10);
    shape(context, "#e5484d", [[x - 30, y - 88 + rock], [x - 52, y - 81 + rock], [x - 30, y - 73 + rock]], 4);
};

const berths: [Spot, Spot] = [[728, 268], [1212, 286]];
const sailed = 2;

export const ferry: Trick = {
    title: "Ferry",
    trails: [],
    ride: { from: "chapel", to: "cay", stars: 0, rise: 8, open: ({ round }, back) => round % sailed === Number(!back) },
    about: ({ round }) => ({ text: round % sailed ? "Ferry at the Town" : "Ferry at the Island", about: [`It takes you from ${round % sailed ? "the chapel to the far islands" : "the far islands to the chapel"} in 1 step`, "It sails across every round"] }),
    paint: (context, { state, before, share, rider }, now) => {
        const [from, to] = [before, state].map(({ round }) => berths[Number(round % sailed === 0)]);
        const [x, y] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share - Math.sin(Math.PI * share) * Math.abs(to[0] - from[0]) * 0.18];
        const [atX, atY] = rider ? [x + (rider.x - x) * rider.by, y + (rider.y + 10 - y) * rider.by] : [x, y];
        if (drawFerry(context, atX, atY, now)) return;
        context.setLineDash([2, 18]);
        line(context, "rgba(255, 255, 255, 0.4)", 5, [berths[0], [970, 190], berths[1]]);
        context.setLineDash([]);
        for (const [[berthX, berthY], pier] of [[berths[0], 655], [berths[1], 1290]] as const) line(context, "#a67c52", 16, [[pier, berthY + 6], [berthX + Math.sign(pier - berthX) * 46, berthY + 6]], "butt");
        boat(context, atX, atY, now);
    },
};

const iceHolds = 3;

export const crackingIce: Trick = {
    title: "Frozen Lake",
    trails: [["sawmill", "pass"]],
    sinks: true,
    wears: true,
    rested: (wear) => (wear === iceHolds ? wear + 1 : wear > iceHolds ? 0 : wear),
    shut: ({ wear }) => wear >= iceHolds,
    about: ({ wear }) => ({ text: wear >= iceHolds ? "Lake Ice is Broken" : `Lake Ice Holds ${countText(iceHolds - wear, "Crossing")}`, about: [`It breaks after ${iceHolds} crossings`, "It freezes over again after the next round"], bad: wear >= iceHolds - 1 }),
    paint: (context, { trails: [{ points, shut }], state: { wear } }, now) => {
        if (drawBrokenIce(context, wear, shut, now)) return;
        for (const [index, [x, y]] of inner(points).entries()) {
            if (wear >= iceHolds) break;
            for (let crack = 0; crack < wear * 3; crack++) {
                const angle = crack * 2.1 + index * 1.3;
                const at = (reach: number, bend: number): Spot => [x + Math.cos(angle + bend) * reach, y + Math.sin(angle + bend) * reach * 0.8];
                line(context, "#16364d", 4, [at(30, 0), at(44, 0.16), at(62, -0.1)]);
                line(context, "#dff4ff", 1.5, [at(30, 0.04), at(44, 0.2), at(60, -0.06)]);
            }
        }
        flood(context, points, shut, "#d5eefb", "#123a57", 92);
        if (shut > 0) for (const [index, [x, y]] of inner(points).entries()) for (let floe = 0; floe < 4; floe++) {
            const [angle, wide] = [floe * 1.7 + index * 2.3, (10 + ((floe * 5 + index * 3) % 9)) * shut];
            const at = (turn: number, reach: number): Spot => [x + Math.cos(angle) * 27 + Math.cos(angle + turn) * reach, y + Math.sin(angle) * 22 + Math.sin(angle + turn) * reach * 0.7];
            shape(context, "#e8f6fd", [at(0, wide), at(1.4, wide * 0.8), at(3.1, wide), at(4.6, wide * 0.7)], 5);
        }
    },
};

const door = (context: Paint, from: Point, to: Point, shut: number) => {
    const [x, y] = [from.x + (to.x - from.x) * 0.5, from.y + (to.y - from.y) * 0.5];
    if (drawTempleDoor(context, x, y, shut)) return;
    shade(context, x, y + 13, 34, 10);
    block(context, "#6b5f45", x - 31, y + 4, 62, 13, 6);
    const high = 50 * shut;
    if (high < 3) return;
    block(context, "#a8986c", x - 26, y + 12 - high, 52, high, 8);
    block(context, "#c9b988", x - 26, y + 12 - high, 52, Math.min(high, 10), 5);
    if (shut < 0.7) return;
    for (const side of [-1, 1]) disc(context, "#4d442f", x + side * 10, y - 14, 5, 4);
    block(context, "#4d442f", x - 11, y - 3, 22, 5, 2);
};

export const templeDoors: Trick = {
    title: "Temple Doors",
    trails: [["arch", "hall"], ["colonnade", "hall"]],
    wears: true,
    shut: ({ wear }, trail) => wear % 2 === trail,
    about: () => ({ text: "One Temple Door is Open", about: ["Two roads lead to the temple hall", "The one you walk shuts and the other opens"] }),
    paint: (context, { trails }) => {
        for (const { points, shut } of trails) {
            door(context, points[0], points[1], shut);
            door(context, points.at(-1)!, points.at(-2)!, shut);
        }
    },
};

const lavaEvery = 3;
const lavaRises = ({ round }: TrickState) => round > 1 && round % lavaEvery === 1;

export const sinkingStones: Trick = {
    title: "Stepping Stones",
    trails: [["totem", "cinder"], ["cinder", "vent"]],
    sinks: true,
    shut: lavaRises,
    about: (state) => {
        const soon = lavaRises({ ...state, round: state.round + 1 });
        return { text: lavaRises(state) ? "The Stones Are Sunk" : soon ? "The Stones Sink Next" : "The Stones Are Up", about: `Every ${lavaEvery} rounds the lava covers the stepping stones`, bad: soon || lavaRises(state) };
    },
    paint: (context, { trails }, now) => {
        for (const [trail, { points, shut }] of trails.entries()) {
            if (!drawTide(context, trail, shut)) flood(context, points, shut, "#e87722", "#dd661c", 88);
            if (shut > 0) inner(points).forEach(([x, y], index) => drawBurst(context, x, y, 46, "#ffd27a", (now / 1500 + index * 0.4) % 1, 7));
        }
    },
};

const bandWide = 13;
const rainbowEvery = 2;
const faded = ({ round }: TrickState) => round % rainbowEvery === 0;

export const rainbow: Trick = {
    title: "Rainbow",
    trails: [["bluff", "terrace"]],
    sinks: true,
    sweeps: rainbowEnd,
    glows: true,
    shut: faded,
    about: (state) => ({ text: faded(state) ? "The Rainbow is Gone" : "The Rainbow is Up", about: ["It takes you from the windmill to the castle or back", "It is there every second round"], bad: faded(state) }),
    paint: (context, { trails: [{ points, shut }] }, now) => {
        const isToy = drawRainbow(context, points, shut);
        const way = points.map(({ x, y }, index): [Spot, Spot] => {
            const [before, after] = [points[Math.max(0, index - 1)], points[Math.min(points.length - 1, index + 1)]];
            const length = Math.hypot(after.x - before.x, after.y - before.y);
            return [[x, y], [(after.y - before.y) / length, (before.x - after.x) / length]];
        });
        const long = 160 * points.length;
        context.lineDashOffset = 0;
        context.setLineDash([long * (1 - shut), long]);
        if (shut < 1 && !isToy) rainbowBands.forEach((colour, band) => {
            const off = ((rainbowBands.length - 1) / 2 - band) * bandWide;
            line(context, colour, bandWide + 1, way.map(([[x, y], [upX, upY]]): Spot => [x + upX * off, y + upY * off]), "butt");
        });
        context.setLineDash([]);
        for (let spark = 0; spark < (way.length - 1) * 2; spark++) {
            const [[[fromX, fromY], [upX, upY]], [[toX, toY]]] = way.slice(spark >> 1);
            const [along, off] = [0.36 + ((spark * 0.17) % 0.28), ((spark * 29) % 66) - 33];
            glint(context, "#ffffff", fromX + (toX - fromX) * along + upX * off, fromY + (toY - fromY) * along + upY * off, 11 * (1 - shut) * Math.max(0, Math.sin(now / 620 + spark * 2.3)) ** 4);
        }
        if (!isToy) for (const [[x, y], [upX, upY]] of [way[0], way.at(-1)!]) for (const [tone, down] of [["#c4dcec", 5], ["#ffffff", 0]] as const) for (const [aside, along, reach] of [[-60, 6, 13], [60, 6, 13], [-42, -8, 19], [42, -8, 19], [-34, 12, 21], [34, 12, 21]]) disc(context, tone, x + upX * aside - upY * along, y + upY * aside + upX * along + down, reach * (1 - shut), reach * 0.86 * (1 - shut));
    },
};

const rail = 112;
const stations: [Spot, Spot] = [[735, 165], [1650, 170]];

export const monorailLine: Trick = {
    title: "Monorail",
    trails: [],
    ride: { from: "arcade", to: "hill", stars: 2, rise: 68, open: () => true },
    about: () => ({ text: "Monorail for 2 Stars", about: "It takes you from the arcade to the hill or back in 1 step for 2 stars" }),
    paint: (context, { rider, quiet }, now) => {
        if (drawMonorail(context, rider, quiet, now)) return;
        for (const [x] of stations) {
            for (const side of [-34, 26]) block(context, "#3d3d66", x + side, rail + 4, 8, 34, 3);
            block(context, "#ff6fb5", x - 48, rail - 46, 96, 12, 6);
            drawGlow(context, x, rail - 40, 60, "#ff6fb5");
        }
        if (!rider) return;
        const way = rider.back ? -1 : 1;
        const at = rider.x + way * rider.past * 420;
        context.save();
        context.globalAlpha *= rider.by;
        for (const car of [-1, 0, 1]) {
            block(context, "#f4f5ff", at + car * 62 - 29, rail - 34, 58, 32, 10);
            block(context, "#ff6fb5", at + car * 62 - 29, rail - 9, 58, 6, 3);
            if (car) for (const pane of [-19, -4, 11]) block(context, "#ffdf9a", at + car * 62 + pane, rail - 27, 10, 12, 4);
        }
        for (let spark = 0; spark < 6; spark++) disc(context, "#ffdf9a", at - way * (100 + spark * 14), rail + 2 + Math.sin(now / 40 + spark) * 4, strokes.thin * ease(1 - spark / 6));
        context.restore();
    },
};

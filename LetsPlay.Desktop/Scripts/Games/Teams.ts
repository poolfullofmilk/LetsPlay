import type { BySlot, Random } from "./Contract.ts";
import { shuffle } from "./Random.ts";
import { boardWidth, colours, drawBoxes, drawText, noticeLog, pillHeight, radii, sizes, textWidth } from "./Theme.ts";

export type Team = 0 | 1;
export const both = [0, 1] as const;
export type Teams = [blue: number[], amber: number[]];

export interface TeamGame {
    random: Random;
    slots: number[];
    away?: Set<number>;
    teams: Teams;
    outnumbered: BySlot;
    together: { [pair: string]: number | undefined };
}

export const squads = [
    { name: "Blue", colour: colours.accent, tint: colours.tonal },
    { name: "Amber", colour: colours.warning, tint: colours.warningTonal },
];

export const drawTeamBanner = (context: CanvasRenderingContext2D, text: string, team: Team | null, top: number, share: number): void => {
    if (share <= 0) return;
    const width = textWidth(context, text, sizes.title, 700) + pillHeight;
    context.globalAlpha = Math.min(1, share);
    const box = { x: (boardWidth - width) / 2, y: top, width, height: pillHeight, radius: radii.pill, tint: team === null ? null : squads[team].tint };
    noticeLog.lit.push({ ...box, share: context.globalAlpha });
    drawBoxes(context, [box], { fill: colours.popover });
    drawText(context, text, boardWidth / 2, top + pillHeight / 2, { size: sizes.title, weight: 700, align: "center" });
    context.globalAlpha = 1;
};

const pairOf = (one: number, other: number) => `${Math.min(one, other)}:${Math.max(one, other)}`;

export const drawTeams = (game: TeamGame): void => {
    const present = shuffle(game.random, game.slots.filter((slot) => !game.away?.has(slot)));
    const few = Math.floor(present.length / 2);
    const odd = present.length % 2;
    let best: number[] = [];
    let least = Infinity;
    for (let chosen = 0; chosen < 2 ** present.length; chosen++) {
        const small = present.filter((_, place) => chosen & (1 << place));
        if (small.length !== few) continue;
        const large = present.filter((slot) => !small.includes(slot));
        const pairs = [small, large].flatMap((team) => team.flatMap((one, place) => team.slice(place + 1).map((other) => pairOf(one, other))));
        const cost = pairs.reduce((sum, pair) => sum + (game.together[pair] ?? 0) ** 2, 0) + odd * small.reduce((sum, slot) => sum + (game.outnumbered[slot] ?? 0) * 100, 0);
        if (cost >= least) continue;
        least = cost;
        best = small;
    }
    const rest = present.filter((slot) => !best.includes(slot));
    for (const team of [best, rest]) for (const [place, one] of team.entries()) for (const other of team.slice(place + 1)) game.together[pairOf(one, other)] = (game.together[pairOf(one, other)] ?? 0) + 1;
    if (odd) for (const slot of best) game.outnumbered[slot] = (game.outnumbered[slot] ?? 0) + 1;
    game.teams = game.random() < 0.5 ? [best, rest] : [rest, best];
};

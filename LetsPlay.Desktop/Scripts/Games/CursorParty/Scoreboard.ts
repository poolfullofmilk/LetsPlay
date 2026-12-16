// Scoreboard, Votes And Rounds, Over Every Phase
import type { DrawPage } from "../Contract.ts";
import { drawIcon } from "../Icons.ts";
import { drawMarkers } from "../Players.ts";
import { alphas, boardWidth, colours, depths, drawBoxes, drawText, ease, edge, fadeFor, fitText, gap, hudHeight, markers, padding, radii, scoresAt, shownFor, sizes, textWidth } from "../Theme.ts";
import { ordinal } from "./Awards.ts";
import type { CursorPartyPlayer, CursorPartyView } from "./CursorParty.ts";
import { drawItem } from "./TreasureItems.ts";
import { cardHeight, heartsMost, heartsOf } from "./TreasureTurn.ts";

const rowHeight = 60;
const inside = 32;
const barHeight = 5;

// A Cell A Round Along The Top, This One Brightest
export const drawRounds = (context: CanvasRenderingContext2D, view: CursorPartyView): void => {
    const space = view.total > 24 ? 2 : 5;
    const width = (boardWidth - space * (view.total - 1)) / view.total;
    for (let round = 0; round < view.total; round++) {
        context.fillStyle = round < view.played.length ? colours.accent : round === view.number - 1 ? colours.text : colours.lineStrong;
        context.fillRect(round * (width + space), 0, width, barHeight);
    }
};

// Rows Best First, Tied Ranks Sharing A Place
const drawTable = (context: CanvasRenderingContext2D, view: CursorPartyView, ranked: readonly CursorPartyPlayer[], rankOf: (player: CursorPartyPlayer) => number, you: number | undefined, strength: number) => {
    const { treasure } = view;
    const columns = treasure ? ["Treasures", "Hearts", "Items", "Stars", "Wins"] : ["Stars", "Wins"];
    const wide = 150;
    const width = inside * 2 + 440 + columns.length * wide;
    const height = inside * 2 + 92 + ranked.length * rowHeight;
    const left = boardWidth - edge - width;
    const top = hudHeight + gap / 2;
    context.save();
    context.globalAlpha = strength;
    drawBoxes(context, [{ x: left, y: top, width, height, radius: radii.panel }], { fill: "#1e1e1e", depth: depths.panel });
    drawText(context, "Scoreboard", left + inside, top + inside + 16, { size: sizes.title, weight: 700 });
    drawText(context, `Game ${view.number} of ${view.total}`, left + width - inside, top + inside + 16, { size: sizes.label, colour: colours.textSoft, align: "right" });
    const middleOf = (column: number) => left + width - inside - (columns.length - column - 0.5) * wide;
    columns.forEach((title, column) => drawText(context, title, middleOf(column), top + inside + 64, { size: sizes.label, colour: colours.textFaint, align: "center" }));
    ranked.forEach((player, row) => {
        const y = top + inside + 92 + row * rowHeight + rowHeight / 2;
        if (player.slot === you) drawBoxes(context, [{ x: left + gap, y: y - rowHeight / 2 + 3, width: width - gap * 2, height: rowHeight - 6, radius: radii.inner }], { fill: colours.tonal, depth: null });
        const place = 1 + ranked.filter((other) => rankOf(other) > rankOf(player)).length;
        drawText(context, ordinal(place), left + inside, y, { size: sizes.body, weight: 700, colour: place === 1 ? colours.warning : colours.textSoft });
        drawMarkers(context, [{ slot: player.slot, x: left + inside + 90, y, size: markers.card }]);
        drawText(context, `${fitText(context, player.name, player.away ? 200 : 290, sizes.body, 700)}${player.away ? ", Away" : ""}`, left + inside + 120, y, { size: sizes.body, weight: 700 });
        const number = (column: number, value: number) => drawText(context, String(value), middleOf(column), y, { size: sizes.body, weight: 700, align: "center" });
        const wins = view.wins[player.slot] ?? 0;
        if (!treasure) {
            number(0, player.score);
            return number(1, wins);
        }
        number(0, treasure.held[player.slot] ?? 0);
        const hearts = heartsOf(treasure, player.slot);
        for (let heart = 0; heart < heartsMost; heart++) drawIcon(context, "heart", middleOf(1) + (heart - (heartsMost - 1) / 2) * 24, y, 11, heart < hearts ? colours.danger : colours.lineStrong);
        (treasure.bags[player.slot] ?? []).forEach((item, index, bag) => drawItem(context, item, middleOf(2) + (index - (bag.length - 1) / 2) * 42, y, 17));
        number(3, player.score);
        number(4, wins);
    });
    context.restore();
};

// The Scoreboard, Open While Hovered Or Tab Is Held
export const drawScoreboard = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, rankOf: (player: CursorPartyPlayer) => number): void => {
    const you = page.you ?? page.slot;
    const { x, y, reach } = scoresAt;
    // In A Mini Game Only Tab Opens It
    const busy = view.phase === "play" || view.phase === "warmUp" || view.phase === "ready";
    const over = !busy && page.pointer !== undefined && Math.abs(page.pointer.x - x) <= reach * 2 && page.pointer.y <= hudHeight;
    const open = Boolean(page.scores) || over;
    drawIcon(context, "scores", x - 22, y, 17, open ? colours.accent : colours.text);
    drawBoxes(context, [{ x: x, y: y - 15, width: 50, height: 30, radius: radii.small }], { fill: colours.lineStrong, depth: null });
    drawText(context, "Tab", x + 25, y + 1, { size: 20, weight: 700, colour: open ? colours.accent : colours.textSoft, align: "center" });
    const age = shownFor("scoreboard", open ? 1 : null, page.now);
    scoresAt.open = open;
    if (!open) return;
    const ranked = view.players.filter((player) => !player.gone && !player.watching).sort((one, other) => rankOf(other) - rankOf(one) || one.slot - other.slot);
    drawTable(context, view, ranked, rankOf, you, ease((age + 16) / fadeFor));
};

// Who Wants To Pause Or End, Below The Cards
export const drawVotes = (context: CanvasRenderingContext2D, view: CursorPartyView): void => {
    const here = view.voters;
    const lines = [
        view.ending ? "The game ends after this round" : view.votes.end.length ? `End Game, ${view.votes.end.length} of ${here} agree` : null,
        view.pausing && view.phase !== "paused" ? "The game pauses after this round" : view.votes.pause.length && view.phase !== "paused" ? `Pause, ${view.votes.pause.length} of ${here} agree` : null,
    ].filter((line) => line !== null);
    lines.forEach((line, place) => {
        const width = textWidth(context, line, sizes.label, 700) + padding * 2;
        const box = { x: boardWidth - edge - width, y: hudHeight + cardHeight + gap * 2 + place * 52, width, height: 44, radius: radii.pill, tint: colours.tonal };
        context.globalAlpha = alphas.others;
        drawBoxes(context, [box], { fill: colours.popover });
        context.globalAlpha = 1;
        drawText(context, line, box.x + padding, box.y + 23, { size: sizes.label, weight: 700, colour: colours.accent });
    });
};

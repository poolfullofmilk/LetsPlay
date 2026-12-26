import type { DrawPage, Point, ScorePill } from "../Contract.ts";
import { drawIcon } from "../Icons.ts";
import { drawMarkers } from "../Players.ts";
import { alphas, boardWidth, colours, depths, drawBoxes, drawSlab, drawText, ease, edge, fadeFor, fitText, gap, hudHeight, markers, padding, pointerSize, radii, scoresAt, shownFor, sizes, slabs, textWidth, tileGap, noticeLog, tagHeight, pillHeight } from "../Theme.ts";
import { ordinal } from "./Awards.ts";
import type { Tip } from "./Tip.ts";
import { drawTip } from "./Tip.ts";
import type { CursorPartyPlayer, CursorPartyView } from "./CursorParty.ts";
import { drawItem, itemTexts } from "../TreasureTrail/Items.ts";
import { cardHeight, heartsMost, heartsOf } from "../TreasureTrail/Turn.ts";

export type News = { slot: number; kind: "left" | "lost" | "back" | "joined"; at: number };

export const statusOf = (player: CursorPartyPlayer): string | undefined => (player.gone ? "Left" : player.lost ? "Offline" : player.away ? "Away" : player.watching ? "Watching" : undefined);

export const rankedBy = (players: readonly CursorPartyPlayer[], rankOf: (player: CursorPartyPlayer) => number): CursorPartyPlayer[] => [...players].sort((one, other) => Number(one.gone) - Number(other.gone) || rankOf(other) - rankOf(one) || one.slot - other.slot);

export const scoresOf = (players: readonly CursorPartyPlayer[], valueOf: (player: CursorPartyPlayer) => string, active?: number | null): ScorePill[] => players.map((player) => ({ slot: player.slot, name: player.name, value: valueOf(player), note: statusOf(player), active: player.slot === active }));

export const newsFor = 3500;
const newsTexts: { [kind in News["kind"]]: { text: string; tint: string } } = {
    left: { text: "left the party", tint: colours.dangerTonal },
    lost: { text: "lost connection", tint: colours.warningTonal },
    back: { text: "is back", tint: colours.goodTonal },
    joined: { text: "joined the party", tint: colours.goodTonal },
};

export const drawNews = (context: CanvasRenderingContext2D, view: CursorPartyView, you: number | undefined, now: number): void => {
    const top = Math.max(noticeLog.bottom + tileGap, hudHeight + gap + (view.phase === "board" ? cardHeight + gap : 0));
    view.news
        .filter(({ slot }) => slot !== you)
        .forEach(({ slot, kind, at }, place) => {
            const { text, tint } = newsTexts[kind];
            const said = `${fitText(context, view.players.find((player) => player.slot === slot)?.name ?? "", 360, sizes.body, 700)} ${text}`;
            const width = padding * 2 + markers.card * 2 + gap + textWidth(context, said, sizes.body, 700);
            const box = { x: (boardWidth - width) / 2, y: top + place * (pillHeight + tileGap), width, height: pillHeight, radius: radii.pill, tint };
            context.globalAlpha = ease(Math.min(now - at, newsFor - now + at) / fadeFor);
            drawBoxes(context, [box], { fill: colours.popover });
            drawMarkers(context, [{ slot, x: box.x + padding + markers.card, y: box.y + pillHeight / 2, size: markers.card }]);
            drawText(context, said, box.x + padding + markers.card * 2 + gap, box.y + pillHeight / 2, { size: sizes.body, weight: 700 });
            context.globalAlpha = 1;
        });
};

const rowHeight = 60;
const inside = gap * 2;
const headHeight = 92;
const rowInside = 3;

const itemApart = 42;

const abouts: { [column: string]: string | string[] } = {
    Treasures: "The most treasures wins",
    Hearts: "At 0 hearts you drop a treasure",
    Items: "Hover an item to see what it does",
    Wins: "Mini games won so far",
};
const starsAbout = (trail: boolean) => (trail ? ["Buy items with them in the shop", "The most stars wins a tie"] : "The most stars wins");

const drawTable = (context: CanvasRenderingContext2D, view: CursorPartyView, ranked: readonly CursorPartyPlayer[], rankOf: (player: CursorPartyPlayer) => number, you: number | undefined, strength: number, spot: Point | null): Tip | null => {
    const { treasure } = view;
    const columns = treasure ? ["Treasures", "Hearts", "Items", "Stars", "Wins"] : ["Stars", "Wins"];
    const wide = 150;
    const width = inside * 2 + 440 + columns.length * wide;
    const height = inside * 2 + headHeight + ranked.length * rowHeight;
    const left = boardWidth - edge - width;
    const top = hudHeight + gap;
    context.save();
    context.globalAlpha = strength;
    const box = { x: left, y: top, width, height, radius: radii.panel };
    if (view.phase === "board") drawSlab(context, box, slabs.plain, { depth: depths.panel });
    else drawBoxes(context, [box], { fill: colours.popover, depth: depths.panel });
    drawText(context, "Scoreboard", left + inside, top + inside + gap, { size: sizes.title, weight: 700 });
    drawText(context, `Game ${view.number} of ${view.total}`, left + width - inside, top + inside + gap, { size: sizes.label, colour: colours.textSoft, align: "right" });
    const middleOf = (column: number) => left + width - inside - (columns.length - column - 0.5) * wide;
    columns.forEach((title, column) => drawText(context, title, middleOf(column), top + inside + 64, { size: sizes.label, colour: colours.textFaint, align: "center" }));
    let tip: Tip | null = null;
    const over = spot ? columns.findIndex((_, column) => Math.abs(spot.x - middleOf(column)) < wide / 2) : -1;
    if (spot && over >= 0 && spot.y >= top && spot.y <= top + height) tip = { key: columns[over], title: columns[over], text: columns[over] === "Stars" ? starsAbout(Boolean(treasure)) : abouts[columns[over]], x: middleOf(over), y: top + inside + 48 };
    ranked.forEach((player, row) => {
        const y = top + inside + headHeight + row * rowHeight + rowHeight / 2;
        const bar = { x: left + gap, y: y - rowHeight / 2 + rowInside, width: width - gap * 2, height: rowHeight - rowInside * 2, radius: radii.inner };
        if (player.slot === you) drawBoxes(context, [bar], { fill: colours.tonal, depth: null });
        const place = 1 + ranked.filter((other) => !other.gone && rankOf(other) > rankOf(player)).length;
        const status = statusOf(player);
        const here = spot !== null && spot.x >= left && spot.x <= left + width && Math.abs(spot.y - y) <= rowHeight / 2;
        if (here) drawBoxes(context, [bar], { fill: colours.hover, depth: null });
        if (here && over < 0) {
            const ahead = ranked.filter((other) => !other.gone && rankOf(other) > rankOf(player)).at(-1);
            tip = { key: `player ${player.slot}`, title: player.name, text: ahead ? [`${ordinal(place)} of ${ranked.length}`, `Right behind ${ahead.name}`] : "In the lead", x: left + inside + 200, y: y - rowHeight / 2 };
        }
        if (status) context.globalAlpha = strength * alphas.soft;
        drawText(context, player.gone ? "" : ordinal(place), left + inside, y, { size: sizes.body, weight: 700, colour: place === 1 ? colours.text : colours.textSoft });
        drawMarkers(context, [{ slot: player.slot, x: left + inside + 90, y, size: markers.card }]);
        drawText(context, `${fitText(context, player.name, status ? 170 : 290, sizes.body, 700)}${status ? ` · ${status}` : ""}`, left + inside + 120, y, { size: sizes.body, weight: 700 });
        const number = (column: number, value: number) => drawText(context, String(value), middleOf(column), y, { size: sizes.body, weight: 700, align: "center" });
        const wins = view.wins[player.slot] ?? 0;
        if (!treasure) {
            number(0, player.score);
            number(1, wins);
            context.globalAlpha = strength;
            return;
        }
        number(0, treasure.held[player.slot] ?? 0);
        const hearts = heartsOf(treasure, player.slot);
        for (let heart = 0; heart < heartsMost; heart++) drawIcon(context, "heart", middleOf(1) + (heart - (heartsMost - 1) / 2) * 24, y, 11, heart < hearts ? colours.danger : colours.lineStrong);
        (treasure.bags[player.slot] ?? []).forEach((item, index, bag) => {
            const x = middleOf(2) + (index - (bag.length - 1) / 2) * itemApart;
            drawItem(context, item, x, y, 17);
            if (here && Math.abs(spot.x - x) <= itemApart / 2) tip = { key: `${player.slot} ${index} ${item}`, title: itemTexts[item].title, text: itemTexts[item].about, x, y: y - rowHeight / 2 };
        });
        number(3, player.score);
        number(4, wins);
        context.globalAlpha = strength;
    });
    context.restore();
    return tip;
};

export const drawScoreboard = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, rankOf: (player: CursorPartyPlayer) => number): void => {
    const you = page.you ?? page.slot;
    const { y, reach } = scoresAt;
    const x = view.phase === "board" ? scoresAt.trail : scoresAt.x;
    const busy = view.phase === "play" || view.phase === "warmUp" || view.phase === "ready";
    const over = !busy && page.pointer !== undefined && Math.abs(page.pointer.x - x) <= reach * 2 && page.pointer.y <= hudHeight;
    const open = Boolean(page.scores) || over;
    drawIcon(context, "scores", x - 22, y, 17, open ? colours.accent : colours.text);
    drawBoxes(context, [{ x, y: y - 15, width: 50, height: 30, radius: radii.small }], { fill: colours.lineStrong, depth: null });
    drawText(context, "Tab", x + 25, y, { size: sizes.label, weight: 700, colour: open ? colours.text : colours.textSoft, align: "center" });
    const age = shownFor("scoreboard", open ? 1 : null, page.now);
    if (!open) return;
    drawTip(context, drawTable(context, view, rankedBy(view.players, rankOf), rankOf, you, ease((age + 16) / fadeFor), page.scores ?? null), page.now);
    if (page.scores && you !== undefined) drawMarkers(context, [{ slot: you, ...page.scores, size: pointerSize }]);
};

export const drawVotes = (context: CanvasRenderingContext2D, view: CursorPartyView): void => {
    const lines = [
        view.ending ? "The game ends after this round" : view.votes.end.length ? `End Game · ${view.votes.end.length} of ${view.voters}` : null,
        view.pausing && view.phase !== "paused" ? "The game pauses after this round" : view.votes.pause.length && view.phase !== "paused" ? `Pause · ${view.votes.pause.length} of ${view.voters}` : null,
    ].filter((line) => line !== null);
    lines.forEach((line, place) => {
        const width = textWidth(context, line, sizes.label, 700) + padding * 2;
        const box = { x: boardWidth - edge - width, y: hudHeight + cardHeight + gap * 2 + place * (tagHeight + tileGap), width, height: tagHeight, radius: radii.pill, tint: colours.tonal };
        context.globalAlpha = alphas.others;
        drawBoxes(context, [box], { fill: colours.popover });
        context.globalAlpha = 1;
        drawText(context, line, box.x + padding, box.y + tagHeight / 2, { size: sizes.label, weight: 700 });
    });
};

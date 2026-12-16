import type { AwardEntry, Random } from "../Contract.ts";
import { drawMarkers } from "../Players.ts";
import { pick, shuffle } from "../Random.ts";
import { boardHeight, boardWidth, colours, countText, drawBoxes, drawText, durationText, ease, edge, fadeFor, fitText, gap, hudHeight, pillHeight, radii, sizes, textWidth } from "../Theme.ts";
import type { CursorPartyAward, CursorPartyView } from "./CursorParty.ts";

export interface Played {
    game: string;
    rows: { slot: number; place: number; gained: number }[];
}

interface Contender {
    slot: number;
    name: string;
    score: number;
    rank?: number;
}

export const floor = boardHeight - (hudHeight - pillHeight) / 2 - pillHeight - gap;

const middle = (hudHeight + floor + gap) / 2;
const awardsPerColumn = 6;

export const awardsShown = 6;
export const awardsShownLong = 8;
const awardsShownMarathon = 12;
export const awardsShownFor = (games: number): number => (games > 16 ? awardsShownMarathon : games > 8 ? awardsShownLong : awardsShown);
export const awardFirst = 1000;
export const awardEvery = 1200;
export const awardsFor = (shown: number): number => 4000 + shown * awardEvery;

const tickFor = 1000 / 60;

export const ordinal = (place: number): string => (place === 1 ? "1st" : place === 2 ? "2nd" : place === 3 ? "3rd" : `${place}th`);

export const winnerOf = <Entry extends AwardEntry>(random: Random, lowest: boolean, entries: Entry[]): Entry | null =>
    shuffle(random, entries).reduce<Entry | null>((best, entry) => {
        if (!best) return entry;
        const better = lowest ? entry.value < best.value : entry.value > best.value;
        return better || (entry.value === best.value && (entry.weight ?? 0) > (best.weight ?? 0)) ? entry : best;
    }, null);

const placesBy = (scores: readonly { slot: number; score: number }[]) => new Map(scores.map((entry) => [entry.slot, 1 + scores.filter((other) => other.score > entry.score).length]));

export const partyAwards = (random: Random, history: readonly Played[], players: readonly Contender[], awayTicks: { [slot: number]: number | undefined }): CursorPartyAward[] => {
    const placesOf = (slot: number) => history.flatMap((played) => played.rows.filter((row) => row.slot === slot).map((row) => row.place));
    const firstHalf = history.slice(0, Math.floor(history.length / 2));
    const halfway = placesBy(players.filter((player) => firstHalf.some((played) => played.rows.some((row) => row.slot === player.slot))).map((player) => ({ slot: player.slot, score: firstHalf.reduce((sum, played) => sum + (played.rows.find((row) => row.slot === player.slot)?.gained ?? 0), 0) })));
    const rankOf = (player: Contender) => player.rank ?? player.score;
    const final = placesBy(players.map((player) => ({ slot: player.slot, score: rankOf(player) })));
    const ranked = [...players].sort((first, second) => rankOf(second) - rankOf(first));
    const runOf = (slot: number) => {
        let run = 0;
        let longest = 0;
        for (const played of history) {
            run = played.rows.some((row) => row.slot === slot && row.place === 1) ? run + 1 : 0;
            longest = Math.max(longest, run);
        }
        return longest;
    };
    const entriesOf = (valueOf: (player: Contender) => Omit<AwardEntry, "slot"> | null): AwardEntry[] =>
        players.flatMap((player) => {
            const entry = valueOf(player);
            return entry ? [{ slot: player.slot, ...entry }] : [];
        });
    const awards: { title: string; lines: string[]; lowest: boolean; entries: AwardEntry[] }[] = [
        {
            title: "Rollercoaster",
            lines: ["First in one game and last in the next", "Up and down and up again"],
            lowest: false,
            entries: entriesOf((player) => {
                const places = placesOf(player.slot);
                if (places.length < 3) return null;
                const [best, worst] = [Math.min(...places), Math.max(...places)];
                return worst - best >= 2 ? { value: worst - best, weight: places.length, text: `${ordinal(best)} to ${ordinal(worst)}` } : null;
            }),
        },
        {
            title: "Steady",
            lines: ["The same place every time", "You always knew where to find them"],
            lowest: true,
            entries: entriesOf((player) => {
                const places = placesOf(player.slot);
                if (places.length < 3) return null;
                const [best, worst] = [Math.min(...places), Math.max(...places)];
                return worst - best <= 1 ? { value: worst - best, weight: places.length, text: worst === best ? `Always ${ordinal(best)}` : `${ordinal(best)} or ${ordinal(worst)}` } : null;
            }),
        },
        {
            title: "Comeback",
            lines: ["Started slow and finished strong", "Saved it for the second half"],
            lowest: false,
            entries: entriesOf((player) => {
                const from = halfway.get(player.slot);
                const to = final.get(player.slot);
                return from !== undefined && to !== undefined && from - to >= 2 ? { value: from - to, text: `${ordinal(from)} to ${ordinal(to)}` } : null;
            }),
        },
        {
            title: "Bridesmaid",
            lines: ["So close and so often", "Always next to the winner"],
            lowest: false,
            entries: entriesOf((player) => {
                const seconds = placesOf(player.slot).filter((place) => place === 2).length;
                return seconds >= 2 ? { value: seconds, text: `${seconds} Times 2nd` } : null;
            }),
        },
        {
            title: "On a Roll",
            lines: ["Could not stop winning", "One after another"],
            lowest: false,
            entries: entriesOf((player) => {
                const run = runOf(player.slot);
                return run >= 2 ? { value: run, text: `${run} Wins Running` } : null;
            }),
        },
        {
            title: "Wooden Spoon",
            lines: ["Someone had to", "Here for the company"],
            lowest: true,
            entries: players.length >= 3 ? entriesOf((player) => ({ value: rankOf(player), text: countText(player.score, "Star") })) : [],
        },
        {
            title: "Photo Finish",
            lines: ["Won by a whisker", "One star in it"],
            lowest: false,
            entries: ranked.length >= 2 && rankOf(ranked[0]) - rankOf(ranked[1]) === 1 ? [{ slot: ranked[0].slot, value: 1, text: "Won By 1" }] : [],
        },
        {
            title: "Daydreamer",
            lines: ["Was here in spirit", "Stepped out for a moment or five"],
            lowest: false,
            entries: entriesOf((player) => {
                const away = Math.round((awayTicks[player.slot] ?? 0) * tickFor);
                return away >= 10000 ? { value: away, text: `Away ${durationText(away)}` } : null;
            }),
        },
    ];
    return awards.flatMap((award) => {
        const winner = winnerOf(random, award.lowest, award.entries);
        const player = winner && players.find((each) => each.slot === winner.slot);
        return winner && player ? [{ title: award.title, slot: winner.slot, name: player.name, text: winner.text, line: pick(random, award.lines), at: 0 }] : [];
    });
};

export const pickAwards = (random: Random, earned: readonly CursorPartyAward[], most: number, startsAt: number): CursorPartyAward[] => {
    const mixed = shuffle(random, earned);
    const picked: CursorPartyAward[] = [];
    for (const award of mixed) if (picked.length < most && !picked.some((other) => other.slot === award.slot)) picked.push(award);
    for (const award of mixed) if (picked.length < most && !picked.includes(award)) picked.push(award);
    return picked.map((award, place) => ({ ...award, at: startsAt + awardFirst + place * awardEvery }));
};

export const drawAwards = (context: CanvasRenderingContext2D, view: CursorPartyView, now: number): void => {
    if (!view.awards.length) {
        drawText(context, "No awards this time", boardWidth / 2, middle, { size: sizes.heading, weight: 700, colour: colours.textSoft, align: "center" });
        return;
    }
    const columns = view.awards.length > awardsPerColumn ? 2 : 1;
    const rows = Math.ceil(view.awards.length / columns);
    const width = columns === 1 ? 1200 : (boardWidth - edge * 2 - gap) / 2;
    const height = 104;
    const top = middle - (rows * (height + gap) - gap) / 2;
    const left = columns === 1 ? 360 : edge;
    view.awards.forEach((award, place) => {
        const shown = ease((now - award.at) / fadeFor);
        if (shown <= 0) return;
        const box = { x: left + Math.floor(place / rows) * (width + gap), y: top + (place % rows) * (height + gap), width, height, radius: radii.panel };
        const name = award.name ?? view.players.find((player) => player.slot === award.slot)?.name ?? "";
        const upper = box.y + height / 2 - 18;
        const lower = box.y + height / 2 + 22;
        const textLeft = box.x + height;
        const textRight = box.x + width - 40;
        const room = (textRight - textLeft) * 0.55;
        context.globalAlpha = shown;
        drawBoxes(context, [box]);
        drawMarkers(context, [{ slot: award.slot, x: box.x + height / 2 + gap / 4, y: box.y + height / 2 + gap / 4, size: 26 }]);
        drawText(context, fitText(context, award.title, room, sizes.title, 700), textLeft, upper, { size: sizes.title, weight: 700 });
        drawText(context, fitText(context, award.line, textRight - textLeft - textWidth(context, award.text, sizes.label, 700) - gap, sizes.label), textLeft, lower, { size: sizes.label, colour: colours.textSoft });
        drawText(context, fitText(context, name, textRight - textLeft - room - gap, sizes.title, 700), textRight, upper, { size: sizes.title, weight: 700, align: "right" });
        drawText(context, award.text, textRight, lower, { size: sizes.label, weight: 700, colour: colours.warning, align: "right" });
        context.globalAlpha = 1;
    });
};

// Cursor Party's Awards: The Mini Game Awards Won And Nine Of The Party's Own, Shown One By One
import type { AwardEntry, Random } from "../Contract.ts";
import { drawMarkers } from "../Players.ts";
import { pick, shuffle } from "../Random.ts";
import { boardHeight, boardWidth, colours, countText, drawBoxes, drawText, durationText, ease, edge, fadeFor, fitText, gap, hudHeight, pillHeight, radii, sizes, textWidth } from "../Theme.ts";
import type { CursorPartyAward, CursorPartyView } from "./CursorParty.ts";

// One Mini Game's Places And Stars, Kept For The Party's Own Awards
export interface Played {
    game: string;
    rows: { slot: number; place: number; gained: number }[];
}

// Who May Win A Party Award: Everyone Still Playing
export interface Contender {
    slot: number;
    name: string;
    score: number;

    // Where The Party Ranks Them, Their Stars Unless Set
    rank?: number;
}

// Cards, Podium And Awards Stand Clear Of The Score Row
export const floor = boardHeight - (hudHeight - pillHeight) / 2 - pillHeight - gap;

// Awards Centre Between The Hud And The Score Row, A Second Column Past Six
const middle = (hudHeight + floor + gap) / 2;
const awardsPerColumn = 6;

// Award Timings For Short, Long And Marathon Parties
export const awardsShown = 6;
export const awardsShownLong = 8;
export const awardsShownMarathon = 12;
export const awardsShownFor = (games: number): number => (games > 16 ? awardsShownMarathon : games > 8 ? awardsShownLong : awardsShown);
export const awardFirst = 1000;
export const awardEvery = 1200;
export const awardsFor = (shown: number): number => 4000 + shown * awardEvery;

// The Host Steps 60 Times A Second, So Ticks Away Read As Time
const tickFor = 1000 / 60;

export const ordinal = (place: number): string => (place === 1 ? "1st" : place === 2 ? "2nd" : place === 3 ? "3rd" : `${place}th`);

// Each Award Goes To One Player, Larger Sample Wins Ties, Else The Seed
export const winnerOf = <Entry extends AwardEntry>(random: Random, lowest: boolean, entries: Entry[]): Entry | null =>
    shuffle(random, entries).reduce<Entry | null>((best, entry) => {
        if (!best) return entry;
        const better = lowest ? entry.value < best.value : entry.value > best.value;
        return better || (entry.value === best.value && (entry.weight ?? 0) > (best.weight ?? 0)) ? entry : best;
    }, null);

// Places Shared By Ties: 1 Plus Everyone With More
const placesBy = (scores: readonly { slot: number; score: number }[]) => new Map(scores.map((entry) => [entry.slot, 1 + scores.filter((other) => other.score > entry.score).length]));

// The Party's Own Nine, Each To One Player Or Nobody
export const partyAwards = (random: Random, history: readonly Played[], players: readonly Contender[], chose: { [slot: number]: number | undefined }, awayTicks: { [slot: number]: number | undefined }): CursorPartyAward[] => {
    const placesOf = (slot: number) => history.flatMap((played) => played.rows.filter((row) => row.slot === slot).map((row) => row.place));
    // Standings Halfway, By The Stars Won In The First Half, Against The End
    const firstHalf = history.slice(0, Math.floor(history.length / 2));
    const halfway = placesBy(players.filter((player) => firstHalf.some((played) => played.rows.some((row) => row.slot === player.slot))).map((player) => ({ slot: player.slot, score: firstHalf.reduce((sum, played) => sum + (played.rows.find((row) => row.slot === player.slot)?.gained ?? 0), 0) })));
    const rankOf = (player: Contender) => player.rank ?? player.score;
    const final = placesBy(players.map((player) => ({ slot: player.slot, score: rankOf(player) })));
    const ranked = [...players].sort((first, second) => rankOf(second) - rankOf(first));
    // Wins In A Row, A Game Without One Ends The Run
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
            lines: ["First one game, last the next", "Up, down and up again"],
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
            lines: ["Same place, every time", "You always knew where to find them"],
            lowest: true,
            entries: entriesOf((player) => {
                const places = placesOf(player.slot);
                if (places.length < 3) return null;
                const [best, worst] = [Math.min(...places), Math.max(...places)];
                return worst - best <= 1 ? { value: worst - best, weight: places.length, text: worst === best ? `Always ${ordinal(best)}` : `${ordinal(best)} Or ${ordinal(worst)}` } : null;
            }),
        },
        {
            title: "Comeback",
            lines: ["Started slow, finished strong", "Saved it for the second half"],
            lowest: false,
            entries: entriesOf((player) => {
                const from = halfway.get(player.slot);
                const to = final.get(player.slot);
                return from !== undefined && to !== undefined && from - to >= 2 ? { value: from - to, text: `${ordinal(from)} to ${ordinal(to)}` } : null;
            }),
        },
        {
            title: "Bridesmaid",
            lines: ["So close, so often", "Always next to the winner"],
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
            title: "Picky",
            lines: ["Knew what they wanted to play", "The party's own DJ"],
            lowest: false,
            entries: entriesOf((player) => {
                const count = chose[player.slot] ?? 0;
                return count >= 2 ? { value: count, text: `Chose ${count} Games` } : null;
            }),
        },
        {
            title: "Daydreamer",
            lines: ["Was here in spirit", "Stepped out for a moment, or five"],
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

// The Awards Shown, Shuffled By The Seed, A Winner With None Yet First, Each 1.2 S After The Last
export const pickAwards = (random: Random, earned: readonly CursorPartyAward[], most: number, startsAt: number): CursorPartyAward[] => {
    const mixed = shuffle(random, earned);
    const picked: CursorPartyAward[] = [];
    for (const award of mixed) if (picked.length < most && !picked.some((other) => other.slot === award.slot)) picked.push(award);
    for (const award of mixed) if (picked.length < most && !picked.includes(award)) picked.push(award);
    return picked.map((award, place) => ({ ...award, at: startsAt + awardFirst + place * awardEvery }));
};

// A Row An Award, Each Fading In At Its Own Moment: Title, Winner And Number Above, Its Line Below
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
    const markerAt = columns === 1 ? 540 : 400;
    const nameWidth = columns === 1 ? 400 : 200;
    view.awards.forEach((award, place) => {
        const shown = ease((now - award.at) / fadeFor);
        if (shown <= 0) return;
        const box = { x: left + Math.floor(place / rows) * (width + gap), y: top + (place % rows) * (height + gap), width, height, radius: radii.panel };
        const name = award.name ?? view.players.find((player) => player.slot === award.slot)?.name ?? "";
        const upper = box.y + height / 2 - 18;
        const lower = box.y + height / 2 + 22;
        const textRight = box.x + width - 40;
        context.globalAlpha = shown;
        drawBoxes(context, [box]);
        drawMarkers(context, [{ slot: award.slot, x: box.x + markerAt, y: upper, size: 18 }]);
        drawText(context, fitText(context, award.title, markerAt - 40 - gap - 18, sizes.heading, 700), box.x + 40, upper, { size: sizes.heading, weight: 700, colour: colours.accent });
        drawText(context, fitText(context, name, Math.min(nameWidth, textRight - textWidth(context, award.text, sizes.title) - gap - (box.x + markerAt + 40)), sizes.title, 700), box.x + markerAt + 40, upper, { size: sizes.title, weight: 700 });
        drawText(context, award.text, textRight, upper, { size: sizes.title, colour: colours.textSoft, align: "right" });
        drawText(context, fitText(context, award.line, width - 80, sizes.label), box.x + 40, lower, { size: sizes.label, colour: colours.textSoft });
        context.globalAlpha = 1;
    });
};

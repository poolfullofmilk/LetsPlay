// Treasure Trail's Board: 24 Round Spaces Joined By Paths, Drawn Fresh From The Seed, And Its Turn Of Rolls
import type { DrawPage, Point, Random } from "../Contract.ts";
import { drawMarkers, lookOf } from "../Players.ts";
import { between, pick, shuffle, whole } from "../Random.ts";
import { colours, drawBoxes, drawGem, drawGlow, drawHud, drawPop, drawSurface, drawText, sizes, strokes } from "../Theme.ts";
import type { CursorPartyView } from "./CursorParty.ts";

export interface TreasureMap {
    spaces: Point[];
    links: [number, number][];
    start: number;
}

// One Roll: Who, From Where, The Number, When The Die Shows It, The Spaces Walked, The Gem Taken And The One Dropped For It
export interface Roll {
    slot: number;
    from: number;
    value: number;
    at: number;
    path: number[];
    took: number | null;
    drop: number | null;
}

// Rolls In The Order Players Placed, The Next Opening As The Die Before Lands
export interface Turn {
    order: number[];
    next: number;
    opensAt: number;
    endsAt: number | null;
    rolls: Roll[];
}

export interface Treasure {
    map: TreasureMap;
    pawns: { [slot: number]: number | undefined };
    gems: number[];
    held: { [slot: number]: number | undefined };
    turn: Turn | null;
}

// The View Holds It Whole But For The Map's Start, And The Map Never Changes, So A Patch Carries It Once
export type TreasureView = Omit<Treasure, "map"> & { map: Omit<TreasureMap, "start"> };

// An 8 By 4 Lattice From x 240 To 1680 And y 260 To 800, Each Space Nudged Up To 20 Px
const across = 8;
const down = 4;
const lattice = { left: 240, right: 1680, top: 260, bottom: 800 };
export const nudge = 20;

// A Roll's Times: 2 S To Click, The Die Tumbles 0.5 S, 180 Ms A Step, The Board Rests 1.5 S After The Last
export const rollFor = 2000;
export const tumbleFor = 500;
export const stepFor = 180;
export const boardRest = 1500;

// A Gem Lands 3 Steps At Least From Every Pawn, The Farthest From The Leader Of 6 Tries
export const gemClear = 3;
const gemTries = 6;

// Drawn: Discs Of 30 Px, Pawns Fanned 22 Px Round A Shared Space, A 16 Px Hop A Step, A 64 Px Die
export const spaceRadius = 30;
const fanned = 22;
const hop = 16;
const dieSize = 64;
const dieFlip = 80;
const dieShows = 1000;
const pawnSize = 18;
const gemReach = 20;

// The Ring Of 20 Round The Lattice, Then Two Bridges Of 2 Spaces On Inner Columns Not Next To Each Other
export const mapOf = (random: Random): TreasureMap => {
    const spot = (column: number, row: number): Point => ({
        x: Math.round(lattice.left + (column * (lattice.right - lattice.left)) / (across - 1) + between(random, -nudge, nudge)),
        y: Math.round(lattice.top + (row * (lattice.bottom - lattice.top)) / (down - 1) + between(random, -nudge, nudge)),
    });
    const ring: [number, number][] = [];
    for (let column = 0; column < across; column++) ring.push([column, 0]);
    for (let row = 1; row < down - 1; row++) ring.push([across - 1, row]);
    for (let column = across - 1; column >= 0; column--) ring.push([column, down - 1]);
    for (let row = down - 2; row >= 1; row--) ring.push([0, row]);
    const spaces = ring.map(([column, row]) => spot(column, row));
    const links: [number, number][] = ring.map((cell, index) => [index, (index + 1) % ring.length]);
    const first = whole(random, 1, across - 2);
    const second = shuffle(random, [...Array(across - 2).keys()].map((index) => index + 1)).find((column) => Math.abs(column - first) >= 2)!;
    for (const column of [first, second]) {
        const top = ring.findIndex(([at, row]) => at === column && row === 0);
        const bottom = ring.findIndex(([at, row]) => at === column && row === down - 1);
        const upper = spaces.push(spot(column, 1)) - 1;
        const lower = spaces.push(spot(column, 2)) - 1;
        links.push([top, upper], [upper, lower], [lower, bottom]);
    }
    return { spaces, links, start: whole(random, 0, spaces.length - 1) };
};

export const neighboursOf = (map: Pick<TreasureMap, "links">, space: number): number[] => map.links.flatMap(([one, other]) => (one === space ? [other] : other === space ? [one] : [])).sort((first, second) => first - second);

// Steps To Every Space, Breadth First
export const stepsFrom = (map: Pick<TreasureMap, "spaces" | "links">, space: number): number[] => {
    const steps = map.spaces.map(() => Infinity);
    steps[space] = 0;
    const queue = [space];
    for (let head = 0; head < queue.length; head++) {
        for (const next of neighboursOf(map, queue[head])) {
            if (steps[next] !== Infinity) continue;
            steps[next] = steps[queue[head]] + 1;
            queue.push(next);
        }
    }
    return steps;
};

// The Spaces Stepped On: Each Step To The Neighbour Nearest A Gem, The Lower Number On A Tie, Stopping On A Gem
export const walk = (map: Pick<TreasureMap, "spaces" | "links">, from: number, gems: readonly number[], steps: number): number[] => {
    const toGem = gems.map((gem) => stepsFrom(map, gem));
    const nearest = (space: number) => Math.min(...toGem.map((steps) => steps[space]));
    const path: number[] = [];
    let at = from;
    for (let step = 0; step < steps && !gems.includes(at); step++) {
        at = neighboursOf(map, at).reduce((best, next) => (nearest(next) < nearest(best) ? next : best));
        path.push(at);
    }
    return path;
};

// A Free Space 3 Steps At Least From Every Pawn, Else As Far As Any Is, The Farthest From The Leader's Pawn Of 6 Tries
export const dropGem = (map: Pick<TreasureMap, "spaces" | "links">, random: Random, pawns: readonly number[], gems: readonly number[], leaderAt: number | null): number => {
    const fromPawns = pawns.map((pawn) => stepsFrom(map, pawn));
    const clearOf = (space: number) => Math.min(Infinity, ...fromPawns.map((steps) => steps[space]));
    const free = map.spaces.map((spot, space) => space).filter((space) => !gems.includes(space) && !pawns.includes(space));
    const most = Math.max(...free.map(clearOf));
    const pool = free.filter((space) => clearOf(space) >= Math.min(gemClear, most));
    const tries = [...Array(gemTries).keys()].map(() => pick(random, pool));
    if (leaderAt === null) return tries[0];
    const fromLeader = stepsFrom(map, leaderAt);
    return tries.reduce((best, space) => (fromLeader[space] > fromLeader[best] ? space : best));
};

// When A Roll's Pawn Lands
export const landingOf = (roll: Roll): number => roll.at + roll.path.length * stepFor;

// Where A Pawn Shows Now: Waiting For Its Die, Hopping Step By Step, Or Standing
const pawnAt = (map: TreasureView["map"], roll: Roll | undefined, standing: number, now: number): { point: Point; space: number | null } => {
    if (!roll) return { point: map.spaces[standing], space: standing };
    if (now < roll.at) return { point: map.spaces[roll.from], space: roll.from };
    const walked = (now - roll.at) / stepFor;
    if (walked >= roll.path.length) return { point: map.spaces[standing], space: standing };
    const step = Math.floor(walked);
    const share = walked - step;
    const from = map.spaces[step === 0 ? roll.from : roll.path[step - 1]];
    const to = map.spaces[roll.path[step]];
    return { point: { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share - Math.sin(share * Math.PI) * hop }, space: null };
};

// The Board Between Mini Games: Paths, Spaces, Gems, Pawns, The Die Over Whoever Rolls, And Treasures On The Pills
export const drawTrail = (context: CanvasRenderingContext2D, view: CursorPartyView, page: DrawPage, title: string): void => {
    const treasure = view.treasure;
    if (!treasure) return;
    const { map, turn } = treasure;
    const now = page.now;
    const you = page.you ?? page.slot;
    drawSurface(context);
    context.lineWidth = strokes.bold;
    context.lineCap = "round";
    context.strokeStyle = colours.lineStrong;
    context.beginPath();
    for (const [one, other] of map.links) {
        context.moveTo(map.spaces[one].x, map.spaces[one].y);
        context.lineTo(map.spaces[other].x, map.spaces[other].y);
    }
    context.stroke();
    drawBoxes(
        context,
        map.spaces.map((space) => ({ x: space.x - spaceRadius, y: space.y - spaceRadius, width: spaceRadius * 2, height: spaceRadius * 2, radius: spaceRadius })),
    );
    // A Gem Taken Shows Until Its Pawn Lands, The New One From Then
    const rolls = turn?.rolls ?? [];
    const pending = rolls.filter((roll) => now < landingOf(roll));
    const gems = [...treasure.gems.filter((gem) => !pending.some((roll) => roll.drop === gem)), ...pending.flatMap((roll) => (roll.took === null ? [] : [roll.took]))];
    for (const gem of gems) drawGlow(context, map.spaces[gem].x, map.spaces[gem].y, spaceRadius * 1.6, colours.warning);
    for (const gem of gems) drawGem(context, map.spaces[gem].x, map.spaces[gem].y + 4, gemReach);
    // Pawns Of Everyone Playing, Several On One Space Fanned Round It
    const players = view.players.filter((player) => !player.gone && !player.watching && treasure.pawns[player.slot] !== undefined);
    const lastRoll = (slot: number) => rolls.findLast((roll) => roll.slot === slot);
    const shown = players.map((player) => ({ slot: player.slot, ...pawnAt(map, lastRoll(player.slot), treasure.pawns[player.slot]!, now) }));
    const markers = shown.map((pawn) => {
        const sharing = pawn.space === null ? [] : shown.filter((other) => other.space === pawn.space);
        if (sharing.length < 2) return { slot: pawn.slot, x: pawn.point.x, y: pawn.point.y, size: pawnSize };
        const angle = (sharing.indexOf(pawn) * Math.PI * 2) / sharing.length - Math.PI / 2;
        return { slot: pawn.slot, x: pawn.point.x + Math.cos(angle) * fanned, y: pawn.point.y + Math.sin(angle) * fanned, size: pawnSize };
    });
    drawMarkers(context, markers);
    // The Die: A Question Over The Next Roller, Then A Tumbling Number, Then The Value A Second
    const roller = turn && turn.next < turn.order.length && now >= turn.opensAt ? turn.order[turn.next] : null;
    const dice = [...rolls.filter((roll) => now < roll.at + dieShows).map((roll) => ({ slot: roll.slot, text: now < roll.at ? String(1 + ((Math.floor(now / dieFlip) * 5 + roll.slot) % 6)) : String(roll.value), settled: now >= roll.at })), ...(roller === null ? [] : [{ slot: roller, text: "?", settled: false }])];
    for (const die of dice) {
        const over = markers.find((marker) => marker.slot === die.slot);
        if (!over) continue;
        const box = { x: over.x - dieSize / 2, y: over.y - pawnSize - 16 - dieSize, width: dieSize, height: dieSize, radius: 14 };
        drawBoxes(context, [box]);
        drawText(context, die.text, over.x, box.y + dieSize / 2 + 2, { size: sizes.heading, weight: 700, colour: die.settled ? colours.accent : colours.text, align: "center" });
    }
    for (const roll of rolls) {
        if (roll.took === null) continue;
        const spot = map.spaces[roll.took];
        drawPop(context, "+1", spot.x, spot.y - spaceRadius - 12, now - landingOf(roll), lookOf(roll.slot).colour);
    }
    // Treasures On The Pills, Each Rising As Its Pawn Lands
    const heldNow = (slot: number) => (treasure.held[slot] ?? 0) - pending.filter((roll) => roll.slot === slot && roll.took !== null).length;
    const scores = view.players
        .filter((player) => !player.gone && !player.watching)
        .sort((first, second) => heldNow(second.slot) - heldNow(first.slot) || second.score - first.score || first.slot - second.slot)
        .map((player) => ({ slot: player.slot, name: player.name, value: String(heldNow(player.slot)), away: player.away }));
    const name = view.players.find((player) => player.slot === roller)?.name;
    const notice = roller === null ? null : roller === you ? { text: "Click to roll" } : { text: `${name ?? ""} rolls`, soft: true };
    drawHud(context, { title, rule: "Roll in the order you placed, walk to the gem", endsAt: turn ? (turn.next < turn.order.length ? turn.opensAt + rollFor : turn.endsAt) : null, now, scores, you, notice });
};

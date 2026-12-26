import type { Harness } from "../Shared.ts";
import { apart } from "../../LetsPlay.Desktop/Scripts/Games/Geometry.ts";
import { pick, seeded, shuffle, whole } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { boardWidth, edge, paces } from "../../LetsPlay.Desktop/Scripts/Games/Theme.ts";
import { boards, kindsOf } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Map.ts";
import { amountAt, bagNow, changesOf, dice, heartsNow, seatsOf } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Panels.ts";
import { drawPicture } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Pictures.ts";
import TreasureTrail from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/TreasureTrail.ts";
import { bagMost, botGo, cardAt, cardsOf, chooseFor, heartsMost, heartsOf, items, optionsOf, spaceRadius, struckFor } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Turn.ts";
import type { Go, Item, Treasure } from "../../LetsPlay.Desktop/Scripts/Games/TreasureTrail/Turn.ts";
import type { Check, FakeContext } from "../Shared.ts";
import { frame, slotsOf } from "../Shared.ts";
import { clickOn, hubOf, staged } from "./TreasureTrail.ts";

const playedBoard = (seed: number) => {
    const random = seeded(seed);
    const slots = slotsOf(4);
    const spot = () => whole(random, 6, 35);
    const { state, treasure, turn } = staged(4, seed, (treasure, board) => {
        const [key, chest, merchant] = shuffle(random, board.spaces.map((_, space) => space).filter((space) => !board.lane.includes(space)));
        Object.assign(treasure, {
            kinds: kindsOf(board, random),
            gems: [...new Set([spot(), spot(), spot(), spot(), spot()])],
            coins: [...new Set([spot(), spot(), spot()])],
            held: Object.fromEntries(slots.map((slot) => [slot, whole(random, 0, 3)])),
            hearts: Object.fromEntries(slots.map((slot) => [slot, whole(random, 1, heartsMost)])),
            bags: Object.fromEntries(slots.map((slot) => [slot, shuffle(random, items).slice(0, bagMost)])),
            pawns: Object.fromEntries(slots.map((slot) => [slot, slot ? spot() : hubOf(board)])),
            merchant,
            chest: { at: chest, key, holder: null, since: 0 },
        } satisfies Partial<Treasure>);
    }, pick(random, boards).id);
    for (const player of state.players) player.score = whole(random, 0, 14);
    const before = state.players.map(({ slot, score }) => [treasure.held[slot]!, score, heartsOf(treasure, slot)]);
    for (let now = 1000; turn.endsAt === null && now < 240000; now += frame) {
        const { go, duel } = turn;
        for (const slot of !go ? [] : duel && go.stage === "duel" ? duel.slots : [go.slot]) {
            const move = botGo(treasure, state.players, { slot, now, at: { x: 0, y: 0 }, positions: {}, luck: (key) => seeded(seed + String(key).length * 7)() });
            if (!move?.click) continue;
            const spot = { x: move.x ?? 0, y: move.y ?? 0 };
            const { price = 0, idle } = cardAt(cardsOf(treasure, state.players), spot) ?? {};
            if (!idle) before[slot][1] -= price;
            TreasureTrail.input(state, slot, { kind: "click", ...spot, lag: 0 }, now);
        }
        TreasureTrail.tick(state, now, {}, {});
    }
    return { state, treasure, turn, before: before.map((had) => had.map((each) => Math.max(0, each))) };
};

const numberChecks = (check: Check) => {
    const used = new Set<Item>();
    const wrong: string[] = [];
    for (let seed = 1; seed <= 400; seed++) {
        const { state, treasure, turn, before } = playedBoard(seed);
        const changes = changesOf(treasure);
        const shown = state.players.map(({ slot, score }) => [amountAt(treasure.held[slot] ?? 0, changes, slot, "gem", 0), amountAt(score, changes, slot, "star", 0), heartsNow(treasure, slot, 0)]);
        for (const use of turn.uses) used.add(use.item);
        if (turn.endsAt === null || shown.join() !== before.join()) wrong.push(`seed ${seed}: ${JSON.stringify([before, shown, turn.uses.map((use) => use.item)])}`);
    }
    check("the plates count from what everybody had to what they have over every kind of walk, item, duel and ghost", !wrong.length && used.size > 30, wrong.length ? `${wrong.length} wrong, ${wrong.slice(0, 3).join("; ")}` : `${used.size} kinds of items used`);
};

const bagChecks = (check: Check) => {
    const thief = staged(2, 4, (treasure, board) => Object.assign(treasure, { bags: { 0: ["pocket"], 1: ["storm"] }, pawns: { 0: hubOf(board), 1: board.ways[hubOf(board)].find((space) => !board.lane.includes(space)) } }));
    const click = (now: number) => {
        const [card] = cardsOf(thief.treasure, thief.state.players);
        TreasureTrail.input(thief.state, 0, { kind: "click", x: card.x + card.width / 2, y: card.y + card.height / 2, lag: 0 }, now);
    };
    click(1500);
    click(1500 + paces.deal);
    const [use] = thief.turn.uses;
    const at = use.struck[0].at;
    const bags = (now: number) => [0, 1].map((slot) => bagNow(thief.treasure, slot, now).join()).join("|");
    check("a stolen item lies on its owner's plate until the hand has it and on the thief's once it is back", bags(at - 1) === "|storm" && bags(at) === "|" && bags(at + struckFor) === "storm|" && use.lands < 1700 + chooseFor, [at - 1, at, at + struckFor].map(bags).join("; "));
};

const placeChecks = (check: Check) => {
    const faults: string[] = [];
    for (let count = 1; count <= 10; count++) {
        const seats = seatsOf(slotsOf(count));
        if (seats.some((seat, place) => seat.x < 0 || seat.x + seat.width > boardWidth || (place > 0 && seat.x < seats[place - 1].x + seats[place - 1].width))) faults.push(`${count} plates off the board or over each other`);
        for (const board of boards) if (board.spaces.some((space) => space.y + spaceRadius > seats[0].y && seats.some((seat) => space.x + spaceRadius > seat.x && space.x - spaceRadius < seat.x + seat.width))) faults.push(`${count} plates over a space of ${board.id}`);
    }
    const full = staged(10, 5, (treasure, board) => Object.assign(treasure, { bags: { 0: ["rocket", "twice", "trap"] }, shop: ["box", "twice", "trap", "storm"], pawns: Object.fromEntries(slotsOf(10).map((slot) => [slot, slot ? 10 + slot : hubOf(board)])) }));
    const go = full.turn.go!;
    const rows = ([{}, { stage: "shop" }, { stage: "gift", gifts: ["box", "trap"] }, { stage: "choose", item: "number" }, { stage: "choose", item: "rocket" }] satisfies Partial<typeof go>[]).map((fields) => (Object.assign(go, fields), cardsOf(full.treasure, full.state.players)));
    if (rows.map((row) => row.length).join() !== "3,4,2,6,9") faults.push(`rows of ${rows.map((row) => row.length)}`);
    for (const row of rows) {
        if (row[0].x < edge || row.at(-1)!.x + row.at(-1)!.width > boardWidth - edge || row.some((card, place) => place > 0 && card.x < row[place - 1].x + row[place - 1].width)) faults.push(`a row of ${row.length} off the board or over each other`);
        for (const board of boards) if (row[0].y + row[0].height > board.die.y - dice.button) faults.push(`a row of ${row.length} over the die of ${board.id}`);
    }
    for (const board of boards) if (board.spaces.some((space) => apart(space, board.die) < dice.button + spaceRadius)) faults.push(`the button of ${board.id} over a space`);
    check("plates, cards and the die's button lie on the board, beside each other and off every space", !faults.length, [...new Set(faults)].join("; "));
};

const clickChecks = (check: Check) => {
    const near = [-edge + 1, -edge - 1].map((off) => {
        const shop = staged(2, 6, (treasure) => Object.assign(treasure, { bags: { 0: ["twice", "shield"] } }));
        const [card] = cardsOf(shop.treasure, shop.state.players);
        TreasureTrail.input(shop.state, 0, { kind: "click", x: card.x + off, y: card.y + 10, lag: 0 }, 1500);
        return shop.turn.go!.stage;
    });
    check("a click within 48 px of the cards rolls nothing, one farther off rolls", near.join() === "roll,pick", near.join());
    const early = [paces.deal - 1, paces.deal].map((wait) => {
        const twice = staged(4, 6, (treasure, board) => Object.assign(treasure, { bags: { 0: ["rocket", "twice", "shield"] }, pawns: Object.fromEntries(slotsOf(4).map((slot) => [slot, slot ? 10 + slot : hubOf(board)])) }));
        const [rocket] = cardsOf(twice.treasure, twice.state.players);
        for (const now of [1500, 1500 + wait]) TreasureTrail.input(twice.state, 0, { kind: "click", x: rocket.x + rocket.width / 2, y: rocket.y + 60, lag: 0 }, now);
        const shop = staged(2, 6, () => {});
        Object.assign(shop.turn.go!, { stage: "shop", since: 1500, until: 1500 + chooseFor } satisfies Partial<Go>);
        TreasureTrail.input(shop.state, 0, { kind: "click", x: 5, y: 900, lag: 0 }, 1500 + wait);
        return `${twice.turn.uses.length} ${shop.turn.go!.stage}`;
    });
    check("cards take no click while they are dealt, so a double click on an item picks no rival and none on the map shuts a shop unseen", early.join() === "0 shop,1 walk", early.join());
};

const pictureChecks = (check: Check, fakeContext: () => FakeContext) => {
    const empty = items.filter((item) => {
        const context = fakeContext();
        drawPicture(context, item, 0, 0);
        return !context.calls.count;
    });
    check("every item has its picture", !empty.length, empty.join());
};

const tipChecks = (check: Check, fakeContext: () => FakeContext) => {
    const walked = (under: number | null) => {
        const { state, treasure, board, turn } = staged(2, 21, () => {});
        const go = turn.go!;
        const isOpen = (space: number, now: number) => {
            const said: string[] = [];
            const context = Object.assign(fakeContext(), { fillText: (text: string) => said.push(text) });
            TreasureTrail.draw(context, TreasureTrail.view(state, now), TreasureTrail.secret(state, 1, now), { now, positions: {}, you: 1, pointer: board.spaces[space] });
            return said.some((text) => text.endsWith(" Hearts"));
        };
        const stops = new Set<number>();
        let [now, open] = [1500, 0];
        TreasureTrail.input(state, go.slot, { kind: "click", x: 5, y: 900, lag: 0 }, now);
        for (Object.assign(go, { rolled: 6, left: 6 }); turn.go === go; now += frame) {
            if (go.stage === "pick") stops.add(treasure.pawns[go.slot]!);
            if (go.stage === "pick" && now > go.since + paces.fly * 2) clickOn(state, go.slot, optionsOf(treasure, state.players, go)[0].path[0], now);
            TreasureTrail.tick(state, now, {}, {});
            if (under !== null) open += Number(isOpen(under, now));
        }
        const [atOnce, soon] = [0, 200].map((later) => isOpen(treasure.pawns[go.slot]!, now + later));
        return { crossing: [...stops][1], open, atOnce, soon };
    };
    const { crossing } = walked(null);
    const { open, atOnce, soon } = walked(crossing);
    check("a pawn that walks under a resting pointer opens no card, a pointer that rests on a pawn opens it within 0.2 s and one that runs across it does not", crossing !== undefined && !open && !atOnce && soon, `crossing ${crossing}, open for ${open} frames, at once ${atOnce}, soon ${soon}`);
};

export async function run({ check, fakeContext }: Harness) {
    numberChecks(check);
    bagChecks(check);
    placeChecks(check);
    clickChecks(check);
    pictureChecks(check, fakeContext);
    tipChecks(check, fakeContext);
}

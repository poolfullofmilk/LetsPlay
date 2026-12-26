import type { Harness } from "../Shared.ts";
import type { Effect, Positions } from "../../LetsPlay.Desktop/Scripts/Games/Contract.ts";
import { isTurbo, luckyClear, luckyFor, luckyReach, newLuck, tickLuck, turboFor } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/Lucky.ts";
import party, { miniGames } from "../../LetsPlay.Desktop/Scripts/Games/CursorParty/CursorParty.ts";
import { seeded } from "../../LetsPlay.Desktop/Scripts/Games/Random.ts";
import { runnerSpeed } from "../../LetsPlay.Desktop/Scripts/Games/Runner.ts";
import { frame } from "../Shared.ts";

const walked = (seed: number, place: { runs: boolean; turbo: boolean }, reachFor: boolean) => {
    const luck = newLuck(seeded(seed), 0);
    const effects: Effect[] = [];
    const visited: string[] = [];
    let [seen, taken, star] = [null as null | { at: number; clear: number; known: boolean; x: number; y: number; kind: string }, null as null | number, null as null | number];
    let gone = 0;
    for (let now = 0; now < 40000 && !gone; now += frame) {
        const at = (slot: number) => ({ x: 960 + Math.cos((seen?.at ?? now) / 2600 + slot * 2) * 700, y: 560 + Math.sin((seen?.at ?? now) / 2600 + slot * 2) * 380 });
        const positions: Positions = { 0: at(0), 1: at(1) };
        if (reachFor && luck.lucky?.by === null && now > seen!.at + 1000) positions[1] = { x: luck.lucky.x + luckyReach - 2, y: luck.lucky.y };
        for (const spot of Object.values(positions)) visited.push(`${Math.round(spot!.x)} ${Math.round(spot!.y)}`);
        const winner = tickLuck(luck, positions, place, now, effects);
        if (luck.lucky && !seen) seen = { at: now, x: luck.lucky.x, y: luck.lucky.y, kind: luck.lucky.kind, clear: Math.min(...Object.values(positions).map((spot) => Math.hypot(spot!.x - luck.lucky!.x, spot!.y - luck.lucky!.y))), known: visited.includes(`${luck.lucky.x} ${luck.lucky.y}`) };
        if (luck.lucky?.by === 1 && taken === null) [taken, star] = [now, winner];
        if (seen && !luck.lucky) gone = now;
        if (taken !== null && isTurbo(luck.lucky, 0, now)) taken = -1;
    }
    return { seen: seen!, taken, star, gone, sounds: effects.flatMap((effect) => (effect.kind === "sound" ? [effect.name] : [])) };
};

export const run = async ({ check }: Harness): Promise<void> => {
    const runs = Array.from({ length: 40 }, (_, seed) => walked(seed + 1, { runs: true, turbo: true }, false));
    check("a lucky pick-up comes 6 to 13 s after Go where someone has been, 260 px clear of everyone, and is gone after 6.5 s", runs.every(({ seen, gone }) => seen.at >= 6000 && seen.at < 16000 && seen.known && seen.clear >= luckyClear - 1 && Math.abs(gone - seen.at - luckyFor) < frame * 2), JSON.stringify(runs[0]));
    check("it is a star or, where running faster is fair, a turbo", new Set(runs.map(({ seen }) => seen.kind)).size === 2 && Array.from({ length: 20 }, (_, seed) => walked(seed + 1, { runs: true, turbo: false }, false)).every(({ seen }) => seen.kind === "star"));

    const aside = Array.from({ length: 20 }, (_, seed) => walked(seed + 1, { runs: false, turbo: false }, false));
    check("no star lies on words: where one points it hangs at the sides, where one runs never in the top strip or on the list of who is out", runs.every(({ seen: { x, y } }) => y >= 230 && (x >= 370 || y >= 440)) && aside.every(({ seen: { x, y } }) => [130, 1790].includes(x) && y >= 380 && y <= 600), JSON.stringify([...runs, ...aside].map(({ seen: { x, y } }) => [x, y])));

    const taken = Array.from({ length: 20 }, (_, seed) => walked(seed + 1, { runs: true, turbo: true }, true));
    const right = taken.every(({ seen, taken: at, star, gone, sounds }) => at !== null && at > 0 && sounds.join() === `spawn,${seen.kind}` && (seen.kind === "star" ? star === 1 : star === null && Math.abs(gone - at - turboFor) < frame * 2));
    check("the first to touch it gets it: a star counts at once, a turbo lasts 4 s for them alone", right, JSON.stringify(taken.slice(0, 2)));

    const state = party.start([0, 1].map((slot) => ({ slot, name: `Player ${slot}` })), { seed: 4, now: 0, only: "coinRush" });
    for (const slot of [0, 1]) party.input(state, slot, { kind: "click", x: 5, y: 5, lag: 0 }, 10);
    let now = 20;
    for (; state.phase !== "play"; now += frame) party.tick(state, now, {}, {});
    state.luck!.lucky = { x: 500, y: 500, kind: "star", from: now, until: now + 5000, by: null };
    party.tick(state, now, { 0: { x: 1500, y: 800 }, 1: { x: 510, y: 500 } }, {});
    const paid = state.players[1].score === 1 && state.players[0].score === 0;
    state.luck!.lucky = { x: 500, y: 500, kind: "turbo", from: now, until: now + 5000, by: 0 };
    const view = party.view(state, now);
    const [fast, plain] = [0, 1].map((slot) => party.control(view, null, slot, now).speed ?? runnerSpeed);
    check("in a party the star joins the taker's total and only the turbo's taker runs 30% faster", paid && Math.abs(fast / plain - 1.3) < 0.001, `${fast} and ${plain}`);

    const four = [[440, 250], [1480, 250], [640, 930], [1280, 930]].map(([x, y]) => ({ x, y }));
    const luck = newLuck(seeded(3), 0);
    const landed: number[] = [];
    for (let at = 0; at < 600000; at += frame) {
        tickLuck(luck, {}, { runs: false, turbo: false, spots: four }, at, []);
        if (luck.lucky?.from === Math.round(at)) landed.push(luck.lucky.x);
    }
    check("the next one never lands where the last one was, and all four places come up", landed.length > 20 && new Set(landed).size === 4 && landed.every((x, index) => x !== landed[index - 1]), landed.join());

    const late = newLuck(seeded(3), 0);
    tickLuck(late, {}, { runs: false, turbo: false, spots: four, endsAt: 22000 }, 20000, []);
    check("no star comes up when nobody could reach it before the end", late.lucky === null);

    const spots = miniGames.filter((miniGame) => "luckySpots" in miniGame).map((miniGame) => miniGame.id);
    check("games with places a star must not land name their own spots", spots.join() === "cashOut,lightTrails,sumoRing,quickDraw,memoryLights,oddOneOut,treasureDig,wordTrap,cupShuffle,towerStack,slalom,lapDash,sketchIt,caveFlight,thinIce,pipeRush,fairShare,goldenGoal,hoops,chainReaction,glassBridge,orderUp,headCount,drawAndGuess,tugOfWar,bigFish,ghostMunch,broadside,greatMinds,highTide,goneFishing,midnightSnack,jellyPop,balloonBash,plinko,switchTrack,spotTheDifference,numberRush,untangle,safeCracker,blindAuction", spots.join());
};

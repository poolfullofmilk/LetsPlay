import type { Box } from "../../Theme.ts";
import { ease } from "../../Theme.ts";
import { curveOf, doodles } from "../../MiniGames/Drawings.ts";
import { chalkBoard, chalkTray, crayoned, hamster, leafGarland, letterCard, pasteVolcano, paperPlane, runWheel, schoolBones, slateOf } from "../ClassRoom.ts";
import { clay, gloss } from "../Clay.ts";
import type { Place } from "../Front.ts";
import { Front, flatToy, showToy, standing } from "../Front.ts";
import { books, coatStand, fruit, globe, houseplant, panelling } from "../Indoors.ts";
import { blend, colourOf, smooth } from "../Isle.ts";
import type { Flat, Mould, Skin, Vec } from "../Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "../Mould.ts";
import { of } from "../Outdoors.ts";
import { luck, whole } from "../Props.ts";
import { drawPlume } from "../Smoke.ts";
import type { Wanted } from "../Toys.ts";
import { inMood, keepToys } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
type Print = OffscreenCanvasRenderingContext2D;

const room = new Front({ foot: 826, horizon: 720, deep: 300, seed: 5, sky: "room", mood: { lamp: [-0.62, 0.5, 0.6], tint: [1.1, 0.97, 0.8], dome: [0.33, 0.33, 0.4], front: 1.5, exposure: 1.02, contrast: 1.1, richness: 1.08, pool: [900, -500, 2600, 0.34] } });
const wallAway = 26;
const clock = { x: 1738, y: 330 };
const wheel = { x: 1742, y: 912 };
const crater = { x: 196, y: 902 };
const oak = "#a56f3c";
const crayons = ["#c4453a", "#3f74b8", "#d08a2f", "#5f8f45", "#7b5a94"];

interface Shine {
    columns: readonly Flat[];
    rows: readonly Flat[];
}
const slope = 0.54;
const within = (spans: readonly Flat[], at: number) => spans.reduce((most, [from, to]) => Math.max(most, smooth(from - 6, from + 6, at) * (1 - smooth(to - 6, to + 6, at))), 0);
const shineAt = (shines: readonly Shine[], x: number, z: number) => shines.reduce((most, { columns, rows }) => Math.max(most, within(columns, x) * within(rows, z + slope * x)), 0);
const edgesOf = (spans: readonly Flat[]) => spans.flatMap(([from, to]) => [from - 6, from + 6, to - 6, to + 6]);
const sunlit = (mould: Mould, [left, right]: Flat, [low, high]: Flat, y: number, [shade, lit]: readonly [string, string], shines: readonly Shine[]): void => {
    const sorted = (spots: number[]) => [...spots].sort((one, other) => one - other);
    const across = sorted([...Array.from({ length: 22 }, (_, step) => left + ((right - left) * step) / 21), ...shines.flatMap(({ columns }) => edgesOf(columns))]);
    const up = sorted([...Array.from({ length: 26 }, (_, step) => low + slope * left + ((high - low + slope * (right - left)) * step) / 25), ...shines.flatMap(({ rows }) => edgesOf(rows))]);
    const [dark, warm, deep] = [colourOf(shade), colourOf(lit), colourOf("#4a3420")];
    mould.wear({ kind: "paper", colour: "#ffffff" });
    mould.weave(across.length, up.length, (column, row) => {
        const x = across[column];
        const z = Math.min(high, Math.max(low, up[row] - slope * x));
        const base = blend(dark, deep, 0.12 + 0.1 * lumps(x / 210, z / 170, 3) + 0.2 * smooth(high - 150, high, z));
        mould.dye(blend(base, warm, shineAt(shines, x, z)));
        mould.corner(x, y, z, 0, 1, 0);
    });
};

const shinesOf = (isAlone: boolean): Shine[] => isAlone
    ? [{ columns: [[18, 112], [128, 222], [238, 332]], rows: [[236, 408], [430, 602]] }, { columns: [[1552, 1636], [1650, 1734], [1748, 1832]], rows: [[1180, 1330], [1350, 1500]] }]
    : [{ columns: [[70, 196], [214, 340]], rows: [[560, 1200]] }, { columns: [[1580, 1690], [1706, 1816]], rows: [[1300, 2000]] }];

const streaked = (print: Print, isAlone: boolean): void => {
    for (let grain = 0; grain < 150; grain++) {
        const [x, y, long] = [2100 * luck(grain, 1) - 90, 610 * luck(grain, 2), 160 + 520 * luck(grain, 3)];
        Object.assign(print, { strokeStyle: grain % 3 ? `rgba(62, 32, 14, ${0.08 + 0.1 * luck(grain, 4)})` : "rgba(255, 214, 150, 0.09)", lineWidth: 1.4 + 2.4 * luck(grain, 5), lineCap: "round" });
        print.beginPath();
        print.moveTo(x - long / 2, y);
        print.bezierCurveTo(x - long / 5, y + 7 * luck(grain, 6) - 3, x + long / 5, y - 7 * luck(grain, 7) + 3, x + long / 2, y + 4 * luck(grain, 8) - 2);
        print.stroke();
    }
    for (const [x, y, reach, tone, strength] of [[640, 40, 330, "232, 226, 206", 0.26], [1330, 34, 300, "232, 226, 206", 0.24], [980, 300, 420, "232, 226, 206", 0.08], [isAlone ? 1290 : 760, 34, 70, "58, 30, 14", 0.42]] as const) {
        const soft = print.createRadialGradient(0, 0, 0, 0, 0, reach);
        for (const [at, share] of [[0, 1], [0.5, 0.55], [1, 0]] as const) soft.addColorStop(at, `rgba(${tone}, ${strength * share})`);
        print.save();
        print.translate(x, y);
        print.scale(1, reach > 100 ? 0.24 : 0.4);
        print.fillStyle = soft;
        print.fillRect(-reach, -reach, reach * 2, reach * 2);
        print.restore();
    }
    for (const [grown, strength] of [[5, 0.14], [2, 0.12], [-2, 0.12]] as const)
        for (const home of [-40, 1490]) for (const [from, to] of [[0, 128], [146, 274], [292, 420]]) for (const [top, low] of [[150, 330], [352, 532]]) {
            const [one, other] = [from - grown, to + grown];
            print.fillStyle = `rgba(255, 206, 122, ${strength})`;
            print.beginPath();
            for (const [x, y] of [[one, top - grown], [other, top - grown], [other, low + grown], [one, low + grown]]) print.lineTo(home + x, y + (home > 0 ? 60 : 0) - slope * x);
            print.fill();
        }
    Object.assign(print, { strokeStyle: "rgba(66, 34, 16, 0.3)", lineWidth: 4 });
    print.beginPath();
    print.ellipse(1240, 372, 34, 32, 0, 0.4, 5.6);
    print.stroke();
};

const linesOf = (word: string): Flat[][] => Object.values(doodles).find((kind) => word in kind)![word].map((knots) => curveOf(knots, 6).map(({ x, y }): Flat => [(x - 50) * 1.2, (y - 58) * 1.2]));

const layClock = (mould: Mould): void => mould.within(moved(clock.x, clock.y, -20), () => {
    mould.lathe({ kind: "painted", colour: "#8a4f2c" }, 0, 0, 0, eased([[0, 0], [82, 0], [82, 14], [74, 18], [72, 10], [0, 10]], [0, 3, 5, 4, 1, 0]), 72);
    mould.lathe(gloss("#e3d5b4"), 0, 0, 10.4, [[0, 0, 0, 1], [73, 0, 0, 1]], 64);
    const hand = (turn: number, long: number, wide: number, z: number, skin: Skin) => mould.within(spun(turn), () => mould.slab(skin, [[[-wide, 8], [-wide * 0.6, -long], [wide * 0.6, -long], [wide, 8]]], z, 2.4, 1));
    for (let hour = 0; hour < 12; hour++) mould.within(placed(spun((hour / 12) * whole), moved(0, -61, 11)), () => mould.box(clay("#463527"), 0, 0, 0, hour % 3 ? 3 : 5, hour % 3 ? 8 : 14, 1.4, 0.6));
    hand(5.1, 34, 4.6, 12, clay("#33291f"));
    hand(1.3, 50, 3.4, 14.6, clay("#33291f"));
});

const layRoom = (place: Place, sheets: readonly Box[]): void => {
    const { toys } = place;
    const { loose } = toys;
    const isAlone = sheets.length === 1;
    const shines = shinesOf(isAlone);
    const wall = (px: number, row: number, out = 0): Vec => { const { x, z } = place.on(px, row, wallAway - out); return [x, out - wallAway, z]; };
    toys.floor = -60;
    sunlit(loose, [-110, 2030], [-4, 880], -wallAway, ["#94714a", "#f0be70"], shines);
    if (isAlone) {
        for (const [from, to] of [[-110, 420], [1500, 2030]] as const) {
            panelling(toys, "panels", from, to, -wallAway + 2, -6, 150, { size: 92, tones: ["#7f5230", "#875834"] });
            loose.box({ kind: "painted", colour: "#91613a" }, (from + to) / 2, -wallAway + 6, 148, to - from, 20, 12, 4);
        }
    }
    for (let slat = 0, y = -26; y < 640; slat++) {
        const deep = 96 + 22 * luck(slat, 4);
        loose.box({ kind: "painted", colour: of(["#9b6537", "#8f5c31", "#a26b3c"], slat) }, 960, y + deep / 2, -26, 2300, deep - 3, 26, 3);
        y += deep;
    }
    streaked(toys.print(-2, 0.4), isAlone);
    const [from, to] = [wall(-60, 142)[0], wall(1980, 142)[0]];
    loose.box({ kind: "painted", colour: "#8a5a32" }, (from + to) / 2, -wallAway + 8, wall(0, 147)[2], to - from, 18, 8, 3);
    for (let card = 0; card < 26; card++) {
        const [x, y, z] = wall((card < 13 ? 68 : 427) + card * 57, 139, 5);
        toys.copy(letterCard(String.fromCharCode(65 + card), of(crayons, card * 2)), placed(moved(x, y, z), spun(-0.05, 0), spun(0.07 * (luck(card, 7) - 0.5), 1)));
    }
    for (const [turn, { x, y, width, height }] of sheets.entries()) {
        place.flat(() => chalkBoard(loose, x, y, width, height, 11 + turn * 7, oak));
        chalkTray(loose, x + 60, 32, width - 120, width - 214, oak);
    }
    const [railX, end] = [place.on(250, 930, -239).x, place.on(1670, 930, -239).x];
    for (const [y, deep, low, high] of [[241, 44, 0, 5], [258, 9, 3, 9], [224, 9, 3, 7]] as const) loose.box({ kind: "painted", colour: "#7c4b28" }, (railX + end) / 2, y, low, end - railX, deep, high, 2.5);
    const pile = place.put(books(4), 88, 924, { size: 3.4, turn: 0.16 });
    toys.put(fruit(0), pile.x - 4, pile.y + 6, { z: 104 * pile.grown, size: 2.5 });
    place.put(pasteVolcano(), crater.x, 988, { size: 1.02, turn: -0.12 });
    const stand = place.at(wheel.x, 974);
    loose.within(placed(moved(stand.x, stand.y, 0), sized(stand.grown)), () => {
        loose.box({ kind: "painted", colour: "#c98f4c" }, 0, -4, 0, 128, 58, 7, 3);
        for (const side of [-1, 1]) loose.tube({ kind: "painted", colour: "#b57a3c" }, [[side * 40, -24, 5], [side * 4, -24, 66]], 4.6, 10);
        loose.lathe(gloss("#c4574a"), 48, 16, 7, eased([[0, 0], [10, 0], [13, 9], [11, 9], [9, 4], [0, 4]], [0, 1, 1, 1, 1, 0]), 24);
        for (let seed = 0; seed < 7; seed++) loose.ball(clay(of(["#d8b060", "#a5763a", "#8f9a4a"], seed)), 48 + 6 * Math.cos(seed * 2.4), 16 + 6 * Math.sin(seed * 2.4), 13.6, 2.6, 2, 1.8);
    });
    if (!isAlone) {
        place.put(schoolBones(), 1866, 934, { size: 1.18, turn: 0 });
        return toys.light([140, 330, 260], 520, "#ffc27a", 0.5);
    }
    place.put(globe(), 1862, 948, { size: 3.1, tint: "#7f5230" });
    place.put(schoolBones(), 1680, 858, { size: 3.86 });
    place.put(houseplant(0), 1858, 850, { size: 2.9, tint: "#4f7f8a" });
    place.flat(() => layClock(loose), 0);
    for (const [word, px, row, turn, tone, back] of [["Rocket", 104, 336, -0.06, "#3f74b8", "#7fa65a"], ["Snail", 282, 398, 0.05, "#c4553a", "#5f9450"], ["Cactus", 1846, 548, 0.045, "#4f8745", "#d9a94a"]] as const)
        place.flat(() => loose.within(placed(moved(px, row, 3), spun(turn)), () => crayoned(loose, linesOf(word), tone, back)), wallAway);
    const hooks = wall(196, 556, 2);
    toys.put(coatStand(1), hooks[0], hooks[1], { z: hooks[2] - 66 * 2.5, size: 2.5, tint: "#8a5a32", other: "#a84a3c" });
    leafGarland(loose, [wall(-20, 166, 6), wall(110, 206, 10), wall(250, 212, 10), wall(376, 164, 6)]);
    leafGarland(loose, [wall(1548, 166, 6), wall(1660, 204, 10), wall(1800, 208, 10), wall(1940, 160, 6)], undefined, 4);
    toys.light([160, 260, 420], 620, "#ffc27a", 0.62);
    toys.light([1760, 280, 380], 460, "#ffc68a", 0.4);
};

export const drawClass = (context: Paint, sheets: readonly Box[]): boolean => room.layer(context, "drawAndGuess", sheets.length === 1 ? "class one" : "class two", (place) => layRoom(place, sheets));

const second = flatToy("class second hand", [24, 136], (mould) => { mould.slab(gloss("#c4382f"), [[[-2.6, 20], [-1.1, -56], [1.1, -56], [2.6, 20]]], 0, 2.6, 1); mould.ball(gloss("#c4382f"), 0, 0, 2, 6, 6, 3); });
const wheelOf = flatToy("class wheel", [120, 120], (mould) => runWheel(mould, 48));
const runner = (pose: number): Wanted => ({ key: `class hamster ${pose}`, box: [76, 70, 14], floats: true, build: standing((toys) => toys.put(hamster(pose), 0, 0, { size: 1.24, z: 0 }), 0.1) });
const runners = [0, 1, 2, 3, 4].map(runner);
const dart: Wanted = { key: "class plane", box: [150, 110], floats: true, build: standing((toys) => toys.copy(paperPlane(), placed(spun(0.28, 0), spun(-0.12, 1), sized(1.3))), 0.62) };
export const slate = (context: Paint, box: Box): boolean => {
    let isDrawn = false;
    inMood(room.mood, () => (isDrawn = showToy(context, slateToy(box), box.x + box.width / 2, box.y + box.height / 2)));
    return isDrawn;
};

const slateToy = ({ width, height }: Box): Wanted => flatToy(`class slate ${width}`, [width + 12, height + 12], (mould) => slateOf(mould, width, height, "#b07a40"));
const run = { turn: 0, at: 0, speed: 0 };
export const stirClass = (context: Paint, now: number, isAlone: boolean, isBusy: boolean, endedAt: number | null, slates: readonly Box[]): void => {
    const passed = Math.min(60, Math.max(0, now - run.at));
    run.at = now;
    run.speed += ((isBusy ? 1 : 0) - run.speed) * Math.min(1, passed / 260);
    run.turn += (run.speed * passed) / 210;
    inMood(room.mood, () => {
        keepToys(context, [dart, ...slates.map(slateToy)], 1, true);
        showToy(context, wheelOf, wheel.x, wheel.y, { turn: -run.turn });
        const pose = run.speed < 0.12 ? 4 : Math.floor(run.turn * 2.6) % 4;
        showToy(context, runners[pose], wheel.x + 3 * run.speed, wheel.y + 40 - (pose < 4 ? 1.6 * Math.abs(Math.sin(run.turn * 4)) : 0), { others: () => runners });
        if (isAlone) showToy(context, second, clock.x, clock.y, { turn: (Math.floor(now / 1000) * Math.PI) / 30 + 0.1 * ease((now % 1000) / 180) });
        const flown = endedAt === null ? 2 : (now - endedAt - 200) / 3200;
        if (flown > 0 && flown < 1) showToy(context, dart, 2060 * flown - 80, 80 + 260 * (flown - 0.5) ** 2, { turn: 0.26 * (2 * flown - 1) });
    });
    drawPlume(context, "#ffdfb8", crater.x, crater.y, now, 0.6, { strong: isBusy ? 0.35 : 0.5, wind: 0.4 });
    context.save();
    context.fillStyle = "#ffe9bd";
    for (let mote = 0; mote < (isAlone ? 34 : 14); mote++) {
        const [home, high, slow] = [luck(mote, 31), luck(mote, 32), 0.5 + luck(mote, 33)];
        const [x, y] = [(isAlone && mote % 3 === 2 ? 1560 : 14) + home * 350 + 16 * Math.sin((now / 2600) * slow + mote), (isAlone ? 220 : 80) + ((high * 460 + now * 0.006 * slow) % (isAlone ? 460 : 110))];
        context.globalAlpha = 0.16 + 0.34 * (0.5 + 0.5 * Math.sin((now / 900) * slow + mote * 1.7));
        context.beginPath();
        context.arc(x, y, 1.3 + 1.5 * luck(mote, 34), 0, whole);
        context.fill();
    }
    context.restore();
};

import type { Rectangle } from "../../Contract.ts";
import type { Paint } from "../../Scenery.ts";
import { alpha, drawGlow } from "../../Theme.ts";
import { playingArm, strokeOf, violin } from "../Ballroom.ts";
import type { Player } from "../Ballroom.ts";
import { horse } from "../Beasts.ts";
import { mixed } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import type { Look } from "../Folk.ts";
import { guest, hat } from "../Folk.ts";
import { cup, dish, draped } from "../Indoors.ts";
import { sheep } from "../IsleModels.ts";
import { cake } from "../Kitchen.ts";
import { flower, tuft } from "../Models.ts";
import type { Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { blossom, heaped, strung } from "../Outdoors.ts";
import { every, luck, skin, whole } from "../Props.ts";
import type { Mood } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToyLayer, inMood, keepToys } from "../Toys.ts";
import { showToy } from "../Front.ts";
import { barrelBar, cakeSplat, cakeTrolley, candlesOf, cannedCar, clothed, creamPie, feastTable, hayCart, keg, pieSplat, posy, strawSeat, tableHigh, tieredCake } from "../Wedding.ts";

const evening: Partial<Mood> = { tint: [1.12, 0.98, 0.79], dome: [0.33, 0.33, 0.43], pool: [960, 610, 1260, 0.8], front: 2.4, contrast: 1.07, richness: 1.1 };
const petals = ["#c9747c", "#e3c9a2", "#b9566a", "#d9a08e"];
const cloths = [["#8fa283", "#b9737a"], ["#b98078", "#8fa283"]] as const;
const [couple, cakeAt, cart] = [{ x: 952, front: 147, high: 44, half: 44 }, { x: 1236, y: 128 }, { x: 530, y: 112, long: 330 }];
const poles = [322, 738, 1184, 1640];
const bulbs = { z: 119, sag: 15, size: 1.8 };

const layFloor = (toys: Diorama): void => {
    const { loose } = toys;
    for (let row = 0, y = -60; y < 1100; row++) {
        const deep = 58 + 12 * luck(row, 1);
        for (let piece = 0, x = -40 - 420 * luck(row, 2); x < 1960; piece++) {
            const long = 420 + 300 * luck(row, piece + 3);
            loose.box(skin("wood", mixed("#94704f", "#81603f", luck(row, piece + 7))), x + long / 2, y + deep / 2, -14, long - 1.3, deep - 1.3, 14, 1.1);
            x += long;
        }
        y += deep;
    }
    const print = toys.print(-1, 0.5);
    print.save();
    print.translate(960, 604);
    print.scale(1, 0.94);
    print.lineCap = "round";
    const strand = (way: number, from: number, to: number) => {
        print.beginPath();
        for (let step = 0; step <= 12; step++) {
            const turn = from + ((to - from) * step) / 12;
            const reach = 218 + way * 25 * Math.sin(turn * 10);
            print.lineTo(Math.cos(turn) * reach, Math.sin(turn) * reach);
        }
    };
    const crossing = Math.PI / 10;
    for (const isOver of [false, true]) for (let knot = 0; knot < 20; knot++) {
        strand((knot % 2 ? 1 : -1) * (isOver ? 1 : -1), (knot - 0.5) * crossing, (knot + 0.5) * crossing);
        print.lineCap = "butt";
        if (isOver) { print.globalCompositeOperation = "destination-out"; print.lineWidth = 26; print.strokeStyle = "#000000"; print.stroke(); print.globalCompositeOperation = "source-over"; }
        print.lineWidth = 17;
        print.strokeStyle = alpha("#452b18", 0.3);
        print.stroke();
        print.lineWidth = 9;
        print.strokeStyle = alpha("#c69a68", 0.22);
        print.stroke();
    }
    for (const [reach, wide] of [[272, 5], [162, 4]]) { print.beginPath(); print.arc(0, 0, reach, 0, whole); print.lineWidth = wide; print.strokeStyle = alpha("#452b18", 0.26); print.stroke(); }
    print.fillStyle = alpha("#c69a68", 0.22);
    print.strokeStyle = alpha("#452b18", 0.3);
    print.lineWidth = 5;
    for (const turn of [0, 2.1, -2.1]) {
        print.save();
        print.rotate(turn);
        print.beginPath();
        print.moveTo(0, -10);
        print.bezierCurveTo(-64, -48, -44, -112, 0, -84);
        print.bezierCurveTo(44, -112, 64, -48, 0, -10);
        print.fill();
        print.stroke();
        print.restore();
    }
    print.beginPath();
    print.moveTo(0, 12);
    print.quadraticCurveTo(4, 60, 34, 92);
    print.stroke();
    print.restore();
    for (const [top, share] of [[236, 0.2], [470, 0.23], [704, 0.19]]) {
        const shine = print.createLinearGradient(20, 0, 640, 0);
        shine.addColorStop(0, alpha("#ffd08a", share));
        shine.addColorStop(1, alpha("#ffd08a", 0));
        print.fillStyle = shine;
        for (const wider of [0, 5, 10]) {
            print.globalAlpha = 0.4;
            print.beginPath();
            for (const [x, y] of [[20, top + wider], [660, top + 190 + wider], [660, top + 360 - wider], [20, top + 170 - wider]]) print.lineTo(x, y);
            print.fill();
        }
        print.globalAlpha = 1;
    }
    for (let petal = 0; petal < 64; petal++) {
        const [x, y] = [560 + 800 * luck(petal, 1), 158 + 74 * luck(petal, 2) ** 2.4];
        loose.within(placed(moved(x, y, 0.3), spun(luck(petal, 3) * whole)), () => loose.ball(skin("clay", petals[petal % 4]), 0, 0, 0, 4.4, 2.8, 1));
    }
};

const layMeadow = (toys: Diorama): void => {
    const { loose } = toys;
    for (const [x, y, wide, deep] of [[136, 30, 372, 236], [1784, 30, 288, 236], [-10, 640, 58, 1000], [1930, 640, 58, 1000]]) loose.box(skin("grass", "#6b8d4b"), x, y, -12, wide, deep, 12.8, 0.6);
    for (let place = 0; place < 150; place++) {
        const [side, along] = [place % 2, luck(place, 1)];
        const isEdge = place % 5 > 1;
        const [x, y] = isEdge ? [side ? 1904 + 14 * luck(place, 2) : 3 + 13 * luck(place, 2), 170 + 900 * along] : [side ? 1656 + 250 * along : 10 + 290 * along, 84 + 58 * luck(place, 3)];
        toys.put(place % 3 ? tuft() : flower(place % 2), x, y, { size: 0.7 + 0.5 * luck(place, 4), turn: luck(place, 5) * whole, tint: place % 3 ? mixed("#6f9450", "#8aa858", luck(place, 6)) : ["#e6d3a8", "#c9747c", "#d9b14e"][place % 4 % 3] });
    }
    for (const [x, y, wide, deep] of [[164, 149, 316, 6], [1786, 149, 292, 6], [20, 640, 5, 980], [1900, 640, 5, 980]]) loose.box(skin("wood", "#6d4c33"), x, y, -4, wide, deep, 6.4, 1.8);
    for (const x of [10, 1910]) for (const y of [330, 565, 800, 1035]) {
        loose.post(skin("wood", "#8d6846"), x, y, 0, 5, 150, 1.6);
        for (let turn = 0; turn < 9; turn++) blossom(loose, skin("clay", petals[turn % 4]), x + Math.cos(turn * 2.4) * 4, y + 4 + Math.sin(turn * 2.4) * 2, 60 + turn * 2.4, 4.4);
    }
};

const laySwag = (toys: Diorama, from: number, to: number, y: number, high: number, drop: number): void => {
    const { loose } = toys;
    const count = Math.round((to - from) / 5);
    for (let place = 0; place <= count; place++) {
        const share = place / count;
        const [x, z] = [from + (to - from) * share, high - 4 * drop * share * (1 - share)];
        loose.within(placed(moved(x, y, z), spun(luck(place, from) * 3)), () => loose.ball(skin("foliage", mixed("#5a7d45", "#7c9a58", luck(place, 3))), 0, 0, 0, 5, 2.6, 2.6));
        if (place % 4 === 1) blossom(loose, skin("clay", petals[place % 3]), x, y + 2.4, z + 1, 3.6);
    }
};

const layHead = (toys: Diorama): void => {
    const { loose } = toys;
    loose.sheet(skin("cloth", "#c2ab84"), 260, 5, (across, down) => [310 + across * 1342, 82 + 4.4 * Math.sin(across * 214) + 2 * Math.sin(across * 77), 130 * (1 - down)], -1);
    for (const x of poles) {
        const isOuter = x === poles[0] || x === poles[3];
        loose.post(skin("wood", "#94704c"), x, 145, 0, 5, 122, 1.8);
        loose.tube(skin("cloth", "#b9737a"), every(40, (step): Vec => [x + Math.cos(step * 0.7) * 5.4, 145 + Math.sin(step * 0.7) * 5.4, 4 + step * 2.9]), 1.5, 5);
        for (let turn = 0; turn < 12; turn++) blossom(loose, skin("clay", petals[turn % 4]), x + Math.cos(turn * 2.4) * 6, 148 + Math.sin(turn * 2.4) * 3, 74 + turn * 1.5, 4.6);
        if (!isOuter) continue;
        const way = x < 960 ? 1 : -1;
        loose.sheet(skin("cloth", "#cdb78f"), 40, 16, (across, down) => {
            const wide = down < 0.6 ? 112 - 86 * Math.sin((down / 0.6) * (Math.PI / 2)) : 26 + 20 * ((down - 0.6) / 0.4);
            return [x + way * (4 + across * wide), 138 + 3.6 * Math.sin(across * 17) * (0.3 + wide / 90), 122 * (1 - down)];
        }, way > 0 ? -1 : 1);
        loose.tube(skin("cloth", "#b9737a"), [[x - 2 * way, 143, 48], [x + 16 * way, 144.5, 45], [x + 32 * way, 140, 47]], 2.6, 7);
    }
    for (let span = 0; span < 3; span++) strung(toys, [poles[span], 146, bulbs.z], [poles[span + 1], 146, bulbs.z], "bulbs", { sag: bulbs.sag, size: bulbs.size, tones: ["#ffcf7a"], seed: span });

    toys.put(hayCart(cart.long), cart.x, cart.y);
    for (const [x, y, z, turn] of [[-108, -4, 23, 0.08], [-4, -6, 23, -0.05], [104, -4, 23, 0.04], [-52, -8, 36, -0.1], [58, -9, 36, 0.12]]) strawSeat(toys, cart.x + x, cart.y + y, z, 1.6, turn);

    const { x, front, high, half } = couple;
    clothed(loose, x, front - 22, 420, 44, high, "#d3c29c", "#8fa283", 3, (along) => 0.84 * Math.exp(-((along / half) ** 6)));
    loose.box(skin("clay", "#2b1d18"), x, front - 22, 0, 2 * half + 50, 18, high - 5, 1);
    for (const way of [-1, 1]) for (const [from, to] of [[56, 128], [128, 202]]) laySwag(toys, x + way * (way > 0 ? from : to), x + way * (way > 0 ? to : from), front + 1, high - 3, 13);
    for (const [bunch, [along, size]] of [[-176, 1.2], [-6, 1.3], [170, 1.15]].entries()) toys.put(posy(bunch), x + along, front - 26, { z: high, size });
    for (const [along, meal] of [[-120, 13], [-62, 9], [54, 8], [116, 13]]) toys.put(dish(meal), x + along, front - 20, { z: high, size: 1.15, turn: along });
    for (const [along, tint] of [[-92, "#8f3040"], [-36, "#d9b661"], [28, "#d9b661"], [84, "#8f3040"]] as const) toys.put(cup(3), x + along, front - 25, { z: high, size: 1.2, tint });
    toys.put(hat("top"), x + 146, front - 16, { z: high, size: 1.5, tint: "#3a3640", turn: 0.4 });

    loose.within(moved(cakeAt.x, cakeAt.y), () => draped(loose, skin("cloth", "#b98078"), (turn) => [Math.cos(turn) * 42, Math.sin(turn) * 15], 20, 19, 13, 1.6));
    toys.put(tieredCake(), cakeAt.x, cakeAt.y, { z: 20, size: 0.98 });

    const bar = { x: 1466, y: 122, z: 36 };
    guest(toys, { shirt: "#e0d3ba", trousers: "#4a4048", head: "flat", hat: "#6b5a48", beard: "full", hair: "#a55f3d", apron: "#7f9a74", arms: "carry", up: 0.5 }, bar.x + 30, bar.y - 17, { size: 2, z: -8, turn: -0.1 });
    toys.put(barrelBar(280), bar.x, bar.y);
    keg(toys, bar.x - 104, bar.y + 2, bar.z, 1.9);
    for (const [along, out] of [[-62, 8], [-44, 12], [-30, 4], [-12, 11], [62, 12]]) toys.put(cup(5), bar.x + along, bar.y + out, { z: bar.z, size: 1.45, turn: along });
    for (const [along, tone] of [[84, "#4c6b45"], [98, "#6b3a3f"], [112, "#4c6b45"]] as const) loose.lathe(skin("glass", tone), bar.x + along, bar.y + 2 - (along % 3) * 3, bar.z, eased([[0, 0], [6, 0], [6, 17], [2.2, 24], [2.2, 33], [0, 33]], [0, 1, 5, 4, 0.8, 0]), 18);
    heaped(loose, ["#d9b14e", "#cfa03c", "#94a84e"], bar.x + 24, bar.y + 12, bar.z, 11, 7, 4.4, 9, 1);

    cannedCar(toys, 184, 106, 1.5, "#4f7a78");
    toys.put(horse(3, "stand"), 1774, 112, { size: 1.55, turn: Math.PI - 0.16 });
    toys.put(hat("straw"), 1752, 110, { z: 54, size: 1.05, tint: "#c9a45a", turn: 0.3 });
    toys.put(sheep(1), 1690, 136, { size: 1.5, turn: 0.3 });
    toys.put(sheep(2), 1862, 138, { size: 1.5, turn: 2.8 });
    for (const [at, power] of [[530, 1], [952, 0.9], [1236, 0.8], [1470, 1]]) toys.light([at, 176, 90], 300, "#ffc070", power);
};

interface Seat {
    x: number;
    turn: number;
    look: Look;
    pace: number;
    player?: Player;
    holds?: (mould: Diorama["loose"]) => void;
}
const size = 1.9;
const fiddler = (coat: string, flesh: string, turn: number): Player => ({ part: "violin", coat, skin: flesh, size, turn });
const drum = (mould: Diorama["loose"]): void => mould.within(placed(moved(5, 11, 9.6), spun(0.2), spun(-Math.PI / 2 + 0.3, 0)), () => {
    mould.lathe(skin("wood", "#7d4a2f"), 0, 0, -3, eased([[9, 0], [10.4, 0], [10.4, 5], [9, 5]], 0.6), 32);
    mould.lathe(skin("paper", "#e0cba0"), 0, 0, 0, eased([[0, 1.4], [9.6, 1.2]], 0), 32);
});
const squeezed = (mould: Diorama["loose"]): void => {
    for (let fold = 0; fold < 9; fold++) mould.box(skin("cloth", fold % 2 ? "#8f3a36" : "#b3524a"), (fold - 4) * 1.7, 10.4, 5 + 0.3 * Math.abs(fold - 4), 1.8, fold % 2 ? 6 : 7.4, fold % 2 ? 7 : 8.4, 0.6);
    for (const side of [-1, 1]) mould.box(skin("wood", "#5e3a26"), side * 8.6, 10.4, 4.6, 2.4, 8, 9, 1);
};
const band: readonly Seat[] = [
    { x: 416, turn: 0.3, pace: 190, player: fiddler("#5d7a62", "#ecb98f", 0.3), look: { shirt: "#5d7a62", trousers: "#5a4a42", head: "flat", hat: "#7a6650", beard: "full", hair: "#c5beb4", skin: "#ecb98f" } },
    { x: 494, turn: 0.06, pace: 260, holds: squeezed, look: { shirt: "#a8545c", wears: "dress", trousers: "#a8545c", head: "curls", hair: "#a55f3d", skin: "#f7d0ae", hands: [[[9.6, 4, 9], [10, 9.6, 7.6]], [[9.6, 4, 9], [10, 9.6, 7.6]]] } },
    { x: 572, turn: -0.12, pace: 150, player: fiddler("#4f6d8a", "#f7d0ae", -0.12), look: { shirt: "#4f6d8a", trousers: "#4a4048", head: "ponytail", hair: "#77492d", skin: "#f7d0ae" } },
    { x: 648, turn: -0.3, pace: 210, holds: drum, look: { shirt: "#c09a5a", trousers: "#55604a", head: "short", hair: "#33292b", glasses: true, skin: "#cf9364", hands: [[[9, 5, 9], [0.6, 14.4, 10.6]], [[10, 3, 10], [11.6, 10, 14]]] } },
];
const seated = moved(0, 0, -8.8);
const players = band.map(({ look, turn, holds, player }, at): Wanted => ({ key: `feast band ${at}`, box: [92, 104, 12], floats: true, build: (toys) => {
    guest(toys, { ...look, legs: "sit", ...(player && { hands: [[[3, 0, 10], [0, 0, 8]], [[8.6, 7.4, 9.8], [10.6, 13.8, 15.4]]] }) }, 0, 0, { size, turn, z: 0, cell: 1.7 });
    const own = placed(sized(size, size * toys.squash, size * toys.squash), spun(turn));
    if (player) toys.copy(violin(), placed(own, moved(2.2, 5, 17.4), spun(-0.72), spun(0.04, 0)));
    if (holds) toys.loose.within(own, () => holds(toys.loose));
} }));
const arms = band.map(({ player }, at): Wanted | null => player ? { key: `feast arm ${at}`, box: [92, 60, 26], floats: true, build: ({ loose, squash }) => loose.within(placed(sized(size, size * squash, size * squash), spun(player.turn), seated), () => playingArm(loose, player, 0)) } : null);

const hiders = every(3, (pose): Wanted => ({ key: `feast couple ${pose}`, box: [104, 66, 10], floats: true, build: (toys) => {
    const { loose } = toys;
    const [hers, his] = [[-0.55, -0.4], [0.4, 0.6], [0.75, -0.75]][pose];
    guest(toys, { wears: "dress", legs: "floor", shirt: "#e0d5be", trousers: "#e0d5be", head: "bun", hair: "#a55f3d", skin: "#f7d0ae", arms: "lap", up: 0.55 }, -19, 0, { size: 1.5, turn: hers, z: 0, cell: 1.5 });
    guest(toys, { legs: "floor", shirt: "#3f4454", trousers: "#3f4454", head: "short", hair: "#33292b", skin: "#ecb98f", arms: "lap", up: 0.55 }, 19, 1, { size: 1.5, turn: his, z: 0, cell: 1.5 });
    loose.within(placed(moved(-19, 0), spun(hers)), () => {
        loose.sheet(skin("cloth", "#e6dcc8"), 16, 8, (across, down) => { const turn = Math.PI * (1.08 + 0.84 * across); const reach = 10.4 + 5 * down; return [Math.cos(turn) * reach, Math.sin(turn) * reach - 1, 38 - 24 * down ** 1.4]; });
        for (let bud = 0; bud < 7; bud++) blossom(loose, skin("clay", petals[bud % 3]), Math.cos((bud / 7) * Math.PI + 3.14) * 9, Math.sin((bud / 7) * Math.PI + 3.14) * 6 + 2, 37, 2.6);
    });
    loose.within(placed(moved(19, 1), spun(his)), () => { for (const side of [-1, 1]) loose.ball(skin("cloth", "#b3434c"), side * 3, 8.6, 13.6, 3.2, 1.6, 2.2); });
} }));

interface Food {
    pie: Wanted;
    splats: readonly Wanted[];
    burst: Wanted;
}
export const creamy = "#e3d3b2";
const foods = new Map<string, Food>();
const foodOf = (colour: string): Food => {
    const known = foods.get(colour);
    if (known) return known;
    const food = {
        pie: { key: `feast pie ${colour}`, box: [54, 54, 4] as const, build: ({ loose }: Diorama) => creamPie(loose, colour) },
        splats: every(3, (shape): Wanted => ({ key: `feast splat ${colour} ${shape}`, box: [98, 98, 4], build: ({ loose }) => pieSplat(loose, colour, shape * 7 + 2) })),
        burst: { key: `feast burst ${colour}`, box: [330, 330, 16] as const, build: ({ loose }: Diorama) => cakeSplat(loose, colour) },
    };
    foods.set(colour, food);
    return food;
};
const served: Wanted = { key: "feast cake", box: [104, 104, 10], build: (toys) => toys.put(cake(), 0, 0, { z: 0, size: 0.86 }) };
const trolley: Wanted = { key: "feast trolley", box: [164, 140, 12], build: cakeTrolley };

export const showPie = (context: Paint, colour: string, x: number, y: number, reach: number, turn: number): boolean => showToy(context, foodOf(colour).pie, x, y, { size: reach / 18, turn });
export const showCake = (context: Paint, x: number, y: number, grown: number): boolean => showToy(context, served, x, y, { size: grown });
export const showTrolley = (context: Paint, x: number, y: number): boolean => showToy(context, trolley, x, y + 20);
export const showSplat = (context: Paint, colour: string, x: number, y: number, reach: number, seed: number): boolean => {
    const { splats, burst } = foodOf(colour);
    return reach > 64 ? showToy(context, burst, x, y, { size: reach / 130 }) : showToy(context, splats[Math.floor(Math.abs(seed)) % 3], x, y, { size: reach / 36 });
};

export const drawFeast = (context: Paint, tables: readonly Rectangle[], colours: readonly string[], now: number, scared: number): boolean => {
    if (!drawToyLayer(context, "foodFight", `feast ${JSON.stringify(tables)}`, (toys) => {
        layFloor(toys);
        layMeadow(toys);
        layHead(toys);
        for (const [place, { x, y, width, height }] of tables.entries()) feastTable(toys, x, y, width, height, cloths[place % 2][0], cloths[place % 2][1], place);
    }, evening)) return false;
    keepToys(context, [served, trolley, ...[creamy, ...colours].flatMap((colour) => { const { pie, splats, burst } = foodOf(colour); return [pie, ...splats, burst]; })], 1, true);
    inMood(evening, () => {
        keepToys(context, [...players, ...arms.filter((arm) => arm !== null), ...hiders], 1, true);
        for (const [at, { x, pace, player }] of band.entries()) {
            const sway = 0.05 * Math.sin(now / 380 + at * 1.7);
            const y = 129 - 1.6 * Math.abs(Math.sin(now / 380 + at * 1.7));
            showToy(context, players[at], x, y - 17, { turn: sway });
            const arm = arms[at];
            if (!player || !arm) continue;
            const [slideX, slideY] = strokeOf(player);
            const stroke = 1.7 * Math.sin(now / pace);
            showToy(context, arm, x + slideX * stroke, y - 17 + slideY * stroke, { turn: sway });
        }
        const peep = Math.min(1, Math.max(0, (now - scared) / 500 - 2)) * (0.86 + 0.14 * Math.sin(now / 700));
        context.save();
        context.beginPath();
        context.rect(couple.x - couple.half - 4, couple.front - 32, 2 * couple.half + 8, 33);
        context.clip();
        showToy(context, hiders[Math.floor(now / 2300) % 3], couple.x, couple.front - 1 + 30 * (1 - peep));
        context.restore();
    });
    context.save();
    context.globalCompositeOperation = "lighter";
    for (let span = 0; span < 3; span++) for (let place = 0; place < 10; place++) {
        const share = (place + 0.5) / 10;
        context.globalAlpha = 0.34 + 0.08 * Math.sin(now / 700 + place * 2.4 + span);
        drawGlow(context, poles[span] + (poles[span + 1] - poles[span]) * share, 151 - 0.75 * (bulbs.z - 4 * bulbs.sag * share * (1 - share)), 40, "#ffb75c");
    }
    for (const [place, { x, y, width, height }] of tables.entries()) for (const [candleX, candleY, high] of candlesOf(x, y, width, height, place)) {
        context.globalAlpha = 0.42 + 0.1 * Math.sin(now / 90 + candleX) + 0.06 * Math.sin(now / 41 + candleY);
        drawGlow(context, candleX, candleY - 0.75 * (tableHigh + high + 5), 26, "#ffb040");
    }
    context.restore();
    return true;
};

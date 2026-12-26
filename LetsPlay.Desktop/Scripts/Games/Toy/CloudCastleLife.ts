import type { Point } from "../Contract.ts";
import { clamp } from "../Geometry.ts";
import type { Paint, Spot } from "../Scenery.ts";
import { glint, line, shade } from "../Scenery.ts";
import { drawGlow, ease } from "../Theme.ts";
import type { Stir } from "../TreasureTrail/Boards/Board.ts";
import { gustAt, placing, snore } from "../TreasureTrail/Boards/Pieces.ts";
import { pig, rabbit, swan } from "./Beasts.ts";
import { clay, gloss } from "./Clay.ts";
import { cloth, cloudToy, cotton, dragonHead, gilded, wood } from "./CloudCastleModels.ts";
import { pennant } from "./CourtLand.ts";
import type { Look } from "./Folk.ts";
import { person } from "./Folk.ts";
import { splined } from "./Front.ts";
import { butterfly, millSails } from "./GardenLand.ts";
import { basket } from "./Indoors.ts";
import { gull, sheep } from "./IsleModels.ts";
import { boat, curve } from "./Models.ts";
import type { Mould, Vec } from "./Mould.ts";
import { eased, moved, placed, sized, spun } from "./Mould.ts";
import { whole } from "./Props.ts";
import { drawPlume, drawPuff, steam } from "./Smoke.ts";
import type { Box, Build, Wanted } from "./Toys.ts";
import { drawToy, hasToys } from "./Toys.ts";
import { heart } from "./TrailToys.ts";

type Thing = Omit<Wanted, "key">;
const [cream, dark, blush] = ["#fff1d6", "#4a4860", "#ff9db8"];
const afloat = (box: Box, shape: Build, lean = 0, size = 1): Thing => ({ box, floats: true, build: (toys) => toys.facing(0, 0, 0, () => toys.loose.within(placed(spun(lean, 0), sized(size)), () => shape(toys))) });
const stands = (mould: () => Mould, size: number, turn = 0, box: Box = [56, 52, 14, 5]): Thing => ({ box, build: (toys) => toys.put(mould(), 0, 0, { size, turn, z: 0 }) });
const child = (each: number, arms: Look["arms"], turn: number): Thing => stands(() => person({ build: 0, arms, ...(each ? { shirt: "#e8a05c", trousers: "#5f7fa8", head: "cap", hat: "#6f93c4" } : { shirt: "#9a86d8", trousers: "#f0e2c8", head: "straw", hat: "#f2d489" }) }), 0.86, turn);
const gored = (mould: Mould, gores: number, tones: readonly string[], spotOf: (turn: number, along: number, full: number) => Vec): void => {
    for (let gore = 0; gore < gores; gore++) mould.sheet(clay(tones[gore % tones.length]), 6, 22, (across, along) => spotOf(((gore + across) / gores) * whole, along, 1 + 0.045 * Math.sin(Math.PI * across)));
};
const cords = (mould: Mould, spots: readonly (readonly [Vec, Vec])[]): void => spots.forEach((spot) => mould.tube(cloth("#c9ac84"), spot, 0.8, 5));
const guard = (shirt: string, turn: number, asleep = false): Thing => ({ box: [64, 70, 20, 6], build: (toys) => {
    toys.put(person({ shirt, trousers: "#efe2c8", head: "hard", hat: "#d5dbe3", arms: "rest", asleep }), 0, 0, { size: 0.72, turn, z: 0 });
    toys.loose.tube(wood("#b98554"), [[12, 4, 0], [13, 3, 54]], 1.3, 7);
    toys.loose.lathe({ kind: "metal", colour: "#dfe5ec" }, 13, 3, 52, eased([[0, 0], [3.4, 2], [0, 14]], 0.8), 10);
} });
const winged = (lift: number, heading: number): Thing => afloat([104, 104], (toys) => toys.loose.within(spun(heading), () => {
    toys.copy(pig(0), moved(0, 0, -14));
    for (const side of [-1, 1]) {
        toys.loose.within(placed(moved(-1, side * 6, 5), spun(side * lift, 0)), () => {
            for (let feather = 0; feather < 5; feather++) toys.loose.within(spun(side * (feather * 0.17 - 0.1)), () => toys.loose.ball(clay(feather % 2 ? "#f3e8da" : "#fff8ec"), -feather * 3.4, side * (13 - feather * 1.2), 0, 3.6, 12 - feather * 1.3, 1.5));
        });
        toys.loose.ball(gilded, 17, side * 3.8, 9.6, 3, 3, 3);
    }
}), 1.16, 1.62);
const kite = (tone: string, light: string): Thing => afloat([56, 72], ({ loose }) => {
    for (const [colour, tip, wing] of [[light, -30, 21], [tone, -30, -21], [tone, 29, 21], [light, 29, -21]] as const) loose.sheet(cloth(colour), 6, 6, (across, down) => [wing * across * (1 - down), -6 + (tip + 6) * down, 2 + 4 * Math.sin(Math.PI * Math.min(1, across + down)) * (1 - down)]);
    for (const spar of [curve([0, -31, 2], [0, 0, 5], [0, 30, 2], 7), curve([-22, -6, 1], [0, -6, 6], [22, -6, 1], 7)]) loose.tube(wood("#c98f55"), spar, 1.2, 6);
});

const things: Record<string, Thing> = {
    sails: afloat([256, 256], millSails(0)),
    balloon: afloat([120, 190, -16], (toys) => {
        toys.loose.within(moved(0, 0, 28), () => {
            gored(toys.loose, 12, ["#f08a98", cream, "#7fc6ee", cream], (turn, down, full) => {
                const reach = full * (13 * down ** 3 + 50 * Math.sin(Math.PI * down ** 0.82));
                return [Math.cos(turn) * reach, Math.sin(turn) * reach, 50 - 118 * down ** 1.6];
            });
            cords(toys.loose, [0, 1, 2, 3, 4, 5].map((rope) => [[Math.cos(rope * 1.05) * 13, Math.sin(rope * 1.05) * 13, -66], [Math.cos(rope * 1.05) * 16, Math.sin(rope * 1.05) * 16, -96]]));
            toys.copy(basket(4), moved(0, 0, -110));
            toys.copy(person({ build: 0, arms: "wave", shirt: "#7fb2a0", head: "flat", hat: "#c98f6a" }), placed(moved(0, 0, -106), sized(0.62)));
        });
    }, 1.24, 0.92),
    airship: afloat([140, 132, 4], (toys) => {
        gored(toys.loose, 10, ["#6fb6e8", cream], (turn, along, full) => {
            const reach = full * 25 * Math.sin(Math.PI * along) ** 0.7;
            return [-52 * Math.cos(Math.PI * along), Math.cos(turn) * reach, 32 + Math.sin(turn) * reach];
        });
        toys.loose.ball(gilded, 52, 0, 32, 3.4, 5, 5);
        for (let fin = 0; fin < 4; fin++) toys.loose.within(placed(moved(-41, 0, 32), spun(fin * (Math.PI / 2), 0)), () => toys.loose.slab(clay("#ff9fb4"), [[[6, 9], [-16, 27], [-24, 25], [-18, 4]]], -1.6, 3.2, 1.4));
        cords(toys.loose, [-24, -6, 12, 28].flatMap((x) => [-1, 1].map((side) => [[x, side * 14, 14], [x * 0.9, side * 11, -16]] as const)));
        toys.copy(boat(false), moved(0, 0, -34));
    }, 1.24),
    blades: afloat([12, 34], ({ loose }) => { for (const side of [-1, 1]) loose.ball(wood("#e4b06c"), 0, side * 8, 0, 2.4, 8, 1.2); }),
    rain: afloat([92, 60], ({ loose }) => {
        for (const [at, [x, y, reach]] of [[0, 0, 18], [-19, 6, 13], [19, 5, 14], [9, -10, 14], [-9, -9, 12], [31, 11, 8]].entries()) loose.blob(cotton(at === 3 || at === 4 ? "#e2eefa" : "#bfd6ee"), x, y, 0, reach, reach * 0.88, reach * 0.8, 0.2, at * 3.7, 1.8, 24);
        for (const side of [-1, 1]) {
            loose.ball(clay(dark), side * 7, 1, 15.6, 1.9, 2.6, 1.4);
            loose.ball(clay(blush), side * 13, 6.6, 13, 3.2, 2, 1.4);
        }
        loose.tube(clay(dark), curve([-4, 5.4, 16], [0, 11, 15.6], [4, 5.4, 16], 7), 0.9, 6);
    }),
    drop: afloat([10, 14], ({ loose }) => loose.lathe(gloss("#58b4f4"), 0, 0, -4, eased([[0, 0], [2.6, 0.6], [2.6, 3.6], [0, 10]], [0, 1.6, 2, 0], 3), 12), 1.57),
    swing: afloat([70, 104, -40], (toys) => {
        cords(toys.loose, [-10, 10].map((x) => [[x, 0, 0], [x, 57, 0]]));
        toys.loose.box(wood("#b98554", 0), 0, 58, -5, 27, 4, 12, 1.4);
        toys.copy(person({ build: 0, legs: "sit", arms: "reach", shirt: "#f2b84a", trousers: "#6fa8c8", head: "ponytail", hair: "#8a5030" }), placed(moved(0, 60, 2), spun(1.2, 0), sized(0.72)));
    }),
    ...Object.fromEntries([-0.35, 0.3, 0.95].flatMap((lift, wing) => Array.from({ length: 13 }, (_, step) => [`pig${wing}${step}`, winged(lift, (step * Math.PI) / 12)]))),
    kite0: kite("#ff9aa2", "#ffc983"),
    kite1: kite("#7fcdf2", "#fff3c4"),
    child0: child(0, "reach", -0.3),
    child1: child(1, "reach", 0.5),
    cheer0: child(0, "cheer", 0),
    cheer1: child(1, "cheer", 0),
    guard0: guard("#cf5f70", 0.3),
    guard1: guard("#5f8ed0", -0.2),
    guard1asleep: guard("#5f8ed0", -0.2, true),
    tip: { box: [140, 140, 14], floats: true, build: ({ loose }) => { for (let ball = 0; ball < 10; ball++) loose.blob(cotton(ball % 2 ? "#e4eefa" : "#f3f8fe"), Math.cos(ball * 2.4) * 13 * Math.sqrt(ball), Math.sin(ball * 2.4) * 13 * Math.sqrt(ball), 24 - ball * 1.6, 21, 20, 15, 0.2, ball, 1.7, 20); } },
    sheep: stands(() => sheep(0), 1.05),
    graze: stands(() => sheep(1), 1.05),
    rabbit: stands(() => rabbit(1), 0.5, 0.3),
    leap: stands(() => rabbit(1, true), 0.5, 0.3),
    ...Object.fromEntries(Array.from({ length: 25 }, (_, step) => [`swan${step}`, stands(swan, 1.1, 0.25 + step * 0.11, [104, 84, 4, 12])])),
    apple: afloat([14, 14], ({ loose }) => loose.ball(gloss("#e23b34"), 0, 0, 0, 4.2)),
    petal: afloat([14, 12], ({ loose }) => loose.ball(clay("#ffb6cd"), 0, 0, 0, 4.4, 3, 1)),
    foam: afloat([14, 44], ({ loose }) => loose.ball(cotton("#f4fbff"), 0, 0, 0, 2.6, 17, 2)),
    heart: afloat([30, 30], ({ loose }) => loose.slab(gloss("#ff7f9f"), [heart(10)], 0, 5, 3)),
    fire: afloat([100, 44, 0, -40], ({ loose }) => {
        for (const [colour, long, thick, z] of [["#ff7a3a", 82, 13, 0], ["#ffb43d", 60, 9, 5], ["#fff0b0", 36, 5.4, 9]] as const) loose.tube({ kind: "clay", colour, glow: 0.16 }, curve([0, 0, z], [-long * 0.6, 3, z], [-long, -5, z], 14), (share) => 2 + thick * Math.sin(Math.PI * share ** 0.8) ** 0.9, 16);
    }),
    head0: stands(() => dragonHead(false), 0.93, 2.6, [90, 76, 14]),
    head1: stands(() => dragonHead(true), 0.93, 2.6, [90, 76, 14]),
};
for (let each = 0; each < 4; each++) {
    things[`flag${each}`] = { box: [84, 72, 18, 14], floats: true, build: (toys) => toys.loose.within(sized(0.8), () => pennant(each * 3.5)(toys)) };
    if (each < 3) {
        things[`cloud${each}`] = afloat([176, 110], (toys) => toys.copy(cloudToy(each), sized(1.1)), 0.9);
        things[`dove${each}`] = { box: [44, 40], floats: true, build: ({ loose }) => loose.within(spun(-0.5), () => gull(loose, each * 0.75 - 0.5, "#fffaf0", "#efe0cc")) };
        [0, 2, 5].forEach((phase, step) => (things[`wings${each}${step}`] = afloat([30, 30], butterfly(["#fffaf0", "#ffd36b", "#c7b2ff"][each], phase), 0, 0.62)));
    }
}
const place = placing("castle", things);
const swell = (share: number): number => Math.sin(Math.PI * share);
const rising = (now: number, count: number, pace: number, shape: (share: number, each: number) => void): void => {
    for (let each = 0; each < count; each++) shape((now / pace + each / count) % 1, each);
};

const farm = (context: Paint, now: number, stir: Stir): void => {
    place(context, "sails", 200, 286, { turn: now / 1900 - Math.cos(now / 3700) * 0.5, size: 1.08 });
    for (const [each, x, y, homeX, homeY, holdX, holdY] of [[0, 614, 403, 742, 372, 623, 380], [1, 589, 441, 704, 486, 598, 418]]) {
        const [joy, swing] = [stir.joy(x, y), now / 2300 + each * 2.2];
        const [atX, atY, turn] = [homeX + Math.sin(swing) * 20, homeY + Math.sin(swing * 2) * 10 - gustAt(now, homeY) * 18, 0.32 + Math.cos(swing) * 0.16];
        place(context, `${joy ? "cheer" : "child"}${each}`, x, y - Math.abs(Math.sin(now / 150 + each)) * Math.max(0.04, joy) * 14);
        line(context, "rgba(255, 250, 238, 0.85)", 1.6, [[holdX, holdY], [(holdX + atX) / 2, (holdY + atY) / 2 + 16], [atX, atY + 4]]);
        const tail = [0, 1, 2, 3, 4, 5].map((step): Spot => [atX - Math.sin(turn) * 27 + step * 9, atY + Math.cos(turn) * 27 + step * 8 + Math.sin(now / 240 - step * 0.9 + each) * step * 1.8]);
        line(context, each ? "#fff3c4" : "#ffc983", 2.4, tail);
        for (const step of [2, 4]) place(context, "petal", ...tail[step], { turn: 0.6, size: 1.2 });
        place(context, `kite${each}`, atX, atY, { turn });
    }
    const [x, y] = [240 + Math.sin(now / 8200) * 56, 440 + Math.sin(now / 1500) * 2];
    rising(now, 9, 800, (fallen, drop) => place(context, "drop", x - 26 + ((drop * 4) % 9) * 6.6, y + 16 + fallen * 58, { strength: Math.min(1, (1 - fallen) * 3) }));
    place(context, "rain", x, y);
    for (let each = 0; each < 3; each++) {
        const pace = 1700 + each * 420;
        place(context, `wings${each}${Math.floor(Math.abs(Math.sin(now / 95 + each)) * 2.99)}`, 236 + each * 34 + Math.sin(now / pace + each * 2) * 66, 478 + each * 14 + Math.sin(now / (pace * 0.43) + each) * 17, { turn: Math.sin(now / pace) * 0.5 });
    }
};

const court = (context: Paint, now: number, stir: Stir): void => {
    rising(now, 9, 1650, (fallen, streak) => {
        const y = 676 + fallen * 280;
        if (y < 772 || y > 868) place(context, "foam", 1296 + ((streak * 13) % 31), y, { strength: 0.8 * swell(fallen) });
    });
    rising(now, 5, 4200, (risen, ball) => {
        context.globalAlpha = Math.min(1, risen * 6, (1 - risen) * 2);
        drawPuff(context, steam, ball, 1310 + Math.sin(ball * 2.4) * 34 * (0.5 + risen), 936 - risen * 24, 20 + risen * 24);
    });
    context.globalAlpha = 1;
    const swum = now / 3100;
    for (const side of [-1, 1]) place(context, `swan${Math.round(12 + 12 * clamp(Math.cos(swum) * 4 * side, -1, 1))}`, 1338 + side * (49 - Math.sin(swum) * 17), 446 - Math.cos(swum * 0.5 + side) * 9);
    for (const [x, y] of [[1282, 440], [1330, 420], [1380, 446], [1310, 478], [1402, 470], [1352, 398]]) glint(context, "#ffffff", x, y, 8 * Math.max(0, Math.sin(now / 900 + x)) ** 6);
    for (const [x, y, size] of [[1303, 197, 0.75], [1266, 210, 1]]) {
        const joy = stir.joy(x, y);
        place(context, !joy && Math.sin(now / 1900 + x) > 0.15 ? "graze" : "sheep", x, y - Math.abs(Math.sin(now / 150 + x)) * joy * 15, { size });
    }
    const age = now % 13000;
    for (const [each, x, y] of [[0, 1650, 657], [1, 1686, 653]]) {
        const joy = stir.joy(x, y);
        const nods = each && !joy && age < 8600 ? ease(clamp((age - 2600) / 4200, 0, 1)) : 0;
        const pokes = each || joy ? 0 : swell(clamp((age - 8200) / 700, 0, 1));
        place(context, `guard${each}${nods > 0.5 ? "asleep" : ""}`, x, y - Math.abs(Math.sin(now / 150 + each)) * Math.max(joy, each && age > 8600 && age < 9500 ? 0.7 : 0) * 14, { turn: nods * 0.3 + pokes * 0.6 });
        if (nods > 0.6) snore(context, x + 20, y - 36, now);
    }
};

const dragon = (context: Paint, now: number, joy: number): void => {
    const sneeze = joy > 0 ? (1 - joy) * 3000 : now % 23000;
    const breath = Math.sin(now / 1100) + 3 * swell(clamp(sneeze / 900, 0, 1)) ** 3;
    place(context, sneeze > 260 && sneeze < 2700 && sneeze % 1500 < 1380 ? "head1" : "head0", 1706 + breath * 0.5, 378 - breath * 1.4, { turn: breath * 0.02 });
    const burst = clamp((sneeze - 620) / 1100, 0, 1);
    if (joy) for (let each = 0; each < 6; each++) {
        const flown = clamp(burst * 1.8 - each * 0.16, 0, 1);
        if (flown > 0 && flown < 1) place(context, "heart", 1676 - ease(flown) * (58 + (each % 3) * 12), 378 - flown * (each % 2 ? 40 : 14), { size: 0.7 + flown * 0.7, strength: Math.min(1, (1 - flown) * 2) });
    }
    else if (burst > 0 && burst < 1) {
        const wide = Math.min(1, burst * 5, (1 - burst) * 3) * (0.9 + Math.sin(now / 37) * 0.1);
        drawGlow(context, 1640, 382, 60 * wide, "#ffb347");
        place(context, "fire", 1682, 382, { wide, high: wide * (1 + 0.1 * Math.sin(now / 53)) });
    }
    for (const [x, y] of [[1748, 154], [1670, 256], [1812, 298], [1632, 408], [1844, 408]]) place(context, `flag${Math.floor(now / 160 + x) % 4}`, x, y);
};

const flying = (context: Paint, now: number, stir: Stir): void => {
    const swung = now / 3600;
    place(context, `pig${Math.round(1 + Math.sin(now / 58))}${Math.round(6 - 6 * clamp(Math.cos(swung) * 4, -1, 1))}`, 606 + Math.sin(swung) * 74, 664 + Math.sin(swung * 2) * 20 + Math.cos(now / 58) * 1.6, { turn: -stir.joy(606, 664) * Math.PI * 4 - Math.cos(swung * 2) * 0.12 });
    const [balloonX, balloonY, burning] = [1764 + Math.sin(now / 7000) * 22, 850 + Math.sin(now / 2900) * 8, Math.max(0, Math.sin(now / 2900 + 1.2)) ** 3];
    place(context, "balloon", balloonX, balloonY, { turn: Math.cos(now / 7000) * 0.03 });
    if (burning > 0.05) drawGlow(context, balloonX, balloonY + 38, 30 * burning, "#ffc04d");
    const mooredY = 880 + Math.sin(now / 1400) * 4;
    line(context, "#d8b88c", 2, [[104, mooredY + 20], [128, mooredY + 40], [150, 906]]);
    place(context, "blades", 34, mooredY + 20, { high: Math.abs(Math.sin(now / 90)) });
    place(context, "airship", 70, mooredY);
    const flap = (x: number, y: number, size: number, beat: number, wide = 1) => place(context, `dove${Math.round(1 + Math.sin(beat))}`, x, y, { size, wide });
    for (const [turn, pace] of [[0, 2700], [2.4, 3100]]) {
        const angle = now / pace + turn;
        context.save();
        if (Math.sin(angle) < 0) {
            context.beginPath();
            context.rect(1600, 100, 300, 200);
            context.moveTo(1748, 168);
            context.lineTo(1792, 252);
            context.lineTo(1704, 252);
            context.clip("evenodd");
        }
        flap(1748 + Math.cos(angle) * 92, 214 + Math.sin(angle) * 22 + turn * 6, 0.8 + Math.sin(angle) * 0.13, now / 130 + turn, -Math.sign(Math.sin(angle)) || 1);
        context.restore();
    }
    const crossing = (now / 1000) % 46;
    if (crossing < 18) for (const [behind, up] of [[0, 0], [30, -13], [32, 15], [62, -24], [66, 27]]) flap(-120 + crossing * 124 - behind, 118 + up + Math.sin(crossing + behind) * 5, 0.74, now / 150 + behind);
    for (let each = 0; each < 7; each++) {
        const flown = (now / (8200 + each * 700) + each * 0.37) % 1;
        place(context, "petal", 1530 + each * 11 + flown * (190 + each * 16) + Math.sin(now / 700 + each) * 12, 806 + ((each * 23) % 40) + flown * flown * 190, { turn: now / 600 + each, strength: Math.min(1, flown * 6, (1 - flown) * 3) });
    }
    [[1030, 0.8, 95000, 0.1], [1012, 0.6, 70000, 0.55], [1044, 0.95, 120000, 0.8]].forEach(([y, size, pace, lead], each) => place(context, `cloud${each}`, ((now / pace + lead) % 1) * 2240 - 160, y, { size }));
};

export const castleLamps: readonly (readonly [x: number, y: number, radius: number])[] = [[200, 318, 48], [160, 372, 40], [242, 372, 40], [200, 402, 34], [262, 824, 40], [226, 838, 34], [150, 828, 36], [1494, 904, 48], [1176, 440, 48], [1240, 600, 48], [1290, 352, 60], [1632, 514, 40], [1632, 546, 40], [1845, 510, 40], [1845, 542, 40], [1742, 566, 48], [1742, 472, 52], [1754, 292, 40], [1754, 334, 40], [1679, 378, 34], [1679, 416, 34], [1813, 402, 34], [1813, 434, 34], [1720, 736, 40], [1603, 154, 26]];

export const castleLife = (context: Paint, now: number, stir: Stir): void => {
    for (const [x, y, reach, pace] of [[330, 390, 130, 26000], [1330, 430, 230, 34000], [960, 790, 110, 23000]]) {
        const share = (now / pace + x / 700) % 1;
        shade(context, x + (share * 2 - 1) * reach, y, 92, 38, -0.1, 0.17 * swell(share));
    }
    farm(context, now, stir);
    for (const [x, y, size] of [[958, 756, 1.05], [909, 776, 0.95], [1009, 806, 0.9], [925, 827, 0.85], [968, 834, 0.9]]) {
        const since = stir.since(x, y);
        const [fallen, rolled] = [Math.min(1, since / 400) ** 2, clamp((since - 400) / 1000, 0, 1)];
        if (since < 3000) place(context, "apple", x + (16 + ease(rolled) * 15) * size, y - 34 * size * (1 - fallen) - Math.abs(Math.sin(rolled * 9)) * 10 * (1 - rolled) + 5, { turn: rolled * 6, strength: Math.min(1, (3000 - since) / 500) });
    }
    drawPlume(context, steam, 277, 708, now, 0.68, { wind: 0.6 });
    court(context, now, stir);
    const joy = stir.joy(1598, 936);
    const up = Math.abs(Math.sin(Math.PI * (joy ? now / 330 : clamp((now % 5200) / 900, 0, 1) * 2)));
    place(context, up > 0.1 ? "leap" : "rabbit", 1598, 940 - up * 13);
    place(context, "swing", 1556, 851, { turn: Math.sin(now / 520) * (0.12 + 0.34 * stir.joy(1562, 900)) });
    dragon(context, now, stir.joy(1690, 470));
    flying(context, now, stir);
};

const [midX, midY] = [850, 270];
export const rainbowBands = ["#ff7b84", "#ffb067", "#ffe27a", "#8fdc84", "#6cc3f7", "#b9a2f8"];
export const rainbowEnd = (points: readonly Point[], shut: number): number => points[0].x - 130 + (points.at(-1)!.x - points[0].x + 260) * (1 - shut);
export const drawRainbow = (context: Paint, points: readonly Point[], shut: number): boolean => {
    if (!hasToys() || shut >= 1) return hasToys();
    const [from, to] = [points[0], points.at(-1)!];
    const size = Math.min(1, shut * 12, (1 - shut) * 12);
    const end = rainbowEnd(points, shut);
    const height = splined(points.map(({ x, y }): Vec => [x, y, 0]), 10).findLast(([x]) => x < end)?.[1] ?? from.y;
    context.save();
    context.beginPath();
    context.moveTo(end, 0);
    context.arc(end, height, 56 * size, -Math.PI / 2, Math.PI / 2, true);
    for (const [x, y] of [[end, 1080], [0, 1080], [0, 0]]) context.lineTo(x, y);
    context.clip();
    drawToy(context, "castle rainbow", midX, midY, [780, 340], ({ loose }) => {
        rainbowBands.forEach((colour, band) => loose.tube(gloss(colour), splined(points.map(({ x, y }, index): Vec => {
            const [before, after] = [points[Math.max(0, index - 1)], points[Math.min(points.length - 1, index + 1)]];
            const off = ((2.5 - band) * 12.6) / Math.hypot(after.x - before.x, after.y - before.y);
            return [x - midX + (after.y - before.y) * off, y - midY + (before.x - after.x) * off, 0];
        }), 10), 7.4, 16));
        for (const { x, y } of [from, to]) for (let ball = 0; ball < 8; ball++) loose.blob(cotton(ball % 2 ? "#e4eefa" : "#f3f8fe"), x - midX + Math.cos(ball * 0.44) * 45, y - midY + 6 + Math.sin(ball * 0.44) * 36, 10, 13 + 3 * (ball % 3), 13, 10, 0.2, ball + x, 1.7, 20);
    }, { steady: true, floats: true });
    context.restore();
    if (shut) place(context, "tip", end, height, { size: size * 1.2 });
    return true;
};

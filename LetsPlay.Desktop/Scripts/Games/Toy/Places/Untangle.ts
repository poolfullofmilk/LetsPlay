import { alpha, boardWidth, radii } from "../../Theme.ts";
import { mixed, sides } from "../Clay.ts";
import type { Diorama } from "../Diorama.ts";
import { cup } from "../Indoors.ts";
import type { Flat, Skin, Vec } from "../Mould.ts";
import { eased, moved, placed, sized, spun } from "../Mould.ts";
import { model } from "../Models.ts";
import { of } from "../Outdoors.ts";
import { luck, whole } from "../Props.ts";
import { brassy, oblong } from "../Saloon.ts";
import { balanceWheel, buttonTin, curved, doily, drawNap, gildMachine, nickel, patches, pinCushion, quilt, rabbitEar, sewingButton, sewingMachine, shears, spool, spoolRack, tapeMeasure, thimble, woolBasket, woolRabbit } from "../Sewing.ts";
import { drawPlume } from "../Smoke.ts";
import type { Mood } from "../Stage.ts";
import { lean, rise } from "../Stage.ts";
import type { Wanted } from "../Toys.ts";
import { drawToy } from "../Toys.ts";

type Paint = CanvasRenderingContext2D;
type Print = OffscreenCanvasRenderingContext2D;
interface Cloth {
    tone: string;
    mark: string;
    weft: (context: Paint, mark: string) => void;
}
interface Rect {
    left: number;
    top: number;
    right: number;
    bottom: number;
}
export const cottage: Partial<Mood> = { tint: [1.24, 1.35, 1.52], spread: 0.08, dome: [0.25, 0.28, 0.35], window: [19, 439, 230, 400], pool: [900, 540, 1300, 0.3], front: 2.6, contrast: 1.1, richness: 1.12 };
export const calm: Partial<Mood> = { tint: [0.92, 0.94, 0.98], pool: [900, 540, 1300, 0.3], contrast: 1.1, richness: 1.12 };
const planks = ["#9a6d4b", "#a87a56", "#8f6345", "#a17350", "#94684a"];
const machine = { x: 166, y: 204 };
const tape: readonly Flat[] = [[372, 1060], [470, 996], [600, 966], [740, 982], [880, 972], [1016, 984]];
const lamp = (toys: Diorama) => toys.light([1890, 330, 260], 780, "#ffb56a", 1.3);

const layNotions = (toys: Diorama, print: Print): void => {
    const { loose } = toys;
    spoolRack(toys, [520, 124]);
    toys.copy(spool(0), placed(moved(686, 144, 17), sized(1.2, 1.2 * lean, 1.2 * lean), spun(0.5), spun(Math.PI / 2, 1)), "#e0ad48");
    loose.within(moved(0, 0, 0.4), () => {
        loose.slab({ kind: "paper", colour: "#d8bd8e" }, [[[1180, 74], [1412, 66], [1424, 160], [1300, 172], [1187, 166]]], 0, 1, 0.4);
        loose.slab({ kind: "paper", colour: "#c9ac7c" }, [[[1332, 78], [1446, 92], [1434, 168], [1320, 160]]], 1.2, 1, 0.4);
    });
    Object.assign(print, { strokeStyle: "#5f6f8a", lineWidth: 2 });
    print.setLineDash([8, 6]);
    for (const inset of [0, 10]) { print.beginPath(); print.moveTo(1202 + inset, 86 + inset); print.bezierCurveTo(1242, 100 + inset, 1274, 100 + inset, 1310 - inset, 82 + inset); print.lineTo(1316 - inset, 150 - inset); print.lineTo(1200 + inset, 154 - inset); print.closePath(); print.stroke(); print.setLineDash([]); }
    loose.slab({ kind: "paper", colour: "#8fb4cc" }, [[[1366, 112], [1398, 106], [1404, 128], [1386, 138], [1364, 130]]], 2.4, 6, 3);
    toys.put(thimble(), 1232, 148, { size: 1.5, z: 1 });
    toys.put(woolRabbit(), 1492, 139, { size: 0.8, z: 0, turn: -0.12 });
    toys.put(rabbitEar(), 1572, 150, { size: 0.8, z: 0, turn: 1.9 });
    loose.tube(nickel, [[1546, 98, 2], [1590, 84, 3]], 1.4, 6);
    loose.tube({ kind: "cotton", colour: "#cf5148" }, curved([[1586, 85], [1612, 92], [1616, 112], [1594, 120], [1600, 138], [1584, 146]], 8).map(([x, y]): Vec => [x, y, 2]), 1.3, 5);
    for (const [x, y, turn, tone] of [[1272, 118, 0.5, "#e98bb0"], [1294, 134, -0.4, "#4f9fd2"]] as const) { loose.tube(nickel, [[x, y, 2], [x + Math.cos(turn) * 34, y + Math.sin(turn) * 34, 3.4]], 0.9, 5); loose.ball({ kind: "enamel", colour: tone }, x, y, 3.6, 3.6); }
};

const layRight = (toys: Diorama, print: Print): void => {
    doily(toys, print, [1742, 204]);
    toys.put(cup(1), 1742, 206, { size: 10.6, z: 2, tint: "#86b0c4", turn: 0.3 });
    buttonTin(toys, [1670, 652]);
    toys.put(pinCushion(), 1836, 654, { size: 1.08, z: 0 });
};

export const layTable = (toys: Diorama): void => {
    const { loose } = toys;
    const print = toys.print();
    toys.top = 200;
    let y = -26;
    print.save();
    print.beginPath();
    for (const free of [[0, 262, 352, 818], [1568, 302, 352, 180], [732, 60, 424, 120], [352, 940, 1240, 140]] as const) print.rect(free[0], free[1], free[2], free[3]);
    print.clip();
    for (const [row, deep] of [118, 138, 96, 142, 122, 152, 108, 146, 112].entries()) {
        const joint = 420 + 1080 * luck(row, 2);
        for (const [half, [from, to]] of [[-40, joint], [joint, boardWidth + 40]].entries()) {
            const colour = of(planks, row * 2 + half * 3);
            loose.box({ kind: "painted", colour }, (from + to) / 2, y + deep / 2, -14, to - from, deep, 14, 1.6);
            for (let grain = 0; grain < 9; grain++) {
                const [row_, bend] = [y + 8 + (deep - 16) * ((grain + luck(row, grain)) / 9), 10 * (luck(grain, row + half) - 0.5)];
                print.strokeStyle = alpha(grain % 3 ? "#5f3b24" : "#c99468", 0.1 + 0.12 * luck(grain, row));
                print.lineWidth = 1.4 + 3 * luck(row + half, grain);
                print.beginPath();
                print.moveTo(from + 4, row_);
                print.bezierCurveTo(from + (to - from) * 0.3, row_ + bend, from + (to - from) * 0.6, row_ - bend, to - 4, row_);
                print.stroke();
            }
        }
        y += deep;
    }
    print.filter = `blur(${7 * toys.dense}px)`;
    const dusk = print.createLinearGradient(0, 760, 260, 1000);
    dusk.addColorStop(0, "rgba(30, 18, 26, 0.2)");
    dusk.addColorStop(1, "rgba(30, 18, 26, 0)");
    for (const [tone, isPane] of [[dusk, false], ["rgba(255, 206, 140, 0.16)", true]] as const) {
        print.fillStyle = tone;
        print.beginPath();
        if (!isPane) print.rect(-40, 220, 420, 900);
        for (const across of sides) for (const down of sides) {
            for (const [corner, [x, y]] of [[26, 26], [236, 26], [236, 404], [26, 404]].entries()) print[corner ? "lineTo" : "moveTo"](200 + across * x - 0.4 * down * y, 520 + down * y);
            print.closePath();
        }
        print.fill("evenodd");
    }
    print.filter = "none";
    droppings(print, Array.from({ length: 64 }, (_, drop) => [340 * ((drop * 0.618) % 1), 268 + 430 * ((drop * 0.7549) % 1), 1.6 + 3.2 * luck(drop, 9) ** 2]));
    Object.assign(print, { globalCompositeOperation: "destination-out", lineWidth: 25 });
    print.beginPath();
    for (const [x, atY] of curved(tape)) print.lineTo(x, atY - 1);
    print.stroke();
    print.restore();
    lamp(toys);
    loose.within(placed(moved(machine.x, machine.y, 0), sized(1, lean, lean)), () => sewingMachine(loose));
    toys.copy(spool(0), placed(moved(machine.x + 26, machine.y, 199 * lean), sized(1, lean, lean)), "#e2574c");
    gildMachine(print, machine.x, machine.y);
    print.clearRect(machine.x - 148, machine.y - 61, 87, 130);
    const hung: readonly Flat[] = [[-44, 36], [0, 36.4], [46, 36], [58, 33], [66, 22], [68, 8], [80, 2]];
    loose.sheet({ kind: "cloth", colour: "#5f9a94" }, 15, 31, (across, down) => {
        const far = down * (hung.length - 1.001);
        const [from, to, share] = [hung[Math.floor(far)], hung[Math.floor(far) + 1], far % 1];
        return [machine.x - 146 + across * 84, machine.y + lean * (from[0] + (to[0] - from[0]) * share), lean * (from[1] + (to[1] - from[1]) * share) + 1 + (down > 0.5 ? 2.4 * Math.sin(across * 14) * (down - 0.5) : 0)];
    });
    toys.put(shears(), 176, 598, { size: 0.94, turn: -0.52, z: 0 });
    for (const [x, atY, turn, tone] of [[286, 660, 0.4, "#5f9a94"], [252, 676, 1.7, "#5f9a94"], [66, 548, 2.6, "#d9a648"]] as const) loose.within(placed(moved(x, atY, 0), spun(turn)), () => loose.slab({ kind: "cloth", colour: tone }, [[[-17, 8], [15, 10], [4, -14]]], 0, 1.8, 0.6));
    woolBasket(toys, [170, 850]);
    layNotions(toys, print);
    layRight(toys, print);
    quilt(toys, print, [1600, 776]);
    tapeMeasure(toys, print, tape);
    for (const [place, [x, atY]] of ([[1112, 972], [1160, 988], [1226, 968], [1296, 984], [1384, 970], [1470, 986], [1604, 722], [1600, 592]] as const).entries()) toys.put(sewingButton(place), x, atY, { size: 0.5 + 0.2 * luck(place, 4), z: 0, tint: of(["#e2a08c", "#5f8fae", "#dfca8e", "#7fa872", "#c97f94", "#e9dcc0"], place), other: of(patches, place * 3), turn: place });
};

const reliefs: { [cloth: number]: (x: number, y: number) => number } = {
    4: (x, y) => 5 * Math.sqrt(Math.abs(Math.sin(((x + y - 350 - 944) * Math.PI) / 140) * Math.sin(((x - y - 350 + 176) * Math.PI) / 140))),
    5: (x, y) => 1.8 * Math.cos(((y - 194 + 11 * (2 * Math.abs((((x - 340) / 62) % 1 + 1) % 1 - 0.5) * 2 - 1)) * whole) / 56),
};
const tones = ["#26555e", "#533c59", "#2c4066", "#465a37", "#6d4a31", "#51545f", "#5f3640", "#6a5b28", "#4b4378"];
export const layMat = (toys: Diorama, { left, top, right, bottom }: Rect, cloth: number, { mark, weft }: Cloth, hoop?: { wide: number; high: number } | false, cushion?: number | false): void => {
    const { loose } = toys;
    const print = toys.print();
    const [high, skin] = [7, { kind: "cloth", colour: tones[cloth] } satisfies Skin];
    const drop = high * rise;
    loose.box({ kind: "shadow", colour: "#ffffff" }, 960, 540, -9, 2000, 1160, 9, 0);
    lamp(toys);
    loose.slab(skin, [oblong(left, top + drop, right, bottom + drop, radii.panel)], 0, high, 3);
    const relief = reliefs[cloth] ?? ((x, y) => 0.9 * Math.sin(x / 83 + y / 61) * Math.sin(y / 74 - x / 190));
    loose.sheet(skin, 174, 108, (across, down) => { const [x, y] = [left + 18 + across * (right - left - 36), top + 18 + down * (bottom - top - 36)]; return [x, y + drop, high + 0.6 + relief(x, y) * Math.min(1, (Math.min(x - left, right - x, y - top, bottom - y) - 18) / 30)]; });
    loose.slab({ kind: "cloth", colour: mixed(tones[cloth], "#0e1018", 0.16) }, [oblong(left, top + drop, right, bottom + drop, radii.panel), oblong(left + 24, top + drop + 24, right - 24, bottom + drop - 24, radii.inner)], high - 1, 5, 2);
    weft(print as unknown as Paint, mark);
    print.clearRect(left - 4, top - 10, right - left + 8, 27);
    print.clearRect(left - 4, bottom - 21, right - left + 8, 30);
    print.clearRect(left - 4, top, 26, bottom - top);
    print.clearRect(right - 22, top, 26, bottom - top);
    const seam = oblong(left + 12.5, top + 12.5, right - 12.5, bottom - 12.5, radii.panel - 12.5);
    let far = 0;
    for (const [place, from] of seam.entries()) {
        const to = seam[(place + 1) % seam.length];
        const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const [wayX, wayY] = [(to[0] - from[0]) / (long || 1), (to[1] - from[1]) / (long || 1)];
        for (let stitch = Math.ceil((far - 6) / 26); stitch * 26 + 6 < far + long; stitch++) {
            const on = stitch * 26 + 6 - far;
            if (on < 0) continue;
            const [x, y] = [from[0] + wayX * on, from[1] + wayY * on + (high + 4) * rise];
            loose.tube({ kind: "cotton", colour: mixed(tones[cloth], mark, 0.62) }, [-8, -4, 0, 4, 8].map((step): Vec => [x + wayX * step, y + wayY * step, high + 4.4 + 1.6 * Math.cos((step / 8) * 1.5)]), 1.9, 6);
        }
        far += long;
    }
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    if (cushion) {
        const doily = (reach: number, wave: number): Flat[] => Array.from({ length: 144 }, (_, step): Flat => { const turn = (step / 144) * whole; return [x + Math.cos(turn) * (reach + wave * Math.abs(Math.sin(turn * 8))), y + (high + 2) * rise + Math.sin(turn) * (reach + wave * Math.abs(Math.sin(turn * 8)))]; });
        loose.slab({ kind: "felt", colour: "#d9c08e" }, [doily(cushion - 7, 7)], high, 3, 1.4);
        toys.copy(pinCushion(false), placed(moved(x, y + (high + 3) * rise + 3, high + 3), sized(2.36, 2.36, 1.2)));
    }
    if (!hoop) return;
    print.fillStyle = alpha("#12101a", 0.5);
    print.beginPath();
    print.rect(left, top - 6, right - left, bottom - top + 12);
    print.ellipse(x, y, hoop.wide + 52, hoop.high + 52, 0, 0, whole);
    print.fill("evenodd");
    toys.copy(model("untangle hoop", (mould) => {
        const oval = (out: number, up: number): Flat[] => Array.from({ length: 120 }, (_, step): Flat => [Math.cos((step / 120) * whole) * (hoop.wide + out), up * rise + Math.sin((step / 120) * whole) * (hoop.high + out)]);
        mould.slab({ kind: "painted", colour: "#a8703e" }, [oval(71, 20), oval(56, 20)], 0, 13, 5, 7);
        mould.slab({ kind: "painted", colour: "#dcac70" }, [oval(60, 18), oval(46, 18)], 0, 11, 4, 5);
        mould.box(brassy, 0, -hoop.high - 62, 0, 60, 18, 16, 4);
        mould.within(placed(moved(30, -hoop.high - 62, 9), spun(Math.PI / 2, 1)), () => mould.lathe(brassy, 0, 0, 0, eased([[0, 0], [4, 0], [4, 10], [12, 11], [12, 19], [0, 19]], [0, 0, 0, 1.4, 1.4, 0]), 18));
    }), moved(x, y + 4, high + 5));
};

export const buttonTones = ["#f0e4c8", "#a9bdd6", "#e2a08c", "#a0c096", "#dfca8e", "#e3b2cd", "#93c8c6"];
const buttonBox = [112, 112] as const;
const buttonOf = (button: number, isSewn: boolean): Wanted => ({
    key: `untangle button ${isSewn ? "sewn" : button % 12}`,
    box: buttonBox,
    build: (toys) => toys.copy(sewingButton(isSewn ? 0 : button % 12, isSewn), placed(moved(0, 3), sized(1, 1, 0.8), spun(isSewn ? 0 : (button % 12) * 0.7 + 0.4)), isSewn ? "#7d8896" : of(buttonTones, button % 12), of(["#c9855f", "#5f7fa8", "#f0d9b4", "#5f8f6a", "#b86a52", "#8a5f94", "#e9dcc0"], button % 12)),
});
const buttons = [...Array.from({ length: 12 }, (_, button) => buttonOf(button, false)), buttonOf(0, true)];
export const drawButton = (context: Paint, button: number, isSewn: boolean, x: number, y: number, size: number): boolean => {
    const { key, box, build } = buttons[isSewn ? 12 : button % 12];
    return drawToy(context, key, x, y, box, build, { steady: true, size, others: () => buttons });
};

const droppings = (context: Paint | Print, drops: readonly (readonly [x: number, y: number, reach: number])[]): void => {
    for (const [aside, share, tone] of [[0, 1, "rgba(38, 22, 16, 0.17)"], [0.24, 0.52, "rgba(255, 232, 196, 0.24)"]] as const) {
        context.fillStyle = tone;
        context.beginPath();
        for (const [x, y, reach] of drops) if (x < 340 && reach > 0) { context.moveTo(x + reach * (aside + share), y + aside * reach); context.ellipse(x + aside * reach, y + aside * reach, reach * share, reach * 1.25 * share, 0, 0, whole); }
        context.fill();
    }
};
const runs = Array.from({ length: 14 }, (_, drop) => ({ pace: 11000 + 9000 * luck(drop, 1), from: luck(drop, 2), size: 0.8 + 0.5 * luck(drop, 3), gap: 15 + 7 * luck(drop, 5) }));
const steps = 24;
const wheelOf = (step: number): Wanted => ({ key: `untangle wheel ${step}`, box: [110, 110], floats: true, build: (toys) => toys.copy(balanceWheel(), placed(sized(1, lean, lean), spun((step / steps) * whole, 0))) });
const wheels = Array.from({ length: steps }, (_, step) => wheelOf(step));
export const stirSewing = (context: Paint, now: number, turned: number): void => {
    droppings(context, runs.flatMap(({ pace, from, size, gap }, drop) => {
        const time = now / pace + from;
        const lane = 200 + (((drop * 0.618 + Math.floor(time) * 0.377) % 1) - 0.5) * 460;
        return Array.from({ length: 5 }, (_, bead) => {
            const down = ((time % 1) + 0.045 * Math.sin(time * whole * 3) - 0.5) * 900 - (bead ? bead * gap + 8 : 0);
            return [lane - 0.4 * down + 3 * Math.sin(down / 31 + drop), 520 + down, (bead ? 3.4 - bead * 0.5 : 7) * size * Math.min(1, (250 + down) / 20, (30 - down) / 60)] as const;
        });
    }));
    const { key, box, build } = wheels[((Math.floor(turned * steps) % steps) + steps) % steps];
    drawToy(context, key, machine.x + 138, machine.y - 101, box, build, { floats: true, steady: true, others: () => wheels });
    drawPlume(context, "#fff4e4", 1736, 168, now, 0.6, { strong: 0.55, wind: 0.4 });
    drawNap(context, 1756, 890, now);
};

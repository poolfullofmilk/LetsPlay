import { type BySlot, type DrawPage, type Effect, type MiniGame, type MiniGameState, type Point, type Random, isClick, pointing } from "../Contract.ts";
import { apart, clamp, mix, nearestOn } from "../Geometry.ts";
import { type Corner, traceSoft } from "../Outline.ts";
import { drawMarker, drawMarkers } from "../Players.ts";
import { between, pick, seeded, shuffle } from "../Random.ts";
import { type Paint, type Spot, block, bush, disc, flame, flood, line, oak, palm, pine, ring, rocks, shade, shadow, shape, smoke, vignette } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardWidth, colours, countText, domed, drawFinds, drawLayer, drawPop, drawProgressRing, drawResultCards, drawRound, drawText, ease, fadeFor, glideOf, pillHeight, pointerSize, roundTop, strokes, terrain } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { candyLand, gingerChimney } from "../Toy/CandyLand.ts";
import { clockLand, clockLife } from "../Toy/ClockLand.ts";
import { without } from "../Toy/Focus.ts";
import { butterfly, gardenLand, millHub, millSails, sailPhases, wingPhases } from "../Toy/GardenLand.ts";
import { courtLand, flamePhases, pennant, pennantPhases, torchFlame } from "../Toy/CourtLand.ts";
import { lagoonLand, spout, spoutPhases, whaleSpout } from "../Toy/LagoonLand.ts";
import { moonLand, moonLife } from "../Toy/MoonLand.ts";
import { tableLand, tableLife, toasterSpot } from "../Toy/TableLand.ts";
import { drop, fanHigh, fanPhases, flagPhases, golfArm, golfBall, golfBar, golfCup, golfFan, golfFlag, golfHub, golfKicker, golfWheel, highAt, layGolf, markSpot, railHalf, rampHigh, rampLong, rampWide, wayOf } from "../Toy/GolfCourse.ts";
import { desertLand, tumbleweed } from "../Toy/DesertLand.ts";
import { dinoLand, dinoLife } from "../Toy/DinoLand.ts";
import { drawPlume, steam } from "../Toy/Smoke.ts";
import { drawSplash, drop as waterDrop } from "../Toy/Splash.ts";
import { rise } from "../Toy/Stage.ts";
import { chimneyTop, winterLand } from "../Toy/WinterLand.ts";
import type { Wanted } from "../Toy/Toys.ts";
import { drawToy, drawToyLayer, hasToys, inWeather, layAhead } from "../Toy/Toys.ts";
import { answerFor, grace, lead, zeros, allHidden } from "../Rounds.ts";

type Oval = [x: number, y: number, wide: number, high: number];

interface Layout {
    greens: Corner[][];
    boards?: [from: Corner, to: Corner][];
    bumpers?: [x: number, y: number, radius: number][];
    sands?: Oval[];
    ices?: Oval[];
    ponds?: Oval[];
    slopes?: [...Oval, pushX: number, pushY: number][];
    bars?: [x: number, y: number, rail: number, half: number, upright: boolean, late?: number][];
    rotors?: [x: number, y: number, reach: number, turn: number][];
    pipes?: { from: Corner; to: Corner; way: Corner }[];
    kickers?: [x: number, y: number, radius: number][];
    fans?: [...Oval, blowX: number, blowY: number, late?: number][];
    ramps?: [x: number, y: number, pushX: number, pushY: number][];
    funnels?: [x: number, y: number, reach: number][];
    wheels?: [x: number, y: number, reach: number, seconds: number][];
    tee: Corner;
    way: Corner[];
    mark: [x: number, y: number, size: number];
}

export interface Hole {
    round: number;
    layout: number;
    place: number;
    across: boolean;
    down: boolean;
    at: number;
    until: number;
}

export interface Ball extends Point {
    speedX: number;
    speedY: number;
    at: number;
    putts: number;
}

type Balls = { [slot: number]: Ball };

export interface MiniGolfGame extends MiniGameState {
    random: Random;
    places: number[];
    hole: Hole;
    next: Hole | null;
    balls: Balls;
    gains: BySlot | null;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    aces: BySlot;
}

interface MiniGolfView {
    endsAt: number;
    hole: Hole;
    next: Hole | null;
    balls: Balls;
    gains: BySlot | null;
    endedAt: number | null;
    points: BySlot;
}

export const holes = 10;
export const holeFor = (round: number): number => 21000 + round * 1000;
export const resultFor = 2500;
export const bestPay = 6;

export const ballRadius = 18;
export const cupRadius = 28;
const edgeHalf = 11;
const barRadius = 13;
export const armRadius = 11;
export const hubRadius = 24;
const mouthRadius = 26;

export const pull = 2.5;
export const quickest = 1600;
export const slowdown = 380;
const sandFactor = 3.5;
const iceFactor = 0.36;
const slopePush = 320;
export const dropSpeed = 560;
const ridge = { reach: 30, push: 600 };
const barTurn = 3600;
const quarterTurn = 1100;
const kick = 340;
const mostKicks = 6;
const gust = 620;
export const fanTurn = 4000;
const fanOff = 60;
const tubeSteps = 54;
const tubeSpeeds = [480, 820] as const;
const climb = 620;
const flySteps = 50;
export const flies = [190, 430] as const;
const straightened = 0.35;
const landed = 0.85;
const funnelPull = 400;
const funnelSwirl = 110;
const funnelFactor = 0.55;
const wheelGrip = 1.3;
export const wetFor = 700;
const kept = 0.88;
const softest = 60;
export const aimLeast = 24;
export const pageAhead = 40;

const stepFor = 1000 / 120;
const stepSeconds = 1 / 120;
const mostSteps = 120 * 12;

const box: Corner[] = [[470, 180], [1770, 180], [1770, 920], [470, 920]];
const strip: Corner[] = [[150, 440], [1770, 440], [1770, 920], [150, 920]];
const boxMark: Layout["mark"] = [235, 590, 0.95];

const bend = (x: number, y: number, wide: number, high: number, from: number, to: number, count: number): Corner[] =>
    Array.from({ length: count + 1 }, (_, step): Corner => {
        const turn = (from + ((to - from) * step) / count) * Math.PI * 2;
        return [Math.round(x + Math.cos(turn) * wide), Math.round(y + Math.sin(turn) * high)];
    });
const coil = (from: number, to: number, side: 0 | 1): Corner[] =>
    Array.from({ length: Math.abs(to - from) * 16 + 1 }, (_, step) => {
        const along = from + Math.sign(to - from) * (step / 16);
        return bend(1177, 600, 707 - along * 230 - side * 180, 470 - along * 200 - side * 160, along + 0.5, 1, 1)[0];
    });

export const layouts: Layout[][] = [
    [
        {
            greens: [[[200, 250], [860, 250], [1140, 500], [1720, 500], [1720, 900], [760, 900], [500, 660], [200, 660]]],
            bumpers: [[960, 590, 48], [1290, 800, 36]],
            tee: [340, 455],
            way: [[820, 700], [1560, 690]],
            mark: [1440, 330, 0.85],
        },
        {
            greens: [[[480, 180], [820, 180], [820, 560], [1100, 560], [1100, 180], [1440, 180], [1440, 920], [480, 920]]],
            boards: [[[480, 740], [660, 920]], [[1440, 740], [1260, 920]]],
            bumpers: [[960, 735, 44]],
            tee: [650, 320],
            way: [[640, 850], [1280, 850], [1270, 330]],
            mark: [235, 590, 1],
        },
        {
            greens: [strip],
            bumpers: [[660, 570, 40], [1290, 800, 40]],
            slopes: [[960, 680, 120, 229, 0, 1]],
            tee: [300, 760],
            way: [[700, 700], [1600, 580]],
            mark: [420, 292, 0.72],
        },
        {
            greens: [[[470, 550], [1120, 180], [1770, 550], [1120, 920]]],
            sands: [[1120, 270, 90, 34]],
            kickers: [[1120, 550, 66]],
            tee: [620, 550],
            way: [[1120, 800], [1600, 550]],
            mark: boxMark,
        },
        {
            greens: [[[150, 400], [980, 400], [1180, 180], [1770, 180], [1770, 920], [1180, 920], [980, 700], [150, 700]]],
            bumpers: [[850, 484, 34], [1060, 640, 34]],
            funnels: [[1450, 550, 210]],
            tee: [300, 550],
            way: [[1450, 550]],
            mark: [420, 278, 0.66],
        },
    ],
    [
        {
            greens: [[[150, 610], [1180, 610], [1180, 180], [1640, 180], [1640, 920], [150, 920]]],
            boards: [[[1400, 920], [1640, 680]]],
            bumpers: [[820, 698, 34], [1060, 832, 34]],
            tee: [300, 715],
            way: [[940, 765], [1500, 768], [1515, 330]],
            mark: [600, 395, 1],
        },
        {
            greens: [[[560, 180], [1500, 180], [1700, 380], [1700, 720], [1500, 920], [560, 920], [360, 720], [360, 380]]],
            bumpers: [[760, 330, 42], [1300, 780, 42]],
            ices: [[1030, 550, 430, 250]],
            rotors: [[1030, 550, 120, -1]],
            tee: [500, 550],
            way: [[1030, 270], [1560, 550]],
            mark: [186, 320, 0.8],
        },
        {
            greens: [box],
            bumpers: [[890, 650, 44], [880, 300, 36]],
            sands: [[1620, 820, 90, 56]],
            slopes: [[1000, 520, 70, 170, -1, 0], [1500, 520, 70, 170, 1, 0], [1250, 290, 179, 60, 0, -1], [1250, 750, 179, 60, 0, 1]],
            tee: [620, 800],
            way: [[700, 500], [1250, 520]],
            mark: boxMark,
        },
        {
            greens: [box],
            bumpers: [[1120, 550, 34], [760, 420, 36]],
            ponds: [[1120, 285, 62, 98], [1120, 815, 62, 98]],
            sands: [[1420, 720, 120, 64]],
            tee: [640, 780],
            way: [[920, 460], [1340, 455], [1600, 330]],
            mark: boxMark,
        },
        {
            greens: [[[150, 420], [800, 420], [800, 800], [150, 800]], [[900, 180], [1770, 180], [1770, 920], [900, 920]]],
            bumpers: [[1400, 596, 36]],
            ponds: [[1440, 790, 130, 62]],
            ramps: [[705, 610, 1, 0]],
            tee: [280, 610],
            way: [[705, 610], [1600, 340]],
            mark: [420, 280, 0.7],
        },
    ],
    [
        {
            greens: [[[150, 180], [1120, 180], [1120, 650], [1770, 650], [1770, 920], [880, 920], [880, 450], [150, 450]]],
            boards: [[[940, 180], [1120, 360]], [[880, 740], [1060, 920]]],
            bumpers: [[620, 396, 34], [1420, 765, 34]],
            sands: [[520, 240, 110, 40], [1240, 725, 100, 45]],
            bars: [[1000, 560, 120, 40, false]],
            tee: [300, 315],
            way: [[1020, 320], [1030, 840], [1620, 850]],
            mark: [480, 760, 1.1],
        },
        {
            greens: [[[150, 420], [820, 420], [820, 920], [150, 920]], [[1100, 180], [1770, 180], [1770, 680], [1100, 680]]],
            bumpers: [[520, 555, 42]],
            sands: [[1400, 590, 120, 50]],
            kickers: [[1400, 320, 42]],
            pipes: [{ from: [690, 790], to: [1122, 310], way: [1, 0] }],
            tee: [290, 550],
            way: [[690, 790], [1340, 430], [1620, 310]],
            mark: [480, 275, 0.6],
        },
        {
            greens: [[[480, 180], [1770, 180], [1770, 920], [480, 920], [480, 660], [1400, 660], [1400, 440], [480, 440]]],
            boards: [[[1610, 180], [1770, 340]], [[1770, 760], [1610, 920]]],
            bumpers: [[800, 262, 34]],
            ponds: [[1220, 330, 110, 50], [850, 880, 90, 34]],
            pipes: [{ from: [1010, 372], to: [1010, 682], way: [0, 1] }],
            kickers: [[790, 700, 32]],
            tee: [620, 320],
            way: [[1010, 372], [1010, 800], [620, 780]],
            mark: boxMark,
        },
        {
            greens: [[[150, 560], [1400, 560], [1400, 180], [1770, 180], [1770, 860], [150, 860]]],
            bumpers: [[1240, 640, 30]],
            slopes: [[840, 710, 240, 139, -1, 0]],
            kickers: [[1672, 755, 46]],
            fans: [[620, 710, 459, 80, 1, 0]],
            tee: [300, 710],
            way: [[1540, 690], [1660, 300]],
            mark: [760, 360, 0.8],
        },
        {
            greens: [strip],
            ponds: [[850, 620, 108, 158]],
            sands: [[1290, 850, 120, 40]],
            ramps: [[640, 620, 1, 0]],
            tee: [280, 620],
            way: [[640, 620], [1660, 470]],
            mark: [420, 292, 0.72],
        },
    ],
    [
        {
            greens: [[[150, 250], [1180, 250], [1180, 520], [1770, 520], [1770, 900], [760, 900], [760, 650], [150, 650]]],
            bumpers: [[1400, 640, 36]],
            ponds: [[620, 345, 150, 52], [960, 640, 92, 88]],
            tee: [300, 450],
            way: [[1110, 440], [1120, 790], [1610, 720]],
            mark: [1500, 350, 0.9],
        },
        {
            greens: [box],
            boards: [[[870, 180], [870, 560]], [[1320, 920], [1320, 560]]],
            bumpers: [[1095, 635, 36]],
            sands: [[680, 330, 120, 80], [1120, 800, 110, 60]],
            bars: [[1320, 365, 185, 66, true]],
            kickers: [[1640, 470, 42]],
            tee: [620, 780],
            way: [[880, 660], [1250, 480], [1450, 420], [1600, 790]],
            mark: boxMark,
        },
        {
            greens: [[[520, 180], [1400, 180], [1700, 400], [1700, 700], [1400, 920], [520, 920], [220, 700], [220, 400]]],
            boards: [[[1330, 340], [1440, 440]], [[620, 790], [730, 690]]],
            bumpers: [[680, 400, 44], [1250, 620, 40]],
            sands: [[1230, 290, 100, 60], [780, 840, 120, 50]],
            bars: [[1080, 550, 370, 130, true]],
            kickers: [[960, 550, 52]],
            tee: [380, 560],
            way: [[860, 640], [1330, 760], [1560, 560]],
            mark: [190, 250, 0.55],
        },
        {
            greens: [[[150, 400], [1770, 400], [1770, 700], [150, 700]]],
            boards: [[[790, 400], [790, 585]], [[1140, 700], [1140, 515]]],
            ponds: [[965, 434, 90, 24]],
            sands: [[590, 655, 100, 34], [1340, 655, 100, 34]],
            fans: [[590, 550, 80, 139, 0, 1], [965, 550, 80, 139, 0, -1, 0.5], [1340, 550, 80, 139, 0, 1]],
            tee: [280, 480],
            way: [[700, 640], [880, 640], [1050, 460], [1230, 460], [1640, 520]],
            mark: [360, 260, 0.6],
        },
        {
            greens: [[[150, 440], [960, 440], [960, 920], [150, 920]], [[1100, 180], [1770, 180], [1770, 760], [1100, 760]]],
            kickers: [[640, 480, 40], [922, 700, 40], [640, 880, 40]],
            funnels: [[690, 690, 150]],
            pipes: [{ from: [690, 690], to: [1122, 330], way: [1, 0] }],
            sands: [[1660, 300, 70, 60]],
            ponds: [[1370, 610, 110, 58]],
            tee: [270, 560],
            way: [[690, 690], [1330, 330], [1640, 580]],
            mark: [420, 290, 0.72],
        },
    ],
    [
        {
            greens: [bend(1120, 550, 650, 370, 0, 0.95, 19)],
            bumpers: [[1120, 815, 30], [860, 795, 30]],
            ponds: [[1110, 550, 385, 165]],
            kickers: [[1592, 400, 34], [1592, 700, 34]],
            fans: [[1085, 264, 443, 60, 1, 0]],
            tee: [590, 550],
            way: [[760, 310], [1120, 262], [1450, 330], [1520, 470], [1655, 550]],
            mark: boxMark,
        },
        {
            greens: [[[150, 180], [560, 180], [560, 610], [1770, 610], [1770, 920], [150, 920]]],
            bumpers: [[1000, 700, 36], [1290, 850, 36]],
            ices: [[355, 760, 178, 128], [1150, 765, 190, 60]],
            tee: [355, 300],
            way: [[355, 765], [1620, 765]],
            mark: [1150, 400, 1],
        },
        {
            greens: [[[150, 180], [720, 180], [720, 380], [1240, 380], [1240, 580], [1770, 580], [1770, 920], [1060, 920], [1060, 700], [560, 700], [560, 500], [150, 500]]],
            boards: [[[1290, 850], [1380, 760]]],
            bumpers: [[640, 535, 40]],
            sands: [[440, 260, 120, 50], [1170, 840, 80, 50]],
            bars: [[900, 540, 160, 72, true]],
            kickers: [[1500, 834, 36]],
            tee: [290, 360],
            way: [[780, 510], [1180, 630], [1620, 760]],
            mark: [1500, 385, 1],
        },
        {
            greens: [[[560, 180], [1480, 180], [1480, 920], [560, 920]]],
            boards: [[[1370, 440], [1370, 920]], [[571, 760], [840, 850]], [[1370, 760], [1090, 850]], [[1310, 180], [1480, 275]]],
            ponds: [[965, 890, 90, 20]],
            kickers: [[870, 292, 42], [1060, 440, 42], [760, 550, 38], [950, 620, 42], [1190, 560, 38]],
            slopes: [[965, 700, 380, 50, 0, 1]],
            tee: [1425, 840],
            way: [[1425, 360], [1250, 300], [950, 400], [680, 330]],
            mark: boxMark,
        },
        {
            greens: [[[150, 370], [800, 370], [800, 730], [150, 730]], bend(1300, 550, 400, 350, 0, 0.95, 19)],
            boards: [[[440, 370], [440, 590]]],
            sands: [[1300, 860, 110, 26]],
            kickers: [[1570, 440, 36], [1570, 660, 36]],
            ramps: [[705, 550, 1, 0]],
            funnels: [[1330, 550, 170]],
            tee: [270, 460],
            way: [[470, 664], [705, 550], [1330, 550]],
            mark: [420, 250, 0.6],
        },
    ],
    [
        {
            greens: [[[150, 380], [740, 380], [740, 180], [1180, 180], [1180, 380], [1770, 380], [1770, 720], [1180, 720], [1180, 920], [740, 920], [740, 720], [150, 720]]],
            rotors: [[960, 550, 138, 1]],
            sands: [[960, 245, 120, 40]],
            bumpers: [[520, 470, 34], [1400, 460, 34]],
            tee: [290, 590],
            way: [[780, 690], [1140, 690], [1630, 560]],
            mark: [440, 262, 0.6],
        },
        {
            greens: [[[150, 180], [620, 180], [620, 560], [150, 560]], [[700, 560], [1250, 560], [1250, 920], [700, 920]], [[1330, 180], [1770, 180], [1770, 620], [1330, 620]]],
            bumpers: [[470, 285, 34], [930, 655, 34]],
            sands: [[1640, 520, 90, 50]],
            ponds: [[970, 840, 96, 44]],
            pipes: [{ from: [510, 460], to: [722, 740], way: [1, 0] }, { from: [1140, 660], to: [1352, 400], way: [1, 0] }],
            tee: [280, 290],
            way: [[510, 460], [860, 750], [1140, 660], [1500, 400], [1630, 290]],
            mark: [975, 380, 0.75],
        },
        {
            greens: [[[150, 230], [820, 230], [820, 430], [1100, 430], [1100, 230], [1770, 230], [1770, 900], [1100, 900], [1100, 690], [820, 690], [820, 900], [150, 900]]],
            bumpers: [[1350, 525, 38]],
            sands: [[560, 400, 120, 70], [1480, 690, 130, 80]],
            bars: [[960, 560, 130, 52, true]],
            tee: [330, 760],
            way: [[700, 600], [1230, 500], [1590, 370]],
            mark: [960, 850, 0.5],
        },
        {
            greens: [[[150, 180], [600, 180], [600, 420], [1320, 420], [1320, 180], [1770, 180], [1770, 920], [1320, 920], [1320, 720], [600, 720], [600, 860], [150, 860]]],
            boards: [[[1490, 660], [1770, 660]]],
            kickers: [[420, 560, 44]],
            ponds: [[960, 652, 260, 52]],
            fans: [[960, 570, 95, 139, 0, 1]],
            pipes: [{ from: [260, 770], to: [1342, 830], way: [1, 0] }],
            tee: [280, 310],
            way: [[540, 520], [1400, 510], [1640, 320]],
            mark: [725, 260, 0.55],
        },
        {
            greens: [[[150, 590], [620, 590], [620, 920], [150, 920]], [[150, 180], [700, 180], [700, 500], [150, 500]], [[800, 180], [1770, 180], [1770, 920], [1330, 920], [1330, 480], [800, 480]]],
            bumpers: [[1240, 260, 34]],
            boards: [[[1590, 180], [1770, 360]]],
            sands: [[1440, 600, 70, 60]],
            ramps: [[290, 720, 0, -1], [600, 340, 1, 0]],
            tee: [500, 840],
            way: [[290, 850], [290, 720], [600, 340], [1500, 340], [1600, 780]],
            mark: [980, 740, 0.95],
        },
    ],
    [
        {
            greens: [[[150, 180], [1500, 180], [1500, 920], [560, 920], [560, 640], [1180, 640], [1180, 460], [150, 460]]],
            bumpers: [[760, 250, 32], [1000, 395, 32]],
            slopes: [[1340, 560, 149, 100, 0, 1], [930, 780, 100, 129, 1, 0]],
            tee: [290, 320],
            way: [[1340, 320], [1340, 790], [690, 780]],
            mark: [300, 760, 0.95],
        },
        {
            greens: [[[150, 180], [1600, 180], [1600, 920], [150, 920], [150, 680], [1060, 680], [1060, 420], [150, 420]]],
            boards: [[[1380, 180], [1600, 400]], [[1600, 700], [1380, 920]]],
            bumpers: [[760, 236, 32], [1290, 550, 46]],
            sands: [[1120, 232, 110, 34], [600, 872, 120, 34]],
            bars: [[830, 800, 120, 42, true]],
            tee: [300, 300],
            way: [[1450, 300], [1450, 795], [470, 800]],
            mark: [480, 580, 0.5],
        },
        {
            greens: [[[150, 180], [1770, 180], [1770, 560], [1180, 560], [1180, 920], [150, 920]]],
            bumpers: [[620, 600, 40]],
            kickers: [[1000, 570, 42]],
            ponds: [[430, 430, 190, 76], [880, 760, 84, 110]],
            rotors: [[1250, 370, 120, 1]],
            ices: [[1560, 370, 150, 130]],
            tee: [290, 780],
            way: [[690, 740], [960, 480], [1000, 260], [1480, 250], [1640, 400]],
            mark: [1490, 815, 0.8],
        },
        {
            greens: [box],
            ponds: [[1010, 342, 250, 146], [1010, 758, 250, 146]],
            kickers: [[1410, 550, 52]],
            sands: [[1600, 800, 110, 60]],
            tee: [600, 790],
            way: [[640, 550], [1310, 550], [1370, 420], [1640, 330]],
            mark: boxMark,
        },
        {
            greens: [box],
            boards: [[[1300, 180], [1300, 420]]],
            bumpers: [[800, 330, 38], [1380, 760, 36]],
            ponds: [[1010, 590, 58, 58]],
            funnels: [[1010, 590, 190], [1560, 400, 140]],
            tee: [600, 800],
            way: [[640, 500], [980, 300], [1200, 500], [1560, 400]],
            mark: boxMark,
        },
    ],
    [
        {
            greens: [strip],
            ponds: [[960, 525, 105, 46], [960, 845, 105, 40]],
            rotors: [[660, 680, 110, 1], [1260, 680, 110, -1]],
            tee: [290, 680],
            way: [[440, 850], [800, 860], [1080, 600], [1450, 490], [1640, 690]],
            mark: [420, 292, 0.72],
        },
        {
            greens: [strip],
            sands: [[780, 560, 80, 56], [1140, 800, 80, 56]],
            bars: [[600, 680, 229, 86, true], [960, 680, 229, 86, true, 0.33], [1320, 680, 229, 86, true, 0.66]],
            kickers: [[780, 680, 38], [1140, 680, 38]],
            tee: [290, 680],
            way: [[780, 590], [1140, 772], [1640, 680]],
            mark: [1500, 292, 0.72],
        },
        {
            greens: [[[560, 180], [1770, 180], [1770, 920], [560, 920], [560, 750], [1590, 750], [1590, 350], [560, 350]], bend(1100, 550, 370, 150, 0, 0.9375, 15)],
            boards: [[[1610, 180], [1770, 340]], [[1770, 760], [1610, 920]]],
            pipes: [{ from: [640, 835], to: [775, 560], way: [1, 0] }],
            kickers: [[1130, 550, 40]],
            tee: [660, 265],
            way: [[1640, 265], [1660, 800], [640, 835], [1130, 642], [1340, 550]],
            mark: boxMark,
        },
        {
            greens: [[[150, 180], [430, 180], [430, 480], [1500, 480], [1500, 180], [1770, 180], [1770, 800], [150, 800]]],
            bumpers: [[560, 566, 34]],
            slopes: [[860, 640, 250, 149, 1, 0]],
            rotors: [[1290, 640, 112, 1]],
            tee: [290, 300],
            way: [[300, 660], [1090, 560], [1290, 510], [1620, 640], [1630, 310]],
            mark: [760, 330, 0.65],
        },
        {
            greens: [[[470, 180], [990, 180], [990, 920], [470, 920]], [[1090, 180], [1770, 180], [1770, 920], [1090, 920]]],
            bumpers: [[640, 420, 34]],
            sands: [[1270, 300, 100, 62], [1590, 800, 110, 56]],
            ponds: [[1230, 550, 78, 84]],
            boards: [[[1430, 180], [1430, 400]], [[1430, 920], [1430, 700]]],
            ramps: [[895, 300, 1, 0], [895, 550, 1, 0], [895, 800, 1, 0]],
            tee: [570, 660],
            way: [[700, 800], [895, 800], [1370, 640], [1640, 550]],
            mark: boxMark,
        },
    ],
    [
        {
            greens: [[[150, 180], [880, 180], [880, 460], [430, 460], [430, 920], [150, 920]], [[1040, 180], [1500, 180], [1500, 920], [560, 920], [560, 620], [1040, 620]]],
            boards: [[[1500, 740], [1320, 920]]],
            bumpers: [[1400, 265, 34], [880, 690, 32]],
            bars: [[290, 580, 129, 44, false]],
            slopes: [[560, 320, 70, 129, -1, 0]],
            ponds: [[1400, 520, 84, 60]],
            ices: [[1130, 770, 130, 108]],
            pipes: [{ from: [760, 320], to: [1062, 340], way: [1, 0] }],
            tee: [290, 800],
            way: [[290, 320], [760, 320], [1240, 350], [1170, 780], [690, 780]],
            mark: [1715, 590, 1],
        },
        {
            greens: [[[150, 380], [760, 380], [760, 920], [150, 920]], [[1060, 180], [1770, 180], [1770, 920], [1060, 920]]],
            boards: [[[1060, 470], [1430, 470]], [[1770, 650], [1400, 650]]],
            bumpers: [[520, 560, 38]],
            pipes: [{ from: [650, 490], to: [1082, 320], way: [1, 0] }, { from: [650, 800], to: [1082, 800], way: [1, 0] }, { from: [1690, 560], to: [738, 645], way: [-1, 0] }],
            kickers: [[1330, 340, 40], [1490, 830, 38]],
            tee: [290, 780],
            way: [[650, 800], [1250, 790], [1240, 560], [1560, 550], [1640, 310]],
            mark: [440, 262, 0.6],
        },
        {
            greens: [[[470, 180], ...bend(1560, 418, 210, 238, -0.25, 0.25, 10), ...bend(680, 681, 24, 24, -0.25, -0.75, 4), [1770, 705], [1770, 920], ...bend(680, 681, 210, 239, 0.25, 0.75, 10), ...bend(1560, 418, 24, 24, 0.25, -0.25, 4), [470, 394]]],
            bumpers: [[1120, 526, 32]],
            sands: [[900, 870, 110, 34]],
            fans: [[840, 288, 359, 66, 1, 0], [1400, 812, 359, 66, -1, 0, 0.5]],
            tee: [600, 288],
            way: [[1500, 288], [1680, 420], [1500, 600], [690, 580], [570, 680], [720, 800], [1650, 812]],
            mark: boxMark,
        },
        {
            greens: [[...coil(0, 1.75, 0), ...coil(0.9375, 0, 1)]],
            tee: [566, 545],
            way: [[700, 380], [1050, 262], [1440, 330], [1660, 560], [1500, 780], [1100, 838], [800, 700], [860, 510], [1380, 550]],
            mark: boxMark,
        },
        {
            greens: [[[470, 180], [1770, 180], [1770, 920], [470, 920], [470, 500], [1590, 500], [1590, 420], [470, 420]]],
            bumpers: [[1230, 700, 38]],
            sands: [[1370, 300, 110, 50]],
            ponds: [[900, 568, 130, 40]],
            ramps: [[900, 330, 0, 1]],
            tee: [590, 270],
            way: [[900, 236], [900, 330], [630, 790]],
            mark: boxMark,
        },
    ],
    [
        {
            greens: [box],
            boards: [[[800, 920], [800, 520]], [[1420, 180], [1420, 580]]],
            bumpers: [[1690, 540, 34]],
            sands: [[1290, 860, 120, 34]],
            wheels: [[1110, 550, 230, 13]],
            tee: [620, 800],
            way: [[640, 330], [1560, 740], [1600, 330]],
            mark: boxMark,
        },
        {
            greens: [[[150, 410], [820, 410], [1010, 180], [1770, 180], [1770, 920], [1010, 920], [820, 690], [150, 690]]],
            boards: [[[460, 410], [460, 556]], [[690, 690], [690, 544]]],
            sands: [[1100, 840, 90, 40]],
            wheels: [[1390, 550, 270, 15]],
            tee: [260, 490],
            way: [[490, 632], [740, 460], [1555, 550]],
            mark: [420, 280, 0.68],
        },
        {
            greens: [box],
            boards: [[[470, 550], [1480, 550]]],
            kickers: [[1745, 550, 40]],
            sands: [[1330, 246, 100, 34]],
            wheels: [[1000, 365, 135, 8], [1000, 735, 135, -8]],
            tee: [610, 365],
            way: [[1610, 365], [1610, 735], [600, 735]],
            mark: boxMark,
        },
        {
            greens: [[[150, 420], [780, 420], [780, 700], [150, 700]], [[880, 180], [1770, 180], [1770, 920], [880, 920]]],
            boards: [[[1560, 180], [1560, 540]]],
            sands: [[1000, 270, 76, 48]],
            ponds: [[1450, 854, 110, 34]],
            ramps: [[685, 560, 1, 0]],
            wheels: [[1270, 540, 220, -12]],
            tee: [280, 560],
            way: [[685, 560], [1650, 710], [1665, 330]],
            mark: [420, 280, 0.7],
        },
        {
            greens: [[[150, 460], [790, 460], [790, 920], [150, 920]], [[890, 180], [1770, 180], [1770, 920], [890, 920]]],
            boards: [[[440, 460], [440, 610]], [[1120, 920], [1120, 560]]],
            bars: [[1120, 370, 165, 80, true]],
            funnels: [[610, 720, 150]],
            pipes: [{ from: [610, 720], to: [912, 790], way: [1, 0] }],
            wheels: [[1440, 550, 250, 14]],
            tee: [270, 560],
            way: [[330, 760], [610, 720], [1000, 380], [1440, 550]],
            mark: [420, 300, 0.72],
        },
    ],
];

interface Wall {
    from: Point;
    to: Point;
    radius: number;
}

export interface Rotor extends Point {
    reach: number;
    turn: number;
}

type Area = Point & { wide: number; high: number };

export interface Course {
    greens: Corner[][];
    rims: Corner[][];
    boards: [Corner, Corner][];
    bumpers: (Point & { radius: number })[];
    sands: Area[];
    ices: Area[];
    ponds: Area[];
    slopes: (Area & { push: Point })[];
    bars: (Point & { rail: number; half: number; upright: boolean; late: number })[];
    rotors: Rotor[];
    pipes: { from: Point; to: Point; way: Point }[];
    kickers: (Point & { radius: number })[];
    fans: (Area & { push: Point; late: number; stand: Point })[];
    ramps: (Point & { push: Point; lands: Point })[];
    funnels: (Point & { reach: number; turn: number })[];
    wheels: (Point & { reach: number; seconds: number })[];
    walls: (Wall & { kicker?: number; left: number; right: number; top: number; bottom: number })[];
    tee: Point;
    cup: Point;
    way: Point[];
    mark: Point & { size: number };
    spots: Point[];
}

const insideOf = (outline: readonly Corner[], { x, y }: Point) =>
    outline.reduce((inside, [fromX, fromY], index) => {
        const [toX, toY] = outline[(index + 1) % outline.length];
        return fromY > y !== toY > y && x < fromX + ((toX - fromX) * (y - fromY)) / (toY - fromY) ? !inside : inside;
    }, false);

export const awayFrom = ({ rims, walls }: Pick<Course, "rims" | "walls">, spot: Point, room: number): boolean => !rims.some((rim) => insideOf(rim, spot)) && walls.every(({ from, to }) => apart(nearestOn(from, to, spot), spot) > room);

const spotsOf = (course: Omit<Course, "spots">): Point[] => {
    const { greens, mark, pipes, fans } = course;
    const random = seeded(greens[0][0][0] * 31 + greens[0][0][1] * 7 + greens.flat().length);
    const spots: Point[] = [];
    for (let tries = 0; tries < 700 && spots.length < 26; tries++) {
        const spot = { x: between(random, 24, boardWidth - 24), y: between(random, 150, 1010) };
        const clear = awayFrom(course, spot, 96) && apart(spot, { x: mark.x, y: mark.y - 50 * mark.size }) > 60 + 190 * mark.size && (Math.abs(spot.x - boardWidth / 2) > 210 || spot.y > 230) && pipes.every(({ from, to }) => apart(nearestOn(from, to, spot), spot) > 86) && fans.every(({ stand }) => apart(stand, spot) > 124);
        if (clear && spots.every((other) => apart(other, spot) > 92)) spots.push(spot);
    }
    return spots.sort((one, other) => one.y - other.y);
};

const cornerReach = 48;
const roundedOff = (corners: readonly Corner[]): Corner[] =>
    corners.flatMap(([x, y], index) => {
        const [before, after] = [corners[(index + corners.length - 1) % corners.length], corners[(index + 1) % corners.length]].map(([toX, toY]) => {
            const share = Math.min(0.5, cornerReach / Math.sqrt((toX - x) * (toX - x) + (toY - y) * (toY - y)));
            return [x + (toX - x) * share, y + (toY - y) * share];
        });
        return [0, 0.2, 0.4, 0.6, 0.8, 1].map((share): Corner => {
            const [from, over, to] = [(1 - share) * (1 - share), 2 * share * (1 - share), share * share];
            return [before[0] * from + x * over + after[0] * to, before[1] * from + y * over + after[1] * to];
        });
    });

const roomOf = ({ from, to, radius }: Wall) => {
    const reach = radius + ballRadius;
    return { left: Math.min(from.x, to.x) - reach, right: Math.max(from.x, to.x) + reach, top: Math.min(from.y, to.y) - reach, bottom: Math.max(from.y, to.y) + reach };
};

const middleY = 550;
const courses = new Map<string, Course>();
export const courseOf = ({ round, layout, across, down }: Pick<Hole, "round" | "layout" | "across" | "down">): Course => {
    const key = `${round} ${layout} ${across} ${down}`;
    const known = courses.get(key);
    if (known) return known;
    const { greens, boards = [], bumpers = [], sands = [], ices = [], ponds = [], slopes = [], bars = [], rotors = [], pipes = [], kickers = [], fans = [], ramps = [], funnels = [], wheels = [], tee, way, mark } = layouts[round - 1][layout];
    const [sideways, upright] = [across ? -1 : 1, down ? -1 : 1];
    const turned = ([x, y]: Corner): Corner => [across ? boardWidth - x : x, down ? middleY * 2 - y : y];
    const at = (corner: Corner): Point => ({ x: turned(corner)[0], y: turned(corner)[1] });
    const areaOf = ([x, y, wide, high]: Oval): Area => ({ ...at([x, y]), wide, high });
    const rims = greens.map((green) => roundedOff(green.map(turned)));
    const bare: Omit<Course, "spots"> = {
        greens: greens.map((green) => green.map(turned)),
        rims,
        boards: boards.map(([from, to]) => [turned(from), turned(to)]),
        bumpers: bumpers.map(([x, y, radius]) => ({ ...at([x, y]), radius })),
        sands: sands.map(areaOf),
        ices: ices.map(areaOf),
        ponds: ponds.map(areaOf),
        slopes: slopes.map(([x, y, wide, high, pushX, pushY]) => ({ ...areaOf([x, y, wide, high]), push: { x: pushX * sideways, y: pushY * upright } })),
        bars: bars.map(([x, y, rail, half, stands, late = 0]) => ({ ...at([x, y]), rail, half, upright: stands, late })),
        rotors: rotors.map(([x, y, reach, turn]) => ({ ...at([x, y]), reach, turn: turn * sideways * upright })),
        pipes: pipes.map(({ from, to, way: [wayX, wayY] }) => ({ from: at(from), to: at(to), way: { x: wayX * sideways, y: wayY * upright } })),
        kickers: kickers.map(([x, y, radius]) => ({ ...at([x, y]), radius })),
        fans: fans.map(([x, y, wide, high, blowX, blowY, late = 0]) => ({ ...areaOf([x, y, wide, high]), push: { x: blowX * sideways, y: blowY * upright }, late, stand: at([x - blowX * (wide + fanOff), y - blowY * (high + fanOff)]) })),
        ramps: ramps.map(([x, y, pushX, pushY]) => ({ ...at([x, y]), push: { x: pushX * sideways, y: pushY * upright }, lands: at([x + pushX * (rampLong + 300), y + pushY * (rampLong + 300)]) })),
        funnels: funnels.map(([x, y, reach]) => ({ ...at([x, y]), reach, turn: sideways * upright })),
        wheels: wheels.map(([x, y, reach, seconds]) => ({ ...at([x, y]), reach, seconds: seconds * sideways * upright })),
        walls: [
            ...rims.flatMap((rim) => rim.map(([x, y], index) => ({ from: { x, y }, to: { x: rim[(index + 1) % rim.length][0], y: rim[(index + 1) % rim.length][1] }, radius: edgeHalf }))),
            ...boards.map(([from, to]) => ({ from: at(from), to: at(to), radius: edgeHalf })),
            ...bumpers.map(([x, y, radius]) => ({ from: at([x, y]), to: at([x, y]), radius })),
            ...rotors.map(([x, y]) => ({ from: at([x, y]), to: at([x, y]), radius: hubRadius })),
            ...kickers.map(([x, y, radius], kicker) => ({ from: at([x, y]), to: at([x, y]), radius, kicker })),
            ...ramps.flatMap(([x, y, pushX, pushY]) => {
                const on = (ahead: number, aside: number): Point => at([x + pushX * ahead - pushY * aside, y + pushY * ahead + pushX * aside]);
                return [[on(-rampLong, -rampWide), on(rampLong, -rampWide)], [on(rampLong, -rampWide), on(rampLong, rampWide)], [on(rampLong, rampWide), on(-rampLong, rampWide)]].map(([from, to]) => ({ from, to, radius: railHalf }));
            }),
        ].map((wall) => ({ ...wall, ...roomOf(wall) })),
        tee: at(tee),
        cup: at(way[way.length - 1]),
        way: way.map(at),
        mark: { x: at([mark[0], 0]).x, y: down ? middleY * 2 - mark[1] + 100 * mark[2] : mark[1], size: mark[2] },
    };
    const course: Course = { ...bare, spots: spotsOf(bare) };
    courses.set(key, course);
    return course;
};

export const barAt = ({ x, y, rail, half, upright, late }: Course["bars"][number], since: number): Wall => {
    const turns = Math.max(0, since) / barTurn + late;
    const part = (turns % 0.5) * 2;
    const along = (turns % 1 < 0.5 ? 1 : -1) * 4 * part * (1 - part) * (rail - half - barRadius);
    const end = (way: number): Point => (upright ? { x, y: y + along + way * half } : { x: x + along + way * half, y });
    return { from: end(-1), to: end(1), radius: barRadius };
};

export const armsAt = ({ x, y, reach, turn }: Rotor, since: number): Wall[] => {
    const part = (Math.max(0, since) / quarterTurn) % 1;
    const half = part * (0.7854 + 0.2146 * part * part);
    const [toX, toY] = [((1 - half * half) / (1 + half * half)) * (reach - armRadius), ((2 * half) / (1 + half * half)) * (reach - armRadius) * turn];
    return [[toX, toY], [-toY, toX]].map(([wide, high]) => ({ from: { x: x - wide, y: y - high }, to: { x: x + wide, y: y + high }, radius: armRadius }));
};
export const spinSpeed = 1571 / quarterTurn;

export const blows = ({ late }: Course["fans"][number], since: number): boolean => (Math.max(0, since) / fanTurn + late) % 1 < 0.5;

export const carried = ({ wheels }: Pick<Course, "wheels">, spot: Point, since: number): Point => {
    const wheel = wheels.find((wheel) => apart(wheel, spot) < wheel.reach);
    if (!wheel) return spot;
    const turns = ((((since / (wheel.seconds * 250)) % 4) + 4) % 4);
    const part = turns % 1;
    const half = part * (0.7854 + 0.2146 * part * part);
    let [across, down] = [(1 - half * half) / (1 + half * half), (2 * half) / (1 + half * half)];
    for (let quarter = 1; quarter <= turns; quarter++) [across, down] = [-down, across];
    const [offX, offY] = [spot.x - wheel.x, spot.y - wheel.y];
    return { x: wheel.x + offX * across - offY * down, y: wheel.y + offX * down + offY * across };
};

const within = ({ x, y, wide, high }: Area, spotX: number, spotY: number): boolean => ((spotX - x) * (spotX - x)) / (wide * wide) + ((spotY - y) * (spotY - y)) / (high * high) < 1;

interface Roll {
    path: Point[];
    rest: Point;
    restAt: number;
    in: number | null;
    wet: number | null;
    under: [from: number, to: number][];
    hits: number[];
    kicks: [at: number, kicker: number][];
    jumps: [from: number, to: number][];
    swirls: number[];
    rides: number[];
}

export const rollOf = (hole: Hole, ball: Ball, steps = mostSteps): Roll => {
    const course = courseOf(hole);
    const { walls, sands, ices, ponds, slopes, bars, rotors, pipes, fans, ramps, funnels, wheels, cup } = course;
    const roll: Roll = { path: [{ x: ball.x, y: ball.y }], rest: { x: ball.x, y: ball.y }, restAt: ball.at, in: null, wet: null, under: [], hits: [], kicks: [], jumps: [], swirls: [], rides: [] };
    const isRiding = carried(course, cup, 1000) !== cup;
    let [wasIn, wasOn] = [false, wheels.some((wheel) => apart(wheel, ball) < wheel.reach)];
    let { x, y, speedX, speedY } = ball;
    const bounce = ({ from, to, radius, kicker }: Wall & { kicker?: number }, time: number, slideX = 0, slideY = 0, spin = 0) => {
        const reach = radius + ballRadius;
        const [alongX, alongY] = [to.x - from.x, to.y - from.y];
        const span = alongX * alongX + alongY * alongY;
        const share = span > 0 ? clamp(((x - from.x) * alongX + (y - from.y) * alongY) / span, 0, 1) : 0;
        const [onX, onY] = [from.x + alongX * share, from.y + alongY * share];
        const [offX, offY] = [x - onX, y - onY];
        const squared = offX * offX + offY * offY;
        if (squared >= reach * reach || squared === 0) return;
        const away = Math.sqrt(squared);
        x = onX + (offX / away) * reach;
        y = onY + (offY / away) * reach;
        const [pushX, pushY] = [slideX - spin * (onY - (from.y + to.y) / 2), slideY + spin * (onX - (from.x + to.x) / 2)];
        const into = ((speedX - pushX) * offX + (speedY - pushY) * offY) / away;
        if (into >= 0) return;
        const back = into * (1 + kept) - (kicker === undefined || roll.kicks.length >= mostKicks ? 0 : kick);
        speedX -= (back * offX) / away;
        speedY -= (back * offY) / away;
        if (kicker !== undefined) {
            const most = Math.min(1, quickest / Math.sqrt(speedX * speedX + speedY * speedY));
            speedX *= most;
            speedY *= most;
            roll.kicks.push([Math.round(time), kicker]);
        } else if (into < -softest) roll.hits.push(Math.round(time));
    };
    let moving = speedX !== 0 || speedY !== 0;
    for (let step = 1; moving && step <= steps; step++) {
        const time = ball.at + step * stepFor;
        let uphill = false;
        for (const bar of bars) {
            const [aside, along] = bar.upright ? [x - bar.x, y - bar.y] : [y - bar.y, x - bar.x];
            if (Math.abs(aside) >= ridge.reach || Math.abs(along) >= bar.rail) continue;
            uphill = true;
            if (bar.upright) speedX += (aside < 0 ? -1 : 1) * ridge.push * stepSeconds;
            else speedY += (aside < 0 ? -1 : 1) * ridge.push * stepSeconds;
        }
        for (const rotor of rotors) {
            const [offX, offY] = [x - rotor.x, y - rotor.y];
            const far = Math.sqrt(offX * offX + offY * offY);
            if (far >= rotor.reach + ballRadius || far === 0) continue;
            uphill = true;
            speedX += (offX / far) * ridge.push * stepSeconds;
            speedY += (offY / far) * ridge.push * stepSeconds;
        }
        for (const slope of slopes) {
            if (Math.abs(x - slope.x) >= slope.wide || Math.abs(y - slope.y) >= slope.high) continue;
            speedX += slope.push.x * slopePush * stepSeconds;
            speedY += slope.push.y * slopePush * stepSeconds;
        }
        for (const fan of fans) {
            if (Math.abs(x - fan.x) >= fan.wide || Math.abs(y - fan.y) >= fan.high || !blows(fan, time - hole.at)) continue;
            speedX += fan.push.x * gust * stepSeconds;
            speedY += fan.push.y * gust * stepSeconds;
        }
        const ramp = ramps.find(({ x: midX, y: midY, push }) => Math.abs((x - midX) * push.x + (y - midY) * push.y) < rampLong && Math.abs((x - midX) * push.y - (y - midY) * push.x) < rampWide);
        if (ramp) {
            uphill = true;
            speedX -= ramp.push.x * climb * stepSeconds;
            speedY -= ramp.push.y * climb * stepSeconds;
        }
        const funnel = funnels.find(({ x: midX, y: midY, reach }) => (x - midX) * (x - midX) + (y - midY) * (y - midY) < reach * reach);
        if (funnel) {
            uphill = true;
            const [offX, offY] = [funnel.x - x, funnel.y - y];
            const far = Math.sqrt(offX * offX + offY * offY) || 1;
            const inward = funnelPull * (1.7 - far / funnel.reach);
            const swirl = (funnelSwirl * funnel.turn) / funnel.reach;
            speedX += ((offX * inward) / far - offY * swirl) * stepSeconds;
            speedY += ((offY * inward) / far + offX * swirl) * stepSeconds;
            if (!wasIn && speedX * speedX + speedY * speedY < 640000) roll.swirls.push(Math.round(time));
        }
        const wheel = wheels.find(({ x: midX, y: midY, reach }) => (x - midX) * (x - midX) + (y - midY) * (y - midY) < reach * reach);
        const spin = wheel ? (Math.PI * 2) / wheel.seconds : 0;
        const [slideX, slideY] = wheel ? [(wheel.y - y) * spin, (x - wheel.x) * spin] : [0, 0];
        if (wheel && !wasOn) roll.rides.push(Math.round(time));
        [wasIn, wasOn] = [!!funnel, !!wheel];
        const speed = Math.sqrt((speedX - slideX) * (speedX - slideX) + (speedY - slideY) * (speedY - slideY));
        const slowing = slowdown * (wheel ? wheelGrip : sands.some((sand) => within(sand, x, y)) ? sandFactor : funnel ? funnelFactor : ices.some((ice) => within(ice, x, y)) ? iceFactor : 1) * stepSeconds;
        const left = speed > slowing ? (speed - slowing) / speed : 0;
        speedX = slideX + (speedX - slideX) * left;
        speedY = slideY + (speedY - slideY) * left;
        x += speedX * stepSeconds;
        y += speedY * stepSeconds;
        const upSpeed = ramp ? speedX * ramp.push.x + speedY * ramp.push.y : 0;
        if (ramp && upSpeed > 0 && (x - ramp.x) * ramp.push.x + (y - ramp.y) * ramp.push.y > rampLong - railHalf - ballRadius - 1) {
            const { push } = ramp;
            const flight = flySteps * stepSeconds;
            const aside = (speedX * push.y - speedY * push.x) * straightened;
            const far = clamp(upSpeed * flight, ...flies);
            const from = { x, y };
            const ahead = far + rampLong - ((x - ramp.x) * push.x + (y - ramp.y) * push.y);
            const to = { x: x + push.x * ahead + push.y * aside * flight, y: y + push.y * ahead - push.x * aside * flight };
            for (let part = 1; part <= flySteps; part++) roll.path.push({ x: from.x + ((to.x - from.x) * part) / flySteps, y: from.y + ((to.y - from.y) * part) / flySteps });
            step += flySteps - 1;
            const down = ball.at + step * stepFor;
            roll.jumps.push([time - stepFor, down]);
            roll.restAt = Math.round(down);
            const on = (far / flight) * landed;
            [x, y, speedX, speedY, moving] = [to.x, to.y, push.x * on + push.y * aside, push.y * on - push.x * aside, true];
            continue;
        }
        for (const wall of walls) if (x > wall.left && x < wall.right && y > wall.top && y < wall.bottom) bounce(wall, time);
        for (const bar of bars) {
            const [was, now] = [barAt(bar, time - stepFor - hole.at), barAt(bar, time - hole.at)];
            bounce(now, time, (now.from.x - was.from.x) / stepSeconds, (now.from.y - was.from.y) / stepSeconds);
        }
        for (const rotor of rotors) for (const arm of armsAt(rotor, time - hole.at)) bounce(arm, time, 0, 0, rotor.turn * spinSpeed);
        moving = left > 0 || uphill;
        roll.restAt = Math.round(time);
        roll.path.push({ x, y });
        const { x: overX, y: overY } = isRiding ? carried(course, cup, time - hole.at) : cup;
        const [cupX, cupY] = [x - overX, y - overY];
        if (cupX * cupX + cupY * cupY < cupRadius * cupRadius && (speedX - slideX) * (speedX - slideX) + (speedY - slideY) * (speedY - slideY) < dropSpeed * dropSpeed) {
            roll.in = roll.restAt;
            break;
        }
        if (ponds.some((pond) => within(pond, x, y))) {
            roll.wet = roll.restAt;
            roll.restAt += wetFor;
            return roll;
        }
        const pipe = pipes.find(({ from }) => (x - from.x) * (x - from.x) + (y - from.y) * (y - from.y) < mouthRadius * mouthRadius);
        if (!pipe) continue;
        const { from, to, way } = pipe;
        const out = clamp(speed, ...tubeSpeeds);
        for (let along = 1; along <= tubeSteps; along++) roll.path.push({ x: from.x + ((to.x - from.x) * along) / tubeSteps, y: from.y + ((to.y - from.y) * along) / tubeSteps });
        roll.under.push([time, time + tubeSteps * stepFor]);
        step += tubeSteps;
        [x, y, speedX, speedY, moving] = [to.x, to.y, way.x * out, way.y * out, true];
    }
    roll.rest = { x, y };
    return roll;
};

const rolls = new Map<string, Roll>();
const rolled = (hole: Hole, ball: Ball): Roll => {
    const key = `${hole.at} ${hole.layout} ${hole.across} ${hole.down} ${ball.at} ${ball.x} ${ball.y} ${ball.speedX} ${ball.speedY}`;
    const roll = rolls.get(key) ?? rollOf(hole, ball);
    if (rolls.size > 300) rolls.clear();
    rolls.set(key, roll);
    return roll;
};

export const restOf = (hole: Hole, { rest, restAt }: Pick<Roll, "rest" | "restAt">, at: number): Point => carried(courseOf(hole), rest, at - restAt);

export const puttOf = (from: Point, aim: Point, at: number, putts: number): Ball => {
    const [toX, toY] = [aim.x - from.x, aim.y - from.y];
    const held = Math.min(pull, quickest / (Math.hypot(toX, toY) || 1));
    return { x: Math.round(from.x * 10) / 10, y: Math.round(from.y * 10) / 10, speedX: Math.round(toX * held) + 0, speedY: Math.round(toY * held) + 0, at, putts };
};

const puttBy = (hole: Hole, last: Ball, aim: Point, at: number): Ball | null => {
    const roll = rolled(hole, last);
    if (roll.in !== null || at < Math.max(hole.at, roll.restAt - pageAhead) || at >= hole.until) return null;
    const leaves = Math.max(at, roll.restAt);
    const rest = restOf(hole, roll, leaves);
    return apart(rest, aim) < aimLeast ? null : puttOf(rest, aim, leaves, last.putts + 1);
};

const crosses = (one: Point, other: Point, from: Point, to: Point): boolean => {
    const side = (start: Point, end: Point, spot: Point) => (end.x - start.x) * (spot.y - start.y) - (end.y - start.y) * (spot.x - start.x) > 0;
    return side(one, other, from) !== side(one, other, to) && side(from, to, one) !== side(from, to, other);
};

const wetEvery = 14;
export const clearTo = ({ walls, ponds }: Course, from: Point, to: Point): boolean => {
    const gapTo = (wall: Wall) => (crosses(from, to, wall.from, wall.to) ? 0 : Math.min(apart(nearestOn(wall.from, wall.to, from), from), apart(nearestOn(wall.from, wall.to, to), to), apart(nearestOn(from, to, wall.from), wall.from), apart(nearestOn(from, to, wall.to), wall.to)));
    if (walls.some((wall) => gapTo(wall) < wall.radius + ballRadius - 1)) return false;
    const count = ponds.length && Math.ceil(apart(from, to) / wetEvery);
    return Array.from({ length: count }, (_, step) => (step + 1) / count).every((share) => !ponds.some(({ x, y, wide, high }) => within({ x, y, wide: wide + 12, high: high + 12 }, from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share)));
};

export const leapOf = ({ pipes, ramps }: Course, spot: Point): Point | undefined => pipes.find(({ from }) => apart(from, spot) < 1)?.to ?? ramps.find((ramp) => apart(ramp, spot) < 1)?.lands;

export const wayLeft = (course: Course, from: Point): number => {
    const { way } = course;
    const legs = way.map((spot, index) => (way[index + 1] ? apart(leapOf(course, spot) ?? spot, way[index + 1]) : 0));
    return way.reduce((least, spot, index) => Math.min(least, clearTo(course, from, spot) ? apart(from, spot) + legs.slice(index).reduce((sum, leg) => sum + leg, 0) : Infinity), Infinity);
};

const holeOf = (random: Random, places: readonly number[], round: number, at: number): Hole => ({ round, layout: Math.floor(random() * layouts[round - 1].length), place: places[round - 1], across: random() < 0.5, down: random() < 0.5, at, until: at + holeFor(round) });

const teedUp = (hole: Hole, slots: readonly number[]): Balls => Object.fromEntries(slots.map((slot) => [slot, { ...courseOf(hole).tee, speedX: 0, speedY: 0, at: hole.at, putts: 0 }]));

const startHole = (game: MiniGolfGame, hole: Hole, effects: Effect[]) => {
    Object.assign(game, { hole, next: null, balls: teedUp(hole, game.slots), gains: null, endedAt: null });
    effects.push({ kind: "note", text: `Started Hole ${game.hole.round} Of ${holes}` });
};

export const payFor = (putts: number): number => Math.max(1, bestPay + 1 - putts);

export const gainsOf = (hole: Hole, balls: Balls): BySlot => {
    const sunk = Object.keys(balls).map((slot) => ({ slot: Number(slot), putts: balls[Number(slot)].putts, at: rolled(hole, balls[Number(slot)]).in ?? Infinity }));
    const first = Math.min(...sunk.map(({ at }) => at));
    return Object.fromEntries(sunk.map(({ slot, putts, at }) => [slot, at === Infinity ? 0 : payFor(putts) + (at === first ? 1 : 0)]));
};

const settle = (game: MiniGolfGame, now: number, effects: Effect[]) => {
    game.gains = gainsOf(game.hole, Object.fromEntries(game.slots.map((slot) => [slot, game.balls[slot]])));
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + resultFor;
    game.next = game.hole.round < holes ? holeOf(game.random, game.places, game.hole.round + 1, game.nextAt) : null;
    for (const slot of game.slots) {
        game.points[slot] += game.gains[slot];
        if (game.gains[slot] && game.balls[slot].putts === 1) game.aces[slot] += 1;
        effects.push({ kind: "sound", name: game.gains[slot] ? "coin" : "miss", slot });
    }
    effects.push({ kind: "note", text: `Finished Hole ${game.hole.round}, ${game.slots.filter((slot) => game.gains?.[slot]).length} In` });
};

interface Plan {
    angle: number;
    held: number;
}

const strengths = [0.9, 1.15, 1.5, 2];
const swings = [0, -0.09, 0.09];
const wideSwings = [0, -0.08, 0.08, -0.17, 0.17, -0.27, 0.27, -0.4, 0.4];
const everyWay = Array.from({ length: 16 }, (_, turn) => (turn * Math.PI) / 8);
export const planOf = (hole: Hole, last: Pick<Roll, "rest" | "restAt">, at = Math.max(hole.at, last.restAt) + 1000): Plan => {
    const course = courseOf(hole);
    const rest = restOf(hole, last, at);
    const target = course.way.findLast((spot) => clearTo(course, rest, spot));
    const beyond = !target ? 0 : course.ramps.some((ramp) => apart(ramp, target) < 1) ? 460 : leapOf(course, target) ? 90 : 0;
    const isCup = !!target && apart(target, course.cup) < 1;
    let best = { angle: 0, held: 200, left: Infinity };
    for (const strength of strengths) {
        let [goal, speed] = [target, 0];
        for (let guess = 0; guess < 3; guess++) {
            const far = goal ? apart(rest, goal) + beyond : 500;
            speed = Math.min(quickest, Math.sqrt(2 * slowdown * far * strength));
            if (isCup) goal = carried(course, course.cup, at - hole.at + ((speed - Math.sqrt(Math.max(0, speed * speed - 2 * slowdown * (far - beyond)))) / slowdown) * 1000);
        }
        const ahead = goal ? Math.atan2(goal.y - rest.y, goal.x - rest.x) : 0;
        const held = speed / pull;
        for (const swing of target ? (course.wheels.length ? wideSwings : swings) : everyWay) {
            const angle = ahead + swing;
            const roll = rollOf(hole, puttOf(rest, { x: rest.x + Math.cos(angle) * held, y: rest.y + Math.sin(angle) * held }, at, 1));
            const left = roll.in !== null ? strength - 10 : roll.wet !== null ? 9000 : wayLeft(course, carried(course, roll.rest, hole.at - roll.restAt));
            if (left < best.left) best = { angle, held, left };
        }
    }
    return best;
};

const sweets = [terrain.macaw, terrain.gold, terrain.lava, terrain.leaf];
const petals = [terrain.bloom, terrain.gold, terrain.sail, terrain.macaw];

const flowerBed = (context: Paint, random: Random, x: number, y: number) => {
    disc(context, terrain.timber, x, y, 46, 27);
    disc(context, terrain.trunk, x, y - 2, 40, 22);
    const colour = pick(random, petals);
    for (let flower = 0; flower < 22; flower++) {
        const [angle, far] = [flower * 2.4, Math.sqrt(flower / 22)];
        const [left, top] = [x + Math.cos(angle) * 36 * far, y - 6 + Math.sin(angle) * 18 * far];
        disc(context, terrain.leaf, left, top + 5, 6, 5);
        disc(context, flower % 5 ? colour : terrain.sail, left, top, 5.5);
        disc(context, terrain.trunk, left, top, 1.8);
    }
};

const topiary = (context: Paint, x: number, y: number) => {
    shadow(context, x, y + 34, 26);
    block(context, terrain.tile, x - 17, y + 12, 34, 24, 5);
    block(context, terrain.trunk, x - 3, y - 6, 6, 20);
    for (const [up, reach] of [[-2, 25], [-34, 18], [-58, 12]]) disc(context, domed(context, terrain.frond, x, y + up, reach), x, y + up, reach);
};

const gardenThings = (context: Paint, random: Random, { x, y }: Point) => {
    const kind = random();
    if (kind < 0.34) oak(context, x, y + 42, between(random, 1.3, 1.8));
    else if (kind < 0.64) flowerBed(context, random, x, y);
    else if (kind < 0.82) bush(context, random, x, y + 20, 2.1);
    else topiary(context, x, y);
};

const barrel = (context: Paint, x: number, y: number) => {
    shadow(context, x, y + 24, 24);
    block(context, terrain.trunk, x - 21, y - 26, 42, 50, 12);
    for (const band of [-14, 8]) block(context, terrain.crag, x - 22, y + band, 44, 6, 3);
    disc(context, terrain.plank, x, y - 24, 19, 7);
};

const courtThings = (context: Paint, random: Random, { x, y }: Point, place: number) => {
    if (place % 3 === 0) {
        shadow(context, x, y + 34, 18);
        block(context, terrain.timber, x - 5, y - 22, 10, 56, 4);
        return block(context, terrain.gold, x - 13, y - 30, 26, 11, 4);
    }
    const kind = random();
    if (kind < 0.4) oak(context, x, y + 42, between(random, 1.2, 1.7));
    else if (kind < 0.65) barrel(context, x, y);
    else if (kind < 0.85) bush(context, random, x, y + 20, 2);
    else rocks(context, x, y + 18, 1.8);
};

const islet = (context: Paint, random: Random, { x, y }: Point) => {
    const kind = random();
    if (kind < 0.3) {
        disc(context, terrain.surf, x, y + 22, 40, 15);
        return rocks(context, x, y + 20, 2);
    }
    for (const [colour, wide, high] of [[terrain.surf, 58, 27], [terrain.sand, 48, 20]] as const) disc(context, colour, x, y + 28, wide, high);
    if (kind < 0.75) return palm(context, x, y + 26, 1.7, 38);
    line(context, terrain.trunk, 5, [[x, y + 26], [x + 5, y - 22]]);
    for (const [from, colour] of [[-44, terrain.tile], [-15, terrain.sail], [15, terrain.tile]] as const) shape(context, colour, [[x + 5 + from, y - 12], [x + 5, y - 46], [x + 35 + from, y - 12]], 6);
};

const paintWindmill = (context: Paint, { x, y, size }: Course["mark"]) => {
    const at = (across: number, up: number): Spot => [x + across * size, y - up * size];
    const bar = (colour: string, across: number, up: number, wide: number, high: number, radius = 2) => block(context, colour, ...at(across, up), wide * size, high * size, radius * size);
    shade(context, ...at(0, -142), 104 * size, 30 * size);
    shape(context, terrain.plaster, [at(-64, -146), at(-40, 66), at(40, 66), at(64, -146)], 10);
    shape(context, terrain.shadow, [at(16, -146), at(12, 66), at(40, 66), at(64, -146)], 10);
    for (const [across, up] of [[-44, -96], [-18, -60], [22, -108], [-30, 20], [14, 34], [34, -30]]) bar(alpha(terrain.trunk, 0.35), across, up, 20, 9, 3);
    shape(context, terrain.tile, [at(-52, 58), at(-34, 104), at(34, 104), at(52, 58)], 16);
    shape(context, terrain.shadow, [at(10, 58), at(8, 104), at(34, 104), at(52, 58)], 16);
    bar(terrain.timber, -74, -62, 148, 10, 5);
    for (let post = -3; post <= 3; post++) bar(terrain.timber, post * 22 - 2, -42, 5, 22);
    bar(terrain.timber, -72, -40, 144, 6, 3);
    bar(terrain.timber, -19, -92, 38, 54, 14);
    bar(terrain.water, -11, -8, 22, 28, 9);
    for (let flower = 0; flower < 15; flower++) {
        const spot = at((flower - 7) * 14, -146 - (flower % 2) * 8);
        disc(context, terrain.frond, spot[0], spot[1] + 4, 11 * size, 8 * size);
        disc(context, petals[flower % 4], ...spot, 5.5 * size);
    }
};

const drawSails = (context: Paint, { x, y, size }: Course["mark"], now: number) => {
    context.save();
    context.translate(x, y - 66 * size);
    context.scale(size, size);
    context.rotate(now / 2600);
    for (let sail = 0; sail < 4; sail++) {
        context.rotate(Math.PI / 2);
        block(context, alpha("#fff8e6", 0.94), 4, -122, 30, 92, 6);
        for (let rung = 0; rung < 4; rung++) line(context, "#a47a4f", 3, [[2, -116 + rung * 26], [34, -116 + rung * 26]]);
        line(context, "#8a6239", 7, [[0, 0], [0, -126]]);
    }
    disc(context, domed(context, "#c98b52", 0, 0, 13), 0, 0, 13);
    context.restore();
};

export const paintCastle = (context: Paint, { x, y, size }: Course["mark"]) => {
    const at = (across: number, up: number): Spot => [x + across * size, y - up * size];
    const bar = (colour: string, across: number, up: number, wide: number, high: number, radius: number) => block(context, colour, ...at(across, up), wide * size, high * size, radius * size);
    shade(context, ...at(0, -140), 168 * size, 32 * size);
    for (let tooth = -3; tooth < 3; tooth++) bar(terrain.slab, tooth * 30 + 6, 54, 20, 24, 4);
    bar(terrain.slab, -96, 40, 192, 182, 4);
    for (const [across, up] of [[-62, 24], [34, 20], [-70, -22], [44, -34], [-14, 26], [60, -84], [-78, -92]]) bar(alpha(terrain.crag, 0.6), across, up, 26, 11, 4);
    for (const side of [-1, 1]) {
        const left = side * 106 - 38;
        bar(terrain.slab, left, 92, 76, 236, 6);
        bar(terrain.shadow, left + 48, 92, 28, 236, 6);
        for (const tooth of [-5, 22, 49]) bar(terrain.slab, left + tooth, 112, 20, 30, 4);
        for (const [across, up] of [[8, 60], [34, 10], [6, -50], [28, -100]]) bar(alpha(terrain.crag, 0.6), left + across, up, 24, 11, 4);
        shape(context, terrain.slate, [at(side * 106 - 50, 104), at(side * 106, 196), at(side * 106 + 50, 104)], 10);
        shape(context, terrain.shadow, [at(side * 106 + 10, 104), at(side * 106, 196), at(side * 106 + 50, 104)], 10);
        bar(terrain.gold, side * 106 - 10, 62, 20, 34, 10);
    }
    bar(terrain.timber, -44, -20, 88, 122, 42);
    bar(colours.chrome, -36, -30, 72, 112, 34);
    for (let rod = -2; rod <= 2; rod++) line(context, terrain.crag, 5 * size, [at(rod * 14, -34 - Math.abs(rod) * 8), at(rod * 14, -92)]);
    for (const up of [-54, -78]) line(context, terrain.crag, 5 * size, [at(-34, up), at(34, up)]);
    shape(context, terrain.tile, [at(-20, 30), at(20, 30), at(20, -2), at(0, -16), at(-20, -2)], 6);
    disc(context, terrain.gold, ...at(0, 12), 8 * size);
};

export const waving = (x: number, y: number, wide: number, high: number, now: number): Spot[] => {
    const steps = [0, 0.25, 0.5, 0.75, 1];
    const wave = (along: number) => Math.sin(now / 240 - along * 4) * along * high * 0.18;
    return [...steps.map((along): Spot => [x + along * wide, y + along * high * 0.18 + wave(along)]), ...steps.toReversed().map((along): Spot => [x + along * wide, y + high - along * high * 0.18 + wave(along)])];
};

const drawBanners = (context: Paint, { x, y, size }: Course["mark"], now: number) => {
    for (const side of [-1, 1]) {
        const [left, top] = [x + side * 106 * size, y - 192 * size];
        line(context, "#e7dcc3", 4 * size, [[left, top], [left, top - 46 * size]]);
        shape(context, "#e58a4e", waving(left, top - 46 * size, 46 * size, 24 * size, now + side * 200), 4);
    }
};

const drawWhale = (context: Paint, { x, y, size }: Course["mark"], now: number) => {
    const bob = Math.sin(now / 1100) * 4;
    const tail = Math.sin(now / 900) * 8;
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    for (const [reach, strength] of [[148, 0.16], [126, 0.3]]) disc(context, alpha("#e9fbff", strength), 4, 46, reach + Math.sin(now / 700) * 4, reach * 0.22);
    line(context, "#4d93c9", 24, [[80, 34], [112, 16], [124, -18 + tail]]);
    for (const side of [-1, 1]) disc(context, "#4d93c9", 124 + side * 22, -30 + tail, 25, 11, side * 0.5);
    context.beginPath();
    context.moveTo(-112, 46);
    context.bezierCurveTo(-122, -54 + bob, 4, -86 + bob, 62, -28 + bob);
    context.quadraticCurveTo(96, 4 + bob, 104, 46);
    context.closePath();
    const skin = context.createLinearGradient(0, -70, 0, 46);
    skin.addColorStop(0, "#7cc0ee");
    skin.addColorStop(1, "#3f7fb6");
    context.fillStyle = skin;
    context.fill();
    context.save();
    context.clip();
    disc(context, "#e2f3fb", -66, 62 + bob * 0.4, 78, 32);
    for (let fold = 0; fold < 4; fold++) line(context, "#a9cfe4", 3, [[-100 + fold * 22, 34 + bob * 0.4], [-96 + fold * 22, 48]]);
    disc(context, alpha("#ffffff", 0.25), -38, -44 + bob, 34, 11, -0.2);
    context.restore();
    disc(context, "#17303f", -64, 4 + bob, 6.5, now % 4700 < 160 ? 1 : 7.5);
    disc(context, "#ffffff", -66, 1 + bob, 2.2);
    disc(context, alpha("#ff9fb0", 0.55), -44, 18 + bob, 10, 6);
    disc(context, "#3a76aa", 18, 38, 30, 13, 0.5 + Math.sin(now / 800) * 0.14);
    const blow = (now / 4600) % 1;
    const high = blow < 0.55 ? Math.sin((blow / 0.55) * Math.PI) : 0;
    if (high > 0) for (const side of [-1, 1]) for (const [width, wide, up] of [[9, 30, 78], [6, 16, 96]]) line(context, alpha("#e9fbff", 0.85 * high), width, [[-20, -66 + bob], [-20 + side * 4, -66 - up * high], [-20 + side * wide, -70 - up * high * 0.95], [-20 + side * wide * 1.35, -44 - up * high * 0.5]]);
    context.restore();
};

const snowman = (context: Paint, random: Random, x: number, y: number) => {
    shadow(context, x, y + 40, 30);
    for (const [up, reach] of [[-16, 28], [18, 21], [46, 16]]) disc(context, domed(context, terrain.capShade, x, y - up, reach), x, y - up, reach);
    const scarf = pick(random, [terrain.tile, terrain.macaw, terrain.gold]);
    line(context, scarf, 8, [[x - 15, y - 32], [x, y - 28], [x + 15, y - 32]]);
    line(context, scarf, 7, [[x + 9, y - 29], [x + 13, y - 10]]);
    for (const side of [-1, 1]) line(context, terrain.trunk, 3.5, [[x + side * 18, y - 18], [x + side * 36, y - 32]]);
    for (const side of [-5, 5]) disc(context, colours.chrome, x + side, y - 50, 2.4);
    line(context, terrain.lava, 5, [[x, y - 45], [x + 11, y - 43]]);
    block(context, colours.chrome, x - 18, y - 63, 36, 5, 2);
    block(context, colours.chrome, x - 11, y - 82, 22, 20, 4);
};

const present = (context: Paint, random: Random, x: number, y: number) => {
    const [paper, bow] = pick(random, [[terrain.tile, terrain.gold], [terrain.macaw, terrain.sail], [terrain.frond, terrain.tile]]);
    shadow(context, x, y + 26, 28);
    block(context, paper, x - 26, y - 18, 52, 44, 6);
    block(context, paper, x - 30, y - 26, 60, 16, 6);
    block(context, bow, x - 5, y - 26, 10, 52, 2);
    for (const side of [-1, 1]) disc(context, bow, x + side * 10, y - 32, 11, 6, side * -0.5);
};

const winterThings = (context: Paint, random: Random, { x, y }: Point) => {
    const kind = random();
    if (kind < 0.62) pine(context, x, y + 42, between(random, 1.2, 1.6), true);
    else if (kind < 0.8) snowman(context, random, x, y);
    else if (kind < 0.9) present(context, random, x, y);
    else rocks(context, x, y + 22, 2, terrain.pack, terrain.cap);
};

const cactus = (context: Paint, random: Random, x: number, y: number) => {
    const [size, side] = [between(random, 1.1, 1.5), random() < 0.5 ? -1 : 1];
    const at = (across: number, up: number): Spot => [x + across * side * size, y + 40 - up * size];
    shadow(context, x, y + 40, 22);
    for (const [colour, width, off] of [[terrain.crown, 1, 0], [terrain.frond, 0.3, -4]] as const) {
        line(context, colour, 20 * size * width, [at(off, 4), at(off, 62)]);
        line(context, colour, 13 * size * width, [at(off, 22), at(-20 + off, 22), at(-20 + off, 46)]);
        line(context, colour, 12 * size * width, [at(off, 32), at(19 + off, 32), at(19 + off, 52)]);
    }
    disc(context, terrain.bloom, ...at(0, 73), 6 * size);
};

const desertThings = (context: Paint, random: Random, { x, y }: Point) => {
    const kind = random();
    if (kind < 0.55) return cactus(context, random, x, y);
    if (kind < 0.85) return rocks(context, x, y + 24, between(random, 1.8, 2.4), terrain.trunk, terrain.tile);
    shadow(context, x, y + 24, 34);
    for (const [across, reach] of [[-18, 17], [16, 19], [0, 23]]) disc(context, domed(context, terrain.field, x + across, y + 8, reach), x + across, y + 8, reach);
};

const gumdrop = (context: Paint, random: Random, x: number, y: number) => {
    for (const [across, down, size] of [[-22, 6, 0.8], [20, 10, 0.7], [0, 20, 1]]) {
        const [left, foot, colour] = [x + across, y + down, pick(random, sweets)];
        shadow(context, left, foot + 4, 22 * size);
        block(context, colour, left - 20 * size, foot - 36 * size, 40 * size, 40 * size, [20 * size, 20 * size, 9 * size, 9 * size]);
        disc(context, alpha("#ffffff", 0.35), left - 7 * size, foot - 24 * size, 5 * size, 8 * size, 0.4);
    }
};

const cupcake = (context: Paint, random: Random, x: number, y: number) => {
    shadow(context, x, y + 34, 26);
    shape(context, pick(random, sweets), [[x - 28, y], [x + 28, y], [x + 20, y + 36], [x - 20, y + 36]], 6);
    for (const [up, wide] of [[0, 32], [16, 25], [30, 16]]) disc(context, domed(context, terrain.sail, x, y - up, wide), x, y - up, wide, wide * 0.5);
    disc(context, terrain.lava, x, y - 46, 8);
};

const candyThings = (context: Paint, random: Random, { x, y }: Point, place: number) => {
    const kind = random();
    if (place % 3 === 0) {
        shadow(context, x, y + 44, 20);
        return line(context, terrain.sail, 8, [[x, y + 42], [x, y - 20]]);
    }
    if (kind < 0.4) return gumdrop(context, random, x, y);
    if (kind < 0.7) return cupcake(context, random, x, y);
    shadow(context, x, y + 40, 20);
    const cane: Spot[] = [[x - 8, y + 38], [x - 8, y - 40], [x + 26, y - 40], [x + 26, y - 14]];
    line(context, terrain.sail, 15, cane);
    context.setLineDash([11, 13]);
    line(context, terrain.tile, 15, cane, "butt");
    context.setLineDash([]);
};

const tableThings = (context: Paint, random: Random, { x, y }: Point, place: number) => {
    const kind = place % 7;
    shadow(context, x, y + 26, 32);
    if (kind === 0) {
        disc(context, terrain.sail, x, y + 14, 42, 32);
        ring(context, terrain.macaw, 4, x, y + 14, 36, 27);
        ring(context, terrain.sail, 8, x + 27, y - 2, 12, 10);
        disc(context, domed(context, terrain.sail, x, y, 27), x, y, 27, 25);
        disc(context, terrain.timber, x, y - 6, 21, 14);
    } else if (kind === 1) {
        disc(context, domed(context, "#b98d6b", x, y - 14, 22), x, y - 14, 17, 23);
        shape(context, terrain.tile, [[x - 20, y - 6], [x + 20, y - 6], [x + 8, y + 16], [x + 17, y + 30], [x - 17, y + 30], [x - 8, y + 16]], 6);
    } else if (kind === 2) {
        for (const fold of [-3, 3, -2, 2, -1, 1, 0]) disc(context, domed(context, fold % 2 ? "#8f5f2c" : "#a8763a", x + fold * 12, y + fold * fold * 3, 20), x + fold * 12, y + fold * fold * 3, 12, 22 - Math.abs(fold) * 4, fold * 0.3);
    } else if (kind === 3) {
        disc(context, terrain.sail, x, y + 16, 54, 40);
        for (let cake = 0; cake < 4; cake++) for (const [colour, down] of [["#b99a63", 5], ["#8f5f2c", 0]] as const) disc(context, colour, x + (cake % 2) * 4 - 2, y + 14 - cake * 11 + down, 40, 27);
        disc(context, "#74401c", x + 2, y - 20, 29, 18);
        block(context, terrain.gold, x - 9, y - 32, 21, 16, 4);
    } else if (kind === 4) {
        disc(context, domed(context, terrain.lava, x, y, 32), x, y, 32, 30);
        disc(context, "#c9b27c", x, y - 3, 28, 24);
        for (let part = 0; part < 8; part++) disc(context, "#c98435", x + Math.cos(part * 0.785) * 15, y - 3 + Math.sin(part * 0.785) * 13, 9, 5.4, part * 0.785);
    } else if (kind === 5) {
        disc(context, domed(context, terrain.tile, x, y, 29), x, y, 27, 28);
        disc(context, "#c9b98c", x + 22, y - 1, 12, 16);
        line(context, terrain.timber, 4, [[x, y - 22], [x + 4, y - 38]]);
        disc(context, terrain.leaf, x + 15, y - 36, 11, 5, -0.4);
    } else for (const [across, down, turn] of [[-17, 10, 0], [14, 14, 1], [-2, -10, 2]]) block(context, turn === 1 ? terrain.capShade : terrain.sail, x + across - 13, y + down - 13 + random() * 3, 26, 25, 5);
};

const paintToaster = (context: Paint, mark: Course["mark"]) => {
    const { x, y } = toasterSpot(mark, 0, 0, 0);
    const { size } = mark;
    const bar = (colour: string, left: number, top: number, wide: number, high: number, radius: number) => block(context, colour, x + left * size, y + top * size, wide * size, high * size, radius * size);
    shade(context, x + 16 * size, y + 26 * size, 124 * size, 48 * size);
    bar(terrain.capShade, -103, -60, 206, 107, 42);
    bar("#8a3930", -102, -114, 204, 150, 46);
    bar("#a5473b", -94, -108, 188, 92, 40);
    bar(terrain.drift, -74, -93, 148, 52, 14);
    for (const slot of [-78.4, -56]) {
        bar("#2c2320", -59, slot - 7, 118, 14, 5);
        line(context, terrain.lava, 3 * size, [[x - 52 * size, y + slot * size], [x + 52 * size, y + slot * size]]);
    }
    bar(terrain.sail, 102, -46, 20, 14, 5);
    for (const [row, long] of [30, 44, 58].entries()) line(context, terrain.capShade, 4 * size, [[x - 68 * size, y + (4 + row * 9) * size], [x + (long - 68) * size, y + (4 + row * 9) * size]]);
    disc(context, terrain.capShade, x + 38 * size, y + 14 * size, 19 * size, 16 * size);
    disc(context, "#2c2320", x + 38 * size, y + 14 * size, 12 * size, 10 * size);
};

const paintCabin = (context: Paint, { x, y, size }: Course["mark"]) => {
    const at = (across: number, up: number): Spot => [x + across * size, y - up * size];
    const bar = (colour: string, across: number, up: number, wide: number, high: number, radius = 4) => block(context, colour, ...at(across, up), wide * size, high * size, radius * size);
    shade(context, ...at(0, -134), 160 * size, 30 * size);
    bar(terrain.crag, 62, 206, 40, 96);
    bar(terrain.cap, 56, 216, 52, 20, 9);
    for (let log = 0; log < 8; log++) bar(log % 2 ? terrain.trunk : terrain.timber, -124, 36 - log * 21, 248, 22, 10);
    for (const side of [-118, 106]) for (let log = 0; log < 8; log++) disc(context, terrain.plank, ...at(side + 6, 25 - log * 21), 10 * size);
    shape(context, terrain.timber, [at(-112, 34), at(0, 158), at(112, 34)], 10);
    for (const side of [-1, 1]) {
        line(context, terrain.trunk, 24 * size, [at(side * 150, 14), at(0, 172)]);
        line(context, terrain.cap, 26 * size, [at(side * 146, 32), at(0, 190)]);
    }
    disc(context, terrain.gold, ...at(0, 78), 22 * size);
    for (const turn of [0, 1]) line(context, terrain.timber, 5 * size, turn ? [at(-22, 78), at(22, 78)] : [at(0, 56), at(0, 100)]);
    bar(terrain.timber, -30, -24, 60, 112, 14);
    bar(terrain.tile, -24, -30, 48, 106, 12);
    disc(context, terrain.gold, ...at(15, -84), 4.5 * size);
    for (const side of [-84, 84]) {
        bar(terrain.timber, side - 26, 10, 52, 56, 8);
        bar(terrain.gold, side - 20, 4, 40, 44, 5);
        line(context, terrain.timber, 5 * size, [at(side, 4), at(side, -40)]);
        bar(terrain.cap, side - 30, -44, 60, 14, 7);
    }
    for (const [across, wide] of [[-92, 70], [86, 80], [0, 46]]) disc(context, terrain.cap, ...at(across, -138), wide * size, 13 * size);
};

const paintButte = (context: Paint, { x, y, size }: Course["mark"]) => {
    const at = (across: number, up: number): Spot => [x + across * size, y - up * size];
    shade(context, ...at(0, -134), 170 * size, 34 * size);
    const layers = [terrain.tile, terrain.trunk, terrain.tile, terrain.lane, terrain.tile, terrain.trunk];
    for (const [middle, wide, high] of [[-84, 60, 190], [88, 72, 240], [0, 78, 330]]) {
        const edgeAt = (share: number) => wide * (1 - share * 0.3 + Math.sin(share * 9 + middle) * 0.05);
        for (const [index, colour] of layers.entries()) {
            const [low, top] = [index / layers.length, (index + 1) / layers.length];
            shape(context, colour, [at(middle - edgeAt(low), high * low - 138), at(middle - edgeAt(top), high * top - 136), at(middle + edgeAt(top), high * top - 136), at(middle + edgeAt(low), high * low - 138)], 12);
        }
        shape(context, terrain.shadow, [at(middle + wide * 0.35, -138), at(middle + wide * 0.22, high - 138), at(middle + edgeAt(1), high - 138), at(middle + edgeAt(0), -138)], 10);
        disc(context, terrain.thatch, ...at(middle, high - 137), wide * 0.68 * size, 11 * size);
    }
    for (const [across, reach] of [[-140, 22], [-44, 18], [44, 24], [146, 18]]) disc(context, domed(context, terrain.tile, ...at(across, -132), reach * size), ...at(across, -132), reach * size, reach * 0.7 * size);
};

const paintGingerbread = (context: Paint, { x, y, size }: Course["mark"]) => {
    const at = (across: number, up: number): Spot => [x + across * size, y - up * size];
    const bar = (colour: string, across: number, up: number, wide: number, high: number, radius: number) => block(context, colour, ...at(across, up), wide * size, high * size, radius * size);
    shade(context, ...at(0, -134), 150 * size, 30 * size);
    bar(terrain.sail, 54, 206, 34, 90, 8);
    for (const up of [196, 172, 148]) bar(terrain.tile, 54, up, 34, 11, 2);
    shape(context, terrain.trunk, [at(-112, -138), at(-112, 40), at(0, 170), at(112, 40), at(112, -138)], 12);
    shape(context, terrain.shadow, [at(50, -138), at(50, 112), at(112, 40), at(112, -138)], 8);
    for (const side of [-1, 1]) {
        line(context, terrain.timber, 30 * size, [at(side * 140, 12), at(0, 178)]);
        line(context, terrain.sail, 18 * size, [at(side * 138, 22), at(0, 186)]);
        for (let drop = 0; drop < 5; drop++) disc(context, sweets[drop % sweets.length], ...at(side * (126 - drop * 26), 40 + drop * 30), 9 * size);
        for (let icing = 0; icing < 4; icing++) disc(context, terrain.sail, ...at(side * (124 - icing * 30), 8 + icing * 35), 11 * size, 15 * size);
        bar(terrain.sail, side * 66 - 25, 4, 50, 50, 12);
        bar(terrain.gold, side * 66 - 18, -3, 36, 36, 8);
        for (const turn of [0, 1]) line(context, terrain.sail, 5 * size, turn ? [at(side * 66 - 18, -21), at(side * 66 + 18, -21)] : [at(side * 66, -3), at(side * 66, -39)]);
        line(context, terrain.sail, 14 * size, [at(side * 104, -132), at(side * 104, 24)]);
        for (let stripe = 0; stripe < 6; stripe++) line(context, terrain.tile, 7 * size, [at(side * 104 - 6, -120 + stripe * 25), at(side * 104 + 6, -112 + stripe * 25)]);
    }
    bar(terrain.sail, -32, -36, 64, 102, 30);
    bar(terrain.timber, -25, -43, 50, 95, 24);
    disc(context, terrain.lava, ...at(14, -92), 5 * size);
    disc(context, terrain.sail, ...at(0, 86), 24 * size);
    disc(context, terrain.tile, ...at(0, 92), 10 * size);
    for (const [across, wide] of [[-84, 64], [80, 70], [0, 50]]) disc(context, terrain.sail, ...at(across, -140), wide * size, 12 * size);
};

const moonThings = (context: Paint, random: Random, { x, y }: Point, place: number) => {
    if (Math.hypot(Math.min(x, boardWidth - x) / 300, y / 250) < 1) return;
    const kind = place % 5;
    if (kind === 1) return rocks(context, x, y + 20, between(random, 1.7, 2.4), "#5f567c", "#8f85ab");
    shadow(context, x, y + 26, 30);
    if (kind === 0) {
        const colour = pick(random, ["#4fbdb8", "#a56bc4", terrain.gold]);
        for (const [across, high, lean] of [[-17, 34, -11], [17, 28, 11], [0, 60, 2]]) shape(context, colour, [[x + across - 10, y + 28], [x + across + lean - 10, y + 36 - high], [x + across + lean, y + 22 - high], [x + across + lean + 10, y + 36 - high], [x + across + 10, y + 28]], 3);
        for (const [across, high, lean] of [[-21, 34, -11], [13, 28, 11], [-4, 60, 2]]) line(context, alpha("#ffffff", 0.5), 3, [[x + across, y + 20], [x + across + lean, y + 38 - high]]);
    } else if (kind === 2) {
        line(context, terrain.crag, 7, [[x, y + 26], [x, y - 8]]);
        for (const side of [-49, 5]) {
            block(context, terrain.sail, x + side, y - 32, 46, 38, 5);
            for (const [across, down] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]) block(context, "#3a5b9f", x + side + 3 + across * 14, y - 29 + down * 17, 12, 15, 2);
        }
    } else if (kind === 3) {
        const tone = pick(random, [terrain.lava, terrain.macaw, terrain.gold]);
        for (const side of [-8, 8]) line(context, terrain.capShade, 13, [[x + side, y + 4], [x + side, y + 24]]);
        line(context, terrain.capShade, 11, [[x - 26, y - 18], [x - 10, y - 4], [x + 10, y - 4], [x + 25, y + 6]]);
        block(context, terrain.cap, x - 17, y - 14, 34, 30, 12);
        block(context, tone, x - 8, y - 4, 16, 9, 3);
        disc(context, domed(context, terrain.capShade, x, y - 28, 21), x, y - 28, 21);
        for (const [colour, wide, high] of [[tone, 17, 14], [terrain.gold, 14, 11]] as const) disc(context, colour, x, y - 25, wide, high);
        disc(context, alpha("#ffffff", 0.6), x - 5, y - 29, 4, 2.6);
    } else {
        for (const side of [-15, 15]) line(context, terrain.crag, 6, [[x, y - 8], [x + side, y + 27]]);
        disc(context, terrain.lava, x, y - 18, 34, 29, -0.5);
        disc(context, domed(context, terrain.capShade, x, y - 18, 30), x, y - 18, 30, 25, -0.5);
        line(context, terrain.crag, 4, [[x, y - 18], [x + 12, y - 35]]);
        disc(context, terrain.tile, x + 12, y - 35, 6);
    }
};

const paintRocket = (context: Paint, { x, y, size }: Course["mark"]) => {
    const at = (across: number, up: number): Spot => [x + across * size, y - up * size];
    const bar = (colour: string, across: number, up: number, wide: number, high: number, radius: number) => block(context, colour, ...at(across, up), wide * size, high * size, radius * size);
    shade(context, ...at(0, -120), 170 * size, 46 * size);
    for (const [colour, wide, high] of [["#5f567c", 136, 42], [terrain.sail, 112, 33], ["#756b92", 100, 28]] as const) disc(context, colour, ...at(0, -108), wide * size, high * size);
    bar(terrain.crag, -28, -92, 56, 26, 8);
    for (const side of [-1, 1]) shape(context, terrain.tile, [at(side * 40, 0), at(side * 90, -52), at(side * 106, -124), at(side * 78, -120), at(side * 40, -86)], 10);
    context.save();
    context.beginPath();
    context.ellipse(...at(0, 44), 66 * size, 160 * size, 0, 0, Math.PI * 2);
    context.clip();
    for (const [colour, up, high] of [[terrain.cap, 210, 330], [terrain.tile, 210, 104], [terrain.gold, 110, 10], [terrain.tile, 4, 12]] as const) bar(colour, -70, up, 140, high, 0);
    bar(alpha("#000000", 0.16), 28, 210, 50, 330, 0);
    context.restore();
    for (const [colour, reach] of [[terrain.gold, 27], ["#4f93b8", 20]] as const) disc(context, colour, ...at(0, 58), reach * size);
    disc(context, alpha("#ffffff", 0.5), ...at(-7, 65), 6 * size, 4 * size, -0.5);
    bar(terrain.lava, -28, -16, 56, 80, 28);
    bar("#f2c879", -20, -24, 40, 70, 20);
    for (const side of [-10, 10]) line(context, terrain.slab, 4.5 * size, [at(side, -92), at(side, -134)]);
    for (const up of [-102, -114, -126]) line(context, terrain.slab, 4 * size, [at(-10, up), at(10, up)]);
};

const bandOf = (context: Paint, colour: string, width: number, { greens, pipes }: Course) => {
    context.strokeStyle = colour;
    context.fillStyle = colour;
    for (const green of greens) {
        context.beginPath();
        traceSoft(context, green, 110);
        context.lineWidth = width;
        context.stroke();
        context.fill();
    }
    if (width > 100) for (const { from, to } of pipes) line(context, colour, width, [[from.x, from.y], [to.x, to.y]]);
};

const speckle = (context: Paint, random: Random, course: Course, count: number, tones: readonly string[], strength: number) => {
    for (let pebble = 0; pebble < count; pebble++) {
        const spot = { x: random() * boardWidth, y: between(random, 110, 1010) };
        if (awayFrom(course, spot, 12) && !awayFrom(course, spot, 38)) disc(context, alpha(pick(random, tones), strength), spot.x, spot.y, between(random, 1.5, 3.2));
    }
};

const patches = (context: Paint, random: Random, tones: readonly string[], strength: number) => {
    for (let patch = 0; patch < 34; patch++) disc(context, alpha(pick(random, tones), strength), random() * boardWidth, between(random, 60, 1080), between(random, 70, 210), between(random, 30, 76));
};

const paintGarden = (context: Paint, random: Random, course: Course) => {
    flood(context, terrain.meadow);
    patches(context, random, [terrain.leaf, terrain.grass], 0.28);
    for (let blade = 0; blade < 150; blade++) {
        const [x, y] = [random() * boardWidth, between(random, 110, 1060)];
        for (const lean of [-5, 0, 5]) line(context, alpha(terrain.leaf, 0.7), 2.5, [[x + lean * 0.3, y], [x + lean, y - 12]]);
        if (blade % 3 === 0) disc(context, petals[blade % 4], x, y - 13, 3.6);
    }
    bandOf(context, terrain.trunk, 92, course);
    bandOf(context, terrain.sand, 82, course);
    speckle(context, random, course, 1500, [terrain.sail, terrain.trunk], 0.4);
};

const paintCourt = (context: Paint, random: Random, course: Course) => {
    flood(context, terrain.shade);
    for (let row = 0; row < 25; row++) for (let x = (row % 2) * -34; x < boardWidth; x += 68) block(context, alpha(pick(random, [terrain.rock, terrain.slate, terrain.slab]), between(random, 0.5, 0.75)), x + 2, row * 44 + 2, 64, 40, 13);
    for (let moss = 0; moss < 40; moss++) disc(context, alpha(terrain.moss, 0.5), random() * boardWidth, between(random, 110, 1060), between(random, 12, 46), between(random, 8, 20));
    bandOf(context, terrain.crag, 150, course);
    bandOf(context, terrain.pool, 134, course);
    for (const [width, strength] of [[112, 0.4], [96, 0.5]]) bandOf(context, alpha(terrain.cascade, strength), width, course);
    bandOf(context, terrain.crag, 68, course);
    bandOf(context, terrain.slab, 60, course);
};

const paintLagoon = (context: Paint, random: Random, course: Course) => {
    flood(context, terrain.shallows);
    patches(context, random, [terrain.water, terrain.cascade], 0.3);
    for (const [width, strength] of [[220, 0.25], [160, 0.35], [112, 0.8]]) bandOf(context, alpha(terrain.cascade, strength), width, course);
    bandOf(context, terrain.cap, 94, course);
    bandOf(context, terrain.sand, 80, course);
};

const paintWinter = (context: Paint, random: Random, course: Course) => {
    flood(context, "#75879a");
    patches(context, random, ["#8496a6", "#66788c"], 0.5);
    for (let track = 0; track < 5; track++) {
        const [x, y, lean] = [random() * boardWidth, between(random, 200, 900), between(random, -160, 160)];
        for (const aside of [-8, 8]) line(context, alpha(terrain.slate, 0.4), 5, [[x - 260, y + aside], [x - 60, y + lean * 0.4 + aside], [x + 80, y + lean + aside], [x + 300, y + lean * 0.7 + aside]]);
    }
    for (let flake = 0; flake < 170; flake++) disc(context, alpha("#ffffff", between(random, 0.3, 0.8)), random() * boardWidth, between(random, 100, 1070), between(random, 1.5, 3.5));
    bandOf(context, "#5f7388", 104, course);
    bandOf(context, terrain.cap, 88, course);
    speckle(context, random, course, 900, [terrain.drift, terrain.cascade], 0.6);
};

const paintDesert = (context: Paint, random: Random, course: Course) => {
    flood(context, "#85704b");
    patches(context, random, [terrain.thatch, "#775f3f"], 0.35);
    for (let ripple = 0; ripple < 110; ripple++) {
        const [x, y, wide] = [random() * boardWidth, between(random, 100, 1070), between(random, 20, 56)];
        line(context, alpha(terrain.trunk, 0.45), strokes.thin, [[x - wide, y], [x - wide * 0.4, y - 6], [x + wide * 0.4, y - 6], [x + wide, y]]);
    }
    bandOf(context, terrain.timber, 96, course);
    bandOf(context, terrain.tile, 84, course);
    bandOf(context, terrain.thatch, 52, course);
    speckle(context, random, course, 1400, [terrain.timber, terrain.sail], 0.35);
};

const paintCandy = (context: Paint, random: Random, course: Course) => {
    flood(context, "#8a5774");
    patches(context, random, ["#9b6685", "#7d4d6b"], 0.5);
    for (let sprinkle = 0; sprinkle < 260; sprinkle++) {
        const [x, y, turn] = [random() * boardWidth, between(random, 100, 1070), random() * Math.PI];
        line(context, alpha(pick(random, sweets), 0.75), 5, [[x, y], [x + Math.cos(turn) * 11, y + Math.sin(turn) * 11]]);
    }
    bandOf(context, terrain.timber, 108, course);
    bandOf(context, terrain.sail, 90, course);
    speckle(context, random, course, 1300, sweets, 0.8);
};

const paintTable = (context: Paint, random: Random, course: Course) => {
    flood(context, "#837d6e");
    for (let stripe = 0; stripe < 17; stripe++) for (const [left, top, wide, high] of [[stripe * 116, 0, 58, 1080], [0, stripe * 116 - 20, 1920, 58]]) block(context, alpha("#3f6480", 0.52), left, top, wide, high, 0);
    for (const [across, down] of [[0, 0], [1, 0], [0, 1], [1, 1]]) shape(context, alpha("#fff0c4", 0.1), [[0, 0], [1, 0], [1, 1], [0, 1]].map(([far, low]): Spot => [470 + (across + far) * 700 + across * 60 - (down + low) * 170, 100 + (down + low) * 430 + down * 46]), 10);
    for (let crumb = 0; crumb < 150; crumb++) disc(context, pick(random, ["#a8763a", terrain.timber, "#b99a63"]), random() * boardWidth, between(random, 100, 1070), between(random, 1.6, 4.4));
    bandOf(context, terrain.timber, 116, course);
    for (const [colour, width, dash] of [["#a06f35", 104, []], ["#6f4a22", 92, [10, 8]], ["#a06f35", 68, []], ["#6f4a22", 58, [10, 8]]] as const) {
        context.setLineDash([...dash]);
        context.lineCap = dash.length ? "butt" : "round";
        bandOf(context, colour, width, course);
    }
    context.setLineDash([]);
    context.lineCap = "round";
    speckle(context, random, course, 90, [terrain.tile, terrain.macaw, terrain.sail], 1);
};

const valleyThings = (context: Paint, random: Random, { x, y }: Point, place: number) => {
    const kind = place % 5;
    const fan = (colour: string, high: number, reach: number) => around(11, (angle) => line(context, Math.sin(angle * 7) > 0 ? colour : terrain.frond, 9, [[x, y + 16 - high], [x + Math.cos(angle) * reach * 0.6, y + 6 - high + Math.sin(angle) * reach * 0.4], [x + Math.cos(angle) * reach, y + 18 - high + Math.sin(angle) * reach * 0.62]]));
    shadow(context, x, y + 26, 36);
    if (kind === 0) fan(terrain.leaf, 0, 46);
    else if (kind === 1) {
        line(context, terrain.trunk, 24, [[x, y + 24], [x, y - 8]]);
        for (const up of [20, 8, -4]) line(context, terrain.timber, 4, [[x - 8, y + up], [x + 8, y + up]]);
        fan("#557c3a", 28, 42);
        disc(context, domed(context, terrain.lava, x, y - 24, 10), x, y - 24, 8, 11);
    } else if (kind === 2)
        for (const [across, high] of [[-18, 50], [2, 74], [20, 42]]) {
            line(context, "#58793b", 9, [[x + across, y + 26], [x + across, y + 26 - high]]);
            for (let up = 10; up < high; up += 12) line(context, terrain.frond, 4, [[x + across - 12 + up * 0.09, y + 17 - up], [x + across, y + 26 - up], [x + across + 12 - up * 0.09, y + 17 - up]]);
            disc(context, terrain.gold, x + across, y + 23 - high, 5, 8);
        }
    else if (kind === 3) {
        rocks(context, x, y + 24, between(random, 1.8, 2.3), terrain.crag, terrain.trunk);
        for (const [across, up, reach] of [[-10, 8, 17], [10, 4, 12], [26, -12, 8]]) disc(context, domed(context, terrain.leaf, x + across, y - up, reach), x + across, y - up, reach, reach * 0.6);
    } else {
        disc(context, terrain.timber, x, y + 12, 42, 28);
        ring(context, terrain.thatch, 8, x, y + 12, 38, 24);
        for (const [across, down, colour] of [[-15, 4, "#84968a"], [14, 2, "#9d8d70"], [-1, 14, "#a17c66"]] as const) {
            disc(context, domed(context, colour, x + across, y + down, 15), x + across, y + down, 13, 16);
            for (const spot of [-5, 4]) disc(context, terrain.tile, x + across + spot, y + down + spot * 1.3, 2.8);
        }
    }
};
const paintGiant = (context: Paint, { x, y, size }: Course["mark"]) => {
    const at = (across: number, up: number): Spot => [x + (x < 960 ? across : -across) * size, y + (100 - up) * size];
    const [coat, deep] = ["#58669f", "#434f84"];
    shade(context, ...at(0, 2), 140 * size, 32 * size);
    for (const leg of [-34, 46]) line(context, deep, 30 * size, [at(leg, 60), at(leg, 14)]);
    line(context, coat, 30 * size, [at(-52, 74), at(-104, 58), at(-140, 76)]);
    line(context, coat, 40 * size, [at(38, 92), at(82, 138), at(92, 204)]);
    disc(context, domed(context, coat, ...at(0, 82), 76 * size), ...at(0, 82), 76 * size, 44 * size);
    for (const leg of [-52, 28]) line(context, coat, 32 * size, [at(leg, 58), at(leg, 10)]);
    for (const [across, up, reach] of [[-42, 92, 11], [-10, 100, 14], [22, 90, 9], [-22, 70, 8], [84, 150, 8]]) disc(context, deep, ...at(across, up), reach * size);
    disc(context, coat, ...at(124, 206), 24 * size, 15 * size);
    disc(context, domed(context, coat, ...at(100, 218), 30 * size), ...at(100, 218), 30 * size, 25 * size);
    disc(context, "#1d2433", ...at(108, 222), 4.6 * size, 5.6 * size);
    disc(context, terrain.bloom, ...at(96, 206), 7 * size, 4.4 * size);
    line(context, deep, 3 * size, [at(114, 200), at(130, 196), at(143, 201)]);
    for (const [across, up, colour] of [[-3, 0, terrain.leaf], [6, -9, terrain.frond], [-5, -16, terrain.leaf]] as const) line(context, colour, 7 * size, [at(132, 196), at(134 + across, 178 + up)]);
    disc(context, terrain.timber, ...at(118, 12), 44 * size, 24 * size);
    ring(context, terrain.thatch, 8 * size, ...at(118, 12), 40 * size, 20 * size);
    for (const [across, up, colour] of [[100, 24, "#84968a"], [130, 26, "#9d8d70"], [116, 14, "#a17c66"]] as const) disc(context, domed(context, colour, ...at(across, up), 16 * size), ...at(across, up), 14 * size, 17 * size);
};
const paintValley = (context: Paint, random: Random, course: Course) => {
    flood(context, "#66683c");
    patches(context, random, ["#80683f", "#4f6a3a"], 0.42);
    for (let step = 0; step < 52; step++) {
        const [x, y, way] = step < 26 ? [step * 76, 1000 + 20 * Math.sin(step) + (step % 2) * 26, 0.1] : [430 + 40 * Math.sin(step) + (step % 2) * 26, (step - 26) * 42, 1.5];
        for (const toe of [-0.6, 0, 0.6]) line(context, alpha(terrain.timber, 0.6), 7, [[x, y], [x + Math.cos(way + toe) * 17, y + Math.sin(way + toe) * 17]]);
    }
    for (const [colour, width] of [[terrain.timber, 112], ["#76573b", 100], ["#8f784f", 86], ["#56703a", 62]] as const) bandOf(context, colour, width, course);
    speckle(context, random, course, 500, [terrain.leaf, terrain.rock, "#a3946f"], 0.5);
};
const drawFlyer = (context: Paint, course: Course, now: number) => {
    const share = (now / 17000) % 1.6;
    if (share > 1) return;
    const [x, y, beat] = [share * (boardWidth + 320) - 160, 330 + Math.sin(share * 5) * 120, Math.sin(now / 240) * 10];
    context.save();
    context.globalAlpha = clearAt(course, x, y);
    shade(context, x + 60, y + 96, 62, 24);
    for (const way of [-1, 1]) shape(context, way < 0 ? "#8f5b98" : "#7d4c88", [[x + 30, y], [x + 22, y + way * 40], [x - 30, y + way * (92 + beat)], [x - 4, y + way * 38], [x - 26, y + way * 4]], 6);
    line(context, "#6d3f77", 15, [[x - 24, y], [x + 24, y]]);
    line(context, terrain.gold, 6, [[x + 30, y], [x + 58, y + 2]]);
    line(context, terrain.lava, 7, [[x + 24, y - 5], [x, y - 12]]);
    disc(context, "#1d2433", x + 31, y - 4, 2.4);
    context.restore();
};

const paintMoon = (context: Paint, random: Random, course: Course) => {
    flood(context, "#756b92");
    patches(context, random, ["#8379a1", "#675d84"], 0.5);
    for (let hole = 0; hole < 50; hole++) {
        const [x, y, reach] = [random() * boardWidth, between(random, 110, 1070), 6 + 44 * random() ** 2.4];
        for (const [colour, off, grown] of [["#9b91b6", 0.06, 1.24], ["#544a72", 0, 1], ["#675d84", 0.14, 0.8]] as const) disc(context, colour, x + reach * off, y + reach * off, reach * grown, reach * grown * 0.8);
    }
    for (const [edge, side] of [[0, 1], [boardWidth, -1]]) {
        for (const [colour, wide, high] of [["#9b91b6", 272, 222], ["#1f2958", 250, 202]] as const) disc(context, colour, edge, 0, wide, high);
        for (let star = 0; star < 30; star++) {
            const [turn, far] = [(random() * Math.PI) / 2, Math.sqrt(random()) * 0.94];
            disc(context, alpha("#ffffff", between(random, 0.4, 1)), edge + side * Math.cos(turn) * far * 250, Math.sin(turn) * far * 202, between(random, 1.2, 3));
        }
    }
    disc(context, domed(context, "#4a8fd0", 84, 118, 46), 84, 118, 46);
    for (const [x, y, wide, high] of [[70, 102, 18, 12], [97, 127, 14, 19], [66, 138, 9, 7]]) disc(context, terrain.leaf, x, y, wide, high, 0.5);
    for (const [colour, width] of [["#4a4269", 104], [terrain.sail, 94], ["#56669f", 84]] as const) bandOf(context, colour, width, course);
    speckle(context, random, course, 130, [terrain.gold, terrain.lava, "#5fd0c8"], 1);
};

const cogwheel = (context: Paint, colour: string, x: number, y: number, reach: number, turn: number) => {
    const at = (angle: number, far: number): Spot => [x + Math.cos(angle + turn) * far * reach, y + Math.sin(angle + turn) * far * reach];
    disc(context, "rgba(7, 12, 30, 0.4)", x + 4, y + 8, reach * 1.04);
    around(Math.round(reach / 4), (angle) => line(context, colour, reach * 0.11, [at(angle, 0.86), at(angle, 1.05)]));
    ring(context, colour, reach * 0.22, x, y, reach * 0.84);
    around(5, (angle) => line(context, colour, reach * 0.13, [at(angle, 0.2), at(angle, 0.8)]));
    disc(context, colour, x, y, reach * 0.28);
    disc(context, "#c9284a", x, y, reach * 0.13);
};

const cogTones = ["#d3a54a", "#8397b3", "#b8744a"];
const clockThings = (context: Paint, random: Random, { x, y }: Point, place: number) => {
    const kind = place % 4;
    if (kind < 2) return cogwheel(context, cogTones[place % 3], x, y + 8, between(random, 30, 44), random());
    shadow(context, x, y + 28, 28);
    if (kind === 2) {
        for (const side of [-1, 1]) disc(context, "#d3a54a", x + side * 16, y - 26, 12, 9, side * 0.5);
        disc(context, pick(random, [terrain.lava, terrain.macaw]), x, y, 32);
        disc(context, "#f6ecd2", x, y, 24);
        line(context, "#2a1d20", 4, [[x, y - 16], [x, y], [x, y], [x + 11, y + 4]]);
    } else {
        line(context, "#d3a54a", 10, [[x, y + 26], [x, y - 8]]);
        for (const side of [-1, 1]) ring(context, "#d3a54a", 7, x + side * 12, y - 18, 11);
    }
};

const paintGreatClock = (context: Paint, { x, y, size }: Course["mark"]) => {
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    shade(context, 0, 124, 122, 24);
    block(context, "#5c2d1b", -106, 90, 212, 36, 6);
    block(context, "#8a4a2c", -94, 58, 188, 38, 5);
    block(context, "#8a4a2c", -76, -56, 152, 116, 5);
    block(context, "#1c1420", -46, -52, 92, 110, 3);
    line(context, "#d3a54a", 4, [[0, -50], [8, 26]]);
    disc(context, "#d3a54a", 8, 28, 17);
    block(context, "#8a4a2c", -84, -166, 168, 112, 6);
    for (const down of [54, -60, -172]) block(context, "#d3a54a", -92, down, 184, 6, 3);
    disc(context, "#d3a54a", 0, -110, 54);
    disc(context, "#f6ecd2", 0, -110, 46);
    around(12, (angle) => line(context, "#2a1d20", 4, [[Math.cos(angle) * 34, -110 + Math.sin(angle) * 34], [Math.cos(angle) * 40, -110 + Math.sin(angle) * 40]]));
    line(context, "#3f66b8", 6, [[-7, -145], [0, -110], [0, -110], [-2, -134]]);
    context.beginPath();
    context.arc(0, -170, 66, Math.PI, 0);
    context.fillStyle = "#20386f";
    context.fill();
    context.strokeStyle = "#8a4a2c";
    context.lineWidth = 12;
    context.stroke();
    disc(context, "#ffd56b", -10, -194, 17);
    context.restore();
};

const paintClock = (context: Paint, random: Random, course: Course) => {
    flood(context, "#26386b");
    for (let stripe = 0; stripe < 26; stripe++) line(context, alpha(stripe % 2 ? "#3a5594" : "#1c2b57", 0.5), 40, [[stripe * 112 - 760, 1080], [stripe * 112, 0]], "butt");
    for (let light = 0; light < 150; light++) disc(context, alpha("#ffe7a6", between(random, 0.3, 0.8)), random() * boardWidth, between(random, 100, 1070), between(random, 1.2, 3.4));
    for (const [colour, width] of [["#4a2416", 106], ["#8a4a2c", 94], ["#d3a54a", 60]] as const) bandOf(context, colour, width, course);
};

const edged = (dark: string, light: string, dots?: string, dash: [number, number] = [46, 46]) => ({ dark, light, dots, dash });
const places = [
    { ground: paintGarden, things: gardenThings, landmark: paintWindmill, edge: edged(terrain.wall, terrain.timber), turf: terrain.crown, bumper: terrain.tile },
    { ground: paintCourt, things: courtThings, landmark: paintCastle, edge: edged(terrain.crag, terrain.rock), turf: terrain.pine, bumper: terrain.rock },
    { ground: paintLagoon, things: islet, landmark: null, edge: edged(terrain.slate, terrain.sail, terrain.tile), turf: terrain.grass, bumper: terrain.tile },
    { ground: paintWinter, things: winterThings, landmark: paintCabin, edge: edged(terrain.timber, terrain.trunk, terrain.cap, [64, 22]), turf: "#33635c", bumper: terrain.slate },
    { ground: paintDesert, things: desertThings, landmark: paintButte, edge: edged(terrain.timber, terrain.plank), turf: "#426038", bumper: terrain.trunk },
    { ground: paintCandy, things: candyThings, landmark: paintGingerbread, edge: edged(terrain.timber, terrain.trunk, terrain.sail, [1, 30]), turf: "#38705e", bumper: "#a34a73" },
    { ground: paintTable, things: tableThings, landmark: paintToaster, edge: edged("#44708f", terrain.sail, terrain.macaw, [6, 22]), turf: "#386b4c", bumper: "#a87d38" },
    { ground: paintValley, things: valleyThings, landmark: paintGiant, edge: edged("#4f3a2b", "#a89a78", "#4f3a2b", [6, 80]), turf: "#386b4c", bumper: "#a0623c" },
    { ground: paintMoon, things: moonThings, landmark: paintRocket, edge: edged(terrain.slab, terrain.sail, terrain.lava, [12, 84]), turf: "#356b5c", bumper: terrain.capShade },
    { ground: paintClock, things: clockThings, landmark: paintGreatClock, edge: edged("#4a2416", "#8a4a2c", "#d3a54a", [1, 48]), turf: "#2f6b5e", bumper: "#d3a54a" },
];

const paintEdge = (context: Paint, place: number, trace: () => void) => {
    const { dark, light, dots, dash } = places[place].edge;
    const stroke = (colour: string, width: number) => {
        context.strokeStyle = colour;
        context.lineWidth = width;
        context.beginPath();
        trace();
        context.stroke();
    };
    stroke(dark, edgeHalf * 2);
    stroke(light, edgeHalf * 2 - 6);
    if (!dots) return;
    context.lineCap = dash[0] > 1 ? "butt" : "round";
    context.setLineDash(dash);
    stroke(dots, dash[0] > 1 ? edgeHalf * 2 - 6 : 9);
    context.setLineDash([]);
    context.lineCap = "round";
};

const around = (count: number, paint: (angle: number) => void) => {
    for (let part = 0; part < count; part++) paint((part * Math.PI * 2) / count);
};

const paintBumper = (context: Paint, place: number, x: number, y: number, radius: number) => {
    const at = (angle: number, far: number): Spot => [x + Math.cos(angle) * far * radius, y + Math.sin(angle) * far * radius];
    shade(context, x, y, radius * 1.15);
    disc(context, domed(context, places[place].bumper, x, y, radius), x, y, radius);
    if (place === 0) for (const [turn, far, size] of [[0.4, 0.58, 0.17], [1.7, 0.62, 0.2], [2.9, 0.55, 0.15], [4.2, 0.62, 0.2], [5.4, 0.6, 0.15], [0, 0, 0.24]]) disc(context, terrain.sail, ...at(turn, far), size * radius);
    else if (place === 1) {
        ring(context, terrain.crag, 4, x, y, radius * 0.7);
        around(8, (angle) => disc(context, terrain.slab, ...at(angle, 0.84), radius * 0.14));
        disc(context, terrain.gold, x, y, radius * 0.3);
    } else if (place === 2) {
        context.lineCap = "butt";
        around(4, (angle) => {
            context.strokeStyle = terrain.sail;
            context.lineWidth = radius * 0.5;
            context.beginPath();
            context.arc(x, y, radius * 0.72, angle, angle + 0.8);
            context.stroke();
        });
        context.lineCap = "round";
        disc(context, terrain.pool, x, y, radius * 0.44);
    } else if (place === 3) {
        ring(context, alpha(terrain.cap, 0.8), radius * 0.1, x, y, radius * 0.74);
        line(context, terrain.tile, radius * 0.34, [at(Math.PI, 0.36), at(0, 0.36)]);
        disc(context, terrain.tile, ...at(Math.PI, 0.36), radius * 0.22);
    } else if (place === 4) {
        disc(context, terrain.timber, x, y, radius * 0.76);
        around(8, (angle) => line(context, terrain.plank, radius * 0.13, [[x, y], at(angle, 0.78)]));
        ring(context, terrain.plank, radius * 0.16, x, y, radius * 0.86);
        disc(context, terrain.tile, x, y, radius * 0.24);
    } else if (place === 7) {
        for (const far of [0.66, 0.36]) ring(context, "#643823", radius * 0.07, x, y, radius * far);
        around(16, (angle) => line(context, terrain.sail, radius * 0.07, [at(angle, 0.74), at(angle + 0.1, 0.9)]));
        around(10, (angle) => line(context, terrain.sail, radius * 0.06, [at(angle, 0.44), at(angle + 0.16, 0.57)]));
        disc(context, terrain.sail, x, y, radius * 0.16);
    } else if (place === 6) {
        around(12, (angle) => line(context, "#8a6229", radius * 0.07, [at(angle, 0.7), at(angle, 0.92)]));
        disc(context, domed(context, "#5f3318", x, y, radius * 0.7), x, y, radius * 0.7);
        around(6, (angle) => line(context, "#5f3318", radius * 0.13, [at(angle, 0.6), at(angle, 0.8)]));
        disc(context, terrain.sail, x, y, radius * 0.3);
        disc(context, terrain.tile, x, y, radius * 0.15);
    } else if (place === 8) {
        for (const [colour, wide, high] of [[terrain.lava, 0.76, 0.54], [terrain.gold, 0.66, 0.44]] as const) disc(context, colour, ...at(Math.PI / 2, 0.28), wide * radius, high * radius);
        disc(context, alpha("#ffffff", 0.65), ...at(2.7, 0.36), radius * 0.16, radius * 0.1, -0.3);
        line(context, terrain.lava, radius * 0.15, [at(-Math.PI / 2, 0.5), at(-Math.PI / 2, 0.88)]);
    } else if (place === 9) disc(context, domed(context, "#c9284a", x, y, radius * 0.72), x, y, radius * 0.72);
    else {
        around(5, (angle) => line(context, terrain.sail, radius * 0.17, [[x, y], at(angle + 0.5, 0.45), at(angle + 1.1, 0.84)]));
        disc(context, terrain.sail, x, y, radius * 0.16);
    }
};

const tubeTones = [[terrain.macaw, "#2f5687"], [terrain.gold, "#73602a"], [terrain.lava, "#7a3524"]] as const;
const paintTubes = (context: Paint, { pipes }: Course) => {
    for (const [index, { from, to }] of pipes.entries()) for (const [colour, width] of [[tubeTones[index][1], 66], [tubeTones[index][0], 54], [alpha("#ffffff", 0.28), 10]] as const) line(context, colour, width, [[from.x, from.y], [to.x, to.y]]);
};

const paintPipes = (context: Paint, { pipes }: Course) => {
    for (const [index, { from, to, way }] of pipes.entries()) {
        const [light, dark] = tubeTones[index];
        const rim = (angle: number, far: number): Spot => [from.x + Math.cos(angle) * far, from.y + Math.sin(angle) * far];
        shade(context, from.x, from.y, 44);
        around(6, (angle) => line(context, alpha(light, 0.75), 7, [rim(angle - 0.2, 56), rim(angle, 46), rim(angle, 46), rim(angle + 0.2, 56)]));
        disc(context, domed(context, light, from.x, from.y, 38), from.x, from.y, 38);
        disc(context, dark, from.x, from.y, mouthRadius + 3);
        disc(context, colours.chrome, from.x, from.y, mouthRadius);
        context.save();
        context.translate(to.x, to.y);
        context.rotate(Math.atan2(way.y, way.x));
        shade(context, 6, 0, 44);
        block(context, dark, -48, -33, 66, 66, 14);
        block(context, light, -48, -27, 60, 54, 10);
        block(context, alpha("#ffffff", 0.28), -44, -20, 52, 9, 4);
        disc(context, colours.chrome, 14, 0, 11, 24);
        for (const far of [54, 84]) line(context, alpha(light, 0.75), 8, [[far, -16], [far + 16, 0], [far + 16, 0], [far, 16]]);
        context.restore();
    }
};

const scattered = (random: Random, { x, y, wide, high }: Area, count: number, paint: (x: number, y: number) => void) => {
    for (let grain = 0; grain < count; grain++) {
        const [turn, far] = [random() * Math.PI * 2, Math.sqrt(random()) * 0.88];
        paint(x + Math.cos(turn) * far * wide, y + Math.sin(turn) * far * high);
    }
};

const paintSlope = (context: Paint, { x, y, wide, high, push }: Course["slopes"][number]) => {
    const fall = context.createLinearGradient(x - push.x * wide, y - push.y * high, x + push.x * wide, y + push.y * high);
    for (const [share, tone] of [[0, "rgba(255, 255, 255, 0.34)"], [0.5, "rgba(255, 255, 255, 0.08)"], [1, "rgba(0, 0, 0, 0.3)"]] as const) fall.addColorStop(share, tone);
    context.fillStyle = fall;
    context.beginPath();
    context.roundRect(x - wide, y - high, wide * 2, high * 2, 16);
    context.fill();
    const [along, across] = push.x ? [wide, high] : [high, wide];
    const columns = Math.floor(across / 62);
    for (let column = -columns; column <= columns; column++)
        for (const row of along > 90 ? [-0.5, 0, 0.5] : [-0.38, 0.38]) {
            const at = (aside: number, ahead: number): Spot => (push.x ? [x + push.x * (row * along + ahead), y + column * 58 + aside] : [x + column * 58 + aside, y + push.y * (row * along + ahead)]);
            line(context, alpha("#ffffff", 0.3), 7, [at(-15, -7), at(0, 7), at(0, 7), at(15, -7)]);
        }
};

const paintStrip = (context: Paint, { x, y, wide, high, push }: Course["fans"][number]) => {
    context.fillStyle = alpha("#dcf1fb", 0.16);
    context.beginPath();
    context.roundRect(x - wide, y - high, wide * 2, high * 2, 14);
    context.fill();
    context.setLineDash([18, 20]);
    for (const side of [-1, 1]) line(context, alpha("#e4f3f8", 0.75), 5, push.x ? [[x - wide + 16, y + side * (high - 7)], [x + wide - 16, y + side * (high - 7)]] : [[x + side * (wide - 7), y - high + 16], [x + side * (wide - 7), y + high - 16]]);
    context.setLineDash([]);
};

const paintPond = (context: Paint, random: Random, { x, y, wide, high }: Area) => {
    disc(context, terrain.crag, x, y, wide + 13, high + 13);
    around(Math.round((wide + high) / 9), (angle) => disc(context, pick(random, [terrain.rock, terrain.slab, terrain.drift]), x + Math.cos(angle) * (wide + 5), y + Math.sin(angle) * (high + 5), between(random, 9, 13), between(random, 7, 10)));
    disc(context, terrain.water, x, y, wide, high);
    disc(context, "#2f6f92", x, y, wide - 7, high - 7);
    disc(context, alpha(terrain.cascade, 0.5), x, y - high * 0.2, wide * 0.7, high * 0.5);
    for (const [across, down, flower] of [[-0.45, 0.35, terrain.bloom], [0.5, 0.25, terrain.leaf]] as const) {
        disc(context, terrain.frond, x + across * wide, y + down * high, 15, 9);
        disc(context, flower, x + across * wide, y + down * high - 3, 6, 5);
    }
};

const paintCup = (context: Paint, { x, y }: Point) => {
    disc(context, terrain.cap, x, y, cupRadius + 4);
    disc(context, colours.chrome, x, y, cupRadius);
};

const paintGreen = (context: Paint, random: Random, place: number, course: Course) => {
    const { rims, boards, bumpers, sands, ices, ponds, slopes, bars, rotors, fans, ramps, funnels, wheels, tee, cup } = course;
    const traceRims = () => {
        for (const rim of rims) {
            context.moveTo(...rim[0]);
            for (const corner of [...rim, rim[0], rim[1]]) context.lineTo(...corner);
        }
    };
    context.save();
    context.beginPath();
    traceRims();
    context.fillStyle = places[place].turf;
    context.fill();
    context.clip();
    for (let stripe = 0; stripe < 17; stripe++) line(context, alpha(colours.chrome, 0.09), 88, [[stripe * 176 - 600, 1080], [stripe * 176, 100]], "butt");
    for (let blade = 0; blade < 900; blade++) disc(context, alpha(random() < 0.5 ? terrain.leaf : colours.chrome, 0.16), random() * boardWidth, between(random, 170, 930), between(random, 1, 2.4));
    for (const slope of slopes) paintSlope(context, slope);
    for (const ice of ices) {
        disc(context, "#3c6379", ice.x, ice.y, ice.wide, ice.high);
        disc(context, "#4d7c95", ice.x, ice.y, ice.wide - 6, ice.high - 6);
        scattered(random, ice, Math.round(ice.wide / 12), (x, y) => line(context, alpha("#ffffff", 0.45), 4, [[x - 16, y + 12], [x + 16, y - 12]]));
    }
    for (const sand of sands) {
        disc(context, terrain.trunk, sand.x, sand.y, sand.wide, sand.high);
        disc(context, terrain.sand, sand.x, sand.y + 2, sand.wide - 5, sand.high - 5);
        for (const reach of [0.78, 0.56, 0.34]) ring(context, alpha(terrain.trunk, 0.35), 3, sand.x, sand.y + 2, sand.wide * reach, sand.high * reach);
        scattered(random, sand, 70, (x, y) => disc(context, alpha(terrain.sail, 0.5), x, y, 1.8));
    }
    for (const funnel of funnels) paintFunnel(context, funnel);
    for (const pond of ponds) paintPond(context, random, pond);
    for (const fan of fans) paintStrip(context, fan);
    for (const { x, y, reach } of wheels) disc(context, "#5c4520", x, y, reach + 13);
    for (const bar of bars) {
        const [wide, high] = bar.upright ? [ridge.reach, bar.rail] : [bar.rail, ridge.reach];
        block(context, alpha(terrain.cap, 0.16), bar.x - wide, bar.y - high, wide * 2, high * 2, 0);
        line(context, alpha(colours.chrome, 0.5), 10, bar.upright ? [[bar.x, bar.y - high], [bar.x, bar.y + high]] : [[bar.x - wide, bar.y], [bar.x + wide, bar.y]]);
    }
    for (const { x, y, reach } of rotors) for (const [less, strength] of [[-ballRadius, 0.1], [18, 0.08], [60, 0.08]]) disc(context, alpha(terrain.cap, strength), x, y, reach - less);
    context.strokeStyle = alpha(colours.chrome, 0.16);
    for (const width of [64, 44]) {
        context.lineWidth = width;
        context.beginPath();
        traceRims();
        context.stroke();
    }
    context.restore();
    block(context, alpha(colours.chrome, 0.28), tee.x - 38, tee.y - 38, 76, 76, 18);
    ring(context, alpha(terrain.cap, 0.5), strokes.thin, tee.x, tee.y, 27);
    if (!wheels.some((wheel) => apart(wheel, cup) < wheel.reach)) paintCup(context, cup);
    for (const ramp of ramps) paintRamp(context, ramp);
    paintEdge(context, place, traceRims);
    for (const [from, to] of boards)
        paintEdge(context, place, () => {
            context.moveTo(...from);
            context.lineTo(...to);
        });
    for (const { x, y, radius } of bumpers) paintBumper(context, place, x, y, radius);
    paintPipes(context, course);
};

const paintRamp = (context: Paint, { x, y, push }: Course["ramps"][number]) => {
    context.save();
    context.translate(x, y);
    context.rotate(Math.atan2(push.y, push.x));
    block(context, alpha(colours.chrome, 0.3), -rampLong + 10, -rampWide - 4, rampLong * 2 + 6, rampWide * 2 + 20, 8);
    block(context, "#c9452f", -rampLong, -rampWide, rampLong * 2, rampWide * 2, 6);
    for (const on of [-34, -4, 26]) line(context, "#fff6e4", 9, [[on - 14, -36], [on + 12, 0], [on + 12, 0], [on - 14, 36]]);
    block(context, terrain.gold, rampLong - 12, -rampWide, 12, rampWide * 2, 4);
    for (const side of [-1, 1]) line(context, "#fff6e4", railHalf * 2, [[-rampLong, side * rampWide], [rampLong, side * rampWide]]);
    context.restore();
};

const paintFunnel = (context: Paint, { x, y, reach, turn }: Course["funnels"][number]) => {
    const deep = context.createRadialGradient(x, y, 20, x, y, reach);
    for (const [share, strength] of [[0, 0.62], [0.45, 0.3], [0.9, 0.08], [1, 0]] as const) deep.addColorStop(share, `rgba(0, 0, 0, ${strength})`);
    disc(context, deep, x, y, reach);
    ring(context, alpha("#ffffff", 0.5), 4, x, y, reach);
    around(5, (angle) => line(context, alpha("#ffffff", 0.32), 4, Array.from({ length: 16 }, (_, step): Spot => {
        const share = 0.93 - step * 0.046;
        return [x + Math.cos(angle + turn * share * 2.3) * share * reach, y + Math.sin(angle + turn * share * 2.3) * share * reach];
    })));
};

export const paintSign = (context: Paint) => {
    for (const side of [-92, 92]) line(context, terrain.trunk, 6, [[boardWidth / 2 + side, 0], [boardWidth / 2 + side, roundTop]]);
    block(context, terrain.trunk, boardWidth / 2 - 130, roundTop - 29, 260, 56, 16);
    block(context, colours.chrome, boardWidth / 2 - 122, roundTop - 22, 244, 42, 11);
};

const paintPark = (context: Paint, hole: Hole) => {
    const course = courseOf(hole);
    const random = seeded(hole.round * 97 + hole.layout * 13 + hole.place);
    const { ground, things, landmark } = places[hole.place];
    ground(context, random, course);
    for (const [place, spot] of course.spots.entries()) things(context, random, spot, place);
    landmark?.(context, course.mark);
    paintTubes(context, course);
    paintGreen(context, random, hole.place, course);
    paintSign(context);
    vignette(context, 0.3);
};

const drawButterflies = (context: Paint, { spots }: Course, now: number) => {
    for (let wing = 0; wing < Math.min(5, spots.length); wing++) {
        const home = spots[(wing * 5) % spots.length];
        const [x, y] = [home.x + Math.sin(now / 1700 + wing * 2) * 44, home.y - 50 + Math.sin(now / 1100 + wing) * 24];
        const open = 0.35 + 0.65 * Math.abs(Math.sin(now / 130 + wing));
        for (const side of [-1, 1]) disc(context, ["#ffd66b", "#ffffff", "#ffb3d1"][wing % 3], x + side * 7 * open, y, 8 * open, 10, side * 0.4);
        line(context, "#5a4632", 3, [[x, y - 6], [x, y + 7]]);
    }
};

const drawWaves = (context: Paint, course: Course, now: number) => {
    context.lineWidth = 4;
    for (let wave = 0; wave < 26; wave++) {
        const life = (now / 3600 + wave * 0.37) % 1;
        const [x, y] = [((wave * 331) % boardWidth) + life * 40, 130 + ((wave * 197) % 880)];
        if (!awayFrom(course, { x, y }, 80)) continue;
        context.strokeStyle = alpha("#e9fbff", 0.4 * Math.sin(life * Math.PI));
        context.beginPath();
        context.moveTo(x - 26, y);
        context.quadraticCurveTo(x - 13, y - 12, x, y);
        context.quadraticCurveTo(x + 13, y - 12, x + 26, y);
        context.stroke();
    }
};

const drawSnow = (context: Paint, now: number) => {
    for (let flake = 0; flake < 46; flake++) {
        const fall = (now / (9000 + (flake % 5) * 1700) + flake * 0.137) % 1;
        disc(context, alpha("#ffffff", 0.75 * Math.sin(fall * Math.PI)), ((flake * 431) % boardWidth) + Math.sin(now / 1300 + flake) * 26, 90 + fall * 920, 3 + (flake % 3));
    }
};

const drawTumbleweeds = (context: Paint, course: Course, now: number) => {
    for (let weed = 0; weed < 4; weed++) {
        const along = (now / (9000 + weed * 1600) + weed * 0.29) % 1;
        const [x, y] = [along * (boardWidth + 200) - 100, [215, 985, 300, 890][weed] - Math.abs(Math.sin(now / 260 + weed)) * 22];
        if (!awayFrom(course, { x, y }, 66)) continue;
        shade(context, x, y + 24, 24, 8);
        for (const [reach, squash, turn] of [[24, 0.9, 0], [22, 0.5, 0.7], [22, 0.5, 2.1], [20, 0.35, 1.4]]) ring(context, "#b98a4e", 3.5, x, y, reach, reach * squash, turn + now / 300 + weed);
    }
};

const swirls = ["#ff8fb8", "#8fd6ff", "#ffd56b", "#a5e08a"];
const drawLollipops = (context: Paint, { spots }: Course, now: number) => {
    for (const [place, { x, y }] of spots.entries()) {
        if (place % 3) continue;
        disc(context, swirls[(place / 3) % swirls.length], x, y - 34, 31);
        context.strokeStyle = "#fffaf2";
        context.lineWidth = 7;
        context.beginPath();
        for (let step = 0; step <= 26; step++) {
            const [turn, far] = [now / 900 + place + step * 0.42, 2 + step];
            context.lineTo(x + Math.cos(turn) * far, y - 34 + Math.sin(turn) * far);
        }
        context.stroke();
        disc(context, alpha("#ffffff", 0.35), x - 11, y - 46, 8, 5, -0.6);
    }
};

const wings = ["#f0b93f", "#e9e1d3", "#e07a9c"];
const clearAt = (course: Course, x: number, y: number) => [64, 72, 80, 88, 96, 104, 112, 120].filter((far) => awayFrom(course, { x, y }, far) && (y > roundTop + far || Math.abs(x - boardWidth / 2) > far + 140)).length / 8;
const drawSatellite = (context: Paint, course: Course, now: number) => {
    const share = (now / 26000 + 0.3) % 1;
    context.save();
    const [x, y] = [share * 2160 - 120, 236 - 128 * Math.sin(share * Math.PI) ** 0.7];
    context.globalAlpha = clearAt(course, x, y + 24);
    context.translate(x, y);
    context.rotate(-0.24 + 0.16 * Math.sin(now / 2300));
    line(context, terrain.crag, 5, [[-26, 0], [26, 0]]);
    for (const side of [-62, 20]) for (const cell of [0, 1, 2]) block(context, "#3a5b9f", side + cell * 14.6, -13, 12.6, 26, 3);
    block(context, terrain.gold, -13, -16, 26, 32, 6);
    disc(context, terrain.cap, 0, 6, 8);
    context.restore();
};
const drawLife = (context: Paint, hole: Hole, now: number) => {
    const { mark, spots } = courseOf(hole);
    if (hole.place === 0) {
        const { x, y } = millHub(mark);
        const share = ((now / 2600) % (Math.PI / 2)) / (Math.PI / 2);
        const phase = Math.floor(share * sailPhases);
        const wanted = (place: number): Wanted => ({ key: `mill sails ${place}`, box: [236, 236], build: millSails(place), floats: true });
        context.save();
        context.translate(x, y);
        context.scale(mark.size * 1.14, mark.size * 1.14);
        context.rotate(((share * sailPhases - phase) / sailPhases) * (Math.PI / 2));
        drawToy(context, wanted(phase).key, 0, 0, [236, 236], wanted(phase).build, { floats: true, others: () => Array.from({ length: sailPhases }, (_, place) => wanted(place)) });
        context.restore();
        for (let wing = 0; wing < Math.min(5, spots.length); wing++) {
            const home = spots[(wing * 5) % spots.length];
            const beat = Math.abs(((now / 260 + wing * 0.37) % 2) - 1);
            const fold = (tone: number, place: number): Wanted => ({ key: `butterfly ${tone} ${place}`, box: [44, 40], build: butterfly(wings[tone], place), floats: true });
            const { key, box, build } = fold(wing % 3, Math.min(wingPhases - 1, Math.floor(beat * wingPhases)));
            context.save();
            context.translate(home.x + Math.sin(now / 1700 + wing * 2) * 44, home.y - 40 + Math.sin(now / 1100 + wing) * 24);
            context.rotate(Math.sin(now / 1300 + wing * 3) * 0.6);
            drawToy(context, key, 0, 0, box, build, { floats: true, others: () => wings.flatMap((_, tone) => Array.from({ length: wingPhases }, (_, place) => fold(tone, place))) });
            context.restore();
        }
    } else if (hole.place === 1) {
        const flag = (phase: number): Wanted => ({ key: `castle pennant ${phase}`, box: [128, 90, 14, 22], build: pennant(phase), floats: true });
        const fire = (phase: number): Wanted => ({ key: `castle flame ${phase}`, box: [44, 54, 10], build: torchFlame(phase), floats: true });
        for (const [side, spot, wanted, count, beat] of [[-1, [-108, 46, 140], flag, pennantPhases, 1500], [1, [108, 46, 132], flag, pennantPhases, 1700], [-1, [-58, 82, 26], fire, flamePhases, 620], [1, [58, 82, 26], fire, flamePhases, 560]] as const) {
            const { x, y } = markSpot(mark, 62, 1.12, spot, 1 - drop);
            const { key, box, build } = wanted(Math.floor(((now + side * 210) / beat) * count + count * 4) % count);
            context.save();
            context.translate(x, y);
            context.scale(mark.size, mark.size);
            drawToy(context, key, 0, 0, box, build, { floats: true, others: () => Array.from({ length: count }, (_, phase) => wanted(phase)) });
            context.restore();
        }
    } else if (hole.place === 2) {
        const blow = (now / 5200) % 1;
        const high = blow < 0.6 ? Math.sin((blow / 0.6) * Math.PI) ** 0.6 : 0;
        const wanted = (phase: number): Wanted => ({ key: `whale spout ${phase}`, box: [190, 170, 62], build: spout(phase), floats: true });
        const { key, box, build } = wanted(Math.floor(now / 62) % spoutPhases);
        const { x, y } = whaleSpout(mark);
        context.save();
        context.translate(x, y);
        context.scale(mark.size * (0.7 + 0.55 * high), mark.size * 1.25 * high);
        if (high > 0.02) drawToy(context, key, 0, 0, box, build, { floats: true, steady: true, others: () => Array.from({ length: spoutPhases }, (_, phase) => wanted(phase)) });
        context.restore();
    } else if (hole.place === 3 || hole.place === 5) {
        const { x, y } = (hole.place === 3 ? chimneyTop : gingerChimney)(mark);
        drawPlume(context, steam, x, y, now, mark.size, { strong: 0.9 });
        if (hole.place === 3) drawSnow(context, now);
    } else if (hole.place === 4)
        for (const [weed, y] of [226, 1000].entries()) {
            const along = (now / (17000 + weed * 5200) + weed * 0.53) % 1;
            const hop = Math.abs(Math.sin(now / 310 + weed * 2));
            const x = (weed ? 1 - along : along) * (boardWidth + 260) - 130;
            const clear = clearAt(courseOf(hole), x, y);
            if (!clear) continue;
            context.save();
            context.globalAlpha = clear;
            shade(context, x + 5, y + 25, 25 - hop * 5, 8 - hop * 2);
            context.translate(x, y - hop * 21);
            context.rotate((weed ? -1 : 1) * (now / 420));
            drawToy(context, "tumbleweed", 0, 0, [62, 62], tumbleweed, { floats: true, steady: true });
            context.restore();
        }
    else if (hole.place === 6) tableLife(context, courseOf(hole), now);
    else if (hole.place === 7) dinoLife(context, courseOf(hole), now);
    else if (hole.place === 8) moonLife(context, courseOf(hole), now, (x, y) => clearAt(courseOf(hole), x, y));
    else if (hole.place === 9) clockLife(context, courseOf(hole), now);
};
const parkMood = { pool: [960, 520, 1500, 0.14] } as const;
const drawPark = (context: Paint, hole: Hole, now: number) => {
    const { place, round, layout, across, down } = hole;
    if (place === 3 || place === 4) without("rain");
    if (place === 1 || place === 4) without("fog");
    if (place === 6 || place > 7) without("night", "rain", "fog");
    const course = courseOf(hole);
    const { mark, spots } = course;
    const key = `${round} ${layout} ${place} ${across} ${down}`;
    const land = [gardenLand, courtLand, lagoonLand, winterLand, desertLand, candyLand, tableLand, dinoLand, moonLand, clockLand][place];
    if (land && drawToyLayer(context, `miniGolf ${round % 2}`, key, (toys) => layGolf(toys, { course, sign: roundTop, random: seeded(round * 97 + layout * 13 + place) }, land), parkMood)) return inWeather(parkMood, () => drawLife(context, hole, now), true);
    drawLayer(context, "miniGolf", key, (layer) => paintPark(layer, hole));
    if (place === 0) {
        drawSails(context, mark, now);
        drawButterflies(context, course, now);
    } else if (place === 1) {
        drawBanners(context, mark, now);
        for (const [index, { x, y }] of spots.entries()) if (index % 3 === 0) flame(context, x, y - 28, now + index * 300, 1.1);
    } else if (place === 2) {
        drawWaves(context, course, now);
        drawWhale(context, mark, now);
    } else if (place === 3) {
        smoke(context, mark.x + 82 * mark.size, mark.y - 222 * mark.size, now, 1.5 * mark.size);
        drawSnow(context, now);
    } else if (place === 4) drawTumbleweeds(context, course, now);
    else if (place === 6) tableLife(context, course, now);
    else if (place === 7) drawFlyer(context, course, now);
    else if (place === 8) drawSatellite(context, course, now);
    else if (place === 5) drawLollipops(context, course, now);
};

const armTurns = 20;
const drawToyRotor = (context: Paint, { x, y }: Rotor, arms: readonly Wall[]) => {
    for (const { from, to } of arms) {
        const half = Math.round(apart(from, to) / 2);
        const turn = Math.atan2(to.y - from.y, to.x - from.x);
        const step = Math.round((turn / Math.PI) * armTurns);
        const wanted = (place: number): Wanted => ({ key: `golf arm ${half} ${place}`, box: [half * 2 + 64, half * 2 + 64], build: golfArm(half, (place / armTurns) * Math.PI, armRadius) });
        const { key, box, build } = wanted((step + armTurns * 2) % armTurns);
        context.save();
        context.translate((from.x + to.x) / 2, (from.y + to.y) / 2);
        context.rotate(turn - (step / armTurns) * Math.PI);
        drawToy(context, key, 0, 0, box, build, { steady: true, others: () => Array.from({ length: armTurns }, (_, place) => wanted(place)) });
        context.restore();
    }
    drawToy(context, "golf hub", x, y, [hubRadius * 2 + 50, hubRadius * 2 + 50, 6], golfHub(hubRadius));
};

export const drawRotor = (context: Paint, rotor: Rotor, since: number) => {
    const { x, y } = rotor;
    if (hasToys()) return drawToyRotor(context, rotor, armsAt(rotor, since));
    for (const { from, to } of armsAt(rotor, since)) {
        const at = (share: number): Spot => [from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share];
        line(context, alpha(colours.chrome, 0.25), armRadius * 2 + 10, [at(0), at(1)]);
        line(context, "#fff6e4", armRadius * 2, [at(0), at(1)]);
        for (const [start, end] of [[0.02, 0.14], [0.26, 0.38], [0.62, 0.74], [0.86, 0.98]]) line(context, "#e8694f", armRadius * 2, [at(start), at(end)], "butt");
    }
    disc(context, domed(context, "#e8a13c", x, y, hubRadius), x, y, hubRadius);
    disc(context, "#fff6e4", x, y, 8);
};

const drawBar = (context: Paint, { from, to }: Wall) => {
    const [half, upright] = [Math.round(apart(from, to) / 2), Math.abs(to.y - from.y) > Math.abs(to.x - from.x)];
    if (drawToy(context, `golf bar ${half} ${upright}`, (from.x + to.x) / 2, (from.y + to.y) / 2, upright ? [80, half * 2 + 80] : [half * 2 + 80, 80], golfBar(half, upright, barRadius))) return;
    const stripes = 5;
    line(context, alpha(colours.chrome, 0.28), barRadius * 2 + 10, [[from.x, from.y], [to.x, to.y]]);
    line(context, "#fff6e4", barRadius * 2, [[from.x, from.y], [to.x, to.y]]);
    for (let stripe = 0; stripe < stripes; stripe++) {
        const [start, end] = [(stripe + 0.25) / stripes, (stripe + 0.75) / stripes];
        line(context, terrain.lava, barRadius * 2, [[from.x + (to.x - from.x) * start, from.y + (to.y - from.y) * start], [from.x + (to.x - from.x) * end, from.y + (to.y - from.y) * end]], "butt");
    }
    line(context, alpha("#ffffff", 0.5), 5, [[from.x - 4, from.y - 4], [to.x - 4, to.y - 4]]);
};

const kickFor = 340;
const kickerOf = (radius: number, lit: boolean): Wanted => ({ key: `golf kicker ${radius} ${lit}`, box: [radius * 2 + 50, radius * 2 + 60, 12], build: golfKicker(radius, lit) });
const drawKicker = (context: Paint, { x, y, radius }: Course["kickers"][number], since: number) => {
    const glow = since >= 0 && since < kickFor ? 1 - since / kickFor : 0;
    const size = 1 + 0.2 * glow * Math.abs(Math.cos((since / kickFor) * Math.PI * 1.5));
    if (glow) ring(context, alpha("#ffe9a0", 0.8 * glow), 7, x, y, radius + 6 + (1 - glow) * 34);
    const { key, box, build } = kickerOf(radius, glow > 0.3);
    if (drawToy(context, key, x, y, box, build, { size, steady: true, others: () => [false, true].map((lit) => kickerOf(radius, lit)) })) return;
    shade(context, x, y, radius * 1.15);
    disc(context, domed(context, terrain.lava, x, y, radius * size), x, y, radius * size);
    disc(context, "#fff6e4", x, y, radius * 0.78 * size);
    around(8, (angle) => shape(context, glow ? "#fff3b0" : "#e8a13c", [[0, 0.74], [-0.22, 0.53], [0.22, 0.53]].map(([aside, far]): Spot => [x + Math.cos(angle + aside) * far * radius * size, y + Math.sin(angle + aside) * far * radius * size]), 2));
    disc(context, domed(context, glow ? "#fff3b0" : terrain.lava, x, y, radius * 0.46), x, y, radius * 0.46 * size);
};

const fanOf = (way: number, phase: number): Wanted => ({ key: `golf fan ${way} ${phase}`, box: [116, 116], build: golfFan(way, phase), floats: true });
const drawFan = (context: Paint, { x, y, wide, high, push, late, stand }: Course["fans"][number], since: number) => {
    const at = ((Math.max(0, since) / fanTurn + late) % 1) * fanTurn;
    const spun = (at < 2000 ? at : at < 2700 ? 2350 - 350 * (1 - (at - 2000) / 700) ** 2 : 2350 + 200 * (Math.max(0, at - 3600) / 400) ** 2) / 510;
    const way = wayOf(push);
    const top = stand.y - fanHigh * 0.75;
    const { key, box, build } = fanOf(way, Math.floor((spun * 3 * fanPhases) % fanPhases));
    if (!drawToy(context, key, stand.x, top, box, build, { floats: true, others: () => Array.from({ length: fanPhases }, (_, phase) => fanOf(way, phase)) })) {
        shade(context, stand.x, stand.y, 34, 22);
        block(context, "#e7dcc3", stand.x - 26, stand.y - 14, 52, 26, 12);
        line(context, "#b98a4e", 9, [[stand.x, stand.y - 6], [stand.x, top]]);
        disc(context, "#2f8f88", stand.x, top, 40);
        disc(context, "#1f4a4c", stand.x, top, 34);
        for (let blade = 0; blade < 3; blade++) line(context, "#f7dc8a", 15, [[stand.x, top], [stand.x + Math.cos((spun + blade / 3) * Math.PI * 2) * 23, top + Math.sin((spun + blade / 3) * Math.PI * 2) * 23]]);
        disc(context, "#d9b25a", stand.x, top, 8);
    }
    if (since < 0 || at >= fanTurn / 2) return;
    const strength = Math.min(1, at / 200, (fanTurn / 2 - at) / 200);
    const [long, aside] = push.x ? [wide, high] : [high, wide];
    const count = Math.round((long * aside) / 2400) + 5;
    for (let streak = 0; streak < count; streak++) {
        const life = (since / (long * 2.4) + streak * 0.755) % 1;
        const off = (((streak * 0.57 + 0.09) % 1) * 2 - 1) * (aside - 22);
        const spots = [0, 1, 2, 3, 4].map((part): Spot => {
            const on = (life * 2 - 1) * (long - 44) + (part - 2) * 17;
            const swung = off + Math.sin(part * 1.5 + streak * 2 + since / 260) * 4;
            return push.x ? [x + push.x * on, y + swung] : [x + swung, y + push.y * on];
        });
        line(context, alpha("#ffffff", 0.72 * strength * Math.sin(life * Math.PI)), 4.5, spots);
    }
};

const wheelOf = (reach: number): Wanted => ({ key: `golf wheel ${reach}`, box: [reach * 2 + 16, reach * 2 + 16], build: golfWheel(reach), floats: true });
const drawWheel = (context: Paint, { x, y, reach, seconds }: Course["wheels"][number], since: number) => {
    const { key, box, build } = wheelOf(reach);
    context.save();
    context.translate(x, y);
    context.rotate((since / (seconds * 1000)) * Math.PI * 2);
    if (!drawToy(context, key, 0, 0, box, build, { floats: true, steady: true })) {
        disc(context, "#c79b52", 0, 0, reach);
        around(12, (angle) => line(context, "#7b4d2f", reach * 0.12, [[Math.cos(angle) * reach * 0.4, Math.sin(angle) * reach * 0.4], [Math.cos(angle) * reach * 0.86, Math.sin(angle) * reach * 0.86]]));
        disc(context, "#e2bb62", 0, 0, reach * 0.3);
    }
    context.restore();
};

const cupAt = (course: Course, since: number): Point => {
    const { x, y } = carried(course, course.cup, since);
    return { x, y: y - highAt(course, course.cup) * rise };
};

const flagOf = (phase: number): Wanted => ({ key: `golf flag ${phase}`, box: [190, 180, 38, 48], build: golfFlag(phase) });
const drawFlag = (context: Paint, round: number, { x, y }: Point, now: number) => {
    const { key, box, build } = flagOf(Math.floor((now / 1500) * flagPhases) % flagPhases);
    if (drawToy(context, key, x, y, box, build, { others: () => Array.from({ length: flagPhases }, (_, phase) => flagOf(phase)) })) return drawText(context, String(round), x + 29, y - 82 + Math.sin(now / 239 - 1.6) * 2.4, { weight: 700, align: "center" });
    line(context, "#f5efe0", 6, [[x, y], [x, y - 108]]);
    shape(context, terrain.lava, waving(x + 2, y - 108, 62, 42, now), 5);
    drawText(context, String(round), x + 26, y - 82 + Math.sin(now / 240 - 1.6) * 3, { weight: 700, align: "center" });
    disc(context, colours.warning, x, y - 110, 5);
};

const ballOf = (floats: boolean): Wanted => ({ key: floats ? "golf ball up" : "golf ball", box: [66, 66], build: golfBall, floats });
const drawBall = (context: Paint, slot: number, { x, y }: Point, size: number, strength: number, isUp = false) => {
    const { key, box, build } = ballOf(isUp);
    const base = context.globalAlpha;
    context.globalAlpha = base * strength;
    if (!drawToy(context, key, x, y, box, build, { size, floats: isUp, others: () => [...[false, true].map(ballOf), waterDrop] })) {
        if (!isUp) shade(context, x, y, ballRadius * size * 1.15);
        disc(context, domed(context, "#f4f4f4", x, y, ballRadius * size), x, y, ballRadius * size);
        disc(context, colours.page, x, y, 14 * size);
    }
    drawMarker(context, slot, x, y, 10 * size);
    context.globalAlpha = base;
};

const drawHole = (context: Paint, hole: Hole, balls: Balls, now: number) => {
    const course = courseOf(hole);
    const { bars, rotors, fans, kickers, wheels } = course;
    drawPark(context, hole, now);
    for (const wheel of wheels) drawWheel(context, wheel, now - hole.at);
    if (carried(course, course.cup, 1000) !== course.cup) {
        const cup = cupAt(course, now - hole.at);
        if (!drawToy(context, "golf cup", cup.x, cup.y, [84, 84], golfCup)) paintCup(context, cup);
    }
    for (const bar of bars) drawBar(context, barAt(bar, now - hole.at));
    for (const rotor of rotors) drawRotor(context, rotor, now - hole.at);
    for (const fan of fans) drawFan(context, fan, now - hole.at);
    for (const [place, kicker] of kickers.entries()) drawKicker(context, kicker, now - Math.max(...Object.values(balls).flatMap((ball) => rolled(hole, ball).kicks.map(([at, kicked]) => (kicked === place && at <= now ? at : 0))), 0));
};

let struck: { clickedAt: number; ball: Ball | null } | null = null;
export const yourBall = (view: Pick<MiniGolfView, "hole" | "balls">, { now, you, clickedAt, pointer }: Pick<DrawPage, "now" | "you" | "clickedAt" | "pointer">): { ball: Ball; early: number } | null => {
    const said = view.balls[you ?? -1];
    if (!said) return null;
    if (clickedAt !== undefined && pointer && clickedAt !== struck?.clickedAt) struck = { clickedAt, ball: puttBy(view.hole, said, pointer, Math.round(clickedAt)) };
    const guess = struck?.ball;
    if (!guess) return { ball: said, early: 0 };
    if (said.at < guess.at - grace) return { ball: now < guess.at + answerFor ? guess : said, early: 0 };
    return { ball: said, early: said.at < guess.at + grace ? (said.at - guess.at) * (1 - ease((now - said.at - 350) / 500)) : 0 };
};

const placeOn = ({ path }: Roll, steps: number): Point => {
    const at = clamp(steps, 0, path.length - 1);
    const [before, after] = [path[Math.floor(at)], path[Math.ceil(at)]];
    return { x: before.x + (after.x - before.x) * (at % 1), y: before.y + (after.y - before.y) * (at % 1) };
};

const drawDip = (context: Paint, pond: Area, { x, y }: Point, share: number, strength: number) => {
    const base = context.globalAlpha;
    context.save();
    context.beginPath();
    context.ellipse(pond.x, pond.y, pond.wide, pond.high, 0, 0, Math.PI * 2);
    context.clip();
    for (const late of [0, 0.22]) if (share > late) ring(context, alpha("#e9fbff", (1 - share) * strength), 5, x, y, 12 + (share - late) * 64, 10 + (share - late) * 51);
    context.restore();
    context.globalAlpha = base * strength;
    const isToy = drawSplash(context, x, y, 36, share * wetFor, 0.9);
    context.globalAlpha = base;
    for (let drop = 0; drop < 9 && share < 0.8 && !isToy; drop++) {
        const [turn, high] = [drop * 0.7 + 0.3, 40 + ((drop * 37) % 46)];
        disc(context, alpha("#e9fbff", (0.9 - share) * strength), x + Math.cos(turn) * share * 58, y + Math.sin(turn) * share * 22 - Math.sin((share / 0.8) * Math.PI) * high, 6.5 - share * 4);
    }
};

const sinkFor = 260;
const flyHigh = 74;
const drawRolling = (context: Paint, hole: Hole, slot: number, ball: Ball, now: number, strength: number) => {
    const course = courseOf(hole);
    const roll = rolled(hole, ball);
    const ground = now > roll.restAt && roll.in === null && roll.wet === null ? restOf(hole, roll, now) : placeOn(roll, (now - ball.at) / stepFor);
    const jump = roll.jumps.find(([from, to]) => now >= from && now < to);
    if (jump) {
        const share = (now - jump[0]) / (jump[1] - jump[0]);
        const high = rampHigh * (1 - share) + flyHigh * 4 * share * (1 - share);
        shade(context, ground.x + high * 0.3, ground.y + high * 0.16, ballRadius * (1.1 + high / 300), ballRadius * 0.86);
        drawBall(context, slot, { x: ground.x, y: ground.y - high * rise }, 1 + high / 330, strength, true);
        return ground;
    }
    const spot = { x: ground.x, y: ground.y - highAt(course, ground) * rise };
    if (roll.wet !== null && now >= roll.wet) {
        const share = (now - roll.wet) / wetFor;
        const left = 1 - share * 3;
        const last = roll.path.at(-1)!;
        const pond = course.ponds.find((area) => within(area, last.x, last.y))!;
        const [middle, pull] = [{ x: pond.x, y: pond.y + spot.y - ground.y }, ease(share * 3) * Math.min(1, 30 / (apart(ground, pond) || 1))];
        const dip = { x: mix(spot.x, middle.x, pull), y: mix(spot.y, middle.y, pull) };
        if (share < 1) drawDip(context, { ...pond, ...middle }, dip, share, strength);
        if (left > 0) drawBall(context, slot, dip, left, strength * left);
        else if (share > 0.5) drawBall(context, slot, roll.rest, ease((share - 0.5) * 2) || 0.01, strength);
        return roll.rest;
    }
    if (roll.under.some(([from, to]) => now >= from && now < to)) {
        disc(context, alpha("#ffffff", 0.3 * strength), spot.x, spot.y, 30);
        drawBall(context, slot, spot, 0.8, strength * 0.7);
        return spot;
    }
    const sunk = roll.in === null ? 0 : clamp((now - roll.in) / sinkFor, 0, 1);
    if (sunk >= 1) return spot;
    const cup = cupAt(course, now - hole.at);
    drawBall(context, slot, { x: spot.x + (cup.x - spot.x) * ease(sunk * 2), y: spot.y + (cup.y - spot.y) * ease(sunk * 2) }, 1 - sunk * 0.6, strength * (1 - sunk ** 3));
    return spot;
};

const dotEvery = 6;
const dotsShown = 8;
const drawAim = (context: Paint, hole: Hole, from: Point, aim: Point, now: number) => {
    if (apart(from, aim) < aimLeast) return;
    const putt = puttOf(from, aim, Math.max(now, hole.at), 1);
    const { path } = rollOf(hole, putt, dotEvery * dotsShown);
    for (let dot = 1; dot <= dotsShown; dot++) {
        const ground = path[dot * dotEvery];
        if (!ground || apart(ground, from) <= ballRadius + 6) continue;
        const spot = { x: ground.x, y: ground.y - highAt(courseOf(hole), ground) * rise };
        disc(context, alpha(colours.chrome, 0.4 - dot * 0.03), spot.x, spot.y, 10 - dot * 0.45);
        disc(context, alpha("#ffffff", 1 - dot * 0.06), spot.x, spot.y, 7 - dot * 0.45);
    }
    drawProgressRing(context, from.x, from.y, ballRadius, Math.sqrt(putt.speedX ** 2 + putt.speedY ** 2) / quickest, colours.warning);
};

const plans = new WeakMap<Roll, Plan>();

const puttText = (putts: number) => (putts === 1 ? "Hole in One" : `${putts} Putts`);

const curtainFor = 300;

export default {
    id: "miniGolf",
    title: "Mini Golf",
    rules: ["Aim and click to putt", "Fewer putts pay more"],
    blurb: "Putt it in with as few as you can",
    track: "puzzle",
    mouse: "point",
    air: "petals",
    noticeTop: belowRound + pillHeight,

    start: (slots, random, goAt) => {
        const order = [...shuffle(random, [...places.keys()].slice(0, -1)), places.length - 1];
        const hole = holeOf(random, order, 1, Math.round(goAt));
        return { slots, random, places: order, hole, next: null, balls: teedUp(hole, slots), gains: null, endedAt: null, nextAt: 0, points: zeros(slots), aces: zeros(slots) };
    },

    tick: (game, now, _positions, _lags, effects) => {
        if (game.endedAt !== null) {
            if (game.next && now >= game.nextAt - lead) startHole(game, game.next, effects);
            return;
        }
        if (now < game.hole.at) return;
        const left = game.slots.filter((slot) => !game.away?.has(slot)).map((slot) => rolled(game.hole, game.balls[slot])).filter((roll) => roll.in === null || now < roll.in + grace);
        if (!left.length || (now >= game.hole.until + grace && left.every((roll) => now >= roll.restAt))) settle(game, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const last = game.balls[slot];
        if (!last || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot)) return;
        const ball = puttBy(game.hole, last, message, Math.round(now - message.lag));
        if (!ball) return;
        game.balls[slot] = ball;
        const roll = rolled(game.hole, ball);
        effects.push({ kind: "sound", name: "stack", slot, at: ball.at });
        for (const at of roll.hits) effects.push({ kind: "sound", name: "tick", slot, at });
        for (const [at] of roll.kicks) effects.push({ kind: "sound", name: "bounce", slot, at });
        for (const [from, to] of roll.jumps) effects.push({ kind: "sound", name: "sling", slot, at: Math.round(from) }, { kind: "sound", name: "land", slot, at: Math.round(to) });
        for (const at of roll.swirls) effects.push({ kind: "sound", name: "whirl", slot, at });
        for (const at of roll.rides) effects.push({ kind: "sound", name: "cogs", slot, at });
        for (const [from, to] of roll.under) effects.push({ kind: "sound", name: "swish", slot, at: Math.round(from) }, { kind: "sound", name: "spawn", slot, at: Math.round(to) });
        if (roll.wet !== null) effects.push({ kind: "sound", name: "splash", slot, at: roll.wet });
        if (roll.in !== null) effects.push({ kind: "sound", name: ball.putts === 1 ? "perfect" : "gem", slot, at: roll.in });
    },

    view: (game) => ({
        endsAt: game.endedAt === null ? game.hole.until : game.nextAt,
        hole: game.hole,
        next: game.next,
        balls: Object.fromEntries(game.slots.map((slot) => [slot, game.balls[slot]])),
        gains: game.gains,
        endedAt: game.endedAt,
        points: game.points,
    }),

    marks: allHidden,

    control: () => pointing,

    bot: ({ hole, balls, endedAt }, { slot, now, luck }) => {
        const ball = balls[slot];
        if (!ball || endedAt !== null) return null;
        const roll = rolled(hole, ball);
        if (roll.in !== null) return null;
        const key = `${hole.round} ${ball.putts}`;
        const at = Math.max(hole.at, roll.restAt) + 600 + 1300 * luck(`think ${key}`);
        const plan = plans.get(roll) ?? planOf(hole, roll, at);
        plans.set(roll, plan);
        const from = restOf(hole, roll, Math.max(now, at));
        const held = plan.held * (1 + (luck(`hard ${key}`) - 0.5) * 0.34);
        const angle = plan.angle + (luck(`aside ${key}`) - 0.5) * (luck(`slip ${key}`) < 0.25 ? 0.5 : 0.16);
        return { x: from.x + Math.cos(angle) * held, y: from.y + Math.sin(angle) * held, click: now >= at };
    },

    draw: (context, view, page) => {
        const { now, you } = page;
        const { hole, next, balls, gains, endedAt } = view;
        const course = courseOf(hole);
        if (next) layAhead(`miniGolf ${next.at}`, () => drawHole(context, next, {}, now));
        drawHole(context, hole, balls, now);
        drawRound(context, hole.round, holes, true);
        const cup = cupAt(course, now - hole.at);
        drawFlag(context, hole.round, cup, now);
        const yours = yourBall(view, page);
        const slots = Object.keys(balls).map(Number);
        const isPutting = yours && now < (rolled(hole, yours.ball).in ?? Infinity);
        const clear = mix(alphas.others, alphas.ghost, glideOf("golf rivals", Boolean(isPutting), now));
        for (const slot of slots) if (slot !== you) drawRolling(context, hole, slot, balls[slot], now, clear);
        const pointer = yours && (page.pointer ?? page.positions?.[you ?? -1]);
        if (yours && you !== undefined) {
            const { ball, early } = yours;
            const roll = rolled(hole, ball);
            const spot = drawRolling(context, hole, you, ball, now + early, 1);
            if (roll.in === null && now >= roll.restAt && now < hole.until && endedAt === null && pointer) {
                context.globalAlpha = ease((now - Math.max(roll.restAt, hole.at)) / fadeFor);
                drawAim(context, hole, spot, pointer, now);
                context.globalAlpha = 1;
            }
            if (roll.in !== null) {
                drawBurst(context, cup.x, cup.y, ball.putts === 1 ? 190 : 120, colours.warning, (now - roll.in) / 900, ball.putts === 1 ? 24 : 12);
                drawPop(context, puttText(ball.putts), cup.x, cup.y - 130, (now - roll.in) / 3, colours.warning);
            }
        }
        const sunk = slots.map((slot) => ({ slot, putts: balls[slot].putts, at: rolled(hole, balls[slot]).in ?? Infinity })).filter(({ at }) => now >= at).sort((one, other) => one.at - other.at);
        drawFinds(context, sunk.map(({ slot, putts }) => ({ slot, text: String(putts) })), boardWidth / 2, belowRound);
        if (endedAt !== null && gains) {
            const ranked = slots.sort((one, other) => (gains[other] ?? 0) - (gains[one] ?? 0) || one - other);
            drawResultCards(context, ranked.map((slot, place) => ({ slot, value: gains[slot] ? `${countText(balls[slot].putts, "Putt")} +${gains[slot]}` : "Not In", scored: gains[slot] > 0, since: endedAt + place * 60 })), page);
        }
        const curtain = Math.max(hole.round > 1 ? 1 - ease((now - hole.at + lead) / curtainFor) : 0, endedAt !== null && hole.round < holes ? ease((now - endedAt - resultFor + lead + curtainFor) / curtainFor) : 0);
        if (curtain > 0) flood(context, alpha(colours.chrome, curtain));
        if (pointer && you !== undefined) drawMarkers(context, [{ slot: you, x: pointer.x, y: pointer.y, size: pointerSize }]);
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.hole.round === holes && game.endedAt !== null && now >= game.nextAt,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Hole in One",
        lines: ["One putt and a very long walk back", "Never needed the second one"],
        lowest: false,
        entries: game.slots.filter((slot) => game.aces[slot] > 0).map((slot) => ({ slot, value: game.aces[slot], text: countText(game.aces[slot], "Hole") })),
    }),
} satisfies MiniGame<MiniGolfGame, MiniGolfView>;

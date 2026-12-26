import type { Rect } from "./Diorama.ts";
import type { Weather } from "./Weather.ts";

const boxes: { [id: string]: Rect | null | undefined } = {
    balloonBash: [65, 70, 1845, 1080],
    blendIn: [40, 100, 1880, 1010],
    cloudCastle: [70, 145, 1860, 1005],
    colorCall: [0, 125, 1920, 995],
    cursorTag: [105, 125, 1815, 1020],
    dontSpill: [115, 70, 1920, 1080],
    duckLine: [55, 60, 1845, 1080],
    "duel brake": null,
    fairShare: [30, 80, 1690, 1020],
    foodFight: [0, 100, 1920, 1080],
    frostPeak: [40, 75, 1880, 1080],
    ghostMunch: [45, 150, 1875, 1030],
    glassBridge: [0, 205, 1920, 895],
    goldenGoal: [60, 0, 1860, 1025],
    highTide: [250, 0, 1750, 1080],
    jaywalk: [0, 80, 1920, 1020],
    jellyPop: [165, 0, 1755, 1080],
    lavaLagoon: [70, 165, 1700, 1030],
    lostTemple: [75, 140, 1810, 1030],
    mazeRace: [0, 50, 1850, 1045],
    memoryLights: [110, 220, 1870, 1010],
    midnightSnack: [0, 140, 1880, 1030],
    mineSweep: [175, 85, 1730, 945],
    miniGolf: [125, 150, 1795, 950],
    neonHarbor: [0, 110, 1855, 1030],
    pairUp: [110, 85, 1805, 950],
    pirateCove: [70, 120, 1870, 1030],
    rockPaperScissors: [100, 100, 1820, 1030],
    sketchIt: [0, 80, 1920, 1025],
    slideShot: [470, 60, 1450, 1030],
    spinJump: [365, 140, 1555, 965],
    spotTheDifference: null,
    statues: [65, 0, 1860, 990],
    steadyHand: [40, 75, 1880, 1010],
    sumoRing: [380, 45, 1540, 1035],
    switchTrack: [40, 80, 1880, 895],
    thinIce: [95, 115, 1825, 990],
    untangle: [90, 80, 1830, 940],
    wallBall: [385, 0, 1535, 1080],
};
const inFog: { [id: string]: Rect | undefined } = {
    broadside: [60, 90, 1860, 990],
    kingOfTheHill: [96, 150, 1824, 1010],
    sheepdog: [90, 130, 1830, 980],
};
const whole: Rect = [0, 0, 1920, 1080];

export let sharp: Rect | null = whole;
export const focus: { id: string | null; weather: Weather | null; isAired: boolean } = { id: null, weather: null, isAired: false };
export const focusOn = (id: string | null, weather: Weather | null = null): void => {
    const box = (weather === "fog" ? inFog[id ?? ""] : undefined) ?? boxes[id ?? ""];
    sharp = box === undefined ? whole : box;
    Object.assign(focus, { id, weather, isAired: false });
};
export const without = (...out: readonly Weather[]): void => {
    if (focus.weather && out.includes(focus.weather)) focus.weather = null;
};
export const [rimDeep, landDeep] = [110, 1700];
export const isNight = (): boolean => focus.weather === "night";
export const isGrey = (): boolean => focus.weather === "rain" || focus.weather === "fog";

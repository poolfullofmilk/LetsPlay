import type { BySlot, DrawPage, Effect, MiniGame, MiniGameState, Point, Random, SomeSlots } from "../Contract.ts";
import { isClick, pointing } from "../Contract.ts";
import { luckyFor, luckyReach } from "../CursorParty/Lucky.ts";
import { apart } from "../Geometry.ts";
import { drawMarkers, lookOf, trace } from "../Players.ts";
import { between, pick, seeded, shuffle, whole } from "../Random.ts";
import { answerFor, answerSlack, grace, lead, zeros, allHidden } from "../Rounds.ts";
import { type Paint, type Spot, beam, block, disc, dots, fadeDown, flood, line, pine, rocks, shade, shape, stars, thread, tuft, vignette, wash } from "../Scenery.ts";
import { alpha, alphas, belowRound, boardHeight, boardWidth, cardsTop, colours, countText, domed, drawFinds, drawGlow, drawLayer, drawNotice, drawPop, drawProgressRing, drawResultCards, drawRound, drawText, durationText, ease, fadeFor, hudHeight, pointerSize, ringGap, roundTop, sizes, strokes, terrain } from "../Theme.ts";
import { drawBurst } from "../Toon.ts";
import { drawMoon, drawNight, keepStars, starToy } from "../Toy/Places/NumberRush.ts";
import { layAhead } from "../Toy/Toys.ts";
import { pips } from "../Toy/TrailProps.ts";
import { places } from "./PipeRush.ts";

type Star = [across: number, down: number, size: number, tilt: number];

interface Sky {
    kind: number;
    figure: number;
    flip: boolean;
    sign: string;
    marks: string[];
    stars: Star[];
}

export interface Field extends Sky {
    at: number;
    until: number;
}

interface Run {
    hits: number;
    at: number;
    heard: number;
    until: number;
    wrong: number;
}

export interface NumberRushGame extends MiniGameState {
    skies: Sky[];
    round: number;
    field: Field | null;
    runs: { [slot: number]: Run };
    times: BySlot;
    endedAt: number | null;
    nextAt: number;
    points: BySlot;
    fastest: SomeSlots;
}

interface NumberRushView {
    endsAt: number | null;
    round: number;
    nextAt: number;
    sign: string;
    field: Field | null;
    runs: { [slot: number]: Run };
    times: BySlot;
    endedAt: number | null;
    points: BySlot;
}

export const rounds = 6;
const extras = [5, 3, 1];
export const stopFor = 600;
export const tailFor = 2500;
export const signFor = 1200;
export const revealFor = 4200;
const formFor = 900;

const spotsOf = (text: string) => text.split(" ").map((spot): Spot => [Number(spot.split(",")[0]), Number(spot.split(",")[1])]);
const figureOf = (name: string, path: string, lines = "", dots = "", close = 0) => ({ name, path: spotsOf(path), lines: lines ? lines.split(" / ").map(spotsOf) : [], dots: dots ? dots.split(" ").map((dot) => dot.split(",").map(Number)) : [], close });

export const figures = [
    figureOf("Boat", "18,9.5 15.5,13.5 4.5,13.5 2,9.5 10,9.5 16.5,7.3 10,0.5 3.5,7.3", "10,9.5 18,9.5 / 10,9.5 10,0.5", "", 4),
    figureOf("Fish", "1,7 5,3.5 10,2.5 14.2,5.8 19,2.2 17.4,7 19,11.8 14.2,8.2 10,11.5 5,10.5", "8,5.5 9.2,7 8,8.5", "4.8,6.2,0.5"),
    figureOf("House", "3,13.5 3,6.5 10,0.5 13.2,3.2 13.2,0.8 15.6,0.8 15.6,5.3 17.2,6.7 17.2,13.5", "8.5,13.5 8.5,9 11.7,9 11.7,13.5", "10,5.6,0.8"),
    figureOf("Crown", "2,12.5 1,4 5.5,8 10,1.5 14.5,8 19,4 18,12.5 10,13.5", "2.3,10.4 10,11.2 17.7,10.4", "1,3,0.6 10,0.6,0.6 19,3,0.6"),
    figureOf("Heart", "10,13.5 4,9 1.5,5 3,1.5 7,0.8 10,3.8 13,0.8 17,1.5 18.5,5 16,9", "4.2,5 4.6,3.6 6.2,3"),
    figureOf("Lightning", "11,0.5 4,8 9,8 6,13.5 16,5.5 10.8,5.5 15,0.5"),
    figureOf("Mushroom", "8,13.5 8.3,8.5 1.5,8 3.5,3.2 10,0.5 16.5,3.2 18.5,8 11.7,8.5 12,13.5", "", "6,5.4,0.9 10.5,3.4,1 14.2,5.8,0.8"),
    figureOf("Mug", "3,2.5 4,13 13,13 13.4,9.8 17.2,9.4 18.4,5.2 13.8,5 14,2.5", "6,0.8 6.8,-0.4 6,-1.6 / 10,0.8 10.8,-0.4 10,-1.6"),
    figureOf("Tulip", "10,13.8 10,7.5 5.5,5.5 5,0.8 8,3.2 10,0.5 12,3.2 15,0.8 14.5,5.5", "10,12.6 6.5,11.6 4.6,8.8 / 10,12.6 13.5,11.6 15.4,8.8", "", 1),
    figureOf("Wizard Hat", "1,12 6,10.5 9,3.5 13.5,0.5 12.4,5 14.5,10.5 19,12 10,13.8", "6,10.5 10,11.4 14.5,10.5", "9.6,7,0.6 12,8.6,0.5"),
    figureOf("Ice Cream", "10,13.8 5.5,6.8 4,4 6.5,1.2 10,0.3 13.5,1.2 16,4 14.5,6.8", "5.5,6.8 14.5,6.8 / 8.3,6.9 12.3,10.2 / 11.7,6.9 7.7,10.2", "8,3.4,0.4 12,2.8,0.4 11,4.8,0.4"),
    figureOf("Apple", "10,13.5 5,12.8 2.5,8.5 4.5,4.2 10,4.8 15.5,4.2 17.5,8.5 15,12.8", "10,4.8 10.4,2.6 12,1 / 10.8,2.4 14.4,2.4 16,0.6"),
    figureOf("Bell", "3,11.5 5.5,8.5 6,3.5 10,1 14,3.5 14.5,8.5 17,11.5 10,11.5", "", "10,12.9,1 10,0.2,0.5"),
    figureOf("Umbrella", "10,7 5.5,5.8 1,7 3.5,2.6 10,0.5 16.5,2.6 19,7 14.5,5.8", "10,7 10,12.2 8.4,13.6 6.8,12.4 / 10,0.5 5.5,5.8 / 10,0.5 14.5,5.8"),
    figureOf("Car", "1,11 1,7.5 5,6.5 7.5,2.5 13,2.5 15.5,6.5 19,7.8 19,11", "5,6.5 15.5,6.5 / 10.2,2.5 10.2,6.5", "5,11.4,1.6 15,11.4,1.6"),
    figureOf("Moon", "13,0.5 7,1.8 3.5,6 4.5,11 9,13.8 14.5,13 10.5,10.6 8.9,7 10,3.2", "", "14.6,5,0.4 16.8,8.4,0.5"),
    figureOf("Banana", "4,0.8 6.4,1.8 7,6 11,9.2 17,8.8 18.6,11 13,13.5 7,12 3.7,7.5", "5.2,5.8 8,10 13,11.6"),
    figureOf("Owl", "4,1 7.5,2.6 12.5,2.6 16,1 16.5,8 13.5,12.8 10,13.8 6.5,12.8 3.5,8", "9.2,7 10,8.4 10.8,7 / 7.4,10.6 8.6,11.4 / 11.4,11.4 12.6,10.6", "7.2,5.6,1.3 12.8,5.6,1.3"),
    figureOf("Fox", "10,13.5 6,10.5 2.5,7 2.5,0.8 7,3.8 13,3.8 17.5,0.8 17.5,7 14,10.5", "2.5,7 7.4,9 10,13.5 / 17.5,7 12.6,9 10,13.5", "7,6.8,0.5 13,6.8,0.5 10,12.8,0.7"),
    figureOf("Star", "10,0.3 12.4,5 17.6,5.6 13.8,9 15,14 10,11.3 5,14 6.2,9 2.4,5.6 7.6,5", "", "8.6,7.4,0.4 11.4,7.4,0.4"),
    figureOf("Light Bulb", "8,11 7.6,9.2 4.5,7 4.5,3.2 7.8,0.6 12.2,0.6 15.5,3.2 15.5,7 12.4,9.2 12,11", "8.4,12.3 11.6,12.3 / 9,13.5 11,13.5 / 8.6,9.4 8,5.6 10,6.8 12,5.6 11.4,9.4"),
    figureOf("Cat", "4,13.5 5,8.5 3.5,5.5 3.5,1 6.2,2.8 9,2.8 11.5,1 11.5,5.5 10.5,8 14.5,10 15,13.5", "15,13.2 18.5,11 17,7 / 6.6,6.2 7.5,6.8 8.4,6.2 / 2,5.4 4.4,5.8 / 13,5.4 10.6,5.8", "5.8,4.6,0.4 9.2,4.6,0.4"),
    figureOf("Rocket", "10,0.5 13.5,4.5 13.8,9 17,11.5 16.5,13.8 12.5,12 7.5,12 3.5,13.8 3,11.5 6.2,9 6.5,4.5", "6.4,7.8 13.6,7.8 / 9,13 10,14.8 11,13", "10,5.3,1.2"),
    figureOf("Tree", "10,0.4 14.5,5 12.2,5.5 17,10.5 11.6,10.7 11.6,13.7 8.4,13.7 8.4,10.7 3,10.5 7.8,5.5 5.5,5", "", "10,3.6,0.5 8,8.4,0.5 12.2,8,0.5"),
    figureOf("Snowman", "10,0.6 12.8,2.4 12.3,5.3 15.5,8 15,12 11.5,13.8 8.5,13.8 5,12 4.5,8 7.7,5.3 7.2,2.4", "15.4,8.4 18.6,6 / 4.6,8.4 1.4,6 / 7.7,5.3 12.3,5.3", "8.9,2.8,0.35 11.1,2.8,0.35 10,7.6,0.4 10,9.8,0.4"),
    figureOf("Butterfly", "10,4.5 5,0.8 1,3 3,7 2.5,11.5 7,12.8 10,9 13,12.8 17.5,11.5 17,7 19,3 15,0.8", "10,4.5 10,9 / 10,4.5 8.6,1.6 / 10,4.5 11.4,1.6 / 3,7 10,7 / 17,7 10,7", "4.8,4,0.8 15.2,4,0.8"),
    figureOf("Whale", "1,8 3,4.5 8,3.3 12.5,5.2 15.6,6.2 14.2,2.3 17,3.4 19.6,1.6 18.6,8 14,12 6,12.8 2,11.3", "1.6,9.6 5.2,9.4 8.4,11 / 6.6,3.2 6.6,1 5,0 / 6.6,1 8.2,0", "4.6,7.2,0.5"),
    figureOf("Trophy", "5,0.8 1.4,2.2 2.4,6 6,7.6 8.8,10 5.8,13.6 14.2,13.6 11.2,10 14,7.6 17.6,6 18.6,2.2 15,0.8", "5,0.8 6,7.6 / 15,0.8 14,7.6", "10,4.2,1"),
    figureOf("Penguin", "10,0.5 13,2 13.5,5 17.2,9.5 14.6,9.5 13.8,13 10,13.8 6.2,13 5.4,9.5 2.8,9.5 6.5,5 7,2", "7.6,6 7.2,10 10,12.4 12.8,10 12.4,6 / 9.2,3.6 10,4.8 10.8,3.6", "8.8,2.5,0.35 11.2,2.5,0.35"),
    figureOf("Teapot", "10,0.6 13.5,3.5 15.5,5.5 19.5,3.5 16.5,10 14,13 6,13 3.8,10.5 0.8,9 1,5 4.3,5.4 6.5,3.5", "6.5,3.5 13.5,3.5 / 3.8,10.5 4.3,5.4", "10,8.2,1.1"),
    figureOf("Castle", "2,13.7 2,2.5 4.5,2.5 4.5,5 7.5,5 7.5,0.8 12.5,0.8 12.5,5 15.5,5 15.5,2.5 18,2.5 18,13.7", "8.2,13.7 8.2,9.6 10,8.2 11.8,9.6 11.8,13.7", "10,3.4,0.6 4.6,8,0.6 15.4,8,0.6"),
    figureOf("Swan", "1,4 3.5,1.5 7,1.5 8,5 6.3,8.2 12,6.5 19,4.5 17,10.5 12,13.3 5.5,12.8 3.2,9 5,4.6", "8.6,10.6 12.4,10.4 15.4,8", "4.6,2.9,0.4"),
    figureOf("Snail", "1.5,13.5 5.5,10.5 4.5,6 7.5,2.5 12,3 14,7 13.6,10.4 16,7.4 18.8,7 19,10.6 17,13.5 9,13.5", "5.5,10.5 13.6,10.4 / 9.4,8.6 11.4,7.6 11,5.4 8.6,5 7,7 / 16.6,7.2 16,4.2 / 18.4,7 18.8,4", "17.4,9.2,0.35 16,3.8,0.4 18.8,3.6,0.4"),
    figureOf("Bear", "10,13 5,11.5 3,7.5 4.3,4.4 2.5,1.6 5.6,0.7 8,2.6 12,2.6 14.4,0.7 17.5,1.6 15.7,4.4 17,7.5 15,11.5", "7.4,9.6 10,11.4 12.6,9.6 / 10,9 10,11.4", "7,6.2,0.5 13,6.2,0.5 10,8.6,0.8"),
    figureOf("Rabbit", "10,13 5.5,11.5 4.5,7.5 6.5,5 4.5,0.8 8.1,0.4 9,4.4 11.2,4.4 12.1,0.4 15.7,0.8 13.7,5 15.7,7.5 14.7,11.5", "8.8,10.8 10.1,11.4 11.4,10.8 / 2.6,9 6.4,9.6 / 17.6,9 13.8,9.6", "8,7.8,0.5 12.2,7.8,0.5 10.1,9.8,0.5"),
    figureOf("Duck", "18.5,5.2 15,3 12.3,0.8 8.8,1.6 8,4.8 8.6,7.4 5,7.6 1.5,5.5 2.2,10.5 6,13.5 13,13.5 17,10.5 14.5,7", "5.6,10 9.4,11.4 12.6,9.4 / 14.9,5 18.5,5.2", "12,3.8,0.5"),
    figureOf("Key", "7,5.5 5,3 2,3.8 0.8,7 2,10.2 5,11 7,8.5 13,8.5 13,11.8 15.6,11.8 15.6,8.5 18.8,8.5 18.8,5.5", "", "3.8,7,1.2"),
    figureOf("Turtle", "0.8,9 3,6.6 5.6,8.2 8,4 12.5,2.8 16.3,5.5 17.4,9 19.6,10.4 16.4,11.3 15.8,13.6 12.8,11.5 8.2,11.5 7.4,13.6 4.9,11.2", "5.6,8.2 17.4,9 / 9.4,8.4 10.4,5.4 13.6,5.4 14.4,8.8", "2.8,8.6,0.4"),
    figureOf("Giraffe", "1.8,3.2 5,0.8 7.4,2.6 8.4,7.4 14.5,8 16.5,10 16.3,13.8 13.8,13.8 13.4,11 9,10.8 8.7,13.8 6.2,13.8 5.8,8 4.9,4.4", "5,0.8 4.4,-0.8 / 16.5,10 18.6,11.6", "4.6,2.4,0.35 6.4,5.4,0.4 8.2,9.2,0.5 11.2,9.2,0.6 14.2,9.6,0.5"),
    figureOf("Dinosaur", "1.5,3 4,0.8 7.8,1.5 8.6,5.5 13,7 19.2,6.2 15.5,10.2 14,13.7 11.3,13.7 10.8,11 8.4,13.7 6,13.7 5.8,8.5 5,5.4", "1.5,3 5.4,3.4 / 6,8 3.6,8.4 3.4,9.6", "5,2,0.4"),
    figureOf("Cactus", "7.5,13.8 7.5,9.5 3,9 2.5,4.5 5,4.5 7.5,6.6 7.8,1.2 12.2,1.2 12.5,8.2 15,5.6 17.4,5 17,10.8 12.5,11.2 12.5,13.8", "10,3 10,5 / 10,7.4 10,9.4", "10,0.2,0.8"),
    figureOf("Train", "1,11.8 1,1.5 7,1.5 7,5.5 11.5,5.5 11.5,2 14,2 14,5.5 17.5,6 18,9.5 19.5,11.8", "3,3.6 5,3.6 5,6 3,6 3,3.6 / 12.6,0.8 14.4,-0.4 16.8,-0.6", "4,12.2,1.4 9.5,12.2,1.4 15,12.2,1.4"),
    figureOf("Elephant", "2,12.5 2.5,7 4,3 8,1.5 11,3.5 16,3.5 18.5,6.5 18.3,13.5 14.8,13.5 14.5,10 10.5,10 10.3,13.5 7,13.5 6.5,9 4.6,9.5", "8,3.4 10.6,5 9.6,8 7.2,7 8,3.4 / 18.5,6.5 19.8,9.4", "5,5,0.4"),
    figureOf("Dog", "1.5,5.5 4.5,3.5 6.5,0.8 8.5,3.5 8.8,6 15,6 18.8,2.5 17.2,7.5 17,13.5 14.2,13.5 13.8,10 8.5,10 8,13.5 5.3,13.5 5.2,8.3 2,8", "5.3,8.2 8.8,7.4", "5.4,4.8,0.4 1.8,5.6,0.6"),
];

const letter = (place: number) => String.fromCharCode(65 + place);
const romanOf = (number: number) => "X".repeat(Math.floor(number / 10)) + ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][number % 10];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const words = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const spelt = ["PLAYGROUND", "TRAMPOLINE", "LUMBERJACK", "BLACKSMITH", "NIGHTMARES", "BIRTHPLACE", "PATHFINDER", "BLUEPRINTS", "CAMPGROUND", "MOUSETRAP", "FLAMINGOS", "DUCKLINGS", "CHAMPIONS", "EARTHLING", "KEYBOARDS", "CUPBOARDS"];

type Told = { sign: string; marks: string[] };
type Tell = (count: number, random: Random) => Told;

interface Kind {
    name: string;
    step: number;
    least: number;
    most: number;
    tell: Tell;
    way?: "dots" | "turn" | "rings" | "sway" | "twinkle" | "tumble";
    face?: "dice" | "clock";
    sized?: 1 | -1;
    from?: number;
    like?: string;
}

const marksOf = (count: number, make: (place: number) => string | number) => Array.from({ length: count }, (_, place) => String(make(place)));
const countUp: Tell = (count) => ({ sign: `1 to ${count}`, marks: marksOf(count, (place) => place + 1) });
const countDown: Tell = (count) => ({ sign: `${count} Down to 1`, marks: marksOf(count, (place) => count - place) });
const alphabet: Tell = (count, random) => {
    const first = whole(random, 0, 26 - count);
    return { sign: `${letter(first)} to ${letter(first + count - 1)}`, marks: marksOf(count, (place) => letter(first + place)) };
};
const backwards: Tell = (count, random) => {
    const { marks } = alphabet(count, random);
    return { sign: `${marks[count - 1]} Back to ${marks[0]}`, marks: marks.reverse() };
};
const anyOf: Tell = (count, random) => pick(random, [countUp, countDown, alphabet, backwards])(count, random);
const climbing: Tell = (count, random) => {
    const gaps = shuffle(random, marksOf(44, (place) => place)).slice(0, count);
    return { sign: "Lowest First", marks: gaps.map((gap) => 10 + Number(gap) * 2 + whole(random, 0, 1)).sort((one, other) => one - other).map(String) };
};
const sumsOf: Tell = (count, random) => {
    const first = whole(random, 2, 5);
    const sumOf = (value: number) => {
        const other = whole(random, 1, Math.min(9, value - 1));
        return random() < 0.5 ? `${value - other}+${other}` : `${value + other}-${other}`;
    };
    return { sign: "Lowest Sum First", marks: marksOf(count, (place) => sumOf(first + place)) };
};
const spelling: Tell = (count, random) => {
    const word = pick(random, spelt.filter((one) => one.length === count));
    const others = shuffle(random, marksOf(26, letter).filter((one) => !word.includes(one)));
    return { sign: `Spell ${word}`, marks: [...word, ...others.slice(0, 5)] };
};

export const kinds: Kind[] = [
    { name: "up", step: 1, least: 11, most: 16, tell: countUp },
    { name: "down", step: 1, least: 11, most: 14, tell: countDown },
    { name: "dots", step: 1, least: 12, most: 16, way: "dots", tell: (count, random) => ({ ...countUp(count, random), sign: "Connect the Dots" }) },
    { name: "alphabet", step: 1, least: 11, most: 15, tell: alphabet },
    { name: "steps", step: 1, least: 9, most: 12, tell: (count, random) => { const step = whole(random, 3, 9); return { sign: `Count in ${step}s`, marks: marksOf(count, (place) => (place + 1) * step) }; } },
    { name: "smallest", step: 1, least: 7, most: 9, sized: 1, like: "size", tell: (count) => ({ sign: "Smallest First", marks: marksOf(count, () => "") }) },
    { name: "biggest", step: 1, least: 7, most: 9, sized: -1, like: "size", tell: (count) => ({ sign: "Biggest First", marks: marksOf(count, () => "") }) },
    { name: "backwards", step: 2, least: 9, most: 12, tell: backwards },
    { name: "months", step: 2, least: 9, most: 12, from: 52, tell: (count) => ({ sign: `${months[0]} to ${months[count - 1]}`, marks: months.slice(0, count) }) },
    { name: "words", step: 2, least: 9, most: 12, from: 56, tell: (count) => ({ sign: `${words[0]} to ${words[count - 1]}`, marks: words.slice(0, count) }) },
    { name: "roman", step: 2, least: 9, most: 12, from: 52, tell: (count, random) => { const first = whole(random, 1, 5); return { sign: `${romanOf(first)} to ${romanOf(first + count - 1)}`, marks: marksOf(count, (place) => romanOf(first + place)) }; } },
    { name: "dice", step: 2, least: 8, most: 12, from: 56, face: "dice", tell: (count, random) => ({ ...countUp(count, random), sign: "Count the Eyes" }) },
    { name: "clocks", step: 2, least: 8, most: 12, from: 54, face: "clock", tell: (count, random) => ({ ...countUp(count, random), sign: `1 to ${count} O'Clock` }) },
    { name: "even", step: 2, least: 8, most: 11, like: "half", tell: (count) => ({ sign: "Even Only", marks: [...marksOf(count, (place) => place * 2 + 2), ...marksOf(count - 1, (place) => place * 2 + 1)] }) },
    { name: "odd", step: 2, least: 8, most: 11, like: "half", tell: (count) => ({ sign: "Odd Only", marks: [...marksOf(count, (place) => place * 2 + 1), ...marksOf(count - 1, (place) => place * 2 + 2)] }) },
    { name: "spelling", step: 2, least: 9, most: 10, tell: spelling },
    { name: "turn", step: 3, least: 12, most: 16, way: "turn", tell: anyOf },
    { name: "rings", step: 3, least: 11, most: 14, way: "rings", tell: anyOf },
    { name: "sway", step: 3, least: 11, most: 14, way: "sway", tell: anyOf },
    { name: "twinkle", step: 3, least: 9, most: 12, way: "twinkle", tell: anyOf },
    { name: "tumble", step: 3, least: 10, most: 13, way: "tumble", tell: (count, random) => { const first = whole(random, 10, 40); return { sign: `${first} to ${first + count - 1}`, marks: marksOf(count, (place) => first + place) }; } },
    { name: "sums", step: 3, least: 8, most: 11, from: 54, tell: sumsOf },
    { name: "lowest", step: 3, least: 9, most: 12, like: "jumps", tell: climbing },
    { name: "highest", step: 3, least: 9, most: 12, like: "jumps", tell: (count, random) => ({ sign: "Highest First", marks: climbing(count, random).marks.reverse() }) },
];

const middle = { x: boardWidth / 2, y: 560 };
const around = { reach: 346, wide: 2.15, inner: 152, outer: 326 };
export const starGap = 100;
const dotUnit = 48;
const swayBy = 92;
const form = { x: boardWidth / 2, y: 458, unit: 36 };
const luckyPlaces = [130, 230, 330, 430, 1490, 1590, 1690, 1790].flatMap((x) => [230, 310, 390, 470, 550, 620].map((y) => ({ x, y })));

const pointOf = ({ flip }: Pick<Sky, "flip">, [x, y]: Spot, unit: number): Spot => [(x - 10) * unit * (flip ? -1 : 1), (y - 7) * unit];
export const countOf = ({ figure }: Pick<Sky, "figure">): number => figures[figure].path.length;

export const starAt = ({ kind, at, stars: spots }: Pick<Field, "kind" | "at" | "stars">, star: number, now: number): Point => {
    const { way } = kinds[kind];
    const [across, down] = spots[star];
    const since = (now - at) / 1000;
    if (way === "sway") return { x: middle.x + across + swayBy * Math.sin(since * 0.9 + down / 330), y: middle.y + down + swayBy * 0.7 * Math.cos(since * 0.75 + across / 360) };
    if (way !== "turn" && way !== "rings") return { x: middle.x + across, y: middle.y + down };
    const turn = since * (way === "turn" ? 0.085 : Math.hypot(across, down) < 240 ? -0.17 : 0.1);
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    return { x: middle.x + (across * cos - down * sin) * around.wide, y: middle.y + across * sin + down * cos };
};

export const hitOf = (field: Field, spot: Point, now: number): number => field.stars.findIndex(([, , size], star) => apart(starAt(field, star, now), spot) <= size);

const starsOf = (random: Random, { way, sized, from = 44 }: Kind, count: number, path: readonly Spot[]): Star[] | null => {
    const tilt = () => whole(random, -40, 40) / 100;
    if (way === "dots") return path.map(([x, y]) => [Math.round(x), Math.round(y), 42, tilt()]);
    if (way === "rings") {
        const inner = Math.round(count * 0.36);
        const turn = random() * Math.PI * 2;
        const seats = Array.from({ length: count }, (_, seat): [number, number] => (seat < inner ? [around.inner, (seat * Math.PI * 2) / inner] : [around.outer, turn + ((seat - inner) * Math.PI * 2) / (count - inner)]));
        return shuffle(random, seats).map(([far, angle]) => [Math.round(Math.cos(angle) * far), Math.round(Math.sin(angle) * far), 46, tilt()]);
    }
    const spots: Star[] = [];
    for (let tries = 0; tries < 900 && spots.length < count; tries++) {
        const place = spots.length;
        const size = sized ? Math.round(25 * 1.155 ** (sized > 0 ? place : count - 1 - place)) : whole(random, from, Math.max(from, way === "turn" ? 47 : 55));
        const [angle, far] = [random() * Math.PI * 2, Math.sqrt(random()) * around.reach];
        const room = way === "sway" ? swayBy : 0;
        const [across, down] = way === "turn" ? [Math.cos(angle) * far, Math.sin(angle) * far] : [between(random, room - 850, 850 - room), between(random, -330 + room * 0.7, 350 - room * 0.7)];
        const corner = way !== "turn" && down > 130 - room * 0.7 && Math.abs(across) > 560 - room;
        const free = spots.every(([otherAcross, otherDown, otherSize]) => Math.hypot(across - otherAcross, down - otherDown) * (way === "sway" ? 0.7 : 1) >= Math.max(starGap, size + otherSize + 8));
        if (free && !corner) spots.push([Math.floor(across), Math.floor(down), size, tilt()]);
    }
    return spots.length === count ? spots : null;
};

export const skyOf = (random: Random, kind: number, figure: number): Sky => {
    const { path } = figures[figure];
    const flip = random() < 0.5;
    const { sign, marks } = kinds[kind].tell(path.length, random);
    for (;;) {
        const found = starsOf(random, kinds[kind], marks.length, path.map((spot) => pointOf({ flip }, spot, dotUnit)));
        if (found) return { kind, figure, flip, sign, marks, stars: found };
    }
};

const gapOf = (figure: number): number => {
    const { path } = figures[figure];
    return Math.min(...path.flatMap(([x, y], one) => path.slice(0, one).map(([otherX, otherY]) => Math.hypot(x - otherX, y - otherY)))) * dotUnit;
};
export const figuresFor = (kind: number): number[] => {
    const { least, most, way } = kinds[kind];
    return [...figures.keys()].filter((figure) => figures[figure].path.length >= least && figures[figure].path.length <= most && (way !== "dots" || gapOf(figure) >= starGap - 4));
};

const skiesOf = (random: Random): Sky[] => {
    const skies: Sky[] = [];
    for (const step of [1, 1, 2, 2, 3, 3]) {
        const used = skies.map(({ kind }) => kinds[kind]);
        const free = [...kinds.keys()].filter((kind) => kinds[kind].step === step && !used.includes(kinds[kind]) && (!kinds[kind].like || used.every(({ like }) => like !== kinds[kind].like)));
        const kind = pick(random, free);
        skies.push(skyOf(random, kind, pick(random, figuresFor(kind).filter((figure) => skies.every((sky) => sky.figure !== figure)))));
    }
    return skies;
};

export const timeFor = ({ kind, figure }: Pick<Sky, "kind" | "figure">): number => countOf({ figure }) * [1150, 1350, 1450][kinds[kind].step - 1] + 1500;

const fresh = (at: number): Run => ({ hits: 0, at, heard: at, until: 0, wrong: -1 });

const pressed = (sky: Pick<Sky, "figure">, run: Run, star: number, at: number): Run => {
    if (at < run.until || star < run.hits || run.hits === countOf(sky)) return { ...run, heard: at };
    if (star !== run.hits) return { ...run, heard: at, until: at + stopFor, wrong: star };
    return { ...run, heard: at, at, hits: run.hits + 1 };
};

const extraOf = (times: BySlot, slot: number) => (times[slot] === undefined ? 0 : (extras[Object.values(times).filter((time) => time < times[slot]).length] ?? 0));

const startRound = (game: NumberRushGame, effects: Effect[]) => {
    const sky = game.skies[game.round];
    game.round += 1;
    const field = { ...sky, at: game.nextAt, until: game.nextAt + timeFor(sky) };
    Object.assign(game, { field, times: {}, endedAt: null, runs: Object.fromEntries(game.slots.map((slot) => [slot, fresh(field.at)])) });
    effects.push({ kind: "note", text: `Started Round ${game.round}, ${sky.sign}, ${figures[sky.figure].name}` });
};

const settle = (game: NumberRushGame, field: Field, now: number, effects: Effect[]) => {
    for (const slot of game.slots) {
        const time = game.times[slot];
        if (time === undefined) continue;
        game.points[slot] = (game.points[slot] ?? 0) + extraOf(game.times, slot);
        game.fastest[slot] = Math.min(game.fastest[slot] ?? Infinity, Math.round(time / countOf(field)));
    }
    game.endedAt = Math.round(now);
    game.nextAt = game.endedAt + revealFor;
    effects.push({ kind: "sound", name: "award" }, { kind: "note", text: `Finished Round ${game.round}, ${Object.keys(game.times).length} Done` });
};

let taps: { key: string; last: number; list: { star: number; at: number }[] } = { key: "", last: 0, list: [] };
export const runOn = (view: NumberRushView, field: Field, { you, now, clickedAt, pointer }: Pick<DrawPage, "you" | "now" | "clickedAt" | "pointer">): Run | undefined => {
    const said = view.runs[you ?? -1];
    if (!said) return undefined;
    const key = `${you} ${field.at}`;
    if (taps.key !== key) taps = { key, last: 0, list: [] };
    if (pointer && clickedAt !== undefined && clickedAt !== taps.last) {
        taps.last = clickedAt;
        const star = hitOf(field, pointer, clickedAt);
        if (star >= 0 && clickedAt >= field.at && clickedAt < field.until && view.endedAt === null) taps.list.push({ star, at: Math.round(clickedAt) });
    }
    taps.list = taps.list.filter((tap) => tap.at > said.heard + answerSlack && now - tap.at < answerFor);
    return taps.list.reduce<Run>((run, tap) => pressed(field, run, tap.star, tap.at), said);
};

const hillAt = (x: number) => 968 - 118 * Math.exp(-(((x - 190) / 260) ** 2)) - 84 * Math.exp(-(((x - 1740) / 230) ** 2)) + 7 * Math.sin(x / 90);
const dome = { x: 206, y: 800, reach: 104 };
const scope = { x: 1716, y: 800 };

const paintObservatory = (context: Paint) => {
    const { x, y, reach } = dome;
    shade(context, x, y + 74, 190, 24, 0, 0.45);
    wash(context, [terrain.plaster, terrain.slab, terrain.stone], x - 92, y - 8, 184, 84, 8);
    for (let panel = -2; panel <= 2; panel++) block(context, alpha(terrain.stone, 0.5), x + panel * 38 - 2, y + 6, 4, 64, 2);
    for (const aside of [-58, 46]) {
        block(context, terrain.timber, x + aside - 4, y + 14, 34, 34, 8);
        block(context, colours.warning, x + aside, y + 18, 26, 26, 6);
        drawGlow(context, x + aside + 13, y + 31, 62, colours.warning);
    }
    block(context, terrain.timber, x - 16, y + 18, 34, 58, 12);
    disc(context, terrain.gold, x + 9, y + 48, 3);
    context.fillStyle = domed(context, terrain.drift, x, y - 20, reach);
    context.beginPath();
    context.arc(x, y - 2, reach, Math.PI, 0);
    context.fill();
    for (const lean of [-0.72, 0.1, 0.62]) line(context, alpha(terrain.pack, 0.6), 3, [[x + lean * reach, y - 4], [x + lean * reach * 0.82, y - reach * 0.62], [x + lean * reach * 0.2, y - reach]]);
    block(context, terrain.pack, x - reach - 8, y - 14, reach * 2 + 16, 20, 9);
    block(context, alpha(terrain.cap, 0.4), x - reach, y - 11, reach * 2, 5, 3);
    line(context, colours.chrome, 34, [[x + 26, y - 26], [x + 46, y - 74], [x + 34, y - 96]], "butt");
};

const hours = [
    ["#231e46", "#3c2b5a", "#653a5c", "#a0624f"],
    ["#191c46", "#2b2f66", "#4c477c", "#80668a"],
    ["#0d1730", "#14274a", "#1f3c62", "#3b5a76"],
    ["#08152a", "#0e2a3e", "#14454e", "#28645a"],
    ["#0e1636", "#1a2850", "#324270", "#62698c"],
    ["#1d294c", "#354268", "#69536b", "#a8755a"],
];
const paintSky = (context: Paint, hour: number) => {
    const random = seeded(61);
    flood(context, colours.chrome);
    context.fillStyle = fadeDown(context, 0, boardHeight, ...hours[hour]);
    context.fillRect(0, 0, boardWidth, boardHeight);
    context.save();
    context.translate(980, 480);
    context.rotate(-0.42);
    for (const [along, down, wide, high, tone] of [[-620, 10, 420, 120, terrain.slate], [-160, -20, 520, 150, terrain.macaw], [380, 10, 480, 130, terrain.slate], [820, -10, 420, 110, terrain.bloom]] as const) {
        context.save();
        context.translate(along, down);
        context.scale(1, high / wide);
        context.globalAlpha = 0.6;
        drawGlow(context, 0, 0, wide, tone);
        context.restore();
    }
    for (let star = 0; star < 900; star++) {
        const lean = (random() + random() + random()) / 1.5 - 1;
        disc(context, alpha("#ffffff", between(random, 0.1, 0.42)), between(random, -1240, 1240), lean * 150, between(random, 0.7, 1.7));
    }
    context.restore();
    stars(context, 17, 0, 0, boardWidth, 900, 230);
    for (const [tone, lift, wave, drop] of [["#20405a", 110, 260, 0], ["#1a3448", 64, 170, 30]] as const) {
        context.fillStyle = tone;
        context.beginPath();
        context.moveTo(0, boardHeight);
        for (let x = 0; x <= boardWidth; x += 30) context.lineTo(x, 968 + drop - Math.abs(Math.sin(x / wave + drop)) * lift * 0.5 - Math.sin(x / 97) * 6);
        context.lineTo(boardWidth, boardHeight);
        context.fill();
    }
    for (let light = 0; light < 64; light++) {
        const [x, y] = [460 + random() * 1060, between(random, 962, 992)];
        drawGlow(context, x, y, 14, colours.warning);
        disc(context, alpha(colours.warning, 0.9), x, y, 1.8);
    }
    context.fillStyle = fadeDown(context, 840, boardHeight, "#24503f", "#173529", "#0f241d");
    context.beginPath();
    context.moveTo(0, boardHeight);
    for (let x = 0; x <= boardWidth; x += 20) context.lineTo(x, hillAt(x) + 30 * Math.exp(-(((x - 960) / 420) ** 2)));
    context.lineTo(boardWidth, boardHeight);
    context.fill();
    for (const [x, size] of [[20, 1.5], [62, 1.1], [372, 1.2], [424, 0.9], [1512, 1], [1560, 1.3], [1860, 1.5], [1904, 1.2]]) pine(context, x, hillAt(x) + 14, size);
    for (let blade = 0; blade < 80; blade++) {
        const x = random() * boardWidth;
        tuft(context, alpha(terrain.leaf, 0.4), x, hillAt(x) + between(random, 26, 80), between(random, 0.6, 1.2));
    }
    rocks(context, 1610, 924, 1.1);
    line(context, alpha(terrain.sand, 0.5), 16, [[222, 880], [290, 930], [420, 968], [470, 1070]]);
    paintObservatory(context);
    vignette(context, 0.4);
};

const drawOwl = (context: Paint, x: number, y: number, now: number) => {
    const [peek, blink] = [Math.sin(now / 1700) * 4, (now % 3900) < 140 ? 0.15 : 1];
    disc(context, terrain.trunk, x, y - 18, 15, 19);
    disc(context, terrain.plank, x, y - 13, 9, 12);
    for (const side of [-1, 1]) {
        shape(context, terrain.trunk, [[x + side * 4, y - 40], [x + side * 14, y - 48], [x + side * 14, y - 34]], 4);
        disc(context, terrain.timber, x + side * 13, y - 16, 5, 13, side * -0.2);
    }
    disc(context, terrain.trunk, x, y - 34, 15, 12);
    for (const side of [-1, 1]) {
        disc(context, terrain.sail, x + side * 6 + peek * 0.5, y - 35, 6);
        disc(context, colours.chrome, x + side * 6 + peek, y - 35, 3.2, 3.2 * blink);
    }
    shape(context, colours.warning, [[x - 3 + peek * 0.5, y - 32], [x + 3 + peek * 0.5, y - 32], [x + peek * 0.5, y - 25]], 2);
};

const drawScope = (context: Paint, now: number) => {
    const { x, y } = scope;
    const foot = hillAt(x) + 26;
    shade(context, x, foot, 74, 11, 0, 0.45);
    for (const lean of [-46, 4, 50]) line(context, terrain.trunk, 8, [[x, y - 8], [x + lean, foot]]);
    line(context, terrain.timber, 5, [[x - 24, y + 48], [x + 26, y + 48]]);
    context.save();
    context.translate(x, y - 20);
    context.rotate(-2.42 + 0.06 * Math.sin(now / 2600));
    block(context, terrain.slate, -46, -13, 122, 26, 10);
    block(context, terrain.drift, 62, -18, 34, 36, 9);
    block(context, terrain.gold, 54, -16, 8, 32, 3);
    block(context, terrain.gold, -52, -11, 8, 22, 3);
    block(context, terrain.cliff, -70, -8, 22, 16, 5);
    block(context, alpha("#ffffff", 0.35), -38, -9, 94, 5, 3);
    context.restore();
    disc(context, terrain.gold, x, y - 16, 9);
};

const drawSky = (context: Paint, hour: number, now: number) => {
    const isToy = drawNight(context, hour, now);
    if (!isToy) drawLayer(context, "numberRush", `sky ${hour}`, (layer) => paintSky(layer, hour), 1.35);
    const random = seeded(8);
    dots(context, alpha("#ffffff", 0.34), Array.from({ length: isToy ? 28 : 46 }, (_, star) => [random() * boardWidth, 60 + random() * (isToy ? 600 : 800), (1.6 + random() * 1.2) * Math.max(0, Math.sin(now / 800 + star * 1.7))] as const));
    const flight = (now % 9000) / 900;
    if (flight < 1) {
        const from = seeded(Math.floor(now / 9000));
        const [x, y] = [300 + from() * 1100, 130 + from() * 200];
        const strength = Math.sin(flight * Math.PI);
        const [headX, headY] = [x + flight * 420, y + flight * 150];
        beam(context, "#ffffff", 1.6 * strength, [headX, headY], [headX - 190, headY - 68], 5, 1);
        dots(context, alpha("#ffffff", 0.9 * strength), [[headX, headY, 3.2]]);
        const base = context.globalAlpha;
        context.globalAlpha = base * strength;
        drawGlow(context, headX, headY, 20, "#dfe6ff");
        context.globalAlpha = base;
    }
    if (isToy) return;
    const { x, y, reach } = dome;
    context.save();
    context.translate(x + 24, y - 34);
    context.rotate(-1.16 + 0.05 * Math.sin(now / 3100));
    block(context, terrain.slate, 0, -11, 104, 22, 8);
    block(context, terrain.capShade, 92, -15, 26, 30, 8);
    block(context, terrain.gold, 84, -13, 8, 26, 3);
    context.restore();
    drawOwl(context, x - 44, y - reach * 0.86, now);
    drawScope(context, now);
};

const starTone = "#6a96de";
const moonTone = "#f3e6c8";

const drawDice = (context: Paint, value: number) => {
    const dice = value > 6 ? [6, value - 6] : [value];
    dice.forEach((eyes, die) => {
        const x = (die - (dice.length - 1) / 2) * 40;
        block(context, terrain.sail, x - 18, -18, 36, 36, 9);
        for (const [across, down] of pips[eyes]) disc(context, colours.chrome, x + across * 10, down * 10, 4);
    });
};

const drawClock = (context: Paint, hour: number) => {
    disc(context, terrain.sail, 0, 0, 35);
    for (let mark = 0; mark < 12; mark++) disc(context, terrain.crag, Math.sin((mark * Math.PI) / 6) * 30, -Math.cos((mark * Math.PI) / 6) * 30, mark % 3 ? 1.4 : 2.6);
    line(context, terrain.crag, 3, [[0, 0], [0, -25]]);
    line(context, colours.chrome, 7, [[0, 0], [Math.sin((hour * Math.PI) / 6) * 17, -Math.cos((hour * Math.PI) / 6) * 17]]);
};

const drawFigure = (context: Paint, field: Field, spots: readonly Point[], hits: number, colour: string, formed: number, now: number) => {
    const { path, lines, dots, close } = figures[field.figure];
    const base = context.globalAlpha;
    if (formed > 0) {
        const detail = ease(formed * 2 - 1);
        const placed = (spot: Spot): Spot => {
            const [across, down] = pointOf(field, spot, form.unit);
            return [form.x + across, form.y + down];
        };
        context.globalAlpha = base * detail * 0.34;
        shape(context, colour, path.slice(close).map(placed), 20);
        context.globalAlpha = base * detail;
        for (const stroke of lines) for (let place = 1; place < stroke.length; place++) thread(context, moonTone, strokes.ring, alphas.others, placed(stroke[place - 1]), placed(stroke[place]));
        for (const [across, down, size] of dots) {
            const [x, y] = placed([across, down]);
            if (!drawMoon(context, moonTone, x, y, size * form.unit)) disc(context, moonTone, x, y, size * form.unit);
        }
        context.globalAlpha = base;
    }
    const count = path.length;
    for (let place = 1; place < count + 1; place++) {
        const mine = place < hits || (place === count && hits === count);
        if (!mine && !formed) continue;
        const [from, to] = [spots[place - 1], spots[place === count ? close : place]];
        const strength = place === count ? formed : mine ? 1 : formed * alphas.soft;
        const glow = mine && formed ? 0.8 + 0.2 * Math.sin(now / 160 - place * 0.6) : 1;
        thread(context, mine ? colour : colours.textSoft, strokes.ring, strength * glow, [from.x, from.y], [to.x, to.y]);
    }
};

const drawStars = (context: Paint, field: Field, run: Run, slot: number, page: DrawPage, endedAt: number | null, hovered: number) => {
    const count = countOf(field);
    const { way, face } = kinds[field.kind];
    const finished = run.hits === count;
    const since = finished ? run.at : (endedAt ?? Infinity);
    const now = Math.min(page.now, since);
    const formed = ease((page.now - since) / formFor);
    const base = context.globalAlpha;
    const { colour } = lookOf(slot);
    const grown = ease((page.now - run.at) / fadeFor);
    const spots = field.stars.map((_, star) => {
        const { x, y } = starAt(field, star, now);
        if (!formed || star >= count) return { x, y };
        const [across, down] = pointOf(field, figures[field.figure].path[star], form.unit);
        return { x: x + (form.x + across - x) * formed, y: y + (form.y + down - y) * formed };
    });
    const joined = run.hits > 1 && !finished ? spots.map((spot, star) => (star === run.hits - 1 ? { x: spots[star - 1].x + (spot.x - spots[star - 1].x) * grown, y: spots[star - 1].y + (spot.y - spots[star - 1].y) * grown } : spot)) : spots;
    drawFigure(context, field, joined, run.hits, colour, formed, page.now);
    const [dark, bright] = [domed(context, starTone, 0, 0, 52), domed(context, colour, 0, 0, 52)];
    const left = run.until - page.now;
    for (const [star, { x, y }] of spots.entries()) {
        const [, , size, tilt] = field.stars[star];
        const lit = star < run.hits;
        const gone = star < count ? 1 : 1 - formed;
        if (gone <= 0) continue;
        const wrong = left > 0 && run.wrong === star;
        const shown = way === "twinkle" && !lit && !formed && !wrong ? ease(0.5 + 0.9 * Math.sin(now / 560 + star * 2.4)) : 1;
        const turned = tilt + (way === "tumble" && !formed ? ((now - field.at) / 1000) * (star % 2 ? 1 : -1) * 1.1 : 0);
        const swell = (star === run.hits - 1 ? 1 + 0.3 * (1 - grown) : 1) * (star === hovered && !lit ? 1.07 : 1) * (1 + 0.02 * Math.sin(page.now / 620 + star * 2.1)) * (1 + (17 / size - 1) * formed);
        context.save();
        context.translate(x + (wrong ? Math.sin(page.now / 34) * 7 * (left / stopFor) : 0), y);
        context.globalAlpha = base * gone * (left > 0 && !wrong && !lit ? alphas.soft : 1) * (0.3 + 0.7 * shown);
        if (lit) drawGlow(context, 0, 0, size * swell * 2, colour);
        context.scale(swell, swell);
        const isToy = starToy(context, wrong ? colours.danger : lit ? colour : starTone, turned, size);
        context.rotate(turned);
        if (!isToy) {
            context.beginPath();
            trace(context, "star", 0, 2, size * 1.1);
            context.fillStyle = wrong ? colours.danger : lit ? bright : dark;
            context.fill();
        }
        if (way !== "tumble") context.rotate(-turned);
        context.globalAlpha *= (lit || (left > 0 && !wrong) ? alphas.soft : 1) * shown * (1 - formed);
        const mark = field.marks[star];
        if (face === "dice") drawDice(context, Number(mark));
        else if (face === "clock") drawClock(context, Number(mark));
        else if (mark) drawText(context, mark, 0, 4, { size: mark.length > 3 ? sizes.label : size > 48 && mark.length < 3 ? sizes.title : sizes.body, weight: 700, colour: "#ffffff", align: "center" });
        context.restore();
    }
    const last = spots[run.hits - 1];
    if (last && !finished) drawBurst(context, last.x, last.y, 110, colour, (page.now - run.at) / 650);
    if (finished) drawBurst(context, form.x, form.y, 420, colour, (page.now - run.at - formFor * 0.6) / 800, 22);
    if (formed) {
        context.globalAlpha = base * ease(formed * 2 - 1);
        drawText(context, figures[field.figure].name, boardWidth / 2, roundTop + 44, { size: sizes.heading, weight: 700, align: "center" });
    }
    context.globalAlpha = base * (1 - ease(formed * 2));
    if (formed < 0.5) drawText(context, field.sign, boardWidth / 2, roundTop + 38, { size: sizes.body, weight: 700, align: "center" });
    context.globalAlpha = base;
};

const drawSign = (context: Paint, text: string, strength: number) => {
    const base = context.globalAlpha;
    context.globalAlpha = base * strength;
    drawText(context, text, boardWidth / 2, 320, { size: sizes.huge * (0.9 + 0.1 * strength), weight: 700, align: "center" });
    context.globalAlpha = base;
};

export default {
    id: "numberRush",
    title: "Number Rush",
    rules: ["Click the stars in order", "The first three score extra"],
    blurb: "Click every star in order",
    track: "clockwork",
    mouse: "point",
    air: "fireflies",
    noticeTop: belowRound,

    start: (slots, random, goAt): NumberRushGame => ({
        skies: skiesOf(random),
        slots,
        round: 0,
        field: null,
        runs: {},
        times: {},
        endedAt: null,
        nextAt: Math.round(goAt) + signFor,
        points: zeros(slots),
        fastest: {},
    }),

    tick: (game, now, _positions, _lags, effects) => {
        const { field } = game;
        if (!field || game.endedAt !== null) {
            if (game.round < rounds && now >= game.nextAt - lead) startRound(game, effects);
            return;
        }
        const third = Object.values(game.times).sort((first, second) => first - second)[places - 1] ?? Infinity;
        const everyone = now >= field.at && game.slots.every((slot) => game.away?.has(slot) || slot in game.times);
        if (everyone || now >= Math.min(field.at + third + tailFor, field.until) + grace) settle(game, field, now, effects);
    },

    click: (game, slot, message, now, effects) => {
        const { field } = game;
        const before = game.runs[slot];
        if (!field || !before || !isClick(message) || game.endedAt !== null || !game.slots.includes(slot) || game.away?.has(slot) || slot in game.times) return;
        const seen = Math.round(now - message.lag);
        const star = hitOf(field, message, seen);
        if (star < 0 || seen < field.at || seen >= field.until) return;
        const after = pressed(field, before, star, seen);
        game.runs[slot] = after;
        if (after.until > before.until) effects.push({ kind: "sound", name: "miss", slot });
        if (after.hits === before.hits) return;
        game.points[slot] = (game.points[slot] ?? 0) + 1;
        const done = after.hits === countOf(field);
        if (done) game.times[slot] = seen - field.at;
        effects.push({ kind: "sound", name: done ? "finish" : `pad${before.hits % 6}`, slot });
    },

    view: (game) => ({
        endsAt: game.field && game.endedAt === null ? game.field.until : null,
        round: game.round,
        nextAt: game.nextAt,
        sign: game.skies[game.endedAt === null && game.round ? game.round - 1 : game.round]?.sign ?? "",
        field: game.field,
        runs: Object.fromEntries(game.slots.flatMap((slot) => (game.runs[slot] ? [[slot, game.runs[slot]]] : []))),
        times: game.times,
        endedAt: game.endedAt,
        points: game.points,
    }),

    marks: allHidden,

    control: () => pointing,

    bot: (view, { slot, now, luck }) => {
        const { field, round } = view;
        const run = view.runs[slot];
        if (!field || !run || view.endedAt !== null || now < field.at || run.hits === countOf(field)) return null;
        const key = `${round} ${run.hits} ${run.until}`;
        const look = luck(`look ${key}`);
        const wait = (run.hits ? 0 : 500) + (0.75 + 0.5 * luck("pace")) * [0.9, 1.05, 1.15][kinds[field.kind].step - 1] * (200 + 480 * look + (look > 0.86 ? 800 : 0));
        if (now < Math.max(run.at, run.until) + wait) return null;
        const slips = luck(`wrong ${key}`) < 0.05 && run.until < run.at && run.hits + 1 < field.stars.length;
        const star = run.hits + (slips ? 1 : 0);
        const spot = starAt(field, star, now + 60);
        return { x: spot.x + (luck(`off ${key}`) - 0.5) * 22, y: spot.y, click: true };
    },

    draw: (context, view, page) => {
        const { now, you, pointer } = page;
        const { field, endedAt, nextAt } = view;
        keepStars(context, [starTone, colours.danger, lookOf(you ?? 0).colour], moonTone);
        const since = view.round ? now - nextAt + signFor : fadeFor;
        const round = Math.min(rounds, Math.max(1, view.round + (endedAt !== null && since > 0 ? 1 : 0)));
        const turned = round > view.round ? ease(since / fadeFor) : 1;
        const base = context.globalAlpha;
        if (turned < 1) drawSky(context, round - 2, now);
        else if (round < rounds) layAhead(`numberRush ${round + 1}`, () => drawSky(context, round, now));
        context.globalAlpha = base * turned;
        drawSky(context, round - 1, now);
        context.globalAlpha = base;
        drawRound(context, round, rounds);
        const playing = you !== undefined && view.points[you] !== undefined;
        if (view.sign && since > 0 && now < nextAt + fadeFor) drawSign(context, view.sign, Math.min(ease(since / fadeFor), ease((nextAt + fadeFor - now) / fadeFor)));
        const fade = field ? Math.min(ease((now - field.at) / fadeFor), endedAt === null || view.round === rounds ? 1 : ease((nextAt - signFor - now) / fadeFor)) : 0;
        let left = 0;
        if (field && fade > 0) {
            const run = playing ? runOn(view, field, page) : undefined;
            const leader = Object.keys(view.runs).map(Number).reduce<number | undefined>((best, slot) => (best === undefined || view.runs[slot].hits > view.runs[best].hits ? slot : best), undefined);
            const settled = endedAt === null ? 0 : ease((now - endedAt) / fadeFor);
            left = run ? run.until - now : 0;
            context.globalAlpha = fade;
            const shown = run ?? view.runs[leader ?? -1];
            if (shown) drawStars(context, field, shown, (run ? you : leader) ?? 0, page, endedAt, run && pointer && endedAt === null && left <= 0 ? hitOf(field, pointer, now) : -1);
            context.globalAlpha = fade;
            const done = Object.keys(view.times).map(Number).sort((first, second) => view.times[first] - view.times[second]);
            context.globalAlpha = fade * (1 - settled);
            if (settled < 1) drawFinds(context, done.slice(0, places).map((slot) => ({ slot, text: durationText(view.times[slot]) })), 0, hudHeight + 22);
            context.globalAlpha = fade;
            if (endedAt !== null) {
                const rest = Object.keys(view.runs).map(Number).filter((slot) => !(slot in view.times) && view.runs[slot].hits).sort((first, second) => view.runs[second].hits - view.runs[first].hits);
                drawResultCards(
                    context,
                    [...done, ...rest].map((slot) => {
                        const extra = extraOf(view.times, slot);
                        return { slot, value: slot in view.times ? `${durationText(view.times[slot])}${extra ? ` +${extra}` : ""}` : countText(view.runs[slot].hits, "Star"), scored: extra > 0, since: endedAt };
                    }),
                    page,
                );
                context.globalAlpha = fade * settled;
                if (!done.length && !rest.length) drawNotice(context, { text: "Nobody found a star", soft: true, top: cardsTop });
            }
        }
        context.globalAlpha = base;
        if (!playing || !pointer) return;
        if (left > 0 && endedAt === null) {
            drawProgressRing(context, pointer.x, pointer.y, pointerSize + strokes.ring, 1 - left / stopFor, colours.danger);
            drawPop(context, "Wrong Star", pointer.x, pointer.y - 50, stopFor - left, colours.danger);
        }
        drawMarkers(context, [{ slot: you, ...pointer, size: pointerSize, alpha: left > 0 ? alphas.soft : 1 }]);
    },

    luckySpots: ({ skies, round, field }, now) => {
        const times = Array.from({ length: 6 }, (_, step) => now + (step * luckyFor) / 5);
        const taken = [...(field ? [field] : []), ...skies.slice(round, round + 1).map((sky) => ({ ...sky, at: now }))].flatMap((sky) => sky.stars.flatMap(([, , size], star) => times.map((at) => ({ ...starAt(sky, star, at), size }))));
        return luckyPlaces.filter((spot) => taken.every((star) => apart(star, spot) > star.size + luckyReach + ringGap * 2));
    },

    scoreOf: (view, slot) => String(view.points[slot] ?? 0),

    done: (game, now) => game.round === rounds && game.endedAt !== null && now >= game.nextAt - signFor,

    standings: (game) => game.slots.map((slot) => ({ slot, score: game.points[slot] ?? 0 })),

    resultOf: (game, slot) => countText(game.points[slot] ?? 0, "Point"),

    award: (game) => ({
        title: "Stargazer",
        lines: ["Read the sky like a book", "The stars lined up at once"],
        lowest: true,
        entries: game.slots.flatMap((slot) => {
            const fastest = game.fastest[slot];
            return fastest === undefined ? [] : [{ slot, value: fastest, text: `${durationText(fastest)} a Star` }];
        }),
    }),
} satisfies MiniGame<NumberRushGame, NumberRushView>;

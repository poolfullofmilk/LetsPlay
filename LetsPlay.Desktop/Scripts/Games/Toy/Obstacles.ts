import type { Wall } from "../Contract.ts";
import { mix } from "../Geometry.ts";
import type { Diorama } from "./Diorama.ts";
import { blend, colourOf, froth } from "./Isle.ts";
import { barrel, crate, galleon, lighthouse } from "./IsleModels.ts";
import { hutOnStilts, ringToy, whale } from "./LagoonLand.ts";
import { curve, house, lampPost, model, palm, pine, rock, tuft } from "./Models.ts";
import type { Flat, Mould, Skin, Vec } from "./Mould.ts";
import { eased, lumps, moved, placed, sized, spun } from "./Mould.ts";
import { of } from "./Outdoors.ts";
import { brass, formed, ink, iron, luck, plank, timber, whole } from "./Props.ts";
import { crab, flamingo, marker, pile, sandCastle, starfish, tallShip, weed } from "./Seaside.ts";
import { lean } from "./Stage.ts";

export interface Shoreline {
    toys: Diorama;
    beach: string;
    across: (x: number) => number;
    turned: 1 | -1;
    tone: string;
}
type Laid = Shoreline & { walls: readonly Wall[] };

export const rope: Skin = { kind: "cloth", colour: "#d8c193" };
const cream: Skin = { kind: "painted", colour: "#f4ecdf" };
const red: Skin = { kind: "painted", colour: "#d24a42" };
const moss = ["#7f9a4e", "#94ac5a", "#6c8a48"] as const;

export const perched = (variant: number): Mould =>
    model(`perched${variant % 3}`, (mould) => {
        const kind = variant % 3;
        const [body, wing, beak]: Skin[] = [{ kind: "clay", colour: "#f4f1ea" }, { kind: "clay", colour: "#a9b4bd" }, { kind: "enamel", colour: "#eda33a" }];
        for (const side of [-1, 1]) {
            mould.tube(beak, [[0, side * 2.6, 8], [0, side * 2.6, 0]], 0.9, 6);
            mould.ball(beak, 2, side * 2.8, 0.4, 3, 1.8, 0.8);
            mould.within(placed(moved(-1, side * 5.4, 14), spun(0.24, 1)), () => mould.ball(wing, -2, 0, 0, 10.4, 2.4, 5));
        }
        mould.blob(body, 0, 0, 13, 9.4, 6.4, 6.6, 0.04, kind, 1.2, 22);
        mould.tube(body, [[-7, 0, 14], [-15, 0, 15.4]], (share) => 3.4 - share * 1.8, 9);
        mould.ball(ink, -16, 0, 15.6, 3, 1.7, 1.2);
        const [headX, headY] = kind === 1 ? [3, 4] : [7, kind === 2 ? 2 : 0];
        mould.tube(body, [[5, 0, 16], [headX, headY * 0.6, 22]], 4, 10);
        mould.ball(body, headX, headY, 24.4, 5);
        mould.tube(beak, kind === 1 ? [[headX - 1, headY + 4, 24], [headX - 2, headY + 9.4, 23]] : [[headX + 4, headY, 24], [headX + 9.4, headY + 0.6, 23]], (share) => 1.8 - share, 8);
        for (const side of [-1, 1]) mould.ball(ink, kind === 1 ? headX + side * 3 : headX + 2.4, kind === 1 ? headY + 3.4 : headY + side * 3.6, 25.8, 1);
    });
export const coil = (variant: number): Mould =>
    model(`coil${variant % 2}`, (mould) => {
        for (let ring = 0; ring < 4; ring++) mould.tube(rope, Array.from({ length: 27 }, (_, step): Vec => { const turn = (step / 26) * whole; return [Math.cos(turn) * (17 - ring * 1.7 + 0.8 * Math.sin(turn * 3 + ring)), Math.sin(turn) * (17 - ring * 1.7), 2 + ring * 2.8]; }), 2.1, 8);
        mould.tube(rope, variant % 2 ? curve([16, 2, 3], [28, 8, 2], [34, 20, 1.6], 9) : curve([-15, 6, 3], [-27, 20, 2], [-10, 27, 1.6], 9), 2.1, 8);
    });
export const pot = (variant: number): Mould =>
    model(`pot${variant % 2}`, (mould) => {
        mould.box(timber, 0, 0, 0, 36, 24, 3, 1);
        for (const x of [-16, 0, 16]) mould.tube(plank, Array.from({ length: 11 }, (_, step): Vec => [x, Math.cos((step / 10) * Math.PI) * 11, 3 + Math.sin((step / 10) * Math.PI) * 17]), 1.3, 7);
        for (let line = 0; line < 7; line++) { const turn = ((line + 0.5) / 7) * Math.PI; mould.tube(rope, [[-16, Math.cos(turn) * 11, 3 + Math.sin(turn) * 17], [16, Math.cos(turn) * 11, 3 + Math.sin(turn) * 17]], 0.6, 5); }
        for (let web = 0; web < 9; web++) mould.tube(rope, Array.from({ length: 9 }, (_, step): Vec => [-14 + web * 3.5, Math.cos((step / 8) * Math.PI) * 11, 3 + Math.sin((step / 8) * Math.PI) * 17]), 0.4, 4);
        mould.ball({ kind: "enamel", colour: variant % 2 ? "#e9b13f" : "#d9503f" }, 20, 9, 5, 5.4);
    });
export const bollard = (): Mould =>
    model("bollard", (mould) => {
        mould.lathe(iron, 0, 0, 0, eased([[0, 0], [9, 0], [8, 3], [5.4, 6], [5.4, 13], [9, 16], [9, 20], [0, 22]], [0, 1, 2, 2, 2, 2, 3, 0]), 26);
        for (const z of [8, 11]) mould.lathe(rope, 0, 0, z, eased([[5, -1.4], [7.4, -1.4], [7.4, 1.4], [5, 1.4]], 1.2), 24);
    });

export const dinghy = (variant: number): Mould =>
    model(`dinghy${variant % 6}`, (mould) => {
        const [paint, trim] = [["#d24a42", "#f4ecdf"], ["#3f7cb5", "#f0c35a"], ["#e6a93c", "#f4ecdf"], ["#4b9467", "#e8d3a4"], ["#5bb0bd", "#d8524a"], ["#8f5fa3", "#f0c35a"]][variant % 6];
        const isTurned = variant % 6 === 2 || variant % 6 === 5;
        const breadth = (along: number) => 40 * (along < 0 ? 1 - 0.3 * along ** 2 : Math.sqrt(Math.max(0, 1 - along ** 2.7)));
        const [outer, inner, dark] = [paint, "#c69a66", "#8f6a45"].map(colourOf);
        const at = (along: number, girth: number, grown: number): Vec => {
            const [side, round] = [Math.sign(girth - 0.5), Math.abs(girth * 2 - 1)];
            const deep = 30 + 9 * Math.abs(along) ** 3;
            const share = Math.sin(Math.min(1, round * 1.06) * (Math.PI / 2)) ** 0.8;
            const z = deep * Math.max(0, (round - 0.42) / 0.58) ** 1.2;
            return [(along * 82 + 2 * Math.max(0, along) * round) * grown, side * Math.max(0.4, breadth(along)) * share * grown, isTurned ? 37 - z * 1.04 - (1 - round) * 1 : z];
        };
        const planked = (tone: Vec, shade: Vec, count: number) => (_: number, girth: number): Vec => { const row = Math.abs(girth * 2 - 1) * count; return blend(tone, shade, row % 1 < 0.16 ? 0.55 : 0.06 * (Math.floor(row) % 2)); };
        const hull = (tone: (along: number, girth: number) => Vec, grown: number, lift: number) => mould.within(moved(0, 0, lift), () => formed(mould, "painted", 44, 38, (along, girth) => at(along * 2 - 1, girth, grown), tone, false));
        hull(planked(outer, blend(outer, [0.1, 0.08, 0.1], 0.6), 5), 1, 0);
        const rim = (grown: number, lift: number): Vec[] => [...Array.from({ length: 27 }, (_, step): Vec => at(1 - (step / 26) * 2, 0, grown)), ...Array.from({ length: 27 }, (_, step): Vec => at(-1 + (step / 26) * 2, 1, grown))].map(([x, y, z]): Vec => [x, y, z + lift]);
        mould.tube({ kind: "painted", colour: trim }, [...rim(1, 0), rim(1, 0)[0]], 2.7, 9);
        if (isTurned) {
            mould.tube({ kind: "painted", colour: trim }, Array.from({ length: 13 }, (_, step): Vec => [(step / 6 - 1) * 80, 0, 38.4 - 3 * Math.abs(step / 6 - 1) ** 5]), 2.4, 9);
            mould.tube(rope, [[-20, -38, 6], [-18, -24, 30], [-17, 0, 41], [-18, 24, 30], [-20, 38, 6]], 1.3, 7);
            for (const [y, lift] of [[-9, 38], [10, 38]]) {
                mould.tube(plank, [[-52, y, lift], [38, y + 5, lift + 2]], 1.9, 8);
                mould.within(placed(moved(48, y + 5.4, lift + 2), spun(0.06)), () => mould.ball(plank, 0, 0, 0, 14, 5, 1.6));
            }
            return;
        }
        hull(planked(inner, dark, 5), 0.93, 1.6);
        mould.slab({ kind: "painted", colour: paint }, [[[-81, -28], [-77, -28], [-77, 28], [-81, 28]]], 6, 27, 1.4);
        for (const [x, half] of [[-52, 32], [-6, 36], [40, 28]]) mould.box({ kind: "wood", colour: "#d9b27c", along: 1 }, x, 0, 17, 15, half * 2, 4, 1.4);
        for (let rib = 0; rib < 6; rib++) { const along = rib * 0.27 - 0.74; mould.tube({ kind: "wood", colour: "#a57c55" }, Array.from({ length: 11 }, (_, step): Vec => { const [x, y, z] = at(along, 0.04 + (step / 10) * 0.92, 0.91); return [x, y, z + 2.4]; }), 1.7, 7); }
        const kind = variant % 6;
        for (const [y, tip] of kind === 4 ? [[-15, 4]] : [[-15, 4], [13, -5]]) {
            mould.tube(plank, [[-66, y, 23], [30, y + tip, 24]], 2, 8);
            mould.within(placed(moved(42, y + tip * 1.1, 24.4), spun(tip * 0.012)), () => mould.ball({ kind: "painted", colour: trim }, 0, 0, 0, 16, 5.6, 1.8));
        }
        if (kind === 0) mould.within(moved(16, 8, 8), () => { for (let ring = 0; ring < 3; ring++) mould.tube(rope, Array.from({ length: 19 }, (_, step): Vec => [Math.cos((step / 18) * whole) * (10 - ring), Math.sin((step / 18) * whole) * (9 - ring), 1 + ring * 2.4]), 1.5, 7); });
        else if (kind === 1) mould.within(placed(moved(-30, 4, 12), spun(0.3)), () => { for (let part = 0; part < 8; part++) mould.tube({ kind: "enamel", colour: part % 2 ? "#dd4b45" : "#f4ecdf" }, Array.from({ length: 5 }, (_, step): Vec => [Math.cos(((part + step / 4) / 8) * whole) * 13, Math.sin(((part + step / 4) / 8) * whole) * 13, 4]), 4.2, 10); });
        else if (kind === 3) for (const [x, y, tone] of [[14, 6, "#f0a05a"], [22, -2, "#e98f4b"], [18, 10, "#f3b070"], [10, -5, "#e98f4b"]] as const) mould.blob({ kind: "clay", colour: tone }, x, y, 10, 8, 3.6, 3, 0.1, x, 1.4, 12);
        else mould.within(moved(12, 2, 6), () => {
            mould.lathe({ kind: "metal", colour: "#aeb6bd" }, 0, 0, 0, eased([[0, 0], [7.4, 0], [9.4, 14], [8.4, 14], [7, 2], [0, 2]], 0.6), 24);
            mould.tube({ kind: "metal", colour: "#8a929a" }, Array.from({ length: 9 }, (_, step): Vec => [Math.cos((step / 8) * Math.PI) * 9, 3 * Math.sin((step / 8) * Math.PI), 13 + Math.sin((step / 8) * Math.PI) * 9]), 0.8, 5);
        });
        mould.tube(rope, [[78, 0, 34], [86, 6, 14], [80, 24, 2]], 1.3, 7);
    });

const boulder = (variant: number): Mould =>
    model(`boulder${variant % 7}`, (mould) => {
        const kind = variant % 7;
        const tones = ([["#a89e8c", "#958c7d", "#b9af9c"], ["#93948c", "#82857e", "#a6a69c"], ["#b09c84", "#9c8a74", "#c2b098"]] as const)[kind % 3];
        const lump = (x: number, y: number, z: number, wide: number, high: number, place: number) => mould.blob({ kind: "stone", colour: of(tones, place + (place > 3 ? 1 : 0)) }, x, y, z, wide, wide * 0.94, high, 0.36, kind * 5.3 + place * 1.9, 1.3, 32);
        mould.blob({ kind: "stone", colour: "#6f6c5e" }, 0, 0, 0, 60, 57, 9, 0.14, kind, 1.3, 36);
        lump((luck(kind, 1) - 0.5) * 16, (luck(kind, 2) - 0.6) * 14, 13, 45, 31 + 13 * luck(kind, 3), 0);
        for (let part = 0; part < 7; part++) {
            const [turn, reach] = [part * 0.9 + kind * 1.3, 19 + 13 * luck(kind, part + 10)];
            lump(Math.cos(turn) * (59 - reach), Math.sin(turn) * (57 - reach), 4 + 7 * luck(kind, part + 20), reach, 13 + 19 * luck(kind, part + 30), part + 1);
        }
        if (kind % 3 === 1) for (let cap = 0; cap < 4; cap++) mould.blob({ kind: "foliage", colour: of(moss, cap + kind) }, (luck(kind, cap + 40) - 0.5) * 42, (luck(kind, cap + 50) - 0.7) * 34, 39 + 5 * luck(kind, cap + 60), 13 + 7 * luck(kind, cap + 70), 9, 5, 0.5, cap + kind, 2, 18);
        for (let shell = 0; shell < 30; shell++) {
            const [turn, share] = [-0.35 + 3.7 * luck(kind, shell + 80), luck(kind + 3, shell)];
            const far = 60 - 7 * share;
            mould.lathe({ kind: "clay", colour: shell % 3 ? "#e9e2d2" : "#d3cabb" }, Math.cos(turn) * far, Math.sin(turn) * far * 0.96, 5 + 9 * share, eased([[0, 0], [2.7, 0], [1.3, 2.6], [0, 2.2]], 0.4), 9);
        }
        for (let leaf = 0; leaf < 10; leaf++) {
            const turn = -0.1 + leaf * 0.36 + 0.3 * luck(kind, leaf + 40);
            mould.blob({ kind: "foliage", colour: of(moss, leaf) }, Math.cos(turn) * 59, Math.sin(turn) * 56, 4, 8 + 6 * luck(kind, leaf + 20), 4, 6, 0.5, leaf + kind, 2.2, 14);
        }
    });

export const seal = (variant: number): Mould =>
    model(`seal${variant % 2}`, (mould) => {
        const skin: Skin = { kind: "enamel", colour: variant % 2 ? "#8a8f98" : "#7a6a5e" };
        mould.tube(skin, [[-34, 0, 6], [-20, 0, 9], [0, 0, 12], [16, 0, 15], [25, 2, 26], [29, 3, 34]], (share) => 5 + 9 * Math.sin(Math.min(1, share * 1.05) * Math.PI * 0.72) - (share > 0.8 ? (share - 0.8) * 12 : 0), 18);
        mould.ball(skin, 30, 4, 37, 8.6, 8, 7.6);
        mould.ball({ kind: "clay", colour: "#d9cbb8" }, 36, 6, 35, 5, 5, 4);
        mould.ball(ink, 40.4, 7, 36.6, 1.7);
        for (const side of [-1, 1]) {
            mould.ball(ink, 34, 4 + side * 5.6, 40, 1.6);
            mould.within(placed(moved(12, side * 10, 6), spun(side * 0.7)), () => mould.ball(skin, 0, side * 5, 0, 5, 11, 2.4));
            mould.within(placed(moved(-38, 0, 5), spun(side * 0.5 + Math.PI)), () => mould.ball(skin, 7, 0, 0, 10, 4.4, 2));
        }
    });

const boxed = (wall: Wall) => (wall.radius == null ? wall : { x: wall.x - wall.radius, y: wall.y - wall.radius, width: wall.radius * 2, height: wall.radius * 2 });

const boulders = ({ toys, walls, across, turned }: Laid): void => {
    for (const [index, { x, y, radius = 50 }] of walls.entries()) {
        const size = radius / 60;
        toys.copy(boulder(index), placed(moved(across(x), y, 0), sized(size), spun(turned * (0.4 - index * 0.13))));
        if (index % 3 === 0) toys.put(starfish(index), across(x + radius * 0.3), y + radius * 0.5, { z: 25 * size, size: 0.8, turn: index, tint: "#e07b4a", leaning: 0.4 });
        if (index === 1) toys.put(seal(1), across(x - 6), y - 2, { z: 43 * size, size: 0.98 * size, turn: turned > 0 ? 0.2 : Math.PI - 0.2 });
        if (index === 4) toys.put(perched(1), across(x), y, { z: 46 * size, size: 1.25 });
        for (let stone = 0; stone < 3; stone++) {
            const turn = index * 1.9 + stone * 1.3;
            toys.put(rock(stone + index), across(x + Math.cos(turn) * radius * 1.05), y + Math.sin(turn) * radius * 1.02, { z: -2, size: 0.32 + 0.1 * stone, turn, tint: of(["#a39b8c", "#8b887c", "#b9b09c"], stone + index) });
        }
    }
};

const pier = ({ toys, walls, across, turned }: Laid): void => {
    const { loose } = toys;
    const [top, shift] = [15, 11];
    for (const [index, wall] of walls.entries()) {
        const { x, y, width, height } = boxed(wall);
        const middle = y + height / 2 + shift;
        const isTorn = (along: number) => (index ? along - x < 70 : x + width - along < 70);
        for (let place = 0; place * 16.6 < width - 4; place++) {
            const at = x + 9 + place * 16.6;
            const torn = isTorn(at);
            const [cut, side] = torn ? [luck(place, 3) * 30, luck(place, 5) > 0.5 ? 1 : -1] : [2 * luck(place, 3), 1];
            if (torn && luck(place, 9) > 0.82) continue;
            loose.within(placed(moved(across(at), middle - side * cut * 0.5, top - 4), spun(torn ? (luck(place, 11) - 0.5) * 0.16 : (luck(place, 11) - 0.5) * 0.014)), () => loose.box({ kind: "wood", colour: of(["#c9a878", "#b8956a", "#d3b385", "#bf9d70", "#ae8a60"], Math.floor(luck(place, 1) * 5)), along: 1 }, 0, 0, 0, 15.4, height - cut, 4.6, 1.2));
            for (const down of [-1, 1]) loose.ball(iron, across(at), middle + down * (height / 2 - 7 - cut * 0.5), top + 0.8, 1.2, 1.2, 0.7);
        }
        for (const down of [-24, 0, 24]) loose.tube(timber, [[across(x + 6), middle + down, top - 7], [across(x + width - 6), middle + down, top - 7]], 3.6, 8);
        for (let place = 0, at = x + 12; at < x + width - 4; place++, at += 74) for (const down of [-1, 1]) {
            const torn = isTorn(at);
            const high = torn ? 6 : 19;
            loose.lathe({ kind: "wood", colour: place % 2 ? "#8a6a4c" : "#7d5f44", along: 2 }, across(at), middle + down * (height / 2 - 2), -6, eased([[0, 0], [6.4, 0], [6, top + high + 4], [0, top + high + 6]], [0, 1, 2, 0]), 16);
            loose.lathe({ kind: "foliage", colour: of(moss, place) }, across(at), middle + down * (height / 2 - 2), -4, eased([[5.8, 0], [7.4, 0], [6.8, 6], [5.8, 7]], 0.8), 14);
            if (torn || at + 74 > x + width - 4 || isTorn(at + 74)) continue;
            for (const [up, sag] of [[top + 17, 6], [top + 9, 4]]) loose.tube(rope, Array.from({ length: 9 }, (_, step): Vec => [across(at + (step / 8) * 74), middle + down * (height / 2 - 2), up - Math.sin((step / 8) * Math.PI) * sag]), 1.4, 7);
        }
        for (const [far, down, turn] of index ? [[-26, 18, 0.5], [-54, 44, 1.3]] : [[22, 36, -0.4], [52, 14, 0.9]]) loose.within(placed(moved(across((index ? x : x + width) + far), y + down, 1), spun(turn)), () => loose.box({ kind: "wood", colour: "#b8956a", along: 0 }, 0, 0, -1, 38, 10, 4, 1.2));
        if (!index) {
            toys.put(lampPost(true, 46), across(x + 160), middle - height / 2 + 6, { z: top, size: 1.1 });
            toys.put(crate(), across(x + 60), middle - 12, { z: top, size: 1.5, turn: 0.2 });
            toys.put(barrel(), across(x + 88), middle - 14, { z: top, size: 1.6 });
            toys.put(coil(0), across(x + 236), middle + 4, { z: top, size: 0.9 });
            toys.put(perched(0), across(x + 12 + 74 * Math.floor((width - 100) / 74)), middle - height / 2 - 1, { z: top + 24, size: 1.15, turn: turned > 0 ? 0.2 : Math.PI });
            continue;
        }
        toys.put(perched(2), across(x + 86), middle + height / 2 - 2, { z: top + 24, size: 1.15, turn: turned > 0 ? Math.PI : 0 });
        toys.put(pavilion(), across(1800), middle + 14, { z: top - 3, size: 1.5 });
    }
};
const pavilion = (): Mould =>
    model("tidePavilion", (mould) => {
        for (let post = 0; post < 14; post++) { const turn = (post / 14) * whole; mould.lathe(timber, Math.cos(turn) * 72, Math.sin(turn) * 54, -22, eased([[0, 0], [4.4, 0], [4.4, 24], [0, 24]], 1), 10); }
        const oval = (grown: number): Flat[] => Array.from({ length: 48 }, (_, step): Flat => [Math.cos((step / 48) * whole) * (76 + grown), Math.sin((step / 48) * whole) * (58 + grown)]);
        mould.slab(plank, [oval(0)], -2, 6, 1.6);
        mould.slab({ kind: "wood", colour: "#d9bb8c" }, [oval(-5)], 2.6, 2.4, 0.8);
        const sides = 12;
        const ring = (reach: number, turn: number): Flat => [Math.cos(turn) * reach, Math.sin(turn) * reach * 0.8];
        mould.lathe({ kind: "painted", colour: "#f4ecdf" }, 0, 0, 4, eased([[0, 0], [44, 0], [44, 42], [0, 42]], 1), sides * 4);
        for (let wall = 0; wall < sides; wall++) {
            const turn = ((wall + 0.5) / sides) * whole;
            mould.within(placed(spun(turn), moved(44.4, 0, 0), spun(Math.PI / 2), spun(Math.PI / 2, 0)), () => {
                mould.slab({ kind: "painted", colour: "#3f7cb5" }, [[[-8.6, 8], [8.6, 8], [8.6, 34], [5, 38.6], [0, 40], [-5, 38.6], [-8.6, 34]]], -1.6, 2.6, 0.8);
                mould.slab({ kind: "glow", colour: "#ffe0a0", glow: 0.34 }, [[[-6.4, 11], [6.4, 11], [6.4, 33], [3.6, 36.4], [0, 37.4], [-3.6, 36.4], [-6.4, 33]]], -0.4, 2, 0.5);
                mould.box(cream, 0, 23, 1.2, 1.3, 26, 1, 0.3);
                mould.box(cream, 0, 24, 1.2, 12.6, 1.3, 1, 0.3);
            });
            const [x, y] = ring(64, (wall / sides) * whole);
            mould.tube(cream, [[x, y * 1.1, 3], [x, y * 1.1, 40]], 1.9, 8);
        }
        for (const [z, reach, high, foot] of [[40, 71, 20, 34], [70, 32, 26, 0]]) {
            formed(mould, "painted", 96, 7, (across, up) => { const turn = across * whole; const far = mix(reach, foot, up ** 0.86) * (1 + 0.02 * Math.cos(turn * 24) * (1 - up)); return [Math.cos(turn) * far, Math.sin(turn) * far * 0.88, z + high * up ** 0.9]; }, (across) => colourOf(Math.floor(across * 24) % 2 ? "#f4ecdf" : "#d8524a"));
            for (let scallop = 0; scallop < 24; scallop++) { const turn = ((scallop + 0.5) / 24) * whole; mould.ball({ kind: "painted", colour: scallop % 2 ? "#f4ecdf" : "#d8524a" }, Math.cos(turn) * reach, Math.sin(turn) * reach * 0.88, z - 1.4, reach * 0.12, reach * 0.12, 3.4); }
        }
        mould.lathe(cream, 0, 0, 58, eased([[0, 0], [29, 0], [29, 13], [0, 13]], 1), 40);
        mould.ball(brass, 0, 0, 98, 4);
        mould.tube(cream, [[0, 0, 96], [0, 0, 128]], 1.4, 7);
        mould.sheet({ kind: "cloth", colour: "#e6a93c" }, 9, 5, (across, down) => [across * 30, 2 * Math.sin(across * 6), 127 - down * 14 * (1 - across * 0.8) - across * 4]);
        for (let lamp = 0; lamp < 22; lamp++) { const turn = (lamp / 22) * whole; mould.ball({ kind: "glow", colour: of(["#ffd35a", "#ff8a6a", "#7fd0e8"], lamp), glow: 0.5 }, Math.cos(turn) * 74, Math.sin(turn) * 57, 24 - 4 * Math.abs(Math.sin(lamp * 1.57)), 2.6); }
    });

const groynes = ({ toys, walls, across, turned }: Laid): void => {
    for (const [index, wall] of walls.entries()) {
        const { x, y, width, height } = boxed(wall);
        const middle = y + height / 2 + 5;
        let [place, at] = [index * 5, x + 9];
        for (; at < x + width - 4; place++) {
            toys.put(pile(place), across(at), middle + (luck(place, 4) - 0.5) * 3, { z: -2, size: 0.8 + 0.22 * luck(place, 2), turn: place });
            if (place % 4 === 1) toys.loose.blob({ kind: "foliage", colour: of(moss, place) }, across(at), middle + 9, 3, 8, 4.4, 6, 0.5, place, 2.2, 14);
            at += 23 + 12 * luck(place, 7);
        }
        for (const [z, down] of [[11, 8], [24, 8.4]]) for (let from = x; from < x + width - 6; ) {
            const long = Math.min(120 + 120 * luck(from, z), x + width - from);
            toys.loose.tube({ kind: "wood", colour: luck(from, 3) < 0.5 ? "#8a6a4c" : "#9a7a58" }, [[across(from), middle + down, z + 2 * luck(from, 5)], [across(from + long), middle + down, z + 2 * luck(from, 6)]], 3.4, 8);
            from += long + 3;
        }
        for (let shell = 0; shell < 9; shell++) toys.loose.ball({ kind: "enamel", colour: shell % 2 ? "#4a4f63" : "#5b6076" }, across(x + 20 + luck(index, shell) * (width - 40)), middle + 11, 5 + 5 * luck(index, shell + 20), 3, 2.2, 4);
        if (index % 2) toys.put(perched(index), across(x + width * 0.4), middle - 2, { z: 33, size: 1.2, turn: turned > 0 ? 0 : Math.PI });
        const end = across(x + width - 6);
        toys.loose.tube(cream, [[end, middle, -4], [end, middle, 64]], 3, 9);
        toys.loose.lathe(index % 2 ? { kind: "painted", colour: "#4b9467" } : red, end, middle, 56, index % 2 ? eased([[0, 0], [10, 0], [0, 20]], [0, 1, 0.6]) : eased([[0, 0], [9, 0], [9, 15], [0, 15]], 1.6), 20);
        toys.put(weed(index), across(x + width * 0.7), middle + 16, { z: 0, size: 0.9, turn: 0.4 });
    }
};

const wreck = ({ toys, walls, across, turned }: Laid): void => {
    for (const [index, wall] of walls.entries()) {
        const { x, y, width, height } = boxed(wall);
        if (wall.radius == null) {
            toys.copy(brokenHull(), placed(moved(across(x + width / 2), y + height / 2 + 13, 0), sized((turned * width) / 430, (height - 26) / 120, 0.9)));
            for (const [far, down, size] of [[22, 98, 0.36], [11, 72, 0.22], [56, 108, 0.22], [15, 19, 0.26], [40, 12, 0.18], [width - 13, 106, 0.22]]) toys.copy(boulder(down), placed(moved(across(x + width - far), y + down, -3), sized(size, size * 0.86, size), spun(turned * far)));
            continue;
        }
        const size = wall.radius / 33;
        toys.copy(cargo(index), placed(moved(across(wall.x), wall.y + 0.36 * wall.radius, 0), sized(size, size * lean, size), spun(turned * (index * 0.5 - 1))));
    }
};
const brokenHull = (): Mould =>
    model("tideWreck", (mould) => {
        const breadth = (along: number) => 57 * (along < 0 ? 1 - 0.34 * along ** 4 : Math.sqrt(Math.max(0, 1 - along ** 3.2)));
        const sheer = (along: number) => 38 + 17 * Math.max(0, -along) ** 3 + 14 * Math.max(0, along) ** 3;
        const torn = (along: number, side: number) => (side > 0 ? 15 * Math.max(0, lumps(along * 5.5, 2.5, 4) + 0.2) : 11 * Math.max(0, lumps(along * 4.4, 7.5, 9) + 0.1));
        const [light, dark, weedy] = ["#a87c55", "#6d4c36", "#7c8a55"].map(colourOf);
        const skin = (side: number, grown: number, tones: readonly [Vec, Vec]) => formed(mould, "wood", 90, 16, (along, up) => {
            const at = along * 2 - 1;
            const high = sheer(at) - torn(at, side);
            return [at * 212 * (0.985 + 0.015 * up), side * Math.max(0.6, breadth(at)) * (0.96 + 0.07 * up) * grown, up * high - 3];
        }, (along, up) => {
            const row = up * sheer(along * 2 - 1) / 8.6;
            const plankTone = blend(tones[0], tones[1], row % 1 < 0.14 ? 0.8 : 0.34 * luck(Math.floor(row) + 1, Math.floor(along * 7 + Math.floor(row) * 0.5)));
            return up < 0.24 ? blend(plankTone, weedy, 0.6 * (1 - up / 0.24)) : plankTone;
        }, false);
        for (const side of [-1, 1]) {
            skin(side, 1, [light, dark]);
            skin(side, 0.94, [blend(light, dark, 0.5), dark]);
            mould.tube({ kind: "wood", colour: "#c29a6c" }, Array.from({ length: 60 }, (_, step): Vec => { const at = step / 29.5 - 1; return [at * 212, side * Math.max(0.6, breadth(at)) * 1.03, sheer(at) - torn(at, side) - 2]; }), 3.4, 8);
        }
        const floor = (grown: number): Flat[] => { const line = Array.from({ length: 29 }, (_, step): Flat => { const at = step / 14 - 1; return [at * 206, breadth(at) * grown]; }); return [...line, ...line.toReversed().map(([x, y]): Flat => [x, -y])]; };
        mould.slab({ kind: "clay", colour: "#4b3a30" }, [floor(0.93)], -2, 4, 0.6);
        mould.blob({ kind: "sand", colour: "#c3bdb0" }, 36, 8, 0, 92, 34, 11, 0.24, 6, 1.7, 40);
        for (let board = 0; board < 9; board++) for (const [from, to] of [[-194, -48], [92, 178]]) {
            const y = (board - 4) * 11.6;
            const room = Math.min(breadth(from / 212), breadth(to / 212)) * 0.9;
            if (Math.abs(y) > room || luck(board, from) > 0.86) continue;
            const [cutFrom, cutTo] = [from + 26 * luck(board, 3) * (from > 0 ? 1 : 0), to - 40 * luck(board, 4)];
            mould.box({ kind: "wood", colour: of(["#b98f66", "#a67d57", "#c7a075"], board) }, (cutFrom + cutTo) / 2, y, 15, cutTo - cutFrom, 10.8, 4, 1);
        }
        for (let rib = 0; rib < 12; rib++) {
            const at = -0.8 + rib * 0.145;
            const isBare = at > -0.26 && at < 0.42;
            const ends = [0.42 + (isBare ? 0.24 * luck(rib, 5) : 0), 0.42 + (isBare ? 0.24 * luck(rib, 6) : 0)];
            mould.tube({ kind: "wood", colour: rib % 2 ? "#8a6244" : "#7a563c" }, Array.from({ length: 15 }, (_, step): Vec => { const bend = mix(-ends[0], ends[1], step / 14) * Math.PI; return [at * 212, Math.sin(bend) * breadth(at) * 0.95, 46 - Math.cos(bend) * 44]; }), 4.4, 9);
        }
        mould.tube({ kind: "wood", colour: "#8a6244" }, [[-200, 0, 4], [0, 0, 3], [196, 0, 6], [214, 0, 30]], 5.4, 9);
        const cabinX = -150;
        mould.box({ kind: "wood", colour: "#94694a" }, cabinX - 14, 0, 16, 74, 82, 38, 3);
        mould.box({ kind: "wood", colour: "#c29a6c" }, cabinX - 14, 0, 53, 80, 88, 5, 1.6);
        for (let board = 0; board < 7; board++) mould.box({ kind: "wood", colour: board % 2 ? "#b98f66" : "#a67d57" }, cabinX - 14, (board - 3) * 12, 57, 76 - 12 * luck(board, 8), 11, 2.6, 0.8);
        for (const x of [-25, -5, 15]) mould.within(placed(moved(cabinX - 6 + x, 40.4, 26), spun(-Math.PI / 2, 0)), () => {
            mould.slab({ kind: "painted", colour: "#d9b25a" }, [[[-8, 0], [8, 0], [8, -12], [5, -17], [0, -19], [-5, -17], [-8, -12]]], -1, 3, 0.8);
            mould.slab({ kind: "glass", colour: "#3f5561" }, [[[-5.4, -2], [5.4, -2], [5.4, -12], [3, -15], [0, -16], [-3, -15], [-5.4, -12]]], 1, 1.8, 0.4);
        });
        for (const side of [-1, 1]) mould.tube(plank, [[cabinX - 50, side * 42, 58], [cabinX - 50, side * 42, 70], [cabinX + 22, side * 42, 70], [cabinX + 22, side * 42, 58]], 1.9, 7);
        mould.lathe(iron, cabinX - 48, 0, 60, eased([[0, 0], [4, 0], [4, 12], [0, 18]], [0, 1, 1, 0]), 14);
        mould.lathe({ kind: "glow", colour: "#ffcf72", glow: 0.6 }, cabinX - 48, 0, 72, eased([[0, 0], [5.4, 0], [5.4, 9], [0, 12]], 1), 14);
        mould.lathe({ kind: "wood", colour: "#7a563c", along: 2 }, -34, 0, 6, eased([[0, 0], [11, 0], [10, 30], [7, 41], [0, 35]], [0, 1, 1, 1, 0]), 20);
        mould.tube({ kind: "wood", colour: "#8a6244", along: 0 }, [[-22, -14, 30], [70, -24, 45], [176, -10, 58]], (share) => 8.4 - share * 3.4, 14);
        mould.tube({ kind: "wood", colour: "#94694a" }, [[96, -58, 47], [100, 0, 57], [104, 46, 43]], 4, 9);
        mould.sheet({ kind: "cloth", colour: "#e4dccb" }, 18, 22, (across, down) => {
            const y = -52 + down * 104 * (1 - 0.13 * Math.sin(across * 9 + 1));
            const over = Math.max(0, Math.abs(y) - 50);
            return [96 + (across - 0.5) * 76 * (1 - 0.24 * down) + 5 * Math.sin(down * 7), Math.sign(y) * Math.min(56, Math.abs(y)), 47 + 6 * Math.sin(across * Math.PI) - 4 * Math.sin(across * 11 + down * 5) - over * 3 - 9 * Math.abs(down - 0.5)];
        });
        for (const [across, y] of [[72, 30], [118, -22]]) mould.box({ kind: "cloth", colour: "#c9604a" }, across, y, 50, 17, 14, 3, 1);
        mould.within(placed(moved(212, 0, 44), spun(-0.5, 1)), () => {
            mould.tube({ kind: "wood", colour: "#94694a" }, [[-24, 0, 0], [2, 0, 0]], (share) => 5 - share * 2, 10);
            mould.ball({ kind: "painted", colour: "#d9b25a" }, 1, 0, 4, 6, 5, 7);
        });
        for (let shell = 0; shell < 60; shell++) {
            const [at, side] = [luck(shell, 11) * 1.9 - 0.95, shell % 3 ? 1 : -1];
            mould.ball({ kind: "clay", colour: shell % 4 ? "#e2dac8" : "#c9c0ae" }, at * 212, side * breadth(at) * 1.02, 3 + 11 * luck(shell, 13), 2, 1.6, 2);
        }
        for (let leaf = 0; leaf < 17; leaf++) {
            const at = leaf * 0.112 - 0.92;
            mould.blob({ kind: "foliage", colour: of(moss, leaf) }, at * 212, breadth(at) * 1.01, 3 + 4 * luck(leaf, 2), 9 + 8 * luck(leaf, 4), 3.4, 6, 0.5, leaf, 2.2, 14);
        }
    });
export const cargo = (variant: number): Mould =>
    model(`tideCargo${variant % 5}`, (mould) => {
        const kind = variant % 5;
        const cask = (x: number, y: number, reach: number, high: number, tone: string) => {
            mould.lathe({ kind: "wood", colour: tone, along: 2 }, x, y, -2, eased([[0, 0], [reach * 0.82, 0], [reach, high * 0.5], [reach * 0.82, high], [0, high - 1]], [0, 1, 12, 1, 0], 5), 26);
            for (const z of [high * 0.16, high * 0.72]) mould.lathe(iron, x, y, z, eased([[reach * 0.84, 0], [reach * 0.98, 0], [reach * 0.98, 3.4], [reach * 0.84, 3.4]], 0.8), 26);
            mould.ball(ink, x + reach * 0.3, y, high - 2.4, 2, 2, 0.8);
        };
        const box = (x: number, y: number, z: number, wide: number, high: number) => {
            mould.box({ kind: "wood", colour: "#a67d57" }, x, y, z, wide - 3, wide - 3, high - 1, 1.6);
            for (const side of [-1, 1]) for (const up of [0.02, 0.42, 0.78]) mould.box({ kind: "wood", colour: up === 0.42 ? "#b98f66" : "#c7a075" }, x, y + (side * wide) / 2 - side * 1.5, z + up * high, wide, 3, high * 0.2, 0.9);
            for (const side of [-1, 1]) for (const across of [-1, 1]) mould.box({ kind: "wood", colour: "#94694a" }, x + across * (wide / 2 - 4), y + side * (wide / 2 - 0.6), z, 7, 3, high, 0.9);
            for (let board = 0; board < 5; board++) mould.box({ kind: "wood", colour: of(["#c7a075", "#b98f66", "#d0ad84"], board) }, x + (board - 2) * (wide / 5), y, z + high - 3, wide / 5 - 1, wide, 4, 1);
            for (const down of [-0.34, 0.34]) mould.box({ kind: "wood", colour: "#94694a" }, x, y + down * wide, z + high, wide, 5, 2.4, 0.8);
        };
        if (kind === 1) for (const [x, y, tone] of [[-15, -9, "#a8703f"], [15, -8, "#94653d"], [0, 15, "#b57d4a"]] as const) cask(x, y, 16.4, 38, tone);
        else if (kind === 2) {
            box(0, 0, -2, 50, 36);
            mould.tube(rope, [[-27, 0, 0], [-26, 0, 35], [0, 0, 39], [26, 0, 35], [27, 0, 0]], 2, 8);
        } else if (kind === 3) {
            box(-8, -9, -2, 38, 28);
            cask(17, 13, 14, 32, "#a8703f");
            for (let lump = 0; lump < 7; lump++) mould.ball({ kind: "enamel", colour: lump % 2 ? "#ef9a3a" : "#e5872b" }, -14 + luck(lump, 1) * 22, 18 + luck(lump, 2) * 9, 3 + 3 * luck(lump, 3), 5);
        } else if (kind === 4) {
            for (const side of [-1, 1]) for (const x of [-15, 13]) mould.within(placed(moved(x, side * 15, 9), spun(Math.PI / 2, 0)), () => mould.lathe(timber, 0, 0, -3, eased([[0, 0], [10, 0], [10, 6], [0, 6]], 1), 20));
            mould.box({ kind: "wood", colour: "#a8703f" }, -2, 0, 9, 46, 22, 9, 2);
            mould.within(placed(moved(-24, 0, 24), spun(Math.PI / 2 - 0.1, 1)), () => mould.lathe({ kind: "metal", colour: "#545b66" }, 0, 0, 0, eased([[0, -6], [4, -5], [11, 0], [10, 20], [8, 44], [10, 48], [10, 52], [5, 52], [5, 44], [0, 44]], [0, 1, 2, 1, 1, 1, 1, 0.6, 0, 0]), 24));
            for (const [x, y] of [[12, 24], [22, 20], [17, 15]]) mould.ball(ink, x, y, 5, 5.4);
        } else {
            mould.within(spun(0.3), () => box(0, 0, -2, 46, 30));
            for (let ring = 0; ring < 3; ring++) mould.tube(rope, Array.from({ length: 21 }, (_, step): Vec => [Math.cos((step / 20) * whole) * (15 - ring), Math.sin((step / 20) * whole) * (15 - ring), 31 + ring * 3]), 2.2, 8);
        }
        mould.blob({ kind: "sand", colour: "#b9b4aa" }, 2, 18, -4, 34, 18, 7, 0.24, kind, 1.7, 24);
    });

const mole = ({ toys, walls, across, turned }: Laid): void => {
    const { loose } = toys;
    const [top, shift] = [24, 18];
    const slates = ["#a9a496", "#989486", "#b9b4a4", "#8d8b80", "#aaa090"] as const;
    for (const [index, wall] of walls.entries()) {
        const { x, y, width, height } = boxed(wall);
        const [middleX, middleY] = [across(x + width / 2), y + height / 2 + shift];
        loose.box({ kind: "stone", colour: "#77766c" }, middleX, middleY, -8, width - 3, height - 3, top + 4, 5);
        const [columns, rows] = [Math.max(2, Math.round(width / 30)), Math.max(2, Math.round(height / 31))];
        for (let row = 0; row < rows; row++) for (let column = 0, from = 0; column < columns; column++) {
            const even = width / columns;
            const to = column === columns - 1 ? width : from + even * (0.8 + 0.4 * luck(row + index * 9, column));
            loose.box({ kind: "stone", colour: of(slates, Math.floor(luck(row * 3 + index, column + 5) * 5)) }, across(x + (from + to) / 2), y + shift + ((row + 0.5) * height) / rows, top - 6, to - from - 2, height / rows - 2, 6 + 1.6 * luck(row, column + index), 2.4);
            from = to;
        }
        for (const [tier, z] of [-6, 6].entries()) for (let at = x + 2; at < x + width - 6; ) {
            const long = Math.min(26 + 16 * luck(at, tier), x + width - 2 - at);
            loose.box({ kind: "stone", colour: of(["#8d8b80", "#7f7e73", "#9a9789"], Math.floor(luck(at, 9) * 3)) }, across(at + long / 2), y + height + shift - 2, z, long - 2, 7, 12.6, 2.4);
            at += long;
        }
        for (let tuftAt = 0; tuftAt < width / 11; tuftAt++) loose.blob({ kind: "foliage", colour: of(moss, tuftAt) }, across(x + 6 + luck(index, tuftAt) * (width - 12)), y + height + shift + 1, 1, 7 + 6 * luck(index, tuftAt + 9), 4, 6 + 4 * luck(index, tuftAt + 19), 0.5, tuftAt, 2.2, 14);
        const isTall = height > width;
        const end = isTall && y < 200 ? y + height - 26 : y + 26;
        if (isTall) {
            toys.put(tower(index), across(x + width / 2), end + shift, { z: top, size: 1.02 });
            toys.put(bollard(), across(x + 16), (index ? end + 74 : end - 66) + shift, { z: top, size: 0.95 });
            toys.put(coil(index), across(x + 34), (index ? end + 130 : end - 124) + shift, { z: top, size: 0.8 });
            toys.put(pot(index), across(x + 28), (index ? end + 186 : end - 170) + shift, { z: top, size: 0.9, turn: 0.2 });
        } else {
            toys.put(pot(index), across(x + 28), y + 24 + shift, { z: top, size: 0.95, turn: turned * 0.16 });
            toys.put(pot(index + 1), across(x + 34), y + 20 + shift, { z: top + 19, size: 0.86, turn: turned * -0.2 });
            toys.put(bollard(), across(x + width - 24), y + 34 + shift, { z: top, size: 0.95 });
            if (index === 3) toys.put(perched(0), across(x + width - 62), y + 24 + shift, { z: top, size: 1.25, turn: turned > 0 ? 0 : Math.PI });
        }
    }
};
const tower = (variant: number): Mould =>
    model(`tideTower${variant % 2}`, (mould) => {
        const paint: Skin = { kind: "painted", colour: variant % 2 ? "#4b9467" : "#d24a42" };
        mould.lathe(paint, 0, 0, 0, eased([[0, 0], [17, 0], [13, 9], [10, 46], [0, 46]], [0, 1.6, 6, 1, 0]), 32);
        mould.lathe(cream, 0, 0, 20, eased([[10, 0], [13, 0], [12, 10], [10, 10]], 0.8), 32);
        mould.lathe({ kind: "painted", colour: "#3d4654" }, 0, 0, 45, eased([[0, 0], [13, 0], [13, 3], [0, 3]], 0.8), 28);
        mould.lathe({ kind: "glow", colour: variant % 2 ? "#a8f0b8" : "#ffd0a0", glow: 0.7 }, 0, 0, 48, eased([[0, 0], [8.4, 0], [8.4, 17], [0, 17]], 1), 24);
        for (const turn of [0.35, 1.57, 2.8, 4.7]) mould.tube({ kind: "painted", colour: "#3d4654" }, [[Math.cos(turn) * 9, Math.sin(turn) * 9, 48], [Math.cos(turn) * 9, Math.sin(turn) * 9, 65]], 0.8, 5);
        mould.lathe(paint, 0, 0, 64, eased([[0, 0], [11, 0], [8, 5], [0, 9]], [0, 1, 3, 0]), 26);
        mould.ball(brass, 0, 0, 74, 2);
    });

const castles = ({ toys, walls, across, turned, tone }: Laid): void => {
    for (const [index, wall] of walls.entries()) {
        const size = (wall.radius ?? 60) / 65;
        toys.copy(sandCastle(index), placed(moved(across(wall.x), wall.y, 0), sized(size, size, size * lean * 1.1), spun(turned * [0.1, -0.16, 0.05, 0.2, -0.08][index % 5])), tone, ["#d8524a", "#3f7cb5", "#5a9c68", "#d8809f", "#e6a93c"][index % 5], index * 3.7);
    }
};

const boats = ({ toys, walls, across, turned }: Laid): void => {
    for (let index = 0; index + 1 < walls.length; index += 2) {
        const [one, other] = [walls[index], walls[index + 1]];
        const [x, y, turn] = [(one.x + other.x) / 2, (one.y + other.y) / 2, Math.atan2(other.y - one.y, other.x - one.x)];
        const place = index / 2;
        const ahead = place % 2 ? Math.PI : 0;
        toys.copy(dinghy(place), placed(moved(across(x), y + 12, 0), sized(1, 1, 0.92), spun(turned * turn + ahead)));
    }
};
const rockPools = ({ toys, walls, across, turned }: Laid): void => {
    const { loose } = toys;
    for (const [index, { x: wallX, y, radius = 70 }] of walls.entries()) {
        const x = across(wallX);
        const film = (colour: string): Skin => ({ kind: "sea", colour });
        toys.swell(x, y, radius, radius, [[0, 0.7, film("#238794")], [0.36, 0.7, film("#35a0a8")], [0.62, 0.7, film("#5fc2ba")], [0.8, 0.7, film("#a8dec8")], [0.86, 0.7, film("#d8efd8")], [0.94, -9, film("#d8efd8")]], 0.03);
        for (let ring = 0; ring < 2; ring++) for (let turn = ring * 0.2, place = 0; turn < whole + ring * 0.2 - 0.1; place++) {
            const wide = radius * (ring ? 0.1 : 0.15) * (0.8 + 0.6 * luck(index * 3 + ring, place));
            const step = (wide * 1.8) / (radius * 0.86);
            const far = ring ? radius * 0.7 : radius - wide * 0.86;
            if (!ring || luck(index + 7, place) > 0.62) loose.within(placed(moved(x + Math.cos(turn + step / 2) * far, y + Math.sin(turn + step / 2) * far, 0), spun(turn + 1.5)), () => {
                const tall = wide * (0.7 + 0.5 * luck(index, place + 30));
                loose.blob({ kind: "stone", colour: of(["#a79c8c", "#948c80", "#b9ac98", "#8a867c"], place + index) }, 0, 0, tall * 0.3, wide * 1.06, wide * 0.84, tall, 0.34, place + index * 7, 1.4, 20);
                if (place % 4 === 1) loose.blob({ kind: "foliage", colour: of(moss, place) }, wide * 0.3, 0, tall * 1.02, wide * 0.6, wide * 0.44, 3.4, 0.5, place, 2.2, 14);
                if (place % 5 === 2) for (let shell = 0; shell < 4; shell++) loose.ball({ kind: "enamel", colour: shell % 2 ? "#4a4f63" : "#5f6580" }, (shell - 1.5) * 5, -wide * 0.6, tall * 0.8, 2.6, 4, 2.4);
            });
            turn += step;
        }
        const at = (turn: number, share: number): Flat => [x + Math.cos(turn) * radius * share, y + Math.sin(turn) * radius * share];
        for (const [place, [turn, share, tone]] of ([[2.2, 0.52, "#e883a4"], [0.6, 0.56, "#a9cf62"], [4.4, 0.5, "#f0a05a"], [3.3, 0.6, "#b98ad8"]] as const).slice(index % 2, 3 + (index % 2)).entries()) {
            const [spotX, spotY] = at(turn + index * 1.4, share);
            const reach = radius * 0.075;
            loose.lathe({ kind: "clay", colour: tone }, spotX, spotY, 0, eased([[0, 0], [reach, 0], [reach * 0.8, reach], [0, reach * 1.1]], 1), 16);
            for (let arm = 0; arm < 13; arm++) loose.tube({ kind: "clay", colour: tone }, [[spotX, spotY, reach * 0.8], [spotX + Math.cos(arm * 0.483) * reach * 1.3, spotY + Math.sin(arm * 0.483) * reach * 1.1, reach * 1.3], [spotX + Math.cos(arm * 0.483 + 0.2) * reach * 2, spotY + Math.sin(arm * 0.483 + 0.2) * reach * 1.7, reach * 0.8 + (place % 2) * 2]], (along) => 2.3 - along, 6);
        }
        toys.put(starfish(index), ...at(5.4 + index, 0.36), { z: 0.8, size: radius / 74, turn: index * 1.3, tint: of(["#e07b4a", "#d8506f", "#e6a93c"], index) });
        for (let fish = 0; fish < 3; fish++) {
            const [fishX, fishY] = at(1.4 + index + fish * 0.5, 0.16 + 0.1 * fish);
            loose.within(placed(moved(fishX, fishY, 1.4), spun(0.5 + index + fish * 0.3)), () => {
                loose.ball({ kind: "enamel", colour: index % 2 ? "#f7c948" : "#f08a3c" }, 0, 0, 0, 6.4, 3, 1.4);
                loose.ball({ kind: "enamel", colour: index % 2 ? "#f7c948" : "#f08a3c" }, -7, 0, 0, 2.6, 3.4, 1);
            });
        }
        if (index % 3 === 0) toys.put(crab(), ...at(4.9, 0.88), { z: 14, size: radius / 90, turn: turned * 0.2 });
        if (index % 3 === 2) toys.put(perched(1), ...at(5.6, 0.86), { z: 15, size: 1.1 });
        for (const turn of [0.9, 3.8]) toys.put(weed(index + Math.floor(turn)), ...at(turn + index, 0.62), { z: 1, size: radius / 120, turn });
    }
};

const washed = ({ loose }: Diorama, edge: (turn: number, grown: number) => Flat, seed: number): void => {
    froth(loose, Array.from({ length: 72 }, (_, step) => edge((step / 72) * whole, 1 + 5 * lumps(Math.cos((step / 72) * whole) * 2.6, Math.sin((step / 72) * whole) * 2.6, seed))), 0, 2.4, (_share, x, y) => 3 + 9 * Math.max(0, lumps(x / 15, y / 13, seed) + 0.28), true);
    for (let arc = 0; arc < 4; arc++) froth(loose, Array.from({ length: 13 }, (_, step) => edge(seed + arc * 1.7 + step * (0.05 + 0.03 * luck(seed, arc)), 13 + 5 * luck(seed, arc + 4))), 0, 1, (share) => 0.3 + 2.8 * Math.sin(share * Math.PI));
};
const around = (x: number, y: number, wide: number, deep: number, square = 2) => (turn: number, grown: number): Flat => {
    const far = 1 / (Math.abs(Math.cos(turn)) ** square + Math.abs(Math.sin(turn)) ** square) ** (1 / square);
    return [x + Math.cos(turn) * far * (wide + grown), y + Math.sin(turn) * far * (deep + grown * 0.8)];
};
const reefRock = (toys: Diorama, x: number, y: number, size: number, place: number): void => {
    toys.put(boulder(place), x, y, { z: -8, size, turn: place });
    washed(toys, around(x, y, 57 * size, 46 * size), place + 6);
};
const skerry = ({ toys }: Shoreline, x: number, y: number, wide: number, deep: number, tops: readonly (readonly [number, number, Skin])[], seed: number): void => {
    toys.swell(x, y, wide, deep, tops, 0.13);
    washed(toys, (turn, grown) => { const uneven = 1 + 0.13 * (Math.sin(2 * turn + x) + 0.6 * Math.sin(3 * turn + y)); return [x + Math.cos(turn) * (wide * uneven + grown - 6), y + Math.sin(turn) * (deep * uneven + (grown - 6) * 0.8)]; }, seed);
};
const sandy = (colour: string): Skin => ({ kind: "sand", colour });
const green = (colour: string): Skin => ({ kind: "grass", colour });

export const facing = ({ toys, across, turned }: Shoreline, mould: Mould, x: number, y: number, z: number, size: number): void => toys.copy(mould, placed(moved(across(x), y, z), sized(turned * size, Math.abs(size) * lean, Math.abs(size) * lean)));
const lightOn = (line: Shoreline, mould: Mould, size: number): void => {
    const { toys, across, turned } = line;
    const y = 236 + 0.75 * 101 * size;
    washed(toys, around(across(1796), y + 18, 116, 58), 9);
    skerry(line, across(1796), y + 14, 100, 46, [[0, 12, green("#93ad62")], [0.5, 11, green("#a3b86c")], [0.7, 6, sandy("#dcc79c")], [1, -9, sandy("#cbb48a")]], 4);
    for (let stone = 0; stone < 12; stone++) toys.put(rock(stone), across(1796 + Math.cos(stone * 0.524) * 94), y + 16 + Math.sin(stone * 0.524) * 42, { z: -4, size: 0.7 + 0.5 * luck(stone, 3), turn: stone, tint: of(["#9b958c", "#86827c", "#aea698"], stone) });
    for (let blades = 0; blades < 12; blades++) toys.put(tuft(), across(1790 + Math.cos(blades * 2.4) * 58), y + 18 + Math.sin(blades * 2.4) * 22, { z: 9, size: 1.1 + 0.6 * luck(blades, 5), tint: of(moss, blades) });
    facing(line, mould, 1806, y, 6, size);
    toys.put(perched(0), across(1868), y + 26, { z: 10, size: 1.1, turn: turned > 0 ? Math.PI : 0 });
};
const oldLight = (): Mould =>
    model("tideOldLight", (mould) => {
        const reachAt = (up: number) => 15.4 - 5 * Math.min(1, up / 70) ** 0.7;
        const [white, blue] = ["#f4ecdf", "#3f6fa3"].map(colourOf);
        formed(mould, "painted", 60, 46, (across, up) => { const [turn, z] = [across * whole, up * 88]; return [Math.cos(turn) * reachAt(z), Math.sin(turn) * reachAt(z), z]; }, (across, up) => ((across + up * 1.9) * 2 % 1 < 0.46 ? blue : white));
        mould.lathe({ kind: "stone", colour: "#a99d8c" }, 0, 0, -4, eased([[0, 0], [21, 0], [18.4, 9], [0, 9]], 1.6), 40);
        mould.lathe({ kind: "painted", colour: "#3d4654" }, 0, 0, 87, eased([[0, 0], [9, 0], [15.6, 5], [15.6, 7.4], [0, 7.4]], [0, 1, 1, 0.8, 0]), 36);
        for (let post = 0; post < 12; post++) mould.tube(cream, [[Math.cos(post * 0.5236) * 14.4, Math.sin(post * 0.5236) * 14.4, 93], [Math.cos(post * 0.5236) * 14.4, Math.sin(post * 0.5236) * 14.4, 98]], 0.6, 5);
        mould.tube(cream, Array.from({ length: 25 }, (_, step): Vec => [Math.cos((step / 24) * whole) * 14.4, Math.sin((step / 24) * whole) * 14.4, 98]), 0.8, 5);
        mould.lathe({ kind: "glow", colour: "#ffe9a6", glow: 0.7 }, 0, 0, 94, eased([[0, 0], [8.6, 0], [8.6, 21], [0, 21]], 1), 24);
        for (const bar of [0.2, 1.05, 2.09, 2.94, 4.2, 5.2]) mould.tube({ kind: "painted", colour: "#3f6fa3" }, [[Math.cos(bar) * 8.8, Math.sin(bar) * 8.8, 94], [Math.cos(bar) * 8.8, Math.sin(bar) * 8.8, 115]], 0.6, 5);
        mould.lathe({ kind: "painted", colour: "#3f6fa3" }, 0, 0, 114, eased([[0, 0], [11.6, 0], [9.4, 4], [0, 13]], [0, 1, 3, 1]), 30);
        mould.tube(iron, [[0, 0, 126], [0, 0, 137]], 0.8, 5);
        mould.ball(brass, 0, 0, 128, 2.2);
        mould.within(moved(-29, 7, 0), () => {
            mould.box(cream, 0, 0, 0, 30, 20, 17, 1);
            for (const side of [-1, 1]) mould.within(placed(moved(0, 0, 28), spun(side * 0.76, 0)), () => mould.box({ kind: "painted", colour: "#d0574a" }, 0, side * 8, -2, 34, 18, 3, 1));
            mould.box(cream, 0, 0, 14, 28, 9, 11, 1);
            mould.box({ kind: "painted", colour: "#3f6fa3" }, -6, 10.4, 0, 8, 1.6, 13, 0.6);
            mould.box({ kind: "glow", colour: "#ffd98c", glow: 0.4 }, 7, 10.4, 5, 8, 1.6, 7, 0.6);
            mould.box({ kind: "stone", colour: "#a99d8c" }, 9, -2, 20, 6, 6, 14, 1);
        });
    });

export const archRock = (): Mould =>
    model("tideArch", (mould) => {
        const stone = (tone: string): Skin => ({ kind: "stone", colour: tone });
        const tones = ["#b8ab93", "#a59a85", "#c6baa2", "#ab9f88"] as const;
        for (let part = 0; part < 23; part++) {
            const turn = (part / 22) * Math.PI;
            const thick = 27 + 10 * Math.abs(Math.cos(turn)) ** 2 + 5 * luck(part, 3);
            mould.blob(stone(of(tones, part)), -Math.cos(turn) * 74, 3 * Math.sin(part * 1.7), Math.sin(turn) ** 0.8 * 92 - 4, thick, thick * 0.92, thick * 0.84, 0.36, part * 1.7, 1.3, 26);
        }
        for (const [x, y, reach] of [[-98, 16, 24], [104, 12, 27], [-60, 24, 19], [66, 27, 17]]) mould.blob(stone(of(tones, Math.abs(x))), x, y, 3, reach, reach * 0.8, reach * 0.8, 0.4, x, 1.3, 22);
        for (const [x, z, wide] of [[-34, 118, 31], [4, 127, 40], [42, 116, 30], [-62, 98, 18], [70, 94, 16]]) mould.blob({ kind: "grass", colour: x % 3 ? "#8fb05c" : "#a0bd68" }, x, 0, z, wide, 23, 9, 0.3, x + 90, 1.8, 26);
        for (const side of [-1, 1]) for (let leaf = 0; leaf < 6; leaf++) mould.blob({ kind: "foliage", colour: of(moss, leaf) }, side * 78 + (leaf - 2.5) * 11, 27 + 3 * luck(leaf, 3), 3, 9, 5, 8, 0.5, leaf, 2.2, 14);
    });

const farThings: { [beach: string]: (line: Laid) => void } = {
    flats: (line) => {
        lightOn(line, lighthouse(), 2.42);
        reefRock(line.toys, line.across(1746), 640, 0.5, 2);
        facing(line, seal(0), 1744, 634, 14, -0.9);
    },
    boulders: (line) => {
        const { toys, across, turned } = line;
        toys.put(archRock(), across(1800), 414, { z: -6, size: 1.02 });
        for (const [place, [x, down, tall]] of [[1788, 0, 1.6], [1822, -6, 1.3], [1762, 4, 1.1]].entries()) toys.put(tuft(), across(x), 408 + down, { z: 105 - Math.abs(x - 1800) * 0.3, size: tall, tint: of(moss, place) });
        toys.put(perched(2), across(1836), 412, { z: 101, size: 1.15, turn: turned > 0 ? Math.PI : 0 });
        for (const [x, wide] of [[1712, 46], [1890, 50]]) washed(toys, around(across(x), 428, wide, 30), x);
        reefRock(toys, across(1852), 690, 0.98, 3);
        reefRock(toys, across(1718), 566, 0.52, 5);
        facing(line, seal(0), 1850, 684, 36, -1.1);
    },
    pier: ({ toys, across, turned }) => {
        toys.copy(marker(), placed(moved(across(1722), 214, 0), sized(1, 1, 0.84), spun(-0.1, 1)), "#ffffff", "#ffffff", 4);
        toys.put(ringToy(1), across(1846), 246, { z: -1, size: 1.3, turn: turned * 0.4, tint: "#f4ecdf", other: "#e2584a" });
        toys.copy(flamingo(), placed(moved(across(1752), 980, 0), sized(0.9, 0.9, 0.8), spun(turned > 0 ? 2.5 : 0.5)), "#ffffff", "#ffffff", 3);
    },
    groynes: (line) => {
        lightOn(line, oldLight(), 2.42);
        facing(line, whale(), 1826, 690, 0, 0.8);
    },
    wreck: ({ toys, across, turned }) => {
        toys.copy(model("tideGhost", (mould) => galleon(mould, "#5d5a68", "#2b2a33")), placed(moved(across(1806), 414, 0), sized(turned * 1.3, 1.1, 1.24)), "#ffffff", "#ffffff", 2);
        reefRock(toys, across(1730), 640, 0.6, 1);
        reefRock(toys, across(1862), 700, 0.86, 4);
        toys.put(perched(1), across(1862), 696, { z: 36, size: 1.2 });
        toys.put(barrel(), across(1716), 246, { z: -6, size: 1.7, leaning: 0.9 });
        toys.put(crate(), across(1886), 220, { z: -6, size: 1.8, turn: 0.6, leaning: 0.3 });
    },
    harbour: ({ toys, across, turned }) => {
        for (const [index, y] of [300, 700].entries()) {
            const x = across(1794);
            const { loose } = toys;
            loose.box({ kind: "stone", colour: "#77766c" }, x, y + 66, -10, 132, 62, 30, 6);
            for (let row = 0; row < 2; row++) for (let column = 0; column < 4; column++) loose.box({ kind: "stone", colour: of(["#a9a496", "#989486", "#b9b4a4", "#8d8b80"], Math.floor(luck(row * 3 + index, column) * 4)) }, x + (column - 1.5) * 33, y + 51 + row * 31, 17, 31, 29, 6 + 1.4 * luck(row, column), 2.6);
            for (let block = 0; block < 5; block++) loose.box({ kind: "stone", colour: of(["#8d8b80", "#7f7e73", "#9a9789"], block + index) }, x + (block - 2) * 26.4, y + 96, 2, 25, 7, 14, 2.4);
            washed(toys, around(x, y + 67, 67, 34, 5), 7 + index);
            toys.put(tower(index), x + turned * 14, y + 64, { z: 23, size: 1.95 });
            toys.put(bollard(), x - turned * 38, y + 72, { z: 23, size: 1 });
            toys.put(index ? pot(0) : coil(1), x - turned * 36, y + 48, { z: 23, size: 0.9 });
        }
        toys.put(perched(2), across(1752), 772, { z: 45, size: 1.2, turn: turned > 0 ? 0 : Math.PI });
        toys.put(dinghy(4), across(1740), 516, { z: -4, size: 0.8, turn: turned * 0.3 });
    },
    castles: ({ toys, across, turned }) => {
        toys.copy(flamingo(), placed(moved(across(1752), 628, 0), sized(1.05, 1.05, 0.9), spun(turned > 0 ? 2.5 : 0.5)), "#ffffff", "#ffffff", 3);
        toys.copy(marker(), placed(moved(across(1716), 158, 0), sized(1, 1, 0.84), spun(0.12, 1)), "#ffffff", "#ffffff", 4);
        toys.copy(tallShip(), placed(moved(across(1766), 390, 0), sized(turned * 1.1, 0.95, 1.42)), "#ffffff", "#ffffff", 5);
    },
    boats: (line) => {
        const { toys, across, turned } = line;
        skerry(line, across(1822), 336, 116, 62, [[0, 17, green("#9dbb66")], [0.6, 14, green("#8fb05c")], [0.76, 8, sandy("#eedcae")], [1, -9, sandy("#dcc596")]], 3);
        toys.put(house(1), across(1808), 338, { z: 13, size: 1.9, turn: turned * -0.1, tint: "#f4ecdf", other: "#d0574a" });
        for (const [place, [x, y, size]] of [[1752, 322, 1.7], [1874, 318, 2], [1856, 350, 1.2], [1892, 346, 1.4], [1770, 358, 0.9]].entries()) toys.put(pine(place), across(x), y, { z: 10, size, tint: of(["#5d9a58", "#6fa95f", "#4f8b56"], place), turn: place });
        for (let board = 0; board < 6; board++) toys.loose.box({ kind: "wood", colour: board % 2 ? "#b8956a" : "#c9a878" }, across(1772 + (board % 2)), 396 + board * 11, 4, 28, 10, 3.4, 1);
        for (const [x, y] of [[1759, 402], [1785, 402], [1759, 456], [1785, 456]]) toys.loose.lathe(timber, across(x), y, -8, eased([[0, 0], [3.4, 0], [3.4, 22], [0, 23]], 1), 12);
        reefRock(toys, across(1746), 612, 0.62, 2);
        toys.put(perched(0), across(1746), 608, { z: 28, size: 1.15, turn: turned > 0 ? 0 : Math.PI });
        toys.put(dinghy(1), across(1872), 700, { z: -4, size: 0.86, turn: turned * -0.4 });
    },
    pools: (line) => {
        const { toys, across, turned } = line;
        skerry(line, across(1826), 330, 112, 60, [[0, 13, sandy("#f8e8c4")], [0.6, 10, sandy("#f4deb2")], [1, -9, sandy("#e4c896")]], 5);
        toys.put(hutOnStilts(), across(1818), 336, { z: 9, size: 0.94, turn: turned * 0.14 });
        for (const [place, [x, y, size]] of [[1752, 324, 1.35], [1880, 312, 1.6], [1902, 344, 1.1]].entries()) toys.put(palm(place), across(x), y, { z: 8, size, turn: place * 2 + 1, tint: of(["#6fb354", "#7dbb57", "#62a553"], place) });
        toys.put(crab(), across(1770), 366, { z: 7, size: 1 });
        reefRock(toys, across(1744), 606, 0.56, 6);
        toys.copy(flamingo(), placed(moved(across(1846), 690, 0), sized(1.05, 1.05, 0.9), spun(turned > 0 ? 2.5 : 0.5)), "#ffffff", "#ffffff", 3);
    },
};
const standing: { [beach: string]: (line: Laid) => void } = { boulders, pier, groynes, wreck, harbour: mole, castles, boats, pools: rockPools };

export const layObstacles = (line: Laid): void => {
    standing[line.beach]?.(line);
    farThings[line.beach](line);
};

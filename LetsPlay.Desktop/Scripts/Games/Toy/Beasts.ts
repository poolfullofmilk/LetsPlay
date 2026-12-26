import type { Lump } from "./Clay.ts";
import { above, behind, below, block, bone, both, clay, cut, egg, eye, eyes, gloss, limb, mixed, pupil, sculpt, sides, where } from "./Clay.ts";
import { blend, colourOf } from "./Isle.ts";
import { curve, model } from "./Models.ts";
import type { Flat, Mould, Vec } from "./Mould.ts";
import { moved, placed, spun } from "./Mould.ts";
import { whole } from "./Props.ts";

type Pair = readonly [one: number, other: number];
const claw = (mould: Mould, colour: string, x: number, y: number, z: number, long: number, thick: number): void => {
    for (const turn of [-0.6, 0, 0.6]) mould.tube(clay(colour), [[x, y, z], [x + Math.cos(turn) * long, y + Math.sin(turn) * long, z - thick * 0.3]], thick, 6);
};

interface DogPose {
    body: readonly Lump[];
    feet: readonly Vec[];
    neck: Pair;
    head: Pair;
    tail: readonly Vec[];
}
type DogStance = "stand" | "sit" | "run" | "sleep";
const dogPoses: Record<DogStance, DogPose> = {
    stand: {
        body: [egg(-1, 0, 13.4, 10.5, 5.8, 6), egg(6, 0, 13.8, 6.4, 6, 6.8), ...both((side) => [bone([-7.4, side * 3.4, 11], [-8, side * 3.8, 2.4], 3, 2.3, 2), bone([7, side * 3.4, 11], [7.6, side * 3.8, 2.4], 2.7, 2.3, 2)])],
        feet: [[-7, 3.9, 1.8], [8.6, 3.9, 1.8]],
        neck: [8, 16],
        head: [13.4, 27],
        tail: curve([-10, 0, 15.5], [-15, 0, 18], [-16, 0, 25], 5),
    },
    sit: {
        body: [bone([-4, 0, 7.2], [3, 0, 16.6], 6.6, 5.6), ...both((side) => [egg(-3.4, side * 4.6, 5.4, 5.8, 3, 5.2, 2), bone([5, side * 2.9, 14], [6.8, side * 3.2, 2.4], 2.5, 2.2, 2)])],
        feet: [[2.4, 5.8, 1.7], [8, 3.3, 1.7]],
        neck: [3.6, 18],
        head: [8.4, 28.6],
        tail: curve([-9, 0, 4], [-16, 0, 1.6], [-19, 0, 8], 5),
    },
    run: {
        body: [egg(-1, 0, 14.8, 11.5, 5.6, 5.4), egg(7, 0, 15.6, 6.2, 5.8, 6.2), ...both((side) => [...limb([[-9, side * 3.2, 13], [-13.4, side * 3.4, 9], [-17, side * 3.4, 5.4]], 3, 2, 2), ...limb([[9, side * 3.2, 12.8], [13.6, side * 3.4, 9.4], [17.6, side * 3.4, 7]], 2.7, 2, 2)])],
        feet: [[-18, 3.4, 4.6], [19, 3.4, 6.4]],
        neck: [11, 17.6],
        head: [18, 26],
        tail: curve([-11, 0, 17], [-17, 0, 20], [-23, 0, 21], 5),
    },
    sleep: {
        body: [egg(-2.4, 0, 6.8, 10, 6.8, 6.6), egg(4.4, 0, 6.2, 6, 5.9, 5.6), ...both((side) => [egg(-6.6, side * 4.8, 4.8, 5.8, 3.4, 4.7, 2), bone([-4, side * 7, 1.9], [2.6, side * 7.3, 1.8], 2.3, 1.9, 2.5), bone([8, side * 5, 3], [19.6, side * 6.8, 1.9], 2.3, 2, 1.5)])],
        feet: [[20.6, 6.9, 1.8], [3.2, 7.4, 1.7]],
        neck: [8, 7],
        head: [15.4, 7.6],
        tail: [[-11, 0, 5.4], [-16.6, 1.4, 3.6], [-20.6, 5, 2.4], [-20, 10.4, 2.1]],
    },
};
const dogs = [
    { coat: "#d69b59", back: "#9a5f30", pale: "#fbf0dc", ear: "#96592c", collar: "#d8432f", brush: 2.2 },
    { coat: "#4b464f", back: "#4b464f", pale: "#fbf3e4", ear: "#3d3841", collar: "#3f8fc4", brush: 3.1 },
    { coat: "#f2e2c6", back: "#b9733c", pale: "#fdf6e8", ear: "#b9733c", collar: "#4f9a58", brush: 1.9 },
    { coat: "#8a573a", back: "#8a573a", pale: "#e6c49a", ear: "#6d4029", collar: "#e2a93a", brush: 2.2 },
    { coat: "#fbf2e2", back: "#b5703c", pale: "#fbf2e2", ear: "#8d5229", collar: "#c9463a", brush: 3 },
];
export const dog = (variant = 0, pose: DogStance = "stand"): Mould =>
    model(`beast dog ${variant % 5} ${pose}`, (mould) => {
        const kind = variant % 5;
        const { coat, back, pale, ear, collar, brush } = dogs[kind];
        const { body, feet, neck, head, tail } = dogPoses[pose];
        const [x, z] = head;
        const end = tail[tail.length - 1];
        sculpt(
            mould,
            clay(coat),
            1.5,
            [...body, ...both((side) => feet.map(([footX, footY, footZ]) => egg(footX, side * footY, footZ, 3.2, 2.5, 1.9, 1.5))), bone([neck[0], 0, neck[1]], [x - 1.4, 0, z - 3], 4.8, 4.6), egg(x, 0, z, 6.8, 6.4, 6.3, 2.5), egg(x + 6.2, 0, z - 2, 4.8, 3.7, 3.3), ...limb(tail, brush, brush * 0.7, 2.5)],
            [
                { skin: clay(back), lumps: kind === 4 ? [egg(neck[0] - 12, 0, neck[1] + 4, 9, 10, 8, 0), ...both((side) => [egg(x + 1, side * 7, z + 2, 6, 5.4, 6.4, 0)])] : kind === 2 ? [egg(x + 3, 6, z + 1, 4.6, 4.4, 5, 0), egg(-9, 0, pose === "sleep" ? 10 : 18, 6, 8, 6, 0)] : [egg(neck[0] - 12, 0, neck[1] + 5.4, 8, 9, 5.6, 0)] },
                {
                    skin: clay(pale),
                    lumps: [
                        egg(x + 8, 0, z - 3.4, 6, 6, 4.4, 0),
                        ...(kind === 1 ? [egg(x + 5, 0, z + 4, 5, 1.9, 6, 2), bone([neck[0] - 1.6, 0, neck[1] - 1], [neck[0] + 3, 0, neck[1] - 6], 6.8, 7, 0)] : [egg(neck[0] + 4, 0, neck[1] - 7, 6, 4, 8, 0)]),
                        ...both((side) => feet.map(([footX, footY, footZ]) => egg(footX - 0.4, side * footY, footZ - 0.8, 4.6, 4, 3.4, 0))),
                        egg(...end, 4, 4, 4, 0),
                    ],
                },
            ],
        );
        for (const side of sides) {
            if (kind === 1) sculpt(mould, clay(ear), 1, [bone([x - 1.6, side * 3.6, z + 3.4], [x - 2.4, side * 5.6, z + 10], 3, 0.9, 1)], [{ skin: clay("#e0a398"), lumps: [egg(x + 1.2, side * 4.8, z + 7, 1.8, 1.8, 2.6, 0)] }]);
            else mould.within(placed(moved(x - 2, side * 6, z + 1.5), spun(side * (pose === "sleep" ? 0.8 : -0.32), 0), spun(0.2, 1)), () => sculpt(mould, clay(ear), 0.9, [egg(0, 0, -4, 2.9, 1.5, 5.4), egg(0.4, 0, 0.4, 2.2, 1.5, 2.2)]));
        }
        if (pose === "sleep") for (const side of sides) mould.tube(pupil, [-0.6, -0.3, 0, 0.3, 0.6].map((share): Vec => [x + 5.4 - share * 1.4, side * (4.5 + share * 1.3), z + 1 + Math.abs(share) * 0.9]), 0.36, 6);
        else eyes(mould, [x, 0, z], [7, 6.6, 6.4], 0.7, 0.22, 1.4);
        if (kind === 4 && pose !== "sleep")
            mould.within(placed(moved(neck[0] + 6.8, 0, neck[1] - 1.8), spun(Math.PI / 2, 0)), () => {
                mould.post({ kind: "wood", colour: "#a8743f" }, 0, 0, -5, 3.6, 10, 1.4);
                for (const place of [-3, 2]) mould.post({ kind: "metal", colour: "#d8a748" }, 0, 0, place, 3.95, 1.3, 0.4);
            });
        mould.blob(pupil, x + 10.7, 0, z - 0.5, 1.6, 2, 1.45, 0, 0, 1, 12);
        mould.tube(
            gloss(collar),
            Array.from({ length: 17 }, (_, step): Vec => {
                const turn = (step / 16) * whole;
                const [atX, atZ] = [neck[0] + (x - 1.4 - neck[0]) * 0.52, neck[1] + (z - 3 - neck[1]) * 0.52];
                return pose === "sleep" ? [atX - 0.6 - Math.cos(turn) * 1.4, Math.sin(turn) * 5.6, 6.6 + Math.cos(turn) * 5.5] : [atX + Math.cos(turn) * 4.6, Math.sin(turn) * 5.2, atZ - Math.cos(turn) * 2.2];
            }),
            0.9,
            7,
        );
    });

const cats = [
    { coat: "#e59c4c", mark: "#c06d28", pale: "#fbf0dc" },
    { coat: "#969ba6", mark: "#6b707d", pale: "#ece8df" },
    { coat: "#454049", mark: "#454049", pale: "#fbf3e4" },
    { coat: "#f8eeda", mark: "#d98a43", pale: "#fdf7ea" },
];
export const cat = (variant = 0, pose: "walk" | "run" | "sit" | "sleep" = "sit"): Mould =>
    model(`beast cat ${variant % 4} ${pose}`, (mould) => {
        const kind = variant % 4;
        const { coat, mark, pale } = cats[kind];
        const [x, y, z, turn] = pose === "walk" ? [12.4, 0, 22, 0] : pose === "run" ? [16.4, 0, 19, 0] : pose === "sit" ? [4.6, 0, 24.6, 0] : [6.4, 5.4, 6.4, 1.9];
        const curl = (from: number, to: number, reach: number, up: number) => Array.from({ length: 7 }, (_, step): Vec => [Math.cos(from + ((to - from) * step) / 6) * reach, Math.sin(from + ((to - from) * step) / 6) * reach, up]);
        const bodies: Record<typeof pose, readonly Lump[]> = {
            walk: [egg(-1, 0, 12.8, 10.4, 4.8, 5), egg(6, 0, 13, 5, 4.7, 5.2), bone([7, 0, 15], [10.6, 0, 19.4], 3.9, 3.9), ...both((side) => [bone([-7, side * 2.8, 10.6], [-8 + side * 2, side * 2.9, 1.8], 2.3, 1.8, 2), egg(-7.2 + side * 2, side * 2.9, 1.4, 2.6, 1.9, 1.4, 1), bone([6.6, side * 2.7, 10.6], [7 - side * 2, side * 2.8, 1.8], 2.1, 1.8, 2), egg(7.8 - side * 2, side * 2.8, 1.4, 2.6, 1.9, 1.4, 1)]), ...limb(curve([-10, 0, 14], [-18, 0, 14], [-16, 0, 27], 7), 1.8, 1.4, 2)],
            run: [egg(-1, 0, 13, 11.6, 4.7, 4.9), egg(8, 0, 13.4, 5, 4.6, 5), bone([9, 0, 14.4], [14.4, 0, 17], 3.9, 3.9), ...both((side) => [...limb([[-8, side * 2.7, 11.4], [-13.6, side * 2.8, 8], [-18, side * 2.8, 4]], 2.6, 1.8, 2), egg(-18.8, side * 2.8, 3.2, 2.5, 1.9, 1.8, 1), ...limb([[8.6, side * 2.6, 11], [14, side * 2.8, 8], [19, side * 2.8, 5.4]], 2.2, 1.8, 2), egg(20, side * 2.8, 4.8, 2.6, 2, 1.7, 1)]), ...limb(curve([-11, 0, 14.6], [-18, 0, 14], [-25, 0, 20], 6), 1.8, 1.4, 2)],
            sit: [bone([-4, 0, 6.6], [1.4, 0, 16], 6.3, 4.9), ...both((side) => [egg(-2.4, side * 4.4, 4.6, 5.2, 2.8, 4.4, 2), egg(2.4, side * 4.9, 1.4, 3.1, 1.9, 1.4, 1), bone([3.4, side * 2, 13], [4.8, side * 2.1, 2], 2, 1.8, 2), egg(5.8, side * 2.1, 1.4, 2.6, 1.9, 1.4, 1)]), bone([1.4, 0, 16], [3.6, 0, 21], 4.6, 4.2), ...limb([[-8, 0, 2.6], [-9, 5, 2.2], [-4.6, 7.8, 2], [1, 8.4, 1.9], [5.4, 7.4, 1.7]], 2.1, 1.5, 1.5)],
            sleep: [...limb(curl(2.6, 5.9, 7, 5), 5.6, 5, 2), ...limb([[-6.6, 3.6, 3], [-4.4, 9.4, 2.4], [1.6, 11.8, 2.1], [7, 11.4, 2]], 2.1, 1.6, 1.5), egg(8, 0.6, 2, 3, 2.2, 1.7, 1), egg(0, 1.6, 2.6, 5, 5, 2.6)],
        };
        const over = placed(moved(x, y, z), spun(turn));
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        const at = (ahead: number, aside: number, up: number): Vec => [x + ahead * cos - aside * sin, y + ahead * sin + aside * cos, z + up];
        const stripes: Record<typeof pose, readonly Lump[]> = {
            walk: [-7, -2.6, 1.8].map((place) => egg(place, 0, 18.6, 1.2, 8, 5, 0)),
            run: [-8, -3.4, 1.2].map((place) => egg(place, 0, 18.6, 1.2, 8, 5, 0)),
            sit: [8, 12.4, 16.6].map((place) => egg(place * 0.6 - 13, 0, place, 7, 8, 1.2, 0)),
            sleep: [3, 3.65, 4.3, 4.95].map((place) => egg(Math.cos(place) * 9, Math.sin(place) * 9, 10, 5.4, 1.2, 4, 0, spun(place))),
        };
        sculpt(
            mould,
            clay(coat),
            1.15,
            [...bodies[pose], egg(x, y, z, 6.2, 6.5, 5.7, 2, spun(turn)), ...both((side) => [egg(...at(4.7, side * 1.6, -1.9), 2.2, 2.1, 1.8, 1.5), bone(at(-0.8, side * 3.5, 3.6), at(-1.4, side * 5, 8.4), 2.8, 0.9, 1)])],
            [
                {
                    skin: clay(mark),
                    lumps: kind === 2 ? [] : kind === 3 ? [egg(...at(-1, 5, 4), 5.4, 5.4, 6.8, 0), egg(pose === "sleep" ? -7 : -8, pose === "sleep" ? -4 : 3, pose === "sit" ? 9 : 14, 5.4, 6, 6, 0)] : [...stripes[pose], egg(...at(1, 0, 6), 3.4, 0.9, 2.4, 0), ...both((side) => [egg(...at(0.6, side * 2.6, 5.6), 3, 0.9, 2.2, 0)])],
                },
                { skin: clay(pale), lumps: [egg(...at(6.4, 0, -2.6), 3.4, 3.4, 2.7, 0), ...(pose === "sleep" ? [egg(11, 0.6, 0.6, 3, 4, 2.4, 0)] : pose === "run" ? [egg(21.4, 0, 4.4, 3, 9, 3.6, 0)] : [egg(pose === "sit" ? 7.6 : 12.4, 0, pose === "sit" ? 12 : 11, 4.4, 3.2, 6.2, 0), egg(pose === "sit" ? 9 : 5, 0, -0.6, 4.6, 9, 3.4, 0)])] },
                { skin: clay("#eea397"), lumps: both((side) => [egg(...at(1.4, side * 4.6, 6.4), 1.8, 1.4, 2.2, 0)]) },
            ],
        );
        mould.within(over, () => {
            for (const side of sides) {
                if (pose === "sleep") mould.tube(pupil, [-0.6, -0.3, 0, 0.3, 0.6].map((share): Vec => [5.2 - share * side * 0.9, side * 3.2 + share * 2.4, 0.4 + Math.abs(share) * 1.2]), 0.36, 6);
            }
            if (pose !== "sleep") eyes(mould, [0, 0, 0], [6.4, 6.7, 5.8], 0.56, 0.16, 1.4);
            mould.blob(clay("#e58679"), 6.8, 0, -0.8, 0.8, 1, 0.75, 0, 0, 1, 10);
        });
    });

const birds = [
    { back: "#8d6b4d", front: "#e0662f", belly: "#f6ead2", wing: "#76573d", beak: "#5d4838", leg: "#8a5b43" },
    { back: "#4d86ba", front: "#f0cb50", belly: "#f7e08a", wing: "#3f6f9f", beak: "#4b4650", leg: "#5b6a78" },
    { back: "#b98a58", front: "#e9d5b0", belly: "#f4e8d0", wing: "#8e6238", beak: "#d29a48", leg: "#c08a5a" },
];
const winged = (mould: Mould, colour: string, tip: string, [x, y, z]: Vec, size: number, flap?: number): void => {
    for (const side of sides)
        if (flap === undefined) mould.within(placed(moved(x, side * y, z), spun(side * -0.14, 0), spun(side * 0.08), spun(0.12, 1)), () => sculpt(mould, clay(colour), 1.1 * size, [egg(0, 0, 0, 6.6 * size, 1.7 * size, 4.4 * size), bone([-3 * size, 0, 0.8 * size], [-10 * size, 0, 2.4 * size], 2.4 * size, 0.9 * size)], [{ skin: clay(tip), lumps: [egg(-10 * size, 0, 0, 6.4 * size, 9, 9, 0)] }]));
        else mould.within(placed(moved(x, side * y * 0.7, z + 2 * size), spun(side * flap, 0)), () => sculpt(mould, clay(colour), 1.1 * size, [egg(0, side * 6 * size, 0, 5.2 * size, 9 * size, 1.4 * size), egg(-3 * size, side * 13 * size, 0, 4.2 * size, 7 * size, 1.2 * size, 4)], [{ skin: clay(tip), lumps: [egg(-7 * size, side * 14 * size, 0, 7 * size, 9 * size, 9, 0)] }]));
};
export const bird = (variant = 0, flap?: number): Mould =>
    model(`beast bird ${variant % 3} ${flap}`, (mould) => {
        const { back, front, belly, wing, beak, leg } = birds[variant % 3];
        const flies = flap !== undefined;
        sculpt(
            mould,
            clay(back),
            1.3,
            [egg(0, 0, 10, 8.4, 6.3, 6.4), egg(5.4, 0, 16, 5.4, 5.2, 5.1, 3.5), egg(-11.4, 0, 12.2, 6.6, 2.8, 1.5, 3, spun(0.36, 1))],
            [
                { skin: clay(belly), lumps: [egg(4, 0, 5, 9, 9, 6, 0)] },
                { skin: clay(front), lumps: variant % 3 === 1 ? [egg(6, 0, 7.6, 7, 9, 5.6, 0)] : [egg(10.4, 0, 12, 7.4, 8, 7, 0)] },
                { skin: clay(variant % 3 === 1 ? "#fdf4e2" : variant % 3 === 2 ? "#f4e8d0" : front), lumps: [egg(9.4, 0, 14.6, 4, 6.4, 2.6, 0)] },
            ],
        );
        winged(mould, wing, mixed(wing, "#2e2a30", 0.45), [-1.4, 5.7, 11.4], 0.94, flap);
        for (const side of sides) {
            if (flies) continue;
            mould.tube(clay(leg), [[0.6, side * 2.2, 5], [1.2, side * 2.5, 0.8]], 0.55, 6);
            claw(mould, leg, 0.8, side * 2.5, 0.7, 2.6, 0.5);
        }
        eyes(mould, [5.4, 0, 16], [5.6, 5.4, 5.2], 0.9, 0.24, 1.25);
        sculpt(mould, gloss(beak), 0.6, [bone([10, 0, 15.6], [12.8, 0, 15], 1.5, 0.6, 0)]);
    });

const pigeons = [
    { back: "#97a3b2", neck: "#5d9184", belly: "#b7c0c9", wing: "#aab4c0" },
    { back: "#c9b7a4", neck: "#a57f6b", belly: "#e6dac8", wing: "#dccdb9" },
    { back: "#6f7888", neck: "#7a6a94", belly: "#8a94a3", wing: "#7f8999" },
];
export const pigeon = (variant = 0, pose: "stand" | "peck" | number = "stand"): Mould =>
    model(`beast pigeon ${variant % 3} ${pose}`, (mould) => {
        const { back, neck, belly, wing } = pigeons[variant % 3];
        const flies = typeof pose === "number";
        const [x, z] = pose === "peck" ? [12, 7.6] : flies ? [12.6, 14.4] : [8.6, 22.4];
        sculpt(
            mould,
            clay(back),
            1.3,
            [egg(-1, 0, 11, 10, 6.4, 6.4), egg(4.4, 0, 11.6, 5.8, 5.6, 5.8), bone([5, 0, 13], [x - 0.8, 0, z - 1.4], 4.4, 3, 3), egg(x, 0, z, 3.9, 3.5, 3.6, 1.5), egg(-12.4, 0, 11.6, 6.6, 3.4, 1.6, 3, spun(0.12, 1))],
            [
                { skin: clay(belly), lumps: [egg(2, 0, 4.6, 12, 9, 6, 0)] },
                { skin: clay(neck), lumps: [bone([6.4, 0, 13.4], [x - 0.8, 0, z - 4.4], 5, 3.8, 0)] },
                { skin: clay("#5b6473"), lumps: [block(-18, 0, 12, 4, 20, 20, 0, 0)] },
            ],
        );
        winged(mould, wing, "#5b6473", [-2, 5.8, 12.4], 1, flies ? pose : undefined);
        for (const side of sides) {
            if (flies) continue;
            mould.tube(clay("#d9776a"), [[0.6, side * 2.4, 6], [1, side * 2.6, 0.8]], 0.7, 6);
            claw(mould, "#d9776a", 0.6, side * 2.6, 0.7, 3, 0.6);
        }
        eyes(mould, [x, 0, z], [4, 3.6, 3.7], 1, 0.22, 1);
        const dip = pose === "peck" ? -0.9 : 0;
        sculpt(mould, clay("#c9b9a4"), 0.6, [bone([x + 3, 0, z - 0.4], [x + 6, 0, z - 1.2 + dip * 2], 1.2, 0.6, 0)]);
    });

const ducks = [
    { body: "#fdf6e6", head: "#fdf6e6", breast: "#fdf6e6", wing: "#f1e6d2", bill: "#f0962c" },
    { body: "#c3baac", head: "#2f7f5c", breast: "#80503a", wing: "#a09688", bill: "#ecc23e" },
    { body: "#bd9062", head: "#a97c52", breast: "#a97c52", wing: "#8d6440", bill: "#dc8d3c" },
];
const waterfowl = (mould: Mould, { body, head, breast, wing, bill }: (typeof ducks)[number], swims: boolean, long: number): void => {
    const up = swims ? -2.4 : 5;
    const [x, z] = [10.2 + long * 0.1, 22.4 + up + long];
    const isDrake = head !== body && breast !== head;
    sculpt(
        mould,
        clay(body),
        1.4,
        [egg(-1, 0, 8.6 + up, 11, 7, 6.6), egg(5, 0, 9.4 + up, 6.4, 6, 6.2), bone([-9, 0, 10 + up], [-14.4, 0, 15.6 + up], 4, 1.8, 4), ...limb(curve([7, 0, 12 + up], [11.4, 0, 14 + up + long * 0.4], [x - 1.4, 0, z - 2], 4), 3.6 - long * 0.05, 3.2 - long * 0.07, 3), egg(x, 0, z, 5 - long * 0.05, 4.5 - long * 0.05, 4.7 - long * 0.05, 2)],
        [
            { skin: clay(breast), lumps: [egg(12, 0, 8 + up, 8, 9, 8.4, 0)] },
            { skin: clay(mixed(wing, "#2e2a30", 0.35)), lumps: isDrake || head !== body ? [egg(-15, 0, 15 + up, 5, 5, 5, 0)] : [] },
            ...(isDrake ? [{ skin: clay("#fdf6e6"), lumps: [where((atX, _, atZ) => Math.max(z - 6.2 - atZ, -atX))] }] : []),
            { skin: clay(head), lumps: [where((atX, _, atZ) => Math.max(z - 4.2 - atZ, -atX))] },
        ],
    );
    for (const side of sides) {
        mould.within(placed(moved(-2, side * 6.8, 10.4 + up), spun(side * -0.16, 0), spun(side * 0.05), spun(0.2, 1)), () => sculpt(mould, clay(wing), 1.1, [egg(0, 0, 0, 7, 1.8, 4.2), bone([-4, 0, 0.6], [-9.6, 0, 2.8], 2, 0.9, 2)]));
        if (swims) continue;
        mould.tube(clay(bill), [[0.4, side * 3, 7], [0.8, side * 3.2, 1.2]], 0.9, 6);
        sculpt(mould, clay(bill), 0.8, [egg(3, side * 3.4, 0.9, 3.4, 2.4, 0.9, 1)]);
    }
    eyes(mould, [x, 0, z], [5.1 - long * 0.05, 4.6 - long * 0.05, 4.8 - long * 0.05], 0.95, 0.3, 1.2);
    sculpt(mould, gloss(bill), 0.7, [egg(x + 5.6, 0, z - 1.1, 3.7, 2.6, 1.2, 1), egg(x + 4, 0, z - 0.6, 2.6, 2.3, 1.7, 1)]);
};
export const duck = (variant = 0, swims = false): Mould => model(`beast duck ${variant % 3} ${swims}`, (mould) => waterfowl(mould, ducks[variant % 3], swims, 0));
export const goose = (variant = 0, swims = false): Mould => model(`beast goose ${variant % 2} ${swims}`, (mould) => waterfowl(mould, variant % 2 ? { body: "#b7a997", head: "#9c8b78", breast: "#9c8b78", wing: "#8f8272", bill: "#e79a4a" } : ducks[0], swims, 10));
export const duckling = (swims = false): Mould =>
    model(`beast duckling ${swims}`, (mould) => {
        const up = swims ? -2 : 3;
        sculpt(mould, clay("#f6cf4a"), 1.3, [egg(-1, 0, 8 + up, 9, 7, 6.6), bone([-8, 0, 9 + up], [-11.4, 0, 12.6 + up], 3, 1.4), egg(5.6, 0, 18 + up, 7, 6.7, 6.5, 3)], [{ skin: clay("#fbe58f"), lumps: [egg(7, 0, 5 + up, 8, 9, 6, 0)] }]);
        for (const side of sides) {
            mould.within(placed(moved(-1.6, side * 6.5, 9 + up), spun(side * -0.2, 0), spun(0.3, 1)), () => sculpt(mould, clay("#edbd35"), 1, [egg(0, 0, 0, 4.6, 1.6, 3)]));
            if (swims) continue;
            mould.tube(clay("#ef9a3a"), [[0.4, side * 2.8, 5], [0.8, side * 3, 1]], 0.9, 6);
            sculpt(mould, clay("#ef9a3a"), 0.8, [egg(2.6, side * 3.2, 0.9, 3, 2.1, 0.9, 1)]);
        }
        eyes(mould, [5.6, 0, 18 + up], [7.1, 6.8, 6.6], 0.84, 0.28, 1.5);
        sculpt(mould, gloss("#ef8f2e"), 0.7, [egg(12.8, 0, 17 + up, 2.7, 2.7, 1.2, 1)]);
    });

export const frog = (leaps = false): Mould =>
    model(`beast frog ${leaps}`, (mould) => {
        const spot = "#4c8a38";
        const legs = (side: number): Lump[] =>
            leaps
                ? [...limb([[-6, side * 5, 7], [-13, side * 7, 5], [-20, side * 6, 4], [-26, side * 7.4, 2.4]], 3.6, 1.6, 2), egg(-28, side * 7.8, 2, 3.4, 2.4, 1.3, 1), ...limb([[7, side * 6, 6.4], [12, side * 9, 5], [16, side * 9.6, 5.4]], 2, 1.4, 2), egg(17.4, side * 9.8, 5.4, 2.2, 2, 1.2, 1)]
                : [egg(-6, side * 8, 5, 6.6, 3.2, 4.4, 2), egg(-1, side * 10.6, 1.3, 6.4, 2.6, 1.3, 1.5), ...limb([[6.4, side * 6, 6], [8.4, side * 8, 3.4], [9, side * 8, 1.4]], 2, 1.6, 2), egg(10.4, side * 8.2, 1.1, 2.6, 2.4, 1.1, 1)];
        sculpt(
            mould,
            clay("#6fae4a"),
            1.3,
            [egg(-1.6, 0, 7.4, 10.4, 8.2, 6.2), egg(6, 0, 9.4, 7.4, 8.4, 5.2, 3), ...both((side) => [egg(6.4, side * 4.7, 14, 3.1, 3, 3, 2), ...legs(side)])],
            [
                { skin: clay(spot), lumps: [egg(-6.4, -0.6, 14, 2.6, 2.2, 3, 0), egg(-1, 3.8, 14, 2.4, 2, 3.4, 0), egg(-0.6, -4.4, 13.6, 2.4, 2, 3.4, 0), egg(-7, 6, 11, 2, 1.8, 3, 0), egg(-8, -6.4, 11, 2.2, 1.8, 3, 0), ...(leaps ? [] : both((side) => [egg(-7.4, side * 10.4, 8, 2.4, 2, 1.8, 0)]))] },
                { skin: clay("#f0e9b4"), lumps: [egg(9, 0, 3.6, 12, 7.8, 4.6, 0)] },
            ],
        );
        for (const side of sides) {
            mould.blob(gloss("#f2c94a"), 7.3, side * 5.6, 14.7, 2.5, 2.3, 2.5, 0, 0, 1, 12);
            eye(mould, 8.7, side * 7, 15, 1.6, side * 0.8);
            mould.ball(clay(spot), 13, side * 1.4, 11.4, 0.5, 0.5, 0.5);
        }
        mould.tube(clay("#3f5f33"), Array.from({ length: 13 }, (_, step): Vec => {
            const turn = -1.36 + (step / 12) * 2.72;
            return [6 + Math.cos(turn) * 7.24, Math.sin(turn) * 8.3, 8.6 + turn * turn * 0.9];
        }), 0.46, 6);
    });

const rabbits = [
    { coat: "#b98a5c", patch: "#9a6e44", pale: "#fbf0dc", ear: "#eeb1a0" },
    { coat: "#fbf3e4", patch: "#a39a95", pale: "#fdf8ee", ear: "#f3b3a8" },
    { coat: "#9c9aa2", patch: "#7f7d88", pale: "#efeae2", ear: "#e7aaa2" },
];
export const rabbit = (variant = 0, leaps = false): Mould =>
    model(`beast rabbit ${variant % 3} ${leaps}`, (mould) => {
        const { coat, patch, pale, ear } = rabbits[variant % 3];
        const [x, z] = leaps ? [14, 17.6] : [9.4, 19];
        sculpt(
            mould,
            clay(coat),
            1.4,
            leaps
                ? [egg(-1, 0, 12, 11.4, 5.8, 6, 3, spun(-0.12, 1)), bone([6, 0, 13.6], [x - 1, 0, z - 2], 5, 4.6), egg(x, 0, z, 6, 5.5, 5.6, 2.5), egg(x + 4.4, 0, z - 1.6, 3.2, 3.4, 2.8, 2), ...both((side) => [...limb([[-7, side * 3.6, 10], [-13, side * 4, 7.6], [-19, side * 4, 4]], 3.6, 1.9, 2), egg(-20.4, side * 4, 3, 3.2, 2.1, 1.6, 1), ...limb([[8, side * 2.6, 9.4], [14, side * 2.8, 7]], 2.2, 1.7, 2)])]
                : [egg(-3, 0, 9.4, 9.4, 6.6, 8.4), egg(4.4, 0, 9.4, 5.6, 5.2, 6.4), bone([5, 0, 12], [x - 1, 0, z - 3], 4.8, 4.4), egg(x, 0, z, 6, 5.6, 5.7, 2.5), egg(x + 4.4, 0, z - 1.7, 3.2, 3.5, 2.8, 2), ...both((side) => [egg(-5, side * 4.8, 6, 6, 3, 5.2, 2), egg(-1, side * 5.4, 1.6, 5.6, 2.3, 1.7, 1.5), bone([6.6, side * 2.6, 8], [8, side * 2.7, 2], 2.1, 1.8, 2), egg(9, side * 2.7, 1.5, 2.8, 2, 1.5, 1)])],
            [
                { skin: clay(patch), lumps: variant % 3 === 1 ? [egg(-6, 2, 16, 7, 7, 6, 0), egg(x + 1, 6, z + 1, 4.4, 4, 5, 0)] : [egg(-6, 0, 19, 9, 6, 5.4, 0)] },
                { skin: clay(pale), lumps: [egg(x + 6, 0, z - 3, 4, 4.6, 3.4, 0), egg(leaps ? 2 : 8, 0, leaps ? 6 : 8, leaps ? 12 : 4.6, 4, leaps ? 4 : 6.4, 0)] },
            ],
        );
        const back = leaps ? -1.25 : -0.28;
        for (const side of sides) {
            mould.within(placed(moved(x - 1.6, side * 2.7, z + 4), spun(side * -0.16, 0), spun(back, 1)), () => sculpt(mould, clay(coat), 1, [egg(0, 0, 7, 1.7, 2.6, 8.2), egg(0, 0, 1, 1.9, 2, 3, 2)], [{ skin: clay(ear), lumps: [egg(2.4, 0, 7.4, 1.7, 1.6, 6, 0)] }]));
        }
        eyes(mould, [x, 0, z], [6.1, 5.7, 5.8], 0.92, 0.21, 1.4);
        mould.blob({ kind: "cotton", colour: pale }, leaps ? -12 : -12.4, 0, leaps ? 11.4 : 7.6, 3.6, 3.4, 3.4, 0.14, 3, 2.4, 12);
        mould.blob(clay("#e58679"), x + 7.4, 0, z - 0.6, 0.8, 1.1, 0.8, 0, 0, 1, 10);
    });

const hens = [
    { body: "#fbf3e2", neck: "#fbf3e2", wing: "#efe3cc", tail: "#e6d8be" },
    { body: "#c0763c", neck: "#d59147", wing: "#a15d2c", tail: "#5b4236" },
    { body: "#7b7f8b", neck: "#d8d4cc", wing: "#666a77", tail: "#4e505c" },
];
export const cock = (pose = 0): Mould => model(`beast cock ${pose}`, (mould) => {
    const kinds = ["#2f6b62", "#3f8576", "#28505a"];
    const [x, z] = pose === 1 ? [7.6, 37] : [10.4, 32];
    sculpt(mould, clay("#a8482a"), 1.4, [egg(0, 0, 15, 9.4, 6.8, 7.6), egg(4.6, 0, 17, 6.6, 6.2, 8), bone([5, 0, 20], [x - 0.8, 0, z - 2.6], 5.4, 3.3, 3), egg(x, 0, z, 4.1, 3.8, 4, 1.5)], [{ skin: clay("#e3a03c"), lumps: [bone([4, 0, 20], [x, 0, z - 1], 6.4, 5, 0)] }]);
    for (let plume = 0; plume < 6; plume++) mould.tube(clay(kinds[plume % 3]), curve([-6, (plume - 2.5) * 0.8, 17], [-16 - plume, (plume - 2.5) * 1.6, 34 + plume], [-23 + plume * 0.8, (plume - 2.5) * 2.4, 11 + plume * 3.4], 9), (share) => 2.5 * (1 - 0.6 * share), 8);
    for (const [ahead, up] of [[-2.4, 4], [0, 5.2], [2.4, 4.6]] as const) mould.ball(gloss("#d63f3a"), x + ahead, 0, z + up, 1.7, 1, 2.2);
    mould.ball(gloss("#d63f3a"), x + 3.6, 0, z - 4.4, 1.3, 1.2, 2.3);
    mould.within(placed(moved(x + 3.4, 0, z), spun(pose === 1 ? -0.7 : 0, 1)), () => { for (const lip of pose === 1 ? [-0.34, 0.34] : [0]) mould.tube(clay("#e9a23a"), [[0, 0, 0], [4.8 * Math.cos(lip), 0, 4.8 * Math.sin(lip)]], (share) => 1.5 * (1 - 0.8 * share), 7); });
    eyes(mould, [x, 0, z], [4.2, 3.9, 4], 1, 0.24, 1.1);
    for (const side of sides) {
        mould.within(placed(moved(-1, side * 5.6, 18), spun(side * (pose === 2 ? 1.15 : -0.1), 0), spun(0.2, 1)), () => sculpt(mould, clay("#8a3a26"), 1.2, pose === 2 ? [egg(-1, side * 7, 0, 6.4, 9, 1.7), egg(-4, side * 13, 0, 5, 6, 1.5)] : [egg(-1, 0, 0, 7.4, 1.7, 4.8)]));
        mould.tube(clay("#e9ab3f"), [[0.6, side * 2.8, 9], [1, side * 3, 0]], 1, 6);
    }
});

export const hen = (variant = 0, pecks = false): Mould =>
    model(`beast hen ${variant % 3} ${pecks}`, (mould) => {
        const { body, neck, wing, tail } = hens[variant % 3];
        const [x, z] = pecks ? [15.4, 9.4] : [9.6, 27];
        sculpt(
            mould,
            clay(body),
            1.4,
            [egg(-0.6, 0, 13.6, 9.6, 7.2, 7.4), egg(5, 0, 14, 6.4, 6.4, 7), bone([6, 0, 17], [x - 0.6, 0, z - 2.6], 4.8, 3.5, 3.5), egg(x, 0, z, 4.3, 3.9, 4.1, 1.5), bone([-6, 0, 17], [-11, 0, 23.6], 4.6, 2.6, 3), egg(-9.6, 0, 26, 2.4, 1.8, 4.6, 1.5, spun(-0.25, 1)), egg(-13.2, 0, 24, 2.4, 1.8, 4.8, 1.5, spun(-0.75, 1)), egg(-14.4, 0, 20, 2.2, 1.8, 4.2, 1.5, spun(-1.25, 1))],
            [
                { skin: clay(tail), lumps: [bone([-10.4, 0, 28], [-16, 0, 18], 6, 5, 0)] },
                { skin: clay(neck), lumps: [bone([5.4, 0, 17.6], [x, 0, z], 5.6, 5, 0)] },
            ],
        );
        for (const side of sides) {
            mould.within(placed(moved(-1.4, side * 6.6, 14.6), spun(side * -0.14, 0), spun(0.24, 1)), () => sculpt(mould, clay(wing), 1.1, [egg(0, 0, 0, 6.4, 1.7, 4.4), bone([-3, 0, 0.6], [-8, 0, 2.4], 2.4, 1, 2)]));
            mould.tube(clay("#e9ab3f"), [[0.6, side * 3, 7.4], [1.2, side * 3.2, 1]], 0.85, 6);
            claw(mould, "#e9ab3f", 1, side * 3.2, 0.8, 3.8, 0.7);
        }
        eyes(mould, [x, 0, z], [4.4, 4, 4.2], 1, 0.2, 1.1);
        const crest = (ahead: number, up: number, reach: number) => bone([x + ahead, 0, z + 3.4], [x + ahead * 1.15 - 0.3, 0, z + up], reach, reach * 0.8, 0.6);
        const beak = pecks ? bone([x + 3.6, 0, z - 1], [x + 6.2, 0, z - 3.8], 1.5, 0.6, 0) : bone([x + 3.4, 0, z - 0.2], [x + 6.8, 0, z - 0.9], 1.5, 0.6, 0);
        sculpt(mould, clay("#d9402f"), 0.7, [crest(2.3, 6, 1.25), crest(-0.2, 7.4, 1.35), crest(-2.8, 6.4, 1.25)]);
        sculpt(mould, clay("#d9402f"), 0.8, both((side) => [egg(x + 3.1, side * 0.9, z - 3.4, 1.1, 1, 2, 0.5)]));
        sculpt(mould, gloss("#efb23e"), 0.7, [beak]);
    });
export const chick = (): Mould =>
    model("beast chick", (mould) => {
        sculpt(mould, clay("#f8d556"), 1.3, [egg(0, 0, 9, 7.6, 6.8, 6.6), egg(4, 0, 16.4, 5.8, 5.6, 5.5, 3), bone([-6, 0, 10], [-9, 0, 12.6], 2.4, 1.2)], [{ skin: clay("#fce9a0"), lumps: [egg(6, 0, 6, 6, 8, 5, 0)] }]);
        for (const side of sides) {
            mould.within(placed(moved(-1, side * 6.3, 9.6), spun(side * -0.2, 0), spun(0.3, 1)), () => sculpt(mould, clay("#efc23c"), 1, [egg(0, 0, 0, 4.2, 1.5, 2.8)]));
            mould.tube(clay("#ea9a3a"), [[0.6, side * 2.4, 3.6], [1, side * 2.6, 0.8]], 0.7, 6);
            claw(mould, "#ea9a3a", 0.8, side * 2.6, 0.7, 2.8, 0.6);
        }
        eyes(mould, [4, 0, 16.4], [5.9, 5.7, 5.6], 0.84, 0.26, 1.3);
        sculpt(mould, gloss("#ea8f2e"), 0.6, [bone([9, 0, 16], [11.4, 0, 15.6], 1.4, 0.6, 0)]);
    });

const cows = [
    { coat: "#fbf4e6", patch: "#3f393c", face: "#fbf4e6", muzzle: "#efaaa2" },
    { coat: "#a9603a", patch: "#a9603a", face: "#fbf0dd", muzzle: "#f0b8a6" },
    { coat: "#fbf4e6", patch: "#b8713f", face: "#fbf4e6", muzzle: "#efb0a2" },
    { coat: "#b0652f", patch: "#c67a3c", face: "#b0652f", muzzle: "#dba184" },
];
export const cow = (variant = 0, grazes = false, looks = 0): Mould =>
    model(`beast cow ${variant % 4} ${grazes}${looks ? ` ${looks}` : ""}`, (mould) => {
        const kind = variant % 4;
        const { coat, patch, face, muzzle } = cows[kind];
        const isShaggy = kind === 3;
        const [x, z] = grazes ? [25, 9.6] : [21, 31];
        const drop = grazes ? -2.6 : 0;
        const nose: Vec = grazes ? [x + 3.4, 0, z - 4.6] : [x + 5.8, 0, z - 2.8];
        const at = (px: number, py: number, pz: number): Vec => [12 + (px - 12) * Math.cos(looks) - py * Math.sin(looks), (px - 12) * Math.sin(looks) + py * Math.cos(looks), pz];
        sculpt(
            mould,
            clay(coat),
            1.8,
            [egg(-2, 0, 19, 15, 8.6, 8.4), egg(8, 0, 19.6, 8, 8, 8.6), egg(-10, 0, 20, 8, 8.4, 8), ...both((side) => [bone([-11, side * 4.6, 15], [-11.4, side * 5, 2.8], 3.7, 2.9, 2), bone([9.4, side * 4.6, 15], [9.8, side * 5, 2.8], 3.5, 2.9, 2)]), bone([12, 0, 22 + drop], at(x - 2, 0, z - (grazes ? -3 : 3)), 5.4, 5), egg(...at(x, 0, z), 6.4, 6.2, 6.1, 2.5), egg(...at(...nose), 4.7, 4.9, 4.1), ...(isShaggy ? both((side) => Array.from({ length: 9 }, (_, place) => bone([-14 + place * 3.3, side * 6.2, 16], [-15 + place * 3.3, side * 8, 7.2 + (place % 2) * 2.2], 2.7, 1.7, 1.2))) : [])],
            [
                { skin: clay(patch), lumps: kind === 1 || isShaggy ? [] : [egg(-9, 7, 23, 7, 7, 6, 0), egg(5, 8, 17, 5.6, 5, 6.4, 0), egg(-1, -8, 22, 8, 6, 6, 0), egg(-14, -6, 17, 5, 6, 6, 0), egg(...at(x - 2, 5.6, z + 1.6), 5, 4.4, 5, 0), egg(3, 0, 30, 6, 4.6, 3.4, 0)] },
                { skin: clay(face), lumps: kind === 1 ? [egg(...at(x + 4, 0, z), 6, 4.6, 9, 0)] : [] },
                { skin: clay(muzzle), lumps: [egg(...at(nose[0] + 1.8, 0, nose[2] - 1), 4.4, 7, 5, 0)] },
                { skin: clay("#5c4a46"), lumps: [below(3.4)] },
            ],
        );
        mould.within(placed(moved(12, 0), spun(looks), moved(-12, 0)), () => {
            for (const side of sides) {
                mould.blob(clay("#a85a56"), nose[0] + 3.7, side * 2.1, nose[2] + 0.9, 0.7, 0.8, 0.7, 0, 0, 1, 8);
                mould.within(placed(moved(x - 2.6, side * 5.4, z + 2.6), spun(side * -0.22, 0), spun(side * -0.35)), () => sculpt(mould, clay(kind === 1 || isShaggy ? coat : side > 0 ? patch : coat), 1, [egg(0, side * 3, 0, 1.7, 4.2, 2.3)], [{ skin: clay(muzzle), lumps: [egg(1.8, side * 3.4, 0, 1.4, 2.8, 1.4, 0)] }]));
                sculpt(mould, clay("#efdfba"), 0.9, limb(isShaggy ? curve([x - 1.6, side * 3, z + 4.6], [x - 1.6, side * 13, z + 3.6], [x, side * 14.6, z + 11], 7) : curve([x - 1.6, side * 2.6, z + 5], [x - 1.8, side * 6, z + 6.6], [x - 0.4, side * 5.4, z + 10], 4), 1.6, 0.8, 1));
            }
            if (isShaggy) {
                sculpt(mould, clay(patch), 1.2, Array.from({ length: 9 }, (_, place) => bone([x + 1.6, (place - 4) * 1.2, z + 6], [x + 7 - Math.abs(place - 4) * 0.7, (place - 4) * 1.75, z - 0.6 + (place % 2) * 1.4], 1.7, 0.95, 0.8)));
            } else {
                eyes(mould, [x, 0, z], [6.5, 6.3, 6.2], 0.88, 0.26, 1.5);
                mould.blob(clay(kind === 1 ? face : patch), x, 0, z + 6, 2.6, 2.4, 1.7, 0.2, 4, 2, 10);
            }
        });
        if (kind === 1) {
            const [atX, atZ] = [(12 + x - 2) / 2 + 1, (22 + drop + z - (grazes ? -3 : 3)) / 2];
            mould.tube(clay("#7a4a34"), Array.from({ length: 15 }, (_, step): Vec => [atX - Math.sin((step / 14) * whole) * 3.6, Math.cos((step / 14) * whole) * 6.1, atZ + Math.sin((step / 14) * whole) * 5]), 1, 6);
            mould.lathe({ kind: "metal", colour: "#e6b346" }, atX + 3.4, 0, atZ - 11.4, [[0, 0.6, 0, -1], [2.9, 0, 0.3, -1], [3.5, 0, 1, -0.2], [2.8, 3, 1, 0.3], [2.1, 5.4, 0.8, 0.7], [0, 6.2, 0, 1]], 14);
        }
        sculpt(mould, clay(muzzle), 1.2, [egg(-5, 0, 10.6, 4.4, 4.2, 3), ...both((side) => [bone([-5, side * 1.8, 8.6], [-5, side * 2, 6.8], 0.9, 0.9, 1)])]);
        mould.tube(clay(coat), curve([-16.8, 0, 23], [-21.6, 0, 21], [-19.8, 1, 11], 7), 0.95, 7);
        mould.blob(clay(kind === 1 ? face : patch), -19.7, 1, 10, 1.7, 1.7, 2.9, 0, 0, 1, 10);
    });

export const pig = (variant = 0): Mould =>
    model(`beast pig ${variant % 2}`, (mould) => {
        const [coat, dark] = [clay("#f2aca2"), clay(variant % 2 ? "#6a5552" : "#e4928a")];
        sculpt(
            mould,
            coat,
            1.7,
            [egg(-1, 0, 14, 13.4, 9, 8.8), ...both((side) => [bone([-8, side * 4.8, 9], [-8.4, side * 5, 2.4], 3.2, 2.6, 2), bone([7, side * 4.8, 9], [7.4, side * 5, 2.4], 3, 2.6, 2)]), egg(13, 0, 17, 7, 7, 6.8), bone([16, 0, 15.8], [21.4, 0, 15.2], 4.1, 3.9, 1.5), cut(block(28.4, 0, 15, 10, 20, 20, 0, 0.8))],
            [{ skin: dark, lumps: variant % 2 ? [egg(-6, 6, 19, 6.4, 6, 6, 0), egg(4, -7, 19, 6, 6, 6, 0), egg(12, 6, 22, 4.4, 4, 4, 0)] : [] }, { skin: clay("#b9706c"), lumps: [below(2.6)] }, { skin: clay("#e4877f"), lumps: [cut(behind(21.6))] }],
        );
        for (const side of sides) {
            mould.ball(clay("#a4524e"), 23.4, side * 1.35, 15.4, 0.4, 0.75, 1.1);
            mould.within(placed(moved(11.4, side * 5, 22.4), spun(side * -0.5, 0), spun(0.5, 1)), () => sculpt(mould, dark, 1, [egg(0, 0, 0, 2.9, 1.4, 2.6), bone([0.6, 0, 0], [5, 0, -0.4], 2.2, 0.9, 2)]));
        }
        eyes(mould, [13, 0, 17], [7.1, 7.1, 6.9], 0.8, 0.4, 1.35);
        mould.tube(coat, Array.from({ length: 17 }, (_, step): Vec => [-12.6 - step * 0.56, Math.sin(step * 0.6) * 1.7, 18 + Math.cos(step * 0.6) * 1.7]), (share) => 1.2 - share * 0.5, 7);
    });

export const fish = (variant = 0): Mould =>
    model(`beast fish ${variant % 5}`, (mould) => {
        const kind = variant % 5;
        const fan = (x: number, z: number, wide: number, high: number, tilt: number, open: number): Lump[] => both((side) => [egg(x, 0, z + side * open, wide, 1.3, high, 1.5, spun(side * tilt, 1))]);
        const band = (x: number, wide: number): Lump => block(x, 0, 9, wide, 24, 44, 0, 0);
        const fins = (colour: string, lumps: readonly Lump[], [x, y, z]: Vec, size: number, tips?: string, tip?: Lump) => {
            sculpt(mould, clay(colour), 0.95, lumps, tips && tip ? [{ skin: clay(tips), lumps: [tip] }] : []);
            for (const side of sides) mould.within(placed(moved(x, side * y, z), spun(side * 0.5), spun(side * -0.5, 0), spun(0.5, 1)), () => sculpt(mould, clay(colour), 0.95, [egg(-2.4 * size, 0, 0, 3.6 * size, 1.1, 2.2 * size)]));
        };
        const looks = (x: number, y: number, z: number, reach: number) => {
            for (const side of sides) {
                mould.blob(gloss("#fdf3dd"), x, side * y, z, reach * 1.5, reach * 0.8, reach * 1.5, 0, 0, 1, 12);
                eye(mould, x + reach * 0.2, side * (y + reach * 0.62), z, reach, (side * Math.PI) / 2);
            }
        };
        if (kind === 0) {
            const bands = [4.4, -4.8, -12.4];
            sculpt(mould, clay("#ee7a2c"), 1.3, [egg(0, 0, 9, 11.5, 4.9, 7.4), egg(8, 0, 8.8, 4.8, 4.1, 4.8), bone([-9, 0, 9], [-13.6, 0, 9], 3.4, 2.4)], [
                { skin: clay("#3a3438"), lumps: bands.map((x) => band(x, 5.2)) },
                { skin: clay("#fdf5e6"), lumps: bands.map((x) => band(x, 3.6)) },
            ]);
            fins("#ee7a2c", [...fan(-17, 9, 4, 4.6, 0.6, 2.8), egg(-1.5, 0, 16.4, 7, 1.3, 3, 1), egg(-4, 0, 1.8, 3.8, 1.3, 2.8, 1)], [1.4, 4.8, 6.6], 1);
            looks(8.6, 3.5, 11, 1.2);
        } else if (kind === 1) {
            sculpt(mould, clay("#3f86cf"), 1.4, [egg(0, 0, 11, 11, 4.2, 9), egg(9.4, 0, 9.4, 3.8, 3, 3.2), bone([-9, 0, 11], [-12.4, 0, 11], 3, 2.2)], [
                { skin: clay("#27438a"), lumps: [egg(-2, 0, 15, 9.4, 9, 4.4, 0)] },
                { skin: clay("#3f86cf"), lumps: [egg(-1, 0, 14.4, 4, 9, 1.9, 0)] },
                { skin: clay("#f5ca45"), lumps: [behind(-10.6)] },
            ]);
            fins("#27438a", [egg(-1.4, 0, 19, 9, 1.3, 2.8, 1), egg(-2.4, 0, 3, 7.6, 1.3, 2.6, 1)], [2, 4, 8.6], 0.95);
            sculpt(mould, clay("#f5ca45"), 0.95, fan(-16.4, 11, 4, 4.8, 0.7, 3));
            looks(7.8, 2.7, 12.4, 1.15);
        } else if (kind === 2) {
            const [back, side, low] = ["#6d9180", "#e39d8d", "#f5ead4"].map(colourOf);
            const freckles = both((way) => Array.from({ length: 7 }, (_, place) => egg(9.6 - place * 3.6 - (way > 0 ? 1.8 : 0), way * 3.2, 11.4 + (place % 2) * 0.9, 1.1, 2.6, 1.1, 0)));
            const toneOf = (_: number, __: number, z: number): Vec => (z > 8.4 ? blend(side, back, Math.min(1, (z - 8.4) / 1.6)) : blend(low, side, Math.max(0, Math.min(1, (z - 5) / 2))));
            sculpt(mould, clay("#ffffff"), 1.3, [egg(0, 0, 7.4, 14.6, 4.1, 5.4), egg(10.6, 0, 7, 6, 3.6, 4), bone([-11, 0, 7.4], [-17, 0, 7.6], 3.2, 2)], [{ skin: clay("#4a5f55"), lumps: freckles }], toneOf);
            fins("#7f9c8b", [...fan(-20.4, 7.6, 3.6, 4, 0.6, 2.8), egg(-0.6, 0, 13, 3.8, 1.3, 2.6, 1), egg(-5, 0, 2.4, 2.8, 1.3, 1.9, 1)], [5, 3.8, 5], 0.85);
            looks(12.4, 2.7, 8.6, 1);
        } else if (kind === 3) {
            sculpt(mould, clay("#f2c23f"), 1.5, [egg(0, 0, 10, 9.6, 8.6, 9), bone([-8, 0, 10], [-12.6, 0, 10.4], 2.8, 1.9), egg(9.2, 0, 9, 1.8, 2.4, 1.8, 1.5)], [
                { skin: clay("#fdf1d0"), lumps: [egg(3, 0, 3.6, 12, 12, 6.4, 0)] },
                { skin: clay("#c98a2c"), lumps: [egg(-5, 5.4, 16, 2.6, 3, 2.6, 0), egg(-5, -5.4, 16, 2.6, 3, 2.6, 0), egg(1, 0, 20, 3, 3, 3, 0)] },
            ]);
            for (let place = 0; place < 26; place++) {
                const [turn, up] = [place * 2.4, 0.86 - place * 0.054];
                const out = Math.sqrt(1 - up * up);
                const way: Vec = [Math.cos(turn) * out, Math.sin(turn) * out, up];
                if (way[0] < 0.7) mould.tube(clay("#e09c2f"), [[way[0] * 9.2, way[1] * 8.2, 10 + way[2] * 8.6], [way[0] * 11.8, way[1] * 10.8, 10 + way[2] * 11.2]], (share) => 0.8 - share * 0.55, 5);
            }
            fins("#e09c2f", [...fan(-15.6, 10.4, 3, 3.4, 0.6, 2.2), egg(-3.4, 0, 19, 3.4, 1.3, 2, 1)], [1.6, 8, 8.6], 0.9);
            looks(6.6, 5.4, 13, 1.45);
        } else {
            sculpt(mould, clay("#ef6a33"), 1.4, [egg(0, 0, 10, 9.6, 5.6, 7.2), egg(6.4, 0, 9.6, 5, 4.6, 5), bone([-7, 0, 10], [-11, 0, 10.4], 3.4, 2.2)], [{ skin: clay("#fbd9a8"), lumps: [egg(4, 0, 3.4, 9, 7, 4, 0)] }]);
            fins("#ef6a33", [egg(-16.4, 0, 15, 7.4, 1.3, 3.2, 1.5, spun(0.62, 1)), egg(-17.4, 0, 10, 7, 1.3, 2.8, 1.5), egg(-16.4, 0, 5, 7.4, 1.3, 3.2, 1.5, spun(-0.62, 1)), egg(-1, 0, 17.6, 4.6, 1.3, 4, 1, spun(-0.3, 1)), egg(-3.4, 0, 3, 3.4, 1.3, 2.8, 1, spun(0.4, 1))], [1.4, 5.4, 7.6], 1, "#f8a25a", where((x, _, z) => Math.min(x + 17.4 + Math.abs(z - 10) * 0.5, 18.6 - z)));
            looks(8, 3.8, 11.8, 1.35);
        }
    });

const owls = [
    { coat: "#96673f", wing: "#7a5030", face: "#efd9b0", belly: "#e2c08c", mark: "#a87748" },
    { coat: "#f3ece0", wing: "#d9d0c2", face: "#fdf8ee", belly: "#fbf5ea", mark: "#b3a899" },
    { coat: "#8d8a94", wing: "#716e7a", face: "#e6e0d8", belly: "#cdc8c4", mark: "#7f7b86" },
];
export const owl = (variant = 0): Mould =>
    model(`beast owl ${variant % 3}`, (mould) => {
        const { coat, wing, face, belly, mark } = owls[variant % 3];
        sculpt(
            mould,
            clay(coat),
            1.6,
            [egg(0, 0, 13.6, 9.4, 8, 12.4), egg(0, 0.6, 27, 9.6, 8.2, 8, 3), ...both((side) => [bone([side * 5.4, 0, 32], [side * 7.6, 0.2, 37.4], 2.8, 0.9, 2), bone([side * 3.6, 3, 4], [side * 3.7, 6, 2.2], 2.6, 1.7, 2)]), bone([0, -5, 8], [0, -9, 2.8], 4, 2.6)],
            [
                { skin: clay(belly), lumps: [egg(0, 9, 13, 6.8, 6, 10, 0)] },
                { skin: clay(mark), lumps: [[-3, 16.4], [3, 16.4], [-5, 12.4], [0, 12.4], [5, 12.4], [-3, 8.2], [3, 8.2]].map(([x, z]) => where((atX, _, atZ) => Math.hypot(atX - x, (atZ - z) * 0.8) - 1.15)) },
                { skin: clay(coat), lumps: [egg(0, -4, 14, 14, 8, 20, 0), above(20.5)] },
                { skin: clay(face), lumps: both((side) => [egg(side * 4.2, 9, 27.4, 5, 7, 5.4, 1)]) },
            ],
        );
        for (const side of sides) {
            mould.within(placed(moved(side * 8.8, -0.6, 15), spun(side * -0.12, 1), spun(0.14, 0)), () => sculpt(mould, clay(wing), 1.3, [egg(0, 0, 1.6, 2.4, 5.8, 8.8), bone([0, -1, -5], [side * -0.8, -3.4, -11.4], 2.4, 1, 3)]));
            mould.blob(gloss("#f6c343"), side * 4, 7.6, 27.8, 3.1, 1.9, 3.1, 0, 0, 1, 14);
            eye(mould, side * 3.8, 9.3, 27.9, 2, Math.PI / 2);
            for (const toe of [-1.6, 0, 1.6]) mould.ball(clay("#eda23c"), side * 3.7 + toe, 7.6 - Math.abs(toe) * 0.3, 1.2, 1, 2.3, 1.1);
        }
        sculpt(mould, gloss("#eda23c"), 0.7, [bone([0, 8.4, 26], [0, 10, 22.8], 1.6, 0.6, 0)]);
    });

const shells = ["#d98a4e", "#c76a72", "#7f9fbf", "#d9b04e"];
export const snail = (variant = 0): Mould =>
    model(`beast snail ${variant % 4}`, (mould) => {
        const flesh = "#e9c79a";
        sculpt(mould, clay(flesh), 1.2, [egg(2, 0, 2.8, 14, 4.6, 2.9), ...limb(curve([9, 0, 4], [15.6, 0, 4], [15.4, 0, 13], 5), 3.6, 3.1, 3), egg(16, 0, 14.4, 3.9, 3.7, 3.7, 2), bone([-8, 0, 2.6], [-17, 0, 1.3], 2.8, 0.9)], [{ skin: clay("#d6ab78"), lumps: [below(1.5)] }]);
        const shell = shells[variant % 4];
        const [wide, deep, high]: Vec = [10.6, 7, 10.4];
        sculpt(mould, clay(shell), 1.5, [egg(-2.6, 0, 13, wide, deep, high), egg(5, 0, 7.4, 4.4, 4.6, 4, 2)]);
        for (const side of sides) {
            mould.tube(clay(mixed(shell, "#fdf0d8", 0.6)), Array.from({ length: 34 }, (_, step): Vec => {
                const share = step / 33;
                const [turn, reach] = [1.4 + share * 2.2 * whole, 9.2 * (1 - share) ** 1.1];
                const [x, z] = [Math.cos(turn) * reach, -Math.sin(turn) * reach];
                return [-2.6 + x, side * deep * Math.sqrt(1 - (x / wide) ** 2 - (z / high) ** 2), 13 + z];
            }), (share) => 1 - share * 0.35, 6);
            mould.tube(clay(flesh), curve([16.6, side * 1.7, 17], [17, side * 2.6, 20], [18.6, side * 3.2, 22.4], 4), 0.85, 7);
            mould.blob(pupil, 18.9, side * 3.3, 23.2, 1.5, 1.5, 1.5, 0, 0, 1, 12);
            mould.blob(gloss("#fff3de"), 19.2, side * 3.3 + 0.4, 24.2, 0.5, 0.5, 0.5, 0, 0, 1, 7);
        }
        mould.tube(clay("#a5663f"), [-0.5, 0, 0.5].map((share): Vec => [19.4 - Math.abs(share) * 0.8, share * 3, 12.8 + Math.abs(share) * 1.1]), 0.35, 6);
    });

const horses = [
    { coat: "#9a5f38", mane: "#46302a", pale: "#fbf0dc", hoof: "#4a3a34" },
    { coat: "#f3ece0", mane: "#c2b9ae", pale: "#fdf7ea", hoof: "#8c8078" },
    { coat: "#d9a45c", mane: "#f7ead0", pale: "#fbf0dc", hoof: "#6b5142" },
    { coat: "#9b8f86", mane: "#5d534f", pale: "#f1e6d6", hoof: "#5a4c46" },
];
export const horse = (variant = 0, pose: "stand" | "trot" | "drink" = "stand", ears = true): Mould =>
    model(`beast horse ${variant % 4} ${pose}${ears ? "" : " earless"}`, (mould) => {
        const { coat, mane, pale, hoof } = horses[variant % 4];
        const isDonkey = variant % 4 === 3;
        const isLow = pose === "drink";
        const [root, poll, nose]: readonly Vec[] = isLow ? [[13, 0, 26], [23, 0, 15.4], [29, 0, 5.6]] : isDonkey ? [[12, 0, 28.6], [18, 0, 37.4], [26, 0, 32.6]] : [[12, 0, 29], [18.6, 0, 41], [27, 0, 35.6]];
        const trots = pose === "trot";
        const legs = ((trots ? [[[9.6, 20], [17, 14], [16.4, 5]], [[9.6, 20], [10, 10], [8, 2.4]], [[-11, 20], [-12.6, 11], [-9.6, 2.4]], [[-11, 20], [-17, 11], [-20.4, 5]]] : [[[9.6, 20], [10, 10], [10, 2.4]], [[9.6, 20], [10, 10], [10, 2.4]], [[-11, 20], [-13.6, 11], [-12, 2.4]], [[-11, 20], [-13.6, 11], [-12, 2.4]]]) as readonly (readonly Flat[])[]).map((spots, place) => spots.map(([atX, atZ], joint): Vec => [atX, (place % 2 ? -1 : 1) * (joint ? 4.2 : 4), atZ]));
        const nod = isLow ? 0.45 : 0;
        const onHead = (x: number, y: number, z: number): Vec => [poll[0] + x * Math.cos(nod) + z * Math.sin(nod), y, poll[2] + z * Math.cos(nod) - x * Math.sin(nod)];
        const [wayX, wayZ] = [poll[0] - root[0], poll[2] - root[2]];
        const far = Math.hypot(wayX, wayZ);
        const crest = (share: number, out: number, aside = 0): Vec => [root[0] + wayX * share - (wayZ / far) * out, aside, root[2] + wayZ * share + (wayX / far) * out];
        sculpt(
            mould,
            clay(coat),
            1.7,
            [egg(-2, 0, 24, 14, 7.2, 7.6), egg(9, 0, 25, 7.4, 6.8, 8.2), egg(-11, 0, 25.4, 7.4, 7.2, 7.8), ...legs.flatMap((spots, place) => limb(spots, place < 2 ? 3.3 : 3.9, 2.2, 2)), bone(root, poll, 6.2, 4.4, 4), bone(poll, nose, 4.7, 3.3, 2.5)],
            [
                { skin: clay(pale), lumps: [egg(nose[0] + 2, 0, nose[2] - 1.4, 5, 6, 4.4, 0), ...(isDonkey ? [egg(-1, 0, 14, 5.4, 6, 4, 0)] : variant % 4 === 0 ? [egg(poll[0] + 5, 0, poll[2] + 1, 4.6, 1.7, 5, 0), ...(trots ? [] : [where((x, _, z) => Math.max(z - 7, x))])] : [])] },
                { skin: clay(hoof), lumps: legs.map((spots) => egg(spots[2][0], spots[2][1], spots[2][2] - 1.8, 5, 4, 2.4, 0)) },
                { skin: clay(mane), grown: 1.1, lumps: isDonkey ? [] : isLow ? [bone(crest(-0.06, 5), crest(0.8, 4.4), 3.4, 2.8, 0), bone(crest(0.12, 3, 5), crest(0.6, 3, 4), 2.6, 2, 0)] : [bone(crest(0, 4.4), crest(0.98, 3), 3.6, 3, 0), bone(crest(0.16, 1.8, 5), crest(0.76, 1.4, 4), 3.4, 2.4, 0)] },
            ],
        );
        sculpt(mould, clay(mane), 1.1, [
            ...Array.from({ length: 6 }, (_, place) => egg(...crest(0.02 + place * (isLow ? 0.155 : 0.2), (isDonkey ? 5.4 : 5.6) - place * 0.24), isDonkey ? 2 : 2.7, isDonkey ? 1.3 : 2.2, isDonkey ? 2 : 2.7, 1)),
            ...(isDonkey ? [] : [bone(onHead(0.6, 0, 4.4), onHead(5, 0, 1.6), 2, 1.2, 1)]),
        ]);
        sculpt(mould, clay(mane), 1.1, isDonkey ? [...limb([[-18, 0, 27], [-21, 0, 22], [-21, 0, 16]], 1.2, 1.1, 1), egg(-21, 0, 13.4, 1.9, 1.9, 3.4, 1.5)] : limb(curve([-17.6, 0, 28.4], trots ? [-25, 0, 30] : [-24, 0, 28], trots ? [-28, 0, 19] : [-23, 0, 12], 6), 2.3, 1.7, 1.5));
        const long = isDonkey ? 8.4 : 4.6;
        for (const side of ears ? sides : []) sculpt(mould, clay(coat), 0.9, [bone(onHead(-1.4, side * 2.4, 3.4), onHead(-2.4, side * (isDonkey ? 4.6 : 3.2), 3.4 + long), 1.6, 0.9, 1), ...(isDonkey ? [egg(...onHead(-1.9, side * 3.6, 8), 1.8, 1.4, 3.6, 1, spun(nod, 1))] : [])]);
        const [aheadX, aheadZ] = [(nose[0] - poll[0]) * 0.3, (nose[2] - poll[2]) * 0.3];
        for (const side of sides) {
            eye(mould, poll[0] + aheadX + 0.4, side * 4.1, poll[2] + aheadZ + 1.2, 1.35, side * 1.3);
            mould.blob(clay("#6d5049"), nose[0] + 2, side * 1.8, nose[2] + 0.9, 0.6, 0.6, 0.6, 0, 0, 1, 7);
        }
    });

const herons = [
    { body: "#9aa7b4", neck: "#f1ede4", wing: "#7c8a99", tip: "#454b58", bill: "#eeb23f", leg: "#c79a55", crest: "#3a3d49" },
    { body: "#fbf5ea", neck: "#fbf5ea", wing: "#f3ebdd", tip: "#f3ebdd", bill: "#efb441", leg: "#4a4650", crest: "#fbf5ea" },
    { body: "#fbf5ea", neck: "#fbf5ea", wing: "#f6eedf", tip: "#37343c", bill: "#de5a36", leg: "#de5a36", crest: "" },
];
export const heron = (variant = 0, onOne = false): Mould =>
    model(`beast heron ${variant % 3} ${onOne}`, (mould) => {
        const { body, neck, wing, tip, bill, leg, crest } = herons[variant % 3];
        const throat = curve([4.6, 0, 27], [14, 0, 30], [6.4, 0, 37.4], 5);
        sculpt(mould, clay(body), 1.4, [egg(-2, 0, 24.6, 9.4, 5.2, 5.6, 3, spun(-0.36, 1)), bone([-8, 0, 21.6], [-13.4, 0, 18.6], 3.2, 1.6, 3), ...limb([...throat, [7.4, 0, 42]], 3, 2, 2), egg(9, 0, 43.4, 3.5, 2.7, 2.7, 1.5)], [{ skin: clay(neck), lumps: [where((x, _, z) => Math.max(24.6 - z, 3.6 - x))] }, ...(tip === "#37343c" ? [{ skin: clay(tip), lumps: [where((x, _, z) => x + 9 + (z - 20) * 0.4)] }] : [])]);
        for (const side of sides) {
            mould.within(placed(moved(-3.4, side * 4.6, 25), spun(side * -0.1, 0), spun(-0.42, 1)), () => sculpt(mould, clay(wing), 1.1, [egg(0, 0, 0, 8, 1.6, 4.4), bone([-5, 0, -0.4], [-11.6, 0, -2.4], 2.4, 1, 2)], [{ skin: clay(tip), lumps: [where((x, _, z) => Math.min(x + 5.6, z + 2.2))] }]));
            const [knee, foot]: readonly Vec[] = onOne && side < 0 ? [[4.4, side * 2, 14], [-1.6, side * 1.6, 11.6]] : [[-0.6, side * 2, 10.4], [0, side * 2, 0.8]];
            mould.tube(clay(leg), [[-1, side * 2, 21], knee, foot], 0.72, 7);
            mould.ball(clay(leg), ...knee, 1.05);
            if (!onOne || side > 0) claw(mould, leg, 0, side * 2, 0.7, 4, 0.55);
        }
        eyes(mould, [9, 0, 43.4], [3.6, 2.8, 2.8], 0.9, 0.26, 0.95);
        sculpt(mould, gloss(bill), 0.7, [bone([11, 0, 43], [20.6, 0, 41], 1.5, 0.6, 0)]);
        if (crest) mould.tube(clay(crest), curve([9.4, 0, 45.8], [4, 0, 46.4], [0.6, 0, 43.4], 5), (share) => 0.95 - share * 0.5, 6);
    });

export const swan = (): Mould =>
    model("beast swan", (mould) => {
        const throat = curve([9, 0, 9], [21.4, 0, 12], [13, 0, 24], 6);
        sculpt(mould, clay("#fdf7ea"), 1.5, [egg(-1, 0, 6.4, 14, 8.4, 7), egg(7, 0, 7, 7.6, 7, 6.6), bone([-12, 0, 8], [-19, 0, 13.4], 4.2, 1.8, 4), ...limb([...throat, [12.6, 0, 29.6], [15, 0, 32.4]], 4, 2.5, 3), egg(17, 0, 32.2, 4, 3, 3, 2)]);
        for (const side of sides) mould.within(placed(moved(-3, side * 6.8, 9.6), spun(side * -0.3, 0), spun(side * 0.06), spun(0.3, 1)), () => sculpt(mould, clay("#f3eadb"), 1.2, [egg(0, 0, 0, 9.4, 2, 5.4), bone([-5, 0, 1], [-13, 0, 4.4], 3, 1, 2), bone([-4, 0, 3], [-10, 0, 7.4], 2.4, 1, 2)]));
        eyes(mould, [17, 0, 32.2], [4.1, 3.1, 3.1], 0.95, 0.3, 0.95);
        sculpt(mould, clay("#37323a"), 0.7, [egg(20.2, 0, 32.4, 1.9, 1.7, 1.7, 1)]);
        sculpt(mould, gloss("#ee8a34"), 0.7, [bone([21, 0, 31.8], [26, 0, 30.4], 1.6, 1.1, 0)]);
    });

const mice = [
    { coat: "#9d9691", pale: "#ebe4da" },
    { coat: "#b58657", pale: "#f7ead2" },
    { coat: "#f6eee1", pale: "#fdf8ee" },
];
export const mouse = (variant = 0, sits = false, stride = 0): Mould =>
    model(`beast mouse ${variant % 3} ${sits} ${stride}`, (mould) => {
        const { coat, pale } = mice[variant % 3];
        const pink = clay("#eda69b");
        const [x, z] = sits ? [6.4, 21] : [11, 11.4];
        sculpt(
            mould,
            clay(coat),
            1.3,
            [...(sits ? [egg(0, 0, 8, 8, 7.2, 8), egg(3, 0, 13, 5.4, 5.4, 5.6)] : [egg(-3, 0, 8, 10, 7, 7.2), egg(5, 0, 8.4, 6, 5.6, 6)]), egg(x, 0, z, 6.6, 5.9, 5.8), bone([x + 4, 0, z - 1], [x + 9.4, 0, z - 2], 3.2, 1.5, 2), ...both((side) => (sits ? [egg(5, side * 4.4, 1.5, 4, 2.2, 1.5, 1.5), bone([5, side * 4, 13], [10, side * 1.8, 12], 1.7, 1.4, 1.5)] : [egg(-6 + side * stride, side * 5, 1.6, 3.8, 2.1, 1.6, 1.5), egg(8 - side * stride, side * 4, 1.5, 2.8, 1.9, 1.5, 1.5), bone([6, side * 3.6, 6], [7 - side * stride, side * 3.8, 2], 1.9, 1.6, 1.5)]))],
            [{ skin: clay(pale), lumps: [sits ? egg(9, 0, 8, 6, 5, 7, 0) : egg(4, 0, 1.6, 14, 6, 3, 0), egg(x + 8, 0, z - 4, 6, 4, 3, 0)] }, { skin: pink, lumps: both((side) => (sits ? [egg(5.4, side * 4.4, 1, 5, 3, 1.9, 0), egg(10.4, side * 1.9, 12, 2.2, 2.2, 2.2, 0)] : [egg(-5.6 + side * stride, side * 5, 1, 4.6, 3, 1.9, 0), egg(8.4 - side * stride, side * 4, 1, 3.6, 2.8, 1.8, 0)])) }],
        );
        for (const side of sides) mould.within(placed(moved(x - 2.4, side * 5, z + 6), spun(side * 0.5), spun(side * -0.3, 0), spun(-0.2, 1)), () => sculpt(mould, clay(coat), 1, [egg(0, 0, 0, 1.5, 4.4, 4.4)], [{ skin: pink, lumps: [egg(1.8, 0, 0, 1.6, 3.2, 3.2, 0)] }]));
        eyes(mould, [x, 0, z], [6.8, 6.1, 6], 0.66, 0.2, 1.35);
        mould.blob(clay("#e07f72"), x + 10.8, 0, z - 2, 1.1, 1.25, 1.1, 0, 0, 1, 10);
        mould.tube(pink, sits ? curve([-6, 0, 3], [-16, -2, 1], [-15, 6, 1.2], 9) : curve([-12, 0, 6], [-20, 0, 2], [-27, 3, 8], 9), (share) => 1.25 - share * 0.6, 7);
    });

export const deer = (variant = 0, grazes: boolean | number = false): Mould =>
    model(`beast deer ${variant % 2} ${Number(grazes)}`, (mould) => {
        const low = Number(grazes);
        const isRein = variant % 2 === 1;
        const [coat, pale, dark] = isRein ? ["#8b715f", "#efe6d9", "#5b483f"] : ["#bf7f47", "#fbf0dc", "#6d4a35"];
        const [x, z] = [16.4 + 4.6 * low + 8 * Math.sin(low * Math.PI), 37 - 28 * low];
        const poll: Vec = [x, 0, z];
        const nose: Vec = [x + 7 - 2 * low, 0, z - 2.6 - 2.8 * low];
        const freckles = both((side) => [[-9, 27], [-5, 29], [-1, 27.4], [3, 28.6], [-7, 23.6], [-2.4, 24]].map(([atX, atZ]) => egg(atX, side * 5.6, atZ, 1.1, 3, 1.1, 0)));
        sculpt(
            mould,
            clay(coat),
            1.5,
            [egg(-1, 0, 23.6, 12, 6, 6.2), egg(7, 0, 24, 6, 5.8, 6.6), egg(-9, 0, 24.4, 6, 6, 6.4), ...both((side) => [...limb([[7.6, side * 3.4, 19], [7.8, side * 3.4, 10], [8, side * 3.4, 2]], 2.6, 1.7, 2), ...limb([[-9, side * 3.4, 19], [-11, side * 3.5, 11], [-9.6, side * 3.4, 2]], 3.1, 1.7, 2)]), bone([9, 0, 26.6], [x - 1.2, 0, z - 2 + 4 * low], isRein ? 5.2 : 4.6, 3.6, 3.5), egg(...poll, 4.9, 4.5, 4.5, 2), bone([x + 2, 0, z - 0.6], nose, 3.2, 2.2, 2), bone([-13, 0, 27], [-16.4, 0, 28], 2, 1.5, 1.5)],
            [
                { skin: clay(pale), lumps: isRein ? [bone([10.6, 0, 27], [x - 3.4, 0, z - 6], 6.4, 5, 0), egg(-16, 0, 25, 4, 5, 5, 0)] : [...freckles, egg(-0.6, 0, 16.8, 5, 5, 3, 0), egg(-16, 0, 25, 4, 5, 4.4, 0), egg(nose[0] - 1, 0, nose[2] - 2.6, 5, 4, 2.2, 0)] },
                { skin: clay(dark), lumps: [below(2.6)] },
            ],
        );
        const antler = clay("#e6cfa4");
        for (const side of sides) {
            mould.within(placed(moved(x - 1.4, side * 4, z + 2.4), spun(side * -0.3, 0), spun(side * -0.3)), () => sculpt(mould, clay(coat), 0.9, [egg(0, side * 2.8, 0.4, 1.4, 3.8, 2)], [{ skin: clay(pale), lumps: [egg(1.6, side * 3, 0.4, 1.2, 2.6, 1.2, 0)] }]));
            const stem = isRein ? curve([x - 0.6, side * 2, z + 3.6], [x - 10, side * 5, z + 11], [x + 0.6, side * 7, z + 22], 7) : curve([x - 0.6, side * 1.9, z + 3.6], [x - 5, side * 4, z + 8.6], [x - 1.4, side * 5, z + 15.4], 6);
            sculpt(mould, antler, 0.9, [...limb(stem, 1.3, 1, 0.8), ...(isRein ? [bone(stem[1], [stem[1][0] + 6.6, side * 3, stem[1][2] + 4.4], 1.1, 0.9, 0.8), bone(stem[3], [stem[3][0] - 3.4, side * (Math.abs(stem[3][1]) + 1), stem[3][2] + 5], 1.1, 0.9, 0.8), bone(stem[5], [stem[5][0] + 4.4, side * (Math.abs(stem[5][1]) - 2), stem[5][2] + 5.6], 1.1, 0.9, 0.8)] : [bone(stem[2], [stem[2][0] + 4, side * (Math.abs(stem[2][1]) - 0.4), stem[2][2] + 4.4], 1, 0.9, 0.8)])]);
        }
        eyes(mould, poll, [5, 4.6, 4.6], 0.95, 0.24, 1.3);
        mould.blob(clay(isRein ? "#c9584a" : "#4a3532"), nose[0] + 1.7, 0, nose[2] + 0.4, 1.2, 1.4, 1.1, 0, 0, 1, 10);
    });
